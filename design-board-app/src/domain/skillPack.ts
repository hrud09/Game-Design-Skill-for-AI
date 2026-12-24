import type { FileMap } from "./folderFormat";

/**
 * The design skills from this repository's .agents/skills, bundled into the app at build time.
 * The agent export copies them into every project folder.
 */
const raw = import.meta.glob("../../../.agents/skills/**/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;

export const SKILL_PACK: FileMap = Object.fromEntries(
  Object.entries(raw)
    .map(([path, text]) => [path.replace(/^.*\.agents\/skills\//, ""), text] as const)
    .sort(([a], [b]) => a.localeCompare(b)),
);

/** Skill folder names, for the spine editor's "Agent skill" menu. */
export const SKILL_NAMES: string[] = [...new Set(Object.keys(SKILL_PACK).map((p) => p.split("/")[0]))];
