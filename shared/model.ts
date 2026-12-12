export const areas = ["Mathematics", "Physics"] as const;
export const topics = [
  "Cosmic magnetism",
  "Critical phenomena",
  "Electrostatics",
  "Knotted light",
  "Magnetic turbulence",
  "Quantum fields",
] as const;
export type Topic = (typeof topics)[number];
export const priorities = ["High", "Medium", "Low"] as const;
export const states = ["Open", "In progress", "In review", "Solved"] as const;
export type Area = (typeof areas)[number];
export type Priority = (typeof priorities)[number];
export type State = (typeof states)[number];
export type Origin = "Source question" | "Research extension" | "Contributor question";
export type Question = {
  title: string;
  area: Area;
  topic?: Topic | "";
  priority: Priority;
  prompt: string;
  criteria: string;
  source: string;
};
export type Problem = Question & {
  id: number;
  topic: Topic | "";
  origin: Origin;
  sourceUrl: string | null;
  state: State;
  author: string | null;
  owner: string | null;
  expires: number | null;
  created: number;
  updated: number;
  revision: number;
  requires: number[];
  blocked: boolean;
  notes: number;
  proposition?: string;
  verification?: Verification;
};
export type Verification = {
  number: number;
  author: string;
  method: "lean" | "review" | "owner";
  reviewer: string | null;
  commitSha: string;
  mergedAt: number;
};
export type Action =
  | "created"
  | "claimed"
  | "renewed"
  | "released"
  | "expired"
  | "submitted"
  | "approved"
  | "merged"
  | "returned"
  | "note"
  | "split";
export type Entry = {
  id: number;
  problem: number;
  actor: string | null;
  agent: boolean;
  kind: Action;
  message: string;
  evidence: string;
  at: number;
  pullRequest: number | null;
};
export type Person = {
  handle: string;
  active: number;
  solved: number;
  reviews: number;
  notes: number;
};
export type User = { handle: string; hasKey: boolean };
export type Workspace = {
  me: User | null;
  problems: Problem[];
  activity: Entry[];
  contributors: Person[];
  statements: { key: string; title: string }[];
  sync?: { checked: number | null; error: string; running: boolean };
};
export type Detail = { problem: Problem; history: Entry[]; proofPath: string };
export const code = (id: number) => "FS" + String(id).padStart(3, "0");
export const repository = "thehalvo/flux-solve";
export const pullUrl = (number: number) => `https://github.com/${repository}/pull/${number}`;
export const byPriority = (a: Problem, b: Problem) =>
  priorities.indexOf(a.priority) - priorities.indexOf(b.priority);
export const collection = {
  title: "Electromagnetism and mathematical physics",
  date: "December 12, 2026",
  scope:
    "These standalone problems explore how electromagnetic fields behave, from the topology of light to the origins of cosmic magnetism. Each problem links to the research behind it and defines what would settle the question.",
};
export const displayState = (p: Problem) => (p.blocked ? "Waiting" : p.state);
