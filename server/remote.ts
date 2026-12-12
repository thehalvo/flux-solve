import { z } from "zod";
import { repository } from "../shared/model.js";
import { blobId } from "./proof.js";

export const sha = z.string().regex(/^[a-f0-9]{40}$/);
const login = z.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9-]{0,38}$/);
export const receipt = z.strictObject({
  number: z.number().int().positive(),
  key: z.string().regex(/^[a-zA-Z][a-zA-Z0-9]{0,63}$/),
  head: sha,
  blob: sha,
  author: login,
  method: z.enum(["lean", "review", "owner"]),
  reviewer: login.nullable(),
});
export type Receipt = z.infer<typeof receipt>;
export const receiptPrefix = "Flux Solve verification v1 ";
export const account = z.object({ login: z.string(), type: z.string(), id: z.number().int().positive() });
export const pull = z.object({
  number: z.number().int().positive(),
  state: z.enum(["open", "closed"]),
  draft: z.boolean(),
  merged: z.boolean(),
  merged_by: account.nullable(),
  merge_commit_sha: sha.nullable(),
  user: account,
  base: z.object({
    ref: z.literal("main"),
    repo: z.object({ full_name: z.literal(repository), owner: account }),
  }),
  head: z.object({ sha }),
  changed_files: z.number().int(),
});
export type ReadGitHub = (path: string) => Promise<unknown>;

export async function githubRequest(path: string, token?: string, body?: object, signal?: AbortSignal) {
  const response = await fetch("https://api.github.com/repos/" + repository + "/" + path, {
    redirect: "error",
    signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]),
    method: body ? "PUT" : "GET",
    headers: {
      "User-Agent": "FluxSolve",
      Accept: "application/vnd.github+json",
      ...(token ? { Authorization: "Bearer " + token } : {}),
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body: body && JSON.stringify(body),
  });
  if (!response.ok) throw new Error("GitHub returned HTTP " + response.status + " for " + path.split("?")[0]);
  return response.json() as Promise<unknown>;
}

export async function readBlob(read: ReadGitHub, expected: string) {
  const blob = z
    .object({
      encoding: z.literal("base64"),
      size: z.number().int().min(1).max(96000),
      content: z.string().max(140000),
      sha,
    })
    .parse(await read("git/blobs/" + sha.parse(expected)));
  const bytes = Buffer.from(blob.content, "base64");
  const content = new TextDecoder("utf8", { fatal: true }).decode(bytes);
  if (bytes.length !== blob.size || blob.sha !== expected || blobId(content) !== expected)
    throw new Error("Unexpected GitHub proof content.");
  return content;
}
