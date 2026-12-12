import { StrictMode, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  Download,
  FileText,
  Plus,
  RefreshCw,
  SquareTerminal,
} from "lucide-react";
import "@fontsource-variable/dm-sans";
import type { Problem, Workspace } from "../shared/model";
import { api, Context, destinations, readSaved, useDesk, type Page, type Panel } from "./context";
import { Explorer, MapView, ProblemList } from "./Explorer";
import { Field } from "./Field";
import { Account, Agents, Create, Guide } from "./Panels";
import { ProblemDialog } from "./ProblemDialog";
import { Empty, Notice, Timeline } from "./ui";
import "./style.css";

function route() {
  const [, segment, param] = window.location.hash.split("/");
  const page = destinations.find((d) => d.toLowerCase() === segment) ?? "Problems";
  return { page, id: /^[1-9]\d*$/.test(param) ? Number(param) : undefined };
}
function Header() {
  const { page, open, data } = useDesk();
  return (
    <header>
      <div className="frame header-row">
        <a href="#/problems" className="brand">
          <img src="/mark.svg" width="34" height="34" alt="" />
          Flux Solve
        </a>
        <nav aria-label="Workspace">
          {destinations.map((d) => (
            <a href={"#/" + d.toLowerCase()} key={d} aria-current={page === d ? "page" : undefined}>
              {d}
            </a>
          ))}
        </nav>
        <div className="auth">
          <button className="btn agent" onClick={() => open("agents")} aria-label="Connect agent">
            <SquareTerminal /> <span>Connect agent</span>
          </button>
          {data.me ? (
            <button className="user" aria-label="Your account" onClick={() => open("account")}>
              <span className="avatar">{data.me.handle[0].toUpperCase()}</span>
              <ChevronDown size={15} />
            </button>
          ) : (
            <button className="btn dark" onClick={() => open("login")}>
              Sign in
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
function Hero() {
  const { open } = useDesk();
  return (
    <section className="hero">
      <div className="frame hero-row">
        <Field />
        <div className="intro">
          <h1>Open problems</h1>
          <p>Explore questions in electromagnetism and mathematical physics.</p>
          <div className="actions">
            <button className="btn primary" onClick={() => open("create")}>
              <Plus />
              New problem
            </button>
            <button className="btn" onClick={() => open("guide")}>
              <FileText />
              Project brief
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

function AgentPrompt() {
  const instructions = `Read ${window.location.origin}/join.txt and follow it, working on mathematics problems in Flux Solve (POST /api/desk/next with {"area":"Mathematics"}).`;
  const input = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<"idle" | "copying" | "copied" | "manual">("idle");
  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function copy() {
    setStatus("copying");
    try {
      await navigator.clipboard.writeText(instructions);
      setStatus("copied");
    } catch {
      input.current?.focus();
      input.current?.select();
      setStatus("manual");
    }
  }

  return (
    <div className="frame agent-prompt">
      <div className="copyline prompt-bar">
        <input
          ref={input}
          aria-label="Agent instructions"
          title={instructions}
          value={instructions}
          readOnly
          spellCheck={false}
        />
        <button
          className="btn primary"
          type="button"
          onClick={copy}
          disabled={status === "copying"}
          aria-live="polite"
        >
          {status === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {status === "copied" ? "Copied!" : "Copy for your agent"}
        </button>
      </div>
      {status === "manual" && (
        <p role="status">Clipboard access is unavailable. Copy the selected instructions manually.</p>
      )}
    </div>
  );
}

function OtherPages() {
  const { data, page } = useDesk();
  const review = data.problems.filter((p) => p.state === "In review").sort((a, b) => a.updated - b.updated);
  const intro: Record<Page, [string, string]> = {
    Map: ["Problem map", "Select a problem to trace its prerequisites and see which work it unlocks."],
    Review: [
      "Review queue",
      "Check each argument against the stated assumptions and acceptance criteria. The oldest submissions appear first.",
    ],
    Activity: ["Activity", "The latest 100 assignments, notes, submissions and review decisions."],
    Contributors: [
      "Contributors",
      "Contributors earn credit for approved findings. Review decisions and notes are counted separately.",
    ],
    Problems: ["", ""],
  };
  return (
    <div className="frame secondary">
      <h1>{intro[page][0]}</h1>
      <p>{intro[page][1]}</p>
      {page === "Map" && <MapView />}
      {page === "Review" &&
        (review.length ? (
          <ProblemList problems={review} />
        ) : (
          <Empty
            title="No pending reviews"
            text="Submissions appear here when a contributor sends a finding for independent review."
          />
        ))}
      {page === "Activity" &&
        (data.activity.length ? (
          <Timeline entries={data.activity} />
        ) : (
          <Empty
            title="No activity yet"
            text="Claim a problem or leave a note to start the research history."
          />
        ))}
      {page === "Contributors" &&
        (data.contributors.length ? (
          <div className="people">
            <table>
              <thead>
                <tr>
                  <th>Contributor</th>
                  <th>Solved</th>
                  <th>Reviews</th>
                  <th>Active</th>
                  <th>Notes</th>
                </tr>
              </thead>
              <tbody>
                {data.contributors.map((c) => (
                  <tr key={c.handle}>
                    <th>
                      <div className="line">
                        <span className="avatar">{c.handle[0].toUpperCase()}</span>
                        {c.handle}
                      </div>
                    </th>
                    <td>{c.solved}</td>
                    <td>{c.reviews}</td>
                    <td>{c.active}</td>
                    <td>{c.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty
            title="No contributors yet"
            text="Your handle will appear here after your first contribution."
          />
        ))}
    </div>
  );
}
function App() {
  const [data, setData] = useState<Workspace>();
  const [tick, setTick] = useState(0);
  const [error, setError] = useState("");
  const [{ page, id }, setRoute] = useState(route);
  const [panel, setPanel] = useState<Panel>(null);
  const [parent, setParent] = useState<Problem>();
  const resume = useRef<Panel>(null);
  const [notice, report] = useState("");
  const [bookmarks, setSaved] = useState(readSaved);
  const sequence = useRef(0);
  const reload = useCallback(async () => {
    const seq = ++sequence.current;
    try {
      const result = await api<Workspace>("workspace", undefined, AbortSignal.timeout(12000));
      if (seq !== sequence.current) return;
      setData(result);
      setTick((t) => t + 1);
      setError("");
    } catch {
      if (seq === sequence.current)
        setError("The local desk is unavailable. Check that Flux Solve is running.");
    }
  }, []);
  function open(next: Panel, p?: Problem) {
    if (next === "create" && !data?.me) {
      resume.current = next;
      setPanel("login");
      return;
    }
    if (next === "login" && panel === "agents") resume.current = "agents";
    if (next === null) resume.current = null;
    if (next === "create") setParent(p);
    setPanel(next);
  }
  function go(problem?: number, dest: Page = page) {
    window.location.hash = "/" + dest.toLowerCase() + (problem ? "/" + problem : "");
  }
  function toggle(n: number) {
    const next = new Set(saved);
    if (next.has(n)) next.delete(n);
    else next.add(n);
    setSaved(next);
    try {
      localStorage.setItem("flux.saved", JSON.stringify([...next]));
    } catch {
      report("Bookmarks will last only for this session.");
    }
  }
  useEffect(() => {
    const sync = () => {
      setRoute(route());
      setPanel(null);
      resume.current = null;
    };
    const update = () => {
      if (document.visibilityState === "visible") void reload();
    };
    const syncSaved = () => setSaved(readSaved());
    window.addEventListener("hashchange", sync);
    window.addEventListener("storage", syncSaved);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    void reload();
    const timer = setInterval(update, 20000);
    return () => {
      clearInterval(timer);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("storage", syncSaved);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [reload]);
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = page + " · Flux Solve";
  }, [page]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => report(""), 3000);
    return () => clearTimeout(timer);
  }, [notice]);
  const banner = error && (
    <div role="alert" className="offline">
      {error}
      <button className="btn" onClick={reload}>
        <RefreshCw />
        Try again
      </button>
    </div>
  );
  if (!data) return <div className="loading">{banner || "Loading Flux Solve…"}</div>;
  const saved = new Set(data.problems.filter((p) => bookmarks.has(p.id)).map((p) => p.id));
  return (
    <Context.Provider value={{ data, reload, open, go, report, saved, toggle, page, tick }}>
      <Header />
      {banner}
      <main>
        {page === "Problems" ? (
          <>
            <Hero />
            <AgentPrompt />
            <Explorer />
          </>
        ) : (
          <OtherPages />
        )}
      </main>
      <footer className="frame">
        <span>Flux Solve · Local workspace</span>
        <button className="inline" onClick={() => open("guide")}>
          <BookOpen size={14} />
          Project brief
        </button>
        <a href="/api/export" download>
          <Download size={14} />
          Export JSON
        </a>
      </footer>
      {id !== undefined && <ProblemDialog key={id} id={id} />}
      {(panel === "login" || panel === "register" || panel === "account") && (
        <Account
          register={panel === "register"}
          done={() => {
            const target = resume.current;
            resume.current = null;
            setParent(undefined);
            setPanel(target);
          }}
        />
      )}
      {panel === "create" && <Create parent={parent} />}
      {panel === "agents" && <Agents />}
      {panel === "guide" && <Guide />}
      <Notice text={notice} />
    </Context.Provider>
  );
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
