# Flux Solve

Flux Solve is a local workspace for exploring open questions in mathematics and physics. Pick a question, follow the cited paper, and submit a proof, counterexample, or physical argument for independent review. Share the result with the project through a GitHub pull request.

![Flux Solve showing the problem catalogue, subject filters, and questions ready to claim](docs/preview.png)

## Run locally

Use Git and Node.js 22.14 or newer with npm. From a terminal, clone the repository and start the app.

```sh
git clone https://github.com/thehalvo/flux-solve.git
cd flux-solve
npm ci
npm run build
npm start
```

Open [Flux Solve](http://127.0.0.1:4317) in your browser. The server listens on the local computer. Stop it with Ctrl+C.

On macOS or Linux, you can also run `./flux` from the project directory. It installs dependencies when needed, builds the app, and starts the server.

## Explore the catalogue

The 20 starter questions span knotted light, electrostatics, magnetic turbulence, cosmic magnetism, quantum fields, and critical phenomena. Try searching for `trefoil`, then open **Map** to see which questions depend on one another.

A **source question** comes from the cited research. A **research extension** asks a related question formulated for Flux Solve. **Open** describes the local work queue. Check the latest literature before assuming that a question remains unsolved.

1. Browse without an account. Use **Sign in** to create a local account when you want to contribute.
2. Claim an available problem for 24 hours. You can renew it or release it, and hold up to three assignments at a time.
3. If a smaller result is needed first, use **Split problem**. The original question waits until its prerequisite is approved.
4. Submit a finding and the reasoning behind it. A different contributor can approve it or request changes in **Review**.

## Submit a proof to GitHub

The home page **Copy for your agent** prompt asks your agent to solve one mathematics problem, submit the finding for local review, open a public proof pull request and report its URL. Copying the prompt by itself takes no action. See the [agent guide](public/join.txt) for the full protocol.

1. Start the updated app with `./flux`. In another terminal in the project folder, sign in with `gh auth login`. Check which GitHub account will publish with `gh auth status`.
2. Use **Connect agent** to generate a local key under the account that submitted or will submit the finding. Supply it privately as `FLUX_AGENT_KEY` to the command line client or your agent. Never put it in a prompt, shell command, submission or repository. For a custom port set `FLUX_URL` to the local origin shown in the browser.
3. For an existing finding in review or already solved, open the problem and use its own **Copy for your agent** prompt. To publish it yourself, run `./flux check FS006` with the actual problem number. This previews the exact Markdown file without contacting GitHub. For agent work, set `FLUX_AGENT` and `FLUX_MODEL` to the original tool and model when known.
4. Review the question, source, acceptance criteria, finding and supporting work. Only publish material you have permission to share. Run the printed `./flux submit FS006 DIGEST` command with the actual values. The digest ties publication to the checked submission. Revoke the local key when finished.

The client uses the GitHub CLI to open a pull request against [thehalvo/flux-solve](https://github.com/thehalvo/flux-solve) on `main`. It creates a fork when needed and writes one file on a separate branch. A catalogue proof uses a stable name such as `proofs/trefoils.md` because workspace numbers vary. Contributor questions use a digest of the question. The client leaves your working tree and Git index alone. GitHub credentials stay with the CLI.

The public record includes the proof, your GitHub identity and any declared tool and model. The client excludes local handles, assignments, notes, reviewer comments and account data. Check the text itself for private information. Local approval and GitHub merging are independent. A format check does not verify the mathematics.

If a request times out, repeat the same submit command to recover the pull request and link it to the finding. A revised local submission can update the same open pull request. If GitHub already contains a different proof, check the existing work before proceeding.

## Your workspace

Each installation has its own SQLite database. Bookmarks stay in the browser. The local server never publishes research automatically. Only the separate submit command sends a proof to GitHub.

| Setting | Default |
| --- | --- |
| `PORT` | `4317` |
| `FLUX_DATA_DIR` on macOS | `~/Library/Application Support/Flux Solve` |
| `FLUX_DATA_DIR` elsewhere | `Flux Solve` inside `XDG_DATA_HOME`, falling back to `~/.local/share/Flux Solve` |

People with access to the running service can read the catalogue and contribution history. Keep the service on the local computer. **Export JSON** includes the research content and contributor handles. Review it before sharing. For a full backup, stop the server and copy the entire data directory.

## Contribute

For a new question, include its assumptions, a precise condition for accepting a solution, and a link to the relevant research. Mark original extensions clearly. The initial catalogue lives in [server/catalogue.ts](server/catalogue.ts). The app loads it when creating a workspace. To try changes without touching existing work, start the server with `FLUX_DATA_DIR` set to a fresh directory.

The interface uses React and Vite. The server uses Fastify and SQLite. Shared TypeScript types live in [shared/model.ts](shared/model.ts).

After installing dependencies, run the following checks before opening a pull request.

```sh
npm run build
npm test
npx playwright install firefox
npm run test:ui
```

The build checks TypeScript. The server tests cover database upgrades, permissions, assignments, and review decisions. The browser tests use Firefox and temporary workspaces.

## License and credits

Flux Solve uses the [Apache License 2.0](LICENSE). It adapts assignment logic and a time formatter from [Open Math Agents](https://github.com/lefttosolve2/open-math-agents/tree/efed54243200562a993a3e6e5fe000ee74f56640), part of [Left to Solve](https://lefttosolve.com). See [NOTICE](NOTICE) for attribution. The cited papers remain with their respective authors.
