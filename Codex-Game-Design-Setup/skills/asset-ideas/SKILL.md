---
name: asset-ideas
description: >-
  Short command workflow to generate core gameplay ideas strictly from attached asset reference images using the game-design skill.
  Use when the user runs `/asset-ideas`, `assets:`, or attaches asset reference images and asks for gameplay ideas based only on those assets.
---

# Generate Core Gameplay Ideas from Asset Reference Images

1. Read `~/.agents/skills/game-design/SKILL.md` and load the relevant references:
   - `~/.agents/skills/game-design/references/01-core-foundations-and-lenses.md` (Essential Experience, Elemental Tetrad, Core Loop, 3 Cs)
   - `~/.agents/skills/game-design/references/03-player-experience-fun-and-feel.md` (Theory of Fun, Game Feel / "juice")
   - `~/.agents/skills/game-design/references/04-usability-and-architecture.md` (Affordances & Signifiers)
2. **Inspect the attached asset reference image(s) carefully** before proposing anything. If no image is attached or referenced, ask the user to attach one or more asset images first.
3. **Strict Asset-Only Constraint:** Derive all core verbs, entities, rules, and loops **only** from what is visibly present in the attached asset images (characters, props, tiles, objects, UI, perspective, palette, mood). Do not invent unrelated characters, complex lore, or heavy unshown asset sets—only allow minimal technical glue (e.g., basic particles, screen shake, simple score/timer UI) when needed.
4. Structure the response as:
   - **Visual Asset Inventory:** Brief bullet list of what's visible in the image(s)—perspective/camera, actors/objects, interactive props/tiles, natural visual affordances/signifiers (Norman), and aesthetic tone.
   - **3 Distinct Core Gameplay Ideas** (varied in genre/verb/pacing, e.g., action/arcade, puzzle/tactical, physics/resource loop). For each idea include:
     - **Pitch & Essential Experience:** 1-sentence concept + what the player *feels* (Schell).
     - **Asset-to-Mechanic Mapping:** Explicit mapping of visible assets → gameplay roles (player, obstacle, collectible, trigger, goal, feedback).
     - **Core Loop:** 3–5 step loop (`Action → Feedback → Reward → Progression`).
     - **Primary Fun Hook & Game Feel:** The core pattern the player learns/masters (Koster) and the signature "juice" moment (Swink).
     - **Elemental Tetrad Fit:** Why the mechanics naturally reinforce the existing aesthetics and perspective.
5. Cite the named frameworks used and end with **2–3 concrete next steps or playtest questions** (e.g., which idea to expand with `/design-game`, what single mechanic to prototype first, or whether a minimal extra asset would elevate the top pick).
