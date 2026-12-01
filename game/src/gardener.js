// Gardenkeeper gardener: movement, the watering can in hand, and the context
// action. One press does the sensible thing on the nearest plot: plant a seed
// on bare soil, water a thirsty crop, harvest a ripe one, clear a wilted one,
// or refill the can at the well. The gardener always carries the can — it is
// drawn in hand and its water level shows in the HUD.
import { GARDENER_SPEED, GARDENER_RADIUS, GARDEN_X, GARDEN_Y, PLOT_W, PLOT_H, PLOT_GAP, COLS, ROWS, CAN_MAX } from './config.js';
import { plantSeed, waterPlot, harvestPlot, clearPlot } from './crops.js';
import { plotIndex } from './state.js';

export const WELL = { x: 60, y: 660, r: 34 };

export function gardenBounds() {
  return {
    minX: GARDEN_X + 20,
    minY: GARDEN_Y + 20,
    maxX: GARDEN_X + COLS * (PLOT_W + PLOT_GAP) - PLOT_GAP - 20,
    // The gardener may also walk the bottom strip to reach the well.
    maxY: 696,
  };
}

export function nearestPlot(state) {
  let best = null;
  let bestD = Infinity;
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const cx = GARDEN_X + col * (PLOT_W + PLOT_GAP) + PLOT_W / 2;
      const cy = GARDEN_Y + row * (PLOT_H + PLOT_GAP) + PLOT_H / 2;
      const d = Math.hypot(state.gardener.x - cx, state.gardener.y - cy);
      if (d < bestD) {
        bestD = d;
        best = { col, row, dist: d };
      }
    }
  }
  return best;
}

export function plotAtPoint(x, y) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const px = GARDEN_X + col * (PLOT_W + PLOT_GAP);
      const py = GARDEN_Y + row * (PLOT_H + PLOT_GAP);
      if (x >= px && x <= px + PLOT_W && y >= py && y <= py + PLOT_H) return { col, row };
    }
  }
  return null;
}

export function moveGardener(state, vx, vy, dt, target) {
  const g = state.gardener;
  if (target) {
    // Click-to-walk: glide toward the clicked point.
    const dx = target.x - g.x;
    const dy = target.y - g.y;
    const d = Math.hypot(dx, dy);
    if (d > 6) {
      g.x += (dx / d) * GARDENER_SPEED * dt;
      g.y += (dy / d) * GARDENER_SPEED * dt;
      g.face = dx >= 0 ? 1 : -1;
      g.moving = true;
    } else {
      g.moving = false;
    }
  } else if (vx !== 0 || vy !== 0) {
    g.x += vx * GARDENER_SPEED * dt;
    g.y += vy * GARDENER_SPEED * dt;
    g.face = vx !== 0 ? Math.sign(vx) : g.face;
    g.moving = true;
  } else {
    g.moving = false;
  }
  const b = gardenBounds();
  g.x = Math.max(b.minX, Math.min(b.maxX, g.x));
  g.y = Math.max(b.minY, Math.min(b.maxY, g.y));
  if (g.actionFlash > 0) g.actionFlash -= dt;
}

// The context action on one plot. Returns the result for feedback text + sound.
export function actOnPlot(state, col, row) {
  const plot = state.plots[plotIndex(col, row)];
  const nearWell = Math.hypot(state.gardener.x - WELL.x, state.gardener.y - WELL.y) < 90;
  // Standing by the well with a thirsty can refills it before anything else.
  if (nearWell && state.canWater < CAN_MAX) {
    state.canWater = CAN_MAX;
    return { ok: true, why: 'Can refilled at the well' };
  }
  if (plot.wilted) return clearPlot(state, col, row);
  if (!plot.crop) return plantSeed(state, col, row);
  if (plot.stage >= 3) return harvestPlot(state, col, row);
  // Growing crop: water it if the can tool is chosen or the soil is dry.
  if (state.selectedTool === 'can' || plot.moisture < 0.6) return waterPlot(state, col, row);
  return waterPlot(state, col, row);
}

export function refillAtWell(state) {
  const nearWell = Math.hypot(state.gardener.x - WELL.x, state.gardener.y - WELL.y) < 90;
  if (!nearWell) return { ok: false, why: 'Stand by the well to refill' };
  if (state.canWater >= CAN_MAX) return { ok: false, why: 'Can is already full' };
  state.canWater = CAN_MAX;
  return { ok: true, why: 'Can refilled at the well' };
}

export function gardenerRadius() {
  return GARDENER_RADIUS;
}
