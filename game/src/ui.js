// Bellwater Ledger — the interface: a top bar that keeps the day's accounts
// (clock, weather, coins, catches counted, level), spot tabs, the contract
// tracker, power and tension meters that make the fight readable, the catch
// card, and three panels — the dockside shop, the species ledger, and the
// contract board. Every clickable thing registers a button for main.js.

import { SPECIES, SPOTS, RODS, LINES, BAITS, RARITY, weatherById, phaseOf, PHASE_LABEL } from './data.js';
import { clamp, clockLabel } from './state.js';
import { W, H } from './fishing.js';
import { drawFish } from './render.js';

const INK = '#f4ecd9';
const DIM = 'rgba(244,236,217,0.72)';
const PANEL = 'rgba(13,26,38,0.88)';
const PANEL_EDGE = 'rgba(232,200,116,0.55)';
const GOLD = '#e8c874';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function panel(ctx, x, y, w, h, fill = PANEL) {
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}
function text(ctx, str, x, y, size = 17, color = INK, align = 'left', weight = 600) {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
function button(ctx, buttons, x, y, w, h, label, action, opts = {}) {
  const active = opts.active;
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = active ? 'rgba(232,200,116,0.92)' : opts.disabled ? 'rgba(40,54,68,0.75)' : 'rgba(24,44,60,0.88)';
  ctx.fill();
  ctx.strokeStyle = active ? '#fff2cf' : PANEL_EDGE;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, opts.size || 15.5, active ? '#2a1f08' : opts.disabled ? 'rgba(244,236,217,0.4)' : INK, 'center', 700);
  if (!opts.disabled) buttons.push({ x, y, w, h, action, data: opts.data });
}

export function drawUI(ctx, state) {
  const buttons = [];
  drawTopBar(ctx, state);
  drawSpotTabs(ctx, state, buttons);
  drawQuestTracker(ctx, state);
  drawBottomBar(ctx, state, buttons);
  if (state.phase === 'charging') drawPowerMeter(ctx, state);
  if (state.phase === 'fighting') drawTensionMeter(ctx, state);
  if (state.phase === 'caught' && state.lastCatch) drawCatchCard(ctx, state, buttons);
  if (state.panel === 'shop') drawShop(ctx, state, buttons);
  if (state.panel === 'ledger') drawLedger(ctx, state, buttons);
  if (state.panel === 'quests') drawQuests(ctx, state, buttons);
  return buttons;
}

function drawTopBar(ctx, state) {
  panel(ctx, 14, 12, W - 28, 54);
  text(ctx, 'BELLWATER LEDGER', 30, 32, 21, GOLD, 'left', 900);
  text(ctx, 'fishing the drowned chapel lake', 30, 53, 12.5, DIM, 'left', 400);
  const phase = phaseOf(state.clock / 60);
  const weather = weatherById(state.weather);
  const bell = phase === 'dawn' || phase === 'dusk';
  text(ctx, `Day ${state.day}   ${clockLabel(state)}`, 392, 32, 20, INK, 'left', 800);
  text(ctx, `${PHASE_LABEL[phase]}${bell ? ' — rare fish stir' : ''} · ${weather.name}`, 392, 53, 13.5, bell ? '#ffd98a' : DIM);
  // Coins, catches counted, day's worth: the three numbers the brief asks for.
  text(ctx, `${state.coins} coins`, 760, 32, 20, '#ffd98a', 'left', 800);
  text(ctx, `today ${state.dayValue}c · all-time ${state.totalValue}c`, 760, 53, 13, DIM);
  text(ctx, `Catches ${state.catches}`, 1006, 32, 20, INK, 'left', 800);
  text(ctx, `${state.dayCatches} today · ${Object.keys(state.log).length}/16 species`, 1006, 53, 13, DIM);
  // Level and xp.
  text(ctx, `Lv ${state.level}`, 1196, 30, 19, GOLD, 'center', 900);
  rr(ctx, 1152, 46, 88, 8, 4);
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  ctx.fill();
  rr(ctx, 1152, 46, 88 * clamp(state.xp / (state.level * 90), 0, 1), 8, 4);
  ctx.fillStyle = GOLD;
  ctx.fill();
}

function drawSpotTabs(ctx, state, buttons) {
  let y = 80;
  for (let i = 0; i < SPOTS.length; i++) {
    const spot = SPOTS[i];
    const unlocked = state.unlockedSpots.includes(spot.id);
    const here = state.spotId === spot.id;
    panel(ctx, 14, y, 218, 52, here ? 'rgba(64,48,18,0.92)' : PANEL);
    text(ctx, `${i + 1}. ${spot.name}`, 28, y + 18, 16.5, here ? '#ffe9b0' : INK, 'left', 800);
    text(ctx, unlocked ? (here ? 'you are here' : 'click to travel') : `${spot.unlockCost}c · level ${spot.unlockLevel} — shop`, 28, y + 38, 12.5, DIM);
    if (unlocked && !here) buttons.push({ x: 14, y, w: 218, h: 52, action: 'travel', data: spot.id });
    y += 60;
  }
}

function drawQuestTracker(ctx, state) {
  const x = W - 322; const y = 80;
  panel(ctx, x, y, 308, 34 + state.quests.length * 27);
  text(ctx, 'CONTRACTS', x + 16, y + 19, 14, GOLD, 'left', 900);
  text(ctx, 'Q', x + 292, y + 19, 12.5, DIM, 'right');
  state.quests.forEach((q, i) => {
    const qy = y + 44 + i * 27;
    text(ctx, q.done ? '✓' : '○', x + 16, qy, 15, q.done ? '#7fd08c' : DIM);
    const progress = q.kind === 'value' ? `${Math.min(q.have, q.need)}/${q.need}c` : `${Math.min(q.have, q.need)}/${q.need}`;
    text(ctx, q.label, x + 38, qy, 14.5, q.done ? 'rgba(244,236,217,0.5)' : INK);
    text(ctx, q.done ? `+${q.reward}c` : progress, x + 292, qy, 13.5, q.done ? '#7fd08c' : DIM, 'right');
  });
}

function drawBottomBar(ctx, state, buttons) {
  panel(ctx, 14, H - 64, W - 28, 52);
  // Message line: what the lake is telling you right now.
  text(ctx, state.message, 30, H - 47, 16.5, INK, 'left', 600);
  const rod = RODS.find((r) => r.id === state.rodId);
  const line = LINES.find((l) => l.id === state.lineId);
  text(ctx, `${rod.name} · ${line.name}`, 30, H - 25, 12.5, DIM);
  // Bait selector.
  let bx = 538;
  text(ctx, 'BAIT', bx, H - 47, 11.5, GOLD, 'left', 900);
  for (const bait of BAITS) {
    const stock = state.baitStock[bait.id] || 0;
    const active = state.baitId === bait.id;
    const short = { crumb: 'Crumb', worm: 'Worm', spinner: 'Spinner', glowworm: 'Glow', crab: 'Crab' }[bait.id];
    button(ctx, buttons, bx, H - 38, 78, 26, `${short} ×${stock}`, 'bait', {
      data: bait.id, active, disabled: stock <= 0 && !active, size: 12.5,
    });
    bx += 82;
  }
  // Panel buttons.
  button(ctx, buttons, W - 322, H - 56, 86, 36, 'Shop (B)', 'panel', { data: 'shop', active: state.panel === 'shop' });
  button(ctx, buttons, W - 228, H - 56, 96, 36, 'Ledger (L)', 'panel', { data: 'ledger', active: state.panel === 'ledger' });
  button(ctx, buttons, W - 124, H - 56, 110, 36, 'Sleep →', 'sleep');
}

function drawPowerMeter(ctx, state) {
  const x = W / 2 - 210; const y = H - 128;
  panel(ctx, x, y, 420, 52);
  text(ctx, 'CAST POWER — release to throw', W / 2, y + 15, 13.5, GOLD, 'center', 900);
  rr(ctx, x + 18, y + 28, 384, 14, 7);
  const grad = ctx.createLinearGradient(x + 18, 0, x + 402, 0);
  grad.addColorStop(0, '#5fb6e8');
  grad.addColorStop(0.65, '#7fd08c');
  grad.addColorStop(0.88, '#ffd94d');
  grad.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = grad;
  ctx.fill();
  const px = x + 18 + state.cast.power * 384;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(px - 3, y + 24, 6, 22);
  text(ctx, 'shallows', x + 20, y + 15, 11.5, DIM);
  text(ctx, 'the deep', x + 400, y + 15, 11.5, DIM, 'right');
}

function drawTensionMeter(ctx, state) {
  const cast = state.cast;
  const x = W / 2 - 260; const y = 84;
  panel(ctx, x, y, 520, 86);
  const sp = cast.species;
  text(ctx, `${sp.name} — ${cast.sizeCm} cm`, x + 20, y + 20, 18, INK, 'left', 800);
  text(ctx, `${cast.distance.toFixed(1)} m of line out`, x + 500, y + 20, 15, DIM, 'right');
  // Tension bar with the snap zone marked.
  rr(ctx, x + 20, y + 36, 480, 17, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const tw = 480 * clamp(cast.tension / 100, 0, 1);
  const tgrad = ctx.createLinearGradient(x + 20, 0, x + 500, 0);
  tgrad.addColorStop(0, '#7fd08c');
  tgrad.addColorStop(0.55, '#ffd94d');
  tgrad.addColorStop(0.82, '#ff9a4d');
  tgrad.addColorStop(1, '#ff5a3c');
  rr(ctx, x + 20, y + 36, Math.max(10, tw), 17, 8);
  ctx.fillStyle = tgrad;
  ctx.fill();
  ctx.fillStyle = 'rgba(255,90,60,0.5)';
  ctx.fillRect(x + 20 + 480 * 0.86, y + 34, 480 * 0.14, 21);
  text(ctx, 'TENSION', x + 26, y + 45, 11.5, '#16222e', 'left', 900);
  text(ctx, 'SNAP', x + 494, y + 45, 11.5, '#ffffff', 'right', 900);
  // Fish stamina + the surge call, the read that wins the fight.
  rr(ctx, x + 20, y + 60, 300, 10, 5);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  rr(ctx, x + 20, y + 60, 300 * clamp(cast.stamina / 140, 0, 1), 10, 5);
  ctx.fillStyle = '#5fb6e8';
  ctx.fill();
  text(ctx, 'fish stamina', x + 26, y + 65, 10.5, '#0e2233', 'left', 900);
  if (cast.surgePhase === 'telegraph') {
    text(ctx, 'IT GATHERS — ease off…', x + 500, y + 65, 16, '#ffd94d', 'right', 900);
  } else if (cast.surgePhase === 'surge') {
    text(ctx, 'SURGE! RELEASE!', x + 500, y + 65, 17, '#ff7a4d', 'right', 900);
  } else {
    text(ctx, 'hold to reel', x + 500, y + 65, 14.5, '#a8dcb0', 'right', 700);
  }
}

function drawCatchCard(ctx, state, buttons) {
  const c = state.lastCatch;
  const x = W / 2 - 250; const y = 118;
  panel(ctx, x, y, 500, 300, 'rgba(16,32,46,0.94)');
  const rar = RARITY[c.species.rarity];
  text(ctx, c.isNew ? '★ NEW SPECIES FOR THE LEDGER ★' : 'CAUGHT AND COUNTED', W / 2, y + 28, 15, GOLD, 'center', 900);
  drawFish(ctx, c.species, W / 2, y + 108, 250, 1, state.time, {});
  text(ctx, c.species.name, W / 2, y + 178, 31, INK, 'center', 900);
  text(ctx, `${'★'.repeat(rar.stars)} ${rar.name}`, W / 2, y + 206, 16, rar.color, 'center', 800);
  text(ctx, `${c.sizeCm} cm · ${c.weightKg.toFixed(2)} kg${c.isBest ? ' · personal best!' : ''}`, W / 2, y + 232, 17, INK, 'center');
  text(ctx, `worth ${c.value} coins · +${c.xpGain} xp${c.levelled ? ` · LEVEL ${state.level}!` : ''}`, W / 2, y + 256, 16, '#ffd98a', 'center', 700);
  text(ctx, `catch #${state.catches} · today ${state.dayCatches} fish, ${state.dayValue} coins`, W / 2, y + 280, 14, DIM, 'center');
  button(ctx, buttons, W / 2 - 110, y + 306, 220, 38, 'Cast again (Space)', 'dismiss-catch', { active: true });
}

function panelShell(ctx, state, buttons, title, subtitle) {
  ctx.fillStyle = 'rgba(5,12,20,0.45)';
  ctx.fillRect(0, 0, W, H);
  const x = 150; const y = 76; const w = W - 300; const h = H - 152;
  panel(ctx, x, y, w, h, 'rgba(12,25,37,0.96)');
  text(ctx, title, x + 30, y + 34, 27, GOLD, 'left', 900);
  text(ctx, subtitle, x + 30, y + 62, 15, DIM);
  text(ctx, `${state.coins} coins`, x + w - 110, y + 34, 21, '#ffd98a', 'right', 800);
  button(ctx, buttons, x + w - 84, y + 18, 58, 34, 'Close', 'panel', { data: null });
  return { x, y, w, h };
}

function shopRow(ctx, state, buttons, x, y, w, name, detail, rightLabel, action, data, opts = {}) {
  rr(ctx, x, y, w, 44, 10);
  ctx.fillStyle = opts.equipped ? 'rgba(64,48,18,0.85)' : 'rgba(255,255,255,0.055)';
  ctx.fill();
  ctx.strokeStyle = opts.equipped ? PANEL_EDGE : 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  text(ctx, name, x + 14, y + 15, 15.5, INK, 'left', 800);
  text(ctx, detail, x + 14, y + 33, 12, DIM);
  button(ctx, buttons, x + w - 118, y + 7, 106, 30, rightLabel, action, {
    data, active: opts.equipped, disabled: opts.disabled, size: 13.5,
  });
}

function drawShop(ctx, state, buttons) {
  const { x, y, w } = panelShell(ctx, state, buttons, 'DOCKSIDE SHOP', 'Gear changes the cast, the fight, and which fish answer. Baits are spent per cast.');
  const colW = (w - 78) / 2;
  let ly = y + 92;
  text(ctx, 'RODS — reach & control', x + 30, ly, 15, GOLD, 'left', 900);
  ly += 14;
  for (const rod of RODS) {
    const owned = state.ownedRods.includes(rod.id);
    const equipped = state.rodId === rod.id;
    shopRow(ctx, state, buttons, x + 30, ly, colW, rod.name,
      `${rod.tagline} Reach ${Math.round(rod.reach * 100)}%, control ×${rod.control}.`,
      equipped ? 'Equipped' : owned ? 'Equip' : `${rod.cost}c`,
      'buy-rod', rod.id, { equipped, disabled: !owned && state.coins < rod.cost });
    ly += 50;
  }
  text(ctx, 'LINE — tension ceiling', x + 30, ly + 6, 15, GOLD, 'left', 900);
  ly += 20;
  for (const line of LINES) {
    const owned = state.ownedLines.includes(line.id);
    const equipped = state.lineId === line.id;
    shopRow(ctx, state, buttons, x + 30, ly, colW, line.name,
      `${line.tagline} Strength ×${line.strength}.`,
      equipped ? 'Equipped' : owned ? 'Equip' : `${line.cost}c`,
      'buy-line', line.id, { equipped, disabled: !owned && state.coins < line.cost });
    ly += 50;
  }
  let ry = y + 92;
  const rx = x + 48 + colW;
  text(ctx, 'BAIT — stock up (×5)', rx, ry, 15, GOLD, 'left', 900);
  ry += 14;
  for (const bait of BAITS) {
    const stock = state.baitStock[bait.id] || 0;
    shopRow(ctx, state, buttons, rx, ry, colW, `${bait.name}  ×${stock}`,
      bait.tagline,
      `5 for ${bait.cost * 5}c`, 'buy-bait', bait.id,
      { disabled: state.coins < bait.cost * 5 });
    ry += 50;
  }
  text(ctx, 'SPOTS — open new water', rx, ry + 6, 15, GOLD, 'left', 900);
  ry += 20;
  for (const spot of SPOTS) {
    const unlocked = state.unlockedSpots.includes(spot.id);
    const gated = state.level < spot.unlockLevel;
    shopRow(ctx, state, buttons, rx, ry, colW, spot.name,
      unlocked ? spot.tagline : `${spot.tagline} Needs level ${spot.unlockLevel}.`,
      unlocked ? (state.spotId === spot.id ? 'Here' : 'Travel') : `${spot.unlockCost}c`,
      unlocked ? 'travel' : 'buy-spot', spot.id,
      { equipped: state.spotId === spot.id, disabled: !unlocked && (gated || state.coins < spot.unlockCost) });
    ry += 50;
  }
}

function drawLedger(ctx, state, buttons) {
  const { x, y, w } = panelShell(ctx, state, buttons, 'THE LEDGER',
    `Day ${state.day}: ${state.dayCatches} fish worth ${state.dayValue} coins · all-time ${state.catches} fish, ${state.totalValue} coins · ${Object.keys(state.log).length} of 16 species entered.`);
  const cols = 4;
  const cellW = (w - 60 - (cols - 1) * 14) / cols;
  const cellH = 100;
  SPECIES.forEach((sp, i) => {
    const cx = x + 30 + (i % cols) * (cellW + 14);
    const cy = y + 92 + Math.floor(i / cols) * (cellH + 12);
    const entry = state.log[sp.id];
    rr(ctx, cx, cy, cellW, cellH, 11);
    ctx.fillStyle = entry ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.028)';
    ctx.fill();
    ctx.strokeStyle = entry ? RARITY[sp.rarity].color : 'rgba(255,255,255,0.1)';
    ctx.lineWidth = entry ? 1.6 : 1;
    ctx.stroke();
    if (entry) {
      drawFish(ctx, sp, cx + cellW / 2, cy + 30, 92, 1, state.time + i, {});
      text(ctx, sp.name, cx + cellW / 2, cy + 62, 15, INK, 'center', 800);
      text(ctx, `${'★'.repeat(RARITY[sp.rarity].stars)} ×${entry.count} · best ${entry.bestCm}cm · ${entry.totalValue}c`,
        cx + cellW / 2, cy + 79, 12.5, DIM, 'center');
      text(ctx, sp.blurb, cx + cellW / 2, cy + 93, 9.5, 'rgba(244,236,217,0.55)', 'center', 400);
    } else {
      ctx.globalAlpha = 0.4;
      drawFish(ctx, sp, cx + cellW / 2, cy + 30, 92, 1, state.time + i, { silhouette: true });
      ctx.globalAlpha = 1;
      text(ctx, '— not yet entered —', cx + cellW / 2, cy + 62, 14, DIM, 'center', 700);
      const spotNames = sp.spots.map((id) => SPOTS.find((s) => s.id === id).name).join(' · ');
      text(ctx, `${spotNames} · ${sp.time}`, cx + cellW / 2, cy + 80, 11.5, 'rgba(244,236,217,0.55)', 'center');
    }
  });
}

function drawQuests(ctx, state, buttons) {
  const { x, y, w } = panelShell(ctx, state, buttons, 'CONTRACT BOARD',
    'The village kitchens pay over the odds for the right fish. A fresh board every dawn.');
  let qy = y + 104;
  for (const q of state.quests) {
    rr(ctx, x + 30, qy, w - 60, 74, 12);
    ctx.fillStyle = q.done ? 'rgba(60,90,60,0.35)' : 'rgba(255,255,255,0.06)';
    ctx.fill();
    ctx.strokeStyle = q.done ? '#7fd08c' : PANEL_EDGE;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    text(ctx, q.done ? '✓ ' + q.label : q.label, x + 56, qy + 26, 21, INK, 'left', 800);
    const progress = q.kind === 'value'
      ? `${Math.min(q.have, q.need)} of ${q.need} coins of fish today`
      : `${Math.min(q.have, q.need)} of ${q.need} landed`;
    text(ctx, q.done ? 'Paid into your purse.' : progress, x + 56, qy + 52, 15, DIM);
    text(ctx, `reward ${q.reward}c`, x + w - 56, qy + 37, 19, q.done ? '#7fd08c' : '#ffd98a', 'right', 800);
    qy += 88;
  }
  text(ctx, 'How the lake works', x + 30, qy + 12, 18, GOLD, 'left', 900);
  const tips = [
    'Hold mouse or Space to charge the cast, release to throw. Far casts fish deep water.',
    'Nibbles dip the bobber — wait for the splash and the !, then strike fast.',
    'In the fight, hold to reel and RELEASE on the surge, or the tension snaps your line.',
    'Dawn and dusk are bell hours: rare fish stir. Fog emboldens them further; rain wakes the surface.',
    'Match bait, spot and hour to the ledger hints, sell nothing — every catch pays on landing.',
  ];
  tips.forEach((tip, i) => text(ctx, `•  ${tip}`, x + 34, qy + 42 + i * 25, 15, INK));
  button(ctx, buttons, x + w - 250, qy + 96, 220, 40, 'Sleep to dawn →', 'sleep', { active: true });
}
