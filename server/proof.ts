import { createHash } from "node:crypto";
import { z } from "zod";
import type { Entry, Problem, Question } from "../shared/model.js";
import { catalogue } from "./catalogue.js";

export const proofSchema = z.strictObject({
  key: z.string().regex(/^[a-zA-Z][a-zA-Z0-9]{0,63}$/),
  content: z.string().max(24000),
  submission: z.number().int().positive(),
  agent: z.boolean(),
  pullRequest: z.number().int().positive().nullable(),
  previous: z
    .strictObject({
      pullRequest: z.number().int().positive(),
      blob: z.string().regex(/^[0-9a-f]{40}$/),
    })
    .optional(),
});
export type Proof = z.infer<typeof proofSchema>;
export const proofPath = (key: string) => `proofs/${key}.md`;
export function blobId(content: string) {
  return createHash("sha1")
    .update(`blob ${Buffer.byteLength(content)}\0`)
    .update(content)
    .digest("hex");
}

function statement(q: Question & { sourceUrl?: string | null }) {
  const source = q.sourceUrl ? `[${q.source}](${q.sourceUrl})` : q.source;
  return [
    "# " + q.title,
    q.area + (q.topic ? " · " + q.topic : ""),
    "## Question",
    q.prompt,
    "## Acceptance criteria",
    q.criteria,
    ...(source ? ["## Source", source] : []),
  ].join("\n\n");
}

// Local numbers can differ after a workspace upgrade. A contributor question has
// no catalogue key, so its public identity comes from the statement alone.
function communityKey(text: string) {
  return "community" + createHash("sha256").update(text).digest("hex").slice(0, 24);
}

const finding = "\n\n## Finding\n\n";
const supporting = "\n\n## Supporting work\n\n";

export function proofKey(problem: Problem) {
  const item = catalogue.find((q) => q.title === problem.title);
  return problem.origin === "Contributor question" || !item ? communityKey(statement(problem)) : item.key;
}

export function proofFor(problem: Problem, entry: Entry): Proof {
  return {
    key: proofKey(problem),
    content: statement(problem) + finding + entry.message + supporting + entry.evidence + "\n",
    submission: entry.id,
    agent: entry.agent,
    pullRequest: entry.pullRequest,
  };
}

export function checkProof(key: string, content: string) {
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]|\r(?!\n)/.test(content))
    throw new Error("Remove control characters before sharing this proof.");
  if (
    /(?:fs_[a-zA-Z0-9_-]{43}|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_|BEGIN [A-Z ]*PRIVATE KEY)/.test(content)
  )
    throw new Error("The proof appears to contain a credential. Remove it before publishing.");
  const [text, result, extra] = content.split(finding);
  const [claim, evidence, trailing] = result?.split(supporting) ?? [];
  if (
    extra !== undefined ||
    trailing !== undefined ||
    !claim ||
    !evidence ||
    [claim, evidence].some((s) => s.trim().length < 2 || s.trim().length > 6000)
  )
    throw new Error("Include one finding and one supporting argument, each between 2 and 6000 characters.");
  const seed = catalogue.find((q) => q.key === key);
  if (
    seed
      ? statement(seed) !== text
      : communityKey(text) !== key ||
        !text.startsWith("# ") ||
        !text.includes("\n\n## Question\n\n") ||
        !text.includes("\n\n## Acceptance criteria\n\n")
  )
    throw new Error("The proof does not match its question. Check the catalogue and the proof filename.");
}
