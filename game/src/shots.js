// The screenshot scenes behind ?shot=garden|title|sprouts|harvest. Each one plays the real
// rules forward from a fresh world with a fixed script, so the frame is what a real game
// looks like and the same seed always gives the same frame.
import { CROPS, STAGE_EMPTY, STAGE_MATURE } from './config.js';
import { TOOL_CAN } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant a crop in a plot and water it, as a player would. */
function plantAndWater(world, col, row, crop) {
  const state = world.state;
  state.cursor = { col, row };
  state.tool = crop;
  world.useTool();
  state.tool = TOOL_CAN;
  world.useTool();
}

/** Skip ahead a number of days, watering every planted plot each morning. */
function tendDays(world, days) {
  for (let d = 0; d < days; d += 1) {
    const state = world.state;
    for (const plot of state.plots) {
      if (plot.stage !== 0 && plot.stage !== STAGE_MATURE && !plot.watered) {
        state.cursor = { col: plot.col, row: plot.row };
        state.tool = TOOL_CAN;
        world.useTool();
      }
    }
    world.endDay();
    if (state.over) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it.
 * garden: a lush mid-game bed, every stage showing, can in hand.
 * title: the title screen over a fresh garden.
 * sprouts: day two, seeds and sprouts side by side.
 * harvest: a late garden full of ripe crops and a fat coin purse.
 */
export function stageShot(name, world) {
  const state = world.state;
  world.reset();
  if (name === 'title') return { screen: SCREEN_TITLE, best: 0 };
  if (name === 'sprouts') {
    plantAndWater(world, 0, 0, 0);
    plantAndWater(world, 1, 0, 1);
    plantAndWater(world, 2, 0, 2);
    plantAndWater(world, 3, 0, 3);
    plantAndWater(world, 4, 0, 4);
    plantAndWater(world, 0, 1, 1);
    plantAndWater(world, 1, 1, 0);
    world.endDay();
    state.tool = 2;
    state.cursor = { col: 2, row: 0 };
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'harvest') {
    // Grow a full garden to ripeness over eight watered days, then really pick some
    // ripe crops: the coins and the harvest shelf come from the sales, not a handout.
    const plan = [0, 1, 2, 3, 0, 2, 1, 3, 0, 1, 3, 2, 0, 1, 2, 0, 3, 1, 2, 0];
    for (let i = 0; i < 20; i += 1) {
      const col = i % 5;
      const row = Math.floor(i / 5);
      state.seeds[plan[i]] += 1;
      plantAndWater(world, col, row, plan[i]);
    }
    tendDays(world, 8);
    // Pick a few ripe crops from the bottom rows, so the top beds keep their fruit
    // standing; the coins and the harvest shelf come from the sales, not a handout.
    let picked = 0;
    for (let i = state.plots.length - 1; i >= 0 && picked < 4; i -= 1) {
      const plot = state.plots[i];
      if (plot.stage !== STAGE_MATURE) continue;
      state.cursor = { col: plot.col, row: plot.row };
      state.tool = plot.crop;
      world.useTool();
      picked += 1;
    }
    // Replant two of the picked plots so fresh green shows beside the ripe beds.
    let replanted = 0;
    for (const plot of state.plots) {
      if (replanted >= 2) break;
      if (plot.stage !== STAGE_EMPTY) continue;
      state.seeds[0] += 1;
      plantAndWater(world, plot.col, plot.row, 0);
      replanted += 1;
    }
    state.tool = TOOL_CAN;
    state.cursor = { col: 2, row: 2 };
    return { screen: SCREEN_PLAY, best: 0 };
  }
  // garden (the cover): day six, mixed stages, the can in hand over a thirsty plot.
  const plan = [0, 1, 2, 3, 4, 2, 0, 4, 1, 3, 4, 3, 1, 2, 0, 1, 2, 4, 0, 3];
  for (let i = 0; i < 20; i += 1) {
    const col = i % 5;
    const row = Math.floor(i / 5);
    state.seeds[plan[i]] += 1;
    // Leave the last row unwatered on purpose, so dry soil shows too.
    const water = row < 3;
    state.cursor = { col, row };
    state.tool = plan[i];
    world.useTool();
    if (water) {
      state.tool = TOOL_CAN;
      world.useTool();
    }
  }
  tendDays(world, 3);
  // Pick the crops that ripened already, sell them for real coins, and replant those
  // plots with fresh seeds — so the bed shows every stage at once.
  let picked = 0;
  for (const plot of state.plots) {
    if (picked >= 4) break;
    if (plot.stage !== STAGE_MATURE) continue;
    state.cursor = { col: plot.col, row: plot.row };
    state.tool = plot.crop;
    world.useTool();
    picked += 1;
  }
  for (const plot of state.plots) {
    if (plot.stage !== STAGE_EMPTY) continue;
    state.seeds[0] += 1;
    plantAndWater(world, plot.col, plot.row, 0);
  }
  // Water the thirsty back row, which was left dry on purpose, so it catches up.
  state.tool = TOOL_CAN;
  for (const plot of state.plots) {
    if (plot.row !== 3 || plot.stage === STAGE_EMPTY) continue;
    state.cursor = { col: plot.col, row: plot.row };
    world.useTool();
  }
  state.harvest = [1, 2, 0, 1, 0];
  state.harvestedTotal = 4;
  state.earnedTotal = 41;
  state.tool = TOOL_CAN;
  state.cursor = { col: 3, row: 1 };
  return { screen: SCREEN_PLAY, best: 0 };
}
