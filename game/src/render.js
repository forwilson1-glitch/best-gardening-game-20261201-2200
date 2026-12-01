// Everything the player sees, painted on one canvas: the sky and the season, the garden
// beds with crops at every stage of growth, the watering can in hand, the seed and harvest
// inventories, the season calendar, and the title, day-summary and game-over screens.
// No image is loaded: every leaf, fruit and droplet is drawn from the palette in config.js.
import {
  BEDS, CROPS, DAYS_PER_SEASON, FIELD, FONT, FONT_DISPLAY, GOAL_COINS, PALETTE, SEASONS,
  STAGE_EMPTY, STAGE_GROWING, STAGE_MATURE, STAGE_SEED, STAGE_SPROUT, START_COINS, TOTAL_DAYS, WEATHER,
} from './config.js';
import { TOOL_CAN } from './world.js';

export const SCREEN_TITLE = 0;
export const SCREEN_PLAY = 1;
export const SCREEN_PAUSED = 2;
export const SCREEN_OVER = 3;
export const SCREEN_SUMMARY = 4;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, weight = 600, align = 'left', font = FONT) {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

function plotRect(col, row) {
  return {
    x: BEDS.x + col * (BEDS.plot + BEDS.gap),
    y: BEDS.y + row * (BEDS.plot + BEDS.gap),
    w: BEDS.plot,
    h: BEDS.plot,
  };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  let rainDrops = [];
  for (let i = 0; i < 40; i += 1) rainDrops.push({ x: (i * 173) % 1280, y: (i * 97) % 720, speed: 420 + (i % 5) * 40 });

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = FIELD.width * dpr;
    canvas.height = FIELD.height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  function drawSky(season, weather, time) {
    const s = SEASONS[season];
    const grad = ctx.createLinearGradient(0, 0, 0, 720);
    grad.addColorStop(0, s.skyTop);
    grad.addColorStop(0.55, s.sky);
    grad.addColorStop(0.56, s.ground);
    grad.addColorStop(1, s.ground);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Sun with a soft halo, clear of the header bar and the side panels.
    ctx.fillStyle = s.sun;
    ctx.beginPath();
    ctx.arc(1200, 122, 30, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 220, 120, 0.25)';
    ctx.beginPath();
    ctx.arc(1200, 122, 46, 0, Math.PI * 2);
    ctx.fill();
    // Drifting clouds.
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    const cx = (time * 12) % 1400 - 60;
    for (const [ox, oy, ow] of [[0, 46, 120], [420, 30, 150], [820, 58, 110]]) {
      const x = ((cx + ox) % 1400) - 60;
      ctx.beginPath();
      ctx.ellipse(x, oy, ow / 2, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 30, oy + 6, ow / 3, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    if (weather === 2) {
      ctx.strokeStyle = 'rgba(120, 180, 220, 0.7)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (const drop of rainDrops) {
        ctx.moveTo(drop.x, drop.y);
        ctx.lineTo(drop.x - 4, drop.y + 14);
      }
      ctx.stroke();
    }
  }

  function drawCrop(x, y, crop, stage, t) {
    const cx = x + BEDS.plot / 2;
    const base = y + BEDS.plot - 14;
    const sway = Math.sin(t * 2 + x * 0.05) * 2;
    if (stage === STAGE_SEED) {
      ctx.fillStyle = crop.seed;
      for (const [dx, dy] of [[-10, -4], [8, -2], [0, -8]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, base + dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }
    // Stem.
    const height = stage === STAGE_SPROUT ? 18 : stage === STAGE_GROWING ? 34 : 44;
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + sway, base - height * 0.6, cx + sway * 1.5, base - height);
    ctx.stroke();
    // Leaves.
    ctx.fillStyle = crop.leaf;
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(cx + dir * 12, base - height * 0.55, 13, 6, dir * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    if (stage === STAGE_SPROUT) return;
    // Fruit / head, bigger and brighter when mature.
    const ripe = stage === STAGE_MATURE;
    const r = ripe ? 15 : 10;
    const fy = base - height - 4;
    ctx.fillStyle = crop.fruit;
    if (crop.id === 'carrot') {
      ctx.beginPath();
      ctx.moveTo(cx - 9, fy - 6);
      ctx.lineTo(cx + 9, fy - 6);
      ctx.lineTo(cx, fy + 18);
      ctx.closePath();
      ctx.fill();
    } else if (crop.id === 'sunflower') {
      ctx.beginPath();
      ctx.arc(cx, fy, r + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6d4c2f';
      ctx.beginPath();
      ctx.arc(cx, fy, r - 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (crop.id === 'lettuce') {
      ctx.beginPath();
      ctx.arc(cx, fy + 4, r + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.arc(cx - 4, fy, 5, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.arc(cx, fy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.3)';
      ctx.beginPath();
      ctx.arc(cx - 4, fy - 4, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (ripe) {
      // A ripe crop sparkles so the player can spot it at a glance.
      const tw = 0.6 + 0.4 * Math.sin(t * 4 + x);
      ctx.fillStyle = `rgba(255, 240, 160, ${tw})`;
      for (const [dx, dy] of [[-22, -18], [22, -26], [18, 8]]) {
        ctx.beginPath();
        ctx.arc(cx + dx, fy + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawPlot(plot, cursor, t) {
    const r = plotRect(plot.col, plot.row);
    const isCursor = cursor.col === plot.col && cursor.row === plot.row;
    // Soil: tilled and lighter than the bed when empty, wet and dark when watered,
    // pale and cracked when dry.
    ctx.fillStyle = plot.stage === STAGE_EMPTY ? '#7d5a38' : plot.watered ? '#5a3d24' : plot.dry ? '#8a6a44' : '#6d4c2f';
    roundRect(ctx, r.x, r.y, r.w, r.h, 12);
    ctx.fill();
    // Furrows, so an empty plot still reads as a dug plot, not a blank tile.
    ctx.strokeStyle = 'rgba(60, 40, 20, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let f = 1; f <= 3; f += 1) {
      const fy = r.y + (r.h / 4) * f;
      ctx.moveTo(r.x + 12, fy);
      ctx.lineTo(r.x + r.w - 12, fy);
    }
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    roundRect(ctx, r.x + 4, r.y + r.h - 18, r.w - 8, 12, 6);
    ctx.fill();
    if (plot.dry) {
      ctx.strokeStyle = 'rgba(60,40,20,0.5)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(r.x + 20, r.y + 30);
      ctx.lineTo(r.x + 40, r.y + 44);
      ctx.lineTo(r.x + 58, r.y + 32);
      ctx.moveTo(r.x + 60, r.y + 60);
      ctx.lineTo(r.x + 74, r.y + 74);
      ctx.stroke();
    }
    if (plot.stage !== STAGE_EMPTY) drawCrop(r.x, r.y, CROPS[plot.crop], plot.stage, t);
    if (plot.watered) {
      ctx.fillStyle = PALETTE.water;
      for (const [dx, dy] of [[14, 14], [r.w - 16, 18], [20, r.h - 22]]) {
        ctx.beginPath();
        ctx.arc(r.x + dx, r.y + dy, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (plot.flash > 0) {
      ctx.fillStyle = `rgba(255, 255, 255, ${Math.min(0.5, plot.flash)})`;
      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
    }
    if (isCursor) {
      ctx.strokeStyle = '#fff8e7';
      ctx.lineWidth = 3;
      roundRect(ctx, r.x - 3, r.y - 3, r.w + 6, r.h + 6, 14);
      ctx.stroke();
    }
  }

  function drawWateringCan(x, y, big) {
    const s = big ? 1 : 0.7;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    // Body, spout, handle and the rose that sprinkles.
    ctx.fillStyle = '#7fae8e';
    roundRect(ctx, -16, -12, 34, 24, 8);
    ctx.fill();
    ctx.fillStyle = '#5d8a6d';
    ctx.beginPath();
    ctx.moveTo(18, -4);
    ctx.lineTo(38, -14);
    ctx.lineTo(40, -6);
    ctx.lineTo(20, 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#5d8a6d';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(-16, 0, 10, Math.PI * 0.6, Math.PI * 1.5);
    ctx.stroke();
    ctx.fillStyle = '#4aa8d8';
    ctx.beginPath();
    ctx.arc(40, -12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawHeader(state, season) {
    // Top bar: title left, coins centre, season calendar right.
    ctx.fillStyle = 'rgba(255, 248, 231, 0.94)';
    roundRect(ctx, 24, 16, 1232, 64, 14);
    ctx.fill();
    ctx.fillStyle = PALETTE.ink;
    text(ctx, 'Sunny Acres', 44, 58, 30, PALETTE.ink, 700, 'left', FONT_DISPLAY);
    text(ctx, 'a little garden game', 210, 58, 15, PALETTE.muted, 500);
    // Coins.
    ctx.fillStyle = PALETTE.coin;
    ctx.beginPath();
    ctx.arc(560, 48, 13, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '¢', 560, 53, 15, '#7a5a00', 800, 'center');
    text(ctx, `${state.coins}`, 582, 58, 26, PALETTE.ink, 800);
    text(ctx, `/ ${GOAL_COINS} goal`, 640, 58, 15, PALETTE.muted, 500);
    // Goal progress bar.
    ctx.fillStyle = '#e8d9b0';
    roundRect(ctx, 740, 40, 130, 12, 6);
    ctx.fill();
    ctx.fillStyle = PALETTE.coin;
    roundRect(ctx, 740, 40, Math.min(130, (130 * state.coins) / GOAL_COINS), 12, 6);
    ctx.fill();
    // Season calendar: three season chips, ten day dots each, today ringed.
    const seasons = ['Spring', 'Summer', 'Autumn'];
    let cx = 900;
    for (let s = 0; s < 3; s += 1) {
      const active = season === s;
      text(ctx, seasons[s], cx, 36, 13, active ? PALETTE.ink : PALETTE.muted, active ? 800 : 500, 'center');
      for (let d = 0; d < DAYS_PER_SEASON; d += 1) {
        const dx = cx - 45 + d * 10;
        const dayNumber = s * DAYS_PER_SEASON + d + 1;
        const done = dayNumber < state.day;
        const today = dayNumber === state.day;
        ctx.fillStyle = done ? PALETTE.leaf : today ? PALETTE.accent : '#e8d9b0';
        ctx.beginPath();
        ctx.arc(dx, 56, today ? 5.5 : 4, 0, Math.PI * 2);
        ctx.fill();
        if (today) {
          ctx.strokeStyle = PALETTE.ink;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(dx, 56, 8, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
      cx += 110;
    }
    text(ctx, `Day ${state.day} of ${TOTAL_DAYS} · ${WEATHER[state.weather].name}`, 900, 76, 12, PALETTE.muted, 500, 'left');
  }

  function drawSidePanel(state) {
    // Left: seed inventory. Right: harvest inventory.
    ctx.fillStyle = 'rgba(255, 248, 231, 0.94)';
    roundRect(ctx, 24, 96, 200, 68, 12);
    ctx.fill();
    text(ctx, 'SEED PACKETS', 40, 120, 12, PALETTE.muted, 700);
    let x = 40;
    for (let i = 0; i < CROPS.length; i += 1) {
      ctx.fillStyle = CROPS[i].leaf;
      roundRect(ctx, x, 128, 26, 22, 5);
      ctx.fill();
      text(ctx, `${state.seeds[i]}`, x + 13, 145, 14, '#fff', 800, 'center');
      x += 32;
    }
    ctx.fillStyle = 'rgba(255, 248, 231, 0.94)';
    roundRect(ctx, 1056, 96, 200, 68, 12);
    ctx.fill();
    text(ctx, 'HARVESTED', 1072, 120, 12, PALETTE.muted, 700);
    let hx = 1072;
    for (let i = 0; i < CROPS.length; i += 1) {
      ctx.fillStyle = CROPS[i].fruit;
      ctx.beginPath();
      ctx.arc(hx + 10, 139, 9, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, `${state.harvest[i]}`, hx + 24, 145, 14, PALETTE.ink, 800);
      hx += 36;
    }
  }

  function drawFieldGuide(state, season) {
    // Right-hand panel: what each crop needs, so the season rule is visible, not guessed.
    const x = 706;
    const y = 176;
    const w = 550;
    const h = 440;
    ctx.fillStyle = 'rgba(255, 248, 231, 0.94)';
    roundRect(ctx, x, y, w, h, 14);
    ctx.fill();
    text(ctx, 'FIELD GUIDE', x + 24, y + 34, 13, PALETTE.muted, 700);
    text(ctx, SEASONS[season].name, x + w - 24, y + 34, 15, PALETTE.leafDark, 800, 'right');
    let cy = y + 62;
    for (const crop of CROPS) {
      const inSeason = crop.season === season;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(x + 40, cy, 12, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, crop.name, x + 62, cy + 5, 17, PALETTE.ink, 700);
      text(ctx, inSeason ? '★ in season — full speed' : 'out of season — half speed', x + 200, cy + 5, 13, inSeason ? PALETTE.leafDark : PALETTE.muted, 600);
      text(ctx, `${crop.days} day${crop.days === 1 ? '' : 's'} to grow · seed ${crop.cost}¢ · sells ${crop.sell}¢`, x + 62, cy + 26, 13, PALETTE.muted, 500);
      cy += 48;
    }
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x + 24, cy + 2);
    ctx.lineTo(x + w - 24, cy + 2);
    ctx.stroke();
    text(ctx, 'How a day works', x + 24, cy + 30, 14, PALETTE.ink, 700);
    text(ctx, 'Plant in the morning, water every plot, then End Day.', x + 24, cy + 54, 13, PALETTE.muted, 500);
    text(ctx, 'Only watered plots grow overnight. Rain waters them all.', x + 24, cy + 74, 13, PALETTE.muted, 500);
    text(ctx, 'A ripe crop sparkles — pick it and it sells on the spot.', x + 24, cy + 94, 13, PALETTE.muted, 500);
    text(ctx, `Goal: ${GOAL_COINS} coins by the end of autumn.`, x + 24, cy + 108, 13, PALETTE.accentDark, 700);
  }

  function drawToolbar(state) {
    // Bottom toolbar: five seed packets, the watering can in hand, and End Day.
    const slotW = 118;
    const gap = 10;
    let x = 52;
    for (let i = 0; i < CROPS.length; i += 1) {
      const selected = state.tool === i;
      ctx.fillStyle = selected ? '#fff' : 'rgba(255, 248, 231, 0.92)';
      roundRect(ctx, x, 640, slotW, 60, 10);
      ctx.fill();
      if (selected) {
        ctx.strokeStyle = PALETTE.accent;
        ctx.lineWidth = 3;
        roundRect(ctx, x, 640, slotW, 60, 10);
        ctx.stroke();
      }
      ctx.fillStyle = CROPS[i].leaf;
      ctx.beginPath();
      ctx.arc(x + 18, 662, 9, 0, Math.PI * 2);
      ctx.fill();
      text(ctx, CROPS[i].name, x + 32, 660, 13, PALETTE.ink, 700);
      text(ctx, `${i + 1} · ${state.seeds[i]} left · ${CROPS[i].cost}¢`, x + 32, 678, 11, PALETTE.muted, 500);
      text(ctx, `sells ${CROPS[i].sell}¢`, x + 32, 694, 11, PALETTE.muted, 500);
      x += slotW + gap;
    }
    // The watering can, always in hand.
    const canSelected = state.tool === TOOL_CAN;
    ctx.fillStyle = canSelected ? '#fff' : 'rgba(255, 248, 231, 0.92)';
    roundRect(ctx, x, 640, slotW, 60, 10);
    ctx.fill();
    if (canSelected) {
      ctx.strokeStyle = PALETTE.accent;
      ctx.lineWidth = 3;
      roundRect(ctx, x, 640, slotW, 60, 10);
      ctx.stroke();
    }
    // Icon on the left (spout ends near x+48), label on the right from x+52: the two
    // used to overlap, the spout and rose landing on top of "Water can".
    drawWateringCan(x + 16, 670, false);
    text(ctx, 'Water can', x + 52, 664, 12, PALETTE.ink, 700);
    text(ctx, 'W · water', x + 52, 682, 11, PALETTE.muted, 500);
    // End Day is the one primary action.
    ctx.fillStyle = PALETTE.accent;
    roundRect(ctx, 1080, 640, 148, 60, 10);
    ctx.fill();
    text(ctx, 'End Day  →', 1154, 668, 17, '#fff', 800, 'center');
    text(ctx, 'press E', 1154, 688, 11, 'rgba(255,255,255,0.85)', 500, 'center');
    // Hint line above the toolbar.
    const toolName = state.tool === TOOL_CAN ? 'Watering can' : `${CROPS[state.tool].name} seeds`;
    text(ctx, `In hand: ${toolName} — click a plot or use arrows + Enter · ripe crops sell the moment you pick them`, 640, 628, 13, '#fff8e7', 500, 'center');
  }

  function drawMessage(state) {
    if (state.messageTime > 0 && state.message) {
      ctx.fillStyle = 'rgba(47, 58, 38, 0.85)';
      const w = Math.min(900, 14 + state.message.length * 7.5);
      roundRect(ctx, 640 - w / 2, 96, w, 30, 15);
      ctx.fill();
      text(ctx, state.message, 640, 116, 14, '#fff8e7', 600, 'center');
    }
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(47, 58, 38, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 290, 130, 700, 460, 18);
    ctx.fill();
    text(ctx, 'Sunny Acres', 640, 220, 56, PALETTE.leafDark, 700, 'center', FONT_DISPLAY);
    text(ctx, 'Plant it. Water it. Watch it grow.', 640, 258, 20, PALETTE.muted, 500, 'center');
    drawWateringCan(640, 320, true);
    text(ctx, 'You have 30 days — one spring, one summer, one autumn —', 640, 380, 16, PALETTE.ink, 500, 'center');
    text(ctx, `to turn ${START_COINS} coins into ${GOAL_COINS}. Rain waters for free;`, 640, 406, 16, PALETTE.ink, 500, 'center');
    text(ctx, 'crops out of season grow half as fast. Ripe crops sell on the spot.', 640, 432, 16, PALETTE.ink, 500, 'center');
    ctx.fillStyle = PALETTE.accent;
    roundRect(ctx, 500, 462, 280, 52, 12);
    ctx.fill();
    text(ctx, 'Start gardening  ⏎', 640, 496, 19, '#fff', 800, 'center');
    text(ctx, 'Arrows move · 1–5 seeds · W watering can · E end day · P pause', 640, 548, 13, PALETTE.muted, 500, 'center');
    if (best > 0) text(ctx, `Best score so far: ${best}`, 640, 572, 13, PALETTE.muted, 600, 'center');
  }

  function drawSummary(state) {
    const s = state.daySummary;
    if (!s) return;
    ctx.fillStyle = 'rgba(47, 58, 38, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 390, 190, 500, 300, 18);
    ctx.fill();
    text(ctx, `Day ${s.day} done`, 640, 250, 32, PALETTE.leafDark, 700, 'center', FONT_DISPLAY);
    text(ctx, s.rain ? 'Rain fell overnight — every plot got a free drink.' : 'A dry night — only watered plots grew.', 640, 292, 15, PALETTE.muted, 500, 'center');
    text(ctx, `${s.grown} plot${s.grown === 1 ? '' : 's'} grew a stage`, 640, 336, 18, PALETTE.ink, 600, 'center');
    text(ctx, `${s.ripened} crop${s.ripened === 1 ? '' : 's'} ripened — pick them before they wait too long`, 640, 366, 18, PALETTE.ink, 600, 'center');
    text(ctx, `Coins: ${state.coins} / ${GOAL_COINS} · Day ${state.day} of ${TOTAL_DAYS}`, 640, 404, 15, PALETTE.muted, 600, 'center');
    ctx.fillStyle = PALETTE.accent;
    roundRect(ctx, 520, 428, 240, 44, 10);
    ctx.fill();
    text(ctx, 'Keep gardening  ⏎', 640, 457, 17, '#fff', 800, 'center');
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(47, 58, 38, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    ctx.fillStyle = PALETTE.panel;
    roundRect(ctx, 340, 150, 600, 420, 18);
    ctx.fill();
    text(ctx, state.won ? 'A golden harvest!' : 'Autumn has ended', 640, 230, 40, state.won ? PALETTE.accentDark : PALETTE.leafDark, 700, 'center', FONT_DISPLAY);
    text(ctx, state.won
      ? `You turned 40 coins into ${state.coins} — the garden paid off.`
      : `You finished with ${state.coins} coins — ${GOAL_COINS} was the goal.`, 640, 280, 16, PALETTE.ink, 500, 'center');
    text(ctx, `Crops harvested: ${state.harvestedTotal} · Coins earned: ${state.earnedTotal}`, 640, 318, 16, PALETTE.ink, 600, 'center');
    text(ctx, `Score: ${state.score}`, 640, 356, 22, PALETTE.ink, 800, 'center');
    if (state.score >= best && state.score > 0) text(ctx, 'A new best score!', 640, 388, 15, PALETTE.accentDark, 700, 'center');
    ctx.fillStyle = PALETTE.accent;
    roundRect(ctx, 500, 420, 280, 52, 12);
    ctx.fill();
    text(ctx, 'Play again  ⏎', 640, 454, 19, '#fff', 800, 'center');
    text(ctx, 'Press Enter to start a new season', 640, 512, 13, PALETTE.muted, 500, 'center');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(47, 58, 38, 0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    text(ctx, 'Paused', 640, 340, 48, '#fff8e7', 700, 'center', FONT_DISPLAY);
    text(ctx, 'Press P to keep gardening', 640, 384, 16, '#fff8e7', 500, 'center');
  }

  function draw(state, screen, best, time) {
    const season = Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
    drawSky(season, state.weather, time);
    // The garden beds: four long soil rows behind the plots, no wider than the plots.
    const bedWidth = BEDS.cols * BEDS.plot + (BEDS.cols - 1) * BEDS.gap + 24;
    ctx.fillStyle = SEASONS[season].soil;
    for (let row = 0; row < 4; row += 1) {
      roundRect(ctx, 40, BEDS.y + row * (BEDS.plot + BEDS.gap) - 6, bedWidth, BEDS.plot + 12, 16);
      ctx.fill();
    }
    for (const plot of state.plots) drawPlot(plot, state.cursor, time);
    drawFieldGuide(state, season);
    // The watering can follows the cursor when it is in hand.
    if (state.tool === TOOL_CAN && screen === SCREEN_PLAY) {
      const r = plotRect(state.cursor.col, state.cursor.row);
      drawWateringCan(r.x + r.w - 8, r.y + 6, false);
      if (state.plots[state.cursor.row * BEDS.cols + state.cursor.col].flash > 0.25) {
        ctx.fillStyle = PALETTE.water;
        for (let i = 0; i < 5; i += 1) {
          ctx.beginPath();
          ctx.arc(r.x + r.w - 30 + i * 8, r.y + 26 + (i % 2) * 10, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    drawHeader(state, season);
    drawSidePanel(state);
    drawToolbar(state);
    drawMessage(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_SUMMARY) drawSummary(state);
    else if (screen === SCREEN_OVER) drawOver(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
  }

  return { draw };
}
