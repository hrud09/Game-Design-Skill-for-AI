import { buildSpine, TEMPLATES, type SpineTemplate } from "./templates";
import type { FitQuestion, PieceDef, PieceState, PieceStatus, Project } from "./types";

export function emptyPieceState(): PieceState {
  return { candidates: [], pickedIndex: null, checks: {}, locked: null, lockedAt: null };
}

export function createProject(name: string, templateId: string, now = new Date(), templates: SpineTemplate[] = TEMPLATES): Project {
  const template = templates.find((t) => t.id === templateId);
  if (!template) throw new Error(`Unknown template "${templateId}"`);
  const spine = buildSpine(template);
  return {
    name,
    templateId,
    spine,
    pieces: Object.fromEntries(spine.map((p) => [p.id, emptyPieceState()])),
    createdAt: now.toISOString(),
    board: [],
  };
}

export function pieceState(project: Project, id: string): PieceState {
  return project.pieces[id] ?? emptyPieceState();
}

/** The first piece in spine order that is not locked yet, or null when all are locked. */
export function nextPieceId(project: Project): string | null {
  return project.spine.find((p) => !pieceState(project, p.id).locked)?.id ?? null;
}

export function statusOf(project: Project, id: string): PieceStatus {
  if (pieceState(project, id).locked) return "locked";
  return nextPieceId(project) === id ? "drafting" : "waiting";
}

/** Locked pieces in spine order: the Game Bible. */
export function bibleEntries(project: Project): { def: PieceDef; text: string }[] {
  return project.spine.flatMap((def) => {
    const text = pieceState(project, def.id).locked;
    return text ? [{ def, text }] : [];
  });
}

/** Questions the designer answers before locking: one per linked earlier piece, plus the piece's own. */
export function fitQuestions(project: Project, id: string): FitQuestion[] {
  const def = project.spine.find((p) => p.id === id);
  if (!def) return [];
  const index = project.spine.indexOf(def);
  const earlier = new Set(project.spine.slice(0, index).map((p) => p.id));
  const questions: FitQuestion[] = def.answersTo
    .filter((dep) => earlier.has(dep))
    .flatMap((dep) => {
      const depDef = project.spine.find((p) => p.id === dep)!;
      const text = pieceState(project, dep).locked;
      return text ? [{ id: `dep:${dep}`, against: depDef.name, text: `Does it fit "${text}"?` }] : [];
    });
  questions.push({ id: "own", against: "This piece", text: def.fit });
  return questions;
}

export interface LockCheck {
  ok: boolean;
  reason?: string;
}

export function canLock(project: Project, id: string): LockCheck {
  const status = statusOf(project, id);
  if (status === "locked") return { ok: false, reason: "Already locked." };
  if (status === "waiting") return { ok: false, reason: "Lock the earlier pieces first." };
  const state = pieceState(project, id);
  if (state.pickedIndex === null || !state.candidates[state.pickedIndex]) return { ok: false, reason: "Pick a candidate first." };
  const unanswered = fitQuestions(project, id).filter((q) => !state.checks[q.id]);
  if (unanswered.length) return { ok: false, reason: "Answer every fit question." };
  return { ok: true };
}

/** Returns a new project with the piece locked to its picked candidate. Throws if it can't be locked. */
export function lockPiece(project: Project, id: string, now = new Date()): Project {
  const check = canLock(project, id);
  if (!check.ok) throw new Error(check.reason);
  const state = pieceState(project, id);
  const c = state.candidates[state.pickedIndex!];
  const text = c.body ? `${c.title}. ${c.body}` : c.title;
  return {
    ...project,
    pieces: { ...project.pieces, [id]: { ...state, locked: text, lockedAt: now.toISOString() } },
  };
}

export function updatePiece(project: Project, id: string, patch: Partial<PieceState>): Project {
  return { ...project, pieces: { ...project.pieces, [id]: { ...pieceState(project, id), ...patch } } };
}
