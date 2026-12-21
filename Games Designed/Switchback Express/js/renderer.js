window.SE = window.SE || {};

SE.Renderer = (() => {
  const { GRID_SIZE, TRAIN_COLORS } = SE;

  function drawTileTracks(ctx, tile, size, isGhost = false) {
    const half = size / 2;
    const dirs = SE.Engine.getTileDirs(tile);

    ctx.save();
    if (isGhost) ctx.globalAlpha = 0.65;

    // Wooden sleepers / ties
    ctx.strokeStyle = '#7f5539';
    ctx.lineWidth = Math.max(3, size * 0.08);
    ctx.lineCap = 'butt';

    // Steel rails
    const drawArm = (dir) => {
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate((dir * Math.PI) / 2);
      // Ties
      ctx.strokeStyle = '#7f5539';
      ctx.lineWidth = Math.max(2, size * 0.06);
      for (let d = size * 0.14; d < half; d += size * 0.14) {
        ctx.beginPath();
        ctx.moveTo(-size * 0.15, -d);
        ctx.lineTo(size * 0.15, -d);
        ctx.stroke();
      }
      // Twin steel rails
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = Math.max(2, size * 0.055);
      [-size * 0.09, size * 0.09].forEach(offset => {
        ctx.beginPath();
        ctx.moveTo(offset, 0);
        ctx.lineTo(offset, -half);
        ctx.stroke();
      });
      ctx.restore();
    };

    dirs.forEach(drawArm);

    // Center hub
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(half, half, size * 0.12, 0, Math.PI * 2);
    ctx.fill();

    // Buffer Stop visual
    if (tile.type === 'buffer') {
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate((tile.rot * Math.PI) / 2);
      ctx.fillStyle = '#e63946';
      ctx.fillRect(-size * 0.26, -size * 0.18, size * 0.52, size * 0.14);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(-size * 0.26, -size * 0.18, size * 0.52, size * 0.14);
      ctx.restore();
    }

    // Boom Gate visual
    if (tile.type === 'gate') {
      ctx.save();
      ctx.translate(half, half);
      ctx.rotate((tile.rot * Math.PI) / 2);
      if (tile.smashed) {
        ctx.globalAlpha = 0.35;
      }
      // Striped yellow & black bar across track
      ctx.fillStyle = '#ffb703';
      ctx.fillRect(-size * 0.34, -size * 0.07, size * 0.68, size * 0.14);
      ctx.fillStyle = '#14213d';
      for (let sx = -size * 0.3; sx < size * 0.3; sx += size * 0.16) {
        ctx.fillRect(sx, -size * 0.07, size * 0.08, size * 0.14);
      }
      ctx.restore();
    }

    ctx.restore();
  }

  function drawCar(ctx, cx, cy, size, car) {
    const col = TRAIN_COLORS.find(c => c.id === car.color) || TRAIN_COLORS[0];
    const w = size * 0.44;
    const h = size * 0.34;

    ctx.save();
    ctx.translate(cx, cy);

    // Drop shadow
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 2, -h / 2 + 3, w, h, 5);
    ctx.fill();

    // Car body
    ctx.fillStyle = col.hex;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 5);
    ctx.fill();
    ctx.stroke();

    if (car.carType === 'boxcar') {
      // Ribbed Boxcar: distinct vertical ribs on roof
      ctx.strokeStyle = col.dark;
      ctx.lineWidth = 2;
      for (let rx = -w * 0.32; rx <= w * 0.32; rx += w * 0.16) {
        ctx.beginPath();
        ctx.moveTo(rx, -h * 0.42);
        ctx.lineTo(rx, h * 0.42);
        ctx.stroke();
      }
    } else {
      // Open Hopper: dark recessed interior with cargo dots
      ctx.fillStyle = col.dark;
      ctx.fillRect(-w * 0.34, -h * 0.3, w * 0.68, h * 0.6);
      ctx.fillStyle = '#fef3c7';
      ctx.beginPath();
      ctx.arc(-w * 0.14, 0, 3, 0, Math.PI * 2);
      ctx.arc(w * 0.12, -2, 3, 0, Math.PI * 2);
      ctx.arc(0, 3, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawLocomotive(ctx, cx, cy, dir, size) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((dir * Math.PI) / 2);

    const w = size * 0.42;
    const h = size * 0.56;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.roundRect(-w / 2 + 2, -h / 2 + 3, w, h, 7);
    ctx.fill();

    // Engine body
    ctx.fillStyle = '#14213d';
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(-w / 2, -h / 2, w, h, 7);
    ctx.fill();
    ctx.stroke();

    // Gold cowcatcher / nose (pointing North = -Y)
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.moveTo(-w * 0.4, -h * 0.5);
    ctx.lineTo(w * 0.4, -h * 0.5);
    ctx.lineTo(0, -h * 0.68);
    ctx.closePath();
    ctx.fill();

    // Red cab roof & smokestack
    ctx.fillStyle = '#e63946';
    ctx.fillRect(-w * 0.38, h * 0.05, w * 0.76, h * 0.36);

    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(0, -h * 0.22, size * 0.08, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function renderTilePreview(canvas, tile) {
    const ctx = canvas.getContext('2d');
    const size = canvas.width;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#f4d58d';
    ctx.beginPath();
    ctx.roundRect(2, 2, size - 4, size - 4, 8);
    ctx.fill();
    drawTileTracks(ctx, tile, size);
  }

  function renderBoard(canvas, state, hoverCell, preview = null) {
    const ctx = canvas.getContext('2d');
    const W = canvas.width;
    const H = canvas.height;
    const pad = 18;
    const cellSize = (W - pad * 2) / GRID_SIZE;
    const nowSec = performance.now() / 1000;

    // Teal water background
    ctx.fillStyle = '#1f7a8c';
    ctx.fillRect(0, 0, W, H);

    // Subtle water ripples
    ctx.strokeStyle = 'rgba(255,255,255,0.08)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(W * 0.5, H * 0.5, 160 + i * 38, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw 5x5 sandy island tiles
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const tile = state.grid[y][x];
        const px = pad + x * cellSize;
        const py = pad + y * cellSize;
        const onRoute = preview && preview.visitedKeys.has(`${x},${y}`);

        ctx.save();
        ctx.translate(px, py);

        // Sandy tile base (brighter on active route, subtly muted off-route)
        ctx.fillStyle = onRoute ? '#fae1a3' : (tile.locked ? '#d9b86c' : '#e7c982');
        ctx.strokeStyle = onRoute ? '#ffd166' : '#b89246';
        ctx.lineWidth = onRoute ? 2.5 : 1.5;
        ctx.beginPath();
        ctx.roundRect(3, 3, cellSize - 6, cellSize - 6, 10);
        ctx.fill();
        ctx.stroke();

        // Dim off-route tracks slightly during planning for instant signal vs. noise
        if (state.phase === 'PLANNING' && preview && !onRoute) {
          ctx.globalAlpha = 0.72;
        }

        // Tracks
        drawTileTracks(ctx, tile, cellSize);
        ctx.globalAlpha = 1;

        // Pulsing tutorial hint on Island 1's first broken tile
        if (state.phase === 'PLANNING' && state.islandIndex === 0 && preview && !preview.clearsQuota && preview.endTile.type === 'crash' && preview.endTile.x === x && preview.endTile.y === y) {
          const pulse = 0.5 + 0.5 * Math.sin(nowSec * 6);
          ctx.strokeStyle = `rgba(6, 214, 160, ${0.55 + pulse * 0.45})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(4, 4, cellSize - 8, cellSize - 8, 9);
          ctx.stroke();
        }

        // Hover highlight & crisp Rotate/Swap signifier during planning
        if (state.phase === 'PLANNING' && hoverCell && hoverCell.x === x && hoverCell.y === y && !tile.locked) {
          ctx.strokeStyle = state.selectedHandIndex >= 0 ? '#06d6a0' : '#ffffff';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.roundRect(4, 4, cellSize - 8, cellSize - 8, 9);
          ctx.stroke();

          // Small Rotate (↻) or Swap (⇄) badge in top-right corner
          ctx.fillStyle = state.selectedHandIndex >= 0 ? '#06d6a0' : '#14213d';
          ctx.beginPath();
          ctx.arc(cellSize - 16, 16, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = state.selectedHandIndex >= 0 ? '#06281e' : '#ffd166';
          ctx.font = 'bold 13px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(state.selectedHandIndex >= 0 ? '⇄' : '↻', cellSize - 16, 16);
        }

        // Ghost preview if hand tile selected
        if (state.phase === 'PLANNING' && state.selectedHandIndex >= 0 && hoverCell && hoverCell.x === x && hoverCell.y === y && !tile.locked) {
          const handTile = state.hand[state.selectedHandIndex];
          if (handTile) {
            ctx.fillStyle = 'rgba(6, 214, 160, 0.22)';
            ctx.beginPath();
            ctx.roundRect(4, 4, cellSize - 8, cellSize - 8, 9);
            ctx.fill();
            drawTileTracks(ctx, handTile, cellSize, true);
          }
        }

        // Locked badge
        if (tile.locked && !(x === state.locoStart.x && y === state.locoStart.y)) {
          ctx.fillStyle = 'rgba(20,33,61,0.75)';
          ctx.beginPath();
          ctx.arc(cellSize - 16, 16, 10, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffd166';
          ctx.font = '11px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🔒', cellSize - 16, 16);
        }

        // Car on tile
        if (tile.car) {
          drawCar(ctx, cellSize / 2, cellSize / 2, cellSize, tile.car);
        }

        ctx.restore();
      }
    }

    // LIVE DETERMINISTIC PATH PREVIEW (during Planning)
    if (state.phase === 'PLANNING' && preview && preview.points.length > 0) {
      ctx.save();
      ctx.beginPath();
      preview.points.forEach((pt, idx) => {
        const cx = pad + (pt.x + 0.5) * cellSize;
        const cy = pad + (pt.y + 0.5) * cellSize;
        if (idx === 0) ctx.moveTo(cx, cy);
        else ctx.lineTo(cx, cy);
      });
      ctx.strokeStyle = preview.clearsQuota ? 'rgba(6, 214, 160, 0.9)' : 'rgba(255, 209, 102, 0.92)';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.setLineDash([10, 8]);
      ctx.lineDashOffset = -(nowSec * 36);
      ctx.stroke();
      ctx.setLineDash([]);

      // Numbered pickup badges on cars along the route
      preview.pickups.forEach(p => {
        const cx = pad + (p.x + 0.5) * cellSize + cellSize * 0.24;
        const cy = pad + (p.y + 0.5) * cellSize - cellSize * 0.24;
        ctx.fillStyle = p.isCashIn ? '#06d6a0' : '#14213d';
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = p.isCashIn ? '#06281e' : '#ffffff';
        ctx.font = '900 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.isCashIn ? '★' : `${p.order}`, cx, cy);
      });

      // End-of-route marker (Safe Stop vs. Crash)
      const end = preview.endTile;
      const ex = pad + (end.x + 0.5) * cellSize;
      const ey = pad + (end.y + 0.5) * cellSize;
      ctx.fillStyle = end.type === 'safe' ? '#059669' : '#e63946';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex, ey, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(end.type === 'safe' ? '✓' : '✕', ex, ey);
      ctx.restore();
    }

    // Draw Locomotive & trailing coupled cars
    if (state.phase === 'SIMULATING' && state.sim) {
      const sim = state.sim;
      const t = Math.min(1, sim.progress);
      const lx = pad + (sim.prevX + (sim.x - sim.prevX) * t + 0.5) * cellSize;
      const ly = pad + (sim.prevY + (sim.y - sim.prevY) * t + 0.5) * cellSize;

      // Trailing chain cars along recent trail
      for (let i = 0; i < sim.chain.length; i++) {
        const pt = sim.trail[i + 1] || sim.trail[sim.trail.length - 1];
        if (!pt) continue;
        const cx = pad + (pt.x + 0.5) * cellSize;
        const cy = pad + (pt.y + 0.5) * cellSize;
        drawCar(ctx, cx, cy, cellSize * 0.85, sim.chain[i]);
      }

      drawLocomotive(ctx, lx, ly, sim.dir, cellSize);

      // Particles
      for (const p of sim.particles) {
        const px = pad + (p.x + 0.5) * cellSize;
        const py = pad + (p.y + 0.5) * cellSize;
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }

      // Floating score popups
      for (const pop of sim.popups) {
        const px = pad + (pop.x + 0.5) * cellSize;
        const py = pad + (pop.y + 0.5) * cellSize - (1.1 - pop.life) * 34;
        ctx.save();
        ctx.globalAlpha = Math.min(1, pop.life * 1.4);
        ctx.font = '900 15px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4;
        ctx.strokeStyle = '#14213d';
        ctx.strokeText(pop.text, px, py);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, px, py);
        ctx.restore();
      }
    } else {
      // Planning phase: draw Locomotive at start tile
      const lx = pad + (state.locoStart.x + 0.5) * cellSize;
      const ly = pad + (state.locoStart.y + 0.5) * cellSize;
      drawLocomotive(ctx, lx, ly, state.locoStart.dir, cellSize);
    }
  }

  return { renderBoard, renderTilePreview };
})();
