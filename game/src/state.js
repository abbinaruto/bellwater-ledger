// Bellwater Ledger — game state and the seeded dice. Everything random in the
// lake flows through one mulberry32 stream so a ?seed= link (and every
// screenshot scene) replays the same morning, cast for cast.

import { SPECIES, SPOTS, BAITS } from './data.js';

export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// A fresh ledger: day one, dawn, a twig rod, a pocket of crumbs and worms,
// and the Reed Shallows open. The rest of the lake must be earned.
export function newGame(seed) {
  const rng = makeRng(seed);
  const state = {
    rng,
    seed,
    day: 1,
    clock: 6 * 60 + 10,          // minutes since midnight; the dawn bell just tolled
    weather: 'clear',
    weatherUntil: 6 * 60 + 10 + 180,
    coins: 35,
    catches: 0,
    dayCatches: 0,
    dayValue: 0,
    totalValue: 0,
    xp: 0,
    level: 1,
    spotId: 'shallows',
    unlockedSpots: ['shallows'],
    rodId: 'twig',
    ownedRods: ['twig'],
    lineId: 'twine',
    ownedLines: ['twine'],
    baitId: 'worm',
    baitStock: { crumb: 12, worm: 10, spinner: 0, glowworm: 0, crab: 0 },
    log: {},                     // speciesId -> { count, bestCm, totalValue }
    quests: [],
    phase: 'idle',               // idle | charging | flying | waiting | bite | fighting | caught
    panel: null,                 // null | 'shop' | 'ledger' | 'quests'
    message: 'Hold to charge a cast, release to throw. The dawn bell is ringing.',
    messageAt: 0,
    lastCatch: null,
    bellFlash: 0,
    muted: false,
    cast: null,                  // live cast/fight object, see fishing.js
    shadows: [],                 // fish silhouettes cruising under the surface
    particles: [],
    time: 0,                     // seconds since boot, for animation
  };
  state.quests = rollQuests(state);
  seedShadows(state);
  return state;
}

export function spotOf(state) {
  return SPOTS.find((s) => s.id === state.spotId);
}

// The contract board: three orders a day from the village kitchens. Catch a
// named species, land a rarity, or bring in a day's worth of fish.
export function rollQuests(state) {
  const rng = state.rng;
  const pool = SPECIES.filter((s) => s.spots.some((id) => state.unlockedSpots.includes(id)));
  const quests = [];
  const used = new Set();
  for (let i = 0; i < 3; i++) {
    const kind = i === 2 ? 'value' : (rng() < 0.65 ? 'species' : 'rarity');
    if (kind === 'species' && pool.length) {
      let sp = pool[Math.floor(rng() * pool.length)];
      let guard = 0;
      while (used.has(sp.id) && guard++ < 8) sp = pool[Math.floor(rng() * pool.length)];
      used.add(sp.id);
      const need = sp.rarity >= 2 ? 1 : 2 + Math.floor(rng() * 2);
      quests.push({
        kind, speciesId: sp.id, need, have: 0, done: false,
        label: `Catch ${need} × ${sp.name}`,
        reward: Math.round(sp.value * need * 0.9) + 15,
      });
    } else if (kind === 'rarity') {
      const rarity = 1 + Math.floor(rng() * 2);
      quests.push({
        kind, rarity, need: 1, have: 0, done: false,
        label: `Land a ${['', 'Uncommon', 'Rare'][rarity]} fish or better`,
        reward: 40 + rarity * 35,
      });
    } else {
      const need = 90 + Math.floor(rng() * 8) * 25;
      quests.push({
        kind, need, have: 0, done: false,
        label: `Bring in ${need} coins of fish today`,
        reward: Math.round(need * 0.35),
      });
    }
  }
  return quests;
}

// Ambient silhouettes so the water is never empty: each shadow is a species
// that lives at this spot, cruising at its own depth. They are the same fish
// the bite system draws from, so what you see is honestly what is down there.
export function seedShadows(state) {
  const rng = state.rng;
  const locals = SPECIES.filter((s) => s.spots.includes(state.spotId));
  state.shadows = [];
  for (let i = 0; i < 9; i++) {
    const sp = locals[Math.floor(rng() * locals.length)] || SPECIES[0];
    state.shadows.push({
      speciesId: sp.id,
      x: 0.34 + rng() * 0.62,            // fraction of canvas width
      depth: clamp(sp.depth + (rng() - 0.5) * 0.16, 0.08, 0.96),
      dir: rng() < 0.5 ? -1 : 1,
      speed: 0.008 + rng() * 0.02,
      scale: 0.5 + rng() * 0.9,
      wobble: rng() * Math.PI * 2,
    });
  }
}

// Record a landed fish in the ledger, pay its value, feed the quests and the
// level. Returns the catch card data the UI shows.
export function recordCatch(state, species, sizeCm) {
  const sizeFrac = (sizeCm - species.size[0]) / Math.max(1, species.size[1] - species.size[0]);
  const value = Math.round(species.value * (0.55 + sizeFrac * 1.15));
  const weightKg = Math.max(0.05, (sizeCm / 100) ** 3 * 9.5 * species.shape);
  const entry = state.log[species.id] || { count: 0, bestCm: 0, totalValue: 0 };
  const isNew = entry.count === 0;
  const isBest = sizeCm > entry.bestCm;
  entry.count += 1;
  entry.bestCm = Math.max(entry.bestCm, sizeCm);
  entry.totalValue += value;
  state.log[species.id] = entry;

  state.catches += 1;
  state.dayCatches += 1;
  state.dayValue += value;
  state.totalValue += value;
  state.coins += value;
  const xpGain = 6 + species.rarity * 9 + Math.round(sizeFrac * 8);
  state.xp += xpGain;
  let levelled = false;
  while (state.xp >= state.level * 90) {
    state.xp -= state.level * 90;
    state.level += 1;
    levelled = true;
  }

  const finished = [];
  for (const q of state.quests) {
    if (q.done) continue;
    if (q.kind === 'species' && q.speciesId === species.id) q.have += 1;
    if (q.kind === 'rarity' && species.rarity >= q.rarity) q.have += 1;
    if (q.kind === 'value') q.have = state.dayValue;
    if (q.have >= q.need) {
      q.done = true;
      state.coins += q.reward;
      finished.push(q);
    }
  }

  return { species, sizeCm, value, weightKg, isNew, isBest, xpGain, levelled, finished };
}

// Sleep at the dock: a new day, new weather, a fresh contract board, and the
// dawn bell. Bait stock and the ledger carry over; the day's tally resets.
export function nextDay(state) {
  state.day += 1;
  state.clock = 6 * 60 + 5;
  state.dayCatches = 0;
  state.dayValue = 0;
  state.weather = pickWeather(state);
  state.weatherUntil = state.clock + 150 + state.rng() * 150;
  state.quests = rollQuests(state);
  state.phase = 'idle';
  state.cast = null;
  state.panel = null;
  state.bellFlash = 1;
  seedShadows(state);
  state.message = `Day ${state.day}. The drowned bell tolls under the water.`;
}

export function pickWeather(state) {
  const r = state.rng();
  if (r < 0.42) return 'clear';
  if (r < 0.66) return 'rain';
  if (r < 0.84) return 'wind';
  return 'fog';
}

export function clockLabel(state) {
  const h = Math.floor(state.clock / 60) % 24;
  const m = Math.floor(state.clock % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function baitName(id) {
  const b = BAITS.find((x) => x.id === id);
  return b ? b.name : id;
}
