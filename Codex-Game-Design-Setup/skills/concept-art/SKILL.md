---
name: concept-art
description: >-
  Short command workflow to generate a fully detailed, copy-paste-ready ChatGPT image prompt for game concept art of any screen or game state.
  Use when the user runs `/concept-art`, `concept:`, or asks for a ChatGPT prompt to generate concept art, key art, UI mockups, or screen visuals for any game or game idea.
---

# Generate ChatGPT Concept Art Prompt (Any Screen or Game State)

1. Read `~/.agents/skills/game-design/SKILL.md`, `~/.agents/skills/game-design/references/01-core-foundations-and-lenses.md` (Elemental Tetrad, 3 Cs), and `~/.agents/skills/game-design/references/04-usability-and-architecture.md` (Affordances, signifiers, visual hierarchy).
2. If the user references an existing game/GDD in the workspace, read it first so the theme, mechanics, and visual direction match.
3. Produce a **ready-to-paste ChatGPT prompt** inside a fenced code block containing:
   - **Screen / Game State & Aspect Ratio:** Exact screen type (e.g., Title Screen, Active Gameplay + HUD, Boss Encounter, Shop/Inventory, Level Select, Victory/Game Over) and aspect ratio (e.g., `16:9 widescreen` or `9:16 mobile portrait`).
   - **Essential Experience & Mood:** The core emotion the frame must evoke, lighting setup, atmosphere, and color palette.
   - **Camera & Composition:** Camera angle, focal point, foreground/midground/background depth, and sightlines guiding the player's eye.
   - **Key Gameplay Elements & Characters:** What is happening on screen, clear figure-ground contrast, and readable action/signifiers.
   - **UI / HUD Overlay (when applicable):** Exact placement, style (diegetic vs. non-diegetic), and minimal clean labels for HUD elements (health, resources, action buttons, minimap).
   - **Art Style & Rendering Quality:** Specific artistic style, brushwork/pixel density, texture detail, and cohesive visual language.
   - **Strict Negative Constraints:** No garbled/unreadable text, no watermarks, no cluttered overlapping UI, no off-style artifacts.
4. After the prompt block, suggest **2–3 companion screens or game states** to generate next to build a complete visual pitch.
