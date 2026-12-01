// Gardenkeeper shot poses: deterministic staged states for screenshots.
// ?shot=start  title screen over a fresh spring garden
// ?shot=play   mid-game: beds at every stage, gardener mid-garden with the can,
//              seeds + harvest in the HUD, season calendar on top (the cover)
// ?shot=harvest  a late-summer garden full of ripe crops, basket half full
// ?shot=season  autumn, day 13: orange palette, pumpkins everywhere
// ?shot=end    game over after a full year
// Each pose also sets window.__shotReady so the screenshot script can wait.
import { createRng } from './random.js';

function setPlot(state, col, row, cropId, stage, moisture) {
  const plot = state.plots[row * 6 + col];
  plot.crop = cropId;
  plot.stage = stage;
  plot.growth = (stage + 0.5) / 4;
  plot.moisture = moisture;
  plot.matureDays = 0;
  plot.wilted = false;
}

function scatterGarden(state, seed, plan) {
  // plan: list of [cropId, stage, moisture] cycled across the beds in a
  // seeded shuffle, so every pose shows a believable mixed garden.
  const rng = createRng(seed);
  const order = [...state.plots.keys()];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  plan.forEach(([cropId, stage, moisture], i) => {
    const idx = order[i % order.length];
    const col = idx % 6;
    const row = Math.floor(idx / 6);
    setPlot(state, col, row, cropId, stage, moisture);
  });
}

export function applyShot(state, shot, seed) {
  if (shot === 'start') {
    state.screen = 'title';
    scatterGarden(state, seed, [
      ['lettuce', 0, 0.5], ['lettuce', 1, 0.8], ['tomato', 1, 0.7],
      ['lettuce', 2, 0.9], ['tomato', 0, 0.4], ['pumpkin', 1, 0.6],
    ]);
    state.gardener.x = 640;
    state.gardener.y = 430;
    return;
  }
  if (shot === 'harvest') {
    state.screen = 'playing';
    state.day = 8;
    state.dayTimeLeft = 41;
    state.coins = 86;
    state.earned = 104;
    state.harvested = 9;
    state.seeds = { lettuce: 3, tomato: 2, pumpkin: 1 };
    state.harvest = { lettuce: 5, tomato: 3, pumpkin: 1 };
    state.canWater = 6;
    state.selectedSeed = 'tomato';
    scatterGarden(state, seed, [
      ['tomato', 3, 0.9], ['tomato', 3, 0.8], ['lettuce', 3, 0.9],
      ['pumpkin', 3, 0.7], ['tomato', 2, 1], ['lettuce', 2, 0.8],
      ['pumpkin', 2, 0.9], ['tomato', 3, 0.6], ['lettuce', 1, 0.7],
      ['pumpkin', 1, 0.8], ['tomato', 1, 0.9], ['lettuce', 0, 0.5],
    ]);
    state.gardener.x = 520;
    state.gardener.y = 380;
    state.gardener.face = 1;
    burstHarvest(state);
    return;
  }
  if (shot === 'season') {
    state.screen = 'playing';
    state.day = 13;
    state.dayTimeLeft = 62;
    state.coins = 132;
    state.earned = 168;
    state.harvested = 14;
    state.seeds = { lettuce: 2, tomato: 2, pumpkin: 4 };
    state.harvest = { lettuce: 6, tomato: 5, pumpkin: 3 };
    state.canWater = 8;
    state.selectedSeed = 'pumpkin';
    scatterGarden(state, seed, [
      ['pumpkin', 3, 0.8], ['pumpkin', 2, 1], ['pumpkin', 1, 0.7],
      ['tomato', 3, 0.6], ['tomato', 2, 0.9], ['lettuce', 2, 0.8],
      ['pumpkin', 3, 0.9], ['lettuce', 3, 0.5], ['tomato', 1, 0.8],
      ['pumpkin', 0, 0.4], ['lettuce', 1, 0.7], ['tomato', 0, 0.5],
    ]);
    // One wilted pumpkin shows the wilt mechanic.
    setPlot(state, 5, 3, 'pumpkin', 3, 0);
    state.plots[3 * 6 + 5].wilted = true;
    state.gardener.x = 700;
    state.gardener.y = 340;
    state.gardener.face = -1;
    return;
  }
  if (shot === 'end') {
    state.screen = 'over';
    state.day = 20;
    state.dayTimeLeft = 0;
    state.coins = 210;
    state.earned = 246;
    state.harvested = 22;
    state.planted = 31;
    state.watered = 44;
    state.seeds = { lettuce: 1, tomato: 0, pumpkin: 1 };
    state.harvest = { lettuce: 9, tomato: 8, pumpkin: 5 };
    scatterGarden(state, seed, [
      ['pumpkin', 3, 0.4], ['tomato', 3, 0.3], ['lettuce', 2, 0.5],
      ['pumpkin', 2, 0.6], ['tomato', 1, 0.4], ['lettuce', 3, 0.3],
    ]);
    return;
  }
  // Default: 'play' — the cover. A busy day-4 spring garden.
  state.screen = 'playing';
  state.day = 4;
  state.dayTimeLeft = 58;
  state.coins = 47;
  state.earned = 38;
  state.harvested = 4;
  state.seeds = { lettuce: 5, tomato: 4, pumpkin: 3 };
  state.harvest = { lettuce: 2, tomato: 1, pumpkin: 1 };
  state.canWater = 7;
  state.selectedSeed = 'tomato';
  state.selectedTool = 'can';
  scatterGarden(state, seed, [
    ['lettuce', 0, 0.6], ['lettuce', 1, 0.9], ['lettuce', 2, 1],
    ['lettuce', 3, 0.8], ['tomato', 1, 0.7], ['tomato', 2, 1],
    ['tomato', 3, 0.9], ['tomato', 0, 0.5], ['pumpkin', 1, 0.8],
    ['pumpkin', 2, 0.9], ['pumpkin', 0, 0.4], ['lettuce', 1, 0.7],
    ['tomato', 2, 0.8], ['pumpkin', 3, 0.7],
  ]);
  state.gardener.x = 560;
  state.gardener.y = 400;
  state.gardener.face = 1;
  state.gardener.actionFlash = 0.6;
  burstWater(state, 560, 400);
}

function burstWater(state, x, y) {
  for (let i = 0; i < 12; i++) {
    state.particles.push({
      x: x + 30 + i * 6, y: y - 8 + (i % 3) * 10,
      vx: 20, vy: 40, r: 3, color: '#7ec8f7', life: 1.2, maxLife: 1.2,
    });
  }
}

function burstHarvest(state) {
  for (let i = 0; i < 10; i++) {
    state.particles.push({
      x: 500 + i * 14, y: 330 + (i % 4) * 12,
      vx: 0, vy: -20, r: 3.5, color: '#ffd94d', life: 1.5, maxLife: 1.5,
    });
  }
  state.floatTexts.push({ x: 560, y: 300, text: '+28 coins!', life: 1.5, maxLife: 1.5 });
}
