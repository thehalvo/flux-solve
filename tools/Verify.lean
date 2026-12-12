import Lean

open Lean Elab Command Term

-- The trusted client supplies the target separately. The contributor supplies only
-- a term. No imports, commands, plugins or arbitrary metaprograms are evaluated.
private def allowed : List String := [
  "null", "num", "hygieneInfo", "Lean.cdot", "Lean.cdotTk",
  "Lean.Parser.Term.byTactic", "Lean.Parser.Term.app", "Lean.Parser.Term.paren",
  "Lean.Parser.Term.hygienicLParen", "Lean.Parser.Term.proj", "Lean.Parser.Term.typeSpec",
  "Lean.Parser.Term.letConfig", "Lean.Parser.Term.letDecl", "Lean.Parser.Term.letIdDecl",
  "Lean.Parser.Term.letId", "Lean.Parser.Term.fun", "Lean.Parser.Term.funBinder",
  "Lean.Parser.Term.explicitBinder", "Lean.Parser.Term.hole", "Lean.Parser.Term.typeAscription",
  "Lean.Parser.Tactic.tacticSeq", "Lean.Parser.Tactic.tacticSeq1Indented",
  "Lean.Parser.Tactic.intro", "Lean.Parser.Tactic.tacticHave__", "Lean.Parser.Tactic.exact",
  "Lean.Parser.Tactic.rwSeq", "Lean.Parser.Tactic.optConfig", "Lean.Parser.Tactic.rwRuleSeq",
  "Lean.Parser.Tactic.rwRule", "Lean.Parser.Tactic.location", "Lean.Parser.Tactic.locationHyp",
  "Lean.Parser.Tactic.omega", "Lean.Parser.Tactic.rcases", "Lean.Parser.Tactic.elimTarget",
  "Lean.Parser.Tactic.rcasesPatLo", "Lean.Parser.Tactic.rcasesPatMed", "Lean.Parser.Tactic.rcasesPat.one",
  "Lean.Parser.Tactic.contradiction", "Lean.Parser.Tactic.apply", "Lean.Parser.Tactic.rfl",
  "Lean.Parser.Tactic.assumption", "Lean.Parser.Tactic.constructor", "Lean.Parser.Tactic.refine",
  "Lean.Parser.Tactic.decide", "Lean.Parser.Tactic.symm", "Lean.Parser.Tactic.exfalso",
  "tacticBy_cases_:_", "term_∣_", "term_*_", "term_=_", "term_<_", "term_∨_", "term_+_",
  "term_-_", "term_≤_", "term_∧_", "term_≠_", "term_%_", "term_/_", "term_^_", "term¬_"
]

private partial def inspectTerm (s : Syntax) : CommandElabM Unit := do
  match s with
  | .node _ kind args =>
    unless allowed.contains (kind.toString (escape := false)) do
      throwError "Unsupported proof syntax {kind}"
    for arg in args do inspectTerm arg
  | .ident _ _ name _ =>
    if name == `sorryAx then throwError "Invalid proof constant"
  | .atom .. => pure ()
  | .missing => throwError "Incomplete proof"

run_cmd do
  let env ← getEnv
  let .ok target := Parser.runParserCategory env `term (← IO.FS.readFile "target") |
    throwError "Invalid registered proposition"
  let .ok term := Parser.runParserCategory env `term (← IO.FS.readFile "proof") |
    throwError "Expected exactly one Lean proof term"
  inspectTerm term
  liftTermElabM do
    let type ← elabTermEnsuringType target (some (mkSort .zero))
    synthesizeSyntheticMVarsNoPostponing
    let type ← instantiateMVars type
    let proof ← elabTermEnsuringType term (some type)
    synthesizeSyntheticMVarsNoPostponing
    let proof ← instantiateMVars proof
    if type.hasMVar || proof.hasMVar then throwError "Unresolved goals"
    let decl := Declaration.thmDecl { name := `solution, levelParams := [], type, value := proof }
    addDecl decl
    for axiomName in (← collectAxioms `solution) do
      unless [`propext, `Quot.sound, `Classical.choice].contains axiomName do
        throwError "Prohibited axiom {axiomName}"
  IO.println "Flux kernel verified"
