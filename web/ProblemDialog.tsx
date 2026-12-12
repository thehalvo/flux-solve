import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  CheckCheck,
  Clock3,
  FileText,
  GitBranch,
  Hand,
  MessageSquareText,
  Send,
  Undo2,
} from "lucide-react";
import { code, pullUrl, repository, type Detail, type Problem } from "../shared/model";
import { api, useAction, useDesk } from "./context";
import { AgentPrompt, AreaTag, Dialog, ErrorLine, PriorityTag, Save, Status, Timeline } from "./ui";

type Mode = "note" | "release" | "submit" | "approve" | "return";
const labels = {
  note: "Post note",
  release: "Release problem",
  submit: "Submit for review",
  approve: "Approve finding",
  return: "Request changes",
};
const prompts = {
  note: "Note for other contributors",
  release: "What remains unresolved?",
  submit: "Finding",
  approve: "How does the argument meet the acceptance criteria?",
  return: "What needs to change?",
};

export function ProblemDialog({ id }: { id: number }) {
  const { data, tick, go, open, reload } = useDesk();
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loadingError, setLoadingError] = useState("");
  const [mode, setMode] = useState<Mode | null>(null);
  const [notice, setNotice] = useState("");
  const [text, setText] = useState("");
  const [evidence, setEvidence] = useState("");
  const action = useAction();
  const input = useRef<HTMLTextAreaElement>(null);
  const revision = useRef(0);
  const me = data.me;
  useEffect(() => {
    const ctl = new AbortController();
    api<Detail>("problems/" + id, undefined, ctl.signal)
      .then((d) => {
        setDetail(d);
        setLoadingError("");
      })
      .catch((e) => {
        if (!ctl.signal.aborted) setLoadingError(e.message);
      });
    return () => ctl.abort();
  }, [id, tick]);
  useEffect(() => {
    if (mode) input.current?.focus();
  }, [mode]);
  const p = detail?.problem;
  function start(m: Mode | null) {
    if (!me && m) {
      open("login");
      return;
    }
    setMode(m);
    setNotice("");
    setText("");
    setEvidence("");
    action.clear();
    revision.current = p?.revision ?? 0;
  }
  function act(what: Mode | "renew" | "claim") {
    if (!p) return;
    if (!me) {
      open("login");
      return;
    }
    void action.run(async () => {
      const body = {
        revision: mode ? revision.current : p.revision,
        message: mode ? text.trim() : undefined,
        evidence: what === "submit" ? evidence.trim() : undefined,
      };
      const updated = await api<Problem>("problems/" + id + "/" + what, body);
      setDetail((d) => (d ? { ...d, problem: updated } : d));
      start(null);
      setNotice(
        what === "claim"
          ? "Claimed for 24 hours."
          : what === "renew"
            ? "Assignment extended for 24 hours."
            : what === "approve"
              ? "Approved. Credit is recorded."
              : what === "return"
                ? "Changes requested. The problem is open again."
                : what === "note"
                  ? "Note posted."
                  : what === "release"
                    ? "Released back to the desk."
                    : "Finding saved. Follow the GitHub submission steps to publish it.",
      );
      await reload();
    });
  }
  const mine = me && p?.owner === me.handle;
  const active = mine && p?.state === "In progress";
  const review = p?.state === "In review";
  const related = data.problems.filter((q) => q.requires.includes(id));
  const requirement = (q: Problem) => (
    <button key={q.id} className="requirement" onClick={() => go(q.id)}>
      <span>
        {code(q.id)} · {q.title}
      </span>
      <Status problem={q} />
      <ArrowUpRight size={15} />
    </button>
  );
  const submission = detail?.history.find((e) => e.kind === "submitted");
  const requiresGitHub = Boolean(p?.proposition || submission?.pullRequest);
  return (
    <Dialog title={"Problem " + code(id)} wide close={() => go()}>
      {loadingError && (
        <>
          <ErrorLine text={loadingError} />
          <button className="btn" onClick={reload}>
            Reload
          </button>
        </>
      )}
      {!p && !loadingError && <p role="status">Loading problem…</p>}
      {p && (
        <>
          <div className="line apart">
            <div className="line">
              <AreaTag area={p.area} />
              <PriorityTag priority={p.priority} />
              <Status problem={p} />
            </div>
            <Save problem={p} />
          </div>
          <div className="provenance">
            {p.topic && <>{p.topic} · </>}
            {p.origin}
          </div>
          <h1>{p.title}</h1>
          <p className="preserve">{p.prompt}</p>
          <div className="criteria">
            <h3>
              <CheckCheck size={17} />
              Acceptance criteria
            </h3>
            <p className="preserve">{p.criteria}</p>
          </div>
          {p.proposition && (
            <section className="publication">
              <h3>Registered Lean theorem</h3>
              <code>{p.proposition}</code>
              <p>
                Submit a single proof beginning with <code>by</code>. Flux supplies the theorem in{" "}
                <code>{detail?.proofPath}</code>.
              </p>
            </section>
          )}
          {p.source && (
            <p className="source">
              <FileText size={15} />
              {p.sourceUrl ? (
                <a href={p.sourceUrl} rel="noreferrer" target="_blank">
                  {p.source} <ArrowUpRight size={14} />
                </a>
              ) : (
                p.source
              )}
            </p>
          )}
          {p.author && <p>Added by {p.author}</p>}
          {p.requires.length > 0 && (
            <section>
              <h3>Prerequisites</h3>
              {data.problems.filter((q) => p.requires.includes(q.id)).map(requirement)}
            </section>
          )}
          {related.length > 0 && (
            <section>
              <h3>Required by</h3>
              {related.map(requirement)}
            </section>
          )}
          {p.owner && (
            <div className="ownership">
              <div>
                <strong>
                  {p.state === "Solved"
                    ? "Credit"
                    : active || p.state === "In progress"
                      ? "Assigned to"
                      : "Submitted by"}
                </strong>{" "}
                {p.owner}
              </div>
              {p.expires && (
                <span>
                  <Clock3 size={14} />
                  Until {new Date(p.expires).toLocaleString()}
                </span>
              )}
            </div>
          )}
          {(review || p.state === "Solved") && submission && (mine || submission.pullRequest) && (
            <section className="publication">
              <h3>GitHub submission</h3>
              {submission.pullRequest ? (
                <>
                  <a
                    className="inline"
                    target="_blank"
                    rel="noreferrer"
                    href={pullUrl(submission.pullRequest)}
                  >
                    Pull request #{submission.pullRequest} <ArrowUpRight size={15} />
                  </a>
                  {p.verification ? (
                    <p>
                      Submitted by @{p.verification.author}.{" "}
                      {p.verification.method === "lean"
                        ? "Verified by the Lean kernel."
                        : (p.verification.method === "owner" ? "Owner review" : "Independent review") +
                          " by @" +
                          p.verification.reviewer +
                          "."}{" "}
                      <a
                        className="inline"
                        href={"https://github.com/" + repository + "/commit/" + p.verification.commitSha}
                        target="_blank"
                        rel="noreferrer"
                      >
                        View merge <ArrowUpRight size={15} />
                      </a>
                    </p>
                  ) : (
                    <p>
                      {p.proposition ? (
                        "GitHub must verify this proof against the registered theorem."
                      ) : (
                        <>
                          Review this argument on GitHub. The owner can comment{" "}
                          <code>/flux approve FULL_HEAD_SHA</code> using the full current commit ID. A trusted
                          independent reviewer can also approve on GitHub.
                        </>
                      )}{" "}
                      Flux records the result after the workflow merges the proof.
                    </p>
                  )}
                </>
              ) : (
                <>
                  <p>
                    No pull request is linked yet. To share this proof publicly with {repository}, run{" "}
                    <code>./flux check {code(id)}</code> in the project folder with your agent key. Review the
                    text before running the printed submit command.
                  </p>
                  <AgentPrompt
                    instructions={`Read ${location.origin}/join.txt and follow the GitHub submission steps for my existing finding on ${code(id)} only. Preview it with ./flux check ${code(id)}, open the proof pull request and report its link. Do not claim another problem or submit the finding locally again.`}
                  />
                  <button className="inline" onClick={() => open("agents")}>
                    Connect agent
                  </button>
                </>
              )}
            </section>
          )}
          {(review || p.state === "Solved") && submission && (
            <div className="finding">
              <h3>Finding</h3>
              <p className="preserve">{submission.message}</p>
              <h3>Supporting work</h3>
              <p className="preserve">{submission.evidence}</p>
            </div>
          )}
          {p.blocked && <p>Resolve the remaining prerequisites before claiming this problem.</p>}
          {review && mine && !requiresGitHub && (
            <p>
              A different contributor can review an unpublished finding here. Linked proofs require GitHub
              review.
            </p>
          )}
          {mode ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act(mode);
              }}
            >
              <label>
                {prompts[mode]}
                <textarea
                  ref={input}
                  minLength={2}
                  maxLength={6000}
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  required
                />
              </label>
              {mode === "submit" && (
                <label>
                  {p.proposition ? "Lean proof" : "Supporting work"}
                  <textarea
                    minLength={2}
                    maxLength={6000}
                    rows={4}
                    placeholder={
                      p.proposition
                        ? "Start with by and include only the proof term."
                        : "Show the proof, derivation or counterexample. Cite any results you rely on."
                    }
                    value={evidence}
                    onChange={(e) => setEvidence(e.target.value)}
                    required
                  />
                </label>
              )}
              <small>
                All contributors on this computer can read the history.
                {mode === "return" &&
                  submission?.pullRequest &&
                  " This only reopens the local problem. Request changes on GitHub to block a merge."}
                {mode === "submit" &&
                  " This saves the finding locally. You can publish it to GitHub in a separate step."}
              </small>
              {revision.current !== p.revision && (
                <p role="alert">The assignment changed. Cancel this draft and review the latest version.</p>
              )}
              <div className="actions">
                <button
                  className="btn primary"
                  disabled={
                    action.busy ||
                    revision.current !== p.revision ||
                    text.trim().length < 2 ||
                    (mode === "submit" && evidence.trim().length < 2)
                  }
                >
                  <Send />
                  {labels[mode]}
                </button>
                <button className="btn" type="button" disabled={action.busy} onClick={() => start(null)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="actions">
              {p.state === "Open" && !p.blocked && (
                <button className="btn primary" disabled={action.busy} onClick={() => act("claim")}>
                  <Hand />
                  Claim problem
                </button>
              )}
              {active && (
                <>
                  <button className="btn primary" disabled={action.busy} onClick={() => start("submit")}>
                    <Send />
                    Submit finding
                  </button>
                  <button className="btn" disabled={action.busy} onClick={() => act("renew")}>
                    <Clock3 />
                    Renew
                  </button>
                  <button className="btn" disabled={action.busy} onClick={() => start("release")}>
                    <Undo2 />
                    Release
                  </button>
                  <button className="btn" disabled={action.busy} onClick={() => open("create", p)}>
                    <GitBranch />
                    Split problem
                  </button>
                </>
              )}
              {review && !mine && (
                <>
                  {!requiresGitHub && (
                    <button className="btn primary" onClick={() => start("approve")}>
                      <CheckCheck />
                      Approve finding
                    </button>
                  )}
                  <button className="btn" onClick={() => start("return")}>
                    Request changes
                  </button>
                </>
              )}
              <button className="btn" disabled={action.busy} onClick={() => start("note")}>
                <MessageSquareText />
                Add note
              </button>
            </div>
          )}
          <ErrorLine text={action.error} />
          {notice && (
            <p className="success" role="status">
              {notice}
            </p>
          )}
          <section className="history">
            <h3>Problem history</h3>
            {detail?.history.length ? <Timeline compact entries={detail.history} /> : <p>No activity yet.</p>}
          </section>
        </>
      )}
    </Dialog>
  );
}
