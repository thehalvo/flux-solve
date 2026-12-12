import assert from "node:assert/strict";
import test from "node:test";
import { leanHeader, registered } from "../server/statements.js";
import { verifyProof } from "../tools/lean.js";

const statement = registered("sqrtTwo")!;
const header = leanHeader(statement);
const valid = `by
  intro a b h hsq
  have hb : b ∣ a * a := by
    rw [hsq]
    exact Nat.dvd_mul_left b (2 * b)
  have hone : b = 1 :=
    (h.mul_left h).symm.eq_one_of_dvd hb
  rw [hone] at hsq
  by_cases small : a < 2
  · have small_cases : a = 0 ∨ a = 1 := by omega
    rcases small_cases with zero | one
    · rw [zero] at hsq
      contradiction
    · rw [one] at hsq
      contradiction
  · have bound := Nat.mul_le_mul (Nat.le_of_not_lt small) (Nat.le_of_not_lt small)
    omega`;
const verify = (term: string) => verifyProof(statement.key, header + term + "\n");

test("the kernel accepts a closed proof of the registered proposition", () => {
  assert.deepEqual(verify(valid), { formal: true, message: statement.proposition, evidence: valid });
});

test("an invalid conclusion or unresolved goal fails verification", () => {
  assert.throws(() => verify("by\n  intro a b h\n  rfl"), /Lean verification failed/);
  assert.throws(() => verify("by\n  intro a b h"), /Lean verification failed/);
});

test("a proof cannot add commands, change the target or invoke metaprograms", () => {
  assert.throws(() => verify(valid + "\n\ntheorem another : True := by trivial"), /Lean verification failed/);
  assert.throws(() => verify("by\n  trace_state\n  exact True.intro"), /Unsupported proof syntax/);
  assert.throws(
    () => verifyProof(statement.key, "import Lean\n\ntheorem solution : True :=\nby trivial\n"),
    /registered theorem/,
  );
  for (const word of [
    "sorry",
    "admit",
    "sorryAx",
    "axiom",
    "run_tac",
    "run_cmd",
    "native_decide",
    "unsafe",
    "set_option",
  ]) {
    assert.throws(() => verify("by\n  " + word), /prohibited/);
  }
});
