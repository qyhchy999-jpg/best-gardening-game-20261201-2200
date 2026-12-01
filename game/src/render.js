// Gardenkeeper renderer: every pixel is drawn on one canvas, no image assets.
// Layout (1280x720): top bar with coins + season calendar, the 6x4 bed garden
// in the middle, a right panel with seed cards, watering-can gauge and the
// harvest basket, a bottom strip with the well and hints. The beds stay the hero.
import { CANVAS_W, CANVAS_H, COLS, ROWS, GARDEN_X, GARDEN_Y, PLOT_W, PLOT_H, PLOT_GAP, CROPS, CROP_ORDER, SEASONS, DAYS_PER_SEASON, TOTAL_DAYS, DAY_SECONDS, CAN_MAX } from './config.js';
import { seasonOfDay, calendarCells, dayInSeason } from './seasons.js';
import { cropValue } from './crops.js';
import { WELL } from './gardener.js';

// Right-panel hit areas, shared with main.js so clicks land where drawn.
export const PANEL_X = 940;
export const PANEL_W = 304;
export const SEED_CARD_Y = 122;
export const SEED_CARD_H = 96;
export const SEED_CARD_GAP = 10;
export const END_DAY_RECT = { x: PANEL_X, y: 628, w: PANEL_W, h: 48 };

export function seedCardRect(i) {
  return { x: PANEL_X, y: SEED_CARD_Y + i * (SEED_CARD_H + SEED_CARD_GAP), w: PANEL_W, h: SEED_CARD_H };
}

export function buyButtonRect(i) {
  const r = seedCardRect(i);
  return { x: r.x + r.w - 58, y: r.y + 30, w: 44, h: 36 };
}

export function hudHit(x, y) {
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const buy = buyButtonRect(i);
    if (x >= buy.x && x <= buy.x + buy.w && y >= buy.y && y <= buy.y + buy.h) return { type: 'buy', id: CROP_ORDER[i] };
    const card = seedCardRect(i);
    if (x >= card.x && x <= card.x + card.w && y >= card.y && y <= card.y + card.h) return { type: 'seed', id: CROP_ORDER[i] };
  }
  const e = END_DAY_RECT;
  if (x >= e.x && x <= e.x + e.w && y >= e.y && y <= e.y + e.h) return { type: 'endDay' };
  return null;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = '600', align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px system-ui, -apple-system, 'Segoe UI', sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

export function render(state, input) {
  const ctx = state._ctx;
  drawBackground(ctx, state);
  drawTopBar(ctx, state);
  drawGarden(ctx, state);
  drawWell(ctx, state);
  drawGardener(ctx, state);
  drawRightPanel(ctx, state);
  drawBottomBar(ctx, state);
  drawParticles(ctx, state);
  drawFloatTexts(ctx, state);
  if (state.screen === 'title') drawTitle(ctx, state);
  if (state.screen === 'dayEnd') drawDayEnd(ctx, state);
  if (state.screen === 'over') drawGameOver(ctx, state);
}

function drawBackground(ctx, state) {
  const season = seasonOfDay(state.day);
  const sky = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
  if (season.id === 'winter') { sky.addColorStop(0, '#cfe3ee'); sky.addColorStop(1, '#9db98a'); }
  else if (season.id === 'autumn') { sky.addColorStop(0, '#f6dfae'); sky.addColorStop(1, '#8fae6d'); }
  else { sky.addColorStop(0, '#bfe3a8'); sky.addColorStop(1, '#7fae62'); }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
  // Soft grass texture dots.
  ctx.fillStyle = 'rgba(0,0,0,0.05)';
  for (let i = 0; i < 90; i++) {
    const x = (i * 137) % CANVAS_W;
    const y = 110 + ((i * 89) % 480);
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = 'rgba(28, 52, 24, 0.92)';
  ctx.fillRect(0, 0, CANVAS_W, 96);
  const season = seasonOfDay(state.day);
  text(ctx, 'GARDENKEEPER', 36, 44, 30, '#f5efdc', '800');
  text(ctx, 'plant · water · harvest', 36, 70, 13, '#bcd6a8', '500');
  // Coins.
  ctx.fillStyle = '#f2b134';
  ctx.beginPath();
  ctx.arc(330, 42, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#7a5200';
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('¢', 330, 47);
  text(ctx, `${state.coins}`, 352, 48, 24, '#ffe9a8', '800');
  text(ctx, 'coins', 352, 70, 12, '#bcd6a8', '500');
  // Day + season.
  ctx.fillStyle = season.color;
  rr(ctx, 470, 20, 150, 52, 10);
  ctx.fill();
  text(ctx, season.name, 545, 42, 18, '#20301a', '800', 'center');
  text(ctx, `Day ${state.day} / ${TOTAL_DAYS} · day ${dayInSeason(state.day)} of ${DAYS_PER_SEASON}`, 545, 64, 12, '#20301a', '600', 'center');
  // Season calendar strip: one cell per day, today ringed.
  const cells = calendarCells(state.day);
  const cellW = 21;
  const cellH = 20;
  const startX = 660;
  const startY = 18;
  for (let i = 0; i < cells.length; i++) {
    const c = cells[i];
    const x = startX + i * (cellW + 2);
    ctx.fillStyle = c.isPast ? 'rgba(255,255,255,0.25)' : c.season.color;
    rr(ctx, x, startY, cellW, cellH, 4);
    ctx.fill();
    ctx.fillStyle = c.isPast ? 'rgba(255,255,255,0.6)' : '#20301a';
    ctx.font = '700 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(c.day), x + cellW / 2, startY + 14);
    if (c.isToday) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      rr(ctx, x - 1.5, startY - 1.5, cellW + 3, cellH + 3, 5);
      ctx.stroke();
    }
  }
  // Season labels under each group of 5.
  for (let s = 0; s < SEASONS.length; s++) {
    const x = startX + s * 5 * (cellW + 2) + (5 * (cellW + 2)) / 2;
    text(ctx, SEASONS[s].name.toUpperCase(), x, 58, 11, '#d8e8c8', '700', 'center');
  }
  text(ctx, 'SEASON CALENDAR', startX, 76, 11, '#9db98a', '700');
  // Day timer bar.
  const frac = Math.max(0, state.dayTimeLeft / DAY_SECONDS);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.fillRect(0, 96, CANVAS_W, 6);
  ctx.fillStyle = frac > 0.25 ? '#ffd94d' : '#ff7a59';
  ctx.fillRect(0, 96, CANVAS_W * frac, 6);
}

function drawGarden(ctx, state) {
  // Fence frame around the beds.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  rr(ctx, GARDEN_X - 12, GARDEN_Y - 12, COLS * (PLOT_W + PLOT_GAP) - PLOT_GAP + 24, ROWS * (PLOT_H + PLOT_GAP) - PLOT_GAP + 24, 14);
  ctx.fill();
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      drawPlot(ctx, state, col, row);
    }
  }
}

function drawPlot(ctx, state, col, row) {
  const x = GARDEN_X + col * (PLOT_W + PLOT_GAP);
  const y = GARDEN_Y + row * (PLOT_H + PLOT_GAP);
  const plot = state.plots[row * COLS + col];
  // Soil darkens with moisture.
  const wet = plot.moisture;
  const r = Math.round(122 - wet * 40);
  const g = Math.round(84 - wet * 22);
  const b = Math.round(50 - wet * 8);
  ctx.fillStyle = `rgb(${r},${g},${b})`;
  rr(ctx, x, y, PLOT_W, PLOT_H, 10);
  ctx.fill();
  // Soil furrows.
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let f = 1; f <= 3; f++) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + (f * PLOT_H) / 4);
    ctx.lineTo(x + PLOT_W - 10, y + (f * PLOT_H) / 4);
    ctx.stroke();
  }
  if (plot.crop) drawCrop(ctx, plot, x + PLOT_W / 2, y + PLOT_H / 2 + 6);
  // Highlight the plot the gardener is nearest to.
  if (state.screen === 'playing' && state.nearestPlot && state.nearestPlot.col === col && state.nearestPlot.row === row) {
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 6]);
    rr(ctx, x + 2, y + 2, PLOT_W - 4, PLOT_H - 4, 9);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

function drawCrop(ctx, plot, cx, cy) {
  const crop = CROPS[plot.crop];
  if (plot.wilted) {
    // Wilted: brown, drooping stems.
    ctx.strokeStyle = '#8a6d3b';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    for (const off of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(cx + off, cy + 26);
      ctx.quadraticCurveTo(cx + off + 6, cy + 2, cx + off - 8, cy - 12);
      ctx.stroke();
    }
    text(ctx, 'wilted', cx, cy + 46, 12, '#f0d9a0', '700', 'center');
    return;
  }
  if (plot.stage === 0) {
    // Seeds: three dots in a row.
    ctx.fillStyle = '#f5e6c8';
    for (const off of [-18, 0, 18]) {
      ctx.beginPath();
      ctx.arc(cx + off, cy + 18, 5, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  if (plot.stage === 1) {
    // Sprout: stem + two leaves.
    ctx.strokeStyle = crop.sprout;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 24);
    ctx.lineTo(cx, cy - 4);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * 10, cy - 6, 11, 6, dir * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  // Stages 2 and 3: a leafy bush; stage 3 adds fruit and a sparkle.
  const bush = plot.stage === 2 ? 1 : 1.18;
  ctx.fillStyle = crop.color;
  for (const [dx, dy, r] of [[-20, 8, 15], [0, -2, 18], [20, 8, 15], [-8, 14, 13], [10, 14, 13]]) {
    ctx.beginPath();
    ctx.arc(cx + dx * bush, cy + dy * bush, r * bush, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.stage === 3) {
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy] of [[-16, 2], [6, -8], [16, 10], [-2, 14]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.beginPath();
      ctx.arc(cx + dx - 2, cy + dy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
    text(ctx, 'RIPE!', cx, cy - 34, 13, '#fff3c4', '800', 'center');
  }
}

function drawWell(ctx, state) {
  const { x, y, r } = WELL;
  ctx.fillStyle = '#8d8d8d';
  ctx.beginPath();
  ctx.arc(x, y, r + 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#3f7fb5';
  ctx.beginPath();
  ctx.arc(x, y, r - 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.ellipse(x - 8, y - 8, 10, 6, -0.5, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'WELL', x, y + r + 20, 12, '#20301a', '800', 'center');
  const near = Math.hypot(state.gardener.x - x, state.gardener.y - y) < 90;
  if (near && state.canWater < CAN_MAX) {
    text(ctx, 'SPACE to refill can', x + 52, y + 4, 13, '#20301a', '700');
  }
}

function drawGardener(ctx, state) {
  const g = state.gardener;
  const bob = g.moving ? Math.sin(performance.now() / 90) * 2 : 0;
  const x = g.x;
  const y = g.y + bob;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(x, g.y + 24, 22, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Watering can in hand, on the facing side.
  const side = g.face >= 0 ? 1 : -1;
  const canX = x + side * 24;
  const canY = y + 2;
  ctx.fillStyle = '#2a9d8f';
  rr(ctx, canX - 11, canY - 7, 22, 15, 4);
  ctx.fill();
  ctx.strokeStyle = '#2a9d8f';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(canX + side * 10, canY - 2);
  ctx.lineTo(canX + side * 20, canY - 12);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(canX - side * 11, canY - 5);
  ctx.quadraticCurveTo(canX - side * 18, canY - 8, canX - side * 16, canY + 2);
  ctx.stroke();
  // Water droplets while watering.
  if (g.actionFlash > 0 && state.selectedTool === 'can') {
    ctx.fillStyle = '#7ec8f7';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(canX + side * (24 + i * 5), canY - 6 + i * 7, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Body: blue overalls.
  ctx.fillStyle = '#3a6fd8';
  ctx.beginPath();
  ctx.arc(x, y + 6, 20, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2c89b';
  ctx.beginPath();
  ctx.arc(x, y - 16, 12, 0, Math.PI * 2);
  ctx.fill();
  // Straw hat.
  ctx.fillStyle = '#e8c15a';
  ctx.beginPath();
  ctx.ellipse(x, y - 22, 20, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 24, 9, Math.PI, 0);
  ctx.fill();
}

function drawRightPanel(ctx, state) {
  // Seed cards.
  text(ctx, 'SEEDS — click to pick, + to buy', PANEL_X, 114, 13, '#20301a', '800');
  const season = seasonOfDay(state.day);
  for (let i = 0; i < CROP_ORDER.length; i++) {
    const id = CROP_ORDER[i];
    const crop = CROPS[id];
    const r = seedCardRect(i);
    const selected = state.selectedSeed === id;
    ctx.fillStyle = selected ? '#fff8e0' : 'rgba(255,255,255,0.88)';
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#f2b134' : 'rgba(0,0,0,0.15)';
    ctx.lineWidth = selected ? 3 : 1.5;
    rr(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.stroke();
    // Crop icon: mini bush + fruit.
    ctx.fillStyle = crop.color;
    ctx.beginPath();
    ctx.arc(r.x + 30, r.y + 34, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(r.x + 34, r.y + 30, 5, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, crop.name, r.x + 54, r.y + 30, 17, '#20301a', '800');
    text(ctx, `${crop.key} · ${crop.growSeconds}s · worth ${crop.value}¢`, r.x + 54, r.y + 52, 12, '#5a6b52', '600');
    const bonus = season.bonusCrop === id;
    text(ctx, bonus ? `★ ${season.name} bonus x2` : crop.blurb, r.x + 54, r.y + 71, 12, bonus ? '#b97f14' : '#5a6b52', bonus ? '800' : '500');
    text(ctx, `owned x${state.seeds[id]}`, r.x + 54, r.y + 89, 12, '#20301a', '700');
    // Buy button.
    const buy = buyButtonRect(i);
    ctx.fillStyle = '#3a6fd8';
    rr(ctx, buy.x, buy.y, buy.w, buy.h, 8);
    ctx.fill();
    text(ctx, `+${crop.seedCost}¢`, buy.x + buy.w / 2, buy.y + 24, 13, '#ffffff', '800', 'center');
  }
  // Watering can gauge.
  const gy = 458;
  text(ctx, 'WATERING CAN — in hand', PANEL_X, gy, 13, '#20301a', '800');
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  rr(ctx, PANEL_X, gy + 10, PANEL_W, 26, 8);
  ctx.fill();
  ctx.fillStyle = '#3f9fd8';
  const wfrac = state.canWater / CAN_MAX;
  if (wfrac > 0) {
    rr(ctx, PANEL_X + 3, gy + 13, (PANEL_W - 6) * wfrac, 20, 6);
    ctx.fill();
  }
  text(ctx, `${state.canWater} / ${CAN_MAX} water`, PANEL_X + PANEL_W / 2, gy + 29, 13, '#20301a', '800', 'center');
  text(ctx, 'refill at the well, bottom left', PANEL_X, gy + 56, 12, '#4a5a44', '500');
  // Harvest basket.
  const hy = 538;
  text(ctx, 'HARVEST BASKET', PANEL_X, hy, 13, '#20301a', '800');
  ctx.fillStyle = 'rgba(255,255,255,0.88)';
  rr(ctx, PANEL_X, hy + 10, PANEL_W, 58, 10);
  ctx.fill();
  let hx = PANEL_X + 16;
  for (const id of CROP_ORDER) {
    ctx.fillStyle = CROPS[id].fruit;
    ctx.beginPath();
    ctx.arc(hx + 8, hy + 39, 8, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, `${CROPS[id].name} x${state.harvest[id]}`, hx + 20, hy + 44, 13, '#20301a', '700');
    hx += 102;
  }
  // End day button.
  const e = END_DAY_RECT;
  ctx.fillStyle = '#2e7d32';
  rr(ctx, e.x, e.y, e.w, e.h, 10);
  ctx.fill();
  text(ctx, 'END DAY  (N)', e.x + e.w / 2, e.y + 31, 17, '#ffffff', '800', 'center');
}

function drawBottomBar(ctx, state) {
  const msg = state.message && performance.now() < state.messageUntil ? state.message : hintFor(state);
  ctx.fillStyle = 'rgba(28, 52, 24, 0.85)';
  rr(ctx, 140, 626, 774, 62, 10);
  ctx.fill();
  text(ctx, msg, 158, 652, 14, '#f5efdc', '600');
  text(ctx, 'Move WASD / arrows · Click a plot to plant, water or harvest · 1-3 seeds · N end day · R restart · M mute', 158, 674, 12, '#bcd6a8', '500');
}

function hintFor(state) {
  if (state.screen !== 'playing') return 'Welcome to Gardenkeeper!';
  const p = state.nearestPlot;
  if (!p) return 'Walk to a bed and press SPACE.';
  const plot = state.plots[p.row * COLS + p.col];
  if (!plot.crop) return `Empty bed — SPACE plants ${CROPS[state.selectedSeed].name} (own x${state.seeds[state.selectedSeed]}).`;
  if (plot.wilted) return 'Wilted crop — SPACE clears it.';
  if (plot.stage >= 3) return `${CROPS[plot.crop].name} is RIPE — SPACE harvests it for ${cropValue(state, plot.crop)} coins!`;
  if (plot.moisture < 0.6) return `${CROPS[plot.crop].name} is thirsty — SPACE waters it.`;
  return `${CROPS[plot.crop].name} is growing — keep it watered.`;
}

function drawParticles(ctx, state) {
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloatTexts(ctx, state) {
  for (const f of state.floatTexts) {
    ctx.globalAlpha = Math.max(0, f.life / f.maxLife);
    text(ctx, f.text, f.x, f.y, 18, '#fff3c4', '800', 'center');
  }
  ctx.globalAlpha = 1;
}

function overlay(ctx, alpha) {
  ctx.fillStyle = `rgba(20, 36, 18, ${alpha})`;
  ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
}

function drawTitle(ctx, state) {
  overlay(ctx, 0.45);
  ctx.fillStyle = 'rgba(255,248,224,0.97)';
  rr(ctx, 290, 130, 700, 440, 18);
  ctx.fill();
  text(ctx, 'GARDENKEEPER', 640, 210, 52, '#2e7d32', '800', 'center');
  text(ctx, 'A tiny garden, four seasons, one watering can.', 640, 250, 18, '#4a5a44', '600', 'center');
  const lines = [
    'Walk with WASD / arrows or click anywhere — your gardener carries the can.',
    'SPACE on a bed: plant a seed · water a thirsty crop · harvest a ripe one.',
    'Crops grow only on moist soil. Water carries into the next day.',
    'Each season pays double for one crop — plant what the season rewards.',
    'Ripe crops left a day too long wilt. 20 days make a year. Earn all you can!',
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 300 + i * 30, 15, '#20301a', '600', 'center'));
  text(ctx, 'CLICK OR PRESS SPACE TO START', 640, 500, 20, '#2e7d32', '800', 'center');
  text(ctx, '1-3 pick seeds · N end day · R restart · M mute', 640, 534, 13, '#5a6b52', '600', 'center');
}

function drawDayEnd(ctx, state) {
  overlay(ctx, 0.45);
  ctx.fillStyle = 'rgba(255,248,224,0.97)';
  rr(ctx, 390, 220, 500, 260, 18);
  ctx.fill();
  text(ctx, `Day ${state.day - 1} done`, 640, 290, 34, '#2e7d32', '800', 'center');
  text(ctx, state.daySummary || '', 640, 330, 16, '#20301a', '600', 'center');
  text(ctx, `Coins: ${state.coins}  ·  Earned so far: ${state.earned}  ·  Harvested: ${state.harvested}`, 640, 370, 16, '#20301a', '600', 'center');
  const next = state.day <= TOTAL_DAYS ? `Next: Day ${state.day} — ${seasonOfDay(state.day).name}` : 'Year complete!';
  text(ctx, next, 640, 410, 16, '#4a5a44', '600', 'center');
  text(ctx, 'CLICK OR PRESS SPACE TO CONTINUE', 640, 450, 16, '#2e7d32', '800', 'center');
}

function drawGameOver(ctx, state) {
  overlay(ctx, 0.55);
  ctx.fillStyle = 'rgba(255,248,224,0.97)';
  rr(ctx, 340, 150, 600, 400, 18);
  ctx.fill();
  text(ctx, 'THE YEAR IS OVER', 640, 220, 38, '#2e7d32', '800', 'center');
  text(ctx, `Final earnings: ${state.earned} coins`, 640, 280, 24, '#20301a', '800', 'center');
  text(ctx, `Crops planted: ${state.planted}  ·  Watered: ${state.watered}  ·  Harvested: ${state.harvested}`, 640, 320, 16, '#20301a', '600', 'center');
  text(ctx, `Seeds left: ${state.seeds.lettuce + state.seeds.tomato + state.seeds.pumpkin}  ·  Basket: ${state.harvest.lettuce + state.harvest.tomato + state.harvest.pumpkin}`, 640, 350, 16, '#20301a', '600', 'center');
  const verdict = state.earned >= 250 ? 'A legendary harvest! The village feasts all winter.'
    : state.earned >= 150 ? 'A fine year — the garden provided well.'
    : state.earned >= 80 ? 'A modest year. The soil remembers every drop.'
    : 'A lean year. Next spring, water earlier and plant for the season.';
  text(ctx, verdict, 640, 400, 16, '#4a5a44', '600', 'center');
  text(ctx, 'PRESS R TO PLANT AGAIN', 640, 470, 20, '#2e7d32', '800', 'center');
}
