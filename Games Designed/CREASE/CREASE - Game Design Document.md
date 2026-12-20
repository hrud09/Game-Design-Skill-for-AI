# CREASE — 1-Page Game Design Document & Paper-Prototype Spec

> **Genre:** Level-Based Systemic Grid Puzzle (inspired by *Baba Is You*)  
> **Platform & Scope:** PC / Web (HTML5), Solo-Dev Indie Scope  
> **Core Frameworks Applied:** Elemental Tetrad (*Schell*), Meaningful Play (*Salen & Zimmerman*), Theory of Fun (*Koster*), Level Beats (*Rogers*), Affordances & Signifiers (*Norman*)

---

## 1. High Concept & Essential Experience
**CREASE** is a tactile origami puzzle game where you don't just navigate the level—you **fold the level itself** along crease lines to bridge chasms, hide walls, ride paper flaps, and align windows over the goal.

- **Essential Experience (*Schell's Lens of Essential Experience*):** The *Aha!* rush of spatial lateral thinking—realizing that a 2D grid's rules can be bent by folding space itself.
- **Primary Fun Hook (*Koster's Theory of Fun*):** Mastering topological pattern recognition (mirroring, layering, and order-dependent folds).

---

## 2. The Elemental Tetrad
| Element | Design |
| :--- | :--- |
| **Mechanics** | Grid movement (4-way), **Fold / Unfold** along marked crease lines, Pushable Blocks, Switches/Gates, Cutout Windows, infinite **Undo (`Z`)** & **Reset (`R`)**. |
| **Story** | Wordless framing: an ink-drawn courier navigating pages of an enchanted origami sketchbook to reach the glowing seal on each page. |
| **Aesthetics** | Tactile papercraft grid framed in the shared **Dark Industrial UI** sprite kit (`Common UI Assets/ui/`). High-contrast tiles, clear crease tabs, subtle drop shadows for folded layers, and crisp Web Audio paper-fold SFX. |
| **Technology** | Lightweight deterministic HTML5 Canvas + JS state-stack prototype (`crease-prototype.html`). Small grids (`6×3` to `8×3` and `6×6`), zero physics complexity. |

---

## 3. Core Loop & Exact Rules (*Meaningful Play*)
1. **Observe** the page layout, obstacles, and crease tabs.
2. **Move or Fold** — step on the grid or toggle a crease line.
3. **Discernible Feedback** — immediate fold animation, layer shadow, and audio cue.
4. **Integrated Outcome** — the folded layer persists and alters adjacency until unfolded.

### Formal Rule Set (Zero Ambiguity)
- **Crease Folding:** Toggling a crease mirrors the active flap onto the stationary half.
  - **Layer Override:** Any solid tile on the folded flap overrides the tile beneath it (e.g., Floor `.` covers Chasm `~` or Wall `#`).
  - **Cutout (`O`):** A punched hole in the paper. On the base layer it acts as an impassable gap; when folded *over* another tile, it is transparent and **reveals** the tile beneath it.
  - **Riding the Flap:** Entities (`Player` or `Block`) standing on the folded flap ride along to the mirrored coordinates. When unfolded, entities standing on the top flap ride back.
  - **Crush Prevention (*Norman's Constraints*):** You cannot fold a non-Cutout tile on top of an occupied tile (Player or Block). The fold rejects with a visual shake and thud.
- **Blocks & Switches:** Pushing a Block (`B`) onto a Switch (`S`) opens all Locked Gates (`D`).

---

## 4. Playable Paper-Prototype Spec (First 5 Levels)
*Can be tested on graph paper with scissors/folding or played directly in `crease-prototype.html`.*

| # | Level Name | Level Beat (*Rogers*) | Grid & Creases | Intended "Aha!" Solution |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **First Fold** | Safe Introduction | `6×3`, Vertical crease at `x=4` (Right→Left) | Fold right flap over the chasm (`x=4,5 → 3,2`). The Goal lands at `(2,1)`. Walk right to win. |
| **2** | **Ride the Flap** | Controlled Challenge | `7×3`, Vertical crease at `x=3` (Left→Right) | Player starts on the Left flap. Fold Left→Right to **ride the paper** across the chasm to `(5,1)`, then step to `G(6,1)`. |
| **3** | **Paper Weight** | Combine Mechanics | `8×3`, Vertical crease at `x=5` (Right→Left) | Fold first to bring Switch `S` and Gate `D` across the chasm. Push Block `B` onto `S` to open `D`, then step to `G`. |
| **4** | **Window** | Introduce Twist (`O`) | `7×3`, Vertical crease at `x=4` (Right→Left) | Wall `#(2,1)` blocks `G(3,1)`. Fold Right→Left: floor covers `#(2,1)` while Cutout `O(4,1)` lands on `G(3,1)`, revealing it! |
| **5** | **Origami** | Climax (2 Creases) | `6×6`, Vertical (`x=3`, R→L) + Horizontal (`y=3`, B→T) | Folding Horizontal first is blocked (would crush Player). Fold **Vertical first** to move Cutout `O(5,5)` to `(0,5)` and `G(4,5)` to `(1,5)`. Then fold **Horizontal** so `O` protects Player at `(0,0)` and `G` lands right beside you at `(1,0)`. |

---

## 5. Playtest Questions
1. In **Level 2**, do players immediately intuit that standing on a flap carries them when folded?
2. In **Level 4**, is the Cutout (`O`) signifier visually distinct from a Chasm (`~`)?
3. In **Level 5**, does the crush-prevention feedback clearly communicate *why* Horizontal-first is blocked?
