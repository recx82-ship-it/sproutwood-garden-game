// Sproutwood: tuning, crops, seasons and layout. One job: every number the game
// balances on lives here, so a balance change never touches the rules or the art.

export const VIEW = { width: 1280, height: 720 };

export const DAYS_PER_SEASON = 8;
export const SEASONS = [
  { id: 'spring', name: 'Spring', color: '#7ec850', skyTop: '#bfe8a8', skyBottom: '#eef7d8', accent: '#5da83c' },
  { id: 'summer', name: 'Summer', color: '#f2b705', skyTop: '#8ec9ee', skyBottom: '#e8f6ff', accent: '#d99a06' },
  { id: 'autumn', name: 'Autumn', color: '#e07b39', skyTop: '#f2c184', skyBottom: '#fdeeda', accent: '#b85c1e' },
  { id: 'winter', name: 'Winter', color: '#7fb3d5', skyTop: '#cfdde8', skyBottom: '#f4f8fb', accent: '#4a7ea6' },
];

/** A crop: how long it takes, what it costs and pays, and the season that rewards it. */
export const CROPS = [
  { id: 'carrot', name: 'Sunbeam Carrot', key: '1', days: 2, seedPrice: 4, sellPrice: 10, season: 'spring', leaf: '#3f9e2e', fruit: '#ff8c2e', blurb: 'Quick and cheerful.' },
  { id: 'lettuce', name: 'Moon Lettuce', key: '2', days: 2, seedPrice: 5, sellPrice: 12, season: 'spring', leaf: '#8fce5a', fruit: '#c9e89a', blurb: 'Crisp spring leaves.' },
  { id: 'tomato', name: 'Ember Tomato', key: '3', days: 3, seedPrice: 8, sellPrice: 20, season: 'summer', leaf: '#2f7d26', fruit: '#e23b2e', blurb: 'Loves the summer sun.' },
  { id: 'strawberry', name: 'Starberry', key: '4', days: 3, seedPrice: 12, sellPrice: 30, season: null, leaf: '#2e7d32', fruit: '#e91e63', blurb: 'Sweet in any season.' },
  { id: 'pumpkin', name: 'Golden Pumpkin', key: '5', days: 4, seedPrice: 15, sellPrice: 45, season: 'autumn', leaf: '#3a7d2c', fruit: '#ff9f1c', blurb: 'Slow, heavy, golden.' },
  { id: 'turnip', name: 'Frost Turnip', key: '6', days: 3, seedPrice: 10, sellPrice: 26, season: 'winter', leaf: '#5b8c5a', fruit: '#c9a7e8', blurb: 'Thrives under frost.' },
];

export const CROP_BY_ID = Object.fromEntries(CROPS.map((c) => [c.id, c]));

export const GRID = { cols: 4, rows: 3, x: 258, y: 132, plotW: 208, plotH: 148, gapX: 16, gapY: 16 };
export const WELL = { x: 1150, y: 132, w: 112, h: 148 };
export const CAN_CAPACITY = 100;
export const WATER_PER_PLOT = 25;
export const START_COINS = 40;
export const START_SEEDS = { carrot: 3, lettuce: 2, tomato: 2, strawberry: 1, pumpkin: 1, turnip: 1 };
export const GOAL_COINS = 300;
export const IN_SEASON_GROWTH = 1.5;
export const IN_SEASON_PRICE = 1.5;
export const OUT_OF_SEASON_GROWTH = 0.75;
export const MOISTURE_NEED = 0.3;

/** Deterministic random, so a screenshot scene always stages the same weather. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Clamp a number into a range. */
export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}
