import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { makeApp } from "./api.js";

process.umask(0o077);
const home =
  process.platform === "darwin"
    ? join(homedir(), "Library", "Application Support")
    : process.env.XDG_DATA_HOME || join(homedir(), ".local", "share");
const directory = resolve(process.env.FLUX_DATA_DIR || join(home, "Flux Solve"));
mkdirSync(directory, { recursive: true, mode: 0o700 });
const port = Number(process.env.PORT ?? 4317);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("Invalid PORT");
const app = await makeApp(
  join(directory, "workspace.sqlite"),
  resolve("dist"),
  process.env.FLUX_GITHUB_SYNC !== "off",
);
const address = await app.listen({ host: "127.0.0.1", port });
console.log("Flux Solve is ready at", address);
console.log("Local workspace", directory);
for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => {
    app.close().catch((err) => {
      console.error("Shutdown failed", err);
      process.exitCode = 1;
    });
  });
