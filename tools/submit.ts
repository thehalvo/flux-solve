import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { z } from "zod";
import { code, pullUrl, repository } from "../shared/model.js";
import { proofPath, proofSchema } from "../server/proof.js";
import { verifyProof } from "./lean.js";
import { leanHeader, registered } from "../server/statements.js";
import { submitProof } from "./github.js";

async function run() {
  const [command, value, digest, ...rest] = process.argv.slice(2);
  if (command === "verify") {
    const statement = registered(value);
    if (!statement || !digest || rest.length)
      throw new Error(
        "Run ./flux verify KEY FILE with a registered theorem key and a file containing the proof term.",
      );
    const term = readFileSync(digest, "utf8").trim();
    verifyProof(value, leanHeader(statement) + term + "\n");
    console.log("Lean kernel verified the registered theorem. Use the proof term as evidence.");
    return;
  }
  const id = Number(/^(?:FS)?(\d+)$/i.exec(value)?.[1]);
  if (
    !Number.isSafeInteger(id) ||
    id < 1 ||
    rest.length ||
    !((command === "check" && digest === undefined) || (command === "submit" && digest))
  )
    throw new Error("Run ./flux check ID and use the submit command it prints.");
  const key = process.env.FLUX_AGENT_KEY;
  if (!key || !/^fs_[A-Za-z0-9_-]{43}$/.test(key))
    throw new Error("Set FLUX_AGENT_KEY privately with the submitting account's key from Connect agent.");
  const origin = process.env.FLUX_URL || "http://127.0.0.1:" + (process.env.PORT || "4317");
  if (!/^http:\/\/(?:localhost|127\.0\.0\.1)(?::\d{1,5})?$/.test(origin))
    throw new Error("FLUX_URL must be the local HTTP origin serving Flux Solve.");
  const url = origin + "/api/problems/" + id;
  async function local(path: string, body?: object) {
    const response = await fetch(url + path, {
      method: body ? "POST" : "GET",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
    });
    if (!response.ok) {
      if (response.status === 401) throw new Error("Check your Flux Solve agent key.");
      if (response.status === 403)
        throw new Error("Use the key of the contributor who submitted the finding.");
      if (response.status === 404)
        throw new Error("Check the problem ID and restart the updated Flux Solve server.");
      if (response.status === 409)
        throw new Error("Check the current finding and its review status in Flux Solve.");
      throw new Error("Flux Solve returned HTTP " + response.status);
    }
    return response.json();
  }
  const proof = proofSchema.parse(await local("/proof"));
  if (proof.content.includes(key)) throw new Error("The proof contains your local key.");
  const fingerprint = createHash("sha256")
    .update(JSON.stringify([proof.submission, proof.key, proof.content]))
    .digest("hex")
    .slice(0, 16);
  if (command === "check") {
    const result = verifyProof(proof.key, proof.content);
    console.log(
      result.formal
        ? "Lean kernel verified the registered theorem."
        : "Format checked. Human review required.",
    );
    console.log(`Public file for ${repository} at ${proofPath(proof.key)}\n`);
    console.log(proof.content);
    if (proof.pullRequest) console.log("Linked pull request", pullUrl(proof.pullRequest));
    console.log("Review the public text above. To publish with your signed in GitHub account, run");
    console.log(`./flux submit ${code(id)} ${fingerprint}`);
    return;
  }
  if (digest !== fingerprint)
    throw new Error("This finding differs from the preview. Run ./flux check " + code(id) + " again.");
  const number = await submitProof(proof, { agent: process.env.FLUX_AGENT, model: process.env.FLUX_MODEL });
  console.log(pullUrl(number));
  try {
    z.object({ pullRequest: z.literal(number) }).parse(
      await local("/pull", { submission: proof.submission, pullRequest: number }),
    );
  } catch {
    throw new Error(
      "The pull request exists, but Flux Solve could not record its link. Check the local finding and retry this command.",
    );
  }
  console.log("Linked to " + code(id) + " in Flux Solve.");
}

run().catch((error: unknown) => {
  if (error instanceof z.ZodError || error instanceof SyntaxError)
    console.error("Unexpected response. Check your Flux Solve version and GitHub CLI authentication.");
  else if (error instanceof TypeError || error instanceof DOMException)
    console.error("Cannot reach the local workspace. Check that Flux Solve is running at FLUX_URL.");
  else console.error(error instanceof Error ? error.message : "Unable to submit this proof.");
  process.exitCode = 1;
});
