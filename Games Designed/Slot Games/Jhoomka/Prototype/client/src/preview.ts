import { cacheStats, getRegistry, symbolPath, type AnimationEntry } from './sheets.ts';

/**
 * Developer-only Animation Preview dialog.
 * Allows inspecting all 15 approved master symbols and every integrated 4x4 sprite sheet
 * independently from the gameplay reels.
 */
export function openAnimationPreview() {
  let dlg = document.getElementById('animPreview') as HTMLDialogElement | null;
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'animPreview';
    dlg.setAttribute('aria-labelledby', 'previewTitle');
    dlg.style.width = 'min(920px, calc(100vw - 24px))';
    document.body.append(dlg);
  }

  const reg = getRegistry();
  if (!reg) {
    dlg.innerHTML = `<form method="dialog"><h2 id="previewTitle">Animation Preview</h2><button class="btn small">Close</button></form><p>Registry not loaded. Run <code>npm run art:sync</code> and reload.</p>`;
    dlg.showModal();
    return;
  }

  const availableAnims = reg.animations.filter(a => a.available);
  const stats = cacheStats();
  dlg.innerHTML = `
    <form method="dialog">
      <h2 id="previewTitle">Jhoomka Animation Preview (${reg.artDirection})</h2>
      <button class="btn small">Close</button>
    </form>
    <p style="margin-bottom:12px;opacity:.9">
      Masters: <b>${reg.summary.masters.done}/${reg.summary.masters.planned}</b> ·
      Trials: <b>${reg.summary.trials.done}/${reg.summary.trials.planned}</b> ·
      Production: <b>${reg.summary.production.done}/${reg.summary.production.planned}</b> ·
      GPU Cache: <b>${stats.loadedSheets}/${stats.limit}</b> (~${stats.estimatedGpuMb} MB)
    </p>
    <div style="display:grid;grid-template-columns:260px 1fr;gap:16px;align-items:start">
      <div style="background:#070a2e;border:2px solid #2b388c;border-radius:16px;padding:12px;text-align:center">
        <canvas id="prevCanvas" width="224" height="224" style="width:224px;height:224px;background:#0c1147;border-radius:12px;display:block;margin:0 auto 10px"></canvas>
        <div id="prevMeta" style="font-size:13px;line-height:1.4;margin-bottom:8px;min-height:54px"></div>
        <div style="display:flex;gap:6px;justify-content:center;margin-bottom:8px">
          <button id="prevPlay" class="btn small" type="button">Pause</button>
          <button id="prevStep" class="btn small" type="button">+1 Frame</button>
        </div>
        <label style="display:flex;align-items:center;gap:8px;font-size:13px;justify-content:center">
          Frame <input id="prevScrub" type="range" min="0" max="15" value="0" style="width:120px"> <span id="prevFrameNum">0</span>
        </label>
      </div>
      <div style="max-height:55vh;overflow:auto">
        <h3 style="margin-top:0">15 Approved Master Symbols</h3>
        <div id="prevMasters" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(72px,1fr));gap:8px;margin-bottom:14px"></div>
        <h3>Integrated Animations (${availableAnims.length}/${reg.animations.length})</h3>
        <div id="prevAnims" style="display:flex;flex-wrap:wrap;gap:6px"></div>
      </div>
    </div>
  `;

  const canvas = dlg.querySelector<HTMLCanvasElement>('#prevCanvas')!;
  const ctx = canvas.getContext('2d')!;
  const metaEl = dlg.querySelector<HTMLElement>('#prevMeta')!;
  const playBtn = dlg.querySelector<HTMLButtonElement>('#prevPlay')!;
  const stepBtn = dlg.querySelector<HTMLButtonElement>('#prevStep')!;
  const scrub = dlg.querySelector<HTMLInputElement>('#prevScrub')!;
  const frameNum = dlg.querySelector<HTMLElement>('#prevFrameNum')!;
  const mastersEl = dlg.querySelector<HTMLElement>('#prevMasters')!;
  const animsEl = dlg.querySelector<HTMLElement>('#prevAnims')!;

  let raf = 0;
  let playing = true;
  let frame = 0;
  let lastT = performance.now();
  let currentImg: HTMLImageElement | null = null;
  let currentAnim: AnimationEntry | null = null;

  const drawFrame = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!currentImg || !currentImg.complete) return;
    if (currentAnim) {
      const cols = currentAnim.columns || 4;
      const rows = currentAnim.rows || 4;
      const fw = currentImg.naturalWidth / cols;
      const fh = currentImg.naturalHeight / rows;
      const f = Math.max(0, Math.min(15, Math.floor(frame)));
      ctx.drawImage(currentImg, (f % cols) * fw, Math.floor(f / cols) * fh, fw, fh, 0, 0, canvas.width, canvas.height);
      scrub.value = String(f);
      frameNum.textContent = `${f + 1}/16`;
    } else {
      ctx.drawImage(currentImg, 0, 0, canvas.width, canvas.height);
      frameNum.textContent = 'Static';
    }
  };

  const loop = (now: number) => {
    const dt = (now - lastT) / 1000;
    lastT = now;
    if (playing && currentAnim) {
      const fps = currentAnim.fps || 16 / (currentAnim.durationMs / 1000);
      frame += dt * fps;
      if (frame >= 16) frame = currentAnim.loop ? frame % 16 : 0;
      drawFrame();
    }
    raf = requestAnimationFrame(loop);
  };

  const selectStatic = (sym: string) => {
    currentAnim = null;
    playing = false;
    playBtn.textContent = 'Static';
    playBtn.disabled = true;
    stepBtn.disabled = true;
    scrub.disabled = true;
    const img = new Image();
    img.onload = () => { currentImg = img; drawFrame(); };
    img.src = symbolPath(sym);
    metaEl.innerHTML = `<b>${sym}</b> (Approved Master)<br>288×288 · Transparent WebP`;
  };

  const selectAnim = (anim: AnimationEntry) => {
    currentAnim = anim;
    frame = 0;
    playing = true;
    playBtn.textContent = 'Pause';
    playBtn.disabled = false;
    stepBtn.disabled = false;
    scrub.disabled = false;
    const img = new Image();
    img.onload = () => { currentImg = img; drawFrame(); };
    img.src = `${anim.assetPath}?v=${anim.version}`;
    metaEl.innerHTML = `<b>${anim.id}</b> · ${anim.fps} FPS · ${anim.durationMs}ms<br>${anim.loop ? 'Loop' : 'One-shot'} · Priority ${anim.priority} · Fallback: ${anim.fallbackAnimation ?? 'Static'}`;
  };

  for (const s of reg.symbols) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn small';
    b.style.cssText = 'padding:4px;display:grid;justify-items:center;gap:2px;font-size:12px;background:#070a2e';
    b.innerHTML = `<img src="${symbolPath(s.id)}" alt="${s.id}" style="width:48px;height:48px;object-fit:contain"><span>${s.id}</span>`;
    b.onclick = () => selectStatic(s.id);
    mastersEl.append(b);
  }

  for (const a of availableAnims) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn small';
    b.textContent = a.id;
    b.onclick = () => selectAnim(a);
    animsEl.append(b);
  }

  playBtn.onclick = () => {
    playing = !playing;
    playBtn.textContent = playing ? 'Pause' : 'Play';
  };
  stepBtn.onclick = () => {
    playing = false;
    playBtn.textContent = 'Play';
    frame = (Math.floor(frame) + 1) % 16;
    drawFrame();
  };
  scrub.oninput = () => {
    playing = false;
    playBtn.textContent = 'Play';
    frame = Number(scrub.value);
    drawFrame();
  };

  dlg.onclose = () => cancelAnimationFrame(raf);
  if (availableAnims.length) selectAnim(availableAnims[0]);
  else selectStatic('HER');
  lastT = performance.now();
  raf = requestAnimationFrame(loop);
  dlg.showModal();
}
