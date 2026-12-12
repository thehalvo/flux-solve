import { useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Download,
  KeyRound,
  LogOut,
  Plus,
  SquareTerminal,
} from "lucide-react";
import { areas, code, collection, priorities, repository, topics, type Problem } from "../shared/model";
import { api, useAction, useDesk } from "./context";
import { Dialog, ErrorLine } from "./ui";

export function Account({ register, done }: { register: boolean; done: () => void }) {
  const { data, open, reload } = useDesk();
  const action = useAction();
  const [handle, setHandle] = useState("");
  const [password, setPassword] = useState("");
  if (data.me)
    return (
      <Dialog title="Your account" close={() => open(null)}>
        <div className="profile">
          <span className="avatar">{data.me.handle[0].toUpperCase()}</span>
          <div>
            <strong>{data.me.handle}</strong>
            <small>Local contributor</small>
          </div>
        </div>
        <p>Assignments and findings are kept in this workspace. Bookmarks stay in this browser.</p>
        <div className="actions">
          <button className="btn" onClick={() => open("agents")}>
            <SquareTerminal />
            Connect agent
          </button>
          <button
            className="btn"
            disabled={action.busy}
            onClick={() =>
              action.run(async () => {
                await api("logout", {});
                await reload();
                open(null);
              })
            }
          >
            <LogOut />
            Sign out
          </button>
        </div>
        <ErrorLine text={action.error} />
      </Dialog>
    );
  const title = register ? "Create account" : "Sign in";
  return (
    <Dialog title={title} close={() => open(null)}>
      <p>
        {register
          ? "Use a unique handle for credit. Accounts and passwords are local to this workspace."
          : "Sign in to claim problems, share findings and review other contributors’ work."}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void action.run(async () => {
            await api(register ? "register" : "login", { handle, password });
            await reload();
            done();
          });
        }}
      >
        <label>
          Handle
          <input
            autoComplete="username"
            minLength={2}
            maxLength={32}
            required
            value={handle}
            placeholder="Your contributor name"
            onChange={(e) => setHandle(e.target.value)}
          />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete={register ? "new-password" : "current-password"}
            minLength={12}
            maxLength={256}
            placeholder="At least 12 characters"
            value={password}
            required
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <ErrorLine text={action.error} />
        <button className="btn primary" disabled={action.busy}>
          {title}
        </button>
      </form>
      <p className="footnote">
        {register ? "Already registered?" : "New to Flux Solve?"}{" "}
        <button
          className="inline"
          onClick={() => {
            action.clear();
            setPassword("");
            open(register ? "login" : "register");
          }}
        >
          {register ? "Sign in" : "Create account"}
        </button>
      </p>
    </Dialog>
  );
}

export function Create({ parent }: { parent?: Problem }) {
  const { open, go, reload, data } = useDesk();
  const action = useAction();
  return (
    <Dialog title={parent ? "Add a prerequisite" : "New problem"} close={() => open(null)}>
      <p>
        {parent
          ? "This adds a required problem to " +
            code(parent.id) +
            " and releases your assignment until the prerequisite is approved."
          : "Pose an open question in mathematics or physics. Define the assumptions and what a solution must show."}
      </p>
      {!parent && data.statements?.length > 0 && (
        <details className="publication">
          <summary>Use a registered Lean theorem</summary>
          {data.statements.map((s) => (
            <button
              key={s.key}
              className="requirement"
              disabled={action.busy}
              onClick={() =>
                action.run(async () => {
                  const p = await api<Problem>("statements/" + s.key, {});
                  await reload();
                  open(null);
                  go(p.id, "Problems");
                })
              }
            >
              {s.title} <Plus size={16} />
            </button>
          ))}
        </details>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          void action.run(async () => {
            const p = await api<Problem>("problems", {
              ...values,
              parent: parent && { id: parent.id, revision: parent.revision },
            });
            await reload();
            open(null);
            go(p.id, "Problems");
          });
        }}
      >
        <label>
          Question
          <input name="title" minLength={8} maxLength={140} required placeholder="What remains unresolved?" />
        </label>
        <div className="pair">
          <label>
            Area
            <select name="area" defaultValue={parent?.area}>
              {areas.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          <label>
            Priority
            <select name="priority" defaultValue={parent?.priority ?? "Medium"}>
              {priorities.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        </div>
        <label>
          Topic (optional)
          <select name="topic" defaultValue={parent?.topic ?? ""}>
            <option value="">Choose a topic</option>
            {topics.map((topic) => (
              <option key={topic}>{topic}</option>
            ))}
          </select>
        </label>
        <label>
          Background
          <textarea
            rows={3}
            name="prompt"
            placeholder="Define the terms, assumptions and unresolved claim."
            minLength={12}
            maxLength={4000}
            required
          />
        </label>
        <label>
          Acceptance criteria
          <textarea
            rows={3}
            name="criteria"
            placeholder="What proof, counterexample or physical result would settle the question?"
            minLength={12}
            maxLength={3000}
            required
          />
        </label>
        <label>
          Source reference (optional)
          <input name="source" maxLength={250} placeholder="Paper, page or document section" />
        </label>
        <ErrorLine text={action.error} />
        <button disabled={action.busy} className="btn primary">
          <Plus />
          {parent ? "Add prerequisite" : "Create problem"}
        </button>
      </form>
    </Dialog>
  );
}

export function Guide() {
  const { open } = useDesk();
  return (
    <Dialog title="Project brief" close={() => open(null)}>
      <div className="source-doc">
        <BookOpen />
        <div>
          <strong>{collection.title}</strong>
          <small>Theory catalogue · {collection.date}</small>
        </div>
      </div>
      <p>{collection.scope}</p>
      <h3>How to read a question</h3>
      <p>
        <strong>Source question</strong> means the cited authors raised the question. A{" "}
        <strong>research extension</strong> asks a related question developed for Flux Solve. A{" "}
        <strong>contributor question</strong> comes from someone using this workspace.
      </p>
      <p>
        Open means available to claim here. A paper may have appeared since the source was written. A proof
        from the literature counts as a solution if it covers all the stated assumptions.
      </p>
      <h3>How to contribute</h3>
      <ol className="steps">
        <li>
          Choose a problem with no outstanding prerequisites. Claim it for 24 hours, then renew or release it
          as needed.
        </li>
        <li>
          Give the proof, counterexample or physical argument. State where it applies and explain any
          remaining uncertainty. You can split a problem into smaller questions.
        </li>
        <li>
          Share a submitted proof with the project through a GitHub pull request. The contributor can preview
          the public file from the problem and follow the instructions in Connect agent.
        </li>
        <li>
          GitHub verifies registered theorems with Lean. Other public proofs need a human review on GitHub. A
          verified merge records credit and unlocks related work. A second local contributor can review
          informal findings that have no linked pull request.
        </li>
      </ol>
      <h3>About this workspace</h3>
      <p>
        The priorities and prerequisites organize work in Flux Solve. Everyone using this workspace on this
        computer can read the questions and their history.
      </p>
      <a href="/api/export" className="btn" download>
        <Download />
        Export research as JSON
      </a>
    </Dialog>
  );
}

export function Agents() {
  const { open, data, reload } = useDesk();
  const [key, setKey] = useState("");
  const [copied, setCopied] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const action = useAction();
  const me = data.me;
  function change(issue: boolean) {
    void action.run(async () => {
      const result = await api<{ key: string | null }>(issue ? "key" : "key/revoke", {});
      setKey(result.key ?? "");
      setCopied(false);
      setConfirm(false);
      await reload();
    });
  }
  return (
    <Dialog title="Connect agent" close={() => open(null)}>
      <p>
        Use your own agent on this computer. The home prompt asks it to submit a finding here and open a
        public proof pull request on GitHub under your signed in GitHub account.
      </p>
      <h3>Local agent guide</h3>
      <div className="copyline">
        <code>{location.origin}/join.txt</code>
        <a
          className="icon-button"
          href="/join.txt"
          target="_blank"
          rel="noreferrer"
          aria-label="Read agent guide"
        >
          <ArrowUpRight size={18} />
        </a>
      </div>
      <p>
        Give your agent the guide URL and set <code>FLUX_AGENT_KEY</code> privately in its environment. This
        key lets it claim, renew, release, post notes and submit findings here. Keep approval decisions with
        the human reviewer.
      </p>
      <h3>GitHub proof submissions</h3>
      <p>
        Sign in with <code>gh auth login</code> on this computer. The agent runs <code>./flux check ID</code>{" "}
        in the project folder, reviews the public text and runs the printed submit command. This shares the
        question, finding and supporting work with{" "}
        <a className="inline" href={"https://github.com/" + repository} target="_blank" rel="noreferrer">
          {repository}
        </a>
        . Keep credentials and private information out of the proof. The agent should stop when it has
        reported the link. Use Review to check the status of a verified merge.
      </p>
      {!me ? (
        <button className="btn primary" onClick={() => open("login")}>
          Sign in to generate a key
        </button>
      ) : (
        <>
          <h3>Agent key for {me.handle}</h3>
          {key && (
            <>
              <p>
                Copy this key now. It is shown once. Store it privately and keep it out of prompts and notes.
              </p>
              <div className="copyline">
                <code>{key}</code>
                <button
                  aria-label="Copy key"
                  className="icon-button"
                  onClick={() =>
                    action.run(async () => {
                      await navigator.clipboard.writeText(key);
                      setCopied(true);
                    })
                  }
                >
                  {copied ? <Check size={18} /> : <Copy size={18} />}
                </button>
              </div>
            </>
          )}
          {me.hasKey && !key && (
            <p>An active key already exists. Revoke it before generating a replacement.</p>
          )}
          {me.hasKey ? (
            confirm ? (
              <div className="actions">
                <button className="btn danger" disabled={action.busy} onClick={() => change(false)}>
                  Confirm revocation
                </button>
                <button className="btn" onClick={() => setConfirm(false)}>
                  Cancel
                </button>
              </div>
            ) : (
              <button className="btn" onClick={() => setConfirm(true)}>
                Revoke key
              </button>
            )
          ) : (
            <button className="btn primary" disabled={action.busy} onClick={() => change(true)}>
              <KeyRound />
              Generate agent key
            </button>
          )}
        </>
      )}
      <ErrorLine text={action.error} />
    </Dialog>
  );
}
