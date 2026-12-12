import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpRight,
  Bookmark,
  ChevronDown,
  CircleUserRound,
  Dices,
  Layers,
  Library,
  ListFilter,
  LockKeyhole,
  MessageSquareText,
  Plus,
  Search,
  X,
} from "lucide-react";
import {
  areas,
  byPriority,
  code,
  priorities,
  states,
  topics,
  displayState,
  type Problem,
} from "../shared/model";
import { useDesk } from "./context";
import { AreaTag, Empty, PriorityTag, Save, Status, StatusIcon } from "./ui";

function Select({
  label,
  value,
  choices,
  change,
  children,
}: {
  label: string;
  value: string;
  choices: readonly string[];
  change: (s: string) => void;
  children: ReactNode;
}) {
  return (
    <label className={value !== choices[0] ? "filter selected" : "filter"}>
      {children}
      <span>{value}</span>
      <ChevronDown size={14} />
      <select value={value} onChange={(e) => change(e.target.value)} aria-label={label}>
        {choices.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}

export function ProblemList({ problems }: { problems: Problem[] }) {
  const { go, page } = useDesk();
  return (
    <div className="problem-list" role="table" aria-label="Research problems">
      <div className="problem-row colhead" role="row">
        <span role="columnheader">ID</span>
        <span role="columnheader">Problem</span>
        <span role="columnheader">Area</span>
        <span role="columnheader">Priority</span>
        <span role="columnheader">Status</span>
        <span role="columnheader" aria-label="Saved" />
      </div>
      {problems.map((p) => (
        <div
          className="problem-row data-row"
          key={p.id}
          role="row"
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest("button,a")) go(p.id);
          }}
        >
          <span role="cell" className="number">
            {code(p.id)}
          </span>
          <div role="cell" className="qtitle">
            <a href={"#/" + page.toLowerCase() + "/" + p.id}>{p.title}</a>
            {(p.topic || p.blocked || p.owner || p.notes > 0) && (
              <div className="subline">
                {p.topic && <span>{p.topic}</span>}
                {p.blocked && (
                  <span>
                    <LockKeyhole size={12} />
                    Prerequisite pending
                  </span>
                )}
                {p.owner && (
                  <span>
                    <CircleUserRound size={12} />
                    {p.owner}
                  </span>
                )}
                {p.notes > 0 && (
                  <span>
                    <MessageSquareText size={12} />
                    {p.notes}
                  </span>
                )}
              </div>
            )}
          </div>
          <div role="cell">
            <AreaTag area={p.area} />
          </div>
          <div role="cell">
            <PriorityTag priority={p.priority} />
          </div>
          <div role="cell">
            <Status problem={p} />
          </div>
          <div role="cell">
            <Save problem={p} />
          </div>
        </div>
      ))}
    </div>
  );
}

const tabs = ["All problems", ...states, "Waiting"] as const;
const sorts = ["Problem ID", "Priority first", "Newest first", "Recent activity", "Title"];
const areaOptions = ["All areas", ...areas];
const allTopics = "All topics";
const topicOptions = [allTopics, ...topics];
const priorityOptions = ["All priorities", ...priorities];
function StartCatalogue() {
  const { open } = useDesk();
  return (
    <div className="empty start">
      <div className="line">
        {areas.map((area) => (
          <AreaTag area={area} key={area} />
        ))}
      </div>
      <h2>No problems yet</h2>
      <p>State the question, the assumptions it rests on and what would count as a solution.</p>
      <button className="btn" onClick={() => open("create")}>
        <Plus /> Add the first problem
      </button>
    </div>
  );
}
export function Explorer() {
  const { data, saved, go } = useDesk();
  const [tab, setTab] = useState<(typeof tabs)[number]>("All problems");
  const [query, setQuery] = useState("");
  const [area, setArea] = useState(areaOptions[0]);
  const [topic, setTopic] = useState(allTopics);
  const [priority, setPriority] = useState(priorityOptions[0]);
  const [sort, setSort] = useState(sorts[0]);
  const [mine, setMine] = useState(false);
  const [onlySaved, setOnlySaved] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const focus = (e: KeyboardEvent) => {
      if (
        e.key !== "/" ||
        e.ctrlKey ||
        e.metaKey ||
        document.querySelector("dialog[open]") ||
        (e.target as HTMLElement)?.matches("input,textarea,select,[contenteditable]")
      )
        return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener("keydown", focus);
    return () => window.removeEventListener("keydown", focus);
  }, []);
  useEffect(() => {
    if (!data.me) setMine(false);
  }, [data.me]);
  if (!data.problems.length)
    return (
      <section className="frame explorer" aria-label="Browse problems">
        <StartCatalogue />
      </section>
    );
  const reset = () => {
    setTab("All problems");
    setQuery("");
    setArea(areaOptions[0]);
    setTopic(allTopics);
    setPriority(priorityOptions[0]);
    setMine(false);
    setOnlySaved(false);
    setSort(sorts[0]);
  };
  const filtered = data.problems.filter((p) => {
    if (mine && p.owner !== data.me?.handle) return false;
    if (onlySaved && !saved.has(p.id)) return false;
    if (area !== areaOptions[0] && area !== p.area) return false;
    if (topic !== allTopics && topic !== p.topic) return false;
    if (priority !== priorityOptions[0] && priority !== p.priority) return false;
    const content = [code(p.id), p.title, p.prompt, p.area, p.topic, p.origin, p.criteria, p.source, p.owner]
      .join(" ")
      .toLowerCase();
    return query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .every((word) => content.includes(word));
  });
  const matchTab = (key: (typeof tabs)[number]) =>
    filtered.filter((p) => key === "All problems" || displayState(p) === key);
  const visible = matchTab(tab);
  if (sort === sorts[1]) visible.sort(byPriority);
  if (sort === sorts[2]) visible.sort((a, b) => b.id - a.id);
  if (sort === sorts[3]) visible.sort((a, b) => b.updated - a.updated);
  if (sort === sorts[4]) visible.sort((a, b) => a.title.localeCompare(b.title));
  const available = visible.filter((p) => p.state === "Open" && !p.blocked);
  return (
    <section className="frame explorer" aria-label="Browse problems">
      <div className="tabs">
        <div className="tab-scroller">
          {tabs.map((name) => (
            <button key={name} aria-pressed={name === tab} onClick={() => setTab(name)}>
              {name === "Waiting" ? (
                <LockKeyhole size={15} />
              ) : (
                name !== "All problems" && <StatusIcon state={name} />
              )}
              {name}
              <span className="count">{matchTab(name).length}</span>
            </button>
          ))}
        </div>
        <label className="status-picker">
          <select
            aria-label="Status filter"
            value={tab}
            onChange={(e) => setTab(e.target.value as (typeof tabs)[number])}
          >
            {tabs.map((name) => (
              <option key={name} value={name}>
                {name} ({matchTab(name).length})
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
        <div className="quick">
          {data.me && (
            <button aria-pressed={mine} onClick={() => setMine(!mine)}>
              <CircleUserRound size={16} />
              My work
            </button>
          )}
          <button
            aria-label={saved.size ? "Saved " + saved.size : "Saved"}
            aria-pressed={onlySaved}
            onClick={() => setOnlySaved(!onlySaved)}
          >
            <Bookmark size={16} fill={onlySaved ? "currentColor" : "none"} />
            Saved{saved.size > 0 && <span className="count">{saved.size}</span>}
          </button>
        </div>
      </div>
      <div className="tools">
        <div className="search">
          <Search size={18} />
          <input
            ref={input}
            placeholder="Search problems..."
            aria-label="Search problems"
            type="text"
            value={query}
            maxLength={200}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setQuery("");
            }}
          />
          {query ? (
            <button
              className="icon-button"
              aria-label="Clear search"
              onClick={() => {
                setQuery("");
                input.current?.focus();
              }}
            >
              <X size={15} />
            </button>
          ) : (
            <kbd>/</kbd>
          )}
        </div>
        <Select label="Area" value={area} choices={areaOptions} change={setArea}>
          <Layers size={16} />
        </Select>
        <Select label="Topic" value={topic} choices={topicOptions} change={setTopic}>
          <Library size={16} />
        </Select>
        <Select label="Priority" value={priority} choices={priorityOptions} change={setPriority}>
          <ListFilter size={16} />
        </Select>
        <Select label="Sort" value={sort} choices={sorts} change={setSort}>
          <ArrowDownWideNarrow size={17} />
        </Select>
        <div className="tools-space" />
        <button
          className="btn choose"
          aria-label="Pick a problem"
          disabled={!available.length}
          onClick={() => go(available[Math.floor(Math.random() * available.length)].id)}
          title="Open a random available problem without claiming it"
        >
          <Dices />
          Pick a problem
        </button>
      </div>
      <div className="filter-hint">
        <span role="status">
          {visible.length} {visible.length === 1 ? "problem" : "problems"}
          {available.length > 0 && " · " + available.length + " ready to claim"}
        </span>
        {(query ||
          mine ||
          onlySaved ||
          tab !== "All problems" ||
          area !== areaOptions[0] ||
          topic !== allTopics ||
          priority !== priorityOptions[0]) && (
          <button className="inline" onClick={reset}>
            Clear filters
          </button>
        )}
      </div>
      {visible.length ? (
        <ProblemList problems={visible} />
      ) : (
        <Empty
          title={onlySaved && !saved.size ? "No saved problems yet" : "No matching problems"}
          text={
            onlySaved && !saved.size
              ? "Use a bookmark to keep a problem in this browser."
              : "Try a different status, area or search."
          }
          reset={reset}
        />
      )}
    </section>
  );
}

export function MapView() {
  const { data, go } = useDesk();
  const [id, setId] = useState(data.problems[0]?.id);
  const selected = data.problems.find((p) => p.id === id) ?? data.problems[0];
  if (!selected) return <StartCatalogue />;
  const unlocks = data.problems.filter((p) => p.requires.includes(selected.id));
  return (
    <div className="map-grid">
      <div className="map-board">
        <div className="legend">
          {states.map((state) => (
            <span key={state}>
              <StatusIcon state={state} />
              {state}
            </span>
          ))}
          <span>
            <LockKeyhole size={15} />
            Waiting
          </span>
        </div>
        {areas.map((area) => (
          <div className="map-row" key={area}>
            <AreaTag area={area} />
            <div>
              {data.problems
                .filter((p) => p.area === area)
                .map((p) => (
                  <button
                    key={p.id}
                    title={p.title}
                    aria-pressed={p.id === selected.id}
                    data-state={displayState(p)}
                    className={
                      selected.requires.includes(p.id) || p.requires.includes(id) ? "linked tile" : "tile"
                    }
                    onClick={() => setId(p.id)}
                    aria-label={code(p.id) + " " + p.title}
                  >
                    {p.blocked ? <LockKeyhole size={13} /> : <StatusIcon state={p.state} />}
                    {code(p.id).slice(2)}
                  </button>
                ))}
            </div>
          </div>
        ))}
      </div>
      <aside className="map-card">
        <div className="line apart">
          <span className="number">{code(selected.id)}</span>
          <Status problem={selected} />
        </div>
        <h2>{selected.title}</h2>
        {selected.topic && (
          <p>
            {selected.topic} · {selected.origin}
          </p>
        )}
        <button className="btn primary" onClick={() => go(selected.id)}>
          View problem
          <ArrowUpRight />
        </button>
        <h3>Requires</h3>
        {selected.requires.length ? (
          selected.requires.map((n) => (
            <button key={n} className="map-link" onClick={() => setId(n)}>
              {code(n)} · {data.problems.find((p) => p.id === n)?.title}
            </button>
          ))
        ) : (
          <p>No prerequisites</p>
        )}
        <h3>Unlocks</h3>
        {unlocks.length ? (
          unlocks.map((p) => (
            <button className="map-link" key={p.id} onClick={() => setId(p.id)}>
              {code(p.id)} · {p.title}
            </button>
          ))
        ) : (
          <p>No dependent problems</p>
        )}
      </aside>
    </div>
  );
}
