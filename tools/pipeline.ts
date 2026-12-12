import { z } from "zod";
import {
  account,
  pull,
  readBlob,
  receipt,
  receiptPrefix,
  sha,
  type ReadGitHub,
  type Receipt,
} from "../server/remote.js";
import { checkProof, fileKey, proofPath } from "../server/proof.js";
import { registered } from "../server/statements.js";
import { catalogue } from "../server/catalogue.js";

type Pull = z.infer<typeof pull>;
const review = z.object({ user: account.nullable(), state: z.string(), commit_id: sha.nullable() });
const comment = z.object({
  user: account.nullable(),
  body: z.string(),
  created_at: z.string(),
  updated_at: z.string(),
});

async function pages<T>(read: ReadGitHub, path: string, schema: z.ZodType<T>) {
  const results: T[] = [];
  for (let page = 1; page <= 20; page++) {
    const entries = z.array(schema).parse(await read(path + "?per_page=100&page=" + page));
    results.push(...entries);
    if (entries.length < 100) return results;
  }
  throw new Error("Too much review history to verify safely.");
}

async function decision(read: ReadGitHub, pr: Pull, formal: boolean, reviewers: readonly number[]) {
  const owner = pr.base.repo.owner;
  const latest = new Map<number, z.infer<typeof review>>();
  for (const r of await pages(read, "pulls/" + pr.number + "/reviews", review)) {
    if (!r.user || r.user.type !== "User" || r.user.id === pr.user.id) continue;
    if (["APPROVED", "CHANGES_REQUESTED", "DISMISSED"].includes(r.state)) latest.set(r.user.id, r);
  }
  let reviewer: string | null = null;
  for (const r of latest.values()) {
    if (r.state === "DISMISSED" || !r.user) continue;
    if (r.user.id !== owner.id && !reviewers.includes(r.user.id)) {
      const permission = z
        .object({ permission: z.string() })
        .parse(await read("collaborators/" + encodeURIComponent(r.user.login) + "/permission"));
      if (!["admin", "write", "maintain"].includes(permission.permission)) continue;
    }
    if (r.state === "CHANGES_REQUESTED") return null;
    if (r.commit_id === pr.head.sha) reviewer = r.user.login;
  }

  let command: string | undefined;
  for (const c of await pages(read, "issues/" + pr.number + "/comments", comment)) {
    if (c.user?.id !== owner.id || c.user.type !== "User" || c.created_at !== c.updated_at) continue;
    const match = /^\/flux (approve|hold) ([a-f0-9]{40})$/.exec(c.body.trim());
    if (match?.[2] === pr.head.sha) command = match[1];
  }
  if (command === "hold") return null;
  if (formal) return { method: "lean", reviewer: null } as const;
  if (reviewer) return { method: "review", reviewer } as const;
  if (command === "approve") return { method: "owner", reviewer: owner.login } as const;
  return null;
}

export type Inspection = {
  number: number;
  key: string;
  head: string;
  content: string;
  formal: boolean;
  acceptance: Receipt | null;
};

export async function inspectProof(
  read: ReadGitHub,
  number: number,
  expectedHead?: string,
  reviewers: readonly number[] = [],
): Promise<Inspection | null> {
  const pr = pull.parse(await read("pulls/" + z.number().int().positive().parse(number)));
  if (pr.number !== number || pr.state !== "open" || pr.merged || pr.draft) return null;
  if (expectedHead && pr.head.sha !== expectedHead)
    throw new Error("The proof changed. Check the latest revision.");
  if (pr.user.type !== "User") throw new Error("A proof needs a GitHub contributor account.");
  const files = await pages(
    read,
    "pulls/" + number + "/files",
    z.object({
      filename: z.string(),
      status: z.string(),
      sha: sha.optional(),
      previous_filename: z.string().optional(),
    }),
  );
  if (!files.some((f) => [f.filename, f.previous_filename].some((p) => p?.startsWith("proofs/"))))
    return null;
  if (files.length !== 1 || pr.changed_files !== 1 || files[0].status !== "added")
    throw new Error("Submit exactly one new proof file without other changes.");
  const file = files[0];
  const key = fileKey(file.filename);
  const hash = sha.parse(file.sha);
  const tree = z
    .object({
      truncated: z.literal(false),
      tree: z.array(
        z.object({
          path: z.string(),
          mode: z.string(),
          sha,
          type: z.string(),
        }),
      ),
    })
    .parse(await read("git/trees/" + pr.head.sha + "?recursive=1"));
  const entry = tree.tree.find((e) => e.path === file.filename);
  if (!entry || entry.type !== "blob" || entry.mode !== "100644" || entry.sha !== hash)
    throw new Error("Expected a regular proof file at the reviewed revision.");
  const content = await readBlob(read, hash);
  const { formal } = checkProof(key, content);
  const vote = await decision(read, pr, formal, reviewers);
  const acceptance = vote
    ? receipt.parse({ number, key, head: pr.head.sha, blob: hash, author: pr.user.login, ...vote })
    : null;
  return { number, key, head: pr.head.sha, content, formal, acceptance };
}

export function checkBase(key: string, exists: (path: string) => boolean) {
  if (exists(proofPath(key))) throw new Error("The proof is already on main.");
  for (const prerequisite of catalogue.find((p) => p.key === key)?.requires ?? []) {
    if (!exists(proofPath(prerequisite)))
      throw new Error("Waiting for prerequisite " + prerequisite + " on main.");
  }
}

export async function mergeChecked(
  read: ReadGitHub,
  put: (path: string, body: object) => Promise<unknown>,
  base: string,
  checked: Receipt,
  reviewers: readonly number[] = [],
) {
  const current = await inspectProof(read, checked.number, checked.head, reviewers);
  if (!current?.acceptance || JSON.stringify(current.acceptance) !== JSON.stringify(receipt.parse(checked)))
    throw new Error("Approval changed. Review the current proof before merging.");
  if (current.formal !== (checked.method === "lean") || current.formal !== Boolean(registered(checked.key)))
    throw new Error("The verification method changed.");
  const ref = z.object({ object: z.object({ sha }) }).parse(await read("git/ref/heads/main"));
  if (ref.object.sha !== sha.parse(base)) {
    // Another verified proof may have landed during this run. Never rely on a
    // truncated comparison or carry approval across changes to trusted code.
    const comparison = z
      .object({
        status: z.string(),
        merge_base_commit: z.object({ sha }),
        files: z.array(z.object({ filename: z.string(), status: z.string() })),
      })
      .parse(await read("compare/" + base + "..." + ref.object.sha + "?per_page=1"));
    if (
      comparison.status !== "ahead" ||
      comparison.merge_base_commit.sha !== base ||
      !comparison.files.length ||
      comparison.files.length >= 300 ||
      !comparison.files.every(
        (f) =>
          f.status === "added" && f.filename.startsWith("proofs/") && fileKey(f.filename) !== checked.key,
      )
    )
      throw new Error("Main changed. Run verification again against current main.");
  }
  const result = await put("pulls/" + checked.number + "/merge", {
    sha: checked.head,
    merge_method: "squash",
    commit_title: "Accept proof for " + checked.key + " (#" + checked.number + ")",
    commit_message: receiptPrefix + JSON.stringify(checked),
  });
  return z.object({ merged: z.literal(true), sha }).parse(result).sha;
}
