// Sproutwood: every pixel the player sees. One job: draw the garden, the plants
// at each growth stage, the season calendar, the inventories and the watering
// can in hand — from the state, nothing else.

import {
  CAN_CAPACITY, CROP_BY_ID, CROPS, DAYS_PER_SEASON, GOAL_COINS, GRID,
  MOISTURE_NEED, SEASONS, VIEW, WELL,
} from './config.js';
import { currentSeason, growthStage, sellPrice } from './state.js';
import { END_DAY_BUTTON, MUTE_BUTTON, NEW_GARDEN_BUTTON, plotCentre } from './input.js';

const SEED_LIST_Y = 196;
const SEED_ROW_H = 62;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
}

function leaf(ctx, x, y, size, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -size / 2, size * 0.32, size / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** One plant, drawn for its crop and growth stage 0..5. */
export function drawPlant(ctx, crop, stage, x, y, scale = 1) {
  const s = scale;
  ctx.save();
  ctx.translate(x, y);
  if (stage === 0) {
    ctx.fillStyle = '#5b3a1e';
    for (const [dx, dy] of [[-14, 2], [0, -4], [14, 3]]) {
      ellipse(ctx, dx * s, dy * s, 4 * s, 3 * s);
      ctx.fill();
    }
    ctx.restore();
    return;
  }
  const h = [0, 16, 30, 46, 58, 66][stage] * s;
  // Stem.
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4 * s;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(4 * s, -h * 0.5, 0, -h);
  ctx.stroke();
  // Leaves grow with the stage.
  const leaves = Math.min(stage + 1, 6);
  for (let i = 0; i < leaves; i += 1) {
    const angle = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.55;
    leaf(ctx, 0, -h * (0.35 + 0.12 * i), 16 * s + stage * 2 * s, angle, crop.leaf);
  }
  if (crop.id === 'lettuce') {
    // A layered rosette instead of a stem plant.
    ctx.fillStyle = crop.leaf;
    for (let i = 0; i < stage + 2; i += 1) {
      const a = (i / (stage + 2)) * Math.PI * 2;
      leaf(ctx, Math.cos(a) * 12 * s, -8 * s + Math.sin(a) * 6 * s, 22 * s, a, i % 2 ? '#7cc24a' : crop.leaf);
    }
    ellipse(ctx, 0, -10 * s, (10 + stage * 3) * s, (8 + stage * 2) * s);
    ctx.fillStyle = crop.fruit;
    ctx.fill();
  } else if (crop.id === 'pumpkin') {
    // A heavy ribbed fruit resting on the soil.
    const r = (16 + stage * 5) * s;
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, 0, -r * 0.45, r, r * 0.8);
    ctx.fill();
    ctx.strokeStyle = '#d97b0f';
    ctx.lineWidth = 2 * s;
    for (const dx of [-r * 0.5, 0, r * 0.5]) {
      ctx.beginPath();
      ctx.ellipse(dx, -r * 0.45, r * 0.28, r * 0.8, 0, -Math.PI / 2, Math.PI / 2);
      ctx.stroke();
    }
    if (stage >= 4) {
      ctx.strokeStyle = '#6b8e23';
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.moveTo(0, -r * 1.2);
      ctx.quadraticCurveTo(6 * s, -r * 1.5, 12 * s, -r * 1.35);
      ctx.stroke();
    }
  } else {
    // Fruit for the other crops, more of it as the plant matures.
    const fruits = stage >= 5 ? 3 : stage >= 4 ? 2 : stage >= 3 ? 1 : 0;
    const spots = [[-16, -h * 0.75], [14, -h * 0.9], [0, -h * 0.6]];
    for (let i = 0; i < fruits; i += 1) {
      const [fx, fy] = spots[i];
      ctx.fillStyle = crop.fruit;
      if (crop.id === 'carrot') {
        // The orange root tip peeking out of the soil.
        ctx.beginPath();
        ctx.moveTo(fx - 7 * s, -2);
        ctx.lineTo(fx + 7 * s, -2);
        ctx.lineTo(fx, 12 * s);
        ctx.closePath();
        ctx.fill();
      } else if (crop.id === 'strawberry') {
        ctx.beginPath();
        ctx.moveTo(fx, fy + 8 * s);
        ctx.quadraticCurveTo(fx - 9 * s, fy - 2 * s, fx, fy - 8 * s);
        ctx.quadraticCurveTo(fx + 9 * s, fy - 2 * s, fx, fy + 8 * s);
        ctx.fill();
        ctx.fillStyle = '#fff';
        for (const [sx, sy] of [[-4, -3], [4, -3], [0, 2]]) {
          ellipse(ctx, fx + sx * s, fy + sy * s, 1.6 * s, 1.6 * s);
          ctx.fill();
        }
      } else if (crop.id === 'turnip') {
        ellipse(ctx, fx, fy, 10 * s, 9 * s);
        ctx.fill();
        ctx.fillStyle = '#efe6ff';
        ellipse(ctx, fx, fy + 4 * s, 7 * s, 5 * s);
        ctx.fill();
      } else {
        ellipse(ctx, fx, fy, 9 * s, 9 * s);
        ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ellipse(ctx, fx - 3 * s, fy - 3 * s, 3 * s, 3 * s);
        ctx.fill();
      }
    }
    if (crop.id === 'strawberry' && stage >= 3) {
      // White blossoms before the berries.
      ctx.fillStyle = '#fff';
      for (const [bx, by] of [[-20, -h * 0.5], [20, -h * 0.55]]) {
        for (let p = 0; p < 5; p += 1) {
          const a = (p / 5) * Math.PI * 2;
          ellipse(ctx, bx + Math.cos(a) * 4 * s, by + Math.sin(a) * 4 * s, 3 * s, 3 * s);
          ctx.fill();
        }
      }
    }
  }
  if (stage === 5) {
    // Ready crops sparkle.
    ctx.fillStyle = '#ffe066';
    for (const [sx, sy] of [[-24, -h - 8], [22, -h - 14], [0, -h - 20]]) {
      ctx.save();
      ctx.translate(sx * s, sy * s);
      ctx.rotate(0.6);
      ctx.fillRect(-1.5 * s, -6 * s, 3 * s, 12 * s);
      ctx.fillRect(-6 * s, -1.5 * s, 12 * s, 3 * s);
      ctx.restore();
    }
  }
  ctx.restore();
}

/** The watering can that follows the mouse, tilted while it pours. */
function drawWateringCan(ctx, x, y, pouring, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.35 : -0.12);
  // Body.
  ctx.fillStyle = '#2f7fc1';
  roundRect(ctx, -26, -18, 52, 36, 10);
  ctx.fill();
  ctx.fillStyle = '#3f97d6';
  roundRect(ctx, -26, -18, 52, 14, 10);
  ctx.fill();
  // Handle.
  ctx.strokeStyle = '#245f8f';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(28, 0, 14, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  // Spout.
  ctx.strokeStyle = '#2f7fc1';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-26, 4);
  ctx.lineTo(-46, 14);
  ctx.stroke();
  ctx.fillStyle = '#7fb8e0';
  ctx.beginPath();
  ctx.arc(-48, 15, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  if (pouring) {
    ctx.fillStyle = 'rgba(74,163,223,0.85)';
    for (let i = 0; i < 5; i += 1) {
      const t = ((time * 0.9 + i * 0.2) % 1);
      const dx = -48 + t * 10;
      const dy = 22 + t * t * 46;
      ellipse(ctx, x + dx, y + dy, 2.5, 4);
      ctx.fill();
    }
  }
}

function drawBed(ctx, state, index, time) {
  const col = index % GRID.cols;
  const row = Math.floor(index / GRID.cols);
  const x = GRID.x + col * (GRID.plotW + GRID.gapX);
  const y = GRID.y + row * (GRID.plotH + GRID.gapY);
  const plot = state.plots[index];
  const stage = growthStage(plot);
  const cx = x + GRID.plotW / 2;
  const soilY = y + GRID.plotH - 46;

  // Shadow + soil mound.
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ellipse(ctx, cx, soilY + 34, GRID.plotW / 2 - 6, 12);
  ctx.fill();
  ctx.fillStyle = plot.moisture > 0.6 ? '#5d3a1e' : '#8a5a2b';
  roundRect(ctx, x + 6, soilY - 8, GRID.plotW - 12, 38, 16);
  ctx.fill();
  ctx.fillStyle = plot.moisture > 0.6 ? '#4a2d16' : '#6f4520';
  for (let i = 0; i < 7; i += 1) {
    const sx = x + 24 + ((i * 29) % (GRID.plotW - 48));
    ellipse(ctx, sx, soilY + 12 + ((i * 7) % 14), 5, 3);
    ctx.fill();
  }
  // Dry beds show a cracked hint; wet beds a droplet.
  if (plot.cropId && !plot.ready) {
    if (plot.moisture < MOISTURE_NEED) {
      ctx.fillStyle = '#c0392b';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('💧 thirsty', x + 10, y + 32);
    } else {
      ctx.fillStyle = '#2f7fc1';
      ctx.font = '13px system-ui, sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('💧 watered', x + 10, y + 32);
    }
  }
  if (plot.cropId) {
    const crop = CROP_BY_ID[plot.cropId];
    drawPlant(ctx, crop, stage, cx, soilY + 6, 1.05);
    ctx.fillStyle = '#f7ead0';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(crop.name, cx, soilY + 26);
    if (plot.ready) {
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 3;
      roundRect(ctx, x + 2, y + 2, GRID.plotW - 4, GRID.plotH - 4, 14);
      ctx.stroke();
      ctx.fillStyle = 'rgba(61,43,22,0.85)';
      roundRect(ctx, cx - 88, y + 6, 176, 22, 11);
      ctx.fill();
      ctx.fillStyle = '#ffd700';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('★ READY — harvest! ★', cx, y + 21);
    } else {
      const pct = Math.round(plot.progress * 100);
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      roundRect(ctx, x + 10, y + 8, GRID.plotW - 20, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#5da83c';
      roundRect(ctx, x + 10, y + 8, (GRID.plotW - 20) * plot.progress, 8, 4);
      ctx.fill();
      ctx.fillStyle = '#3d2b16';
      ctx.font = '11px system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(`${pct}%`, x + GRID.plotW - 10, y + 32);
    }
  } else {
    ctx.fillStyle = 'rgba(61,43,22,0.55)';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed — click to plant', cx, soilY + 14);
  }
  void time;
}

function drawWell(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ellipse(ctx, WELL.x + WELL.w / 2, WELL.y + WELL.h - 6, WELL.w / 2 - 4, 10);
  ctx.fill();
  ctx.fillStyle = '#9a9a9a';
  roundRect(ctx, WELL.x + 8, WELL.y + 52, WELL.w - 16, 78, 12);
  ctx.fill();
  ctx.fillStyle = '#7d7d7d';
  roundRect(ctx, WELL.x + 8, WELL.y + 52, WELL.w - 16, 14, 12);
  ctx.fill();
  ctx.fillStyle = '#2f6f9f';
  ellipse(ctx, WELL.x + WELL.w / 2, WELL.y + 66, WELL.w / 2 - 16, 10);
  ctx.fill();
  ctx.strokeStyle = '#6b4a2f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(WELL.x + 14, WELL.y + 56);
  ctx.lineTo(WELL.x + 14, WELL.y + 6);
  ctx.moveTo(WELL.x + WELL.w - 14, WELL.y + 56);
  ctx.lineTo(WELL.x + WELL.w - 14, WELL.y + 6);
  ctx.stroke();
  ctx.fillStyle = '#a34d2d';
  ctx.beginPath();
  ctx.moveTo(WELL.x - 4, WELL.y + 10);
  ctx.lineTo(WELL.x + WELL.w / 2, WELL.y - 14);
  ctx.lineTo(WELL.x + WELL.w + 4, WELL.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#3d2b16';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Well', WELL.x + WELL.w / 2, WELL.y + WELL.h - 10);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillText('click to refill (R)', WELL.x + WELL.w / 2, WELL.y + WELL.h + 14);
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = '#2f5233';
  ctx.fillRect(0, 0, VIEW.width, 84);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🌻 Sproutwood', 16, 36);
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillStyle = '#cfe8b8';
  ctx.fillText('A garden of four seasons', 18, 60);

  // Season calendar: four chips, eight day-dots each, today pulsing.
  const calX = 360;
  const calW = 124;
  SEASONS.forEach((season, i) => {
    const x = calX + i * (calW + 8);
    const isCurrent = i === state.seasonIndex;
    ctx.fillStyle = isCurrent ? '#ffffff' : 'rgba(255,255,255,0.16)';
    roundRect(ctx, x, 10, calW, 64, 10);
    ctx.fill();
    ctx.fillStyle = isCurrent ? season.accent : '#e8f2e0';
    ctx.font = `bold 14px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(season.name, x + calW / 2, 32);
    for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
      const dx = x + 14 + d * 12;
      const dy = 52;
      const done = isCurrent && d < state.dayInSeason;
      const today = isCurrent && d === state.dayInSeason - 1;
      ctx.fillStyle = done ? season.color : isCurrent ? '#c9d8c0' : 'rgba(255,255,255,0.35)';
      ellipse(ctx, dx, dy, today ? 7 : 5, today ? 7 : 5);
      ctx.fill();
      if (today) {
        ctx.strokeStyle = season.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(dx, dy, 9, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  });

  // Coins, day and weather on the right.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd700';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.fillText(`🪙 ${state.coins}`, 1252, 36);
  ctx.fillStyle = '#e8f2e0';
  ctx.font = '14px system-ui, sans-serif';
  const season = currentSeason(state);
  const weatherLabel = { clear: '☀️ Clear', rain: '🌧️ Rain', sunny: '🔥 Sunny', breeze: '🍃 Breeze' }[state.weather];
  ctx.fillText(`Day ${state.absoluteDay} · ${season.name} ${state.dayInSeason}/${DAYS_PER_SEASON} · Year ${state.year} · ${weatherLabel}`, 1252, 62);
}

function drawLeftPanel(ctx, state) {
  ctx.fillStyle = '#f7f0dd';
  ctx.fillRect(0, 84, 240, VIEW.height - 84);
  ctx.fillStyle = '#3d2b16';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🪣 Watering Can', 14, 116);
  // Can water gauge.
  ctx.fillStyle = '#d8cdb2';
  roundRect(ctx, 14, 126, 212, 16, 8);
  ctx.fill();
  ctx.fillStyle = '#2f7fc1';
  roundRect(ctx, 14, 126, 212 * (state.canWater / CAN_CAPACITY), 16, 8);
  ctx.fill();
  ctx.fillStyle = '#3d2b16';
  ctx.font = '13px system-ui, sans-serif';
  ctx.fillText(`${state.canWater} / ${CAN_CAPACITY} water`, 14, 160);
  ctx.fillStyle = '#7a6a4d';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Refill at the well (R)', 14, 178);

  ctx.fillStyle = '#3d2b16';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('🌱 Seed Pouch', 14, 210);
  ctx.fillStyle = '#7a6a4d';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Click a seed to hold it,', 14, 228);
  ctx.fillText('then click an empty bed.', 14, 244);

  CROPS.forEach((crop, i) => {
    const y = SEED_LIST_Y + i * SEED_ROW_H;
    const selected = state.selectedSeed === crop.id;
    ctx.fillStyle = selected ? '#ffe9a8' : '#fffdf4';
    roundRect(ctx, 10, y, 220, 54, 10);
    ctx.fill();
    if (selected) {
      ctx.strokeStyle = '#d99a06';
      ctx.lineWidth = 2;
      roundRect(ctx, 10, y, 220, 54, 10);
      ctx.stroke();
    }
    drawPlant(ctx, crop, 3, 34, y + 44, 0.42);
    ctx.fillStyle = '#3d2b16';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.name, 56, y + 20);
    const price = sellPrice(state, crop);
    const inSeason = crop.season === null || crop.season === currentSeason(state).id;
    ctx.fillStyle = '#7a6a4d';
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText(`[${crop.key}] ${crop.days}d · sells ${price}c${inSeason && crop.season ? ' ★' : ''}`, 56, y + 40);
    ctx.fillStyle = '#3d2b16';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`×${state.seeds[crop.id] ?? 0}`, 168, y + 34);
    // Buy button.
    ctx.fillStyle = state.coins >= crop.seedPrice ? '#5da83c' : '#b9b09a';
    roundRect(ctx, 178, y + 12, 46, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`+${crop.seedPrice}c`, 201, y + 31);
  });

  // Harvest basket.
  ctx.fillStyle = '#3d2b16';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('🧺 Harvest Basket', 14, 596);
  CROPS.forEach((crop, i) => {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const x = 14 + col * 74;
    const y = 610 + row * 46;
    ctx.fillStyle = '#fffdf4';
    roundRect(ctx, x, y, 68, 38, 8);
    ctx.fill();
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, x + 12, y + 19, 7, 7);
    ctx.fill();
    ctx.fillStyle = '#3d2b16';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`×${state.harvest[crop.id] ?? 0}`, x + 24, y + 24);
  });
  ctx.fillStyle = '#7a6a4d';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(`Earned so far: ${state.totalEarned} coins`, 14, 712);
}

function drawBottomBar(ctx, state) {
  // Goal progress.
  ctx.fillStyle = '#3d2b16';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`Goal: earn ${GOAL_COINS} coins to become Master Gardener`, 258, 612);
  ctx.fillStyle = '#d8cdb2';
  roundRect(ctx, 258, 620, 584, 10, 5);
  ctx.fill();
  ctx.fillStyle = state.goalReached ? '#ffd700' : '#5da83c';
  roundRect(ctx, 258, 620, 584 * Math.min(1, state.totalEarned / GOAL_COINS), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#3d2b16';
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(`${Math.min(state.totalEarned, GOAL_COINS)}/${GOAL_COINS}`, 850, 612);

  const button = (box, label, bg) => {
    ctx.fillStyle = bg;
    roundRect(ctx, box.x, box.y, box.w, box.h, 12);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, box.x + box.w / 2, box.y + 35);
  };
  button(END_DAY_BUTTON, '🌙 End Day (Space)', '#2f5233');
  button(NEW_GARDEN_BUTTON, '🌱 New Garden', '#7a6a4d');
  button(MUTE_BUTTON, state.muted ? '🔇 Muted' : '🔊 Sound', '#4a7ea6');

  // Message log.
  ctx.textAlign = 'left';
  state.messages.forEach((msg, i) => {
    ctx.fillStyle = i === 0 ? '#3d2b16' : 'rgba(61,43,22,0.6)';
    ctx.font = i === 0 ? 'bold 13px system-ui, sans-serif' : '13px system-ui, sans-serif';
    ctx.fillText(`• ${msg}`, 862, 640 + i * 20);
  });
  ctx.fillStyle = '#7a6a4d';
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('Keys: 1–6 seeds · R refill · M mute · Space end day', 258, 700);
}

/** Draw one frame. `input` carries the mouse; `time` seconds drive animation. */
export function render(ctx, state, input, time) {
  const season = currentSeason(state);
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, season.skyTop);
  sky.addColorStop(1, season.skyBottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.fillStyle = season.id === 'winter' ? '#eef3f6' : '#8fce5a';
  ctx.fillRect(240, 84, VIEW.width - 240, VIEW.height - 84);
  // Grass tufts and flowers for texture.
  ctx.fillStyle = season.id === 'winter' ? '#d7e6ee' : '#6db344';
  for (let i = 0; i < 40; i += 1) {
    const gx = 250 + ((i * 173) % 1000);
    const gy = 96 + ((i * 97) % 500);
    ctx.beginPath();
    ctx.moveTo(gx, gy);
    ctx.lineTo(gx + 4, gy - 8);
    ctx.lineTo(gx + 8, gy);
    ctx.closePath();
    ctx.fill();
  }
  if (season.id === 'spring' || season.id === 'summer') {
    const petals = ['#ff9ec6', '#fff', '#ffd94d'];
    for (let i = 0; i < 14; i += 1) {
      const fx = 260 + ((i * 211) % 980);
      const fy = 100 + ((i * 131) % 480);
      ctx.fillStyle = petals[i % petals.length];
      for (let p = 0; p < 5; p += 1) {
        const a = (p / 5) * Math.PI * 2;
        ellipse(ctx, fx + Math.cos(a) * 4, fy + Math.sin(a) * 4, 3, 3);
        ctx.fill();
      }
    }
  }
  if (season.id === 'winter') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (let i = 0; i < 30; i += 1) {
      const sx = (i * 167 + Math.floor(time * 12) % 40) % 1280;
      const sy = (i * 89 + Math.floor(time * 20) % 40) % 720;
      ellipse(ctx, sx, sy, 2.5, 2.5);
      ctx.fill();
    }
  }

  drawTopBar(ctx, state);
  drawLeftPanel(ctx, state);
  for (let i = 0; i < state.plots.length; i += 1) drawBed(ctx, state, i, time);
  drawWell(ctx);
  drawBottomBar(ctx, state);

  // Particles and floating texts.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ellipse(ctx, p.x, p.y, p.size, p.size);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floats) {
    ctx.globalAlpha = Math.max(0, f.life);
    ctx.fillStyle = f.color;
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  // Goal banner: in the gap between the top bar and the beds, never over a bed.
  if (state.goalReached) {
    ctx.fillStyle = '#ffd700';
    roundRect(ctx, 480, 94, 320, 32, 16);
    ctx.fill();
    ctx.fillStyle = '#3d2b16';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ Master Gardener ★', 640, 115);
  }

  // The watering can in hand, following the mouse.
  if (input.mouseInside) {
    const hovered = plotCentre(0);
    void hovered;
    const overPlot = (() => {
      for (let i = 0; i < state.plots.length; i += 1) {
        const c = plotCentre(i);
        if (Math.abs(input.mouseX - c.x) < GRID.plotW / 2 && Math.abs(input.mouseY - c.y) < GRID.plotH / 2) return state.plots[i];
      }
      return null;
    })();
    const pouring = overPlot && overPlot.cropId && !overPlot.ready && overPlot.moisture < 0.95;
    drawWateringCan(ctx, input.mouseX, input.mouseY - 14, pouring, time);
  }
}
