# Over Stacked — Game Design Document (GDD)

**Genre:** Run-Based Incremental / Tactical Arcade Puzzle  
**Platform:** PC (Keyboard-first gameplay, Mouse-navigable Upgrade Tree)  
**Target Session Length:** 1–3 minute tactical runs; 10–30 minute meta-progression sessions  
**Theme:** Retro CRT / Arcade Overclock (1989 Hardware Modding)

---

## 1. High Concept & Essential Experience

> **Elevator Pitch:** *Over Stacked* is a tactical, run-based incremental Tetris-inspired puzzle game where every run gives you a finite **Piece Budget** to push a cursed 1989 arcade cabinet past its hardware limits. Stack Special Blocks, trigger chain reactions, cash out Cycles into a sprawling Circuit Board upgrade tree, and flash the cabinet's BIOS to break the game's own rules.

### Essential Experience (*Schell's Lens of Essential Experience*)
The player should feel the **escalating satisfaction of a master hardware modder**—turning a rigid, humble 1980s block-stacker into a crackling, CRT-warping score-multiplying engine through smart spatial planning and clever build synergies.

### The Elemental Tetrad (*Schell*)
| Element | Design Direction |
| :--- | :--- |
| **Mechanics** | Guideline-accurate tetromino stacking constrained by a finite **Piece Budget** (25 pieces base), amplified by **Special Blocks**, **Combo/Voltage** multipliers, a **Circuit Board Upgrade Tree**, and **BIOS Flash** prestige layers. |
| **Story / Framing** | You are an underground arcade technician soldering aftermarket chips onto a 1989 puzzle cabinet (*OVER-STACKED Mk. I*), overclocking its CPU until its memory, bezels, and score display visibly break. |
| **Aesthetics** | Phosphor-glow CRT scanlines, high-contrast arcade palettes, tactile mechanical switch & FM-synth audio. As Voltage and score scale, the cabinet visibly overclocks: fan hum rises, chromatic aberration intensifies, and digits overflow the bezel. |
| **Technology** | PC-first, 60+ FPS, ultra-low-latency keyboard input with customizable DAS/ARR, zoomable node-based Circuit Board UI between runs, and procedural shader/particle juice. |

---

## 2. Core Loop & Meaningful Play

### Core Loop
1. **Plan & Drop (Tactical Run):** Start a run with your **Piece Budget** (e.g., 25 pieces). Inspect the **Next Queue** and **Hold Slot**, then place pieces to set up multi-line clears, T-spins, and **Special Block** synergies.
2. **Trigger & Overclock (Action → Feedback):** Clearing lines generates **Cycles** and builds **Voltage** (run multiplier). Special Blocks detonate, multiply, or chain-clear adjacent rows with hit-stop, screen shake, and rising synth arpeggios.
3. **Cash Out (End of Run):** The run ends when your Piece Budget hits `0` (or you top out). A crisp *Balatro*-style tally converts your final score into **Cycles** (plus bonus **Scrap** for leftover board height or Perfect Clears).
4. **Solder Upgrades (Meta-Progression):** Spend Cycles on the **Circuit Board Upgrade Tree** to increase Piece Budget, unlock Special Blocks, boost base line values, and add hardware perks.
5. **BIOS Flash (Prestige):** Once you hit a **Score Wall / Firmware Lock**, flash the cabinet's BIOS—resetting the Circuit Board in exchange for **ROM Chips** that unlock entirely new mechanics and prestige layers.

### Meaningful Play (*Salen & Zimmerman*)
* **Discernible:** Every piece lock, line clear, and Special Block trigger produces immediate visual/audio feedback (floating math popups like `+400 × 3.5`, CRT phosphor flash, pitch-escalating chimes).
* **Integrated:** Because pieces are a finite resource, *every single drop* matters. Wasting a piece on a messy stack costs you a turn of your budget; setting up a 4-line Quad with two Multiplier Blocks inside it permanently accelerates your next 5 upgrades.

### Primary Fun Hook (*Koster's Theory of Fun*)
Classic Tetris is about surviving speed; *Over Stacked* is about **spatial optimization under a move budget**. Just as the player masters standard stacking, new Special Blocks and BIOS mods continuously introduce fresh spatial puzzles—keeping the player in *Flow* rather than autopilot.

---

## 3. Core Mechanics

### 3.1 Tactical Piece Budget (Run Structure)
* **Base Budget:** `25 Pieces` per run (upgradeable via the Circuit Board).
* **Zero Gravity Pressure (Default):** Pieces do **not** force-drop on a punishing speed timer by default, letting players think tactically like *Balatro*. *(Optional "Turbo Clock" toggle grants a +25% Cycle bonus for players who want classic arcade speed pressure.)*
* **Top-Out Rule:** Topping out ends the run early, **keeping 100% of Cycles earned so far**—no frustrating "lose everything" punishment, only the opportunity cost of unused pieces.
* **End-of-Run Bonus ("Clean Shutdown"):** If the run ends with a completely empty board (**Perfect Clear**), earn a massive `×3` Run Payout multiplier.

### 3.2 Controls & The 3 Cs (*Rogers*)
* **Controls (PC Keyboard-First):**
  * `Left / Right` (or `A / D`): Move (tunable DAS & ARR in settings)
  * `Up / X`: Rotate Clockwise | `Z`: Rotate Counter-Clockwise | `A / S` alt bindings supported
  * `Down`: Soft Drop | `Space`: Hard Drop
  * `C / Shift`: Hold Piece
  * `R`: Instant Quick-Restart Run
  * `Mouse`: Pan/zoom and click nodes on the Circuit Board Upgrade Tree
* **Camera:** Fixed, crisp 10×20 playfield framed inside a stylized CRT bezel. Subtle micro-recoil on hard drops and line clears (toggleable for accessibility).
* **Guideline Rules:** Super Rotation System (SRS) with wall kicks, Ghost Piece preview, 7-Bag randomizer (**Input Randomness** so players can plan reliably), and 3-piece Next Queue (upgradeable to 5).

### 3.3 Special Blocks Catalog
Special Blocks spawn as individual minos embedded inside normal tetrominoes (based on upgrade weights). Clearing a line containing a Special Block activates its effect:

| Special Block | Visual Signifier | Effect on Line Clear | Tactical Pattern |
| :--- | :--- | :--- | :--- |
| **Amp Block (`×`)** | Glowing gold diode | Multiplies that clear's Cycle value by `×2` (stacks multiplicatively if multiple are in one clear). | Save Amps in a well for a 4-line Quad. |
| **Capacitor (`+P`)** | Cyan battery cell | Refunds `+1` (or `+2`) Piece to your current run's Piece Budget. | Extends runs; high priority to clear cleanly. |
| **Fuse / Bomb (`!`)** | Pulsing red core | Detonates a 3×3 area around itself, clearing blocks *and* scoring them as bonus Cycles. | Fixes messy stacks or triggers chain reactions. |
| **Laser (`=`)** | Magenta emitter | Fires vertically, clearing its entire column and counting those blocks toward the clear. | Rewards stacking high in one specific column. |
| **Glitch (`?`)** | Shifting RGB static | Copies the effect of the strongest Special Block cleared in the same move (or converts adjacent minos into Amps). | High-ceiling combo enabler. |
| **Overclock Core (`⚡`)** | White-hot plasma | Doubles current **Voltage** and adds `+1` to the Cabinet Overclock Tier for the rest of the run. | Early-run snowballs. |

---

## 4. Internal Economy & Feedback Loops (*Adams & Dormans / Sellers*)

### 4.1 Scoring Formula
$$\text{Clear Cycles} = \left(\text{Base Line Value} \times \text{Clear Type Mult} + \text{Block Bonuses}\right) \times \text{Voltage} \times \text{Special Block Mults}$$

* **Base Line Value:** Starts at `10` Cycles/line (upgradeable).
* **Clear Type Multipliers:** Single (`×1`), Double (`×2.5`), Triple (`×5`), Quad (`×10`), T-Spin (`×6` to `×15`).
* **Voltage (In-Run Multiplier):** Starts at `1.0×`. Increases by `+0.5×` per consecutive line-clearing piece (Combo) and `+1.0×` for Back-to-Back Quads/T-Spins. Resets to `1.0×` on a non-clearing drop (unless mitigated by **Voltage Buffer** upgrades).

### 4.2 Sources, Drains & Converters
| Resource | Sources | Drains | Converters |
| :--- | :--- | :--- | :--- |
| **Cycles** (Primary) | Line clears, Hard-drop distance, Special Blocks, Clean Shutdown bonus | Circuit Board upgrade nodes | Converts into permanent power & higher Piece Budgets |
| **Voltage** (In-Run) | Consecutive clears, T-Spins, Overclock Cores | Non-clearing drops (resets unless buffered) | Multiplies Cycle output during a run |
| **ROM Chips** (Prestige) | **BIOS Flash** (scales logarithmically with peak run Cycles) | Meta-BIOS upgrades & new mechanic unlocks | Unlocks new Special Blocks, Board Mods, and Prestige Layers |

### 4.3 Feedback Loops & Economy Health Checks
* **Positive (Reinforcing) Loop:** Better upgrades → more Pieces & Special Blocks → bigger combos & higher Voltage → exponentially more Cycles → faster upgrades.
* **Negative (Balancing) Loop:** Exponentially scaling node costs + finite Piece Budget per run + diminishing returns on raw flat-score nodes force the player to pivot from flat upgrades to **synergy builds** and **BIOS Flashes**.
* **Inflation Check:** Flat Cycle upgrades cap out quickly (e.g., Lv. 10), pushing players toward multiplicative synergies and Prestige resets so Cycles never become meaningless.
* **Deadlock Check:** Even a 0-line top-out awards minor **Hard-Drop Cycles**, and early nodes cost as little as `15` Cycles—guaranteeing a player can *always* afford progress within 1–2 runs.
* **Dominant Strategy Check:** If "always stack for Quads" dominates, **T-Spin**, **Combo-Chain**, and **Laser-Column** branches on the Circuit Board offer competing high-multiplier builds so players can specialize.

---

## 5. Progression: Circuit Board & Prestige Layers

### 5.1 The Circuit Board (Upgrade Tree)
Presented as a glowing green/amber retro PCB where each upgrade is a physical component (resistors, capacitors, microchips) you solder onto the board. Nodes radiate outward from the central **CPU Socket** into 4 branches:

1. **Clock Speed (North — Budget & Flow):** `+Piece Budget`, `+Next Queue Preview`, `Dual Hold Slot`, `Piece Reroll / Trash Slot`.
2. **Power Delivery (East — Raw Economy):** `+Base Line Value`, `+Quad / T-Spin Multipliers`, `+Voltage Gain`, `Voltage Buffer` (keep combo across 1 non-clearing drop).
3. **Hardware Mods (South — Special Blocks):** Unlock and increase spawn rates/power of **Amp**, **Capacitor**, **Fuse**, **Laser**, and **Glitch** blocks.
4. **Overclocking (West — Risk/Reward & Rules-Breaking):** Unlock **Turbo Clock** bonus, **Overclock Tiers** (visual + score multiplier thresholds), and **Board Resizing** (e.g., 8-wide for rapid combos or 12-wide for mega-clears).

### 5.2 Prestige Layer 1: BIOS Flash (ROM Chips)
* **Trigger:** Available once a single run exceeds `100,000 Cycles` (the cabinet's "16-bit Integer Limit").
* **Effect:** Resets Cycles and standard Circuit Board nodes. Awards **ROM Chips** based on peak run score.
* **Unlocks:**
  * Permanent **Auto-Solder** (keeps key QoL nodes like Hold/Next Queue).
  * **Firmware Cartridges** (equip 1–3 global rule modifiers per run, e.g., *"I-Pieces spawn 2× more often"*, *"Every 5th piece is all-Amp"*).
  * Raises the cabinet's bit-limit (16-bit → 32-bit → 64-bit).

### 5.3 Prestige Layer 2: Hardware Swap (Late Game)
* Swap the entire arcade cabinet chassis (e.g., **Dual-Monitor Cabinet** where excess clears spill onto a second board, or **Glitch Cabinet** where cleared lines corrupt the next bag with wild shapes).

---

## 6. Game Feel, UX & Visual Overclocking (*Swink / Norman*)

### 6.1 Overclock Escalation Tiers (In-Run Juice)
As your in-run **Voltage** climbs, the cabinet physically reacts:
* **Tier 0 (1×–2×):** Clean, crisp 1989 CRT. Quiet clicks, warm phosphor glow.
* **Tier 1 (3×–5×):** Subtle screen shake on clears, rising synth bassline, faint cooling fan hum.
* **Tier 2 (6×–10×):** Chromatic aberration on clear flashes, sparks flying from the CRT bezel, pitch-shifted combo chimes.
* **Tier 3 (10×+ — OVERCLOCKED):** Intense hit-stop (40–60ms freeze frames on mega-clears), glowing heat-vents, score digits rattling and overflowing the HUD frame.

### 6.2 Usability & Signifiers (*Don Norman*)
* **Affordances & Signifiers:** Special Blocks have distinct silhouettes/icons *in addition* to color (colorblind-friendly). Affordable Circuit Board nodes pulse with a bright solder-gold outline; locked nodes are dim silhouettes with clear hover tooltips.
* **Zero-Clutter HUD:** Playfield dead-center; **Pieces Remaining** is large and impossible to miss at top-left; **Voltage & Current Cycles** at top-right.

---

## 7. Technical Architecture (*Nystrom*)

* **Fixed-Timestep Game Loop:** Decouple simulation/input polling (120Hz+ logical tick for crisp DAS/ARR) from rendering (60–144Hz variable).
* **Command Pattern:** Encapsulate all player inputs (`MoveLeft`, `RotateCW`, `HardDrop`, `Hold`) as command objects—making key remapping, replays, and input buffering trivial.
* **State Pattern:** Clean top-level state machine (`MainMenu` → `RunActive` → `RunTally` → `CircuitBoard` → `BiosFlash`).
* **Event Bus (Observer Pattern):** Core board logic emits events (`OnPieceLocked`, `OnLineCleared`, `OnSpecialTriggered`, `OnBudgetEmpty`). Audio, CRT shader effects, Voltage math, and achievement trackers subscribe without coupling to the grid logic.
* **Object Pool:** Pre-allocate particles, floating score popups, and spark sprites so mega-clears never cause frame hitches or GC spikes.

---

## 8. Concrete Next Steps & Playtest Questions

### Immediate Next Steps
1. **Build a Playable Vertical Slice (HTML5/JS or Godot/Unity):** Implement the 10×20 SRS grid, 25-Piece Budget, 2 Special Blocks (**Amp** + **Capacitor**), and a 10-node mini Circuit Board to test the core loop feel.
2. **Tune the First 10 Minutes:** Ensure the player can buy 2–3 meaningful upgrades after their very first 25-piece run.
3. **Add CRT & Audio Juice:** Layer in hit-stop, pitch-escalating clear chimes, and Overclock Tier shaders.

### Key Playtest Questions to Validate
1. *Does 25 pieces feel like the right starting budget—short enough to feel punchy, long enough to set up at least one satisfying Quad or combo?*
2. *Do players naturally notice and plan around Special Blocks in the Next Queue, or do they need stronger visual signifiers?*
3. *Does the transition from Run Tally → Circuit Board → Next Run feel snappy enough to trigger the "one more run" loop?*
