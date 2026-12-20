# Game Design Workspace Rules

Whenever the user asks to **design a new game**, **brainstorm a concept**, **analyze or critique a game/GDD**, **design mechanics or an economy**, or **improve game feel/UX**:

1. **Always activate the `game-design` skill first** by reading `.agents/skills/game-design/SKILL.md`.
2. **Load the relevant reference file(s)** from `.agents/skills/game-design/references/` before answering:
   - `01-core-foundations-and-lenses.md` — Concepting, Elemental Tetrad, Schell's Lenses, Meaningful Play, 3 Cs, Level Beats.
   - `02-systems-mechanics-and-economy.md` — Feedback loops, Sources/Drains/Converters/Traders, balance, randomness.
   - `03-player-experience-fun-and-feel.md` — Theory of Fun, Game Feel ("juice"), emotion triggers, intrinsic motivation.
   - `04-usability-and-architecture.md` — Affordances, signifiers, mental models, game programming patterns.
3. **Ground every recommendation in named frameworks** from those references, and end with 2–3 concrete next steps or playtest questions.

## Short Commands

Recognize and immediately execute these short commands (whether prefixed with `/` or written as `command:`):

| Command | Trigger / Intent | Workflow |
| :--- | :--- | :--- |
| `/design-game <idea>` or `design: <idea>` | Design a new game concept or pitch | Follow `.agents/skills/design-game/SKILL.md` (Essential Experience, Elemental Tetrad, Core Loop, Fun Hook). |
| `/analyze-game <game or GDD>` or `analyze:` / `analyse:` | Analyze or deconstruct any published game (Play Store, Steam, Epic, etc.) or GDD | Follow `.agents/skills/analyze-game/SKILL.md` (Core/Meta Loop Breakdown, 5-Lens Critique, Actionable Takeaways). |
| `/design-economy <system>` or `economy: <system>` | Design or balance a game's systems/economy | Follow `.agents/skills/design-economy/SKILL.md` (Resources, Sources/Drains/Converters/Traders, Feedback Loops, Balance checks). |
| `/game-feel <mechanic>` or `feel: <mechanic>` | Audit or improve game feel ("juice") & UX | Follow `.agents/skills/game-feel/SKILL.md` (Juice, responsiveness, emotion triggers, affordances & signifiers). |
| `/level-design <level>` or `level: <level>` | Design or critique a level & pacing | Follow `.agents/skills/level-design/SKILL.md` (Level beats, Flow channel, sightlines, affordances & signifiers). |
| `/sprite-prompt <subject>` or `sprite: <subject>` | Generate a ChatGPT prompt for a sprite sheet | Follow `.agents/skills/sprite-prompt/SKILL.md` (Grid layout, frame-by-frame poses, style, palette, negative constraints). |
| `/concept-art <screen/state>` or `concept: <screen/state>` | Generate a ChatGPT prompt for concept art of any screen/state | Follow `.agents/skills/concept-art/SKILL.md` (Composition, mood, camera, HUD/signifiers, style, negative constraints). |
| `/asset-ideas [optional constraints]` or `assets: [optional constraints]` | Generate core gameplay ideas strictly from attached asset reference images | Follow `.agents/skills/asset-ideas/SKILL.md` (Visual Asset Inventory, Asset-to-Mechanic Mapping, 3 Core Gameplay Ideas, Core Loops, Fun/Feel Hooks). |
