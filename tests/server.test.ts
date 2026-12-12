import test from "node:test";
import assert from "node:assert/strict";
import Database from "better-sqlite3";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { makeApp } from "../server/api.js";
import { catalogue } from "../server/catalogue.js";
import { root, square, physics } from "./fixtures.js";
import { day, Store } from "../server/store.js";
import { pickValued } from "../server/assignment.js";
import { areas, topics } from "../shared/model.js";

const member = { handle: "Ada", agent: false };
const reviewer = { handle: "Lee", agent: false };
function actors(store: Store) {
  for (const a of [member, reviewer])
    store.db.prepare("INSERT INTO people(handle,password) VALUES (?,?)").run(a.handle, "test");
}
test("catalogue subjects, citations, prerequisites and selection", () => {
  const store = new Store(":memory:");
  try {
    assert.deepEqual(areas, ["Mathematics", "Physics"]);
    const all = store.list();
    assert.equal(all.length, 20);
    assert.equal(all.filter((p) => !p.blocked).length, 17);
    for (const area of areas) assert.equal(all.filter((p) => p.area === area).length, 10);
    assert.deepEqual([...new Set(all.map((p) => p.topic))].sort(), [...topics].sort());
    for (const p of all) {
      assert.ok(p.source && p.criteria && p.prompt && p.topic);
      assert.match(p.sourceUrl ?? "", /^https:\/\/arxiv\.org\/pdf\/\d{4}\.\d{5}#page=\d+$/);
      assert.ok(p.source.includes(p.sourceUrl!.split("/").pop()!.split("#")[0]));
      assert.ok(["Source question", "Research extension"].includes(p.origin));
      assert.ok(p.requires.every((id) => id < p.id));
      assert.ok(!/budget|reproducibility|data quality|\d+%/i.test(JSON.stringify(p)));
    }
    assert.deepEqual(store.exportData().questions, all);
    assert.equal(pickValued(all.filter((p) => p.blocked)), null);
    assert.equal(pickValued(all, () => 0)?.id, 1);
    assert.equal(pickValued(all, () => 0.999999)?.id, 20);
  } finally {
    store.close();
  }
});

test("the original catalogue and its activity are archived exactly once", () => {
  const dir = mkdtempSync(join(tmpdir(), "flux-migration-"));
  const file = join(dir, "workspace.sqlite");
  const original = new Database(file);
  try {
    original.exec(readFileSync(new URL("./original.sql", import.meta.url), "utf8"));
    original.exec(`
      INSERT INTO people (handle,password) VALUES ('Ada','test');
      INSERT INTO problems (id,title,prompt,criteria,area,priority,source,author,created,updated)
        VALUES (1,'Original question','x','y','Reporting','Medium','',NULL,1,1),
               (36,'Last question','x','y','Evidence','High','',NULL,1,1),
               (37,'Original contribution','x','y','Reporting','Low','','Ada',1,1);
      INSERT INTO events (problem,actor,kind,message,evidence,at) VALUES (1,'Ada','note','Old note','',2);
      INSERT INTO requirements VALUES (36,1),(1,37);`);
    original.close();
    let store = new Store(file);
    try {
      const data = store.workspace(null);
      assert.equal(data.problems.length, catalogue.length);
      assert.deepEqual(data.activity, []);
      assert.deepEqual(data.contributors, []);
      assert.equal(data.problems[0].id, 38);
      assert.ok(data.problems.every((p) => p.requires.every((id) => id >= 38)));
      assert.deepEqual(store.exportData().history, []);
      assert.throws(() => store.detail(1), /not found/);
      assert.deepEqual(store.db.prepare("SELECT message FROM archived_events").get(), {
        message: "Old note",
      });
      assert.equal(store.db.prepare("SELECT * FROM archived_requirements").all().length, 2);
      assert.equal(store.db.prepare("SELECT * FROM archived_problems").all().length, 3);
      assert.deepEqual(store.db.pragma("foreign_key_check"), []);
      const claimed = store.next(member, "Physics");
      store.close();
      store = new Store(file);
      assert.equal(store.list().length, catalogue.length);
      assert.deepEqual(store.detail(claimed.id).problem, claimed);
      assert.equal(store.exportData().history.length, 1);
    } finally {
      if (store.db.open) store.close();
    }
  } finally {
    if (original.open) original.close();
    rmSync(dir, { recursive: true, force: true });
  }
});

test("review rules, revision conflicts and dependent questions", () => {
  const store = new Store(":memory:");
  try {
    actors(store);
    const [parent, other] = store.list().filter((p) => p.blocked);
    const [id] = parent.requires;
    assert.throws(() => store.change(member, parent.id, "claim", { revision: 1 }), /not ready/);
    store.change(member, id, "claim", { revision: 1 });
    assert.throws(() => store.change(reviewer, id, "claim", { revision: 1 }), /changed/);
    assert.throws(() => store.change(reviewer, id, "release", { revision: 2 }), /current assignee/);
    store.change(member, id, "submit", {
      revision: 2,
      message: "Test finding",
      evidence: "Proof by contradiction",
    });
    assert.throws(
      () => store.change(member, id, "approve", { revision: 3, message: "Confirmed" }),
      /different/,
    );
    assert.throws(
      () => store.change({ ...reviewer, agent: true }, id, "approve", { revision: 3, message: "Confirmed" }),
      /different/,
    );
    assert.equal(store.detail(parent.id).problem.blocked, true);
    store.change(reviewer, id, "return", { revision: 3, message: "Justify the knot type" });
    store.change(member, id, "claim", { revision: 4 });
    store.change(member, id, "submit", { revision: 5, message: "Revised", evidence: "Test proof" });
    assert.throws(
      () => store.change(reviewer, id, "approve", { revision: 3, message: "Old approval" }),
      /changed/,
    );
    store.change(reviewer, id, "approve", { revision: 6, message: "Checked the proof" });
    assert.equal(store.detail(parent.id).problem.blocked, false);
    assert.equal(store.detail(other.id).problem.blocked, true);
    const workspace = store.workspace(null);
    assert.equal(workspace.contributors[0].solved, 1);
    assert.equal(workspace.contributors[1].reviews, 2);
    assert.equal(store.detail(id).history.filter((e) => e.kind === "submitted").length, 2);
  } finally {
    store.close();
  }
});
test("assignment renewal, capacity, expiry and storage across restarts", () => {
  const dir = mkdtempSync(join(tmpdir(), "flux-test-"));
  const file = join(dir, "qa.sqlite");
  let now = Date.now();
  let store = new Store(file, () => now);
  try {
    actors(store);
    const first = store.next(member, "Physics");
    assert.equal(first.area, "Physics");
    store.next(member);
    store.next(member);
    assert.throws(() => store.next(member), /three/);
    now += day / 2;
    const renewed = store.change(member, first.id, "renew", { revision: first.revision });
    assert.equal(renewed.expires, now + day);
    store.close();
    now += day / 2;
    store = new Store(file, () => now);
    assert.equal(store.list().filter((q) => q.owner).length, 1);
    now += day / 2;
    assert.throws(
      () =>
        store.change(member, first.id, "submit", {
          revision: renewed.revision,
          message: "Test",
          evidence: "Proof",
        }),
      /changed/,
    );
    assert.equal(store.detail(first.id).history[0].kind, "expired");
    assert.equal(store.next(reviewer, "Physics").owner, "Lee");
  } finally {
    if (store.db.open) store.close();
    rmSync(dir, { recursive: true, force: true });
  }
});
test("creating a prerequisite releases the parent atomically and enforces unique titles", () => {
  const store = new Store(":memory:");
  try {
    actors(store);
    const { id } = store.create(member, square);
    const parent = store.change(member, id, "claim", { revision: 1 });
    assert.throws(() => store.create(reviewer, root, parent), /Claim the parent/);
    const p = store.create(member, root, parent);
    const after = store.detail(id).problem;
    assert.equal(after.owner, null);
    assert.ok(after.blocked);
    assert.deepEqual(after.requires, [p.id]);
    assert.equal(p.origin, "Contributor question");
    assert.equal(p.sourceUrl, null);
    assert.throws(() => store.create(member, root), /already exists/);
    assert.equal(store.list().length, catalogue.length + 2);
  } finally {
    store.close();
  }
});
test("session, input validation, agent permissions, revocation, export privacy and origin checks", async (t) => {
  const app = await makeApp(":memory:");
  t.after(() => app.close());
  const send = (url: string, payload: object, headers: Record<string, string> = {}) =>
    app.inject({ method: "POST", url: "/api/" + url, headers, payload });
  const creds = { handle: "Reviewer", password: "sample passphrase for tests" };
  const registration = await send("register", creds);
  assert.equal(registration.statusCode, 200);
  assert.ok(registration.cookies[0].httpOnly);
  const owner = { cookie: "flux=" + registration.cookies[0].value };
  assert.equal((await send("register", { ...creds, handle: "reviewer" })).statusCode, 409);
  assert.equal((await send("login", { ...creds, password: "definitely incorrect" })).statusCode, 401);
  assert.equal((await send("login", { ...creds, handle: "REVIEWER" })).statusCode, 200);
  assert.equal((await send("problems", root)).statusCode, 401);
  assert.equal((await send("problems", { ...root, priority: "invalid" }, owner)).statusCode, 400);
  assert.equal(
    (await send("problems", root, { ...owner, origin: "https://elsewhere.invalid" })).statusCode,
    403,
  );
  assert.equal(
    (await app.inject({ url: "/api/problems", headers: { host: "elsewhere.invalid" } })).statusCode,
    403,
  );
  assert.equal((await app.inject({ url: "/api/problems", headers: { origin: "null" } })).statusCode, 403);
  assert.equal((await app.inject("/api/problems/9999")).statusCode, 404);
  assert.equal((await app.inject("/api/problems?limit=0")).statusCode, 400);
  assert.equal((await app.inject("/api/problems")).json().total, catalogue.length);
  for (const area of ["Budget", "Reproducibility", "Data quality", "Reporting", "Peer review", "Evidence"]) {
    assert.equal((await send("problems", { ...root, area }, owner)).statusCode, 400);
    assert.equal((await send("desk/next", { area }, owner)).statusCode, 400);
    assert.equal((await app.inject("/api/problems?area=" + encodeURIComponent(area))).statusCode, 400);
  }
  assert.equal((await app.inject("/api/problems?topic=Knotted%20light")).json().total, 6);
  assert.equal((await app.inject("/api/problems?topic=Budget")).statusCode, 400);
  assert.equal((await send("problems", { ...physics, topic: "Budget" }, owner)).statusCode, 400);
  assert.equal(
    (await send("problems", { ...physics, sourceUrl: "https://example.com" }, owner)).statusCode,
    400,
  );
  const { id, revision } = (await send("problems", square, owner)).json();
  const parent = (await send("problems/" + id + "/claim", { revision }, owner)).json();
  assert.equal(
    (await send("problems", { ...root, parent: { id, revision: parent.revision } }, owner)).statusCode,
    200,
  );
  assert.equal(
    (await send("problems", { ...physics, topic: "Quantum fields" }, owner)).json().topic,
    "Quantum fields",
  );
  assert.equal((await app.inject("/api/problems?ready=1&limit=2")).json().items.length, 2);
  assert.equal((await app.inject("/api/problems?state=Waiting")).json().total, 4);
  assert.equal((await app.inject("/api/problems?state=Open")).json().total, 19);
  const key = (await send("key", {}, owner)).json().key;
  const agent = { authorization: "Bearer " + key };
  assert.equal((await send("problems", root, agent)).statusCode, 403);
  assert.equal((await send("key", {}, agent)).statusCode, 403);
  assert.equal(
    (await send("desk/next", { area: "Physics", topic: "Electrostatics" }, agent)).statusCode,
    409,
  );
  const q = (await send("desk/next", { area: "Physics", topic: "Knotted light" }, agent)).json();
  assert.equal(q.topic, "Knotted light");
  assert.equal(q.area, "Physics");
  assert.equal(
    (await send("problems/" + q.id + "/submit", { revision: q.revision, message: "No evidence" }, agent))
      .statusCode,
    400,
  );
  assert.equal(
    (
      await send(
        "problems/" + q.id + "/note",
        { revision: q.revision, message: "Interesting source." },
        agent,
      )
    ).statusCode,
    200,
  );
  const dump = await app.inject("/api/export");
  assert.ok(dump.json().history.some((e: { agent: boolean }) => e.agent));
  assert.ok(
    !dump.body.includes(key) &&
      !dump.body.includes(registration.cookies[0].value) &&
      !dump.body.includes(creds.password),
  );
  assert.equal((await send("key/revoke", {}, owner)).statusCode, 200);
  assert.equal((await send("desk/next", {}, agent)).statusCode, 401);
  await send("logout", {}, owner);
  assert.equal((await send("desk/next", {}, owner)).statusCode, 401);
});
test("static assets are confined to the built client", async (t) => {
  const app = await makeApp(":memory:", resolve("public"));
  t.after(() => app.close());
  assert.equal((await app.inject("/join.txt")).statusCode, 200);
  assert.equal((await app.inject("/.env")).statusCode, 403);
  for (const path of [
    "/server/api.ts",
    "/upstream/open-math-agents/NOTICE",
    "/package.json",
    "/workspace.sqlite",
  ]) {
    assert.equal((await app.inject(path)).statusCode, 404);
  }
});
