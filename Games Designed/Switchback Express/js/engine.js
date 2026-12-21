window.SE = window.SE || {};

SE.Engine = (() => {
  const { GRID_SIZE, DX, DY, OPP, TILE_TYPES, TRAIN_COLORS, ISLANDS, SKILL_CARDS, BASE_ACTIONS, MAX_CARDS, SURPLUS_TICKET_CAP } = SE;

  function randInt(n) {
    return Math.floor(Math.random() * n);
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = randInt(i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function getTileDirs(tile) {
    const def = TILE_TYPES[tile.type];
    return def.baseDirs.map(d => (d + tile.rot) % 4);
  }

  function createGameState() {
    return {
      phase: 'PLANNING', // PLANNING, SIMULATING, TALLY, SHOP, VICTORY, GAMEOVER
      islandIndex: 0,
      tickets: 0,
      extraActionsNext: 0,
      cards: [], // { id, level: 1 | 2 }
      rerollCost: 2,
      draftOptions: [],
      draftPicked: false,
      grid: [],
      locoStart: { x: 0, y: 2, dir: 1 },
      hand: [],
      selectedHandIndex: -1,
      actionsLeft: BASE_ACTIONS,
      maxActions: BASE_ACTIONS,
      undoStack: [],
      emergencyUsed: false,
      // Live simulation state
      sim: null,
      lastTally: null
    };
  }

  function generateHand() {
    const pool = ['straight', 'curve', 'curve', 'tee', 'cross'];
    return [0, 1, 2].map(() => ({
      type: pool[randInt(pool.length)],
      rot: randInt(4)
    }));
  }

  function generateIsland(state) {
    const cfg = ISLANDS[state.islandIndex];
    const grid = [];
    const types = ['straight', 'straight', 'curve', 'curve', 'curve', 'tee', 'cross'];

    for (let y = 0; y < GRID_SIZE; y++) {
      const row = [];
      for (let x = 0; x < GRID_SIZE; x++) {
        row.push({
          x, y,
          type: types[randInt(types.length)],
          rot: randInt(4),
          car: null,
          locked: false,
          crossCount: 0,
          reboundsUsed: 0,
          smashed: false
        });
      }
      grid.push(row);
    }

    // Curated, crystal-clear onboarding layout for Island 1
    if (state.islandIndex === 0) {
      const startY = 2;
      state.locoStart = { x: 0, y: startY, dir: 1 };
      // Clean background tracks
      for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
          grid[y][x].type = (x + y) % 2 === 0 ? 'curve' : 'straight';
          grid[y][x].rot = (x + y) % 4;
        }
      }
      // Main readable route: (0,2) -> (1,2) -> [click (2,2)!] -> (3,2) -> (4,2) -> (4,3) -> (4,4)
      grid[2][0] = { x: 0, y: 2, type: 'straight', rot: 1, car: null, locked: true, crossCount: 0, reboundsUsed: 0, smashed: false };
      grid[2][1] = { x: 1, y: 2, type: 'straight', rot: 1, car: { color: 'red', carType: 'hopper' }, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };
      // Rotated 90 deg off so 1 click connects the 3-of-a-kind!
      grid[2][2] = { x: 2, y: 2, type: 'straight', rot: 0, car: { color: 'red', carType: 'boxcar' }, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };
      grid[2][3] = { x: 3, y: 2, type: 'straight', rot: 1, car: { color: 'red', carType: 'hopper' }, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };
      grid[2][4] = { x: 4, y: 2, type: 'curve',    rot: 2, car: null, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };
      grid[3][4] = { x: 4, y: 3, type: 'straight', rot: 0, car: { color: 'blue', carType: 'hopper' }, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };
      grid[4][4] = { x: 4, y: 4, type: 'buffer',   rot: 2, car: null, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };

      // Optional bonus branch for players who want extra surplus tickets
      grid[3][3] = { x: 3, y: 3, type: 'curve',    rot: 0, car: { color: 'blue', carType: 'boxcar' }, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };
      grid[3][2] = { x: 2, y: 3, type: 'straight', rot: 1, car: { color: 'blue', carType: 'hopper' }, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };

      state.grid = grid;
      state.hand = [
        { type: 'straight', rot: 1 },
        { type: 'curve', rot: 2 },
        { type: 'cross', rot: 0 }
      ];
      state.selectedHandIndex = -1;
      state.maxActions = BASE_ACTIONS + state.extraActionsNext;
      state.actionsLeft = state.maxActions;
      state.extraActionsNext = 0;
      state.undoStack = [];
      state.emergencyUsed = false;
      state.phase = 'PLANNING';
      state.sim = null;
      return;
    }

    // Guarantee a valid 4-tile path starting from Locomotive at (0, 2) facing East
    const startY = 2;
    state.locoStart = { x: 0, y: startY, dir: 1 };
    grid[startY][0] = { x: 0, y: startY, type: 'straight', rot: 1, car: null, locked: true, crossCount: 0, reboundsUsed: 0, smashed: false };
    grid[startY][1] = { x: 1, y: startY, type: 'straight', rot: 1, car: null, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };
    grid[startY][2] = { x: 2, y: startY, type: 'cross', rot: 0, car: null, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };
    grid[startY][3] = { x: 3, y: startY, type: 'curve', rot: 2, car: null, locked: false, crossCount: 0, reboundsUsed: 0, smashed: false };

    // Collect non-start cells for special tiles & cars
    const coords = [];
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        if (x === 0 && y === startY) continue;
        coords.push({ x, y });
      }
    }
    const shuffled = shuffle(coords);
    let idx = 0;

    // Place Buffer Stops (avoid blocking immediate tile (1, startY))
    let placedBuffers = 0;
    while (placedBuffers < cfg.buffers && idx < shuffled.length) {
      const c = shuffled[idx++];
      if (c.x === 1 && c.y === startY) continue;
      grid[c.y][c.x].type = 'buffer';
      grid[c.y][c.x].rot = randInt(4);
      placedBuffers++;
    }

    // Place Boom Gates
    let placedGates = 0;
    while (placedGates < cfg.gates && idx < shuffled.length) {
      const c = shuffled[idx++];
      if (c.x === 1 && c.y === startY) continue;
      if (grid[c.y][c.x].type === 'buffer') continue;
      grid[c.y][c.x].type = 'gate';
      grid[c.y][c.x].rot = randInt(2); // 0 (N-S) or 1 (E-W)
      placedGates++;
    }

    // Place Locked Tile modifier on Island 6
    if (cfg.locked > 0) {
      for (const c of shuffle(coords)) {
        if (c.x > 1 && grid[c.y][c.x].type !== 'buffer') {
          grid[c.y][c.x].locked = true;
          break;
        }
      }
    }

    // Place Color-Coded Cars (bias towards at least one 3-of-a-kind set)
    const activeColors = TRAIN_COLORS.slice(0, cfg.colors);
    const carCells = shuffle(coords).filter(c => {
      const t = grid[c.y][c.x];
      return t.type !== 'buffer' && t.type !== 'gate';
    });

    const carList = [];
    // Ensure at least 3 of color 0 and 3 of color 1 for satisfying 3-of-a-kind plays
    for (let i = 0; i < 3 && carList.length < cfg.cars; i++) carList.push(activeColors[0].id);
    for (let i = 0; i < 3 && carList.length < cfg.cars; i++) carList.push(activeColors[1].id);
    while (carList.length < cfg.cars) {
      carList.push(activeColors[randInt(activeColors.length)].id);
    }

    const shuffledCarList = shuffle(carList);
    for (let i = 0; i < shuffledCarList.length && i < carCells.length; i++) {
      const c = carCells[i];
      grid[c.y][c.x].car = {
        color: shuffledCarList[i],
        carType: Math.random() < 0.45 ? 'boxcar' : 'hopper'
      };
    }

    state.grid = grid;
    state.hand = generateHand();
    state.selectedHandIndex = -1;
    state.maxActions = BASE_ACTIONS + state.extraActionsNext;
    state.actionsLeft = state.maxActions;
    state.extraActionsNext = 0;
    state.undoStack = [];
    state.emergencyUsed = false;
    state.phase = 'PLANNING';
    state.sim = null;
  }

  function cloneBoardSnapshot(state) {
    return {
      grid: state.grid.map(row => row.map(t => ({ ...t, car: t.car ? { ...t.car } : null }))),
      hand: state.hand.map(h => h ? { ...h } : null),
      actionsLeft: state.actionsLeft
    };
  }

  function hasValidFirstMove(state) {
    const { x, y, dir } = state.locoStart;
    const nx = x + DX[dir];
    const ny = y + DY[dir];
    if (nx < 0 || ny < 0 || nx >= GRID_SIZE || ny >= GRID_SIZE) return false;
    const nextTile = state.grid[ny][nx];
    const dirs = getTileDirs(nextTile);
    return dirs.includes(OPP[dir]);
  }

  function rotateTile(state, x, y, isEmergency = false) {
    if (state.phase !== 'PLANNING') return false;
    const tile = state.grid[y][x];
    if (tile.locked) return false;
    if (!isEmergency && state.actionsLeft <= 0) return false;

    state.undoStack.push(cloneBoardSnapshot(state));
    tile.rot = (tile.rot + 1) % 4;
    if (isEmergency) {
      state.emergencyUsed = true;
    } else {
      state.actionsLeft--;
    }
    return true;
  }

  function placeHandTile(state, x, y, handIdx) {
    if (state.phase !== 'PLANNING') return false;
    const tile = state.grid[y][x];
    const handTile = state.hand[handIdx];
    if (!handTile || tile.locked || state.actionsLeft <= 0) return false;

    state.undoStack.push(cloneBoardSnapshot(state));
    // Swap hand tile onto board (preserving any car on that tile if new tile isn't buffer/gate)
    const oldType = tile.type;
    const oldRot = tile.rot;
    tile.type = handTile.type;
    tile.rot = handTile.rot;
    state.hand[handIdx] = { type: oldType, rot: oldRot };
    state.selectedHandIndex = -1;
    state.actionsLeft--;
    return true;
  }

  function undo(state) {
    if (state.phase !== 'PLANNING' || state.undoStack.length === 0) return false;
    const snap = state.undoStack.pop();
    state.grid = snap.grid;
    state.hand = snap.hand;
    state.actionsLeft = snap.actionsLeft;
    state.selectedHandIndex = -1;
    return true;
  }

  function getCard(state, id) {
    return state.cards.find(c => c.id === id) || null;
  }

  function startSimulation(state) {
    if (state.phase !== 'PLANNING') return;
    state.phase = 'SIMULATING';
    state.selectedHandIndex = -1;

    // Reset per-run tile counters
    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        state.grid[y][x].crossCount = 0;
        state.grid[y][x].reboundsUsed = 0;
        state.grid[y][x].smashed = false;
      }
    }

    const unusedBonus = state.actionsLeft * 25;

    state.sim = {
      x: state.locoStart.x,
      y: state.locoStart.y,
      dir: state.locoStart.dir,
      prevX: state.locoStart.x,
      prevY: state.locoStart.y,
      progress: 0,
      stepCount: 0,
      maxSteps: 80,
      score: unusedBonus,
      unusedBonus,
      runMult: 1.0,
      chain: [],        // [{ color, carType }]
      chainColor: null,
      trail: [{ x: state.locoStart.x, y: state.locoStart.y }],
      wildcardsUsed: 0,
      nextCarMult: 1,
      straightStreak: 0,
      bankedMomentum: 0,
      finished: false,
      endReason: '',
      hitStopTimer: 0,
      popups: [],
      particles: [],
      triggeredCards: [] // card IDs to flash in UI
    };

    if (unusedBonus > 0) {
      state.sim.popups.push({
        x: state.locoStart.x, y: state.locoStart.y,
        text: `+${unusedBonus} Unused Actions`,
        color: '#ffd166', life: 1.2
      });
    }
  }

  function addPopup(sim, x, y, text, color = '#ffd166') {
    sim.popups.push({ x, y, text, color, life: 1.1 });
  }

  function addBurst(sim, x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 1.2 + Math.random() * 2.2;
      sim.particles.push({
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        life: 0.65 + Math.random() * 0.25
      });
    }
  }

  function stepSimulation(state) {
    const sim = state.sim;
    if (!sim || sim.finished) return;

    sim.triggeredCards = [];
    sim.stepCount++;
    if (sim.stepCount > sim.maxSteps) {
      finishSimulation(state, 'Express Loop Complete!');
      return;
    }

    const nx = sim.x + DX[sim.dir];
    const ny = sim.y + DY[sim.dir];

    // Check water boundary
    if (nx < 0 || ny < 0 || nx >= GRID_SIZE || ny >= GRID_SIZE) {
      SE.Audio.playCrash();
      addBurst(sim, sim.x, sim.y, '#2a9d8f', 16);
      addPopup(sim, sim.x, sim.y, 'SPLASH! Water', '#ff6b6b');
      finishSimulation(state, 'Splashed into the sea!');
      return;
    }

    const tile = state.grid[ny][nx];
    const entryDir = OPP[sim.dir];
    const dirs = getTileDirs(tile);

    // Check track connection
    if (!dirs.includes(entryDir)) {
      SE.Audio.playCrash();
      addBurst(sim, nx, ny, '#e63946', 14);
      addPopup(sim, nx, ny, 'DERAILED!', '#ff6b6b');
      finishSimulation(state, 'Derailed — disconnected track!');
      return;
    }

    // Move locomotive into (nx, ny)
    sim.prevX = sim.x;
    sim.prevY = sim.y;
    sim.x = nx;
    sim.y = ny;
    sim.trail.unshift({ x: nx, y: ny });
    if (sim.trail.length > 12) sim.trail.pop();

    let exitDir = sim.dir;

    // 1. Handle Buffer Stop (Event: OnBufferHit)
    if (tile.type === 'buffer') {
      const card = getCard(state, 'buffer_rebound');
      const maxRebounds = card ? (card.level > 1 ? 2 : 1) : 0;
      if (card && tile.reboundsUsed < maxRebounds) {
        tile.reboundsUsed++;
        exitDir = entryDir; // Reverse!
        const multGain = card.level > 1 ? 1.5 : 1.0;
        sim.runMult = +(sim.runMult + multGain).toFixed(2);
        sim.triggeredCards.push('buffer_rebound');
        SE.Audio.playRebound();
        addBurst(sim, nx, ny, '#ffd166', 12);
        addPopup(sim, nx, ny, `REBOUND! +${multGain}×`, '#06d6a0');
        sim.dir = exitDir;
        sim.straightStreak = 0;
        return;
      } else {
        SE.Audio.playClack();
        addPopup(sim, nx, ny, 'BUFFER STOP', '#ffd166');
        finishSimulation(state, 'Stopped cleanly at Buffer Stop.');
        return;
      }
    }

    // 2. Handle Boom Gate (Event: OnGatePassed)
    if (tile.type === 'gate' && !tile.smashed) {
      const card = getCard(state, 'gate_smasher');
      if (card) {
        tile.smashed = true;
        const pts = card.level > 1 ? 100 : 50;
        sim.score += pts;
        if (sim.chain.length > 0) {
          sim.chain.pop();
          if (sim.chain.length === 0) sim.chainColor = null;
        }
        sim.triggeredCards.push('gate_smasher');
        SE.Audio.playCardTrigger();
        addBurst(sim, nx, ny, '#ffb703', 14);
        addPopup(sim, nx, ny, `SMASH! +${pts}`, '#ffb703');
      } else {
        SE.Audio.playCrash();
        addBurst(sim, nx, ny, '#ffb703', 16);
        addPopup(sim, nx, ny, 'BOOM GATE!', '#ff6b6b');
        finishSimulation(state, 'Crashed into a closed Boom Gate!');
        return;
      }
    }

    // 3. Determine Exit Direction
    if (tile.type === 'straight' || tile.type === 'gate') {
      exitDir = sim.dir;
    } else if (tile.type === 'cross') {
      exitDir = sim.dir;
      tile.crossCount++;
      if (tile.crossCount >= 2) {
        const card = getCard(state, 'crossroad_overdrive');
        if (card) {
          sim.nextCarMult = card.level > 1 ? 3 : 2;
          sim.triggeredCards.push('crossroad_overdrive');
          SE.Audio.playCardTrigger();
          addPopup(sim, nx, ny, `OVERDRIVE ×${sim.nextCarMult}!`, '#06d6a0');
        }
      }
    } else if (tile.type === 'curve') {
      exitDir = dirs.find(d => d !== entryDir);
    } else if (tile.type === 'tee') {
      if (dirs.includes(sim.dir)) {
        exitDir = sim.dir;
      } else {
        const rightTurn = (sim.dir + 1) % 4;
        exitDir = dirs.includes(rightTurn) ? rightTurn : dirs.find(d => d !== entryDir);
      }
    }

    // 4. Express Momentum (Event: OnStraightMoved)
    if (exitDir === sim.dir) {
      sim.straightStreak++;
      const card = getCard(state, 'express_momentum');
      if (card && sim.straightStreak % 3 === 0) {
        const bank = card.level > 1 ? 70 : 40;
        sim.bankedMomentum += bank;
        sim.triggeredCards.push('express_momentum');
        SE.Audio.playCardTrigger();
        addPopup(sim, nx, ny, `MOMENTUM +${bank}`, '#38bdf8');
      }
    } else {
      sim.straightStreak = 0;
    }

    sim.dir = exitDir;

    // 5. Couple Car (Event: OnCarCoupled)
    if (tile.car) {
      const car = tile.car;
      tile.car = null;

      const boxcarCard = getCard(state, 'boxcar_freight');
      const wildCard = getCard(state, 'wildcard_chain');

      let basePts = 20;
      if (boxcarCard && car.carType === 'hopper') {
        basePts = 0;
      }

      // Chain matching
      let matched = false;
      if (sim.chain.length === 0 || car.color === sim.chainColor) {
        matched = true;
        if (sim.chain.length === 0) sim.chainColor = car.color;
      } else if (wildCard && sim.wildcardsUsed < (wildCard.level > 1 ? 2 : 1)) {
        matched = true;
        sim.wildcardsUsed++;
        sim.triggeredCards.push('wildcard_chain');
        addPopup(sim, nx, ny, 'WILDCARD!', '#c084fc');
      }

      if (!matched) {
        sim.chain = [];
        sim.chainColor = car.color;
      }

      sim.chain.push(car);
      const chainLen = sim.chain.length;
      const chainMult = chainLen === 1 ? 1 : chainLen === 2 ? 2 : chainLen === 3 ? 3 : 4;

      const carPts = (basePts + sim.bankedMomentum) * sim.nextCarMult * chainMult;
      sim.bankedMomentum = 0;
      sim.nextCarMult = 1;
      sim.score += carPts;

      const colorObj = TRAIN_COLORS.find(c => c.id === car.color);
      SE.Audio.playClank(chainLen);
      addBurst(sim, nx, ny, colorObj.hex, 8);
      addPopup(sim, nx, ny, `+${carPts}${chainMult > 1 ? ` (×${chainMult})` : ''}`, colorObj.hex);

      // Boxcar Freight Mult
      if (boxcarCard && car.carType === 'boxcar') {
        const mGain = boxcarCard.level > 1 ? 0.8 : 0.5;
        sim.runMult = +(sim.runMult + mGain).toFixed(2);
        sim.triggeredCards.push('boxcar_freight');
        addPopup(sim, nx, ny - 0.3, `BOXCAR +${mGain}×`, '#ffd166');
      }

      // 3-of-a-Kind Cash-In!
      if (sim.chain.length >= 3) {
        sim.score += 100;
        sim.chain = [];
        sim.chainColor = null;
        sim.hitStopTimer = 0.22;
        SE.Audio.playPop();
        addBurst(sim, nx, ny, '#ffd166', 22);
        addPopup(sim, nx, ny - 0.35, '3-OF-A-KIND! +100', '#06d6a0');
      }
    }
  }

  function finishSimulation(state, reason) {
    const sim = state.sim;
    sim.finished = true;
    sim.endReason = reason;

    const cfg = ISLANDS[state.islandIndex];
    const finalScore = Math.round(sim.score * sim.runMult);
    const cleared = finalScore >= cfg.quota;

    let clearTickets = 0;
    let surplusTickets = 0;
    if (cleared) {
      clearTickets = 3;
      const surplus = Math.max(0, finalScore - cfg.quota);
      surplusTickets = Math.min(SURPLUS_TICKET_CAP, Math.floor(surplus / 100));
      state.tickets += clearTickets + surplusTickets;
      SE.Audio.playVictory();
    }

    state.lastTally = {
      reason,
      baseScore: sim.score,
      unusedBonus: sim.unusedBonus,
      runMult: sim.runMult,
      finalScore,
      quota: cfg.quota,
      cleared,
      clearTickets,
      surplusTickets,
      isLastIsland: state.islandIndex >= ISLANDS.length - 1
    };
  }

  function openShop(state) {
    state.phase = 'SHOP';
    state.rerollCost = 2;
    state.draftPicked = false;
    rollDraftOptions(state);
  }

  function rollDraftOptions(state) {
    const ownedIds = new Set(state.cards.map(c => c.id));
    const available = SKILL_CARDS.filter(c => !ownedIds.has(c.id));
    const pool = available.length >= 3 ? available : SKILL_CARDS;
    state.draftOptions = shuffle(pool).slice(0, 3);
  }

  function pickDraftCard(state, cardId) {
    if (state.draftPicked) return false;
    if (state.cards.length >= MAX_CARDS) return false;
    if (state.cards.some(c => c.id === cardId)) return false;
    state.cards.push({ id: cardId, level: 1 });
    state.draftPicked = true;
    return true;
  }

  function rerollDraft(state) {
    if (state.tickets < state.rerollCost || state.draftPicked) return false;
    state.tickets -= state.rerollCost;
    state.rerollCost = Math.min(4, state.rerollCost + 1);
    rollDraftOptions(state);
    return true;
  }

  function buyExtraAction(state) {
    if (state.tickets < 2) return false;
    state.tickets -= 2;
    state.extraActionsNext++;
    return true;
  }

  function upgradeCard(state, cardId) {
    const card = getCard(state, cardId);
    if (!card || card.level >= 2 || state.tickets < 4) return false;
    state.tickets -= 4;
    card.level = 2;
    return true;
  }

  function sellCard(state, cardId) {
    const idx = state.cards.findIndex(c => c.id === cardId);
    if (idx === -1) return false;
    state.cards.splice(idx, 1);
    state.tickets += 2;
    return true;
  }

  function previewPath(state) {
    const cfg = ISLANDS[state.islandIndex];
    // Clone grid for deterministic dry-run
    const grid = state.grid.map(row =>
      row.map(t => ({
        ...t,
        car: t.car ? { ...t.car } : null,
        crossCount: 0,
        reboundsUsed: 0,
        smashed: false
      }))
    );

    let x = state.locoStart.x;
    let y = state.locoStart.y;
    let dir = state.locoStart.dir;
    const unusedBonus = state.actionsLeft * 25;
    let score = unusedBonus;
    let runMult = 1.0;
    let chain = [];
    let chainColor = null;
    let wildcardsUsed = 0;
    let nextCarMult = 1;
    let straightStreak = 0;
    let bankedMomentum = 0;

    const points = [{ x, y }];
    const visitedKeys = new Set([`${x},${y}`]);
    const pickups = [];
    let endTile = { x, y, type: 'safe', reason: 'Ready' };

    for (let step = 0; step < 80; step++) {
      const nx = x + DX[dir];
      const ny = y + DY[dir];

      if (nx < 0 || ny < 0 || nx >= GRID_SIZE || ny >= GRID_SIZE) {
        endTile = { x, y, type: 'crash', reason: 'Water Splash' };
        break;
      }

      const tile = grid[ny][nx];
      const entryDir = OPP[dir];
      const dirs = getTileDirs(tile);

      if (!dirs.includes(entryDir)) {
        endTile = { x: nx, y: ny, type: 'crash', reason: 'Disconnected Track' };
        break;
      }

      x = nx;
      y = ny;
      points.push({ x, y });
      visitedKeys.add(`${x},${y}`);

      let exitDir = dir;

      if (tile.type === 'buffer') {
        const card = getCard(state, 'buffer_rebound');
        const maxRebounds = card ? (card.level > 1 ? 2 : 1) : 0;
        if (card && tile.reboundsUsed < maxRebounds) {
          tile.reboundsUsed++;
          exitDir = entryDir;
          runMult = +(runMult + (card.level > 1 ? 1.5 : 1.0)).toFixed(2);
          dir = exitDir;
          straightStreak = 0;
          continue;
        } else {
          endTile = { x, y, type: 'safe', reason: 'Buffer Stop' };
          break;
        }
      }

      if (tile.type === 'gate' && !tile.smashed) {
        const card = getCard(state, 'gate_smasher');
        if (card) {
          tile.smashed = true;
          score += card.level > 1 ? 100 : 50;
          if (chain.length > 0) {
            chain.pop();
            if (chain.length === 0) chainColor = null;
          }
        } else {
          endTile = { x, y, type: 'crash', reason: 'Boom Gate' };
          break;
        }
      }

      if (tile.type === 'straight' || tile.type === 'gate') {
        exitDir = dir;
      } else if (tile.type === 'cross') {
        exitDir = dir;
        tile.crossCount++;
        if (tile.crossCount >= 2) {
          const card = getCard(state, 'crossroad_overdrive');
          if (card) nextCarMult = card.level > 1 ? 3 : 2;
        }
      } else if (tile.type === 'curve') {
        exitDir = dirs.find(d => d !== entryDir);
      } else if (tile.type === 'tee') {
        if (dirs.includes(dir)) {
          exitDir = dir;
        } else {
          const rightTurn = (dir + 1) % 4;
          exitDir = dirs.includes(rightTurn) ? rightTurn : dirs.find(d => d !== entryDir);
        }
      }

      if (exitDir === dir) {
        straightStreak++;
        const card = getCard(state, 'express_momentum');
        if (card && straightStreak % 3 === 0) {
          bankedMomentum += card.level > 1 ? 70 : 40;
        }
      } else {
        straightStreak = 0;
      }

      dir = exitDir;

      if (tile.car) {
        const car = tile.car;
        tile.car = null;

        const boxcarCard = getCard(state, 'boxcar_freight');
        const wildCard = getCard(state, 'wildcard_chain');

        let basePts = (boxcarCard && car.carType === 'hopper') ? 0 : 20;
        let matched = false;
        if (chain.length === 0 || car.color === chainColor) {
          matched = true;
          if (chain.length === 0) chainColor = car.color;
        } else if (wildCard && wildcardsUsed < (wildCard.level > 1 ? 2 : 1)) {
          matched = true;
          wildcardsUsed++;
        }

        if (!matched) {
          chain = [];
          chainColor = car.color;
        }

        chain.push(car);
        const chainLen = chain.length;
        const chainMult = chainLen === 1 ? 1 : chainLen === 2 ? 2 : chainLen === 3 ? 3 : 4;
        const carPts = (basePts + bankedMomentum) * nextCarMult * chainMult;
        bankedMomentum = 0;
        nextCarMult = 1;
        score += carPts;

        if (boxcarCard && car.carType === 'boxcar') {
          runMult = +(runMult + (boxcarCard.level > 1 ? 0.8 : 0.5)).toFixed(2);
        }

        let isCashIn = false;
        if (chain.length >= 3) {
          score += 100;
          chain = [];
          chainColor = null;
          isCashIn = true;
        }

        pickups.push({
          x, y,
          order: pickups.length + 1,
          color: car.color,
          carType: car.carType,
          pts: carPts,
          chainMult,
          isCashIn
        });
      }
    }

    const finalScore = Math.round(score * runMult);
    return {
      points,
      visitedKeys,
      pickups,
      endTile,
      baseScore: score,
      unusedBonus,
      runMult,
      finalScore,
      quota: cfg.quota,
      clearsQuota: finalScore >= cfg.quota
    };
  }

  return {
    createGameState,
    generateIsland,
    getTileDirs,
    hasValidFirstMove,
    previewPath,
    rotateTile,
    placeHandTile,
    undo,
    startSimulation,
    stepSimulation,
    openShop,
    pickDraftCard,
    rerollDraft,
    buyExtraAction,
    upgradeCard,
    sellCard
  };
})();
