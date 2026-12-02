// Sproutwood: mouse and keyboard input. One job: turn clicks and keys into the
// named actions in state.js, and tell the renderer where the watering can is.

import { CROPS, GRID, WELL, VIEW } from './config.js';
import { buySeed, endDay, harvestPlot, plantSeed, refillCan, waterPlot } from './state.js';
import { sounds, unlockAudio } from './audio.js';

const LEFT_PANEL = { x: 0, y: 84, w: 240, h: 636 };
const SEED_ROW_H = 62;
const SEED_LIST_Y = 196;

/** Which plot (if any) sits under a canvas point. */
export function plotIndexAt(x, y) {
  const col = Math.floor((x - GRID.x) / (GRID.plotW + GRID.gapX));
  const row = Math.floor((y - GRID.y) / (GRID.plotH + GRID.gapY));
  if (col < 0 || col >= GRID.cols || row < 0 || row >= GRID.rows) return -1;
  const px = GRID.x + col * (GRID.plotW + GRID.gapX);
  const py = GRID.y + row * (GRID.plotH + GRID.gapY);
  if (x < px || x > px + GRID.plotW || y < py || y > py + GRID.plotH) return -1;
  return row * GRID.cols + col;
}

export function plotCentre(index) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  return {
    x: GRID.x + col * (GRID.plotW + GRID.gapX) + GRID.plotW / 2,
    y: GRID.y + row * (GRID.plotH + GRID.gapY) + GRID.plotH / 2,
  };
}

function pointIn(x, y, box) {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
}

function inWell(x, y) {
  return pointIn(x, y, WELL);
}

/** Seed row index (0..5) under a point in the left panel, or -1. */
export function seedIndexAt(x, y) {
  if (!pointIn(x, y, LEFT_PANEL)) return -1;
  const row = Math.floor((y - SEED_LIST_Y) / SEED_ROW_H);
  return row >= 0 && row < CROPS.length ? row : -1;
}

/** The End Day button's box, shared with the renderer. */
export const END_DAY_BUTTON = { x: 258, y: 626, w: 220, h: 56 };
export const NEW_GARDEN_BUTTON = { x: 490, y: 626, w: 220, h: 56 };
export const MUTE_BUTTON = { x: 722, y: 626, w: 120, h: 56 };

/**
 * Wire the canvas and keyboard to a state. `hooks` carries the callbacks the
 * game loop owns: onAction (a sound-worthy change happened) and onReset.
 */
export function attachInput(canvas, state, hooks) {
  const input = { mouseX: VIEW.width / 2, mouseY: 300, mouseInside: false };

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * VIEW.width,
      y: ((event.clientY - rect.top) / rect.height) * VIEW.height,
    };
  }

  function clickAt(x, y) {
    unlockAudio();
    if (pointIn(x, y, END_DAY_BUTTON)) {
      endDay(state);
      sounds.day(state.muted);
      hooks.onAction();
      return;
    }
    if (pointIn(x, y, NEW_GARDEN_BUTTON)) {
      hooks.onReset();
      return;
    }
    if (pointIn(x, y, MUTE_BUTTON)) {
      state.muted = !state.muted;
      hooks.onAction();
      return;
    }
    if (inWell(x, y)) {
      if (refillCan(state)) sounds.water(state.muted);
      hooks.onAction();
      return;
    }
    const seedRow = seedIndexAt(x, y);
    if (seedRow >= 0) {
      const crop = CROPS[seedRow];
      // Clicking the seed name selects it; clicking its Buy button buys one.
      const rowY = SEED_LIST_Y + seedRow * SEED_ROW_H;
      if (x > 176) {
        if (buySeed(state, crop.id)) sounds.coin(state.muted);
        else sounds.error(state.muted);
      } else {
        state.selectedSeed = crop.id;
        sounds.plant(state.muted);
      }
      hooks.onAction();
      return;
    }
    const index = plotIndexAt(x, y);
    if (index < 0) return;
    const plot = state.plots[index];
    const centre = plotCentre(index);
    if (!plot.cropId) {
      if (plantSeed(state, index, centre.x, centre.y)) sounds.plant(state.muted);
      else sounds.error(state.muted);
    } else if (plot.ready) {
      if (harvestPlot(state, index, centre.x, centre.y) > 0) sounds.harvest(state.muted);
    } else if (plot.moisture < 0.95) {
      if (waterPlot(state, index, centre.x, centre.y)) sounds.water(state.muted);
      else sounds.error(state.muted);
    } else {
      state.messages.unshift('That bed is already soaked — come back tomorrow.');
      state.messages.length = Math.min(state.messages.length, 4);
    }
    hooks.onAction();
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseInside = true;
  });
  canvas.addEventListener('pointerleave', () => { input.mouseInside = false; });
  canvas.addEventListener('pointerdown', (event) => {
    const p = canvasPoint(event);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseInside = true;
    clickAt(p.x, p.y);
  });

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    const crop = CROPS.find((c) => c.key === event.key);
    if (crop) {
      state.selectedSeed = crop.id;
      sounds.plant(state.muted);
      hooks.onAction();
      return;
    }
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      endDay(state);
      sounds.day(state.muted);
      hooks.onAction();
    } else if (key === 'r') {
      if (refillCan(state)) sounds.water(state.muted);
      hooks.onAction();
    } else if (key === 'm') {
      state.muted = !state.muted;
      hooks.onAction();
    }
  });

  return input;
}
