import type { Question } from "../shared/model.js";

export const square: Question = {
  title: "Can a square have rational side and diagonal lengths?",
  area: "Mathematics",
  priority: "High",
  prompt: "Take a square of positive side length in the Euclidean plane.",
  criteria: "Prove impossibility or exhibit a square with both lengths rational.",
  source: "Test problem on Euclidean geometry",
};

export const root: Question = {
  title: "Is the square root of two irrational?",
  area: "Mathematics",
  priority: "High",
  prompt: "Decide whether a rational number can have square equal to two.",
  criteria: "Give an integer proof or a counterexample in lowest terms.",
  source: "Test problem on rational numbers",
};

export const physics: Question = {
  title: "What is the ground state energy of an ideal harmonic oscillator?",
  area: "Physics",
  priority: "Medium",
  prompt: "Consider the quantum harmonic oscillator in one dimension.",
  criteria: "Give a normalized ground state and show that it minimizes the energy.",
  source: "Test problem on quantum mechanics",
};
