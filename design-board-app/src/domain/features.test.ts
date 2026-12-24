import { describe, expect, it } from "vitest";
import { agentFiles, checkAgentAnswer, outPathFor, runInstructions } from "./agentExport";
import { mergeCandidates, removeCandidate } from "./candidates";
import { fromFiles, hashText, renderBible, toFiles } from "./folderFormat";
import { createProject, fitQuestions, lockPiece, updatePiece } from "./project";
import { applySpineToProject, customPiece, frozenCount, insertPiece, libraryPiece, movePiece, removePiece, spineIssues } from "./spineEdit";
import { TEMPLATES } from "./templates";
import type { Project } from "./types";

const NOW = new Date("2026-12-21T12:00:00Z");

function lockWith(project: Project, id: string, title: string): Project {
  let p = updatePiece(project, id, { candidates: [{ label: "A", title, body: "" }], pickedIndex: 0 });
  p = updatePiece(p, id, { checks: Object.fromEntries(fitQuestions(p, id).map((q) => [q.id, true])) });
  return lockPiece(p, id, NOW);
}

describe("candidates", () => {
  const state = { candidates: [{ label: "A", title: "One", body: "" }, { label: "B", title: "Two", body: "" }], pickedIndex: 1, checks: {}, locked: null, lockedAt: null };
  it("adds with fresh letters and keeps the pick; replace clears it", () => {
    const added = mergeCandidates(state, [{ label: "A", title: "Three", body: "" }], "add");
    expect(added.candidates.map((c) => c.label)).toEqual(["A", "B", "C"]);
    expect(added.pickedIndex).toBe(1);
    expect(mergeCandidates(state, [{ label: "A", title: "X", body: "" }], "replace").pickedIndex).toBeNull();
  });
  it("keeps the pick on the same candidate after a removal", () => {
    const r = removeCandidate(state, 0);
    expect(r.pickedIndex).toBe(0);
    expect(r.candidates[0]).toMatchObject({ label: "A", title: "Two" });
  });
});

describe("board", () => {
  it("round-trips canvas items through board.json", () => {
    const p = { ...createProject("T", "base", NOW), board: [{ id: "b1", kind: "question" as const, x: 10, y: 20, w: 220, text: "Free votes?", pieceId: "loop" }] };
    expect(fromFiles(toFiles(p))).toEqual(p);
  });
});

describe("spine editing", () => {
  const spine = createProject("T", "tap", NOW).spine;
  it("inserts before Pitch and makes Pitch answer to it", () => {
    const next = insertPiece(spine, libraryPiece("econ"));
    expect(next[next.length - 2].id).toBe("econ");
    expect(next[next.length - 1].answersTo).toContain("econ");
    expect(next.find((p) => p.id === "econ")!.answersTo).toEqual(["loop"]);
  });
  it("flags a piece moved above one it answers to", () => {
    const i = spine.findIndex((p) => p.id === "feel");
    const moved = movePiece(spine, i, -1);
    expect(spineIssues(spine)).toEqual([]);
    expect(spineIssues(moved).some((x) => x.pieceId === "feel")).toBe(true);
  });
  it("removes links when a piece is removed, and names custom pieces uniquely", () => {
    expect(removePiece(spine, "exp").some((p) => p.answersTo.includes("exp"))).toBe(false);
    const c1 = customPiece(spine);
    expect(customPiece(insertPiece(spine, c1)).id).toBe("custom-2");
  });
  it("refuses to change locked pieces of a running project, but allows edits after them", () => {
    const p = lockWith(lockWith(createProject("T", "base", NOW), "seed", "S"), "exp", "E");
    expect(frozenCount(p)).toBe(2);
    expect(() => applySpineToProject(p, movePiece(p.spine, 1, -1))).toThrow(/locked/);
    const next = applySpineToProject(p, removePiece(p.spine, "money"));
    expect(next.pieces.money).toBeUndefined();
    expect(next.pieces.seed.locked).toBe("S");
  });
  it("builds a project from a house template", () => {
    const house = { id: "house-x", name: "X", description: "", pieceIds: [], spine: insertPiece(spine, customPiece(spine)), house: true };
    const p = createProject("T", "house-x", NOW, [...TEMPLATES, house]);
    expect(p.spine.map((d) => d.id)).toContain("custom-1");
  });
});

describe("agent export", () => {
  const p = lockWith(createProject("Tower Tantrum", "base", NOW), "seed", "Chat picks the army");
  const skills = { "design-game/SKILL.md": "# skill" };

  it("writes skills, a manifest and an out/ folder; .claude/skills only for Claude Code", () => {
    const claude = agentFiles(p, "claude", skills, "exp", NOW);
    expect(claude[".agents/skills/design-game/SKILL.md"]).toBe("# skill");
    expect(claude[".claude/skills/design-game/SKILL.md"]).toBe("# skill");
    expect(claude["out/README.md"]).toContain("out/02-exp.md");
    expect(JSON.parse(claude[".studio/manifest.json"]).bible_hash).toBe(hashText(renderBible(p)));
    expect(agentFiles(p, "codex", skills, "exp", NOW)[".claude/skills/design-game/SKILL.md"]).toBeUndefined();
  });

  it("quotes folders with spaces in run commands", () => {
    expect(runInstructions("codex", "/Users/me/My Games/tt", "pieces/02-exp.md").cmd).toContain('cd "/Users/me/My Games/tt"');
  });

  it("checks the answer: hash, candidates, protected files and stray files", () => {
    const before = agentFiles(p, "codex", skills, "exp", NOW);
    const hash = hashText(renderBible(p));
    const disk = {
      ...before,
      [outPathFor(p, "exp")]: `---\npiece: exp\nbible_hash: ${hash}\n---\n## Candidate A — Panic\nBody.\nFits: yes\nRisk: no\n## Candidate B — Pride\nBody.`,
      "game-bible.md": "edited",
      "notes/loop-math.md": "maths",
    };
    const r = checkAgentAnswer(p, "exp", disk, before);
    expect(r.candidates).toHaveLength(2);
    expect(r.canImport).toBe(true);
    expect(r.tampered).toEqual(["game-bible.md"]);
    expect(r.stray).toEqual(["notes/loop-math.md"]);
    expect(r.checks.find((c) => c.title === "Matches the current Bible")?.level).toBe("ok");
    expect(r.checks.some((c) => c.title.includes("missing Fits or Risk"))).toBe(true);
  });

  it("flags a stale Bible and a missing answer", () => {
    const before = toFiles(p);
    expect(checkAgentAnswer(p, "exp", before, before).canImport).toBe(false);
    const r = checkAgentAnswer(p, "exp", { ...before, "out/02-exp.md": "---\nbible_hash: 0000\n---\n## Candidate A — X\nY" }, before);
    expect(r.checks.find((c) => c.title.includes("older Bible"))?.level).toBe("warn");
  });
});
