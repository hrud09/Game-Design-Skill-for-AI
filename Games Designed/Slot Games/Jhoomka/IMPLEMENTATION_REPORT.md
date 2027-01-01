# Jhoomka — Animated Edition: Implementation Report

**Art Direction:** Bombay Pop Premium B  
**Official Game Name:** Jhoomka  
**Status:** Development version ready for review (not published or deployed)

---

## 1. Original Project Status & Baseline Audit

- **Architecture:** PixiJS v8 + GSAP + TypeScript + Vite client (`Prototype/client/`), Fastify + PostgreSQL + Redis server (`Prototype/server/`), server-authoritative slot math (`Math/config.json` & `Prototype/shared/engine.ts`), 6-column × 5-row reel layout, 25 paylines.
- **Verified Art Production Counts** (`Art/progress.json` & `npm run art:status`):
  - **Master symbols:** 15 / 15 (Stage 1 approved)
  - **Trial animation sheets:** 3 / 3 (Stage 2 approved)
  - **Production animation sheets:** 19 / 86
  - **Total artwork jobs:** 37 / 104 (next unfinished production sheet: `FLO-A06` — Hero Celebrate)
- **Baseline Issues Identified:**
  1. `client/src/art.ts` downloaded 95 legacy `/art/*.webp` textures on startup (including 65 obsolete sticker character poses) before overwriting the 15 symbols with `/anim/*.webp`.
  2. HTML UI (`index.html`, paytable, bonus mixtape picker, guided tutorial) still referenced obsolete `/art/*.webp` sticker assets instead of approved `/anim/*.webp` Bombay Pop masters.
  3. `client/src/sheets.ts` lacked a centralized registry with animation priorities, interruptibility, fallback chains, reduced-motion handling, and FPS metadata.
  4. `client/src/actor.ts` and `client/src/scene.ts` fell back to legacy sticker poses whenever a specific animation sheet (e.g., `FLO-A06`) was not yet produced, causing jarring 3D-to-sticker visual pops.
  5. Cabinet visuals used legacy purple reel backgrounds (`#3a1f86` / `#311877`) instead of the approved Bombay Pop Premium B deep navy (`#070a2e` / `#0c1147`), chrome, hot pink, and neon yellow arcade frame.
  6. No standalone `art:sync` script or developer animation preview screen existed.

---

## 2. Changes Implemented

### Files Created
- `Prototype/scripts/art/sync.ts` — Manifest-driven asset synchronization & validation CLI (`npm run art:sync`). Reads `Art/progress.json`, `scripts/art/jobs.ts`, `Art/sheets/*.json`, and `client/public/anim/*.webp` (read-only on all art pipeline files) and generates `client/public/anim/registry.json`.
- `Prototype/client/public/anim/registry.json` — Centralized animation & master symbol registry (15 masters, 89 planned animations, 22 available, fallback chains, priorities, FPS, rest boxes).
- `Prototype/client/src/preview.ts` — Developer-only Animation Preview dialog (inspect all 15 masters and all 22 integrated 4×4 sprite sheets independently with play/pause, +1 frame stepping, 0–15 frame scrubber, FPS/priority/fallback metadata, and GPU cache telemetry).
- `Prototype/tests/registry.test.ts` — Automated QA test suite validating all 15 masters, all 22 available sheets, dimensions, frame counts, approval status, and fallback chains.
- `IMPLEMENTATION_REPORT.md` — This report.

### Files Modified
- `Prototype/package.json` — Added `"art:sync": "tsx scripts/art/sync.ts"`.
- `Prototype/client/src/sheets.ts` — Upgraded to a full data-driven Sprite Animation System (`loadSheetIndex`, `resolveAnimation`, `symbolPath`, `SpriteAnimator`, `film`, `show`, `cacheStats`, `clearSheetCache`, reduced-motion support, 24-sheet LRU GPU cache).
- `Prototype/client/src/art.ts` — Updated palette to Bombay Pop Premium B; loads all 15 approved masters + blur variants directly from `/anim/` (eliminating 65 obsolete legacy pose downloads on startup).
- `Prototype/client/src/actor.ts` — Connected character poses to `resolveAnimation()` with priority-ordered fallback chains and clean Bombay Pop static master fallback.
- `Prototype/client/src/scene.ts` — Connected winning/landing/trigger gameplay events to `resolveAnimation()` with automatic fallback chains; upgraded cabinet presentation to Bombay Pop Premium B (deep navy reel window, chrome outer shell, vibrant pink body, neon yellow side pillars with chrome end caps, blue-gold column dividers).
- `Prototype/client/src/main.ts` — Switched paytable, bonus mixtape picker, and guided tutorial to `symbolPath()`; wired developer Animation Preview dialog (`Test -> Animation preview` or `?preview=1`).
- `Prototype/client/index.html` — Updated favicon, theme-color (`#070a2e`), loading screen icon (`/anim/SCAT.webp`), and added the `Animation preview` button in Test tools.
- `Prototype/client/src/style.css` — Updated CSS theme variables, HUD gradient, and paytable card styling to Bombay Pop Premium B navy/pink/gold/chrome palette.

---

## 3. Master Symbols Integrated (15 / 15)

All 15 approved Bombay Pop Premium B master symbols (`288×288` transparent WebP + motion-blur variants) are integrated across reels, paytable, bonus picker, guided tutorial, loading screen, and favicon:

`FAT`, `HER`, `FLO`, `CUR`, `MOT`, `SCAT`, `WILD`, `CAR`, `PHO`, `CAS`, `ROS`, `A`, `K`, `Q`, `J`.

---

## 4. Animation Integration Matrix (22 Integrated / 67 Awaiting Artwork)

| Category | Animation IDs | Integrated | Awaiting Artwork |
|---|---|---:|---:|
| **Trial Sheets (Stage 2)** | `FAT-A01`, `FAT-A06`, `SCAT-LAND` | 3 / 3 | 0 |
| **Special Symbols** | `SCAT-TRIGGER`, `WILD-LAND`, `WILD-WIN` (Integrated); `SCAT-IDLE`, `WILD-IDLE` (Awaiting) | 3 / 5 | 2 |
| **Characters — A04 Happy** | `FAT-A04`, `HER-A04`, `FLO-A04`, `CUR-A04`, `MOT-A04` | 5 / 5 | 0 |
| **Characters — A11 Win Pose** | `FAT-A11`, `HER-A11`, `FLO-A11`, `CUR-A11`, `MOT-A11` | 5 / 5 | 0 |
| **Characters — A05 Excited** | `FAT-A05`, `HER-A05`, `FLO-A05`, `CUR-A05`, `MOT-A05` | 5 / 5 | 0 |
| **Characters — A06 Celebrate** | `HER-A06` (Integrated, plus `FAT-A06` in Trials); `FLO-A06`, `CUR-A06`, `MOT-A06` (Awaiting) | 1 / 4 | 3 |
| **Characters — A01 Idle** | `HER-A01`, `FLO-A01`, `CUR-A01`, `MOT-A01` (`FAT-A01` in Trials) | 0 / 4 | 4 |
| **Objects & Ranks — WIN** | `CAR-WIN`, `PHO-WIN`, `CAS-WIN`, `ROS-WIN`, `A-WIN`, `K-WIN`, `Q-WIN`, `J-WIN` | 0 / 8 | 8 |
| **Characters — Extended (`A02`, `A03`, `A07`, `A08`, `A09`, `A10`, `A12`, `A13`, `A14`, `A16`)** | 10 states × 5 characters (`FAT`, `HER`, `FLO`, `CUR`, `MOT`) | 0 / 50 | 50 |
| **Total Animations** | | **22 / 89** | **67 / 89** |

All 67 animations awaiting artwork automatically resolve through their fallback chains (e.g., `FLO-A06` → `FLO-A05`, `CAR-WIN` → approved static master + procedural motion) with zero gameplay disruption.

---

## 5. Performance Measurements

- **Initial Texture Requests:** Reduced from **95** WebP downloads to **30** WebP downloads on boot (**68.4% reduction**), eliminating 65 obsolete legacy character pose textures from initial load.
- **GPU Texture Memory Cap:** 4×4 sprite sheets are lazy-loaded on demand and capped by an LRU cache (`LIMIT = 24` sheets, ~96 MB max GPU memory, auto-evicting sheets unused for >20s).
- **Production Client Build (`npm run build`):** `tsc --noEmit && vite build client` succeeded in **456 ms** (`index.js` 451.66 kB / 150.98 kB gzipped).

---

## 6. Quality Assurance Results

### Passed (Automated)
- `npm run art:sync` — Passed (15/15 masters, 3/3 trials, 19/86 production; 0 missing assets, 0 duplicate IDs, 0 dimension warnings, 0 unapproved assets).
- `npm run typecheck` (`tsc --noEmit`) — Passed with 0 errors.
- `npm run build` (`vite build client`) — Passed cleanly.
- `npm test` (`vitest run`) — **18 / 18 tests passed** across 4 suites:
  - `tests/art.test.ts` (3/3 passed)
  - `tests/registry.test.ts` (2/2 passed)
  - `tests/server.test.ts` (7/7 passed — double-charge protection, bonus flow, session integrity)
  - `tests/engine.test.ts` (6/6 passed — verified **RTP 96.26% ± 0.67**, math/RNG/rules unchanged)

### Not Performed in Headless Environment (Recommended Manual Check)
- Live interactive browser playtest (desktop & mobile viewports, WebGL frame-rate profiling, audio sync, and visual inspection of the Bombay Pop cabinet and Animation Preview screen).

---

## 7. Instructions for Integrating Future Animation Sheets

When new animation sheets are generated and approved via the existing art pipeline (`npm run art:next` / `art:check` / `art:approve`):

```bash
cd "Games Designed/Slot Games/Jhoomka/Prototype"
npm run art:sync
```

`art:sync` validates approval status, dimensions (`1024×1024`, 4×4, 16 frames), and updates `client/public/anim/registry.json`. Reload the game—newly approved animations are automatically discovered and played without modifying any gameplay code.

---

## 8. Running the Updated Game & Animation Preview

```bash
cd "Games Designed/Slot Games/Jhoomka/Prototype"
DEV_TOOLS=1 npm run dev
```

- Open `http://127.0.0.1:5173` in your browser.
- To open the **Developer Animation Preview** screen: click **Test → Animation preview**, or navigate directly to `http://127.0.0.1:5173/?preview=1`.

---

## 9. Rollback Instructions

All approved artwork in `Art/` and `client/public/anim/` was left untouched. To revert all code changes made in this upgrade to the original baseline:

```bash
cd "Games Designed/Slot Games/Jhoomka/Prototype"
git checkout -- package.json client/index.html client/src/
rm -f scripts/art/sync.ts client/src/preview.ts tests/registry.test.ts client/public/anim/registry.json ../IMPLEMENTATION_REPORT.md
```
