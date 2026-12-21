window.SE = window.SE || {};

SE.DIRS = { N: 0, E: 1, S: 2, W: 3 };
SE.DX = [0, 1, 0, -1];
SE.DY = [-1, 0, 1, 0];
SE.OPP = [2, 3, 0, 1];

SE.GRID_SIZE = 5;
SE.BASE_ACTIONS = 6;
SE.MAX_CARDS = 5;
SE.SURPLUS_TICKET_CAP = 5;

SE.TRAIN_COLORS = [
  { id: 'red',    name: 'Crimson',  hex: '#e63946', dark: '#9b1d28' },
  { id: 'blue',   name: 'Cobalt',   hex: '#219ebc', dark: '#126782' },
  { id: 'yellow', name: 'Amber',    hex: '#ffb703', dark: '#b57b00' },
  { id: 'green',  name: 'Emerald',  hex: '#2a9d8f', dark: '#1b6b61' },
  { id: 'purple', name: 'Violet',   hex: '#8338ec', dark: '#541da8' },
  { id: 'orange', name: 'Tangerine',hex: '#fb8500', dark: '#b35c00' }
];

SE.TILE_TYPES = {
  straight: { id: 'straight', label: 'Straight',   baseDirs: [0, 2] },       // N-S
  curve:    { id: 'curve',    label: 'Curve',      baseDirs: [0, 1] },       // N-E
  tee:      { id: 'tee',      label: 'T-Switch',   baseDirs: [0, 1, 2] },    // N-E-S
  cross:    { id: 'cross',    label: '4-Way',      baseDirs: [0, 1, 2, 3] }, // N-E-S-W
  buffer:   { id: 'buffer',   label: 'Buffer',     baseDirs: [2] },          // Open S, stop N
  gate:     { id: 'gate',     label: 'Boom Gate',  baseDirs: [0, 2] }        // N-S with gate
};

SE.ISLANDS = [
  { num: 1, quota: 300,  colors: 3, cars: 7,  gates: 0, buffers: 2, locked: 0, beat: 'Intro — 3-of-a-Kind Cash-In' },
  { num: 2, quota: 650,  colors: 3, cars: 8,  gates: 1, buffers: 2, locked: 0, beat: '1st Skill Card & Boom Gates' },
  { num: 3, quota: 1200, colors: 4, cars: 9,  gates: 2, buffers: 2, locked: 0, beat: 'Synergy Check — 4 Colors' },
  { num: 4, quota: 2200, colors: 5, cars: 10, gates: 3, buffers: 3, locked: 0, beat: 'Denser Gates & Buffer Stops' },
  { num: 5, quota: 4000, colors: 5, cars: 11, gates: 3, buffers: 3, locked: 0, beat: 'Engine Online — Tighter Routing' },
  { num: 6, quota: 7000, colors: 6, cars: 12, gates: 4, buffers: 3, locked: 1, beat: 'Boss Archipelago + Locked Tile' }
];

SE.SKILL_CARDS = [
  {
    id: 'buffer_rebound',
    name: 'Buffer Rebound',
    icon: '🛑',
    hook: 'Buffer Stops',
    desc: (lvl) => lvl > 1
      ? 'Hitting a Buffer Stop reverses your train (2×/stop) and grants +1.5× Mult.'
      : 'Hitting a Buffer Stop reverses your train (1×/stop) and grants +1× Mult.'
  },
  {
    id: 'gate_smasher',
    name: 'Gate Smasher',
    icon: '🚧',
    hook: 'Boom Gates',
    desc: (lvl) => lvl > 1
      ? 'Smash closed Boom Gates for +100 pts each, but drop your last coupled car.'
      : 'Smash closed Boom Gates for +50 pts each, but drop your last coupled car.'
  },
  {
    id: 'boxcar_freight',
    name: 'Boxcar Freight',
    icon: '🚃',
    hook: 'Ribbed Boxcars',
    desc: (lvl) => lvl > 1
      ? 'Each Ribbed Boxcar adds +0.8× Mult to final score, but Open Hoppers give 0 base pts.'
      : 'Each Ribbed Boxcar adds +0.5× Mult to final score, but Open Hoppers give 0 base pts.'
  },
  {
    id: 'wildcard_chain',
    name: 'Wildcard Chain',
    icon: '⛓️',
    hook: 'Chain Links',
    desc: (lvl) => lvl > 1
      ? 'First 2 mismatched cars coupled in a run act as Wildcards instead of breaking chain.'
      : 'First mismatched car coupled in a run acts as a Wildcard instead of breaking chain.'
  },
  {
    id: 'crossroad_overdrive',
    name: 'Crossroad Overdrive',
    icon: '✚',
    hook: '4-Way Switches',
    desc: (lvl) => lvl > 1
      ? 'Crossing a 4-Way Intersection a 2nd time triples (×3) the next car coupled.'
      : 'Crossing a 4-Way Intersection a 2nd time doubles (×2) the next car coupled.'
  },
  {
    id: 'express_momentum',
    name: 'Express Momentum',
    icon: '⚡',
    hook: 'Locomotive',
    desc: (lvl) => lvl > 1
      ? 'Every 3 straight tiles in a row banks +70 pts into the next car coupled.'
      : 'Every 3 straight tiles in a row banks +40 pts into the next car coupled.'
  }
];
