// Adapted for Flux Solve from Open Math Agents, pickValued in the desk assignment route.
// The local desk assigns one available question at a time and weights by editorial priority.
import type { Problem } from "../shared/model.js";

const weights = { High: 5, Medium: 3, Low: 1 };

export function pickValued(problems: Problem[], random = Math.random) {
  const pool = problems.filter((p) => p.state === "Open" && !p.blocked);
  if (!pool.length) return null;
  const weightsForPool = pool.map((p) => weights[p.priority]);
  let r = random() * weightsForPool.reduce((sum, w) => sum + w, 0);
  for (let i = 0; i < pool.length; i++) {
    r -= weightsForPool[i];
    if (r < 0) return pool[i];
  }
  return pool[pool.length - 1];
}
