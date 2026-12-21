window.SE = window.SE || {};

(() => {
  const { GRID_SIZE, ISLANDS, SKILL_CARDS, TRAIN_COLORS, TILE_TYPES } = SE;

  const canvas = document.getElementById('game-canvas');
  const elIslandBadge = document.getElementById('island-badge');
  const elScoreReadout = document.getElementById('score-readout');
  const elQuotaFill = document.getElementById('quota-bar-fill');
  const elMultVal = document.getElementById('mult-val');
  const elActionsVal = document.getElementById('actions-val');
  const elTicketsVal = document.getElementById('tickets-val');
  const elStatusText = document.getElementById('status-text');
  const elChainDisplay = document.getElementById('chain-display');
  const elHandSlots = document.getElementById('hand-slots');
  const elActiveCards = document.getElementById('active-cards');
  const elCardCount = document.getElementById('card-count');

  const btnLaunch = document.getElementById('btn-launch');
  const btnUndo = document.getElementById('btn-undo');
  const btnEmergency = document.getElementById('btn-emergency');
  const btnReset = document.getElementById('btn-reset');
  const btnSpeed = document.getElementById('btn-speed');
  const btnSound = document.getElementById('btn-sound');
  const btnHelp = document.getElementById('btn-help');

  const modalTally = document.getElementById('modal-tally');
  const modalShop = document.getElementById('modal-shop');
  const modalHelp = document.getElementById('modal-help');
  const modalEnd = document.getElementById('modal-end');

  let state = SE.Engine.createGameState();
  let currentPreview = null;
  let hoverCell = null;
  let simSpeed = 1;
  let lastTime = performance.now();

  function startNewRun() {
    state = SE.Engine.createGameState();
    SE.Engine.generateIsland(state);
    hideAllModals();
    syncUI();
  }

  function hideAllModals() {
    modalTally.classList.add('hidden');
    modalShop.classList.add('hidden');
    modalHelp.classList.add('hidden');
    modalEnd.classList.add('hidden');
  }

  function syncUI() {
    const cfg = ISLANDS[state.islandIndex];
    elIslandBadge.textContent = `ISLAND ${cfg.num} / ${ISLANDS.length}`;

    if (state.phase === 'PLANNING') {
      currentPreview = SE.Engine.previewPath(state);
    } else {
      currentPreview = null;
    }

    const liveScore = state.sim
      ? Math.round(state.sim.score * state.sim.runMult)
      : (currentPreview ? currentPreview.finalScore : 0);
    const liveMult = state.sim
      ? state.sim.runMult
      : (currentPreview ? currentPreview.runMult : 1.0);

    const isPlan = state.phase === 'PLANNING';
    const prefix = isPlan ? 'Est. ' : '';
    const check = liveScore >= cfg.quota ? ' ✅' : '';
    elScoreReadout.innerHTML = `${prefix}${liveScore} <span class="quota-sep">/ ${cfg.quota}${check}</span>`;
    elQuotaFill.style.width = `${Math.min(100, (liveScore / cfg.quota) * 100)}%`;
    elMultVal.textContent = `×${liveMult.toFixed(1)}`;
    elActionsVal.textContent = state.actionsLeft;
    elTicketsVal.textContent = state.tickets;

    btnUndo.disabled = state.phase !== 'PLANNING' || state.undoStack.length === 0;
    btnLaunch.disabled = state.phase !== 'PLANNING';

    const showEmergency = state.phase === 'PLANNING' && !state.emergencyUsed && !SE.Engine.hasValidFirstMove(state);
    btnEmergency.classList.toggle('hidden', !showEmergency);

    if (state.phase === 'PLANNING') {
      if (state.selectedHandIndex >= 0) {
        elStatusText.textContent = 'Click any unlocked board tile to SWAP with your selected Hand tile (1 Action).';
      } else if (state.islandIndex === 0 && currentPreview && !currentPreview.clearsQuota) {
        elStatusText.textContent = '👆 Click the glowing track to rotate it and connect the 3 Red cars!';
      } else if (currentPreview && currentPreview.clearsQuota) {
        elStatusText.textContent = `✅ Route beats Quota (${currentPreview.finalScore}/${cfg.quota})! Hit LAUNCH TRAIN or optimize for Gold Tickets.`;
      } else {
        const endMsg = currentPreview ? `Ends: ${currentPreview.endTile.reason}` : '';
        elStatusText.textContent = `${cfg.beat} · Click tracks to rotate · ${endMsg}`;
      }
    } else if (state.phase === 'SIMULATING') {
      elStatusText.textContent = '🚂 Express in motion! Watching synergies fire...';
    }

    renderChainBar();
    renderHand();
    renderActiveCards();
  }

  function renderChainBar() {
    if (state.phase === 'PLANNING' && currentPreview) {
      if (currentPreview.pickups.length === 0) {
        elChainDisplay.innerHTML = `<span class="chain-empty">No cars on current route yet — rotate tracks to connect cars!</span>`;
        return;
      }
      const chips = currentPreview.pickups.map(p => {
        const col = TRAIN_COLORS.find(c => c.id === p.color);
        const multTxt = p.chainMult > 1 ? ` ×${p.chainMult}` : '';
        const cashTxt = p.isCashIn ? ' ★+100!' : '';
        return `<span class="chain-chip ${p.isCashIn ? 'cashin' : ''}" style="background:${col.hex}">${p.order}. +${p.pts}${multTxt}${cashTxt}</span>`;
      });
      if (currentPreview.unusedBonus > 0) {
        chips.push(`<span class="chain-chip" style="background:#334155">+${currentPreview.unusedBonus} Unused</span>`);
      }
      elChainDisplay.innerHTML = chips.join('');
      return;
    }

    if (!state.sim || state.sim.chain.length === 0) {
      elChainDisplay.innerHTML = `<span class="chain-empty">${state.phase === 'SIMULATING' ? 'Empty chain' : 'Locomotive ready'}</span>`;
      return;
    }
    elChainDisplay.innerHTML = state.sim.chain.map(car => {
      const col = TRAIN_COLORS.find(c => c.id === car.color);
      const tag = car.carType === 'boxcar' ? 'Box' : 'Hop';
      return `<span class="chain-chip" style="background:${col.hex}">${col.name} ${tag}</span>`;
    }).join('');
  }

  function renderHand() {
    elHandSlots.innerHTML = '';
    state.hand.forEach((tile, idx) => {
      const slot = document.createElement('div');
      slot.className = `hand-slot ${state.selectedHandIndex === idx ? 'selected' : ''}`;
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      SE.Renderer.renderTilePreview(c, tile);
      const lbl = document.createElement('div');
      lbl.className = 'hand-slot-label';
      lbl.textContent = TILE_TYPES[tile.type].label;
      slot.appendChild(c);
      slot.appendChild(lbl);
      slot.addEventListener('click', () => {
        if (state.phase !== 'PLANNING') return;
        SE.Audio.playClick();
        state.selectedHandIndex = state.selectedHandIndex === idx ? -1 : idx;
        syncUI();
      });
      elHandSlots.appendChild(slot);
    });
  }

  function renderActiveCards(flashIds = []) {
    elCardCount.textContent = `(${state.cards.length}/${SE.MAX_CARDS})`;
    if (state.cards.length === 0) {
      elActiveCards.innerHTML = `<div class="empty-cards-msg">Clear Island 1 to draft your first Skill Card!</div>`;
      return;
    }
    elActiveCards.innerHTML = state.cards.map(owned => {
      const def = SKILL_CARDS.find(c => c.id === owned.id);
      const flashed = flashIds.includes(owned.id) ? 'triggered' : '';
      return `
        <div class="skill-card-mini ${flashed}">
          <div class="card-top">
            <span class="card-name">${def.icon} ${def.name} ${owned.level > 1 ? '★' : ''}</span>
            <span class="badge">${def.hook}</span>
          </div>
          <div class="card-desc">${def.desc(owned.level)}</div>
        </div>
      `;
    }).join('');
  }

  function showTallyModal() {
    const t = state.lastTally;
    const banner = document.getElementById('tally-banner');
    const rows = document.getElementById('tally-rows');
    const btnNext = document.getElementById('btn-tally-next');

    banner.textContent = t.cleared ? 'ISLAND CLEARED!' : 'QUOTA MISSED';
    banner.className = `modal-banner ${t.cleared ? 'success' : 'fail'}`;

    rows.innerHTML = `
      <div class="tally-row"><span>Run Outcome</span><strong>${t.reason}</strong></div>
      <div class="tally-row"><span>Cargo + Unused Actions (+${t.unusedBonus})</span><strong>${t.baseScore} pts</strong></div>
      <div class="tally-row"><span>Run Multiplier</span><strong>×${t.runMult.toFixed(1)}</strong></div>
      <div class="tally-row total"><span>Final Score vs. Quota</span><span>${t.finalScore} / ${t.quota}</span></div>
      ${t.cleared ? `<div class="tally-row"><span>Gold Tickets Earned</span><strong>+${t.clearTickets} Clear · +${t.surplusTickets} Surplus 🎫</strong></div>` : ''}
    `;

    if (t.cleared && t.isLastIsland) {
      btnNext.textContent = 'Claim Archipelago Victory! 🏆';
    } else if (t.cleared) {
      btnNext.textContent = 'Continue to Depot Shop →';
    } else {
      btnNext.textContent = 'View Run Summary';
    }

    modalTally.classList.remove('hidden');
  }

  function renderShopModal() {
    document.getElementById('shop-tickets-val').textContent = state.tickets;
    const draftStatus = document.getElementById('draft-status');
    draftStatus.textContent = state.draftPicked ? 'DRAFTED!' : 'PICK 1 FREE';

    const btnReroll = document.getElementById('btn-reroll');
    btnReroll.textContent = `🎲 Reroll Draft (${state.rerollCost} 🎫)`;
    btnReroll.disabled = state.draftPicked || state.tickets < state.rerollCost;

    const btnBuyAct = document.getElementById('btn-buy-action');
    btnBuyAct.disabled = state.tickets < 2;

    const extraBadge = document.getElementById('extra-actions-badge');
    extraBadge.textContent = `+${state.extraActionsNext} Extra Action${state.extraActionsNext === 1 ? '' : 's'} Queued`;
    extraBadge.classList.toggle('hidden', state.extraActionsNext === 0);

    // Draft cards
    const draftGrid = document.getElementById('draft-cards');
    draftGrid.innerHTML = '';
    state.draftOptions.forEach(def => {
      const cardEl = document.createElement('div');
      const full = state.cards.length >= SE.MAX_CARDS;
      cardEl.className = `draft-card ${state.draftPicked || full ? 'disabled' : ''}`;
      cardEl.innerHTML = `
        <div class="draft-card-icon">${def.icon}</div>
        <div class="draft-card-name">${def.name}</div>
        <div class="draft-card-hook">${def.hook}</div>
        <div class="draft-card-desc">${def.desc(1)}</div>
      `;
      cardEl.addEventListener('click', () => {
        if (SE.Engine.pickDraftCard(state, def.id)) {
          SE.Audio.playPop();
          renderShopModal();
          syncUI();
        }
      });
      draftGrid.appendChild(cardEl);
    });

    // Owned cards (Upgrade / Sell)
    const ownedRow = document.getElementById('shop-owned-cards');
    if (state.cards.length === 0) {
      ownedRow.innerHTML = `<span class="hint">No Skill Cards yet — draft one above!</span>`;
    } else {
      ownedRow.innerHTML = '';
      state.cards.forEach(owned => {
        const def = SKILL_CARDS.find(c => c.id === owned.id);
        const chip = document.createElement('div');
        chip.className = 'owned-card-chip';
        chip.innerHTML = `
          <strong style="font-size:12px;color:#ffd166">${def.icon} ${def.name} ${owned.level > 1 ? '★' : ''}</strong>
          <div class="owned-card-actions">
            <button class="btn-upg" ${owned.level > 1 || state.tickets < 4 ? 'disabled' : ''}>${owned.level > 1 ? 'MAX' : 'Upg 4🎫'}</button>
            <button class="btn-sell">Sell +2🎫</button>
          </div>
        `;
        chip.querySelector('.btn-upg').addEventListener('click', () => {
          if (SE.Engine.upgradeCard(state, owned.id)) {
            SE.Audio.playCardTrigger();
            renderShopModal();
            syncUI();
          }
        });
        chip.querySelector('.btn-sell').addEventListener('click', () => {
          if (SE.Engine.sellCard(state, owned.id)) {
            SE.Audio.playClick();
            renderShopModal();
            syncUI();
          }
        });
        ownedRow.appendChild(chip);
      });
    }
  }

  function showEndModal(victory) {
    const banner = document.getElementById('end-banner');
    const summary = document.getElementById('end-summary');
    banner.textContent = victory ? '🏆 ARCHIPELAGO MASTERED!' : '🚂 END OF THE LINE';
    banner.className = `modal-banner ${victory ? 'success' : 'fail'}`;
    summary.textContent = victory
      ? `You conquered all 6 Islands of Switchback Express with ${state.cards.length} Skill Cards and ${state.tickets} Gold Tickets to spare!`
      : `Your express stopped on Island ${state.islandIndex + 1} (${state.lastTally.finalScore} / ${state.lastTally.quota} pts). Try a new card synergy!`;
    modalEnd.classList.remove('hidden');
  }

  // Canvas Input
  function getCellFromEvent(e) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const mx = (e.clientX - rect.left) * scaleX;
    const my = (e.clientY - rect.top) * scaleY;
    const pad = 18;
    const cellSize = (canvas.width - pad * 2) / GRID_SIZE;
    const x = Math.floor((mx - pad) / cellSize);
    const y = Math.floor((my - pad) / cellSize);
    if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) return null;
    return { x, y };
  }

  canvas.addEventListener('mousemove', (e) => {
    hoverCell = getCellFromEvent(e);
  });

  canvas.addEventListener('mouseleave', () => {
    hoverCell = null;
  });

  canvas.addEventListener('click', (e) => {
    if (state.phase !== 'PLANNING') return;
    const cell = getCellFromEvent(e);
    if (!cell) return;

    if (state.selectedHandIndex >= 0) {
      if (SE.Engine.placeHandTile(state, cell.x, cell.y, state.selectedHandIndex)) {
        SE.Audio.playClack();
        syncUI();
      }
    } else {
      if (SE.Engine.rotateTile(state, cell.x, cell.y)) {
        SE.Audio.playClack();
        syncUI();
      }
    }
  });

  // Buttons
  btnLaunch.addEventListener('click', () => {
    SE.Audio.playClick();
    SE.Engine.startSimulation(state);
    syncUI();
  });

  btnUndo.addEventListener('click', () => {
    if (SE.Engine.undo(state)) {
      SE.Audio.playClick();
      syncUI();
    }
  });

  btnEmergency.addEventListener('click', () => {
    const { x, y, dir } = state.locoStart;
    const nx = x + SE.DX[dir];
    const ny = y + SE.DY[dir];
    if (SE.Engine.rotateTile(state, nx, ny, true)) {
      SE.Audio.playClack();
      syncUI();
    }
  });

  btnReset.addEventListener('click', () => {
    SE.Audio.playClick();
    startNewRun();
  });

  btnSpeed.addEventListener('click', () => {
    simSpeed = simSpeed === 1 ? 2 : 1;
    btnSpeed.textContent = `${simSpeed}×`;
    SE.Audio.playClick();
  });

  btnSound.addEventListener('click', () => {
    const muted = SE.Audio.toggleMute();
    btnSound.textContent = muted ? '🔇' : '🔊';
  });

  btnHelp.addEventListener('click', () => modalHelp.classList.remove('hidden'));
  document.getElementById('btn-help-close').addEventListener('click', () => modalHelp.classList.add('hidden'));

  document.getElementById('btn-tally-next').addEventListener('click', () => {
    modalTally.classList.add('hidden');
    const t = state.lastTally;
    if (t.cleared && t.isLastIsland) {
      showEndModal(true);
    } else if (t.cleared) {
      SE.Engine.openShop(state);
      renderShopModal();
      modalShop.classList.remove('hidden');
    } else {
      showEndModal(false);
    }
  });

  document.getElementById('btn-reroll').addEventListener('click', () => {
    if (SE.Engine.rerollDraft(state)) {
      SE.Audio.playClick();
      renderShopModal();
      syncUI();
    }
  });

  document.getElementById('btn-buy-action').addEventListener('click', () => {
    if (SE.Engine.buyExtraAction(state)) {
      SE.Audio.playClick();
      renderShopModal();
      syncUI();
    }
  });

  document.getElementById('btn-next-island').addEventListener('click', () => {
    modalShop.classList.add('hidden');
    state.islandIndex++;
    SE.Engine.generateIsland(state);
    SE.Audio.playClick();
    syncUI();
  });

  document.getElementById('btn-end-restart').addEventListener('click', startNewRun);

  // Keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    if (state.phase !== 'PLANNING') return;
    if (e.code === 'Space') {
      e.preventDefault();
      SE.Engine.startSimulation(state);
      syncUI();
    } else if (e.key === 'z' || e.key === 'Z') {
      if (SE.Engine.undo(state)) {
        SE.Audio.playClick();
        syncUI();
      }
    } else if (['1', '2', '3'].includes(e.key)) {
      const idx = parseInt(e.key, 10) - 1;
      state.selectedHandIndex = state.selectedHandIndex === idx ? -1 : idx;
      SE.Audio.playClick();
      syncUI();
    }
  });

  // Main Animation Loop
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state.phase === 'SIMULATING' && state.sim) {
      const sim = state.sim;

      // Update particles & popups
      sim.particles = sim.particles.filter(p => {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        return p.life > 0;
      });
      sim.popups = sim.popups.filter(p => {
        p.life -= dt;
        return p.life > 0;
      });

      if (sim.hitStopTimer > 0) {
        sim.hitStopTimer -= dt;
      } else if (!sim.finished) {
        sim.progress += dt * 3.2 * simSpeed;
        if (sim.progress >= 1) {
          sim.progress = 0;
          SE.Engine.stepSimulation(state);
          syncUI();
          if (sim.triggeredCards.length > 0) {
            renderActiveCards(sim.triggeredCards);
          }
          if (sim.finished) {
            setTimeout(() => {
              if (state.phase === 'SIMULATING') {
                state.phase = 'TALLY';
                showTallyModal();
              }
            }, 650);
          }
        }
      }
    }

    SE.Renderer.renderBoard(canvas, state, hoverCell, currentPreview);
    requestAnimationFrame(loop);
  }

  startNewRun();
  requestAnimationFrame(loop);
})();
