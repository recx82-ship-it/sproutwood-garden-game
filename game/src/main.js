// Sproutwood: the game loop and wiring. One job: own the canvas, the state and
// the frame, stage a screenshot scene when ?shot= is given, and save the
// garden between visits.

import { VIEW } from './config.js';
import { createState, tickEffects } from './state.js';
import { attachInput } from './input.js';
import { render } from './render.js';
import { stageShot } from './shots.js';

const SAVE_KEY = 'sproutwood-garden-v1';

const canvas = document.getElementById('game');
const statusEl = document.getElementById('status');
canvas.width = VIEW.width;
canvas.height = VIEW.height;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') ?? 1) || 1;
const state = createState(seed);

function saveGarden() {
  try {
    const { random, particles, floats, ...saveable } = state;
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(saveable));
  } catch {
    // Private browsing or a host that blocks storage: the game still plays.
  }
}

function loadGarden() {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || !Array.isArray(saved.plots)) return null;
    return saved;
  } catch {
    return null;
  }
}

function announce() {
  const ready = state.plots.filter((p) => p.ready).length;
  statusEl.textContent = `Day ${state.absoluteDay}, ${state.coins} coins, ${ready} crops ready to harvest.`;
}

const shot = params.get('shot');
let shotMouse = null;
if (shot) {
  // A staged scene for screenshots: the real rules, played forward.
  shotMouse = stageShot(shot, state);
} else {
  const saved = loadGarden();
  if (saved) Object.assign(state, saved);
}

const input = attachInput(canvas, state, {
  onAction() {
    saveGarden();
    announce();
  },
  onReset() {
    // Replace the garden in place, so the input handlers keep their state.
    Object.assign(state, createState(state.seed));
    try { window.localStorage.removeItem(SAVE_KEY); } catch { /* see saveGarden */ }
    state.messages = ['A fresh garden! Plant your first seeds.'];
    announce();
  },
});

if (shotMouse) {
  input.mouseX = shotMouse.x;
  input.mouseY = shotMouse.y;
  input.mouseInside = true;
}

announce();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  tickEffects(state, dt);
  render(ctx, state, input, now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
