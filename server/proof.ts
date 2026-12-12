import { createHash } from "node:crypto";
import { z } from "zod";
import type { Entry, Problem, Question } from "../shared/model.js";
import { catalogue } from "./catalogue.js";
import { leanHeader, registered, statements } from "./statements.js";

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
export const proofPath = (key: string) => `proofs/${key}.${registered(key) ? "lean" : "md"}`;
export function fileKey(path: string) {
  const key = /^proofs\/([a-zA-Z][a-zA-Z0-9]{0,63})\.(?:lean|md)$/.exec(path)?.[1];
  if (!key || proofPath(key) !== path) throw new Error("Unexpected proof file or proof format.");
  return key;
}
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
  const formal = statements.find(
    (s) => s.question.title === problem.title && statement(s.question) === statement(problem),
  );
  if (formal) return formal.key;
  const item = catalogue.find((q) => q.title === problem.title);
  return problem.origin === "Contributor question" || !item ? communityKey(statement(problem)) : item.key;
}

export function proofFor(problem: Problem, entry: Entry): Proof {
  const key = proofKey(problem);
  const formal = registered(key);
  return {
    key,
    content: formal
      ? leanHeader(formal) + entry.evidence + "\n"
      : statement(problem) + finding + entry.message + supporting + entry.evidence + "\n",
    submission: entry.id,
    agent: entry.agent,
    pullRequest: entry.pullRequest,
  };
}

export function checkProof(key: string, content: string) {
  if (content.length > 24000) throw new Error("Invalid proof size.");
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]|\r(?!\n)/.test(content))
    throw new Error("Remove control characters before sharing this proof.");
  if (
    /(?:fs_[a-zA-Z0-9_-]{43}|gh[pousr]_[a-zA-Z0-9]{30,}|github_pat_|BEGIN [A-Z ]*PRIVATE KEY)/.test(content)
  )
    throw new Error("The proof appears to contain a credential. Remove it before publishing.");
  const formal = registered(key);
  if (formal) {
    const header = leanHeader(formal);
    const evidence = content.slice(header.length, -1);
    if (
      !content.startsWith(header) ||
      !content.endsWith("\n") ||
      !/^by\s/.test(evidence) ||
      evidence.length > 6000
    )
      throw new Error("Use the registered theorem and a single Lean proof starting with by.");
    if (
      /\b(sorry|admit|sorryAx|axiom|unsafe|partial|native_decide|run_tac|run_cmd|set_option|by_elab)\b/.test(
        evidence,
      )
    )
      throw new Error("The proof contains a prohibited Lean construct.");
    return { message: formal.proposition, evidence, formal: true };
  }
  const [text, result, extra] = content.split(finding);
  const [claim, evidence, trailing] = result?.split(supporting) ?? [];
  if (
    extra !== undefined ||
    trailing !== undefined ||
    !claim ||
    !evidence ||
    !evidence.endsWith("\n") ||
    [claim, evidence].some((s) => s.trim().length < 2 || s.trim().length > 6000)
  )
    throw new Error("Include one finding and one supporting argument, each between 2 and 6000 characters.");
  const seed = catalogue.find((q) => q.key === key);
  if (statements.some((s) => statement(s.question) === text))
    throw new Error("This question requires a Lean proof.");
  if (
    seed
      ? statement(seed) !== text
      : communityKey(text) !== key ||
        !text.startsWith("# ") ||
        !text.includes("\n\n## Question\n\n") ||
        !text.includes("\n\n## Acceptance criteria\n\n")
  )
    throw new Error("The proof does not match its question. Check the catalogue and the proof filename.");
  return { message: claim, evidence: evidence.slice(0, -1), formal: false };
}
