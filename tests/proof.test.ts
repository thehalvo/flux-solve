import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { makeApp } from "../server/api.js";
import { Store } from "../server/store.js";
import { blobId, checkProof, fileKey, proofPath, type Proof } from "../server/proof.js";
import { repository } from "../shared/model.js";
import { submitProof, type GitHub } from "../tools/github.js";
import { square } from "./fixtures.js";

const author = { handle: "LocalAuthor", agent: true };
const reviewer = { handle: "LocalReviewer", agent: false };
const finding = { message: "Sample finding", evidence: "Example with α and β.\n\nSecond paragraph." };

function submit(store: Store, id: number) {
  store.db.prepare("INSERT OR IGNORE INTO people(handle,password) VALUES (?,?)").run(author.handle, "test");
  const claim = store.change(author, id, "claim", { revision: store.detail(id).problem.revision });
  store.change(author, id, "note", { revision: claim.revision, message: "Local conversation" });
  store.change(author, id, "submit", { revision: claim.revision, ...finding });
  return store.proof(author, id);
}

test("published proof files match the question and contain a finding and supporting work", () => {
  if (!existsSync("proofs")) return;
  for (const file of readdirSync("proofs", { withFileTypes: true })) {
    assert.ok(file.isFile(), file.name);
    checkProof(fileKey("proofs/" + file.name), readFileSync(join("proofs", file.name), "utf8"));
  }
});

test("an existing submission survives the version 2 upgrade, local approval and restart", () => {
  const dir = mkdtempSync(join(tmpdir(), "fluxproof"));
  const file = join(dir, "data.sqlite");
  let store = new Store(file);
  try {
    const proof = submit(store, 6);
    store.db.exec("DROP TABLE verified; ALTER TABLE events DROP COLUMN pullRequest; PRAGMA user_version=2");
    store.close();
    store = new Store(file);
    assert.deepEqual(store.proof(author, 6), proof);
    assert.equal(proofPath(proof.key), "proofs/trefoils.md");
    checkProof(proof.key, proof.content);
    assert.match(proof.content, /trefoil knots/);
    assert.ok(proof.content.includes(finding.evidence));
    assert.doesNotMatch(proof.content, /LocalAuthor|Local conversation|FS006/);
    store.db.prepare("INSERT INTO people(handle,password) VALUES (?,?)").run(reviewer.handle, "test");
    store.change(reviewer, 6, "approve", { revision: 3, message: "Local decision" });
    assert.deepEqual(store.proof(author, 6), proof);
    store.linkPullRequest(author, 6, proof.submission, 51);
    store.close();
    store = new Store(file);
    assert.equal(store.proof(author, 6).pullRequest, 51);
    assert.equal(store.detail(6).problem.state, "Solved");
    assert.equal(store.exportData().history.find((e) => e.kind === "submitted")?.pullRequest, 51);
    assert.deepEqual(store.db.pragma("foreign_key_check"), []);
  } finally {
    if (store.db.open) store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("contributor proofs use a stable content key, not the local row number", () => {
  const store = new Store(":memory:");
  try {
    const proof = submit(store, 6);
    const question = store.create({ ...author, agent: false }, square);
    const contributor = submit(store, question.id);
    assert.match(contributor.key, /^community[0-9a-f]{24}$/);
    checkProof(contributor.key, contributor.content);
    assert.throws(
      () => checkProof(contributor.key, contributor.content.replace(square.title, "Another question")),
      /does not match/,
    );
    assert.throws(() => checkProof(proof.key, proof.content.replace("trefoil", "other")), /does not match/);
    assert.throws(
      () => checkProof(proof.key, proof.content.split("## Supporting work")[0]),
      /supporting argument/,
    );
    assert.throws(() => checkProof(proof.key, proof.content + "fs_" + "a".repeat(43)), /credential/);
  } finally {
    store.close();
  }
});

test("only the submitter can link a pull request to the current finding, without deciding review", async (t) => {
  const app = await makeApp(":memory:");
  t.after(() => app.close());
  async function register(handle: string) {
    const response = await app.inject({
      method: "POST",
      url: "/api/register",
      payload: { handle, password: "Example passphrase for this test" },
    });
    return { cookie: "flux=" + response.cookies[0].value };
  }
  const owner = await register(author.handle);
  const other = await register(reviewer.handle);
  const key = (await app.inject({ method: "POST", url: "/api/key", headers: owner, payload: {} })).json().key;
  const agent = { authorization: "Bearer " + key };
  const url = "/api/problems/6";
  const read = (headers: Record<string, string>) => app.inject({ url: url + "/proof", headers });
  const send = (who: Record<string, string>, action: string, payload: object) =>
    app.inject({ method: "POST", url: url + "/" + action, headers: who, payload });
  assert.equal((await read({})).statusCode, 401);
  assert.equal((await read(agent)).statusCode, 409);
  assert.equal((await app.inject(url)).json().proofPath, "proofs/trefoils.md");
  await send(agent, "claim", { revision: 1 });
  const pending = await send(agent, "submit", { revision: 2, ...finding });
  assert.equal(pending.json().github.check, "./flux check FS006");
  assert.equal((await read(other)).statusCode, 403);
  const proof = (await read(agent)).json();
  assert.equal(proof.agent, true);
  assert.ok(!JSON.stringify(proof).includes(key));
  const receipt = { submission: proof.submission, pullRequest: 42 };
  assert.equal((await send(other, "pull", receipt)).statusCode, 403);
  assert.equal(
    (await send(owner, "pull", { ...receipt, pullRequest: "https://invalid.example" })).statusCode,
    400,
  );
  assert.equal((await send(agent, "pull", receipt)).statusCode, 200);
  assert.equal((await send(owner, "pull", receipt)).statusCode, 200);
  assert.equal((await send(agent, "pull", { ...receipt, pullRequest: 43 })).statusCode, 409);
  assert.equal((await app.inject(url)).json().problem.state, "In review");
  assert.equal((await send(other, "approve", { revision: 3, message: "Local approval" })).statusCode, 409);
  assert.equal((await send(other, "return", { revision: 3, message: "Check this claim" })).statusCode, 200);
  assert.equal((await read(agent)).statusCode, 409);
  await send(agent, "claim", { revision: 4 });
  await send(agent, "submit", { revision: 5, ...finding });
  assert.equal((await send(agent, "pull", receipt)).statusCode, 409);
  assert.equal((await read(agent)).json().pullRequest, null);
  assert.deepEqual((await read(agent)).json().previous, { pullRequest: 42, blob: blobId(proof.content) });
  const history = (await app.inject(url)).json().history;
  assert.equal(history.find((e: { id: number }) => e.id === proof.submission).pullRequest, 42);
});

function sample() {
  const store = new Store(":memory:");
  try {
    return submit(store, 6);
  } finally {
    store.close();
  }
}

const main = "1".repeat(40);
const branch = "flux/proof/trefoils";
const file = "proofs/trefoils.md";
function fakeGitHub(user = "thehalvo") {
  const target = user + "/flux-solve";
  const remote = "repos/" + target;
  const upstream = "repos/" + repository;
  const state = {
    fork: false,
    otherRepo: false,
    calls: 0,
    commits: 0,
    opened: 0,
    created: 0,
    published: false,
    closed: false,
    extra: false,
    tip: "",
    content: "",
    body: "",
    drop: false,
    moved: false,
  };
  function pull() {
    return {
      number: 71,
      head: { ref: branch, sha: state.tip, repo: { full_name: target } },
      user: { login: user },
      merged_at: state.published ? "2026" : null,
    };
  }
  function hash() {
    const bytes = Buffer.from(state.content);
    return createHash("sha1")
      .update("blob " + bytes.length + "\0")
      .update(bytes)
      .digest("hex");
  }
  const api: GitHub = (path, body) => {
    state.calls++;
    if (path === "user") return { login: user };
    if (path === upstream + "/git/ref/heads/main") return { object: { sha: main } };
    if (path === upstream + "/contents/" + file + "?ref=" + main)
      return state.published ? { sha: hash() } : null;
    if (path.startsWith(upstream + "/pulls?base=main&state=open"))
      return state.opened && !state.closed ? [pull()] : [];
    if (path.startsWith(upstream + "/pulls?base=main&state=closed")) return state.closed ? [pull()] : [];
    if (path === remote)
      return state.fork
        ? { full_name: target, parent: { full_name: state.otherRepo ? "somewhere/else" : repository } }
        : null;
    if (path === upstream + "/forks") {
      state.fork = true;
      return {};
    }
    if (path === remote + "/git/ref/heads/" + branch)
      return state.tip ? { object: { sha: state.tip } } : null;
    if (path === remote + "/git/refs") {
      assert.deepEqual(body, { ref: "refs/heads/" + branch, sha: main });
      state.created++;
      state.tip = main;
      return { object: { sha: main } };
    }
    if (path === "graphql") {
      const input = (
        body as {
          variables: {
            input: {
              branch: object;
              expectedHeadOid: string;
              fileChanges: { additions: { path: string; contents: string }[] };
            };
          };
        }
      ).variables.input;
      assert.deepEqual(input.branch, { repositoryNameWithOwner: target, branchName: branch });
      assert.equal(input.expectedHeadOid, state.tip);
      assert.deepEqual(Object.keys(input.fileChanges), ["additions"]);
      assert.equal(input.fileChanges.additions.length, 1);
      assert.equal(input.fileChanges.additions[0].path, file);
      if (state.moved) throw new Error("Branch changed");
      state.content = Buffer.from(input.fileChanges.additions[0].contents, "base64").toString();
      state.commits++;
      state.tip = String(1 + state.commits).repeat(40);
      return { data: { createCommitOnBranch: { commit: { oid: state.tip } } } };
    }
    if (path === remote + "/compare/" + main + "..." + state.tip + "?per_page=1") {
      const files = [{ filename: file, status: "added", sha: hash() }];
      if (state.extra) files.push({ filename: "other.txt", status: "modified", sha: main });
      return { files };
    }
    if (path === upstream + "/pulls") {
      const pr = body as { head: string; body: string; base: string };
      assert.equal(pr.head, target === repository ? branch : user + ":" + branch);
      assert.equal(pr.base, "main");
      state.body = pr.body;
      if (state.drop) throw new Error("Disconnected");
      state.opened++;
      return pull();
    }
    throw new Error("Unexpected GitHub request " + path);
  };
  return { state, api };
}

test("the GitHub client publishes only the checked file, recovers and reuses one pull request", async () => {
  const proof = sample();
  const { state, api } = fakeGitHub();
  const submit = (p: Proof = proof) => submitProof(p, { agent: "Test client", model: "Test version" }, api);
  await assert.rejects(submit({ ...proof, key: "../invalid" }));
  await assert.rejects(submit({ ...proof, content: proof.content + "ghp_" + "a".repeat(36) }), /credential/);
  assert.equal(state.calls, 0);
  state.drop = true;
  await assert.rejects(submit(), /Disconnected/);
  assert.equal(state.content, proof.content);
  state.drop = false;
  assert.equal(await submit(), 71);
  assert.equal(await submit({ ...proof, pullRequest: 71 }), 71);
  assert.equal(state.created, 1);
  assert.equal(state.commits, 1);
  assert.equal(state.opened, 1);
  assert.match(state.body, /Agent: Test client\nModel: Test version/);
  assert.ok(!state.body.includes(author.handle));
  const updated = { ...proof, submission: proof.submission + 2, content: proof.content + "\nRevision\n" };
  await assert.rejects(submit(updated), /remote proof differs/);
  const revision = { ...updated, previous: { pullRequest: 71, blob: blobId(proof.content) } };
  state.extra = true;
  await assert.rejects(submit(revision), /must add only/);
  state.extra = false;
  state.moved = true;
  await assert.rejects(submit(revision), /Branch changed/);
  state.moved = false;
  assert.equal(await submit(revision), 71);
  assert.equal(state.content, revision.content);
  assert.equal(state.commits, 2);
  assert.equal(state.opened, 1);
  state.closed = true;
  await assert.rejects(submit(revision), /closed pull request/);
  state.published = true;
  assert.equal(await submit(revision), 71);
  assert.equal(state.commits, 2);
});

test("GitHub contributors use their own fork and refuse unrelated repositories or conflicting work", async () => {
  const proof = sample();
  const { state, api } = fakeGitHub("alice");
  assert.equal(await submitProof(proof, {}, api), 71);
  assert.equal(state.fork, true);
  assert.equal(state.opened, 1);
  state.otherRepo = true;
  await assert.rejects(submitProof(proof, {}, api), /not a fork/);
  const other = fakeGitHub();
  other.state.published = true;
  await assert.rejects(submitProof(proof, {}, other.api), /already exists on main/);
  assert.equal(other.state.created, 0);
  assert.equal(other.state.commits, 0);
});
