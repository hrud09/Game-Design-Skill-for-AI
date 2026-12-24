---
name: analyze-game
description: >-
  Short command workflow to analyze or critique any existing game (published titles from Play Store, App Store, Steam, Epic Games, consoles, etc.) or a user's GDD/prototype using the game-design skill.
  Use when the user runs `/analyze-game`, `analyze:`, `analyse:`, or asks to analyze, deconstruct, review, or critique any game or GDD.
---

# Analyze a Game or GDD

1. Read `~/.agents/skills/game-design/SKILL.md` and load the relevant reference files from `~/.agents/skills/game-design/references/` (`01` through `04` as needed).
2. **Identify the target:**
   - **Published / Commercial Game** (e.g., *Clash of Clans*, *Clash Royale*, or any Play Store, App Store, Steam, Epic Games, or console title): If the game is lesser-known, recently updated, or the user asks about current meta/systems, search the web first to verify its actual core loop, systems, and monetization. Start with a brief **Core Loop & Meta Loop Breakdown** (moment-to-moment loop + session/progression/retention loop).
   - **User's GDD / Prototype:** Read the relevant workspace document(s) or attached materials first.
3. Evaluate the game or GDD using the **5-Lens Critique** workflow:
   1. **Meaningful Play:** Are player actions *discernible* (clear feedback) and *integrated* (lasting impact)?
   2. **Flow & Pacing:** Does challenge scale with skill? Where are boredom, grind, or anxiety spikes?
   3. **Economy & Balance:** How do Sources, Drains, Converters, and Traders work? Are there unchecked snowball loops, inflation, deadlocks, paywalls, or dominant strategies?
   4. **Game Feel & UX:** Are affordances and signifiers clear? How is "juice" used on core actions, onboarding, and feedback?
   5. **Scope & Architecture:** How cleanly are the core systems modeled (e.g., State, Component, Command patterns) and scaled?
4. Cite the specific frameworks used, highlight **Top Strengths**, **Key Risks / Weaknesses**, and **Actionable Takeaways** (what to adapt or avoid in your own designs), then end with **2–3 concrete next steps or playtest/deconstruction questions**.
