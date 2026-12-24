import type { Candidate, PieceState } from "./types";

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** Re-letters candidates A, B, C… in order, so labels stay unique after adding or removing. */
export function relabel(candidates: Candidate[]): Candidate[] {
  return candidates.map((c, i) => ({ ...c, label: LETTERS[i] ?? String(i + 1) }));
}

export type PasteMode = "replace" | "add";

/** Puts newly parsed candidates into a piece: replacing clears the pick, adding keeps it. */
export function mergeCandidates(state: PieceState, incoming: Candidate[], mode: PasteMode): Pick<PieceState, "candidates" | "pickedIndex"> {
  if (mode === "replace") return { candidates: relabel(incoming), pickedIndex: null };
  return { candidates: relabel([...state.candidates, ...incoming]), pickedIndex: state.pickedIndex };
}

export function editCandidate(state: PieceState, index: number, patch: Partial<Omit<Candidate, "label">>): Pick<PieceState, "candidates"> {
  return { candidates: state.candidates.map((c, i) => (i === index ? { ...c, ...patch } : c)) };
}

/** Removes a candidate and keeps the pick pointing at the same candidate (or clears it). */
export function removeCandidate(state: PieceState, index: number): Pick<PieceState, "candidates" | "pickedIndex"> {
  const candidates = relabel(state.candidates.filter((_, i) => i !== index));
  let pickedIndex = state.pickedIndex;
  if (pickedIndex === index) pickedIndex = null;
  else if (pickedIndex !== null && pickedIndex > index) pickedIndex -= 1;
  return { candidates, pickedIndex };
}

export function blankCandidate(): Candidate {
  return { label: "", title: "New candidate", body: "" };
}
