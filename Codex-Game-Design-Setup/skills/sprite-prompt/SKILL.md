---
name: sprite-prompt
description: >-
  Short command workflow to generate a fully detailed, copy-paste-ready ChatGPT image prompt for game sprite sheets.
  Use when the user runs `/sprite-prompt`, `sprite:`, or asks for a ChatGPT prompt to generate a sprite sheet for any game or game idea.
---

# Generate ChatGPT Sprite Sheet Prompt

1. Read `~/.agents/skills/game-design/SKILL.md` and `~/.agents/skills/game-design/references/03-player-experience-fun-and-feel.md` (for readable silhouettes and animation key poses: anticipation, action/impact, follow-through).
2. If the user references an existing game/GDD in the workspace, read it first so the art direction, palette, and character/object details match.
3. Produce a **ready-to-paste ChatGPT prompt** inside a fenced code block containing:
   - **Subject & Role:** Character, enemy, prop, tile, or VFX item, plus its visual identity and silhouette readability.
   - **Art Style & Perspective:** Exact style (e.g., 16-bit pixel art with crisp pixel edges, hand-painted 2D, vector cel-shaded), camera angle (side-scroller, 3/4 top-down, isometric), line weight, and lighting direction.
   - **Color Palette:** Specific mood and key colors that separate the sprite from game backgrounds.
   - **Sprite Sheet Layout & Grid:** Exact grid dimensions (e.g., `4 columns x 4 rows` or `6-frame horizontal strip`), uniform cell sizing, centered baseline/pivot, equal padding, and zero overlapping sprites.
   - **Row-by-Row / Frame-by-Frame Breakdown:** Explicit pose list (e.g., Row 1: Idle 4 frames; Row 2: Run 4 frames; Row 3: Attack anticipation, strike, follow-through, recovery; Row 4: Hit & Defeat).
   - **Background & Technical Specs:** Flat solid single-color background (e.g., pure white `#FFFFFF` or chroma-key green `#00FF00`) for clean cutout, no ground shadows bleeding across cells.
   - **Strict Negative Constraints:** No grid lines, no text, no numbers/labels, no watermarks, no inconsistent proportions or costume drift between frames.
4. After the prompt block, briefly list **2–3 quick follow-up tips** (e.g., recommended frame rate, slicing dimensions, or next sprite sheet to generate).
