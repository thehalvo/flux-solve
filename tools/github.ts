import { spawnSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";
import { z } from "zod";
import { pullUrl, repository } from "../shared/model.js";
import { blobId, proofPath, proofSchema, type Proof } from "../server/proof.js";
import { verifyProof } from "./lean.js";

export type GitHub = (path: string, body?: object) => unknown;

// Only the command line client runs gh. Keep proof text off the command line
// and keep the workspace credential out of the GitHub process.
export const github: GitHub = (path, body) => {
  const env: NodeJS.ProcessEnv = { ...process.env, GH_PROMPT_DISABLED: "1" };
  delete env.FLUX_AGENT_KEY;
  delete env.GH_DEBUG;
  const args = ["api", "--hostname", "github.com", "--include", path];
  if (body) args.push("--method", "POST", "--input", "-");
  const result = spawnSync("gh", args, {
    env,
    input: body ? JSON.stringify(body) : undefined,
    encoding: "utf8",
    timeout: 30000,
    maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error && "code" in result.error && result.error.code === "ENOENT")
    throw new Error("Install GitHub CLI and run gh auth login first.");
  const output = result.stdout ?? "";
  const status = /^HTTP\/\S+ (\d+)/.exec(output)?.[1];
  if (!body && status === "404") return null;
  if (result.status !== 0 || !status?.startsWith("2"))
    throw new Error(
      `GitHub request failed${status ? " (HTTP " + status + ")" : ""}. Check gh auth status and repository permissions, then retry.`,
    );
  const payload = output.replace(/^[\s\S]*?\r?\n\r?\n/, "");
  return JSON.parse(payload);
};

const sha = z.string().regex(/^[0-9a-f]{40}$/);
const login = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/);
const repo = z.object({ full_name: z.string() });
const ref = z.object({ object: z.object({ sha }) });
const pull = z.object({
  number: z.number().int().positive(),
  user: z.object({ login: z.string() }).nullable(),
  head: z.object({ ref: z.string(), sha, repo: repo.nullable() }),
  merged_at: z.string().nullable(),
});
const diff = z.object({
  files: z.array(z.object({ filename: z.string(), status: z.string(), sha })),
});
const upstream = "repos/" + repository;
const name = repository.split("/")[1];

async function prepareFork(api: GitHub, target: string) {
  if (target === repository) return;
  const path = "repos/" + target;
  let fork = api(path);
  if (!fork) {
    api(upstream + "/forks", { default_branch_only: true });
    for (let i = 1; i <= 5 && !fork; i++) {
      await delay(500 * i);
      fork = api(path);
    }
  }
  if (!fork) throw new Error("GitHub is still preparing your fork. Retry in a minute.");
  const info = repo.extend({ parent: repo.optional() }).parse(fork);
  if (info.full_name !== target || info.parent?.full_name !== repository)
    throw new Error("The repository under your account is not a fork of Flux Solve.");
}

function proofBlob(api: GitHub, target: string, base: string, tip: string, file: string) {
  const { files } = diff.parse(api(`repos/${target}/compare/${base}...${tip}?per_page=1`));
  if (files.length !== 1 || files[0].filename !== file || files[0].status !== "added")
    throw new Error("The submission branch must add only " + file + ". Check it on GitHub.");
  return files[0].sha;
}

function writeProof(api: GitHub, target: string, branch: string, tip: string, file: string, proof: Proof) {
  const response = api("graphql", {
    query: `mutation SubmitProof($input: CreateCommitOnBranchInput!) {
      createCommitOnBranch(input: $input) { commit { oid } }
    }`,
    variables: {
      input: {
        branch: { repositoryNameWithOwner: target, branchName: branch },
        expectedHeadOid: tip,
        message: { headline: "Submit proof for " + proof.key },
        fileChanges: { additions: [{ path: file, contents: Buffer.from(proof.content).toString("base64") }] },
      },
    },
  });
  return z
    .object({
      errors: z.never().optional(),
      data: z.object({ createCommitOnBranch: z.object({ commit: z.object({ oid: sha }) }) }),
    })
    .parse(response).data.createCommitOnBranch.commit.oid;
}

function label(value: string | undefined) {
  if (!value) return "unknown";
  if (!/^[a-zA-Z0-9][a-zA-Z0-9 ._+/-]{0,79}$/.test(value) || /fs_|gh[pousr]_|github_pat_/i.test(value))
    throw new Error("Use a short tool name and model ID without credentials.");
  return value;
}

export async function submitProof(
  input: Proof,
  attribution: { agent?: string; model?: string },
  api: GitHub = github,
) {
  const proof = proofSchema.parse(input);
  const result = verifyProof(proof.key, proof.content);
  const file = proofPath(proof.key);
  const branch = "flux/proof/" + proof.key;
  const body = [
    result.formal
      ? `Lean proof in \`${file}\` for the registered theorem. The project verifier will check the proof again.`
      : `Please review \`${file}\` against the acceptance criteria. A trusted human must review this argument. The repository owner can confirm their own review with a PR comment containing \`/flux approve FULL_HEAD_SHA\`. Use the full current commit ID.`,
    proof.agent
      ? `Agent: ${label(attribution.agent)}\nModel: ${label(attribution.model)}`
      : "Submitted by a human contributor.",
  ].join("\n\n");
  const blob = blobId(proof.content);
  const user = z.object({ login }).parse(api("user")).login;
  const target = user + "/" + name;
  const head = user + ":" + branch;
  const base = ref.parse(api(upstream + "/git/ref/heads/main")).object.sha;
  const published = api(`${upstream}/contents/${file}?ref=${base}`);

  // All clients use the same branch name for a given question, even across forks.
  let pending: z.infer<typeof pull> | undefined;
  for (let page = 1; ; page++) {
    const pulls = z
      .array(pull)
      .parse(api(`${upstream}/pulls?base=main&state=open&per_page=100&page=${page}`));
    for (const pr of pulls.filter((p) => p.head.ref === branch)) {
      if (pending || pr.user?.login !== user || pr.head.repo?.full_name !== target)
        throw new Error("A proof is already pending at " + pullUrl(pr.number));
      pending = pr;
    }
    if (pulls.length < 100) break;
  }
  if (!pending) {
    const closed = z
      .array(pull)
      .parse(api(`${upstream}/pulls?base=main&state=closed&head=${encodeURIComponent(head)}&per_page=1`))[0];
    if (closed) {
      if (
        closed.merged_at &&
        closed.user?.login === user &&
        published &&
        z.object({ sha }).parse(published).sha === blob &&
        (!proof.pullRequest || proof.pullRequest === closed.number)
      )
        return closed.number;
      throw new Error(
        "Check the previous closed pull request before submitting again. " + pullUrl(closed.number),
      );
    }
  }
  if (published) throw new Error("A proof already exists on main at " + file);
  if (proof.pullRequest && proof.pullRequest !== pending?.number)
    throw new Error("This finding is already linked to " + pullUrl(proof.pullRequest));

  await prepareFork(api, target);
  const remote = "repos/" + target + "/git";
  const current = api(remote + "/ref/heads/" + branch);
  if (!current && pending)
    throw new Error("The pull request branch is missing. Check " + pullUrl(pending.number));
  const tip = ref.parse(current ?? api(remote + "/refs", { ref: "refs/heads/" + branch, sha: base })).object
    .sha;
  if (pending && pending.head.sha !== tip)
    throw new Error("The submission branch changed. Retry after checking it.");

  // A retry after a lost response can resume after either branch creation or publication.
  const existing = tip === base ? null : proofBlob(api, target, base, tip, file);
  let commit = tip;
  if (existing !== blob) {
    const revision =
      pending && proof.previous?.pullRequest === pending.number && proof.previous.blob === existing;
    if ((existing && !revision) || proof.pullRequest)
      throw new Error("The remote proof differs from this submission. Check the branch before continuing.");
    commit = writeProof(api, target, branch, tip, file, proof);
    if (proofBlob(api, target, base, commit, file) !== blob)
      throw new Error("GitHub returned different proof content. Check the remote branch.");
  }
  if (pending) return pending.number;
  const created = pull.parse(
    api(upstream + "/pulls", {
      title: "Proof for " + proof.key,
      head: target === repository ? branch : head,
      base: "main",
      body,
    }),
  );
  if (
    created.user?.login !== user ||
    created.head.ref !== branch ||
    created.head.repo?.full_name !== target ||
    created.head.sha !== commit
  )
    throw new Error("Check the branch on " + pullUrl(created.number) + " before retrying.");
  return created.number;
}
