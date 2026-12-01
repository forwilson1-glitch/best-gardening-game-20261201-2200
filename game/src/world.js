// The game's rules and state, with no drawing and no browser in it: the garden beds, the
// plots and their crops, the watering can, the seed and harvest inventories, the season
// calendar, the weather and the day loop. step() advances one fixed step and returns what
// happened as bit flags, so the caller can react without the world knowing about screens.
// Nothing here allocates after createWorld returns.
import {
  BEDS, CROPS, DAYS_PER_SEASON, GOAL_COINS, SEASONS, START_COINS, STAGE_EMPTY, STAGE_MATURE,
  STAGE_SEED, TOTAL_DAYS, WEATHER,
} from './config.js';

export const EVENT_PLANT = 1;
export const EVENT_WATER = 2;
export const EVENT_HARVEST = 4;
export const EVENT_DAY = 8;
export const EVENT_OVER = 16;
export const EVENT_DENIED = 32;

// Tools: one seed packet per crop, then the watering can.
export const TOOL_CAN = CROPS.length;

function plotAt(col, row) {
  return {
    col, row, crop: -1, stage: STAGE_EMPTY, growth: 0, watered: false, dry: false,
    flash: 0, // seconds left of the little pop animation after an action
  };
}

export function createWorld(random) {
  const plots = [];
  for (let row = 0; row < BEDS.rows; row += 1) {
    for (let col = 0; col < BEDS.cols; col += 1) plots.push(plotAt(col, row));
  }
  const state = {
    plots,
    day: 1,
    coins: START_COINS,
    seeds: CROPS.map(() => 2), // two free packets of each crop to start
    harvest: CROPS.map(() => 0),
    harvestedTotal: 0,
    earnedTotal: 0,
    tool: 0, // selected tool: a crop index, or TOOL_CAN for the watering can
    cursor: { col: 2, row: 1 },
    weather: 0, // index into WEATHER
    message: '',
    messageTime: 0,
    daySummary: null, // { grown, harvested, earned, rain } shown after End Day
    over: false,
    won: false,
    score: 0,
    canReady: true, // the watering can is always in hand; this flags its sparkle
  };

  function seasonIndex() {
    return Math.min(SEASONS.length - 1, Math.floor((state.day - 1) / DAYS_PER_SEASON));
  }

  function seasonDay() {
    return ((state.day - 1) % DAYS_PER_SEASON) + 1;
  }

  function rollWeather() {
    // Rain is rarer in summer, common in autumn; seeded, so a seed replays the same skies.
    const season = seasonIndex();
    const rainChance = season === 1 ? 0.15 : season === 2 ? 0.35 : 0.25;
    const roll = random();
    state.weather = roll < rainChance ? 2 : roll < rainChance + 0.25 ? 1 : 0;
  }

  function say(text) {
    state.message = text;
    state.messageTime = 3;
  }

  function reset() {
    for (const plot of plots) {
      plot.crop = -1;
      plot.stage = STAGE_EMPTY;
      plot.growth = 0;
      plot.watered = false;
      plot.dry = false;
      plot.flash = 0;
    }
    state.day = 1;
    state.coins = START_COINS;
    state.seeds = CROPS.map(() => 2);
    state.harvest = CROPS.map(() => 0);
    state.harvestedTotal = 0;
    state.earnedTotal = 0;
    state.tool = 0;
    state.cursor = { col: 2, row: 1 };
    state.message = '';
    state.messageTime = 0;
    state.daySummary = null;
    state.over = false;
    state.won = false;
    state.score = 0;
    rollWeather();
  }

  function plotAtCursor() {
    return plots[state.cursor.row * BEDS.cols + state.cursor.col];
  }

  /** Plant the selected seed packet in the plot under the cursor. */
  function plant(plot) {
    if (plot.stage !== STAGE_EMPTY) { say('That plot is already planted.'); return EVENT_DENIED; }
    const crop = CROPS[state.tool];
    if (state.seeds[state.tool] <= 0) { say(`No ${crop.name} seeds left — buy more in the shop.`); return EVENT_DENIED; }
    state.seeds[state.tool] -= 1;
    plot.crop = state.tool;
    plot.stage = STAGE_SEED;
    plot.growth = 0;
    plot.watered = false;
    plot.flash = 0.4;
    say(`${crop.name} seeds tucked into the soil. Water them!`);
    return EVENT_PLANT;
  }

  /** Water the plot under the cursor with the can in hand. */
  function water(plot) {
    if (plot.stage === STAGE_EMPTY) { say('Nothing to water here yet.'); return EVENT_DENIED; }
    if (plot.stage === STAGE_MATURE) { say('Already ripe — harvest it instead!'); return EVENT_DENIED; }
    if (plot.watered) { say('Already watered today.'); return EVENT_DENIED; }
    plot.watered = true;
    plot.flash = 0.5;
    say('Splish splash — the soil drinks it up.');
    return EVENT_WATER;
  }

  /** Pick a ripe crop and sell it on the spot for coins. */
  function harvest(plot) {
    if (plot.stage !== STAGE_MATURE) { say('Not ripe yet — give it sun and water.'); return EVENT_DENIED; }
    const cropIndex = plot.crop;
    const crop = CROPS[cropIndex];
    plot.crop = -1;
    plot.stage = STAGE_EMPTY;
    plot.growth = 0;
    plot.watered = false;
    plot.flash = 0.5;
    state.harvest[cropIndex] += 1;
    state.harvestedTotal += 1;
    state.coins += crop.sell;
    state.earnedTotal += crop.sell;
    say(`Harvested a ${crop.name} — sold for ${crop.sell} coins!`);
    return EVENT_HARVEST;
  }

  /** Buy one packet of the selected crop's seeds. */
  function buySeed(cropIndex) {
    const crop = CROPS[cropIndex];
    if (state.coins < crop.cost) { say(`Not enough coins for ${crop.name} seeds (${crop.cost}).`); return EVENT_DENIED; }
    state.coins -= crop.cost;
    state.seeds[cropIndex] += 1;
    say(`Bought a packet of ${crop.name} seeds.`);
    return EVENT_PLANT;
  }

  /** Use the selected tool on the plot under the cursor. A ripe crop is always picked, whatever is in hand. */
  function useTool() {
    const plot = plotAtCursor();
    if (plot.stage === STAGE_MATURE) return harvest(plot);
    if (state.tool === TOOL_CAN) return water(plot);
    return plant(plot);
  }

  /** End the day: crops grow overnight, the season calendar moves, rain waters everything. */
  function endDay() {
    const rain = WEATHER[state.weather].rain;
    let grown = 0;
    let ripened = 0;
    for (const plot of plots) {
      if (plot.stage === STAGE_EMPTY || plot.stage === STAGE_MATURE) { plot.watered = false; continue; }
      const watered = plot.watered || rain;
      plot.watered = false;
      if (!watered) { plot.dry = true; continue; }
      plot.dry = false;
      const crop = CROPS[plot.crop];
      // A crop out of its favourite season grows half as fast.
      const pace = crop.season === seasonIndex() ? 1 : 0.5;
      plot.growth += pace;
      const stages = STAGE_MATURE - STAGE_SEED;
      const next = STAGE_SEED + Math.min(stages, Math.floor((plot.growth / crop.days) * stages));
      if (next > plot.stage) {
        if (next === STAGE_MATURE) ripened += 1;
        plot.stage = next;
        grown += 1;
      }
    }
    state.daySummary = { grown, ripened, rain, day: state.day };
    state.day += 1;
    if (state.day > TOTAL_DAYS) {
      state.over = true;
      state.won = state.coins >= GOAL_COINS;
      state.score = state.coins + state.harvestedTotal * 10;
      return EVENT_DAY | EVENT_OVER;
    }
    rollWeather();
    return EVENT_DAY;
  }

  /** One fixed step: fade messages and plot flashes. The day loop is event-driven. */
  function step(dt) {
    if (state.messageTime > 0) state.messageTime -= dt;
    for (const plot of plots) if (plot.flash > 0) plot.flash -= dt;
    return 0;
  }

  reset();
  return {
    state, reset, seasonIndex, seasonDay, plant, water, harvest, buySeed, useTool, endDay, step,
    plotAtCursor,
  };
}
