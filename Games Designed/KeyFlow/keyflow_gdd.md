# Keyflow — Game Design Document (GDD)

> **Working Title:** Keyflow  
> **Genre:** Real-Time Arcade Typing / Pipe Puzzle  
> **Platform:** Desktop PC (Web / Steam, Physical Keyboard)  
> **Aesthetic:** Dark Industrial UI Shell + Hand-Painted Top-Down Terrain & Cyan Pipe Sprites (Greenhouse, Courtyard, Workshop, Espresso Patio, Reef Boardwalk)

---

## 1. High Concept & Essential Experience

**Elevator Pitch:** Every pipe on the board is stamped with a randomized letter. Spot the letter, find it on your physical keyboard as fast as you can, and tap it to rotate the pipe in real time—guiding flowing water through cozy greenhouses, cafés, and aquariums before it spills.

* **Soft Learning Target:** Build faster typing speed and keyboard muscle memory by challenging players to locate and strike keys under real-time pressure—*without* relying on spatial QWERTY board mirroring.
* **Essential Experience (*Schell’s Lens of Essential Experience*):** The tactile, rhythmic flow state of your eyes scanning the next pipe and your fingers snapping directly to the right key—turning real-time water pressure into a crisp, satisfying chain of clicks.
* **Elemental Tetrad (*The Art of Game Design*):**
  * **Mechanics:** Real-time fluid routing + randomized non-spatial key-to-tile rotation + `Spacebar` flow-boost risk/reward.
  * **Story / Setting:** You are the neighborhood pipe artisan restoring water, steam, and espresso lines across three cozy worlds.
  * **Aesthetics:** Dark industrial HUD chrome framing a cozy, hand-painted top-down terrain world (`terrain-normalized.png`) with shaded cyan PVC-style pipe sprites (`pipes-normalized.png`) laid in an underground tilled-soil trench, paired with tactile mechanical-key click audio and water foley.
  * **Technology:** Desktop PC physical keyboard with < 50ms input response and HTML5 Canvas 2D strip-deformed sprite rendering.

---

## 2. Deep Dive: Level Progression System

Grounded in ***Scott Rogers’ Level Design Beats*** (*Introduce safely → Test → Combine → Twist → Climax*) and ***Raph Koster’s Theory of Fun*** (introducing a new pattern just as the player masters the current one), progression scales along **four independent difficulty dials**:

1. **Typing Key Pool (Non-Spatial Key Assignment):** Keys are **randomly assigned** to rotatable pipes (never mirroring the physical keyboard layout) so players must actively read each letter and locate it on their keyboard. The pool expands gradually from Home Row (`A–L`) → Home + Top Row (`A–L`, `Q–P`) → Full Alphabet (`A–Z`).
2. **Flow Speed & Start Grace Period (Countdown):** Early levels give a generous 6–8 second grace period and slow water (`0.45 tiles/sec`). Late levels drop the grace period to 2.5 seconds and raise flow speed to `1.1 tiles/sec`.
3. **Pipe Complexity (Mechanic Layering):** New pipe types are introduced in safe, low-pressure levels before being combined with faster flows.
4. **Topological Complexity:** Moves from single-path linear routes → branching T-junctions → overlapping Crossovers → multi-source/multi-drain puzzles.

### Typing Key-Pool Unlock Curve
Instead of mirroring the physical QWERTY layout (which lets players rely on relative spatial position), every rotatable pipe receives a **unique randomized letter** drawn from a progressively expanding key pool:

| Stage | Active Key Pool | Example Assignment | Cognitive Load |
| :--- | :--- | :--- | :--- |
| **Tutorial (L1–L2)** | Home Row (`A S D F G H J K L`) | Shuffled randomly across pipes | Learn rotation, `Spacebar` boost, and home-row recall. |
| **Early World 1 (L3)** | Home + Top Row (`A–L`, `Q–P`) | Shuffled randomly across pipes | Introduces upward finger reach and wider scanning. |
| **Mid–Late Campaign (L4–L15)** | Full Alphabet (`A–Z`) | Shuffled randomly on every run | Full-keyboard key-finding mastery under escalating flow speed. |
| **Rush Hour Endless** | Full Alphabet (`A–Z`) | Seeded daily random shuffle | High-speed key-hunting across endless procedural waves. |

### World-by-World Progression Table (15-Level Core Campaign)

| Level | World | Grid | Grace (s) | Flow (tiles/s) | New Mechanic / Beat |
| :---: | :--- | :---: | :---: | :---: | :--- |
| **1** | Greenhouse | 1×3 | 8.0 | 0.40 | **Introduce:** Straight & Elbow pipes (`F G H`). Very easy. |
| **2** | Greenhouse | 1×4 | 7.0 | 0.45 | **Test:** Longer home-row chain + `Spacebar` fast-forward. |
| **3** | Greenhouse | 2×4 | 6.5 | 0.50 | **Introduce:** 2-row spatial reach (`R T Y U` + `F G H J`). |
| **4** | Greenhouse | 2×5 | 6.0 | 0.55 | **Test:** Snaking S-curves across two rows. |
| **5** | Greenhouse | 3×5 | 6.0 | 0.55 | **Introduce:** **T-Junction** (water splits to 2 flowerbeds). |
| **6** | Espresso Bar | 3×5 | 5.5 | 0.60 | **Introduce:** **Crossover** (2 pipes cross without mixing). |
| **7** | Espresso Bar | 3×6 | 5.0 | 0.65 | **Introduce:** **Rusted Valve** (tap key 3× to break rust before rotating). |
| **8** | Espresso Bar | 3×6 | 4.5 | 0.70 | **Combine:** Crossovers + Rusted Valves under tighter grace time. |
| **9** | Espresso Bar | 3×7 | 4.5 | 0.75 | **Twist:** **Pressure Booster** tile (doubles water speed after passing). |
| **10** | Espresso Bar | 3×7 | 4.0 | 0.80 | **Climax (W2):** Multi-spout espresso + milk routing. |
| **11** | Aquarium | 3×8 | 4.5 | 0.75 | **Introduce:** **Linked Pipes** (color-coded pair rotates together). |
| **12** | Aquarium | 3×8 | 4.0 | 0.85 | **Combine:** Linked Pipes + T-Junctions. |
| **13** | Aquarium | 3×9 | 3.5 | 0.90 | **Combine:** Rusted Valves + Linked Pipes + Crossovers. |
| **14** | Aquarium | 3×10 | 3.0 | 0.95 | **Twist:** Full QWERTY grid with 2 staggered water sources. |
| **15** | Aquarium | 3×10 | 2.5 | 1.05 | **Grand Finale:** Full QWERTY, all mechanics, 3 aquarium tanks. |

---

## 3. Exact Pipe Rules & Simulation

Each rotatable grid cell `(row, col)` receives a **unique randomized Key Assignment** drawn from the level's active key pool (non-spatial, re-shuffled on each run in Campaign or deterministically per Daily Seed in Rush Hour) and a **Pipe Type** with 4 directional ports: `North (0)`, `East (1)`, `South (2)`, `West (3)`.

### Pipe Types
1. **Start Valve (Fixed):** Source of water. Displays a circular countdown ring during the Grace Period. Cannot be rotated.
2. **End Spout / Planter (Fixed):** Target destination. Has 1–2 intake ports. Level is won when *all* End Spouts receive water without any active spill.
3. **Straight (`─`):** Connects 2 opposite ports (`E–W` or `N–S`). 2 unique states.
4. **Elbow (`┐`):** Connects 2 adjacent ports (`N–E`, `E–S`, `S–W`, `W–N`). 4 unique states.
5. **T-Junction (`┴`):** Connects 3 ports. Splits incoming water simultaneously into both outgoing ports. If *either* outgoing port leads to an open edge or unconnected tile, it **spills (Fail)**.
6. **Crossover (`┼`):** Two independent perpendicular channels (`N–S` and `E–W`). Water entering from `W` exits `E` only; water entering from `N` exits `S` only. Cannot be rotated (or rotates 90° if paired with a special rule, though keeping Crossovers fixed/non-rotatable reduces visual noise).
7. **Rusted Valve:** Any Straight or Elbow coated in rust. Has `rust = 2`. Each key tap decrements `rust` by 1 (with metallic clank + rust flakes); once `rust == 0`, it rotates normally.
8. **Linked Pipe:** Marked with a matching color ring (e.g., gold or coral). Tapping either key rotates *both* linked tiles 90° clockwise simultaneously.
9. **Spring Valve (Hold-to-Divert):** Marked with a purple spring coil badge. Rotates 90° clockwise **only while its key is held down**; releasing the key snaps it back to its resting orientation (unless water has already entered and locked it). Enables two-handed piano-style play.
10. **Flow-Sculpting Tiles (Pressure Booster & Cooling Coil):**
    * **Pressure Booster (Orange `⚡`):** Doubles fluid speed (`2.0×`) for any stream passing through it.
    * **Cooling Coil (Ice Blue `❄`):** Halves fluid speed (`0.5×`) for any stream passing through it, letting players intentionally buy thinking time downstream.
11. **Optional Bonus Nodes (Golden Sprouts / Flavor Shots):** Marked with a golden star/bud on a pipe tile. Routing fluid through it awards **+300 Bonus Points** and **refills 35% of the Spill Meter**.
12. **Dual-Fluid Mixing & Separation:**
    * **Mixing (Espresso + Milk → Latte):** Two distinct fluids entering a T-Junction / Mixer combine into a blended fluid (`latte`) required by specialty End Spouts.
    * **Separation (Freshwater vs. Saltwater):** Incompatible fluids touching on the same tile trigger **Contamination** (rapid spill drain), requiring Crossovers to weave paths safely.
13. **Blocker / Decor Tile:** Potted plant, coffee grinder, or coral rock. No key assigned; water cannot enter.

### Flow, Locking & Spill Tolerance Rules
* **Tile Locking:** The moment water enters a tile (`fillProgress > 0`), that tile **locks**—its keycap badge fades out, and pressing its key plays a dull *thud* without rotating it. This prevents accidental self-sabotage and visually clears the board so the player's eyes track only remaining keys.
* **Spill Tolerance Meter (Overflow Catch):** Instead of instant-fail on a single mistyped key, each level has a **1.25-second Spill Meter**. When fluid reaches `fillProgress == 1.0` at an open edge, blocker, rusted tile, or unconnected port, it **sprays** (water particles + rising hiss) and drains the Spill Meter. If the player rotates the target tile into alignment *before* the meter hits 0%, the leak seals and the run is saved! If the meter empties, the level fails and the player can hit **`R` (or `Enter`)** for an instant `< 100ms` retry.
* **Fast-Forward (`Spacebar`):** Holding `Spacebar` multiplies water flow speed by **4.0×** and awards bonus points per tile filled while boosted.

### Rush Hour Endless Mode (Daily Seeded Input Randomness)
* Unlocked alongside the Campaign via the HUD toggle.
* Uses a **Daily Seed** (based on the current date, or a random seed) to generate solvable boards with dynamic objectives, escalating flow speed, and periodic bonus sprouts/rust/spring valves. Completing a board immediately chains into the next wave for high-score chasing.

---

## 4. Scoring Formula, Start Thresholds & Star Ratings

Grounded in ***Adams & Dormans’ Internal Economies***, the scoring system creates a clean **risk/reward converter**: players convert *reaction speed* and *keystroke precision* into **Score** and **Stars**, while `Spacebar` acts as a push-your-luck multiplier.

### Scoring Formula
$$\text{Total Score} = (\text{Base Clear}) + (\text{Pipe Bonus}) + (\text{Boost Bonus}) + (\text{Sprout Bonus}) + (\text{Efficiency Bonus})$$

* **Base Clear:** `500` pts for completing the level.
* **Pipe Bonus:** `50 × (Total Filled Tiles)` — rewards longer, cleverer routes.
* **Boost Bonus:** `100 × (Tiles Filled while holding Spacebar)` — rewards solving early and slamming `Spacebar` to rush the water home.
* **Sprout Bonus:** `300 × (Golden Sprouts Collected)` — rewards optional detours (also refills 35% of the Spill Meter).
* **Efficiency Bonus:** `max(0, (Par Keystrokes - Actual Keystrokes) × 40 + 200)` — rewards clean, accurate typing without mashing keys.

### Start Thresholds (Countdown Grace Period)
* The **Start Threshold** (Grace Period before water leaves the Start Valve) is calculated per level as:
  $$\text{Grace Time (s)} = \max\left(2.5,\; 8.5 - 0.4 \times (\text{Level} - 1)\right)$$
* Pressing `Spacebar` during the Grace Period immediately ends the countdown and launches the water at 4× speed (for speedrunners).

### 3-Star Rating Thresholds
To keep replayability high without blocking casual players:
* **1 Star (Clear):** Connect Start to all End Spouts with zero spills.
* **2 Stars (Flow):** Clear the level with **Actual Keystrokes ≤ Par × 1.25** (clean typing, minimal wasted rotations).
* **3 Stars (Mastery):** Clear the level with **Actual Keystrokes ≤ Par** AND **Total Score ≥ Level Target Score** (requires using `Spacebar` boost once the path is solved).

---

## 5. Controls, Game Feel ("Juice") & UX

* **Primary Controls:**
  * `A–Z`: Rotate corresponding pipe **90° clockwise**.
  * `Hold Key`: Hold a **Spring Valve** open until water enters and locks it.
  * `Shift + Key`: Rotate **90° counter-clockwise** (optional power-user shortcut).
  * `Spacebar` (Hold): **4× Water Flow Boost** (also skips the Grace Period countdown).
  * `R` / `Enter`: Instant restart on spill / advance to next level on win.
  * **Mouse:** Click or click-and-hold on pipes is also supported.
* **Visual Presentation & Tactile Feedback (*Swink’s Game Feel*):**
  * **Underground Soil Trench & Flow-Phase Merging:** All pipe tiles sit on **tilled soil** (`tilledSoil`) so the pipe network feels laid underground against each level's surrounding biome terrain. During the `grace` setup phase, a subtle tile scrim, rim border, and board shadow frame keep keycaps legible; as soon as water starts flowing, those darkening overlays and default borders disappear so the soil trench merges cleanly with the surrounding environment.
  * **Internal-Flow Pipe Swelling:** Rather than drawing a flat water line on top of the pipe exterior, water flows *inside* the opaque pipes and is made visible externally through a **strip-deformed swelling animation**—a traveling pressure bulge (`+28%` peak) moves along the wavefront, followed by a pressurized steady-state expansion (`+12%–13%`) with a continuous traveling hydrodynamic ripple (faster under `Spacebar` boost or Pressure Boosters, slower through Cooling Coils).
  * **Pressurized Sheen, Fluid Tint & Tremor:** Swollen pipe segments display a moving bright specular highlight and a subtle fluid-colored pressurized tint + outer glow (keeping multi-fluid puzzles like Espresso/Milk/Latte and Freshwater/Saltwater readable), plus a subtle high-frequency tremor during `Spacebar` boost or active leaks.
  * **Rotation:** Smooth angle interpolation + subtle mechanical keycap *click* + valve *clunk* (synthesized via Web Audio API in prototype).
  * **Victory Payoff:** When water hits the End Spout, the planter/spout blooms with golden particles accompanied by a warm major-chord chime.
