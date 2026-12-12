import type { Question } from "../shared/model.js";

export type Statement = { key: string; question: Question; proposition: string };

// A statement is trusted only after its wording and Lean type have been reviewed together.
// Proof pull requests cannot add or modify this registry.
export const statements: readonly Statement[] = [
  {
    key: "sqrtTwo",
    question: {
      title: "Is the square root of two irrational?",
      area: "Mathematics",
      priority: "Low",
      prompt: "A rational square root of two would give coprime natural numbers a and b with a² = 2b².",
      criteria: "Prove that for every coprime pair of natural numbers a and b, a² differs from 2b².",
      source: "Classical irrationality theorem for the square root of two",
    },
    proposition: "∀ a b : Nat, Nat.Coprime a b → a * a ≠ 2 * b * b",
  },
];

export const registered = (key: string) => statements.find((s) => s.key === key);
export function leanHeader(statement: Statement) {
  return `import Lean\n\ntheorem solution : ${statement.proposition} :=\n`;
}
