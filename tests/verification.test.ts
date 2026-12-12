import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repository } from "../shared/model.js";
import { Store } from "../server/store.js";
import { blobId, checkProof, fileKey, proofPath, type Proof } from "../server/proof.js";
import { receiptPrefix, type ReadGitHub, type Receipt } from "../server/remote.js";
import { syncProofs } from "../server/sync.js";
import { statements } from "../server/statements.js";
import { checkBase, inspectProof, mergeChecked } from "../tools/pipeline.js";

const owner = { id: 1, login: "thehalvo", type: "User" };
const reviewer = { id: 2, login: "reader", type: "User" };
const local = { handle: "writer", agent: false };
const head = "a".repeat(40);
const base = "b".repeat(40);
const merged = "c".repeat(40);
const stamp = "2026-12-12T17:00:00Z";
const command = (body: string, user = owner) => ({ user, body, created_at: stamp, updated_at: stamp });

function workspace(t: TestContext, file = ":memory:") {
  const store = new Store(file);
  t.after(() => {
    if (store.db.open) store.close();
  });
  store.db.exec("INSERT OR IGNORE INTO people(handle,password) VALUES ('writer','test'), ('other','test')");
  return store;
}

function submit(store: Store, id = 6) {
  const claim = store.change(local, id, "claim", { revision: store.detail(id).problem.revision });
  store.change(local, id, "submit", {
    revision: claim.revision,
    message: "Local finding",
    evidence: claim.proposition ? "by\n  intro a b" : "Statement and derivation.",
  });
  const proof = store.proof(local, id);
  store.linkPullRequest(local, id, proof.submission, 7);
  return proof;
}

function remote(proof: Proof) {
  const key = proof.key,
    hash = blobId(proof.content),
    filename = proofPath(key);
  const pr = {
    number: 7,
    state: "open",
    draft: false,
    merged: false,
    merged_by: null,
    merge_commit_sha: null,
    user: owner,
    base: { ref: "main", repo: { full_name: repository, owner } },
    head: { sha: head },
    changed_files: 1,
  };
  const file = { filename, status: "added", sha: hash };
  const record: Receipt = {
    number: 7,
    key,
    head,
    blob: hash,
    author: owner.login,
    method: "owner",
    reviewer: owner.login,
  };
  const data = new Map<string, unknown>([
    ["pulls/7", pr],
    ["pulls/7/files", [file]],
    ["pulls/7/reviews", []],
    ["issues/7/comments", []],
    [
      "git/trees/" + head,
      { truncated: false, tree: [{ path: filename, type: "blob", mode: "100644", sha: hash }] },
    ],
    [
      "git/blobs/" + hash,
      {
        sha: hash,
        size: Buffer.byteLength(proof.content),
        encoding: "base64",
        content: Buffer.from(proof.content).toString("base64"),
      },
    ],
    ["git/ref/heads/main", { object: { sha: base } }],
    ["collaborators/reader/permission", { permission: "write" }],
    ["commits/" + merged, { sha: merged, files: [file] }],
  ]);
  const read: ReadGitHub = async (path) => {
    const resource = path.split("?")[0];
    assert.ok(data.has(resource), "Unexpected GitHub request " + path);
    return data.get(resource);
  };
  function finish(receipt = record) {
    data.set("commits", [
      { sha: merged, commit: { message: "Accepted proof\n\n" + receiptPrefix + JSON.stringify(receipt) } },
    ]);
    const closed = {
      ...pr,
      state: "closed",
      merged: true,
      merged_at: stamp,
      merge_commit_sha: merged,
      merged_by: { id: 44, login: "github-actions[bot]", type: "Bot" },
    };
    data.set("pulls/7", closed);
    return closed;
  }
  return { data, read, record, file, pr, finish };
}

test("owner review requires a new comment on the exact revision and respects holds", async (t) => {
  const { data, read, record } = remote(submit(workspace(t)));
  const inspect = async () => (await inspectProof(read, 7))?.acceptance;
  const approve = command("/flux approve " + head);
  for (const c of [
    null,
    command("/flux approve " + base),
    command(approve.body, reviewer),
    command(approve.body + " trailing"),
    { ...approve, updated_at: "later" },
    command("/flux approve " + head.slice(0, 8)),
  ]) {
    data.set("issues/7/comments", c ? [c] : []);
    assert.equal(await inspect(), null);
  }
  data.set("issues/7/comments", [approve]);
  assert.deepEqual(await inspect(), record);
  data.set("issues/7/comments", [approve, command("/flux hold " + head)]);
  assert.equal(await inspect(), null);
  data.set("issues/7/comments", [approve, command("/flux hold " + head), approve]);
  assert.deepEqual(await inspect(), record);
});

test("only a trusted independent current review counts and changes block owner approval", async (t) => {
  const { data, read, record } = remote(submit(workspace(t), 16));
  const inspect = async () => (await inspectProof(read, 7))?.acceptance;
  const approval = { user: reviewer, state: "APPROVED", commit_id: head };
  data.set("pulls/7/reviews", [
    { ...approval, user: owner },
    { ...approval, commit_id: base },
  ]);
  assert.equal(await inspect(), null);
  data.set("pulls/7/reviews", [approval]);
  assert.deepEqual(await inspect(), { ...record, method: "review", reviewer: reviewer.login });
  data.set("collaborators/reader/permission", { permission: "read" });
  assert.equal(await inspect(), null);
  assert.equal((await inspectProof(read, 7, head, [reviewer.id]))?.acceptance?.reviewer, reviewer.login);
  assert.equal((await inspectProof(read, 7, head, [owner.id]))?.acceptance, null);
  data.set("collaborators/reader/permission", { permission: "write" });
  data.set("pulls/7/reviews", [approval, { ...approval, state: "DISMISSED" }]);
  assert.equal(await inspect(), null);
  data.set("issues/7/comments", [command("/flux approve " + head)]);
  data.set("pulls/7/reviews", [approval, { ...approval, state: "CHANGES_REQUESTED" }]);
  assert.equal(await inspect(), null);
});

test("the workflow refuses unrelated edits, modifications, nonregular files and invalid content", async (t) => {
  const { data, read, pr, file } = remote(submit(workspace(t)));
  pr.draft = true;
  assert.equal(await inspectProof(read, 7), null);
  pr.draft = false;
  await assert.rejects(inspectProof(read, 7, base), /changed/);
  data.set("pulls/7/files", [{ ...file, filename: "README.md" }]);
  assert.equal(await inspectProof(read, 7), null);
  data.set("pulls/7/files", [file, { ...file, filename: "README.md" }]);
  await assert.rejects(inspectProof(read, 7), /exactly one/);
  data.set("pulls/7/files", [{ ...file, status: "modified" }]);
  await assert.rejects(inspectProof(read, 7), /exactly one/);
  data.set("pulls/7/files", [file]);
  data.set("git/blobs/" + file.sha, { sha: file.sha, size: 1, encoding: "base64", content: "YQ==" });
  await assert.rejects(inspectProof(read, 7), /Unexpected GitHub proof/);
  data.set("git/trees/" + head, {
    truncated: false,
    tree: [{ path: file.filename, type: "blob", mode: "120000", sha: file.sha }],
  });
  await assert.rejects(inspectProof(read, 7), /regular proof/);
  assert.throws(() => checkBase("seifert", () => false), /prerequisite/);
  checkBase("seifert", (path) => path === "proofs/trefoils.md");
  assert.throws(() => checkBase("seifert", () => true), /already/);
});

test("the merge rechecks the revision, approval and main then pins the squash request to the checked commit", async (t) => {
  const { read, record, data, pr } = remote(submit(workspace(t)));
  let writes = 0;
  const put = async (path: string, body: object) => {
    writes++;
    assert.equal(path, "pulls/7/merge");
    assert.deepEqual(body, {
      sha: head,
      merge_method: "squash",
      commit_title: "Accept proof for trefoils (#7)",
      commit_message: receiptPrefix + JSON.stringify(record),
    });
    return { sha: merged, merged: true };
  };
  await assert.rejects(mergeChecked(read, put, base, record), /Approval changed/);
  data.set("issues/7/comments", [command("/flux approve " + head)]);
  pr.head.sha = merged;
  await assert.rejects(mergeChecked(read, put, base, record), /proof changed/);
  pr.head.sha = head;
  await assert.rejects(mergeChecked(read, put, base, { ...record, blob: base }), /Approval changed/);
  const comparison = {
    status: "ahead",
    merge_base_commit: { sha: head },
    files: [{ filename: "tools/actions.ts", status: "modified" }],
  };
  data.set("compare/" + head + "..." + base, comparison);
  await assert.rejects(mergeChecked(read, put, head, record), /Main changed/);
  assert.equal(writes, 0);
  assert.equal(await mergeChecked(read, put, base, record), merged);
  comparison.files = [{ filename: "proofs/circle.md", status: "added" }];
  assert.equal(await mergeChecked(read, put, head, record), merged);
  assert.equal(writes, 2);
});

test("a trusted theorem always requires the Lean job even with owner approval", async (t) => {
  const store = workspace(t);
  const problem = store.create(local, statements[0].question);
  assert.equal(problem.proposition, statements[0].proposition);
  const proof = submit(store, problem.id);
  assert.equal(fileKey("proofs/sqrtTwo.lean"), proof.key);
  assert.throws(() => fileKey("proofs/sqrtTwo.md"));
  assert.throws(() => fileKey("proofs/trefoils.lean"));
  assert.throws(() => checkProof(proof.key, proof.content.replace("≠", "=")));
  assert.throws(
    () =>
      store.change({ handle: "other", agent: false }, problem.id, "approve", {
        revision: 3,
        message: "Checked",
      }),
    /GitHub/,
  );
  const { data, read, record, finish } = remote(proof);
  data.set("issues/7/comments", [command("/flux approve " + head)]);
  const inspection = await inspectProof(read, 7);
  assert.ok(inspection?.formal);
  assert.equal(inspection.acceptance?.method, "lean");
  finish(record);
  assert.equal((await syncProofs(store, read)).updated, 0);
});

test("a verified merge survives migration, preserves local attribution and unlocks dependent work once", async (t) => {
  const directory = mkdtempSync(join(tmpdir(), "fluxsync"));
  const file = join(directory, "db.sqlite");
  const before = workspace(t, file);
  const proof = submit(before);
  before.db.exec("DROP TABLE verified; PRAGMA user_version=3");
  before.close();
  const store = workspace(t, file);
  try {
    assert.equal(store.proof(local, 6).pullRequest, 7);
    assert.ok(store.detail(18).problem.blocked);
    const { read, finish } = remote(proof);
    finish();
    assert.deepEqual(await syncProofs(store, read), { updated: 1, waiting: 0 });
    assert.deepEqual(await syncProofs(store, read), { updated: 0, waiting: 0 });
    const result = store.detail(6);
    assert.equal(result.problem.owner, local.handle);
    assert.equal(result.problem.state, "Solved");
    assert.equal(result.problem.verification?.commitSha, merged);
    assert.equal(result.history.filter((e) => e.kind === "merged").length, 1);
    assert.equal(result.history.filter((e) => e.kind === "submitted").length, 1);
    assert.equal(store.workspace(null).contributors[0].solved, 1);
    assert.equal(store.detail(18).problem.blocked, false);
    assert.deepEqual(store.db.pragma("foreign_key_check"), []);
  } finally {
    store.close();
    rmSync(directory, { recursive: true, force: true });
  }
});

test("sync rejects fabricated receipts, mismatched content and manual merges, then credits a remote contributor", async (t) => {
  const store = workspace(t);
  const { read, record, data, finish, file } = remote(submit(workspace(t)));
  for (const receipt of [
    { ...record, head: base },
    { ...record, author: "other" },
    { ...record, blob: base },
    { ...record, reviewer: "other" },
    { ...record, method: "lean" as const, reviewer: null },
  ]) {
    finish(receipt);
    assert.equal((await syncProofs(store, read)).updated, 0);
  }
  const pr = finish();
  data.set("pulls/7", { ...pr, merged_by: owner });
  assert.equal((await syncProofs(store, read)).updated, 0);
  finish();
  data.set("commits/" + merged, { sha: merged, files: [file, file] });
  assert.equal((await syncProofs(store, read)).updated, 0);
  assert.equal(store.detail(6).problem.state, "Open");
  data.set("commits/" + merged, { sha: merged, files: [file] });
  assert.equal((await syncProofs(store, read)).updated, 1);
  assert.equal(store.detail(6).problem.owner, "@thehalvo");
  assert.equal(store.workspace(null).contributors[0].solved, 1);
  assert.equal(store.detail(6).history.find((e) => e.kind === "submitted")?.pullRequest, 7);
});

test("a different local submission cannot collect credit for another proof", async (t) => {
  const store = workspace(t);
  const proof = submit(store);
  const { read, finish } = remote({
    ...proof,
    content: proof.content.replace("Local finding", "Different argument"),
  });
  finish();
  assert.deepEqual(await syncProofs(store, read), { updated: 0, waiting: 1 });
  assert.equal(store.detail(6).problem.state, "In review");
  assert.equal(store.detail(18).problem.blocked, true);
  assert.equal(store.workspace(null).contributors[0].solved, 0);
});
