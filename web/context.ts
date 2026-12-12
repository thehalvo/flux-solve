import { createContext, useContext, useRef, useState } from "react";
import type { Problem, Workspace } from "../shared/model";

export const destinations = ["Problems", "Map", "Review", "Activity", "Contributors"] as const;
export type Page = (typeof destinations)[number];
export type Panel = "login" | "register" | "account" | "create" | "guide" | "agents" | null;
export type Desk = {
  data: Workspace;
  reload: () => Promise<void>;
  open: (panel: Panel, parent?: Problem) => void;
  report: (message: string) => void;
  go: (id?: number, page?: Page) => void;
  saved: Set<number>;
  toggle: (id: number) => void;
  page: Page;
  tick: number;
};
export const Context = createContext<Desk | null>(null);
export function useDesk() {
  const ctx = useContext(Context);
  if (!ctx) throw Error("Missing desk");
  return ctx;
}

export class RequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api<T>(path: string, body?: object, signal?: AbortSignal): Promise<T> {
  const response = await fetch("/api/" + path, {
    signal,
    credentials: "same-origin",
    ...(body
      ? { method: "POST", body: JSON.stringify(body), headers: { "Content-Type": "application/json" } }
      : {}),
  });
  const result = await response.json();
  if (!response.ok) throw new RequestError(response.status, result.error || "Request failed.");
  return result as T;
}
export function useAction() {
  const { reload } = useDesk();
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  async function run(work: () => Promise<void>) {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to complete this action.");
      if (e instanceof RequestError && [401, 403, 409].includes(e.status)) await reload();
    } finally {
      setBusy(false);
      active.current = false;
    }
  }
  return { error, busy, run, clear: () => setError("") };
}

export function readSaved(): Set<number> {
  try {
    const values = JSON.parse(localStorage.getItem("flux.saved") ?? "[]");
    if (Array.isArray(values)) return new Set(values.filter(Number.isSafeInteger));
  } catch {
    return new Set();
  }
  return new Set();
}
