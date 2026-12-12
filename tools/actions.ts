import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import { githubRequest, receipt, sha } from "../server/remote.js";
import { repository } from "../shared/model.js";
import { checkBase, inspectProof, mergeChecked } from "./pipeline.js";
import { verifyProof } from "./lean.js";

const env = process.env;
const file = join(env.RUNNER_TEMP ?? ".", "fluxProof.json");
const read = (path: string) => githubRequest(path, env.GITHUB_TOKEN);
const positive = z.number().int().positive();

async function source() {
  const event = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH!, "utf8"));
  if (env.GITHUB_EVENT_NAME === "issue_comment") {
    if (!event.issue.pull_request || event.comment.user.id !== event.repository.owner.id) return;
    return { number: positive.parse(event.issue.number), head: undefined };
  }
  if (env.GITHUB_EVENT_NAME === "workflow_dispatch")
    return { number: positive.parse(Number(event.inputs.pull)), head: undefined };
  if (env.GITHUB_EVENT_NAME !== "workflow_run") throw new Error("Unknown workflow event.");
  const run = event.workflow_run;
  if (run.conclusion !== "success" || !["pull_request", "pull_request_review"].includes(run.event)) return;
  const prs = z
    .array(z.object({ number: positive, head: z.object({ sha }), base: z.object({ ref: z.string() }) }))
    .parse(run.pull_requests);
  const matches = prs.filter((p) => p.base.ref === "main");
  if (matches.length === 1) return { number: matches[0].number, head: matches[0].head.sha };
  // Fork workflow runs can omit pull request metadata.
  const head = sha.parse(run.head_sha);
  const candidates = z
    .array(z.object({ number: positive, head: z.object({ sha }), base: z.object({ ref: z.string() }) }))
    .parse(await read("commits/" + head + "/pulls"))
    .filter((p) => p.base.ref === "main" && p.head.sha === head);
  if (candidates.length === 1) return { number: candidates[0].number, head };
}

async function run() {
  if (env.GITHUB_REPOSITORY !== repository || env.GITHUB_REF !== "refs/heads/main")
    throw new Error("Run the trusted workflow from main in the official repository.");
  const mode = process.argv[2];
  if (mode === "kernel") {
    const { key, content } = JSON.parse(readFileSync(file, "utf8"));
    if (!verifyProof(key, content).formal) throw new Error("Missing formal statement.");
    appendFileSync(env.GITHUB_STEP_SUMMARY!, "Lean verified the registered proposition and its axioms.\n");
    return;
  }
  if (!env.GITHUB_TOKEN) throw new Error("Missing workflow token.");
  const reviewers = z.array(positive).parse(JSON.parse(env.FLUX_REVIEWER_IDS || "[]"));
  if (mode === "merge") {
    const checked = receipt.parse(JSON.parse(env.FLUX_CHECKED!));
    checkBase(checked.key, existsSync);
    const merged = await mergeChecked(
      read,
      (path, body) => githubRequest(path, env.GITHUB_TOKEN, body),
      sha.parse(env.GITHUB_SHA),
      checked,
      reviewers,
    );
    appendFileSync(env.GITHUB_STEP_SUMMARY!, "Merged proof #" + checked.number + " at " + merged + ".\n");
    return;
  }
  if (mode !== "inspect") throw new Error("Unknown workflow step.");
  const ref = await source();
  if (!ref) return;
  const submission = await inspectProof(read, ref.number, ref.head, reviewers);
  if (!submission) return;
  checkBase(submission.key, existsSync);
  const { key, number, head, formal, acceptance, content } = submission;
  if (formal) writeFileSync(file, JSON.stringify({ key, content }), { flag: "wx", mode: 0o600 });
  appendFileSync(
    env.GITHUB_OUTPUT!,
    "formal=" + formal + "\nchecked=" + (acceptance ? JSON.stringify(acceptance) : "") + "\n",
  );
  const notes = ["## Proof #" + number + " for " + key, "Current revision \`" + head + "\`"];
  if (!formal)
    notes.push(
      "Format verified. A human must check the argument. The owner can confirm review by commenting \`/flux approve " +
        head +
        "\` on the pull request.",
    );
  notes.push(
    acceptance
      ? "Verification method is " + acceptance.method + "."
      : "Waiting for review or release of a hold.",
  );
  if (env.GITHUB_EVENT_NAME === "workflow_dispatch" && env.FLUX_MERGE !== "true")
    notes.push("Preview only. Merging is disabled for this run.");
  appendFileSync(env.GITHUB_STEP_SUMMARY!, notes.join("\n\n") + "\n");
}

run().catch((error: unknown) => {
  console.error("Verification stopped.", error instanceof Error ? error.message : "Unexpected failure.");
  process.exitCode = 1;
});
