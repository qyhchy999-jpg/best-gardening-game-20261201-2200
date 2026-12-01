// Gardenkeeper seasons: 4 seasons of 5 days; the calendar the player plans around.
// Each season's bonus crop is worth double; Winter halves everything and slows growth.
import { SEASONS, DAYS_PER_SEASON, TOTAL_DAYS } from './config.js';

export function seasonOfDay(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function seasonIndexOfDay(day) {
  return Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
}

export function dayInSeason(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function isLastDay(day) {
  return day >= TOTAL_DAYS;
}

export function seasonName(day) {
  return seasonOfDay(day).name;
}

// Calendar strip: one cell per day of the year, with season and state.
export function calendarCells(currentDay) {
  const cells = [];
  for (let d = 1; d <= TOTAL_DAYS; d++) {
    cells.push({
      day: d,
      season: seasonOfDay(d),
      isToday: d === currentDay,
      isPast: d < currentDay,
    });
  }
  return cells;
}

// Growth speed multiplier for the current season (Winter is cold and slow).
export function growthMultiplier(day) {
  return seasonOfDay(day).id === 'winter' ? 0.6 : 1;
}
