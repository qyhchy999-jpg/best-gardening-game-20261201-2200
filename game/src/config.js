// Gardenkeeper config: every tunable number of the game in one place.
// Crops pay off on different schedules; each season rewards one crop most.
export const CANVAS_W = 1280;
export const CANVAS_H = 720;

export const COLS = 6;
export const ROWS = 4;
export const GARDEN_X = 36;
export const GARDEN_Y = 108;
export const PLOT_W = 138;
export const PLOT_H = 118;
export const PLOT_GAP = 10;

// A day lasts 90 seconds of play; 20 days make a full year (4 seasons x 5 days).
export const DAY_SECONDS = 90;
export const DAYS_PER_SEASON = 5;
export const SEASON_COUNT = 4;
export const TOTAL_DAYS = DAYS_PER_SEASON * SEASON_COUNT;

export const START_COINS = 30;
export const CAN_MAX = 10;
export const CAN_REFILL_PER_DAY = 4;

export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', dark: '#4a8f2e', bonusCrop: 'lettuce' },
  { id: 'summer', name: 'Summer', color: '#f2b134', dark: '#b97f14', bonusCrop: 'tomato' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', dark: '#a34d16', bonusCrop: 'pumpkin' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', dark: '#3f6d8e', bonusCrop: null },
];

// crop: seedCost, growSeconds (watered), yield coins, stages shown, bonus multiplier in its season.
export const CROPS = {
  lettuce: {
    id: 'lettuce', name: 'Lettuce', key: '1', seedCost: 2, growSeconds: 24,
    value: 6, color: '#58b368', sprout: '#8fd694', fruit: '#b7e4a8',
    blurb: 'Fast and cheap. Best in Spring.',
  },
  tomato: {
    id: 'tomato', name: 'Tomato', key: '2', seedCost: 4, growSeconds: 42,
    value: 14, color: '#d94f30', sprout: '#6fbf5a', fruit: '#e74c3c',
    blurb: 'Steady earner. Best in Summer.',
  },
  pumpkin: {
    id: 'pumpkin', name: 'Pumpkin', key: '3', seedCost: 7, growSeconds: 66,
    value: 30, color: '#e07b39', sprout: '#5da24a', fruit: '#f39c12',
    blurb: 'Slow giant. Best in Autumn.',
  },
};
export const CROP_ORDER = ['lettuce', 'tomato', 'pumpkin'];

export const SEASON_BONUS = 2; // value multiplier for the season's bonus crop
export const WINTER_MULTIPLIER = 0.5; // everything is worth half in Winter
export const WILT_DAYS = 1; // a mature crop left unharvested this many days wilts

export const GARDENER_SPEED = 300; // px per second
export const GARDENER_RADIUS = 20;
