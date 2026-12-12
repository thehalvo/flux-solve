import Database from "better-sqlite3";
import {
  code,
  type Action,
  type Area,
  type Detail,
  type Entry,
  type Person,
  type Problem,
  type Question,
  type State,
  type Topic,
  type User,
  type Verification,
  type Workspace,
} from "../shared/model.js";
import { pickValued } from "./assignment.js";
import { catalogue } from "./catalogue.js";
import { blobId, proofFor, proofKey, proofPath } from "./proof.js";
import { registered, statements } from "./statements.js";
import type { AcceptedProof } from "./sync.js";

export class DeskError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
export type Actor = { handle: string; agent: boolean };
export type Change = {
  revision: number;
  message?: string;
  evidence?: string;
};
type Row = Omit<Problem, "requires" | "blocked" | "proposition" | "verification">;
type Decision = "claim" | "renew" | "release" | "submit" | "approve" | "return" | "note";
export const day = 86_400_000;
const accountsSchema = `
  CREATE TABLE people (
    handle TEXT PRIMARY KEY COLLATE NOCASE,
    password TEXT NOT NULL,
    agentKey TEXT UNIQUE
  ) STRICT;
  CREATE TABLE sessions (
    digest TEXT PRIMARY KEY,
    handle TEXT NOT NULL REFERENCES people(handle),
    expires INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX session_expiry ON sessions(expires);
`;

const problemSchema = `
  CREATE TABLE problems (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL UNIQUE COLLATE NOCASE,
    prompt TEXT NOT NULL,
    criteria TEXT NOT NULL,
    area TEXT NOT NULL CHECK (area IN ('Mathematics','Physics')),
    priority TEXT NOT NULL CHECK (priority IN ('High','Medium','Low')),
    topic TEXT NOT NULL,
    origin TEXT NOT NULL CHECK (origin IN ('Source question','Research extension','Contributor question')),
    source TEXT NOT NULL,
    sourceUrl TEXT,
    author TEXT REFERENCES people(handle),
    owner TEXT REFERENCES people(handle),
    state TEXT NOT NULL DEFAULT 'Open' CHECK (state IN ('Open','In progress','In review','Solved')),
    expires INTEGER,
    created INTEGER NOT NULL,
    updated INTEGER NOT NULL,
    revision INTEGER NOT NULL DEFAULT 1,
    CHECK ((state = 'In progress') = (expires IS NOT NULL)),
    CHECK ((state = 'Open') = (owner IS NULL))
  ) STRICT;
  CREATE TABLE requirements (
    problem INTEGER NOT NULL REFERENCES problems(id),
    prerequisite INTEGER NOT NULL REFERENCES problems(id),
    PRIMARY KEY (problem, prerequisite),
    CHECK (problem != prerequisite)
  ) STRICT;
  CREATE TABLE events (
    id INTEGER PRIMARY KEY,
    problem INTEGER NOT NULL REFERENCES problems(id),
    actor TEXT REFERENCES people(handle),
    agent INTEGER NOT NULL DEFAULT 0,
    kind TEXT NOT NULL,
    message TEXT NOT NULL,
    evidence TEXT NOT NULL,
    at INTEGER NOT NULL
  ) STRICT;
  CREATE INDEX history ON events(problem, id);
  CREATE INDEX event_actors ON events(actor, kind);
  CREATE INDEX expiring ON problems(expires) WHERE expires IS NOT NULL;
`;

// Every subject in the original catalogue was administrative. Preserve its entire
// history together so old assignments and prerequisites stay out of live queries.
const archiveOriginal = `
  ALTER TABLE problems RENAME TO archived_problems;
  ALTER TABLE requirements RENAME TO archived_requirements;
  ALTER TABLE events RENAME TO archived_events;
  DROP INDEX history;
  DROP INDEX event_actors;
  DROP INDEX expiring;
`;

export class Store {
  readonly db: Database.Database;
  constructor(
    file: string,
    private now = Date.now,
  ) {
    const db = (this.db = new Database(file, { timeout: 5000 }));
    db.pragma("foreign_keys = ON");
    db.pragma("journal_mode = WAL");
    db.pragma("synchronous = FULL");
    db.transaction(() => {
      const version = db.pragma("user_version", { simple: true });
      if (version === 4) return;
      if (version === 2 || version === 3) {
        this.addVerification(version === 2);
        return;
      }
      if (version !== 0 && version !== 1) throw new Error("Unsupported Flux Solve database version");
      db.exec(version === 0 ? accountsSchema : archiveOriginal);
      db.exec(problemSchema);
      if (version === 1) {
        // Bookmarks and shared links must never resolve to a different question.
        db.exec(`INSERT INTO sqlite_sequence(name,seq)
          SELECT 'problems',coalesce(max(id),0) FROM archived_problems`);
      }
      const ids = new Map<string, number>();
      for (const item of catalogue) {
        if (ids.has(item.key)) throw new Error("Duplicate catalogue key " + item.key);
        const id = this.insert(item, null);
        for (const key of item.requires ?? []) {
          const prerequisite = ids.get(key);
          if (!prerequisite) throw new Error("Missing earlier prerequisite " + key);
          this.link(id, prerequisite);
        }
        ids.set(item.key, id);
      }
      this.addVerification(true);
    }).immediate();
  }

  private addVerification(addLink: boolean) {
    if (addLink)
      this.db.exec(`ALTER TABLE events ADD COLUMN pullRequest INTEGER
      CHECK (pullRequest IS NULL OR (kind = 'submitted' AND pullRequest > 0))`);
    this.db.exec(`CREATE TABLE verified (
      problem INTEGER PRIMARY KEY REFERENCES problems(id),
      number INTEGER NOT NULL UNIQUE,
      author TEXT NOT NULL,
      method TEXT NOT NULL CHECK(method IN ('lean','review','owner')),
      reviewer TEXT,
      commitSha TEXT NOT NULL UNIQUE,
      mergedAt INTEGER NOT NULL
    ) STRICT`);
    this.db.pragma("user_version = 4");
  }

  close() {
    this.db.close();
  }

  private insert(q: Question & Partial<Pick<Problem, "origin" | "sourceUrl">>, author: string | null) {
    const at = this.now();
    const r = this.db
      .prepare(
        `INSERT INTO problems(title, prompt, criteria, area, priority, source, author, created, updated, topic, origin, sourceUrl)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        q.title,
        q.prompt,
        q.criteria,
        q.area,
        q.priority,
        q.source,
        author,
        at,
        at,
        q.topic ?? "",
        q.origin ?? "Contributor question",
        q.sourceUrl ?? null,
      );
    return Number(r.lastInsertRowid);
  }

  private link(id: number, required: number) {
    this.db.prepare("INSERT INTO requirements VALUES (?, ?)").run(id, required);
  }

  private log(problem: number, actor: Actor | null, kind: Action, message = "", evidence = "") {
    this.db
      .prepare(`INSERT INTO events(problem,actor,agent,kind,message,evidence,at) VALUES (?,?,?,?,?,?,?)`)
      .run(
        problem,
        actor?.handle ?? null,
        Number(actor?.agent ?? false),
        kind,
        message,
        evidence,
        this.now(),
      );
  }

  private expire() {
    const at = this.now();
    const expired = this.db
      .prepare(
        `UPDATE problems SET state='Open', owner=NULL, expires=NULL, updated=?, revision=revision+1
      WHERE expires <= ? RETURNING id`,
      )
      .all(at, at) as { id: number }[];
    for (const p of expired) this.log(p.id, null, "expired");
  }

  private latest<T>(run: () => T): T {
    return this.db
      .transaction(() => {
        this.expire();
        return run();
      })
      .immediate();
  }

  private questions(id?: number): Problem[] {
    const where = id === undefined ? "" : "WHERE p.id = ?";
    const args = id === undefined ? [] : [id];
    const rows = this.db
      .prepare(
        `SELECT p.*, (SELECT count(*) FROM events e WHERE e.problem=p.id AND e.kind='note') notes
      FROM problems p ${where} ORDER BY p.id`,
      )
      .all(...args) as Row[];
    const links = this.db
      .prepare(
        `SELECT r.problem, r.prerequisite, p.state FROM requirements r
      JOIN problems p ON r.prerequisite=p.id ${id === undefined ? "" : "WHERE r.problem = ?"} ORDER BY r.prerequisite`,
      )
      .all(...args) as { problem: number; prerequisite: number; state: State }[];
    const problems = new Map<number, Problem>(
      rows.map((row) => [row.id, { ...row, requires: [], blocked: false }]),
    );
    for (const link of links) {
      const target = problems.get(link.problem)!;
      target.requires.push(link.prerequisite);
      if (link.state !== "Solved") target.blocked = true;
    }
    const verified = this.db
      .prepare("SELECT * FROM verified" + (id === undefined ? "" : " WHERE problem=?"))
      .all(...args) as (Verification & { problem: number })[];
    for (const { problem, ...record } of verified) problems.get(problem)!.verification = record;
    for (const p of problems.values()) {
      const formal = registered(proofKey(p));
      if (formal) p.proposition = formal.proposition;
    }
    return [...problems.values()];
  }

  private question(id: number, revision?: number) {
    const p = this.questions(id)[0];
    if (!p) throw new DeskError(404, "Problem not found.");
    if (revision !== undefined && p.revision !== revision) {
      throw new DeskError(409, "This problem changed. Review the latest version and try again.");
    }
    return p;
  }

  private events(id?: number): Entry[] {
    const rows =
      id === undefined
        ? this.db.prepare("SELECT * FROM events ORDER BY id DESC LIMIT 100").all()
        : this.db.prepare("SELECT * FROM events WHERE problem=? ORDER BY id DESC").all(id);
    return (rows as Entry[]).map((e) => ({ ...e, agent: Boolean(e.agent) }));
  }

  workspace(me: User | null): Workspace {
    return this.latest(() => {
      const contributors = this.db
        .prepare(
          `SELECT u.handle,
        (SELECT count(*) FROM problems WHERE owner=u.handle AND state='In progress') active,
        (SELECT count(*) FROM problems WHERE owner=u.handle AND state='Solved') solved,
        (SELECT count(*) FROM events WHERE actor=u.handle AND kind IN ('approved','returned')) reviews,
        (SELECT count(*) FROM events WHERE actor=u.handle AND kind='note') notes
        FROM people u WHERE EXISTS(SELECT 1 FROM events WHERE actor=u.handle)
        ORDER BY solved DESC, reviews DESC, notes DESC, handle`,
        )
        .all() as Person[];
      const problems = this.questions();
      return {
        me,
        problems,
        activity: this.events(),
        contributors,
        statements: statements
          .filter((s) => !problems.some((p) => p.title.toLowerCase() === s.question.title.toLowerCase()))
          .map((s) => ({ key: s.key, title: s.question.title })),
      };
    });
  }

  list() {
    return this.latest(() => this.questions());
  }
  detail(id: number): Detail {
    return this.latest(() => {
      const problem = this.question(id);
      return { problem, history: this.events(id), proofPath: proofPath(proofKey(problem)) };
    });
  }

  private submission(actor: Actor, id: number) {
    const problem = this.question(id);
    if (problem.state !== "In review" && problem.state !== "Solved")
      throw new DeskError(409, "Submit a finding for local review first.");
    if (problem.owner !== actor.handle)
      throw new DeskError(403, "Only the contributor who submitted this finding can publish it.");
    const entry = this.db
      .prepare("SELECT * FROM events WHERE problem=? AND kind='submitted' ORDER BY id DESC LIMIT 1")
      .get(id) as Entry | undefined;
    if (!entry || entry.actor !== actor.handle) throw new DeskError(409, "No matching finding is available.");
    return { problem, entry: { ...entry, agent: Boolean(entry.agent) } };
  }

  proof(actor: Actor, id: number) {
    return this.db.transaction(() => {
      const { problem, entry } = this.submission(actor, id);
      const proof = proofFor(problem, entry);
      const previous = this.db
        .prepare(
          `SELECT * FROM events
        WHERE problem=? AND actor=? AND id < ? AND kind='submitted' AND pullRequest IS NOT NULL
        ORDER BY id DESC LIMIT 1`,
        )
        .get(id, actor.handle, entry.id) as Entry | undefined;
      if (previous?.pullRequest) {
        proof.previous = {
          pullRequest: previous.pullRequest,
          blob: blobId(proofFor(problem, previous).content),
        };
      }
      return proof;
    })();
  }

  linkPullRequest(actor: Actor, id: number, submission: number, number: number) {
    return this.db
      .transaction(() => {
        const { entry } = this.submission(actor, id);
        if (entry.id !== submission)
          throw new DeskError(409, "The finding changed. Check the latest submission.");
        if (entry.pullRequest && entry.pullRequest !== number)
          throw new DeskError(409, "A different pull request is already linked to this finding.");
        if (!entry.pullRequest)
          this.db.prepare("UPDATE events SET pullRequest=? WHERE id=?").run(number, entry.id);
        return { pullRequest: number };
      })
      .immediate();
  }

  acceptMerge(accepted: AcceptedProof) {
    return this.latest(() => {
      const { key, verification, content, message, evidence } = accepted;
      const p = this.questions().find((q) => proofKey(q) === key);
      if (!p || p.verification || p.blocked || p.state === "In progress") return false;
      const last = this.db
        .prepare("SELECT * FROM events WHERE problem=? AND kind='submitted' ORDER BY id DESC LIMIT 1")
        .get(p.id) as Entry | undefined;
      const matching =
        last &&
        last.actor === p.owner &&
        (!last.pullRequest || last.pullRequest === verification.number) &&
        proofFor(p, last).content === content;
      if (p.owner && !matching) return false;
      if (p.state === "Open" && last?.pullRequest === verification.number) return false;
      let owner = p.owner;
      if (owner && last) {
        this.db.prepare("UPDATE events SET pullRequest=? WHERE id=?").run(verification.number, last.id);
      } else {
        // The reserved prefix cannot be registered or used to sign in locally.
        owner = "@" + verification.author;
        this.db
          .prepare("INSERT INTO people(handle,password) VALUES (?, '') ON CONFLICT(handle) DO NOTHING")
          .run(owner);
        this.db
          .prepare(
            `INSERT INTO events(problem,actor,kind,message,evidence,at,pullRequest)
          VALUES (?,?,'submitted',?,?,?,?)`,
          )
          .run(p.id, owner, message, evidence, verification.mergedAt, verification.number);
      }
      this.db
        .prepare(
          `INSERT INTO verified(problem,number,author,method,reviewer,commitSha,mergedAt)
        VALUES (?,?,?,?,?,?,?)`,
        )
        .run(
          p.id,
          verification.number,
          verification.author,
          verification.method,
          verification.reviewer,
          verification.commitSha,
          verification.mergedAt,
        );
      this.transition(p.id, "Solved", owner, null);
      this.log(
        p.id,
        null,
        "merged",
        "GitHub pull request #" + verification.number + " merged. Credit to @" + verification.author + ".",
      );
      return true;
    });
  }

  exportData() {
    return this.latest(() => ({
      exported: new Date(this.now()).toISOString(),
      questions: this.questions(),
      history: (this.db.prepare("SELECT * FROM events ORDER BY id").all() as Entry[]).map((e) => ({
        ...e,
        agent: Boolean(e.agent),
      })),
    }));
  }

  create(actor: Actor, input: Question, parent?: { id: number; revision: number }) {
    if (actor.agent) throw new DeskError(403, "Sign in through the browser to add a problem.");
    return this.latest(() => {
      const existing = this.db.prepare("SELECT id FROM problems WHERE title=?").get(input.title) as
        { id: number } | undefined;
      if (existing)
        throw new DeskError(409, "A problem with this title already exists as " + code(existing.id) + ".");
      if (parent) {
        const p = this.question(parent.id, parent.revision);
        if (p.state !== "In progress" || p.owner !== actor.handle) {
          throw new DeskError(409, "Claim the parent problem before splitting it.");
        }
      }
      const id = this.insert(input, actor.handle);
      this.log(id, actor, "created", parent ? "Required by " + code(parent.id) : "");
      if (parent) {
        this.link(parent.id, id);
        this.transition(parent.id, "Open", null, null);
        this.log(
          parent.id,
          actor,
          "split",
          "Added " + code(id) + " as a prerequisite and released the assignment.",
        );
      }
      return this.question(id);
    });
  }

  private transition(id: number, state: State, handle: string | null, expires: number | null) {
    this.db
      .prepare(`UPDATE problems SET state=?, owner=?, expires=?, updated=?, revision=revision+1 WHERE id=?`)
      .run(state, handle, expires, this.now(), id);
  }

  private claim(actor: Actor, p: Problem) {
    if (p.state !== "Open" || p.blocked) throw new DeskError(409, "This problem is not ready to claim.");
    const row = this.db
      .prepare("SELECT count(*) n FROM problems WHERE owner=? AND state='In progress'")
      .get(actor.handle) as { n: number };
    if (row.n >= 3) throw new DeskError(409, "Finish or release one of your three active assignments first.");
    this.transition(p.id, "In progress", actor.handle, this.now() + day);
    this.log(p.id, actor, "claimed");
  }

  next(actor: Actor, area?: Area, topic?: Topic) {
    return this.latest(() => {
      const choice = pickValued(
        this.questions().filter((p) => (!area || p.area === area) && (!topic || p.topic === topic)),
      );
      if (!choice) throw new DeskError(409, "No matching problem is ready to claim.");
      this.claim(actor, choice);
      return this.question(choice.id);
    });
  }

  change(actor: Actor, id: number, action: Decision, input: Change) {
    return this.latest(() => {
      const p = this.question(id, input.revision);
      const holder = () => {
        if (p.state !== "In progress" || p.owner !== actor.handle) {
          throw new DeskError(403, "Only the current assignee can perform this action.");
        }
      };
      switch (action) {
        case "claim":
          this.claim(actor, p);
          break;
        case "renew":
          holder();
          this.transition(id, p.state, actor.handle, this.now() + day);
          this.log(id, actor, "renewed");
          break;
        case "release":
          holder();
          this.transition(id, "Open", null, null);
          this.log(id, actor, "released", input.message);
          break;
        case "note":
          if (!input.message) throw new DeskError(400, "Write a note first.");
          this.log(id, actor, "note", input.message);
          break;
        case "submit":
          holder();
          if (p.blocked) throw new DeskError(409, "Resolve the prerequisites first.");
          if (!input.message || !input.evidence)
            throw new DeskError(400, "Include a finding and the work that supports it.");
          this.transition(id, "In review", actor.handle, null);
          this.log(id, actor, "submitted", input.message, input.evidence);
          break;
        case "approve":
        case "return":
          if (actor.agent || actor.handle === p.owner) {
            throw new DeskError(403, "A different contributor must review this submission in the browser.");
          }
          if (p.state !== "In review") throw new DeskError(409, "There is no pending submission.");
          if (
            action === "approve" &&
            (p.proposition ||
              this.db
                .prepare(
                  "SELECT pullRequest FROM events WHERE problem=? AND kind='submitted' ORDER BY id DESC LIMIT 1",
                )
                .pluck()
                .get(id))
          )
            throw new DeskError(409, "This proof requires verification and merging on GitHub.");
          if (!input.message) throw new DeskError(400, "Explain the review decision.");
          this.transition(
            id,
            action === "approve" ? "Solved" : "Open",
            action === "approve" ? p.owner : null,
            null,
          );
          this.log(id, actor, action === "approve" ? "approved" : "returned", input.message);
          break;
      }
      return this.question(id);
    });
  }
}
