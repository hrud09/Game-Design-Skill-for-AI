// Manifest-driven asset synchronization & validation for Jhoomka — Animated Edition.
// Read-only with respect to Art/progress.json, Art/masters/, Art/sheets/, and Art/review.html.
// Generates client/public/anim/registry.json from approved assets only.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { JOBS, type Job } from './jobs.ts';

const ROOT = process.env.ART_ROOT ?? fileURLToPath(new URL('../../../', import.meta.url));
const ART = join(ROOT, 'Art');
const OUT = process.env.ART_ROOT ? join(ROOT, 'anim') : join(ROOT, 'Prototype/client/public/anim');
const STATE_PATH = join(ART, 'progress.json');
const INDEX_PATH = join(OUT, 'index.json');
const REGISTRY_PATH = join(OUT, 'registry.json');

interface ProgressEntry { status: 'done' | 'failed' | 'redo'; tries: number; version: number; problems?: string[]; note?: string }
interface ProgressState { approved: number[]; jobs: Record<string, ProgressEntry> }
interface IndexSheet { ms: number; loop: boolean; rest: { x: number; y: number; w: number; h: number }; v: number }
interface LegacyIndex { statics: string[]; sheets: Record<string, IndexSheet> }

export interface SymbolRegistryEntry {
  id: string;
  kind: 'character' | 'special' | 'object' | 'rank';
  staticPath: string;
  blurPath: string;
  available: boolean;
  version: number;
  width: number;
  height: number;
}

export interface AnimationRegistryEntry {
  id: string;
  symbolId: string;
  animationId: string;
  phase: 2 | 3;
  assetPath: string;
  frameCount: number;
  columns: number;
  rows: number;
  frameWidth: number;
  frameHeight: number;
  fps: number;
  durationMs: number;
  loop: boolean;
  priority: number;
  interruptible: boolean;
  fallbackAnimation: string | null;
  available: boolean;
  version: number;
  rest: { x: number; y: number; w: number; h: number } | null;
}

export interface AssetRegistry {
  version: number;
  generatedAt: string;
  artDirection: string;
  summary: {
    masters: { done: number; planned: number };
    trials: { done: number; planned: number };
    production: { done: number; planned: number };
    total: { done: number; planned: number };
    approvedStages: number[];
  };
  symbols: SymbolRegistryEntry[];
  animations: AnimationRegistryEntry[];
  validation: {
    missingAssets: string[];
    duplicateIds: string[];
    dimensionWarnings: string[];
    unapprovedSkipped: string[];
  };
}

const CHARACTERS = new Set(['FAT', 'HER', 'FLO', 'CUR', 'MOT']);
const SPECIALS = new Set(['SCAT', 'WILD']);
const OBJECTS = new Set(['CAR', 'PHO', 'CAS', 'ROS']);

function symbolKind(sym: string): SymbolRegistryEntry['kind'] {
  if (CHARACTERS.has(sym)) return 'character';
  if (SPECIALS.has(sym)) return 'special';
  if (OBJECTS.has(sym)) return 'object';
  return 'rank';
}

// Animation priority & interruptibility rules (higher priority overrides lower).
function animPolicy(sym: string, state: string): { priority: number; interruptible: boolean; fallback: string | null } {
  switch (state) {
    case 'A12': return { priority: 100, interruptible: false, fallback: 'A06' }; // Jackpot
    case 'A06': return { priority: 90, interruptible: false, fallback: 'A05' };  // Celebrate
    case 'TRIGGER': return { priority: 90, interruptible: false, fallback: 'LAND' };
    case 'A05': return { priority: 75, interruptible: true, fallback: 'A04' };   // Excited
    case 'A08': return { priority: 70, interruptible: true, fallback: 'A04' };   // Laugh
    case 'A04': return { priority: 60, interruptible: true, fallback: 'A11' };   // Happy
    case 'WIN': return { priority: 65, interruptible: true, fallback: SPECIALS.has(sym) ? 'LAND' : null };
    case 'A11': return { priority: 50, interruptible: true, fallback: 'A01' };   // Win Pose
    case 'LAND': return { priority: 55, interruptible: true, fallback: null };
    case 'A07': return { priority: 55, interruptible: true, fallback: 'A05' };   // Shock
    case 'A10': return { priority: 45, interruptible: true, fallback: 'A01' };   // Anticipate
    case 'A13': return { priority: 50, interruptible: false, fallback: 'A01' };  // Enter
    case 'A14': return { priority: 50, interruptible: false, fallback: null };   // Exit
    case 'A16': return { priority: 40, interruptible: true, fallback: 'A01' };   // Signature
    case 'A09': return { priority: 40, interruptible: true, fallback: 'A01' };   // Angry
    case 'A03': return { priority: 25, interruptible: true, fallback: 'A01' };   // Look
    case 'A02': return { priority: 20, interruptible: true, fallback: 'A01' };   // Blink
    case 'A01':
    case 'IDLE':
    default: return { priority: 10, interruptible: true, fallback: null };
  }
}

function isStageApproved(job: Job, approved: number[]): boolean {
  if (job.phase === 1) return approved.includes(1);
  if (job.phase === 2) return approved.includes(2);
  // Phase 3 production sheets require Stage 1 & Stage 2 approval.
  return approved.includes(1) && approved.includes(2);
}

export async function syncAssets(write = true): Promise<AssetRegistry> {
  const progress: ProgressState = existsSync(STATE_PATH)
    ? JSON.parse(readFileSync(STATE_PATH, 'utf8'))
    : { approved: [], jobs: {} };
  const legacyIndex: LegacyIndex = existsSync(INDEX_PATH)
    ? JSON.parse(readFileSync(INDEX_PATH, 'utf8'))
    : { statics: [], sheets: {} };

  const missingAssets: string[] = [];
  const duplicateIds: string[] = [];
  const dimensionWarnings: string[] = [];
  const unapprovedSkipped: string[] = [];
  const seenIds = new Set<string>();

  const symbols: SymbolRegistryEntry[] = [];
  const animations: AnimationRegistryEntry[] = [];

  for (const job of JOBS) {
    if (seenIds.has(job.id)) {
      duplicateIds.push(job.id);
      continue;
    }
    seenIds.add(job.id);

    const entry = progress.jobs[job.id];
    const done = entry?.status === 'done';
    const approved = isStageApproved(job, progress.approved);
    if (done && !approved) unapprovedSkipped.push(job.id);

    if (job.kind === 'static') {
      const webpFile = join(OUT, `${job.sym}.webp`);
      const blurFile = join(OUT, `${job.sym}-blur.webp`);
      let available = done && approved && existsSync(webpFile) && existsSync(blurFile);
      let width = 288;
      let height = 288;
      if (done && approved) {
        if (!existsSync(webpFile)) missingAssets.push(`client/public/anim/${job.sym}.webp`);
        if (!existsSync(blurFile)) missingAssets.push(`client/public/anim/${job.sym}-blur.webp`);
        if (available) {
          const meta = await sharp(webpFile).metadata();
          width = meta.width ?? 288;
          height = meta.height ?? 288;
          if (width !== 288 || height !== 288) {
            dimensionWarnings.push(`${job.sym}.webp is ${width}x${height} (expected 288x288)`);
          }
        }
      }
      symbols.push({
        id: job.sym,
        kind: symbolKind(job.sym),
        staticPath: `/anim/${job.sym}.webp`,
        blurPath: `/anim/${job.sym}-blur.webp`,
        available,
        version: entry?.version ?? 0,
        width,
        height,
      });
    } else {
      const webpFile = join(OUT, `${job.id}.webp`);
      const sheetJsonPath = join(ROOT, job.file.replace(/\.png$/, '.json'));
      const idxSheet = legacyIndex.sheets[job.id];
      let available = done && approved && existsSync(webpFile);
      let frameCount = 16;
      let columns = 4;
      let rows = 4;
      let frameWidth = 256;
      let frameHeight = 256;
      let durationMs = idxSheet?.ms ?? job.ms;
      let loop = idxSheet?.loop ?? job.loop;
      let rest = idxSheet?.rest ?? null;

      if (done && approved) {
        if (!existsSync(webpFile)) {
          missingAssets.push(`client/public/anim/${job.id}.webp`);
          available = false;
        } else {
          const meta = await sharp(webpFile).metadata();
          const w = meta.width ?? 0;
          const h = meta.height ?? 0;
          if (w !== 1024 || h !== 1024) {
            dimensionWarnings.push(`${job.id}.webp is ${w}x${h} (expected 1024x1024)`);
          }
          frameWidth = Math.round(w / columns) || 256;
          frameHeight = Math.round(h / rows) || 256;
        }
        if (existsSync(sheetJsonPath)) {
          const sheetMeta = JSON.parse(readFileSync(sheetJsonPath, 'utf8'));
          frameCount = sheetMeta.frame_count ?? 16;
          columns = sheetMeta.columns ?? 4;
          rows = sheetMeta.rows ?? 4;
          if (frameCount !== 16) {
            dimensionWarnings.push(`${job.id} has ${frameCount} frames (expected 16)`);
          }
          if (sheetMeta.rest) rest = sheetMeta.rest;
        }
      }

      const policy = animPolicy(job.sym, job.state);
      animations.push({
        id: job.id,
        symbolId: job.sym,
        animationId: job.state,
        phase: job.phase as 2 | 3,
        assetPath: `/anim/${job.id}.webp`,
        frameCount,
        columns,
        rows,
        frameWidth,
        frameHeight,
        fps: Number(((frameCount / durationMs) * 1000).toFixed(2)),
        durationMs,
        loop,
        priority: policy.priority,
        interruptible: policy.interruptible,
        fallbackAnimation: policy.fallback ? `${job.sym}-${policy.fallback}` : null,
        available,
        version: entry?.version ?? 0,
        rest,
      });
    }
  }

  const mastersPlanned = symbols.length;
  const mastersDone = symbols.filter(s => s.available).length;
  const trialsPlanned = animations.filter(a => a.phase === 2).length;
  const trialsDone = animations.filter(a => a.phase === 2 && a.available).length;
  const prodPlanned = animations.filter(a => a.phase === 3).length;
  const prodDone = animations.filter(a => a.phase === 3 && a.available).length;

  const registry: AssetRegistry = {
    version: 1,
    generatedAt: new Date().toISOString(),
    artDirection: 'Bombay Pop Premium B',
    summary: {
      masters: { done: mastersDone, planned: mastersPlanned },
      trials: { done: trialsDone, planned: trialsPlanned },
      production: { done: prodDone, planned: prodPlanned },
      total: { done: mastersDone + trialsDone + prodDone, planned: JOBS.length },
      approvedStages: progress.approved,
    },
    symbols,
    animations,
    validation: {
      missingAssets,
      duplicateIds,
      dimensionWarnings,
      unapprovedSkipped,
    },
  };

  if (write) {
    writeFileSync(REGISTRY_PATH, JSON.stringify(registry, null, 2) + '\n');
  }
  return registry;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const reg = await syncAssets(true);
  const { summary, validation } = reg;
  console.log(`Jhoomka Asset Sync (${reg.artDirection})`);
  console.log(`  Masters:    ${summary.masters.done}/${summary.masters.planned}`);
  console.log(`  Trials:     ${summary.trials.done}/${summary.trials.planned}`);
  console.log(`  Production: ${summary.production.done}/${summary.production.planned}`);
  console.log(`  Total:      ${summary.total.done}/${summary.total.planned} (approved stages: ${summary.approvedStages.join(', ')})`);
  console.log(`  Registry:   client/public/anim/registry.json`);
  if (validation.missingAssets.length) console.warn('  Missing assets:', validation.missingAssets.join(', '));
  if (validation.duplicateIds.length) console.warn('  Duplicate IDs:', validation.duplicateIds.join(', '));
  if (validation.dimensionWarnings.length) console.warn('  Dimension warnings:', validation.dimensionWarnings.join(', '));
  if (validation.unapprovedSkipped.length) console.warn('  Unapproved skipped:', validation.unapprovedSkipped.join(', '));
  if (validation.missingAssets.length || validation.duplicateIds.length) {
    process.exitCode = 1;
  }
}
