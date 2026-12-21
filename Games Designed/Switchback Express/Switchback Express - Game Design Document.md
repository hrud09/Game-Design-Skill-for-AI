# Switchback Express — Game Design Document

**Genre:** Roguelite Score-Chasing Rail-Builder (Turn-Based Planning + Deterministic Simulation)  
**Perspective:** Top-Down 2D Orthographic Square Grid (`5×5` to `6×6`)  
**Visual Foundation:** Modular sandy-gold island railway tiles surrounded by teal water, 6 color-coded train sets (Locomotives, Open Hoppers, Ribbed Boxcars), metal chain links, striped boom gates, red railway signals, and buffer stops.

---

## 1. Essential Experience (*Jesse Schell*)
The player should feel like a **clever miniature-railway architect building a Rube Goldberg scoring machine**—calm, deliberate spatial planning followed by the electric rush of hitting **Launch** and watching their drafted Skill Card synergies chain-react across the island.

---

## 2. Elemental Tetrad (*Jesse Schell*)
- **Mechanics:** Rotate and place modular island track tiles within a tight action budget, launch a deterministic locomotive to couple color-matched cars, trigger 3-of-a-kind cash-ins, and draft rule-bending Skill Cards between islands to beat rising score quotas.
- **Story:** Minimal, environmental—you are an island freight conductor pushing an express line across a chain of sandy-gold archipelagos, upgrading your locomotive's capabilities island by island.
- **Aesthetics:** Bright, chunky top-down vector tiles (warm sand, teal water, 6 high-contrast train colors, yellow-and-black striped boom gates, red buffer stops) that make spatial sightlines and combo chains readable at a glance.
- **Technology:** Lightweight 2D grid engine (Unity/Godot/Web); deterministic tile-graph simulation + Event Bus / Observer architecture for modular Skill Card hooks.

---

## 3. Core Loop
1. **Plan (Action):** Spend Tile Actions (`6` base per Island) to rotate or place tracks on the 5×5 island grid, routing through matching colored cars and combo triggers.
2. **Launch (Feedback):** Hit **Go**—watch the locomotive chug along the track, clank chain links onto cars, pop 3-of-a-kind color matches, and trigger flashing Skill Card multipliers.
3. **Score & Cash In (Reward):** Beat the Island Quota and convert surplus points into **Gold Tickets**.
4. **Draft & Escalate (Progression):** Pick 1 of 3 Skill Cards (or spend Tickets at the Depot Shop) and advance to a denser, higher-quota Island.

---

## 4. Primary Fun Hook (*Raph Koster*) & Game Feel (*Steve Swink*)
- **Fun Hook (*Theory of Fun*):** Learning to **read a 5×5 grid through the lens of your current build**—a board that looks ordinary on Run 1 becomes a goldmine on Run 2 when you have *Buffer Rebound* + *Crossroad Overdrive*.
- **Signature Juice (*Game Feel*):**
  - Tactile tile-rotation *clack* during planning.
  - Rhythmic, pitch-rising metallic *clanks* as each car couples via chain links.
  - Brief hit-stop + pop burst when 3 consecutive matching cars cash in.
  - Punchy score-tally cascade when `×Mult` Skill Cards trigger.

---

## 5. The 3 Cs (*Scott Rogers*) & Key Lenses (*Jesse Schell*)
- **Character:** The Locomotive + trailing color-coded cars (silhouette grows and shrinks dynamically as you couple and cash in).
- **Camera:** Fixed top-down orthographic view of the entire 5×5 island—zero scrolling, 100% spatial clarity.
- **Controls:** Single-click/tap to rotate tiles, drag-and-drop from a 3-tile hand, one big **Launch** button, and instant **Undo** during planning.
- **Schell's Lens of Problem Solving:** Every Island is an open-ended optimization problem—there is no single "right" track, only *higher-scoring* tracks.
- **Schell's Lens of Surprise:** Emergent chain reactions when two drafted Skill Cards interact in unexpected ways after hitting **Launch**.

---

## 6. 5×5 Paper Prototype Rules & 6 Starter Skill Cards

### Base Scoring
- **Couple any Car:** `+20 pts`
- **Same-Color Chain (2+ in a row):** Multiply chain points by `×2` (2 cars), `×3` (3 cars), `×4` (4+ cars).
- **3-of-a-Kind Cash-In:** Coupling 3 consecutive cars of the same color pops them off the train for a **+100 pt bonus** and clears tail length.
- **End of Run:** Train stops at a Buffer Stop (or crashes into water/Boom Gate, ending the run while keeping points earned so far).

### 6 Starter Skill Cards
| # | Card Name | Asset Hook | Effect |
| :--- | :--- | :--- | :--- |
| **1** | **Buffer Rebound** | Buffer Stops | Hitting a Buffer Stop **reverses** your train instead of ending the run (once per stop) and grants **+1× Mult** to your next combo. |
| **2** | **Gate Smasher** | Boom Gates | Train smashes through closed Boom Gates without crashing, adding **+50 pts** per gate—*but* drops the last car on your chain. |
| **3** | **Boxcar Freight** | Ribbed Boxcars | Every **Ribbed Boxcar** coupled adds **+0.5× Mult** to the run's final score, *but* Open Hoppers give **0 base pts**. |
| **4** | **Wildcard Chain** | Chain Links | The **first** mismatched car coupled in a run acts as a **Wildcard** (matches any color) instead of breaking your chain. |
| **5** | **Crossroad Overdrive** | 4-Way Switches | Passing through a **4-Way Intersection** a second time doubles (`×2`) the points of the *next* car you couple. |
| **6** | **Express Momentum** | Locomotive | Every **3 straight track tiles** traveled in a row without turning banks **+40 pts** into the next car coupled. |

### Key Synergies
- **Figure-8 Freight:** `Crossroad Overdrive` + `Buffer Rebound`
- **Clean Sweep:** `Gate Smasher` + `Wildcard Chain`
- **Dragster Line:** `Express Momentum` + `Buffer Rebound`

---

## 7. Next Steps
1. Playtest Islands 1–3 on a 5×5 graph-paper grid to verify `6 Tile Actions` feels tense yet fair.
2. Prototype the deterministic 5×5 grid, tile rotation, and 3-of-a-kind cash-in simulation before building the Depot Shop UI.
3. Expand the Skill Card pool using an Event Bus (`OnCarCoupled`, `OnBufferHit`, `OnGatePassed`, `OnIntersectionCrossed`).
