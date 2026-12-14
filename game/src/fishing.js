// Bellwater Ledger — the fishing itself: charge and throw the cast, read the
// nibbles, strike inside the bite window, then fight the fish on tension.
// The fight is the heart of it: reel to gain line, ease off when the fish
// surges, and never let the tension needle bury itself or the line snaps.

import { SPECIES, RODS, LINES, weatherById, phaseOf } from './data.js';
import { clamp, recordCatch, pickWeather, seedShadows } from './state.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 442;          // the surface line everything hangs from
export const ANGLER_X = 252;
export const ROD_TIP = { x: 356, y: 292 };

const rodOf = (state) => RODS.find((r) => r.id === state.rodId);
const lineOf = (state) => LINES.find((l) => l.id === state.lineId);

// Which fish answers this cast? Weighted by rarity, then bent by everything
// the player chose: the spot, the hour, the weather, the bait on the hook,
// and how far (how deep) the cast landed. The bell hours stir the rare ones.
export function pickSpecies(state, castDepth) {
  const phase = phaseOf(state.clock / 60);
  const weather = weatherById(state.weather);
  const bellHour = phase === 'dawn' || phase === 'dusk';
  const weights = [];
  let total = 0;
  for (const sp of SPECIES) {
    if (!sp.spots.includes(state.spotId)) continue;
    let w = [100, 46, 17, 5.5, 1.4][sp.rarity];
    if (sp.time !== 'any') w *= sp.time === phase ? 2.4 : 0.32;
    if (sp.weather !== 'any') w *= sp.weather === state.weather ? 2.1 : 0.55;
    if (sp.bait === state.baitId) w *= 2.5;
    const depthGap = Math.abs(sp.depth - castDepth);
    w *= Math.max(0.12, 1 - depthGap * 1.25);
    if (sp.rarity >= 2) w *= weather.rare * (bellHour ? 1.8 : 1);
    weights.push([sp, w]);
    total += w;
  }
  let roll = state.rng() * total;
  for (const [sp, w] of weights) {
    roll -= w;
    if (roll <= 0) return sp;
  }
  return weights[weights.length - 1][0];
}

// Hold to charge: the power needle sweeps up and, if you hold too long, back
// down again — a full-power cast is a timing skill, not a longer hold.
export function startCharge(state) {
  if (state.phase !== 'idle' || state.panel) return;
  if ((state.baitStock[state.baitId] || 0) <= 0) {
    state.message = 'Out of that bait — open the shop (B) or switch bait with Tab.';
    return;
  }
  state.phase = 'charging';
  state.cast = { power: 0, dir: 1 };
}

export function releaseCast(state, events) {
  if (state.phase !== 'charging') return;
  const rod = rodOf(state);
  const weather = weatherById(state.weather);
  const power = state.cast.power;
  state.baitStock[state.baitId] -= 1;
  const reach = 0.34 + power * 0.58 * rod.reach;
  const drift = weather.drift * (state.rng() - 0.3);
  const targetX = clamp(W * reach + drift, W * 0.36, W * 0.97);
  state.phase = 'flying';
  state.cast = {
    power,
    t: 0,
    fromX: ROD_TIP.x, fromY: ROD_TIP.y,
    targetX,
    bobberX: ROD_TIP.x, bobberY: ROD_TIP.y,
    depth: clamp(0.15 + power * 0.8, 0.1, 1),
    distanceM: Math.round(8 + power * 30 * rod.reach),
  };
  events.push('cast');
}

// The bobber lands; the lake decides who comes to look. Wait time shrinks in
// rain and with the right bait; nibbles telegraph the real bite.
function landCast(state, events) {
  const weather = weatherById(state.weather);
  const species = pickSpecies(state, state.cast.depth);
  const favourite = species.bait === state.baitId;
  const wait = (2.6 + state.rng() * 4.6) / (weather.bite * (favourite ? 1.5 : 1));
  state.phase = 'waiting';
  Object.assign(state.cast, {
    species,
    waitLeft: wait,
    nibbles: 1 + Math.floor(state.rng() * 3),
    nibbleAt: wait * (0.35 + state.rng() * 0.3),
    dip: 0,
    approach: 0,
  });
  events.push('plop');
  state.message = favourite
    ? 'Something down there likes this bait…'
    : 'The bobber settles. Watch it, not the sky.';
}

// Strike! Inside the bite window it hooks the fish; early, and you yank the
// bait away from a nibbling fish and start over.
export function strike(state, events) {
  if (state.phase === 'bite') {
    const sp = state.cast.species;
    const sizeCm = Math.round(sp.size[0] + Math.pow(state.rng(), 1.6) * (sp.size[1] - sp.size[0]));
    state.phase = 'fighting';
    Object.assign(state.cast, {
      sizeCm,
      distance: state.cast.distanceM,
      tension: 34,
      stamina: 55 + sp.strength * 38 + sizeCm * 0.35,
      surgeIn: 1.6 + state.rng() * 2.2,
      surgePhase: 'calm',           // calm | telegraph | surge
      surgeT: 0,
      fishX: state.cast.bobberX,
      fishY: WATER_Y + 40 + sp.depth * 150,
      runDir: state.rng() < 0.5 ? -1 : 1,
      fightT: 0,
    });
    events.push('hook');
    state.message = `Hooked! Something ${sp.rarity >= 2 ? 'serious' : 'willing'} is on — hold to reel, ease off on the surge!`;
  } else if (state.phase === 'waiting') {
    state.phase = 'idle';
    state.cast = null;
    events.push('scare');
    state.message = 'Too soon — you pulled the bait out of its mouth.';
  }
}

function loseFish(state, events, why) {
  state.phase = 'idle';
  state.cast = null;
  events.push('snap');
  state.message = why;
}

// One simulation step for whatever the cast is doing. `reeling` is the held
// mouse/space. Returns nothing; sound cues are pushed into `events`.
export function updateFishing(state, dt, reeling, events) {
  const cast = state.cast;
  if (!cast) return;

  if (state.phase === 'charging') {
    cast.power += cast.dir * dt * 0.85;
    if (cast.power >= 1) { cast.power = 1; cast.dir = -1; }
    if (cast.power <= 0 && cast.dir < 0) { cast.power = 0; cast.dir = 1; }
    return;
  }

  if (state.phase === 'flying') {
    cast.t += dt * 1.35;
    const t = Math.min(1, cast.t);
    cast.bobberX = cast.fromX + (cast.targetX - cast.fromX) * t;
    const arc = Math.sin(t * Math.PI) * (120 + cast.power * 90);
    cast.bobberY = cast.fromY + (WATER_Y - cast.fromY) * t - arc;
    if (t >= 1) {
      cast.bobberY = WATER_Y;
      splash(state, cast.bobberX, WATER_Y, 14);
      landCast(state, events);
    }
    return;
  }

  if (state.phase === 'waiting') {
    cast.waitLeft -= dt;
    cast.approach = clamp(1 - cast.waitLeft / 6, 0, 1);
    cast.dip = Math.max(0, cast.dip - dt * 3);
    if (cast.nibbles > 0 && cast.waitLeft <= cast.nibbleAt) {
      cast.nibbles -= 1;
      cast.nibbleAt = cast.waitLeft * (0.35 + state.rng() * 0.3);
      cast.dip = 1;
      ripple(state, cast.bobberX, WATER_Y);
      events.push('nibble');
    }
    if (cast.waitLeft <= 0) {
      state.phase = 'bite';
      cast.biteLeft = 0.95;
      cast.dip = 2.2;
      splash(state, cast.bobberX, WATER_Y, 10);
      events.push('bite');
      state.message = 'BITE! Strike now — click or Space!';
    }
    return;
  }

  if (state.phase === 'bite') {
    cast.biteLeft -= dt;
    if (cast.biteLeft <= 0) {
      loseFish(state, events, 'It spat the hook and vanished. The rings close over nothing.');
    }
    return;
  }

  if (state.phase === 'fighting') {
    const sp = cast.species;
    const rod = rodOf(state);
    const line = lineOf(state);
    const weather = weatherById(state.weather);
    cast.fightT += dt;

    // The fish's rhythm: calm runs, a telegraphed gather, then the surge.
    cast.surgeT -= dt;
    if (cast.surgePhase === 'calm' && cast.surgeT <= 0) {
      cast.surgePhase = 'telegraph';
      cast.surgeT = 0.75;
      cast.runDir = state.rng() < 0.5 ? -1 : 1;
      events.push('telegraph');
    } else if (cast.surgePhase === 'telegraph' && cast.surgeT <= 0) {
      cast.surgePhase = 'surge';
      cast.surgeT = 1.1 + state.rng() * 0.7;
      splash(state, cast.fishX, WATER_Y, 18);
      events.push('surge');
    } else if (cast.surgePhase === 'surge' && cast.surgeT <= 0) {
      cast.surgePhase = 'calm';
      cast.surgeT = Math.max(0.9, 2.6 - sp.strength * 0.45) + state.rng() * 1.4;
    }

    const surging = cast.surgePhase === 'surge';
    const pull = sp.strength * (0.55 + cast.stamina / 160);
    if (reeling) {
      const gain = (5.2 * rod.control) / (0.7 + pull * 0.55);
      cast.distance -= gain * dt * (surging ? 0.25 : 1);
      cast.tension += dt * (26 + pull * 17) * (surging ? 2.5 : 1) * weather.tension / line.strength;
      cast.stamina -= dt * (7 + rod.control * 3);
      if (Math.random() < dt * 9) events.push('reel');
    } else {
      // Easing off is a breath, not a strategy: tension falls, but the fish
      // takes line back and recovers stamina unless the surge is spending it.
      cast.tension -= dt * 46 * rod.control;
      cast.distance += dt * pull * (surging ? 3.6 : 1.15);
      cast.stamina += dt * (surging ? -5 : 2.6);
      cast.stamina = Math.min(60 + sp.strength * 38 + cast.sizeCm * 0.35, cast.stamina);
    }
    cast.tension = clamp(cast.tension, 0, 118);
    cast.stamina = Math.max(0, cast.stamina);
    if (cast.stamina <= 0) cast.distance -= dt * 7;   // spent fish comes to hand

    // Where the fish shows itself: nearer as the line shortens, lunging
    // sideways on the surge, rising as it tires.
    const nearX = ANGLER_X + 130;
    const farX = clamp(cast.bobberX, W * 0.42, W * 0.95);
    const frac = clamp(cast.distance / Math.max(6, cast.distanceM), 0, 1);
    const lunge = surging ? cast.runDir * 46 : Math.sin(cast.fightT * 1.7) * 16;
    cast.fishX += ((nearX + (farX - nearX) * frac + lunge) - cast.fishX) * Math.min(1, dt * 3.2);
    const targetY = WATER_Y + 26 + sp.depth * 130 * frac - (cast.stamina < 25 ? 14 : 0);
    cast.fishY += (targetY - cast.fishY) * Math.min(1, dt * 2.4);
    if (surging && state.rng() < dt * 22) splash(state, cast.fishX, WATER_Y, 3);

    if (cast.tension >= 100) {
      splash(state, cast.fishX, WATER_Y, 22);
      loseFish(state, events, `SNAP. The ${sp.name} keeps your ${state.baitId} and its dignity. Ease off on the surge!`);
      return;
    }
    if (cast.distance > cast.distanceM + 16) {
      splash(state, cast.fishX, WATER_Y, 18);
      loseFish(state, events, `It took the whole spool. The ${sp.name} is gone into the deep water.`);
      return;
    }
    if (cast.distance <= 0.4) {
      const result = recordCatch(state, sp, cast.sizeCm);
      state.lastCatch = result;
      state.phase = 'caught';
      splash(state, ANGLER_X + 120, WATER_Y, 26);
      events.push('catch');
      if (result.finished.length) events.push('quest');
      state.message = result.isNew
        ? `New species for the ledger: ${sp.name}!`
        : `${sp.name} landed and counted.`;
    }
  }
}

// The clock: a cast and a fight eat minutes; waiting eats more. Weather rolls
// on, the bell tolls at dawn and dusk, shadows cruise.
export function updateWorld(state, dt, events) {
  state.time += dt;
  const minutesPerSecond = state.phase === 'waiting' ? 2.4 : 1.1;
  const before = phaseOf(state.clock / 60);
  state.clock += dt * minutesPerSecond;
  if (state.clock >= 24 * 60) state.clock -= 24 * 60;
  const after = phaseOf(state.clock / 60);
  if (after !== before && (after === 'dawn' || after === 'dusk')) {
    state.bellFlash = 1;
    events.push('bell');
    state.message = after === 'dusk'
      ? 'The drowned bell tolls. Rare fish stir in the chapel water.'
      : 'Dawn bell. The lake wakes hungry.';
  }
  state.bellFlash = Math.max(0, state.bellFlash - dt * 0.25);
  if (state.clock > state.weatherUntil) {
    state.weather = pickWeather(state);
    state.weatherUntil = state.clock + 150 + state.rng() * 170;
    events.push('weather');
  }
  for (const sh of state.shadows) {
    sh.x += sh.dir * sh.speed * dt;
    if (sh.x > 0.99) { sh.dir = -1; }
    if (sh.x < 0.33) { sh.dir = 1; }
  }
  state.particles = state.particles.filter((p) => (p.life -= dt) > 0);
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += (p.gravity || 0) * dt;
  }
}

export function splash(state, x, y, count) {
  for (let i = 0; i < count; i++) {
    state.particles.push({
      kind: 'drop', x, y,
      vx: (state.rng() - 0.5) * 190,
      vy: -40 - state.rng() * 170,
      gravity: 520, life: 0.45 + state.rng() * 0.4, size: 1.6 + state.rng() * 2.6,
    });
  }
  ripple(state, x, y);
}

export function ripple(state, x, y) {
  state.particles.push({ kind: 'ring', x, y, vx: 0, vy: 0, life: 1.1, size: 6 });
}

export function travelTo(state, spotId, events) {
  if (state.phase !== 'idle' && state.phase !== 'caught') return;
  state.spotId = spotId;
  state.phase = 'idle';
  state.cast = null;
  seedShadows(state);
  events.push('travel');
}
