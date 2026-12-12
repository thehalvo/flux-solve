import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { checkProof } from "../server/proof.js";
import { registered } from "../server/statements.js";

export function verifyProof(key: string, content: string) {
  const parsed = checkProof(key, content);
  const formal = registered(key);
  if (!formal) return parsed;
  const cwd = mkdtempSync(join(tmpdir(), "fluxlean."));
  try {
    const version = readFileSync(new URL("../lean-toolchain", import.meta.url), "utf8").trim();
    const env = {
      PATH: process.env.PATH,
      HOME: process.env.HOME,
      ELAN_HOME: process.env.ELAN_HOME,
      ELAN_TOOLCHAIN: version,
    };
    const binary = process.env.FLUX_LEAN || "lean";
    const installed = spawnSync(binary, ["--short-version"], { cwd, env, encoding: "utf8", timeout: 15000 });
    if (installed.status !== 0 || installed.stdout.trim() !== version.split(":v")[1])
      throw new Error("Install the pinned Lean toolchain with elan toolchain install " + version);
    writeFileSync(join(cwd, "target"), formal.proposition);
    writeFileSync(join(cwd, "proof"), parsed.evidence);
    writeFileSync(join(cwd, "Verify.lean"), readFileSync(new URL("./Verify.lean", import.meta.url)));
    const check = spawnSync(binary, ["-j1", "-M1536", "-T5000000", "Verify.lean"], {
      cwd,
      env,
      timeout: 60000,
      maxBuffer: 262144,
      encoding: "utf8",
      killSignal: "SIGKILL",
    });
    if (check.status !== 0 || check.stdout.trim() !== "Flux kernel verified" || check.stderr.trim())
      throw new Error(
        "Lean verification failed. " +
          (check.error?.message || check.stdout || check.stderr || "Check the proof and its resource usage.")
            .slice(0, 1200)
            .replace(/[\r\n]+/g, " "),
      );
    return parsed;
  } finally {
    rmSync(cwd, { recursive: true, force: true });
  }
}
