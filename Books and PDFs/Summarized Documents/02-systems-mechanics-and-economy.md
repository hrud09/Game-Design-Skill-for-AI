# Systems, Mechanics & Economy

Reference frameworks distilled from:
- *Advanced Game Design: A Systems Approach* (Michael Sellers)
- *Game Mechanics: Advanced Game Design* (Ernest Adams & Joris Dormans)
- *Challenges for Game Designers* (Brenda Brathwaite & Ian Schreiber)

---

## 1. Systems Thinking (*Advanced Game Design*)
A game is a **complex adaptive system** composed of:
- **Parts (Objects/Entities):** Have attributes/states.
- **Interactions (Relationships):** How parts affect each other.
- **Feedback Loops:**
  - **Positive (Reinforcing) Loops:** Amplify change (e.g., snowballing/rich-get-richer). Great for creating momentum and decisive endings, but dangerous if unchecked.
  - **Negative (Balancing) Loops:** Resist change and stabilize the system (e.g., rubber-banding, upkeep costs, diminishing returns). Essential for maintaining tension and fairness.
- **Emergence:** Complex, unexpected behaviors arising from simple, well-defined rules interacting.

---

## 2. Internal Economies & Machinations (*Game Mechanics*)
Every game economy consists of four core mechanisms:
1. **Sources:** Create resources out of nothing (e.g., enemy drops, passive income, spawn points).
2. **Drains:** Permanently remove resources from the game (e.g., ammo spent, unit death, repair costs).
3. **Converters:** Transform one resource into another (e.g., gold → sword, wood + stone → house).
4. **Traders:** Exchange resources between entities without changing total supply (e.g., player-to-player market).

### Economy Health Checklist
- **Inflation check:** If Sources > Drains, resources lose value. Add meaningful Drains or Converters.
- **Deadlock check:** If Drains > Sources, players get stuck. Ensure minimum viable recovery loops.
- **Dominant Strategy check:** If one Converter/loop strictly outperforms all others, players will optimize the fun out of the game. Introduce trade-offs, diminishing returns, or rock-paper-scissors counters.

---

## 3. Mechanics & Balancing (*Challenges for Game Designers*)
- **Core vs. Secondary Mechanics:**
  - **Core:** The actions the player repeats every few seconds/turns. Must be fun on their own.
  - **Secondary:** Support, contextualize, or pace the core loop (e.g., inventory, skill trees, crafting).
- **Balancing Techniques:**
  - **Transitive (Numerical) Balance:** Direct power scaling (cost vs. stat).
  - **Intransitive (Rock-Paper-Scissors) Balance:** Circular counters where no single option is universally best.
  - **Asymmetric Balance:** Different factions/roles with distinct mechanics that are balanced at the macro level.
- **Randomness & Skill:**
  - **Input Randomness:** Randomness *before* the player's decision (e.g., procedural map, card draw). Rewards adaptability.
  - **Output Randomness:** Randomness *after* the player's decision (e.g., dice roll to hit). Creates tension/gambling, but too much feels unfair.
