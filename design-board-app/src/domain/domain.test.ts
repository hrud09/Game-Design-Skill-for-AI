import { describe, expect, it } from "vitest";
import { fromFiles, hashText, PATHS, renderBible, toFiles } from "./folderFormat";
import { parseAnswer } from "./parseAnswer";
import { canLock, createProject, fitQuestions, lockPiece, nextPieceId, statusOf, updatePiece } from "./project";
import { buildPrompt } from "./prompt";
import { buildSpine, TEMPLATES } from "./templates";
import type { Project } from "./types";

const NOW = new Date("2026-12-21T12:00:00Z");

function lockWith(project: Project, id: string, title: string): Project {
  let p = updatePiece(project, id, { candidates: [{ label: "A", title, body: "" }], pickedIndex: 0 });
  const checks = Object.fromEntries(fitQuestions(p, id).map((q) => [q.id, true]));
  p = updatePiece(p, id, { checks });
  return lockPiece(p, id, NOW);
}

describe("templates", () => {
  it("only links a piece to pieces that come before it, and Pitch to everything", () => {
    for (const t of TEMPLATES) {
      const spine = buildSpine(t);
      spine.forEach((p, i) => {
        const earlier = spine.slice(0, i).map((x) => x.id);
        for (const dep of p.answersTo) expect(earlier).toContain(dep);
      });
      const pitch = spine.find((p) => p.id === "pitch")!;
      expect(pitch.answersTo).toEqual(spine.slice(0, -1).map((p) => p.id));
    }
  });
});

describe("locking", () => {
  it("unlocks pieces strictly in spine order", () => {
    let p = createProject("Tower Tantrum", "base", NOW);
    expect(nextPieceId(p)).toBe("seed");
    expect(statusOf(p, "exp")).toBe("waiting");
    expect(canLock(p, "exp").ok).toBe(false);
    p = lockWith(p, "seed", "Chat picks the army");
    expect(statusOf(p, "seed")).toBe("locked");
    expect(statusOf(p, "exp")).toBe("drafting");
  });

  it("needs a picked candidate and every fit question answered", () => {
    let p = lockWith(createProject("T", "base", NOW), "seed", "Seed text");
    expect(canLock(p, "exp").reason).toBe("Pick a candidate first.");
    p = updatePiece(p, "exp", { candidates: [{ label: "A", title: "Panic then pride", body: "" }], pickedIndex: 0 });
    expect(canLock(p, "exp").reason).toBe("Answer every fit question.");
    p = updatePiece(p, "exp", { checks: { "dep:seed": true } });
    expect(canLock(p, "exp").ok).toBe(false);
    p = updatePiece(p, "exp", { checks: { "dep:seed": true, own: true } });
    expect(canLock(p, "exp").ok).toBe(true);
  });

  it("asks one fit question per linked locked piece plus its own", () => {
    let p = createProject("T", "base", NOW);
    p = lockWith(p, "seed", "S");
    p = lockWith(p, "exp", "E");
    p = lockWith(p, "players", "P");
    const qs = fitQuestions(p, "verb");
    expect(qs.map((q) => q.id)).toEqual(["dep:exp", "dep:players", "own"]);
    expect(qs[0].text).toContain('"E"');
  });
});

describe("prompt", () => {
  it("carries the Game Bible and the fixed answer format", () => {
    const p = lockWith(createProject("Tower Tantrum", "base", NOW), "seed", "Chat picks the army");
    const prompt = buildPrompt(p, "exp");
    expect(prompt).toContain("- Seed: Chat picks the army");
    expect(prompt).toContain("## Candidate A");
    expect(prompt).toContain("Schell");
  });
});

describe("parseAnswer", () => {
  it("parses the requested format with Fits and Risk lines", () => {
    const { candidates } = parseAnswer(`Here you go:

## Candidate A — Scout, Place, Brace
See the army for 5 s.
Place 3 defenses.
Fits: panic then pride.
Risk: repetitive.

## Candidate B — Build, Stream, Survive
Viewers vote in units.
Risk: needs an audience.`);
    expect(candidates).toHaveLength(2);
    expect(candidates[0]).toMatchObject({ label: "A", title: "Scout, Place, Brace", body: "See the army for 5 s. Place 3 defenses.", fits: "panic then pride.", risk: "repetitive." });
    expect(candidates[1].fits).toBeUndefined();
  });

  it("accepts bold headings, colons and front matter from agents", () => {
    const { frontMatter, candidates } = parseAnswer(`---
piece: core-loop
bible_hash: 9f2c41
---
**Candidate A: Draft and drop**
Body one.
- **Risk:** slow start

### candidate b - Second idea
Body two.`);
    expect(frontMatter).toMatchObject({ piece: "core-loop", bible_hash: "9f2c41" });
    expect(candidates.map((c) => [c.label, c.title])).toEqual([
      ["A", "Draft and drop"],
      ["B", "Second idea"],
    ]);
    expect(candidates[0].risk).toBe("slow start");
  });

  it("returns no candidates for an answer without headings", () => {
    expect(parseAnswer("Just some prose.").candidates).toEqual([]);
  });
});

describe("folder format", () => {
  it("round-trips a project through its files", () => {
    let p = createProject("Tower Tantrum", "tap", NOW);
    p = lockWith(p, "seed", "One-tap tower toss");
    p = updatePiece(p, "exp", { candidates: [{ label: "A", title: "Flow", body: "x", risk: "r" }], pickedIndex: 0, checks: { own: true } });
    const files = toFiles(p);
    expect(Object.keys(files)).toEqual(expect.arrayContaining([PATHS.spine, PATHS.bible, PATHS.agents, PATHS.claude, "pieces/01-seed.md", "pieces/10-pitch.md"]));
    expect(files[PATHS.claude]).toBe("@AGENTS.md\n");
    expect(fromFiles(files)).toEqual(p);
  });

  it("writes the bible hash into every piece file, and the hash changes on lock", () => {
    const p0 = createProject("T", "base", NOW);
    const p1 = lockWith(p0, "seed", "S");
    const h0 = hashText(renderBible(p0));
    const h1 = hashText(renderBible(p1));
    expect(h0).not.toBe(h1);
    expect(toFiles(p1)["pieces/02-exp.md"]).toContain(`bible_hash: ${h1}`);
    expect(toFiles(p1)["pieces/02-exp.md"]).toContain("status: drafting");
  });

  it("rejects a folder without spine.json", () => {
    expect(() => fromFiles({ "notes.md": "hi" })).toThrow(/spine.json/);
  });
});
