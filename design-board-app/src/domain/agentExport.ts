import { hashText, PATHS, pieceFileName, renderBible, toFiles, type FileMap } from "./folderFormat";
import { parseAnswer } from "./parseAnswer";
import type { Candidate, Project } from "./types";

export type AgentId = "claude" | "codex" | "antigravity" | "other";

export interface AgentInfo {
  id: AgentId;
  name: string;
  reads: string;
  note: string;
}

export const AGENTS: AgentInfo[] = [
  { id: "claude", name: "Claude Code", reads: "CLAUDE.md", note: "Gets a CLAUDE.md that imports AGENTS.md, plus the skills in .claude/skills." },
  { id: "codex", name: "Codex", reads: "AGENTS.md", note: "Reads the shared AGENTS.md and the skills in .agents/skills directly." },
  { id: "antigravity", name: "Antigravity", reads: "AGENTS.md", note: "Open the folder as a workspace; the agent panel reads the shared rules." },
  { id: "other", name: "Any other agent", reads: "AGENTS.md", note: "Most coding agents read AGENTS.md. The task file works on its own too." },
];

export const STUDIO_DIR = ".studio";
export const MANIFEST = `${STUDIO_DIR}/manifest.json`;

/** out/NN-id.md: the one file the agent may write for a piece. */
export function outPathFor(project: Project, pieceId: string): string {
  return `${PATHS.outDir}/${pieceFileName(project, pieceId).slice(PATHS.piecesDir.length + 1)}`;
}

function shellQuote(path: string): string {
  return /^[\w./~-]+$/.test(path) ? path : `"${path.replace(/(["\\$`])/g, "\\$1")}"`;
}

export function runInstructions(agent: AgentId, folder: string, pieceFile: string): { intro: string; cmd: string } {
  const task = `Do the task in ${pieceFile}`;
  switch (agent) {
    case "claude":
      return { intro: "Run this in a terminal. Claude Code reads CLAUDE.md, which points at the shared rules and the task file.", cmd: `cd ${shellQuote(folder)}\nclaude "${task}"` };
    case "codex":
      return { intro: "Run this in a terminal. Codex reads AGENTS.md, which points at the task file.", cmd: `cd ${shellQuote(folder)}\ncodex "${task}"` };
    case "antigravity":
      return { intro: "Antigravity is an editor, not a terminal tool: open the folder, then type the line below in the agent panel.", cmd: `Open ${folder} in Antigravity, then type in the agent panel:\n${task}` };
    default:
      return { intro: "Point your agent at the folder. Everything it needs is in AGENTS.md and the task file.", cmd: `Open ${folder} in your agent and ask it to:\n${task}` };
  }
}

/** Files the app owns. An agent must leave these exactly as the app wrote them. */
export function protectedFiles(project: Project): FileMap {
  const files = toFiles(project);
  delete files[PATHS.board];
  return files;
}

/**
 * Everything written for an agent: the project files, the skill pack (in .agents/skills, and
 * .claude/skills for Claude Code), an out/ folder and a manifest of the protected files.
 */
export function agentFiles(project: Project, agent: AgentId, skills: FileMap, pieceId: string, now = new Date()): FileMap {
  const files: FileMap = { ...toFiles(project) };
  for (const [rel, text] of Object.entries(skills)) {
    files[`.agents/skills/${rel}`] = text;
    if (agent === "claude") files[`.claude/skills/${rel}`] = text;
  }
  const out = outPathFor(project, pieceId);
  files[`${PATHS.outDir}/README.md`] = `# out/\n\nThe only folder an agent may write to. Answer the drafting piece in ${out}.\nThe app reads answers from here; it never reads anything else you write.\n`;
  const prot = protectedFiles(project);
  files[MANIFEST] =
    JSON.stringify(
      {
        project: project.name,
        exported: now.toISOString(),
        agent,
        piece: pieceId,
        bible_hash: hashText(renderBible(project)),
        watch: out,
        protected: Object.fromEntries(Object.entries(prot).map(([p, t]) => [p, hashText(t)])),
      },
      null,
      2,
    ) + "\n";
  return files;
}

export type CheckLevel = "ok" | "warn" | "fail";

export interface AnswerCheck {
  level: CheckLevel;
  title: string;
  text: string;
}

export interface AnswerReport {
  outPath: string;
  outText: string | null;
  candidates: Candidate[];
  checks: AnswerCheck[];
  /** Files the agent added or changed outside out/ since the export. */
  stray: string[];
  /** Protected files the agent changed. */
  tampered: string[];
  canImport: boolean;
}

/** Folders that are never the agent's answer: copied skills, version control, app state. */
const IGNORED = /^(\.agents|\.claude|\.git|\.studio|node_modules)\//;

/**
 * Checks what an agent left in the folder against the project in memory.
 * `before` is the folder as it was right after the export, to spot new files.
 */
export function checkAgentAnswer(project: Project, pieceId: string, disk: FileMap, before: FileMap): AnswerReport {
  const outPath = outPathFor(project, pieceId);
  const outText = disk[outPath] ?? null;
  const checks: AnswerCheck[] = [];
  const pieceName = project.spine.find((p) => p.id === pieceId)?.name ?? pieceId;

  if (outText === null) {
    checks.push({ level: "fail", title: "No answer file yet", text: `Expected ${outPath}.` });
  } else {
    checks.push({ level: "ok", title: "Answer file found", text: outPath });
  }

  const parsed = outText ? parseAnswer(outText) : { frontMatter: {}, candidates: [] };
  const candidates = parsed.candidates;
  if (outText !== null) {
    const hash = parsed.frontMatter.bible_hash;
    const current = hashText(renderBible(project));
    if (hash === undefined) checks.push({ level: "warn", title: "No Bible version in the answer", text: "The header has no bible_hash, so the app can't tell which design it was written against." });
    else if (String(hash).padStart(8, "0") === current) checks.push({ level: "ok", title: "Matches the current Bible", text: `bible_hash ${current} is the version you exported.` });
    else checks.push({ level: "warn", title: "Written against an older Bible", text: `bible_hash ${String(hash)} is not the current ${current}. Pieces were locked since; check it still fits.` });

    const piece = parsed.frontMatter.piece;
    if (piece !== undefined && String(piece) !== pieceId) checks.push({ level: "warn", title: "Answer names another piece", text: `It says piece: ${String(piece)}, but this export was for ${pieceName}.` });

    if (!candidates.length) checks.push({ level: "fail", title: "No candidates found", text: 'The answer needs headings like "## Candidate A — Title".' });
    else {
      const missing = candidates.filter((c) => !c.fits || !c.risk).length;
      checks.push(
        missing
          ? { level: "warn", title: `${candidates.length} candidates, ${missing} missing Fits or Risk`, text: "They can still be imported; you can add the lines by hand." }
          : { level: "ok", title: `${candidates.length} candidates, all with Fits and Risk lines`, text: "Ready to become cards in Collect." },
      );
    }
  }

  const prot = protectedFiles(project);
  const tampered = Object.keys(prot).filter((p) => disk[p] !== undefined && disk[p] !== prot[p]);
  checks.push(
    tampered.length
      ? { level: "warn", title: `${tampered.length} protected file${tampered.length > 1 ? "s" : ""} changed`, text: `${tampered.join(", ")}. The app writes them again from the project, so these edits will be lost.` }
      : { level: "ok", title: "Protected files unchanged", text: "game-bible.md, AGENTS.md, spine.json and pieces/ match what the app wrote." },
  );

  const stray = Object.keys(disk).filter(
    (p) => !p.startsWith(`${PATHS.outDir}/`) && !IGNORED.test(p) && !(p in prot) && p !== PATHS.board && disk[p] !== before[p],
  );
  if (stray.length)
    checks.push({ level: "warn", title: `${stray.length} file${stray.length > 1 ? "s" : ""} outside out/`, text: `${stray.join(", ")}. Keep as a canvas note, or discard.` });

  return { outPath, outText, candidates, checks, stray, tampered, canImport: candidates.length > 0 };
}
