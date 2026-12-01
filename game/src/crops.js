// Gardenkeeper crop logic: plant, water, grow, harvest, wilt and clear.
// Growth is real-time while a plot is moist; moisture dries slowly and carries
// between days, so watering late in the day still pays off tomorrow.
import { CROPS, CROP_ORDER, SEASON_BONUS, WINTER_MULTIPLIER, WILT_DAYS } from './config.js';
import { seasonOfDay } from './seasons.js';
import { plotIndex } from './state.js';

export const STAGE_NAMES = ['seed', 'sprout', 'growing', 'mature'];

export function stageOf(plot) {
  if (!plot.crop) return -1;
  return plot.stage;
}

export function isMature(plot) {
  return !!plot.crop && plot.stage >= 3 && !plot.wilted;
}

export function cropValue(state, cropId) {
  const crop = CROPS[cropId];
  const season = seasonOfDay(state.day);
  let value = crop.value;
  if (season.bonusCrop === cropId) value *= SEASON_BONUS;
  if (season.id === 'winter') value = Math.max(1, Math.round(value * WINTER_MULTIPLIER));
  return value;
}

export function plantSeed(state, col, row) {
  const plot = state.plots[plotIndex(col, row)];
  if (plot.crop) return { ok: false, why: 'Plot already planted' };
  const id = state.selectedSeed;
  if (state.seeds[id] <= 0) return { ok: false, why: `No ${CROPS[id].name} seeds left — buy more` };
  state.seeds[id]--;
  plot.crop = id;
  plot.stage = 0;
  plot.growth = 0;
  plot.moisture = 0.4;
  plot.matureDays = 0;
  plot.wilted = false;
  state.planted++;
  return { ok: true, why: `${CROPS[id].name} planted` };
}

export function waterPlot(state, col, row) {
  const plot = state.plots[plotIndex(col, row)];
  if (!plot.crop) return { ok: false, why: 'Nothing to water here' };
  if (plot.wilted) return { ok: false, why: 'Wilted — clear it first' };
  if (state.canWater <= 0) return { ok: false, why: 'Can is empty — refill at the well' };
  if (plot.moisture >= 1) return { ok: false, why: 'Soil is already soaked' };
  state.canWater--;
  plot.moisture = 1;
  state.watered++;
  return { ok: true, why: 'Watered' };
}

export function harvestPlot(state, col, row) {
  const plot = state.plots[plotIndex(col, row)];
  if (!plot.crop) return { ok: false, why: 'Nothing to harvest' };
  if (plot.wilted) return { ok: false, why: 'Wilted — clear it first' };
  if (!isMature(plot)) return { ok: false, why: `${CROPS[plot.crop].name} is not ripe yet` };
  const value = cropValue(state, plot.crop);
  state.coins += value;
  state.earned += value;
  state.harvest[plot.crop]++;
  state.harvested++;
  const name = CROPS[plot.crop].name;
  state.plots[plotIndex(col, row)] = { crop: null, stage: 0, growth: 0, moisture: 0.3, matureDays: 0 };
  return { ok: true, why: `+${value} coins — ${name} harvested!`, value };
}

export function clearPlot(state, col, row) {
  const plot = state.plots[plotIndex(col, row)];
  if (!plot.crop) return { ok: false, why: 'Plot is already empty' };
  if (!plot.wilted) return { ok: false, why: 'Only wilted crops need clearing' };
  state.plots[plotIndex(col, row)] = { crop: null, stage: 0, growth: 0, moisture: 0, matureDays: 0 };
  return { ok: true, why: 'Cleared' };
}

export function buySeed(state, cropId) {
  const crop = CROPS[cropId];
  if (state.coins < crop.seedCost) return { ok: false, why: `Need ${crop.seedCost} coins for ${crop.name} seeds` };
  state.coins -= crop.seedCost;
  state.seeds[cropId]++;
  return { ok: true, why: `Bought 1 ${crop.name} seed` };
}

// Advance every plot by dt seconds. Moist soil grows crops; dry soil stalls.
// A mature crop left unharvested at day end wilts after WILT_DAYS days.
export function growPlots(state, dt) {
  for (const plot of state.plots) {
    if (!plot.crop || plot.wilted) continue;
    if (plot.moisture > 0) {
      plot.moisture = Math.max(0, plot.moisture - dt * 0.02);
      const crop = CROPS[plot.crop];
      plot.growth += dt / crop.growSeconds;
      const nextStage = Math.min(3, Math.floor(plot.growth * 4));
      if (nextStage > plot.stage) plot.stage = nextStage;
    }
  }
}

// Called once when a day ends: mature crops age, unharvested ones wilt.
export function endDayCrops(state) {
  let wiltedNow = 0;
  for (const plot of state.plots) {
    if (!plot.crop || plot.wilted) continue;
    if (plot.stage >= 3) {
      plot.matureDays++;
      if (plot.matureDays > WILT_DAYS) {
        plot.wilted = true;
        wiltedNow++;
      }
    }
    // Moisture carries: a watered plot keeps half its water into the next day.
    plot.moisture *= 0.5;
  }
  return wiltedNow;
}

export function seedInventoryText(state) {
  return CROP_ORDER.map((id) => `${CROPS[id].name} x${state.seeds[id]}`).join('  ');
}

export function harvestInventoryText(state) {
  return CROP_ORDER.map((id) => `${CROPS[id].name} x${state.harvest[id]}`).join('  ');
}
