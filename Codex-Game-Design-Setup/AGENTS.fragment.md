# Game Design Workspace Rules

For game concepting, game/GDD analysis, mechanics or economy design, and game feel or UX work, activate the `game-design` skill first by reading `~/.agents/skills/game-design/SKILL.md`.

Load relevant references from `~/.agents/skills/game-design/references/` before answering.

- `01-core-foundations-and-lenses.md` — Concepting, Elemental Tetrad, Schell's Lenses, Meaningful Play, 3 Cs, Level Beats.
- `02-systems-mechanics-and-economy.md` — Feedback loops, Sources/Drains/Converters/Traders, balance, randomness.
- `03-player-experience-fun-and-feel.md` — Theory of Fun, Game Feel ("juice"), emotion triggers, intrinsic motivation.
- `04-usability-and-architecture.md` — Affordances, signifiers, mental models, game programming patterns.

Ground recommendations in named frameworks and end with 2–3 concrete next steps or playtest questions.

## Short commands

Recognize and immediately execute the following commands when supplied as user text, including slash-prefixed forms or colon aliases. Read the named skill at `~/.agents/skills/<name>/SKILL.md` and follow its workflow.

| Command | Aliases | Skill and workflow |
| --- | --- | --- |
| `/design-game <idea>` | `design:` | `design-game` — Essential Experience, Elemental Tetrad, Core Loop, Fun Hook |
| `/analyze-game <game or GDD>` | `analyze:`, `analyse:` | `analyze-game` — Core/Meta Loop Breakdown, 5-Lens Critique, Actionable Takeaways |
| `/design-economy <system>` | `economy:` | `design-economy` — Resources, Sources/Drains/Converters/Traders, Feedback Loops, Balance checks |
| `/game-feel <mechanic>` | `feel:` | `game-feel` — Juice, responsiveness, emotion triggers, affordances and signifiers |
| `/level-design <level>` | `level:` | `level-design` — Level beats, Flow channel, sightlines, affordances and signifiers |
| `/sprite-prompt <subject>` | `sprite:` | `sprite-prompt` — Grid layout, frame-by-frame poses, style, palette, negative constraints |
| `/concept-art <screen/state>` | `concept:` | `concept-art` — Composition, mood, camera, HUD/signifiers, style, negative constraints |
| `/asset-ideas [optional constraints]` | `assets:` | `asset-ideas` — Visual Asset Inventory, Asset-to-Mechanic Mapping, 3 Core Gameplay Ideas, Core Loops, Fun/Feel Hooks |

Native explicit skill invocation uses `$skill-name`. If the client intercepts a slash command, use `/prompts:skill-name` where custom prompts are supported, or invoke the skill with `$skill-name`. Treat image attachments as inputs for asset-ideas.
