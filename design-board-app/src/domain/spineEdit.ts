import { emptyPieceState, pieceState } from "./project";
import { PIECE_LIBRARY } from "./templates";
import type { PieceDef, Project } from "./types";

/**
 * Pure edits to a spine (a list of piece definitions). The spine editor uses them for
 * house templates and for a running project, where the locked pieces at the front are frozen.
 */

export interface SpineIssue {
  pieceId: string;
  text: string;
}

export function spineIssues(spine: PieceDef[]): SpineIssue[] {
  const issues: SpineIssue[] = [];
  const ids = spine.map((p) => p.id);
  const seen = new Set<string>();
  spine.forEach((p, i) => {
    if (seen.has(p.id)) issues.push({ pieceId: p.id, text: `Two pieces share the id "${p.id}".` });
    seen.add(p.id);
    if (!p.name.trim()) issues.push({ pieceId: p.id, text: `Piece ${i + 1} needs a name.` });
    if (!p.fit.trim()) issues.push({ pieceId: p.id, text: `${p.name || `Piece ${i + 1}`} needs its own fit question.` });
    if (!p.task.trim()) issues.push({ pieceId: p.id, text: `${p.name || `Piece ${i + 1}`} needs a prompt task.` });
    const later = p.answersTo.filter((d) => ids.indexOf(d) >= i || ids.indexOf(d) < 0);
    if (later.length) {
      const names = later.map((d) => spine.find((x) => x.id === d)?.name ?? d).join(", ");
      issues.push({ pieceId: p.id, text: `${p.name} answers to ${names}, which does not come before it. Move it down or drop that link.` });
    }
  });
  if (!spine.length) issues.push({ pieceId: "", text: "The spine needs at least one piece." });
  return issues;
}

export function movePiece(spine: PieceDef[], index: number, delta: number): PieceDef[] {
  const to = index + delta;
  if (to < 0 || to >= spine.length) return spine;
  const next = spine.slice();
  [next[index], next[to]] = [next[to], next[index]];
  return next;
}

/** Pieces whose fit check asks about the given piece. */
export function dependents(spine: PieceDef[], id: string): PieceDef[] {
  return spine.filter((p) => p.answersTo.includes(id));
}

export function removePiece(spine: PieceDef[], id: string): PieceDef[] {
  return spine.filter((p) => p.id !== id).map((p) => ({ ...p, answersTo: p.answersTo.filter((d) => d !== id) }));
}

export function updateDef(spine: PieceDef[], id: string, patch: Partial<Omit<PieceDef, "id">>): PieceDef[] {
  return spine.map((p) => (p.id === id ? { ...p, ...patch } : p));
}

export function toggleDep(spine: PieceDef[], id: string, dep: string): PieceDef[] {
  return spine.map((p) => {
    if (p.id !== id) return p;
    const answersTo = p.answersTo.includes(dep) ? p.answersTo.filter((d) => d !== dep) : [...p.answersTo, dep];
    // Keep links in spine order, so fit questions read top to bottom.
    answersTo.sort((a, b) => spine.findIndex((x) => x.id === a) - spine.findIndex((x) => x.id === b));
    return { ...p, answersTo };
  });
}

/** Inserts before Pitch (or at the end), keeps only links to earlier pieces, and lets Pitch answer to it. */
export function insertPiece(spine: PieceDef[], def: PieceDef): PieceDef[] {
  const pitchAt = spine.findIndex((p) => p.id === "pitch");
  const at = pitchAt >= 0 ? pitchAt : spine.length;
  const earlier = new Set(spine.slice(0, at).map((p) => p.id));
  const placed = { ...def, answersTo: def.answersTo.filter((d) => earlier.has(d)) };
  const next = [...spine.slice(0, at), placed, ...spine.slice(at)];
  return next.map((p) => (p.id === "pitch" && !p.answersTo.includes(def.id) ? { ...p, answersTo: [...p.answersTo, def.id] } : p));
}

export function libraryPiece(id: string): PieceDef {
  const entry = PIECE_LIBRARY[id];
  if (!entry) throw new Error(`Unknown library piece "${id}"`);
  return { id, ...entry, answersTo: [...entry.answersTo] };
}

export function customPiece(spine: PieceDef[]): PieceDef {
  let n = 1;
  while (spine.some((p) => p.id === `custom-${n}`)) n++;
  return {
    id: `custom-${n}`,
    name: `Custom piece ${n}`,
    framework: "Your studio's framework",
    learn: "A piece your studio added to this spine.",
    skill: "game-design",
    task: "Propose 3 options for this piece.",
    fit: "Does it earn its place in the spine?",
    answersTo: [],
  };
}

/** How many pieces at the front of the project's spine are locked, and so can't be changed. */
export function frozenCount(project: Project): number {
  let n = 0;
  while (n < project.spine.length && pieceState(project, project.spine[n].id).locked) n++;
  return n;
}

/**
 * Replaces a running project's spine. Locked pieces must stay first, unchanged and in order;
 * work on removed pieces is dropped and new pieces start empty.
 */
export function applySpineToProject(project: Project, spine: PieceDef[]): Project {
  const frozen = frozenCount(project);
  for (let i = 0; i < frozen; i++) {
    const before = project.spine[i];
    const after = spine[i];
    if (!after || JSON.stringify(before) !== JSON.stringify(after)) throw new Error(`${before.name} is locked, so it must stay at position ${i + 1} unchanged.`);
  }
  const issues = spineIssues(spine);
  if (issues.length) throw new Error(issues[0].text);
  const pieces = Object.fromEntries(spine.map((p) => [p.id, project.pieces[p.id] ?? emptyPieceState()]));
  const ids = new Set(spine.map((p) => p.id));
  const board = project.board.map((b) => (b.pieceId && !ids.has(b.pieceId) ? { ...b, pieceId: null } : b));
  return { ...project, spine, pieces, board };
}
