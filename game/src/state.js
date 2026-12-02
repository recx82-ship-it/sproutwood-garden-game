// Sproutwood: the garden's state and its rules. One job: hold the whole game
// (coins, days, seasons, plots, inventories) and change it only through the
// named actions below, so every change is a rule the player can learn.

import {
  CAN_CAPACITY, CROP_BY_ID, CROPS, DAYS_PER_SEASON, GRID, IN_SEASON_GROWTH,
  IN_SEASON_PRICE, MOISTURE_NEED, OUT_OF_SEASON_GROWTH, SEASONS, START_COINS,
  START_SEEDS, GOAL_COINS, WATER_PER_PLOT, clamp, mulberry32,
} from './config.js';

export const PLOT_COUNT = GRID.cols * GRID.rows;

/** A fresh garden on Spring day 1. */
export function createState(seed = 1) {
  return {
    seed,
    random: mulberry32(seed),
    coins: START_COINS,
    totalEarned: 0,
    absoluteDay: 1,
    seasonIndex: 0,
    dayInSeason: 1,
    year: 1,
    plots: Array.from({ length: PLOT_COUNT }, () => emptyPlot()),
    seeds: { ...START_SEEDS },
    harvest: Object.fromEntries(CROPS.map((c) => [c.id, 0])),
    canWater: CAN_CAPACITY,
    selectedSeed: 'carrot',
    goalReached: false,
    weather: 'clear',
    messages: ['Welcome to Sproutwood! Plant a seed, water it, harvest it.'],
    particles: [],
    floats: [],
    muted: false,
    over: false,
  };
}

export function emptyPlot() {
  return { cropId: null, progress: 0, moisture: 0.4, ready: false };
}

export function currentSeason(state) {
  return SEASONS[state.seasonIndex];
}

export function seasonOf(state, crop) {
  return crop.season === null || crop.season === currentSeason(state).id;
}

/** Growth speed multiplier for a crop in the current season. */
export function growthRate(state, crop) {
  if (crop.season === null) return 1;
  return crop.season === currentSeason(state).id ? IN_SEASON_GROWTH : OUT_OF_SEASON_GROWTH;
}

/** Sell price of a crop today (in-season crops pay a premium). */
export function sellPrice(state, crop) {
  const bonus = crop.season !== null && crop.season === currentSeason(state).id ? IN_SEASON_PRICE : 1;
  return Math.round(crop.sellPrice * bonus);
}

/** Growth stage 0..5: 0 seed, 1 sprout, 2 young, 3 growing, 4 mature, 5 ready. */
export function growthStage(plot) {
  if (!plot.cropId) return -1;
  if (plot.ready) return 5;
  return Math.min(4, Math.floor(plot.progress * 5));
}

export function plotAt(state, index) {
  return state.plots[index];
}

export function addMessage(state, text) {
  state.messages.unshift(text);
  if (state.messages.length > 4) state.messages.length = 4;
}

export function addFloat(state, x, y, text, color) {
  state.floats.push({ x, y, text, color, life: 1 });
}

function burst(state, x, y, color, count) {
  for (let i = 0; i < count; i += 1) {
    state.particles.push({
      x, y,
      vx: (state.random() - 0.5) * 90,
      vy: -40 - state.random() * 70,
      life: 0.7 + state.random() * 0.4,
      maxLife: 1,
      color,
      size: 2 + state.random() * 3,
    });
  }
}

/** Plant the selected seed in an empty plot. Returns true when it happened. */
export function plantSeed(state, index, x, y) {
  const plot = state.plots[index];
  const crop = CROP_BY_ID[state.selectedSeed];
  if (!plot || plot.cropId || !crop) return false;
  if ((state.seeds[crop.id] ?? 0) <= 0) {
    addMessage(state, `No ${crop.name} seeds left — buy more in the Seed Pouch.`);
    return false;
  }
  state.seeds[crop.id] -= 1;
  plot.cropId = crop.id;
  plot.progress = 0;
  plot.ready = false;
  plot.moisture = Math.max(plot.moisture, 0.5);
  burst(state, x, y, '#8a5a2b', 10);
  addMessage(state, `Planted ${crop.name}. Keep it watered!`);
  return true;
}

/** Water a planted plot from the can. Returns true when it happened. */
export function waterPlot(state, index, x, y) {
  const plot = state.plots[index];
  if (!plot || !plot.cropId || plot.ready) return false;
  if (state.canWater < WATER_PER_PLOT) {
    addMessage(state, 'The can is empty — refill at the well (R or click it).');
    return false;
  }
  state.canWater -= WATER_PER_PLOT;
  plot.moisture = 1;
  burst(state, x, y + 10, '#4aa3df', 16);
  return true;
}

/** Harvest a ready crop for coins. Returns the coins earned, or 0. */
export function harvestPlot(state, index, x, y) {
  const plot = state.plots[index];
  if (!plot || !plot.cropId || !plot.ready) return 0;
  const crop = CROP_BY_ID[plot.cropId];
  const price = sellPrice(state, crop);
  state.coins += price;
  state.totalEarned += price;
  state.harvest[crop.id] += 1;
  addFloat(state, x, y - 10, `+${price} coins`, '#b8860b');
  burst(state, x, y, crop.fruit, 18);
  addMessage(state, `Harvested ${crop.name} for ${price} coins${crop.season === currentSeason(state).id ? ' — in season!' : ''}.`);
  state.plots[index] = emptyPlot();
  checkGoal(state);
  return price;
}

function checkGoal(state) {
  if (!state.goalReached && state.totalEarned >= GOAL_COINS) {
    state.goalReached = true;
    addMessage(state, `Master Gardener! You earned ${GOAL_COINS} coins. The garden is yours.`);
  }
}

/** Refill the watering can at the well. */
export function refillCan(state) {
  if (state.canWater >= CAN_CAPACITY) return false;
  state.canWater = CAN_CAPACITY;
  addMessage(state, 'Can refilled at the well.');
  return true;
}

/** Buy one seed of a crop. Returns true when it happened. */
export function buySeed(state, cropId) {
  const crop = CROP_BY_ID[cropId];
  if (!crop || state.coins < crop.seedPrice) {
    addMessage(state, `Not enough coins for ${crop ? crop.name : 'that'} seeds.`);
    return false;
  }
  state.coins -= crop.seedPrice;
  state.seeds[cropId] = (state.seeds[cropId] ?? 0) + 1;
  addMessage(state, `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`);
  return true;
}

/** End the day: crops grow if watered, soil dries, weather rolls, season advances. */
export function endDay(state) {
  const season = currentSeason(state);
  const roll = state.random();
  let weather = 'clear';
  let note = '';
  if (roll < 0.22) {
    weather = 'rain';
    note = 'Rain fell overnight — every bed is soaked.';
  } else if (roll < 0.37) {
    weather = 'sunny';
    note = 'A hot sunny day — the soil dried fast.';
  } else if (roll < 0.45) {
    weather = 'breeze';
    note = 'A gentle breeze — the crops loved it.';
  }
  state.weather = weather;

  for (const plot of state.plots) {
    if (!plot.cropId) {
      plot.moisture = clamp(plot.moisture - 0.2, 0, 1);
      continue;
    }
    if (weather === 'rain') plot.moisture = 1;
    const crop = CROP_BY_ID[plot.cropId];
    let gain = 0;
    if (plot.moisture >= MOISTURE_NEED) gain = growthRate(state, crop) / crop.days;
    if (weather === 'rain') gain += 0.5 / crop.days;
    if (weather === 'breeze') gain += 0.25 / crop.days;
    plot.progress = clamp(plot.progress + gain, 0, 1);
    plot.moisture = clamp(plot.moisture - (weather === 'sunny' ? 0.7 : 0.45), 0, 1);
    if (plot.progress >= 1) plot.ready = true;
  }

  state.absoluteDay += 1;
  state.dayInSeason += 1;
  if (state.dayInSeason > DAYS_PER_SEASON) {
    state.dayInSeason = 1;
    state.seasonIndex = (state.seasonIndex + 1) % SEASONS.length;
    if (state.seasonIndex === 0) state.year += 1;
    const next = currentSeason(state);
    addMessage(state, `${next.name} of year ${state.year} begins — new season, new favourites.`);
  }
  if (note) addMessage(state, note);
  const ready = state.plots.filter((p) => p.ready).length;
  if (ready > 0) addMessage(state, `${ready} crop${ready === 1 ? ' is' : 's are'} ready to harvest!`);
  return weather;
}

/** Advance the clock on particles and floating texts. */
export function tickEffects(state, dt) {
  for (const p of state.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    p.life -= dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  for (const f of state.floats) {
    f.y -= 34 * dt;
    f.life -= dt * 0.8;
  }
  state.floats = state.floats.filter((f) => f.life > 0);
}
