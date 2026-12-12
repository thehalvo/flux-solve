import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import {
  Archive,
  ArrowUpRight,
  Atom,
  Bookmark,
  BookCopy,
  Check,
  CheckCheck,
  Copy,
  CircleCheck,
  CircleDashed,
  CircleDot,
  CircleUserRound,
  Clock3,
  FileText,
  FlaskConical,
  Inbox,
  LockKeyhole,
  MessagesSquare,
  NotebookText,
  RefreshCw,
  Sigma,
  SquareTerminal,
  X,
} from "lucide-react";
import {
  code,
  pullUrl,
  type Action,
  type Area,
  type Entry,
  type Priority,
  type Problem,
  type State,
} from "../shared/model";
import { useDesk } from "./context";
import { ago } from "./time";

const areaIcons = {
  Mathematics: Sigma,
  Physics: Atom,
};
export function AreaTag({ area }: { area: Area }) {
  const Icon = areaIcons[area];
  return (
    <span className="area" data-area={area}>
      <Icon size={14} />
      {area}
    </span>
  );
}

export function PriorityTag({ priority }: { priority: Priority }) {
  return (
    <span className="priority" data-level={priority}>
      <i aria-hidden="true">
        <b />
        <b />
        <b />
      </i>
      {priority}
    </span>
  );
}

const stateIcons = { Open: CircleDashed, "In progress": CircleDot, "In review": Clock3, Solved: CircleCheck };
export function StatusIcon({ state }: { state: State }) {
  const Icon = stateIcons[state];
  return <Icon size={16} className="state-icon" data-state={state} />;
}

export function Status({ problem }: { problem: Problem }) {
  return (
    <span className="status" data-state={problem.state}>
      {problem.blocked ? <LockKeyhole size={14} /> : <StatusIcon state={problem.state} />}
      {problem.blocked ? "Waiting" : problem.state}
    </span>
  );
}

export function Save({ problem }: { problem: Problem }) {
  const { saved, toggle } = useDesk();
  const yes = saved.has(problem.id);
  const label = (yes ? "Unsave " : "Save ") + code(problem.id);
  return (
    <button
      className="icon-button save"
      aria-pressed={yes}
      title={label}
      aria-label={label}
      onClick={() => toggle(problem.id)}
    >
      <Bookmark size={17} fill={yes ? "currentColor" : "none"} />
    </button>
  );
}

export function AgentPrompt({ instructions }: { instructions: string }) {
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
    <div className="agent-prompt">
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

export function Dialog({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const heading = useId();
  // Close before React detaches the dialog so the browser restores focus to its trigger.
  useLayoutEffect(() => {
    const root = ref.current!;
    root.showModal();
    return () => root.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby={heading}
      className={wide ? "detail" : "modal"}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target === ref.current) {
          const b = ref.current.getBoundingClientRect();
          if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close();
        }
      }}
    >
      <div className="dialog-head">
        <h2 id={heading}>{title}</h2>
        <button className="icon-button" onClick={close} aria-label="Close">
          <X size={20} />
        </button>
      </div>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}

const verbs: Record<Action, string> = {
  created: "added",
  claimed: "claimed",
  expired: "Assignment expired for",
  submitted: "submitted a finding for",
  approved: "approved",
  merged: "GitHub merged the proof for",
  returned: "requested changes to",
  released: "released",
  note: "left a note on",
  renewed: "renewed the assignment for",
  split: "added a prerequisite to",
};
const eventIcons = {
  created: NotebookText,
  claimed: CircleUserRound,
  expired: Clock3,
  submitted: FileText,
  approved: CheckCheck,
  merged: CheckCheck,
  returned: MessagesSquare,
  released: Archive,
  note: MessagesSquare,
  renewed: RefreshCw,
  split: BookCopy,
};

export function Timeline({ entries, compact }: { entries: Entry[]; compact?: boolean }) {
  const { data, go } = useDesk();
  const titles = new Map(data.problems.map((p) => [p.id, p.title]));
  return (
    <ol className="timeline">
      {entries.map((e) => {
        const Icon = e.agent ? SquareTerminal : eventIcons[e.kind];
        return (
          <li key={e.id}>
            <span className="event-icon">
              <Icon size={16} />
            </span>
            <div>
              <div className="line">
                {e.actor && (
                  <strong>
                    {e.actor}
                    {e.agent && " via agent"}{" "}
                  </strong>
                )}
                {verbs[e.kind]}{" "}
                {compact ? (
                  <span>{code(e.problem)}</span>
                ) : (
                  <button className="inline" onClick={() => go(e.problem)}>
                    {code(e.problem)} · {titles.get(e.problem)} <ArrowUpRight size={13} />
                  </button>
                )}
              </div>
              {compact && e.message && <p className="preserve">{e.message}</p>}
              {compact && e.evidence && (
                <p className="preserve">
                  <strong>Supporting work</strong>
                  {"\n"}
                  {e.evidence}
                </p>
              )}
              {e.pullRequest && (
                <a className="inline" target="_blank" rel="noreferrer" href={pullUrl(e.pullRequest)}>
                  GitHub pull request #{e.pullRequest} <ArrowUpRight size={13} />
                </a>
              )}
              <time dateTime={new Date(e.at).toISOString()} title={new Date(e.at).toLocaleString()}>
                {ago(new Date(e.at).toISOString())}
              </time>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
export function Empty({ title, text, reset }: { title: string; text: string; reset?: () => void }) {
  return (
    <div className="empty">
      <Inbox size={30} />
      <h3>{title}</h3>
      <p>{text}</p>
      <button
        className="btn"
        onClick={
          reset ??
          (() => {
            window.location.hash = "/problems";
          })
        }
      >
        {reset ? (
          <>
            <RefreshCw />
            Reset filters
          </>
        ) : (
          <>
            <FlaskConical />
            Browse problems
          </>
        )}
      </button>
    </div>
  );
}
export function ErrorLine({ text }: { text: string }) {
  return text ? (
    <div role="alert" className="error">
      {text}
    </div>
  ) : null;
}
export function Notice({ text }: { text: string }) {
  return (
    <div role="status" className={text ? "notice" : "notice hidden"}>
      <Check size={16} />
      {text}
    </div>
  );
}
