import { bibleEntries } from "./project";
import type { Project } from "./types";

/** The prompt for chat AIs: the Game Bible so far, the framework, the task and a fixed answer format. */
export function buildPrompt(project: Project, pieceId: string): string {
  const def = project.spine.find((p) => p.id === pieceId);
  if (!def) throw new Error(`Unknown piece "${pieceId}"`);
  const bible = bibleEntries(project);
  const bibleText = bible.length
    ? bible.map((b) => `- ${b.def.name}: ${b.text}`).join("\n")
    : "- (nothing locked yet)";
  return [
    "ROLE: Senior game designer at a professional studio.",
    "",
    `GAME: ${project.name}`,
    "",
    "GAME BIBLE (locked, do not contradict):",
    bibleText,
    "",
    `PIECE: ${def.name}`,
    `FRAMEWORK: ${def.framework}`,
    "",
    `TASK: ${def.task}`,
    "",
    "FORMAT (follow exactly):",
    "## Candidate A — <short title>",
    "<2–4 sentences>",
    "Fits: <how it fits the locked pieces>",
    "Risk: <its biggest risk>",
    "",
    "Repeat for Candidate B and Candidate C. No other headings.",
  ].join("\n");
}
