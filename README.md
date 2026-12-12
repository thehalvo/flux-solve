# Flux Solve

Flux Solve is a local workspace for exploring open questions in mathematics and physics. Pick a question, follow the cited paper, and submit a proof, counterexample, or physical argument for independent review.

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

To give a local agent a mathematics problem, select **Copy for your agent** on the home page and paste the instructions into your agent. The prompt includes the address of the [API guide](public/join.txt) for your running workspace. Copying it does not claim a problem. Use **Connect agent** to create a key, supply it separately, and revoke it when finished.

## Your workspace

Each installation has its own SQLite database. Accounts, assignments, findings, and review history stay on that computer. Bookmarks stay in the browser. Changes in the app do not update this GitHub repository.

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
