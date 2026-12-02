// The screenshot scenes behind ?shot=cover|planting|harvest|winter. Each one
// plays the real rules forward from a fresh garden for a fixed number of days,
// planting and watering by script, so every frame is what a real game looks
// like and the same seed always gives the same frame.

import { endDay, harvestPlot, plantSeed, waterPlot } from './state.js';
import { plotCentre } from './input.js';

/** Plant a crop in a plot and water it in, by the real actions. */
function plantAndWater(state, index, cropId) {
  state.canWater = 100;
  state.selectedSeed = cropId;
  const centre = plotCentre(index);
  plantSeed(state, index, centre.x, centre.y);
  waterPlot(state, index, centre.x, centre.y);
}

function waterAll(state) {
  for (let i = 0; i < state.plots.length; i += 1) {
    if (state.plots[i].cropId && !state.plots[i].ready) {
      state.canWater = 100;
      const centre = plotCentre(i);
      waterPlot(state, i, centre.x, centre.y);
    }
  }
}

/** Run `days` of play, watering every morning so crops grow on schedule. */
function playDays(state, days) {
  for (let d = 0; d < days; d += 1) {
    waterAll(state);
    endDay(state);
  }
}

export function stageShot(name, state) {
  const mouse = stageShotInner(name, state);
  // Staging is done: drop its transient bursts and floating texts so the
  // screenshot shows the garden, not the staging.
  state.particles = [];
  state.floats = [];
  return mouse;
}

/**
 * Set `state` to the named scene and return the mouse position the watering
 * can should hover at, so the can is in hand in every screenshot.
 */
function stageShotInner(name, state) {
  // Staging uses the same actions a player would, with a full seed pouch so
  // the scene is never short of a seed.
  state.seeds = { carrot: 10, lettuce: 10, tomato: 10, strawberry: 10, pumpkin: 10, turnip: 10 };
  state.coins = 120;
  const coverMouse = { x: 640, y: 340 };
  if (name === 'planting') {
    // Spring day 1: a few seeds just planted, the rest of the beds empty.
    plantAndWater(state, 0, 'carrot');
    plantAndWater(state, 1, 'lettuce');
    plantAndWater(state, 4, 'tomato');
    state.selectedSeed = 'strawberry';
    state.messages = ['Spring, day 1 — plant your first seeds!'];
    return { x: 362, y: 190 };
  }
  if (name === 'harvest') {
    // Autumn: a full garden, several crops ready, a fat coin purse.
    const plan = ['pumpkin', 'tomato', 'pumpkin', 'strawberry', 'carrot', 'lettuce', 'pumpkin', 'tomato', 'strawberry', 'pumpkin', 'carrot', 'lettuce'];
    plan.forEach((crop, i) => plantAndWater(state, i, crop));
    playDays(state, 5);
    // Harvest a couple of early crops so the basket is not empty.
    for (const i of [4, 5]) {
      const centre = plotCentre(i);
      if (state.plots[i].ready) harvestPlot(state, i, centre.x, centre.y);
    }
    state.seasonIndex = 2;
    state.dayInSeason = 6;
    state.absoluteDay = 22;
    state.messages = ['Autumn harvest! The pumpkins are ready.'];
    return { x: 940, y: 420 };
  }
  if (name === 'winter') {
    // Winter: frost turnips at every stage, snow on the grass, goal reached.
    const plan = ['turnip', 'turnip', 'carrot', 'turnip', 'strawberry', 'turnip', 'turnip', 'carrot', 'turnip', 'turnip', 'lettuce', 'turnip'];
    plan.forEach((crop, i) => plantAndWater(state, i, crop));
    playDays(state, 3);
    state.seasonIndex = 3;
    state.dayInSeason = 4;
    state.absoluteDay = 28;
    state.totalEarned = 312;
    state.goalReached = true;
    state.messages = ['Winter in Sproutwood — turnips love the frost.'];
    return { x: 640, y: 340 };
  }
  // cover (default): summer, a lush garden at every stage of growth.
  const plan = ['tomato', 'carrot', 'strawberry', 'lettuce', 'pumpkin', 'tomato', 'carrot', 'strawberry', 'lettuce', 'pumpkin', 'tomato', 'carrot'];
  plan.forEach((crop, i) => plantAndWater(state, i, crop));
  playDays(state, 3);
  // Harvest two ready beds and replant them, so the cover shows fresh sprouts
  // beside mature and ready crops.
  for (const i of [1, 8]) {
    const centre = plotCentre(i);
    if (state.plots[i].ready) harvestPlot(state, i, centre.x, centre.y);
  }
  plantAndWater(state, 1, 'carrot');
  plantAndWater(state, 8, 'lettuce');
  state.seasonIndex = 1;
  state.dayInSeason = 5;
  state.absoluteDay = 13;
  state.messages = ['Summer in Sproutwood — water everything, harvest often!'];
  return coverMouse;
}
