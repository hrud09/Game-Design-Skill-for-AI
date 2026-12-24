import { parse as parseYaml, stringify as toYaml } from "yaml";
import { z } from "zod";
import { bibleEntries, emptyPieceState, nextPieceId } from "./project";
import type { BoardItem, PieceState, Project } from "./types";

/**
 * The project folder IS the project. Every file is plain text so studios can keep it in git
 * and agents can read it. Paths are relative to the project folder.
 */
export type FileMap = Record<string, string>;

export const PATHS = {
  spine: "spine.json",
  bible: "game-bible.md",
  agents: "AGENTS.md",
  claude: "CLAUDE.md",
  board: "board.json",
  piecesDir: "pieces",
  outDir: "out",
} as const;

/** FNV-1a, 32-bit. Detects changes to protected files; not for security. */
export function hashText(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

export function pieceFileName(project: Project, id: string): string {
  const index = project.spine.findIndex((p) => p.id === id);
  return `${PATHS.piecesDir}/${String(index + 1).padStart(2, "0")}-${id}.md`;
}

export function renderBible(project: Project): string {
  const entries = bibleEntries(project);
  const lines = [`# Game Bible · ${project.name}`, "", "Locked pieces. Only the app changes this file, by locking a piece.", ""];
  for (const e of entries) lines.push(`## ${e.def.name}`, e.text, "");
  if (!entries.length) lines.push("_Nothing locked yet._", "");
  return lines.join("\n");
}

const AGENTS_MD = `# Rules for any agent in this folder

1. Read game-bible.md first. Never edit it.
2. Your task is the piece file in pieces/ whose status is "drafting". Do only that piece.
3. Use the skill named in that file, from .agents/skills/.
4. Write your answer to out/<same file name as the piece> and nowhere else.
5. Answer format: front matter (piece, bible_hash), then "## Candidate A — <title>",
   "## Candidate B — <title>", "## Candidate C — <title>". End each with a "Fits:" line and a "Risk:" line.
6. Never contradict a locked piece. If one blocks a good idea, say so under "Risk:".
`;

const CLAUDE_MD = `@AGENTS.md\n`;

function renderPieceFile(project: Project, id: string, bibleHash: string): string {
  const def = project.spine.find((p) => p.id === id)!;
  const state = project.pieces[id] ?? emptyPieceState();
  const status = state.locked ? "locked" : nextPieceId(project) === id ? "drafting" : "waiting";
  const front = {
    piece: id,
    name: def.name,
    status,
    skill: def.skill,
    framework: def.framework,
    bible_hash: bibleHash,
    out: `${PATHS.outDir}/${pieceFileName(project, id).slice(PATHS.piecesDir.length + 1)}`,
    picked: state.pickedIndex,
    checks: state.checks,
    locked: state.locked,
    locked_at: state.lockedAt,
    candidates: state.candidates,
  };
  return `---\n${toYaml(front).trimEnd()}\n---\n\n# Task: ${def.name}\n\n${def.task}\n\nIts own fit question: ${def.fit}\n`;
}

/** Serializes a project to the files of its folder. */
export function toFiles(project: Project): FileMap {
  const bible = renderBible(project);
  const bibleHash = hashText(bible);
  const files: FileMap = {
    [PATHS.spine]: JSON.stringify({ version: 1, name: project.name, templateId: project.templateId, createdAt: project.createdAt, spine: project.spine }, null, 2) + "\n",
    [PATHS.bible]: bible,
    [PATHS.agents]: AGENTS_MD,
    [PATHS.claude]: CLAUDE_MD,
    [PATHS.board]: JSON.stringify({ version: 1, items: project.board }, null, 2) + "\n",
  };
  for (const def of project.spine) files[pieceFileName(project, def.id)] = renderPieceFile(project, def.id, bibleHash);
  return files;
}

const SpineFile = z.object({
  version: z.literal(1),
  name: z.string(),
  templateId: z.string(),
  createdAt: z.string(),
  spine: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      framework: z.string(),
      learn: z.string(),
      skill: z.string(),
      task: z.string(),
      fit: z.string(),
      answersTo: z.array(z.string()),
    }),
  ),
});

const BoardFile = z.object({
  version: z.literal(1),
  items: z.array(
    z.object({
      id: z.string(),
      kind: z.enum(["note", "question", "playtest", "parked", "reference", "candidate"]),
      x: z.number(),
      y: z.number(),
      w: z.number(),
      title: z.string().optional(),
      text: z.string(),
      pieceId: z.string().nullable().optional(),
    }),
  ),
});

function readBoard(text: string | undefined): BoardItem[] {
  if (!text) return [];
  try {
    const parsed = BoardFile.safeParse(JSON.parse(text));
    return parsed.success ? parsed.data.items : [];
  } catch {
    return [];
  }
}

const PieceFront = z.object({
  piece: z.string(),
  picked: z.number().int().nullable().optional(),
  checks: z.record(z.string(), z.boolean()).optional(),
  locked: z.string().nullable().optional(),
  locked_at: z.string().nullable().optional(),
  candidates: z
    .array(z.object({ label: z.string(), title: z.string(), body: z.string(), fits: z.string().optional(), risk: z.string().optional() }))
    .optional(),
});

/** Reads a project back from its folder files. game-bible.md is derived, so it is never read. */
export function fromFiles(files: FileMap): Project {
  const spineText = files[PATHS.spine];
  if (!spineText) throw new Error(`Not a project folder: ${PATHS.spine} is missing.`);
  const spineFile = SpineFile.parse(JSON.parse(spineText));
  const pieces: Record<string, PieceState> = {};
  for (const [path, text] of Object.entries(files)) {
    if (!path.startsWith(`${PATHS.piecesDir}/`) || !path.endsWith(".md")) continue;
    const m = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text);
    if (!m) continue;
    const front = PieceFront.safeParse(parseYaml(m[1]));
    if (!front.success) continue;
    const f = front.data;
    pieces[f.piece] = {
      candidates: f.candidates ?? [],
      pickedIndex: f.picked ?? null,
      checks: f.checks ?? {},
      locked: f.locked ?? null,
      lockedAt: f.locked_at ?? null,
    };
  }
  for (const def of spineFile.spine) pieces[def.id] ??= emptyPieceState();
  return { name: spineFile.name, templateId: spineFile.templateId, createdAt: spineFile.createdAt, spine: spineFile.spine, pieces, board: readBoard(files[PATHS.board]) };
}
