// Bellwater Ledger — boot, input, and the frame loop. Mouse and Space are the
// same verb all game long: hold to charge, release to cast, tap to strike,
// hold to reel, release to survive the surge. Panels and tabs are clicks;
// B / L / Q open shop, ledger and contracts; 1–4 travel; Tab cycles bait.

import { RODS, LINES, BAITS, SPOTS, speciesById } from './data.js';
import { newGame, nextDay, seedShadows } from './state.js';
import {
  W, H, WATER_Y, startCharge, releaseCast, strike,
  updateFishing, updateWorld, travelTo, splash,
} from './fishing.js';
import { drawScene } from './render.js';
import { drawUI } from './ui.js';
import { ensureAudio, playEvent, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
canvas.width = W;
canvas.height = H;

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261214;
const state = newGame(seed);
let buttons = [];
let held = false;
let lastStatus = '';

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * W,
    y: (event.clientY - rect.top) / rect.height * H,
  };
}

function press() {
  ensureAudio(state);
  if (state.panel) return;
  if (state.phase === 'idle') startCharge(state);
  else if (state.phase === 'bite' || state.phase === 'waiting') strike(state, []);
  else if (state.phase === 'caught') dismissCatch();
  held = true;
}
function release() {
  const events = [];
  if (state.phase === 'charging') releaseCast(state, events);
  events.forEach(playEvent);
  held = false;
}
function dismissCatch() {
  state.phase = 'idle';
  state.cast = null;
  state.message = 'The ledger grows. Cast again — the bell hours will not wait.';
}

canvas.addEventListener('pointerdown', (event) => {
  ensureAudio(state);
  const p = canvasPoint(event);
  const hit = [...buttons].reverse().find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) {
    runAction(hit.action, hit.data);
    return;
  }
  press();
});
addEventListener('pointerup', release);

addEventListener('keydown', (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    press();
  } else if (key === 'b') togglePanel('shop');
  else if (key === 'l') togglePanel('ledger');
  else if (key === 'q') togglePanel('quests');
  else if (key === 'escape') state.panel = null;
  else if (key === 'tab') {
    event.preventDefault();
    cycleBait();
  } else if (key === 'm') {
    state.muted = !state.muted;
    setMuted(state);
    state.message = state.muted ? 'Sound off. The lake keeps its own counsel.' : 'Sound on.';
  } else if (['1', '2', '3', '4'].includes(key)) {
    const spot = SPOTS[Number(key) - 1];
    if (state.unlockedSpots.includes(spot.id)) travelTo(state, spot.id, []);
    else state.message = `${spot.name} is not open yet — see the shop (B).`;
  }
});
addEventListener('keyup', (event) => {
  if (event.key === ' ' || event.key === 'Enter') release();
});

function togglePanel(name) {
  ensureAudio(state);
  state.panel = state.panel === name ? null : name;
}
function cycleBait() {
  const stocked = BAITS.filter((b) => (state.baitStock[b.id] || 0) > 0);
  if (!stocked.length) {
    state.message = 'No bait at all — the shop (B) sells five at a time.';
    return;
  }
  const idx = stocked.findIndex((b) => b.id === state.baitId);
  state.baitId = stocked[(idx + 1) % stocked.length].id;
  state.message = `Bait: ${stocked[(idx + 1) % stocked.length].name}.`;
}

function runAction(action, data) {
  ensureAudio(state);
  const events = [];
  if (action === 'panel') state.panel = data;
  else if (action === 'travel') {
    state.panel = null;
    travelTo(state, data, events);
    const spot = SPOTS.find((s) => s.id === data);
    state.message = `${spot.name}. ${spot.tagline}`;
  } else if (action === 'bait') {
    state.baitId = data;
  } else if (action === 'dismiss-catch') dismissCatch();
  else if (action === 'sleep') {
    nextDay(state);
    events.push('bell');
  } else if (action === 'buy-rod') {
    const rod = RODS.find((r) => r.id === data);
    if (!state.ownedRods.includes(rod.id)) {
      if (state.coins < rod.cost) return;
      state.coins -= rod.cost;
      state.ownedRods.push(rod.id);
      events.push('buy');
    }
    state.rodId = rod.id;
    state.message = `${rod.name} in hand. ${rod.tagline}`;
  } else if (action === 'buy-line') {
    const line = LINES.find((l) => l.id === data);
    if (!state.ownedLines.includes(line.id)) {
      if (state.coins < line.cost) return;
      state.coins -= line.cost;
      state.ownedLines.push(line.id);
      events.push('buy');
    }
    state.lineId = line.id;
    state.message = `${line.name} spooled on.`;
  } else if (action === 'buy-bait') {
    const bait = BAITS.find((b) => b.id === data);
    if (state.coins < bait.cost * 5) return;
    state.coins -= bait.cost * 5;
    state.baitStock[bait.id] = (state.baitStock[bait.id] || 0) + 5;
    state.baitId = bait.id;
    events.push('buy');
  } else if (action === 'buy-spot') {
    const spot = SPOTS.find((s) => s.id === data);
    if (state.coins < spot.unlockCost || state.level < spot.unlockLevel) return;
    state.coins -= spot.unlockCost;
    state.unlockedSpots.push(spot.id);
    state.panel = null;
    travelTo(state, spot.id, events);
    state.message = `${spot.name} is open. ${spot.tagline}`;
    events.push('quest');
  }
  events.forEach(playEvent);
}

// ---- Screenshot scenes -------------------------------------------------
// ?shot=cover|shop|ledger|night stages a real mid-game moment from the same
// state the player reaches: a dusk fight at the chapel, the shop shelf, the
// ledger filling up, a moonlit bite in the Deep. Frozen at one instant so
// the render is the game's own code, exactly as a player would see it.
function stageShot(name) {
  state.time = 14.2;
  const give = (id, count, bestCm) => {
    const sp = speciesById(id);
    state.log[id] = { count, bestCm, totalValue: Math.round(sp.value * count * 1.1) };
  };
  if (name === 'cover') {
    state.spotId = 'chapel';
    state.unlockedSpots = ['shallows', 'chapel', 'millrace'];
    state.clock = 18 * 60 + 24;
    state.weather = 'clear';
    state.day = 3;
    state.coins = 486;
    state.catches = 14;
    state.dayCatches = 5;
    state.dayValue = 214;
    state.totalValue = 1180;
    state.level = 4;
    state.xp = 210;
    state.rodId = 'carbon';
    state.ownedRods = ['twig', 'ash', 'carbon'];
    state.lineId = 'braid';
    state.ownedLines = ['twine', 'silk', 'braid'];
    state.baitId = 'glowworm';
    state.baitStock = { crumb: 8, worm: 6, spinner: 4, glowworm: 5, crab: 2 };
    give('perch', 4, 28); give('bream', 3, 41); give('pike', 2, 78);
    give('koi', 1, 49); give('rudd', 3, 33); give('minnow', 5, 15);
    state.quests = [
      { kind: 'species', speciesId: 'pike', need: 1, have: 1, done: true, label: 'Catch 1 × Chapel Pike', reward: 64 },
      { kind: 'rarity', rarity: 2, need: 1, have: 0, done: false, label: 'Land a Rare fish or better', reward: 110 },
      { kind: 'value', need: 300, have: 214, done: false, label: 'Bring in 300 coins of fish today', reward: 105 },
    ];
    seedShadows(state);
    state.phase = 'fighting';
    state.cast = {
      species: speciesById('wraith'), sizeCm: 84, distance: 13.6, distanceM: 31,
      tension: 63, stamina: 58, surgePhase: 'telegraph', surgeT: 0.5,
      fishX: 852, fishY: WATER_Y + 58, bobberX: 980, bobberY: WATER_Y,
      runDir: 1, fightT: 6.4, power: 0.82,
    };
    state.message = 'The dusk bell tolls — and something pale takes the glowworm.';
    splash(state, 852, WATER_Y, 16);
  } else if (name === 'shop') {
    state.spotId = 'millrace';
    state.unlockedSpots = ['shallows', 'chapel', 'millrace'];
    state.clock = 10 * 60 + 40;
    state.weather = 'rain';
    state.day = 2;
    state.coins = 624;
    state.catches = 11;
    state.dayCatches = 4;
    state.dayValue = 168;
    state.totalValue = 742;
    state.level = 3;
    state.xp = 120;
    state.rodId = 'ash';
    state.ownedRods = ['twig', 'ash'];
    state.lineId = 'silk';
    state.ownedLines = ['twine', 'silk'];
    state.baitStock = { crumb: 6, worm: 9, spinner: 3, glowworm: 0, crab: 0 };
    give('trout', 3, 44); give('perch', 4, 27); give('dace', 2, 21);
    state.panel = 'shop';
    state.message = 'Rain on the millrace. Trout weather.';
    seedShadows(state);
  } else if (name === 'ledger') {
    state.spotId = 'chapel';
    state.unlockedSpots = ['shallows', 'chapel', 'millrace', 'deep'];
    state.clock = 17 * 60 + 52;
    state.weather = 'fog';
    state.day = 5;
    state.coins = 918;
    state.catches = 37;
    state.dayCatches = 7;
    state.dayValue = 342;
    state.totalValue = 2964;
    state.level = 6;
    state.xp = 300;
    give('minnow', 6, 15); give('perch', 7, 29); give('dace', 4, 23);
    give('bream', 5, 43); give('trout', 4, 47); give('pike', 3, 88);
    give('catfish', 2, 79); give('koi', 2, 55); give('eel', 1, 64);
    give('rudd', 5, 35); give('gudgeon', 3, 17); give('salmon', 1, 82);
    state.panel = 'ledger';
    state.message = 'Fog over the chapel. The ledger fills, page by page.';
    seedShadows(state);
  } else if (name === 'night') {
    state.spotId = 'deep';
    state.unlockedSpots = ['shallows', 'chapel', 'millrace', 'deep'];
    state.clock = 22 * 60 + 36;
    state.weather = 'clear';
    state.day = 4;
    state.coins = 733;
    state.catches = 23;
    state.dayCatches = 6;
    state.dayValue = 268;
    state.totalValue = 1876;
    state.level = 5;
    state.xp = 180;
    state.rodId = 'carbon';
    state.ownedRods = ['twig', 'ash', 'carbon'];
    state.lineId = 'braid';
    state.ownedLines = ['twine', 'silk', 'braid'];
    state.baitId = 'glowworm';
    state.baitStock = { crumb: 4, worm: 5, spinner: 2, glowworm: 6, crab: 3 };
    give('moonfish', 1, 41); give('eel', 2, 66); give('catfish', 3, 81);
    state.quests = [
      { kind: 'species', speciesId: 'moonfish', need: 1, have: 0, done: false, label: 'Catch 1 × Moonfin', reward: 114 },
      { kind: 'value', need: 350, have: 268, done: false, label: 'Bring in 350 coins of fish today', reward: 122 },
      { kind: 'rarity', rarity: 2, need: 1, have: 1, done: true, label: 'Land a Rare fish or better', reward: 110 },
    ];
    seedShadows(state);
    state.phase = 'bite';
    state.cast = {
      species: speciesById('moonfish'), bobberX: 906, bobberY: WATER_Y,
      dip: 2.2, approach: 1, biteLeft: 0.8, power: 0.74, distanceM: 28,
    };
    state.message = 'BITE! Strike now — click or Space!';
    splash(state, 906, WATER_Y, 12);
  }
}

const shot = params.get('shot');
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    const events = [];
    updateWorld(state, dt, events);
    if (!state.panel) updateFishing(state, dt, held && state.phase === 'fighting', events);
    events.forEach(playEvent);
  }
  drawScene(ctx, state);
  buttons = drawUI(ctx, state);
  if (state.message !== lastStatus) {
    lastStatus = state.message;
    status.textContent = state.message;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
