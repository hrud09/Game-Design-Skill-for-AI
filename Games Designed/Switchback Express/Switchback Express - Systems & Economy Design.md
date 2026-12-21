# Switchback Express — Systems & Economy Design

Grounded in **Adams & Dormans (*Game Mechanics*)**, **Michael Sellers (*Advanced Game Design*)**, and **Brathwaite & Schreiber (*Challenges for Game Designers*)**.

---

## 1. Resources & Flow (Sources, Drains, Converters, Traders)

| Resource | Sources (Inflow) | Drains (Outflow) | Converters / Traders |
| :--- | :--- | :--- | :--- |
| **Tile Actions** *(per Island)* | Base `6` per Island + Skill Card bonuses | `1` per tile rotation, `1` per tile swap/placement | **Converter:** Unused Tile Actions at Launch → `+25 pts` each |
| **Cargo Score (Pts)** | Coupling cars (`+20`), 3-of-a-Kind Cash-In (`+100`), Card bonuses | **Stage Quota** (must meet/exceed to advance; resets each Island) | **Converter:** Excess Score above Quota → **Gold Tickets** (`1 Ticket` per `100` surplus pts, capped at `+5/Island`) |
| **Multiplier (`×Mult`)** | Same-color chains (`×2`/`×3`/`×4`), Skill Cards (`Boxcar Freight`, `Buffer Rebound`) | Resets to `×1` between Islands (or on broken chain) | Multiplies Cargo Score at end of Launch |
| **Gold Tickets** *(Run Currency)* | Stage clear (`+3`) + Surplus Score conversion (max `+5`) | Reroll 1-of-3 Card Draft (`2 → 3 → 4 Tickets`), Buy extra Tile Action (`2 Tickets`), Upgrade a Card (`4 Tickets`) | **Trader (Depot Shop):** Spend Tickets between Islands to customize your build |
| **Skill Cards** *(Max `5` Slots)* | 1-of-3 Draft after every Island | Selling/replacing a card when slots are full (`+2 Tickets`) | Modifies scoring rules, track physics, or action economy |

---

## 2. Target Stage Quota Curve (6-Island Run)

| Island | Score Quota | Design Beat / Difficulty Escalation |
| :--- | :--- | :--- |
| **Island 1** | `300 pts` | Intro — teaches 3-of-a-Kind Cash-In on a clean 5×5 grid |
| **Island 2** | `650 pts` | 1st Skill Card online; introduces Boom Gates |
| **Island 3** | `1,200 pts` | First synergy check; 4 car colors active |
| **Island 4** | `2,200 pts` | 2–3 cards synergizing; denser Boom Gates & Buffer Stops |
| **Island 5** | `4,000 pts` | Build engine must be online; tighter routing |
| **Island 6 (Boss)** | `7,000 pts` | Dense 5×5 or 6×6 archipelago + 1 locked-tile modifier |

---

## 3. Feedback Loops (*Michael Sellers*)
- **Positive (Reinforcing) Loop:** Smart routing → Surplus Score → More **Gold Tickets** → Reroll/upgrade into stronger **Skill Card** synergies → Exponentially higher `×Mult` runs.
- **Negative (Balancing) Loops:**
  1. **5-Card Slot Cap:** Forces tough replacement choices instead of infinite passive stacking.
  2. **Escalating Quotas & Board Density:** More colors and Boom Gates increase routing friction each Island, requiring sharper planning to keep the scoring engine running.

---

## 4. Economy Risk Audit (*Adams & Dormans* / *Brathwaite & Schreiber*)
- **Inflation Check:** Gold Tickets could inflate on runaway builds.
  - *Mitigation:* Cap Surplus Score conversion at `+5 Tickets` per Island and escalate Depot Shop reroll costs (`2 → 3 → 4 Tickets`).
- **Deadlock Check:** A bad procedural board could trap the Locomotive with zero valid moves.
  - *Mitigation:* Guarantee at least 1 valid 4-tile path from the Locomotive during generation, and provide **1 Free "Emergency Rotate"** if the train has 0 valid moves.
- **Dominant Strategy Check:** Any card that removes color-matching or grants unlimited Tile Actions breaks the core spatial puzzle.
  - *Mitigation:* Keep all high-power cards **intransitive / trade-off based** (e.g., *Boxcar Freight* boosts Ribbed Boxcars but zeroes out Open Hoppers; *Gate Smasher* awards points but drops the last car).

---

## 5. Randomness Design
- **100% Input Randomness:** Procedural island layout, car colors, 3-tile hand, and 1-of-3 Skill Card drafts all occur *before* the player commits.
- **0% Output Randomness:** Once the player hits **Launch**, the train simulation is completely deterministic—every crash or combo feels 100% earned.

---

## 6. Balancing & Playtest Questions
1. Does the `300 → 650 → 1,200` quota curve feel tense yet achievable on Island 3 with 2 drafted cards?
2. Is the `+5 Tickets` surplus cap tight enough to keep Depot Shop decisions meaningful on Islands 4–6?
3. Are any of the 6 starter Skill Cards strictly outperforming the others regardless of board layout?
