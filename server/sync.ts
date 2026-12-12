import { z } from "zod";
import { checkProof, proofKey, proofPath } from "./proof.js";
import { githubRequest, pull, readBlob, receipt, receiptPrefix, sha, type ReadGitHub } from "./remote.js";
import type { Store } from "./store.js";
import type { Verification } from "../shared/model.js";

export type AcceptedProof = {
  key: string;
  content: string;
  message: string;
  evidence: string;
  verification: Verification;
};

const history = z.array(z.object({ sha, commit: z.object({ message: z.string() }) }));
const detail = z.object({
  sha,
  files: z.array(z.object({ filename: z.string(), sha, status: z.string() })).length(1),
});

export async function syncProofs(store: Store, read: ReadGitHub) {
  const remaining = new Set(
    store
      .list()
      .filter((p) => !p.verification && p.state !== "In progress")
      .map(proofKey),
  );
  const deferred: AcceptedProof[] = [];
  let updated = 0;
  // Read public history on main. Local assignments, handles and PR links never select a remote URL.
  for (let page = 1; remaining.size; page++) {
    const commits = history.parse(await read("commits?sha=main&path=proofs&per_page=100&page=" + page));
    for (const commit of commits) {
      const line = commit.commit.message.split("\n").find((s) => s.startsWith(receiptPrefix));
      if (!line) continue;
      let candidate: unknown;
      try {
        candidate = JSON.parse(line.slice(receiptPrefix.length));
      } catch {
        continue;
      }
      const parsed = receipt.safeParse(candidate);
      if (!parsed.success || !remaining.has(parsed.data.key)) continue;
      const r = parsed.data;
      const pr = pull.extend({ merged_at: z.string().nullable() }).parse(await read("pulls/" + r.number));
      if (
        !pr.merged ||
        !pr.merged_at ||
        pr.state !== "closed" ||
        pr.number !== r.number ||
        pr.merged_by?.login !== "github-actions[bot]" ||
        pr.merged_by.type !== "Bot" ||
        pr.merge_commit_sha !== commit.sha ||
        pr.head.sha !== r.head ||
        pr.changed_files !== 1 ||
        pr.user.login !== r.author ||
        pr.user.type !== "User"
      )
        continue;
      if (r.method === "owner" && r.reviewer !== pr.base.repo.owner.login) continue;
      if (r.method === "review" && (!r.reviewer || r.reviewer === r.author)) continue;
      const merged = detail.safeParse(await read("commits/" + commit.sha));
      if (!merged.success || merged.data.sha !== commit.sha) continue;
      const file = merged.data.files[0];
      if (file.status !== "added" || file.filename !== proofPath(r.key) || file.sha !== r.blob) continue;
      const content = await readBlob(read, r.blob);
      const { formal, message, evidence } = checkProof(r.key, content);
      const mergedAt = Date.parse(pr.merged_at);
      if (!Number.isFinite(mergedAt) || formal !== (r.method === "lean") || (formal && r.reviewer)) continue;
      const accepted = {
        key: r.key,
        content,
        message,
        evidence,
        verification: {
          number: r.number,
          author: r.author,
          method: r.method,
          reviewer: r.reviewer,
          commitSha: commit.sha,
          mergedAt,
        },
      };
      // Keep progress even if the public API quota runs out midway through history.
      if (store.acceptMerge(accepted)) updated++;
      else deferred.push(accepted);
      remaining.delete(r.key);
    }
    if (commits.length < 100) break;
  }

  // Replay prerequisites before the results that use them, including locally split questions.
  let waiting = deferred.reverse();
  while (waiting.length) {
    const pending = waiting.filter((proof) => !store.acceptMerge(proof));
    if (waiting.length === pending.length) break;
    updated += waiting.length - pending.length;
    waiting = pending;
  }
  return { updated, waiting: waiting.length };
}

export function startSync(store: Store) {
  const state = { checked: null as number | null, error: "", running: false };
  const controller = new AbortController();
  let last = 0;
  let current: Promise<void> | undefined;
  function run() {
    if (state.running || Date.now() - last < 60000) return current;
    last = Date.now();
    state.running = true;
    current = syncProofs(store, (path) => githubRequest(path, undefined, undefined, controller.signal))
      .then((result) => {
        state.checked = Date.now();
        state.error = result.waiting
          ? "Some merged proofs are waiting for local prerequisites or conflict with local work."
          : "";
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        state.error = "GitHub sync is unavailable. The workspace will retry automatically.";
        console.error("Proof sync failed", err instanceof Error ? err.message : "Unexpected error");
      })
      .finally(() => {
        state.running = false;
      });
    return current;
  }
  const timer = setInterval(run, 300000);
  timer.unref();
  void run();
  return {
    state,
    run,
    async close() {
      clearInterval(timer);
      controller.abort();
      await current;
    },
  };
}
