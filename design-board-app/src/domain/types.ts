/** A piece's definition: what it asks for and what it must answer to. Lives in the spine template. */
export interface PieceDef {
  id: string;
  name: string;
  /** Named design framework shown in the Learn step and sent in the prompt. */
  framework: string;
  /** Short explanation shown in the Learn step. */
  learn: string;
  /** Skill folder name under .agents/skills, used by the agent export. */
  skill: string;
  /** What the AI is asked to produce. */
  task: string;
  /** The piece's own fit question. */
  fit: string;
  /** Ids of earlier pieces whose locked answer this piece is checked against. */
  answersTo: string[];
}

export interface Candidate {
  label: string; // "A", "B", "C"…
  title: string;
  body: string;
  fits?: string;
  risk?: string;
}

/** A piece's working state inside one project. */
export interface PieceState {
  candidates: Candidate[];
  pickedIndex: number | null;
  /** Fit-check answers, keyed by question id. */
  checks: Record<string, boolean>;
  /** Set once locked: the text that enters the Game Bible. */
  locked: string | null;
  lockedAt: string | null;
}

export interface Project {
  name: string;
  templateId: string;
  spine: PieceDef[];
  pieces: Record<string, PieceState>;
  createdAt: string;
  /** Free whiteboard items: notes, questions, references, pinned candidates. */
  board: BoardItem[];
}

export type BoardKind = "note" | "question" | "playtest" | "parked" | "reference" | "candidate";

export interface BoardItem {
  id: string;
  kind: BoardKind;
  x: number;
  y: number;
  w: number;
  title?: string;
  text: string;
  /** The spine piece this item sits next to; draws a link line on the canvas. */
  pieceId?: string | null;
}

export type PieceStatus = "locked" | "drafting" | "waiting";

export interface FitQuestion {
  id: string;
  against: string; // name of the piece it checks against, or "This piece"
  text: string;
}
