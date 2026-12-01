// Gardenkeeper game state: one plain object holding everything a save would need.
// Plots are a flat array of COLS*ROWS cells; each cell is empty or a crop record.
import { COLS, ROWS, START_COINS, CAN_MAX, CROP_ORDER, GARDEN_X, GARDEN_Y, PLOT_W, PLOT_H, PLOT_GAP } from './config.js';

export function createFreshState() {
  const plots = [];
  for (let i = 0; i < COLS * ROWS; i++) {
    plots.push({ crop: null, stage: 0, growth: 0, moisture: 0, matureDays: 0 });
  }
  return {
    screen: 'title', // title | playing | dayEnd | over
    day: 1, // 1..20
    dayTimeLeft: 90,
    coins: START_COINS,
    earned: 0,
    harvested: 0,
    planted: 0,
    watered: 0,
    seeds: { lettuce: 4, tomato: 3, pumpkin: 2 },
    harvest: { lettuce: 0, tomato: 0, pumpkin: 0 },
    canWater: CAN_MAX,
    selectedSeed: 'lettuce',
    selectedTool: 'seed', // seed | can | harvest
    gardener: { x: 640, y: 430, face: 1, moving: false, actionFlash: 0 },
    plots,
    particles: [],
    floatTexts: [],
    message: '',
    messageUntil: 0,
    dayEndTimer: 0,
    overReason: '',
    seed: 5,
  };
}

export function plotIndex(col, row) {
  return row * COLS + col;
}

export function plotCenter(col, row) {
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP) + PLOT_W / 2,
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP) + PLOT_H / 2,
  };
}

export function countPlotsByStage(state) {
  const counts = { empty: 0, seed: 0, sprout: 0, growing: 0, mature: 0, wilted: 0 };
  for (const p of state.plots) {
    if (!p.crop) counts.empty++;
    else if (p.wilted) counts.wilted++;
    else if (p.stage === 0) counts.seed++;
    else if (p.stage === 1) counts.sprout++;
    else if (p.stage === 2) counts.growing++;
    else counts.mature++;
  }
  return counts;
}

export function totalSeeds(state) {
  return CROP_ORDER.reduce((n, id) => n + state.seeds[id], 0);
}

export function totalHarvest(state) {
  return CROP_ORDER.reduce((n, id) => n + state.harvest[id], 0);
}
