// Gardenkeeper main: the game loop, screen flow, and the public hooks the
// playtest and screenshot scripts use (window.__gardenkeeper + __shotReady).
// One frame: read input, move the gardener, grow the crops, tick the day,
// update particles, then draw. No network, no storage, no cookies.
import { CANVAS_W, CANVAS_H, DAY_SECONDS, TOTAL_DAYS, CAN_REFILL_PER_DAY, CAN_MAX } from './config.js';
import { createFreshState, plotCenter } from './state.js';
import { createInput, attachInput, consumeClick, moveVector } from './input.js';
import { moveGardener, nearestPlot, plotAtPoint, actOnPlot, refillAtWell, WELL } from './gardener.js';
import { growPlots, endDayCrops, buySeed } from './crops.js';
import { seasonOfDay, isLastDay, growthMultiplier } from './seasons.js';
import { render, hudHit } from './render.js';
import { applyShot } from './shots.js';
import { ensureAudio, toggleMute, playPlant, playWater, playHarvest, playCoin, playError, playDayEnd } from './sound.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

const input = createInput();
attachInput(input, canvas);

let state = createFreshState();
state._ctx = ctx;
let walkTarget = null;
let pendingRefill = false;
let lastTime = performance.now();

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') || '5');
if (shot) {
  applyShot(state, shot, seed);
  state.seed = seed;
  // Shots are stills: freeze the day timer and growth so the pose is stable.
  state._frozen = true;
}

function showMessage(text, seconds = 2.5) {
  state.message = text;
  state.messageUntil = performance.now() + seconds * 1000;
}

function spawnBurst(x, y, color, n, spread = 60) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 20 + Math.random() * spread;
    state.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30,
      r: 2.5 + Math.random() * 2.5, color, life: 0.9, maxLife: 0.9,
    });
  }
}

function floatText(x, y, text) {
  state.floatTexts.push({ x, y, text, life: 1.4, maxLife: 1.4 });
}

function handleActionResult(result, x, y) {
  showMessage(result.why);
  if (!result.ok) {
    playError();
    return;
  }
  state.gardener.actionFlash = 0.5;
  if (result.why.includes('planted')) { playPlant(); spawnBurst(x, y, '#8fd694', 8); }
  else if (result.why.includes('Watered')) { playWater(); spawnBurst(x, y, '#7ec8f7', 12); }
  else if (result.why.includes('harvested')) {
    playHarvest();
    playCoin();
    spawnBurst(x, y, '#ffd94d', 14);
    floatText(x, y - 30, `+${result.value} coins`);
  } else if (result.why.includes('refill')) { playWater(); }
  else if (result.why.includes('Cleared')) { playPlant(); spawnBurst(x, y, '#c9a86a', 8); }
}

function doContextAction() {
  ensureAudio();
  const p = nearestPlot(state);
  if (!p) return;
  const center = plotCenter(p.col, p.row);
  handleActionResult(actOnPlot(state, p.col, p.row), center.x, center.y - 20);
}

function endDay() {
  const wilted = endDayCrops(state);
  state.day++;
  state.dayTimeLeft = DAY_SECONDS;
  state.canWater = Math.min(CAN_MAX, state.canWater + CAN_REFILL_PER_DAY);
  playDayEnd();
  if (isLastDay(state.day - 1) || state.day > TOTAL_DAYS) {
    state.screen = 'over';
    state.overReason = 'year complete';
    return;
  }
  const season = seasonOfDay(state.day);
  state.daySummary = wilted > 0
    ? `${wilted} ripe crop${wilted > 1 ? 's' : ''} wilted overnight.`
    : `All beds kept. ${season.name} brings ${season.bonusCrop ? season.bonusCrop + ' x2' : 'cold soil'}.`;
  state.screen = 'dayEnd';
  state.dayEndTimer = 0;
}

function startGame() {
  ensureAudio();
  state.screen = 'playing';
  showMessage('Plant your first seeds — SPACE on an empty bed!');
}

function restart() {
  const keepCtx = state._ctx;
  state = createFreshState();
  state._ctx = keepCtx;
  walkTarget = null;
  pendingRefill = false;
  startGame();
}

function step(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  // --- input that works on every screen ---
  if (input.mutePressed) {
    input.mutePressed = false;
    const m = toggleMute();
    showMessage(m ? 'Sound off' : 'Sound on');
  }
  if (input.restartPressed) {
    input.restartPressed = false;
    if (state.screen === 'over' || state.screen === 'playing') restart();
  }

  // --- title screen ---
  if (state.screen === 'title') {
    const click = consumeClick(input);
    if (input.actionPressed || click) {
      input.actionPressed = false;
      startGame();
    }
    render(state, input);
    requestAnimationFrame(step);
    return;
  }

  // --- day-end interstitial ---
  if (state.screen === 'dayEnd') {
    state.dayEndTimer += dt;
    const click = consumeClick(input);
    if ((input.actionPressed || click) && state.dayEndTimer > 0.4) {
      input.actionPressed = false;
      state.screen = 'playing';
      showMessage(`Day ${state.day} — ${seasonOfDay(state.day).name}!`);
    }
    render(state, input);
    requestAnimationFrame(step);
    return;
  }

  // --- game over ---
  if (state.screen === 'over') {
    consumeClick(input);
    input.actionPressed = false;
    render(state, input);
    requestAnimationFrame(step);
    return;
  }

  // --- playing ---
  // HUD clicks first (seed cards, buy buttons, end-day button).
  const click = consumeClick(input);
  if (click) {
    ensureAudio();
    const hit = hudHit(click.x, click.y);
    if (hit && hit.type === 'seed') {
      state.selectedSeed = hit.id;
      state.selectedTool = 'seed';
      showMessage(`${hit.id} seeds selected (key ${{ lettuce: '1', tomato: '2', pumpkin: '3' }[hit.id]})`);
    } else if (hit && hit.type === 'buy') {
      const r = buySeed(state, hit.id);
      showMessage(r.why);
      if (r.ok) playCoin(); else playError();
    } else if (hit && hit.type === 'endDay') {
      endDay();
    } else if (Math.hypot(click.x - WELL.x, click.y - WELL.y) < WELL.r + 12) {
      walkTarget = { x: WELL.x, y: WELL.y - 10 };
      pendingRefill = true;
    } else {
      const plot = plotAtPoint(click.x, click.y);
      if (plot) {
        // Walk to the plot, then act on it when close.
        walkTarget = plotCenter(plot.col, plot.row);
        state._pendingPlot = plot;
      } else {
        walkTarget = { x: click.x, y: click.y };
        state._pendingPlot = null;
      }
    }
  }
  if (input.seedPicked) {
    state.selectedSeed = input.seedPicked;
    state.selectedTool = 'seed';
    input.seedPicked = null;
  }
  if (input.toolPicked) {
    const tool = input.toolPicked;
    state.selectedTool = tool;
    input.toolPicked = null;
    showMessage(tool === 'can' ? 'Watering can ready' : 'Seeds ready');
  }
  if (input.actionPressed) {
    input.actionPressed = false;
    doContextAction();
  }
  if (input.endDayPressed) {
    input.endDayPressed = false;
    endDay();
  }

  // Movement: keyboard wins over a walk target.
  const mv = moveVector(input);
  if (mv.x !== 0 || mv.y !== 0) {
    walkTarget = null;
    state._pendingPlot = null;
    pendingRefill = false;
    moveGardener(state, mv.x, mv.y, dt, null);
  } else if (walkTarget) {
    moveGardener(state, 0, 0, dt, walkTarget);
    const arrived = Math.hypot(state.gardener.x - walkTarget.x, state.gardener.y - walkTarget.y) < 14;
    if (arrived) {
      walkTarget = null;
      if (pendingRefill) {
        pendingRefill = false;
        handleActionResult(refillAtWell(state), WELL.x, WELL.y - 30);
      } else if (state._pendingPlot) {
        const p = state._pendingPlot;
        state._pendingPlot = null;
        const center = plotCenter(p.col, p.row);
        handleActionResult(actOnPlot(state, p.col, p.row), center.x, center.y - 20);
      }
    }
  } else {
    moveGardener(state, 0, 0, dt, null);
  }

  state.nearestPlot = nearestPlot(state);

  // Growth + day timer (frozen for screenshot poses).
  if (!state._frozen) {
    growPlots(state, dt * growthMultiplier(state.day));
    state.dayTimeLeft -= dt;
    if (state.dayTimeLeft <= 0) endDay();
  }

  // Particles + float texts.
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 60 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floatTexts) {
    f.y -= 30 * dt;
    f.life -= dt;
  }
  state.floatTexts = state.floatTexts.filter((f) => f.life > 0);

  render(state, input);
  requestAnimationFrame(step);
}

requestAnimationFrame(step);

// Public hooks for playtests and screenshots.
window.__gardenkeeper = {
  get state() { return state; },
  get input() { return input; },
  snapshot() {
    return {
      screen: state.screen,
      day: state.day,
      season: seasonOfDay(state.day).name,
      coins: state.coins,
      earned: state.earned,
      harvested: state.harvested,
      planted: state.planted,
      watered: state.watered,
      seeds: { ...state.seeds },
      harvest: { ...state.harvest },
      canWater: state.canWater,
      selectedSeed: state.selectedSeed,
      gardener: { x: Math.round(state.gardener.x), y: Math.round(state.gardener.y) },
      plots: state.plots.map((p) => ({ crop: p.crop, stage: p.stage, moisture: Math.round(p.moisture * 100) / 100, wilted: !!p.wilted })),
      particles: state.particles.length,
      floatTexts: state.floatTexts.length,
    };
  },
  start: startGame,
  endDay,
  restart,
  actOnPlot: (col, row) => actOnPlot(state, col, row),
  step: (dt) => { growPlots(state, dt); },
};

if (shot) {
  // Poses are staged, not played: mark ready once the first frame draws.
  requestAnimationFrame(() => { window.__shotReady = true; });
}
