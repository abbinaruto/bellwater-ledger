// Bellwater Ledger — the painter. One canvas, no images: a sky that turns
// through dawn, day, dusk and night; four spots with their own scenery (reed
// beds, the sunken chapel tower, the mill wheel, the moonlit cliffs); water
// with a living underside of cruising fish; the angler on the dock; and the
// line, always drawn, from rod tip to bobber to the fish that is on it.

import { speciesById, phaseOf } from './data.js';
import { clamp, lerp } from './state.js';
import { W, H, WATER_Y, ANGLER_X, ROD_TIP } from './fishing.js';

// Sky palettes keyed by hour; the painter lerps between neighbours so the
// light slides instead of snapping as the clock runs.
const SKY_KEYS = [
  { h: 0, top: '#0b1026', mid: '#16224a', low: '#2a3a63', water: '#12283f', deep: '#081826', sun: '#e8ecf7' },
  { h: 5, top: '#1c2450', mid: '#4a4470', low: '#c97b5a', water: '#1d3a52', deep: '#0d2033', sun: '#ffd9a0' },
  { h: 7, top: '#3d6ea8', mid: '#7fb0cf', low: '#f6c98b', water: '#27607e', deep: '#12394f', sun: '#ffe9b8' },
  { h: 11, top: '#2f74b8', mid: '#79b8dd', low: '#cfe8ef', water: '#1f6f8f', deep: '#0f4258', sun: '#fff3c4' },
  { h: 16, top: '#35679f', mid: '#7fa8c4', low: '#f2cf9a', water: '#25637f', deep: '#113a4e', sun: '#ffe2a8' },
  { h: 18.5, top: '#2c2a5e', mid: '#8a4a6b', low: '#f08a4b', water: '#274a63', deep: '#10283c', sun: '#ffb36b' },
  { h: 20.5, top: '#141a3d', mid: '#2c3468', low: '#5a4a72', water: '#162f47', deep: '#0a1c2c', sun: '#e8ecf7' },
  { h: 24, top: '#0b1026', mid: '#16224a', low: '#2a3a63', water: '#12283f', deep: '#081826', sun: '#e8ecf7' },
];

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, t) {
  const A = hexRgb(a); const B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}
export function paletteFor(state) {
  const hour = state.clock / 60;
  let i = 0;
  while (i < SKY_KEYS.length - 2 && SKY_KEYS[i + 1].h < hour) i++;
  const a = SKY_KEYS[i]; const b = SKY_KEYS[i + 1];
  const t = clamp((hour - a.h) / Math.max(0.001, b.h - a.h), 0, 1);
  const pal = {};
  for (const k of ['top', 'mid', 'low', 'water', 'deep', 'sun']) pal[k] = mix(a[k], b[k], t);
  pal.night = phaseOf(hour) === 'night' ? 1 : phaseOf(hour) === 'day' ? 0 : 0.45;
  if (state.weather === 'rain' || state.weather === 'fog') pal.grey = state.weather === 'fog' ? 0.55 : 0.35;
  else pal.grey = 0;
  return pal;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawScene(ctx, state) {
  const pal = paletteFor(state);
  const t = state.time;
  drawSky(ctx, state, pal, t);
  drawScenery(ctx, state, pal, t);
  drawWater(ctx, state, pal, t);
  drawUnderwater(ctx, state, pal, t);
  drawDockAndAngler(ctx, state, pal, t);
  drawLineAndFish(ctx, state, pal, t);
  drawParticles(ctx, state);
  drawWeather(ctx, state, pal, t);
  // Vignette to seat the scene.
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, H * 0.95);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(4,10,18,0.34)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, W, H);
  if (state.bellFlash > 0) {
    ctx.fillStyle = `rgba(255,214,140,${state.bellFlash * 0.13})`;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawSky(ctx, state, pal, t) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.top);
  g.addColorStop(0.55, pal.mid);
  g.addColorStop(1, pal.low);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Stars fade in with the night.
  if (pal.night > 0.1) {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 110; i++) {
      const x = (i * 173.3) % W;
      const y = (i * 97.7) % (WATER_Y * 0.72);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.7 + i * 1.7));
      ctx.globalAlpha = pal.night * tw * 0.85;
      ctx.fillRect(x, y, i % 7 === 0 ? 2.4 : 1.4, i % 7 === 0 ? 2.4 : 1.4);
    }
    ctx.globalAlpha = 1;
  }

  // Sun by day, moon by night, both riding the clock across the sky.
  const hour = state.clock / 60;
  const isDay = hour > 5.4 && hour < 19.6;
  const frac = isDay ? (hour - 5.4) / 14.2 : ((hour + 24 - 19.6) % 24) / 9.8;
  const sx = 120 + frac * (W - 240);
  const sy = WATER_Y - 60 - Math.sin(clamp(frac, 0, 1) * Math.PI) * 250;
  const glow = ctx.createRadialGradient(sx, sy, 4, sx, sy, isDay ? 150 : 90);
  glow.addColorStop(0, isDay ? 'rgba(255,226,160,0.85)' : 'rgba(210,224,255,0.5)');
  glow.addColorStop(1, 'rgba(255,226,160,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 160, sy - 160, 320, 320);
  ctx.beginPath();
  ctx.arc(sx, sy, isDay ? 30 : 23, 0, Math.PI * 2);
  ctx.fillStyle = pal.sun;
  ctx.fill();
  if (!isDay) {
    ctx.beginPath();
    ctx.arc(sx + 11, sy - 6, 19, 0, Math.PI * 2);
    ctx.fillStyle = pal.top;
    ctx.globalAlpha = 0.82;
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  state._sunX = sx;

  // Drifting cloud banks, greyer and lower in bad weather.
  ctx.fillStyle = pal.grey > 0 ? 'rgba(120,132,145,0.75)' : `rgba(255,255,255,${0.5 - pal.night * 0.34})`;
  for (let i = 0; i < 7; i++) {
    const cx = ((i * 263 + t * (4 + i)) % (W + 340)) - 170;
    const cy = 46 + (i % 3) * 44 + pal.grey * 26;
    const s = 0.8 + (i % 4) * 0.24;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 86 * s, 20 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 52 * s, cy + 7, 62 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(cx - 56 * s, cy + 9, 54 * s, 14 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Birds at the bell hours.
  const phase = phaseOf(hour);
  if (phase === 'dawn' || phase === 'dusk') {
    ctx.strokeStyle = 'rgba(20,26,40,0.8)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 6; i++) {
      const bx = ((i * 211 + t * 26) % (W + 120)) - 60;
      const by = 92 + (i % 3) * 30 + Math.sin(t * 2 + i) * 5;
      const flap = Math.sin(t * 9 + i * 2.1) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 11, by + flap);
      ctx.quadraticCurveTo(bx - 4, by - 4, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 4, bx + 11, by + flap);
      ctx.stroke();
    }
  }
}

// Layered hills plus the spot's landmark. Silhouettes darken toward night.
function drawScenery(ctx, state, pal, t) {
  const dark = 0.35 + pal.night * 0.45;
  const hill = (baseY, amp, color, seedOff) => {
    ctx.beginPath();
    ctx.moveTo(0, WATER_Y);
    for (let x = 0; x <= W; x += 32) {
      const y = baseY - Math.abs(Math.sin(x * 0.004 + seedOff)) * amp - Math.sin(x * 0.013 + seedOff * 2) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, WATER_Y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  };
  hill(WATER_Y - 66, 92, mix('#5d7d8c', '#101c30', dark), 1.3);
  hill(WATER_Y - 26, 58, mix('#3f6455', '#0b1826', dark), 4.1);

  // Pine silhouettes along the far shore.
  ctx.fillStyle = mix('#2c4f42', '#08131f', dark);
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 50 + ((i * 37) % 23);
    const hgt = 34 + ((i * 53) % 40);
    if (x > 300 && x < 470 && state.spotId === 'chapel') continue;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y - 8);
    ctx.lineTo(x + 11, WATER_Y - 8 - hgt);
    ctx.lineTo(x + 22, WATER_Y - 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(x + 9, WATER_Y - 12, 4, 8);
  }

  const stone = mix('#6b7280', '#141d2c', dark);
  const stoneDark = mix('#4b5261', '#0d1522', dark);
  if (state.spotId === 'chapel') {
    // The drowned chapel: tower and broken roof above the water, bell window lit.
    const tx = 880;
    ctx.fillStyle = stone;
    ctx.fillRect(tx, WATER_Y - 252, 96, 252);
    ctx.fillStyle = stoneDark;
    ctx.beginPath();
    ctx.moveTo(tx - 14, WATER_Y - 252);
    ctx.lineTo(tx + 48, WATER_Y - 332);
    ctx.lineTo(tx + 110, WATER_Y - 252);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(tx + 44, WATER_Y - 356, 7, 30);
    ctx.fillRect(tx + 36, WATER_Y - 346, 23, 6);
    // Bell arch with the bell itself, swinging a little at the bell hours.
    ctx.fillStyle = '#101826';
    rr(ctx, tx + 24, WATER_Y - 238, 48, 74, 22);
    ctx.fill();
    const swing = Math.sin(t * 1.6) * (state.bellFlash > 0.05 ? 0.22 : 0.05);
    ctx.save();
    ctx.translate(tx + 48, WATER_Y - 232);
    ctx.rotate(swing);
    ctx.fillStyle = '#c9973f';
    ctx.beginPath();
    ctx.moveTo(-13, 34);
    ctx.quadraticCurveTo(-11, 4, 0, 0);
    ctx.quadraticCurveTo(11, 4, 13, 34);
    ctx.lineTo(17, 42);
    ctx.lineTo(-17, 42);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 48, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#8a6425';
    ctx.fill();
    ctx.restore();
    // Lit lancet windows down the tower.
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = pal.night > 0.3 ? 'rgba(255,196,96,0.92)' : 'rgba(24,34,52,0.9)';
      rr(ctx, tx + 34, WATER_Y - 138 + i * 46, 28, 36, 13);
      ctx.fill();
    }
    // Broken nave roof sinking to the right.
    ctx.fillStyle = stoneDark;
    ctx.beginPath();
    ctx.moveTo(tx + 96, WATER_Y - 96);
    ctx.lineTo(tx + 238, WATER_Y - 44);
    ctx.lineTo(tx + 252, WATER_Y);
    ctx.lineTo(tx + 96, WATER_Y);
    ctx.closePath();
    ctx.fill();
  } else if (state.spotId === 'mill') {
    const mx = 918;
    ctx.fillStyle = mix('#7a5c42', '#131b29', dark);
    ctx.fillRect(mx, WATER_Y - 168, 150, 168);
    ctx.fillStyle = mix('#54402c', '#0c1320', dark);
    ctx.beginPath();
    ctx.moveTo(mx - 16, WATER_Y - 168);
    ctx.lineTo(mx + 75, WATER_Y - 232);
    ctx.lineTo(mx + 166, WATER_Y - 168);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = pal.night > 0.3 ? 'rgba(255,196,96,0.92)' : 'rgba(24,34,52,0.9)';
    rr(ctx, mx + 56, WATER_Y - 140, 36, 44, 4);
    ctx.fill();
    // The great wheel, turning slow in the race.
    const wx = mx + 196; const wy = WATER_Y - 62;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(t * 0.22);
    ctx.strokeStyle = mix('#5d4630', '#0e1624', dark);
    ctx.lineWidth = 9;
    ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 6;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62);
      ctx.stroke();
      ctx.save();
      ctx.translate(Math.cos(a) * 62, Math.sin(a) * 62);
      ctx.rotate(a);
      ctx.fillStyle = mix('#6e5439', '#101a2a', dark);
      ctx.fillRect(-6, -13, 12, 26);
      ctx.restore();
    }
    ctx.restore();
  } else if (state.spotId === 'deep') {
    // Cliff walls closing in, a waterfall thread, mist at the base.
    ctx.fillStyle = mix('#46536b', '#0a1220', dark);
    ctx.beginPath();
    ctx.moveTo(760, WATER_Y);
    ctx.lineTo(830, WATER_Y - 300);
    ctx.lineTo(960, WATER_Y - 356);
    ctx.lineTo(1090, WATER_Y - 268);
    ctx.lineTo(1280, WATER_Y - 330);
    ctx.lineTo(1280, WATER_Y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = mix('#37445c', '#070f1a', dark);
    ctx.beginPath();
    ctx.moveTo(980, WATER_Y);
    ctx.lineTo(1060, WATER_Y - 220);
    ctx.lineTo(1180, WATER_Y - 260);
    ctx.lineTo(1280, WATER_Y - 190);
    ctx.lineTo(1280, WATER_Y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(200,228,245,0.55)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(1006, WATER_Y - 300);
    ctx.quadraticCurveTo(996, WATER_Y - 150, 1002, WATER_Y);
    ctx.stroke();
  } else {
    // Reed Shallows: a leaning willow on the far bank.
    ctx.strokeStyle = mix('#4c3b2a', '#0d1624', dark);
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.moveTo(1052, WATER_Y);
    ctx.quadraticCurveTo(1032, WATER_Y - 130, 968, WATER_Y - 196);
    ctx.stroke();
    ctx.strokeStyle = mix('#4f7a4a', '#0e1e1c', dark);
    ctx.lineWidth = 3;
    for (let i = 0; i < 42; i++) {
      const x = 880 + ((i * 61) % 230);
      const top = WATER_Y - 196 - ((i * 37) % 46);
      const sway = Math.sin(t * 0.9 + i * 1.3) * 7;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.quadraticCurveTo(x + sway, top + 90, x + sway * 1.6, top + 168);
      ctx.stroke();
    }
  }
}

function drawWater(ctx, state, pal, t) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.water);
  g.addColorStop(0.25, mix('#1a4d66', '#0a1f33', pal.night * 0.7));
  g.addColorStop(1, pal.deep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun/moon glitter path.
  const sx = state._sunX || W * 0.7;
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 8 + i * 5.6;
    const spread = 26 + i * 4.6;
    const x = sx + Math.sin(i * 12.9 + t * 1.8) * spread * 0.5;
    const len = 14 + ((i * 29) % 40) + i * 0.7;
    ctx.strokeStyle = `rgba(255,232,180,${Math.max(0, 0.4 - i * 0.008) * (state.weather === 'fog' ? 0.25 : 1)})`;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(x - len / 2, y);
    ctx.lineTo(x + len / 2, y);
    ctx.stroke();
  }
  // Surface ripple strokes.
  ctx.strokeStyle = 'rgba(220,242,250,0.28)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 34; i++) {
    const y = WATER_Y + 6 + ((i * 47) % 120);
    const x = ((i * 197 + t * (10 + (i % 5) * 4)) % (W + 120)) - 60;
    const len = 22 + (i % 5) * 13;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 2.4, x + len, y);
    ctx.stroke();
  }
  // Lily pads near the reeds.
  if (state.spotId === 'shallows' || state.spotId === 'chapel') {
    for (let i = 0; i < 8; i++) {
      const x = 470 + ((i * 149) % 640);
      const y = WATER_Y + 16 + ((i * 31) % 44) + Math.sin(t * 1.2 + i * 2) * 1.6;
      ctx.fillStyle = mix('#3e7a4c', '#12281f', pal.night * 0.6);
      ctx.beginPath();
      ctx.ellipse(x, y, 21, 6.5, 0, 0.25, Math.PI * 2 - 0.25);
      ctx.lineTo(x, y);
      ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = '#f2b8c6';
        ctx.beginPath();
        ctx.arc(x + 6, y - 4, 4.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawUnderwater(ctx, state, pal, t) {
  // Light shafts slanting down.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, WATER_Y, W, H - WATER_Y);
  ctx.clip();
  for (let i = 0; i < 6; i++) {
    const x = 420 + i * 150 + Math.sin(t * 0.24 + i) * 22;
    const grad = ctx.createLinearGradient(x, WATER_Y, x + 90, H);
    grad.addColorStop(0, `rgba(190,230,240,${0.10 * (1 - pal.night * 0.75)})`);
    grad.addColorStop(1, 'rgba(190,230,240,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y);
    ctx.lineTo(x + 56, WATER_Y);
    ctx.lineTo(x + 150, H);
    ctx.lineTo(x + 40, H);
    ctx.closePath();
    ctx.fill();
  }
  // Sunken shapes by spot: pews, the race timbers, boulders, weed beds.
  ctx.fillStyle = 'rgba(8,22,34,0.55)';
  if (state.spotId === 'chapel') {
    for (let i = 0; i < 4; i++) {
      const x = 700 + i * 118;
      ctx.fillRect(x, H - 66 - (i % 2) * 10, 88, 13);
      ctx.fillRect(x + 6, H - 96 - (i % 2) * 10, 10, 42);
      ctx.fillRect(x + 72, H - 96 - (i % 2) * 10, 10, 42);
    }
    ctx.beginPath();
    ctx.arc(1060, H - 40, 74, Math.PI, 0);
    ctx.lineWidth = 15;
    ctx.strokeStyle = 'rgba(8,22,34,0.55)';
    ctx.stroke();
  }
  for (let i = 0; i < 12; i++) {
    const x = 400 + ((i * 173) % 840);
    ctx.beginPath();
    ctx.ellipse(x, H - 14 - ((i * 29) % 26), 34 + (i % 4) * 13, 15 + (i % 3) * 6, 0, Math.PI, 0);
    ctx.fill();
  }
  // Weed fronds swaying off the bottom.
  ctx.strokeStyle = `rgba(46,110,84,${0.75 - pal.night * 0.3})`;
  ctx.lineWidth = 4;
  for (let i = 0; i < 30; i++) {
    const x = 380 + ((i * 89) % 880);
    const hgt = 52 + ((i * 41) % 92);
    const sway = Math.sin(t * 0.8 + i * 1.7) * 11;
    ctx.beginPath();
    ctx.moveTo(x, H);
    ctx.quadraticCurveTo(x + sway * 0.4, H - hgt * 0.6, x + sway, H - hgt);
    ctx.stroke();
  }
  // Cruising shadows — the honest population of this spot.
  for (const sh of state.shadows) {
    const sp = speciesById(sh.speciesId);
    const x = sh.x * W;
    const y = WATER_Y + 34 + sh.depth * (H - WATER_Y - 84) + Math.sin(t * 1.3 + sh.wobble) * 5;
    ctx.globalAlpha = 0.34 + sh.depth * 0.2;
    drawFish(ctx, sp, x, y, 30 * sh.scale * sp.shape, sh.dir, t + sh.wobble, { silhouette: true });
    ctx.globalAlpha = 1;
  }
  // Rising bubble threads.
  ctx.fillStyle = 'rgba(220,245,252,0.5)';
  for (let i = 0; i < 22; i++) {
    const x = 430 + ((i * 131) % 800);
    const y = H - ((t * (14 + (i % 5) * 6) + i * 67) % (H - WATER_Y - 26));
    ctx.beginPath();
    ctx.arc(x + Math.sin(t * 2 + i) * 3, y, 1.4 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// One fish, painted from its species row: body, belly, fins, pattern, eye.
// `size` is body length in px; dir is +1 facing right, -1 facing left.
export function drawFish(ctx, sp, x, y, size, dir, t, opts = {}) {
  const wag = Math.sin(t * (opts.fighting ? 11 : 5.2)) * 0.16;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  const L = size;
  const D = size * 0.42 * (sp.shape > 1.3 ? 0.78 : 1);
  const bodyCol = opts.silhouette ? '#0a2033' : sp.body;
  const bellyCol = opts.silhouette ? '#0a2033' : sp.belly;
  const finCol = opts.silhouette ? '#0a2033' : sp.fin;
  if (sp.pattern === 'glow' && !opts.silhouette) {
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, L * 0.85);
    glow.addColorStop(0, 'rgba(160,240,225,0.4)');
    glow.addColorStop(1, 'rgba(160,240,225,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-L, -L * 0.7, L * 2, L * 1.4);
  }
  // Tail.
  ctx.save();
  ctx.translate(-L * 0.46, 0);
  ctx.rotate(wag);
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-L * 0.3, -D * 0.62);
  ctx.quadraticCurveTo(-L * 0.2, 0, -L * 0.3, D * 0.62);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  // Dorsal fin.
  ctx.fillStyle = finCol;
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -D * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -D * 0.95, L * 0.2, -D * 0.4);
  ctx.quadraticCurveTo(0, -D * 0.3, -L * 0.18, -D * 0.42);
  ctx.fill();
  // Body.
  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(-L * 0.5, 0);
    ctx.quadraticCurveTo(-L * 0.18, -D * 0.58, L * 0.22, -D * 0.46);
    ctx.quadraticCurveTo(L * 0.52, -D * 0.2, L * 0.54, 0);
    ctx.quadraticCurveTo(L * 0.52, D * 0.24, L * 0.2, D * 0.48);
    ctx.quadraticCurveTo(-L * 0.2, D * 0.56, -L * 0.5, 0);
    ctx.closePath();
  };
  bodyPath();
  const grad = ctx.createLinearGradient(0, -D * 0.55, 0, D * 0.55);
  grad.addColorStop(0, bodyCol);
  grad.addColorStop(0.62, bodyCol);
  grad.addColorStop(1, bellyCol);
  ctx.fillStyle = grad;
  ctx.fill();
  // Pattern, clipped to the body.
  if (!opts.silhouette && sp.pattern !== 'plain') {
    ctx.save();
    bodyPath();
    ctx.clip();
    if (sp.pattern === 'stripes' || sp.pattern === 'bands') {
      ctx.fillStyle = 'rgba(24,36,28,0.42)';
      const n = sp.pattern === 'stripes' ? 5 : 3;
      for (let i = 0; i < n; i++) {
        const bx = -L * 0.34 + i * (L * 0.72 / n);
        ctx.save();
        ctx.translate(bx, 0);
        ctx.rotate(0.22);
        ctx.fillRect(-L * 0.035, -D * 0.6, L * 0.07, D * 1.2);
        ctx.restore();
      }
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = 'rgba(30,30,34,0.5)';
      for (let i = 0; i < 16; i++) {
        const px = -L * 0.4 + ((i * 53) % 80) / 100 * L * 0.85;
        const py = -D * 0.34 + ((i * 37) % 60) / 100 * D * 0.8;
        ctx.beginPath();
        ctx.arc(px, py, Math.max(1.6, L * 0.028), 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sp.pattern === 'glow') {
      ctx.fillStyle = 'rgba(190,255,240,0.85)';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-L * 0.36 + i * L * 0.13, D * 0.08, Math.max(1.8, L * 0.032), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  // Pectoral fin, gill curve, eye, mouth.
  ctx.fillStyle = finCol;
  ctx.save();
  ctx.translate(L * 0.14, D * 0.16);
  ctx.rotate(0.6 + wag * 0.7);
  ctx.beginPath();
  ctx.ellipse(0, D * 0.16, L * 0.09, D * 0.2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (!opts.silhouette) {
    ctx.strokeStyle = 'rgba(20,30,36,0.4)';
    ctx.lineWidth = Math.max(1.2, L * 0.016);
    ctx.beginPath();
    ctx.arc(L * 0.26, 0, D * 0.36, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#10181f';
    ctx.beginPath();
    ctx.arc(L * 0.38, -D * 0.14, Math.max(2, L * 0.045), 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.beginPath();
    ctx.arc(L * 0.395, -D * 0.17, Math.max(0.8, L * 0.016), 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,36,0.55)';
    ctx.beginPath();
    ctx.arc(L * 0.5, D * 0.06, L * 0.05, 0.4, 2.2);
    ctx.stroke();
    if (sp.id === 'catfish' || sp.id === 'king') {
      ctx.strokeStyle = 'rgba(230,235,240,0.75)';
      ctx.lineWidth = 1.6;
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.5, D * 0.08);
        ctx.quadraticCurveTo(L * 0.66, D * 0.08 + s * D * 0.3, L * 0.6, D * 0.08 + s * D * 0.52);
        ctx.stroke();
      }
    }
    if (sp.id === 'king') {
      ctx.fillStyle = '#e0a83c';
      ctx.beginPath();
      ctx.moveTo(L * 0.24, -D * 0.44);
      ctx.lineTo(L * 0.3, -D * 0.72);
      ctx.lineTo(L * 0.38, -D * 0.48);
      ctx.lineTo(L * 0.46, -D * 0.74);
      ctx.lineTo(L * 0.5, -D * 0.4);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawDockAndAngler(ctx, state, pal, t) {
  // Dock planks jutting from the left bank.
  ctx.fillStyle = mix('#6e5138', '#141c2a', pal.night * 0.55);
  for (let i = 0; i < 7; i++) {
    ctx.fillRect(58 + i * 46, WATER_Y - 16 + (i % 2), 44, 12);
  }
  ctx.fillStyle = mix('#543d2a', '#0e1624', pal.night * 0.55);
  for (const px of [86, 196, 306]) ctx.fillRect(px, WATER_Y - 6, 13, 92);
  // Bank grass and reeds at the left edge.
  ctx.fillStyle = mix('#3f6b4a', '#0d1f1c', pal.night * 0.6);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y + 4);
  ctx.quadraticCurveTo(30, WATER_Y - 66, 96, WATER_Y - 30);
  ctx.quadraticCurveTo(150, WATER_Y - 8, 170, WATER_Y + 4);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = mix('#4d7d52', '#10241f', pal.night * 0.6);
  ctx.lineWidth = 3.4;
  for (let i = 0; i < 20; i++) {
    const x = 8 + ((i * 29) % 150);
    const hgt = 44 + ((i * 43) % 58);
    const sway = Math.sin(t * 1.1 + i * 1.9) * 5;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y + 6);
    ctx.quadraticCurveTo(x + sway * 0.4, WATER_Y - hgt * 0.6, x + sway, WATER_Y - hgt);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#6b4a2f';
      ctx.fillRect(x + sway - 2.5, WATER_Y - hgt - 14, 5, 17);
    }
  }
  // Tackle crate, lantern, creel basket.
  ctx.fillStyle = '#7a5a38';
  ctx.fillRect(ANGLER_X - 86, WATER_Y - 52, 52, 38);
  ctx.strokeStyle = 'rgba(40,26,14,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(ANGLER_X - 86, WATER_Y - 52, 52, 38);
  ctx.beginPath();
  ctx.moveTo(ANGLER_X - 86, WATER_Y - 33);
  ctx.lineTo(ANGLER_X - 34, WATER_Y - 33);
  ctx.stroke();
  const lanternGlow = 0.25 + pal.night * 0.75;
  const lg = ctx.createRadialGradient(ANGLER_X - 60, WATER_Y - 66, 2, ANGLER_X - 60, WATER_Y - 66, 66);
  lg.addColorStop(0, `rgba(255,196,96,${0.55 * lanternGlow})`);
  lg.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = lg;
  ctx.fillRect(ANGLER_X - 130, WATER_Y - 136, 140, 140);
  ctx.fillStyle = '#2c3440';
  ctx.fillRect(ANGLER_X - 68, WATER_Y - 82, 16, 26);
  ctx.fillStyle = '#ffc460';
  ctx.fillRect(ANGLER_X - 65, WATER_Y - 77, 10, 15);

  // The angler, seated, rod in both hands. The rod bends with charge/tension.
  const cast = state.cast;
  let bend = 0.12;
  if (state.phase === 'charging' && cast) bend = -0.35 - cast.power * 0.4;
  if (state.phase === 'fighting' && cast) bend = 0.25 + cast.tension / 100 * 0.85;
  if (state.phase === 'waiting' || state.phase === 'bite') bend = 0.3;
  const hipX = ANGLER_X; const hipY = WATER_Y - 58;
  const shoulderX = ANGLER_X + 6; const shoulderY = hipY - 62;
  const headX = shoulderX + 4; const headY = shoulderY - 30;
  // Legs dangling off the dock edge.
  ctx.strokeStyle = '#33404f';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(hipX + 34, hipY + 8);
  ctx.lineTo(hipX + 36, hipY + 52 + Math.sin(t * 1.4) * 3);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hipX - 6, hipY + 4);
  ctx.lineTo(hipX + 22, hipY + 16);
  ctx.lineTo(hipX + 20, hipY + 56 + Math.cos(t * 1.4) * 3);
  ctx.stroke();
  // Coat.
  ctx.fillStyle = '#b8542f';
  ctx.beginPath();
  ctx.moveTo(hipX - 20, hipY + 10);
  ctx.quadraticCurveTo(hipX - 26, shoulderY + 6, shoulderX - 6, shoulderY - 8);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY - 4, shoulderX + 18, shoulderY + 26);
  ctx.quadraticCurveTo(hipX + 22, hipY + 6, hipX + 8, hipY + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#9c4526';
  ctx.fillRect(hipX - 18, hipY - 2, 38, 9);
  // Head, scarf, wide hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(headX, headY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c84a';
  ctx.fillRect(shoulderX - 8, shoulderY - 16, 30, 11);
  ctx.fillStyle = '#5d6e46';
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 11, 27, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(headX + 2, headY - 12, 15, Math.PI, 0);
  ctx.fill();
  // Arms to the rod grip.
  const gripX = ANGLER_X + 52; const gripY = shoulderY + 30;
  ctx.strokeStyle = '#b8542f';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 10, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 34, shoulderY + 30, gripX, gripY);
  ctx.stroke();
  ctx.strokeStyle = '#a34a29';
  ctx.beginPath();
  ctx.moveTo(shoulderX + 2, shoulderY + 14);
  ctx.quadraticCurveTo(shoulderX + 26, shoulderY + 40, gripX - 12, gripY + 8);
  ctx.stroke();
  // Rod: a tapered curve from grip to a tip that bows under load.
  const tipX = ROD_TIP.x + bend * 26;
  const tipY = ROD_TIP.y + bend * 44;
  state._rodTip = { x: tipX, y: tipY };
  ctx.strokeStyle = '#3a2c20';
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(gripX - 16, gripY + 12);
  ctx.quadraticCurveTo(lerp(gripX, tipX, 0.55), lerp(gripY, tipY, 0.55) - 16 - bend * 30, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,220,200,0.85)';
  ctx.lineWidth = 1.4;
  for (let i = 1; i <= 4; i++) {
    const f = i / 5;
    const gx = lerp(gripX, tipX, f);
    const gy = lerp(gripY, tipY, f) - Math.sin(f * Math.PI) * (14 + bend * 26);
    ctx.beginPath();
    ctx.arc(gx, gy + 4, 3.2, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Reel.
  ctx.fillStyle = '#c9973f';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 14, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2c3440';
  ctx.beginPath();
  ctx.arc(gripX - 4, gripY + 14, 3.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawLineAndFish(ctx, state, pal, t) {
  const cast = state.cast;
  const tip = state._rodTip || ROD_TIP;
  if (!cast || state.phase === 'charging') {
    // Idle line dangles from the tip with the hook and bait.
    const sway = Math.sin(t * 1.3) * 7;
    ctx.strokeStyle = 'rgba(240,246,250,0.75)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 14 + sway, tip.y + 58, tip.x + 8 + sway, tip.y + 104);
    ctx.stroke();
    ctx.fillStyle = '#e8c84a';
    ctx.beginPath();
    ctx.arc(tip.x + 8 + sway, tip.y + 108, 4, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (state.phase === 'flying' || state.phase === 'waiting' || state.phase === 'bite') {
    const bobY = cast.bobberY + (cast.dip ? cast.dip * 7 : Math.sin(t * 2.2) * 2);
    ctx.strokeStyle = 'rgba(240,246,250,0.8)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const sag = state.phase === 'flying' ? 6 : 44;
    ctx.quadraticCurveTo((tip.x + cast.bobberX) / 2, Math.max(tip.y, bobY) + sag, cast.bobberX, bobY);
    ctx.stroke();
    if (state.phase !== 'flying') {
      // The approaching fish, drawn honest and visible under the bobber.
      const sp = cast.species;
      const approachX = cast.bobberX + (1 - cast.approach) * 190 * (cast.approach > 0.5 ? 1 : 1);
      const fishY = WATER_Y + 44 + sp.depth * 120 - cast.approach * 26;
      ctx.globalAlpha = 0.55 + cast.approach * 0.45;
      drawFish(ctx, sp, approachX - cast.approach * 30, fishY, 44 * sp.shape, -1, t, {});
      ctx.globalAlpha = 1;
      // Leader line down to the bait.
      ctx.strokeStyle = 'rgba(240,246,250,0.45)';
      ctx.beginPath();
      ctx.moveTo(cast.bobberX, bobY + 6);
      ctx.lineTo(cast.bobberX - 4, bobY + 44 + sp.depth * 60);
      ctx.stroke();
    }
    // Bobber: red over white, the oldest signal in fishing.
    ctx.save();
    ctx.translate(cast.bobberX, bobY);
    ctx.rotate(Math.sin(t * 2.4) * 0.14 + (cast.dip || 0) * 0.2);
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#d23b2e';
    ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillRect(-1.6, -19, 3.2, 11);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(0, -20, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    if (state.phase === 'bite') {
      // The strike signal: a bursting ring and the exclamation.
      const pulse = 1 + Math.sin(t * 22) * 0.16;
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.ellipse(cast.bobberX, WATER_Y + 4, 34 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffd94d';
      ctx.font = '900 54px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(60,30,0,0.85)';
      ctx.lineWidth = 7;
      ctx.strokeText('!', cast.bobberX, WATER_Y - 44);
      ctx.fillText('!', cast.bobberX, WATER_Y - 44);
    }
    return;
  }

  if (state.phase === 'fighting') {
    const sp = cast.species;
    const surging = cast.surgePhase === 'surge';
    const telegraph = cast.surgePhase === 'telegraph';
    // The fish itself, big and thrashing at the end of the line.
    const size = clamp(52 + cast.sizeCm * 0.85, 60, 168) * (sp.shape > 1.3 ? 0.92 : 1);
    const dir = cast.runDir > 0 ? 1 : -1;
    const bob = Math.sin(t * (surging ? 13 : 7)) * (surging ? 7 : 3.4);
    drawFish(ctx, sp, cast.fishX, cast.fishY + bob, size, dir, t, { fighting: true });
    // Taut line, colour shifting with tension, vibrating on the surge.
    const tension = cast.tension;
    const jitter = surging ? Math.sin(t * 60) * 2.6 : telegraph ? Math.sin(t * 34) * 1.4 : 0;
    ctx.strokeStyle = tension > 78 ? '#ff5a3c' : tension > 55 ? '#ffb84d' : 'rgba(240,246,250,0.92)';
    ctx.lineWidth = tension > 78 ? 2.6 : 1.9;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    const mouthX = cast.fishX + dir * size * 0.52;
    const mouthY = cast.fishY + bob;
    ctx.quadraticCurveTo(
      (tip.x + mouthX) / 2 + jitter,
      (tip.y + mouthY) / 2 + Math.max(0, 40 - tension * 0.45),
      mouthX, mouthY,
    );
    ctx.stroke();
    // Splash crown where the line meets the water.
    if (cast.fishY < WATER_Y + 70) {
      ctx.strokeStyle = 'rgba(235,248,252,0.75)';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(cast.fishX, WATER_Y + 3, size * 0.42, 9, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    if (p.kind === 'drop') {
      ctx.fillStyle = `rgba(226,246,252,${clamp(p.life * 1.6, 0, 0.95)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.kind === 'ring') {
      const age = 1.1 - p.life;
      ctx.strokeStyle = `rgba(226,246,252,${clamp(p.life * 0.55, 0, 0.6)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y + 3, 8 + age * 52, 3 + age * 13, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

function drawWeather(ctx, state, pal, t) {
  if (state.weather === 'rain') {
    ctx.strokeStyle = 'rgba(190,220,240,0.5)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 130; i++) {
      const x = (i * 97.3 + t * 190) % (W + 60) - 30;
      const y = (i * 61.7 + t * 620) % H;
      ctx.moveTo(x, y);
      ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
    // Rain rings on the surface.
    ctx.strokeStyle = 'rgba(220,242,250,0.4)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 173.7) % W;
      const phase = (t * 1.6 + i * 0.37) % 1;
      ctx.beginPath();
      ctx.ellipse(x, WATER_Y + 8 + (i % 6) * 15, 3 + phase * 13, 1 + phase * 3.6, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (state.weather === 'fog') {
    for (let i = 0; i < 5; i++) {
      const y = WATER_Y - 130 + i * 52;
      const xoff = Math.sin(t * 0.12 + i * 1.8) * 90;
      const grad = ctx.createLinearGradient(0, y - 34, 0, y + 34);
      grad.addColorStop(0, 'rgba(214,226,232,0)');
      grad.addColorStop(0.5, 'rgba(214,226,232,0.34)');
      grad.addColorStop(1, 'rgba(214,226,232,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(xoff - 120, y - 34, W + 240, 68);
    }
  } else if (state.weather === 'wind') {
    ctx.strokeStyle = 'rgba(235,246,250,0.34)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const y = 90 + i * 34;
      const x = ((i * 331 + t * 340) % (W + 320)) - 160;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 60, y - 9, x + 128, y + Math.sin(t * 3 + i) * 4);
      ctx.stroke();
    }
  }
}
