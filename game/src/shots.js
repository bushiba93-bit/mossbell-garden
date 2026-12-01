// The screenshot scenes behind ?shot=start|play|harvest|shop. Each one plays
// the real rules forward from a fresh world for a fixed number of days —
// planting, watering and ending days through the same functions a player
// uses — so the frame is what a real garden looks like and the same seed
// always gives the same frame.
import { COLS, CROP_ORDER, ROWS } from './config.js';
import {
  buySeed,
  endDay,
  harvest,
  plant,
  refill,
  sellHarvest,
  water,
} from './world.js';

/** Water every planted plot that is not soaked yet. */
function waterAll(world) {
  for (let index = 0; index < world.plots.length; index += 1) {
    const plot = world.plots[index];
    if (plot.crop !== null && plot.moisture === 0) {
      if (world.can <= 0) return;
      water(world, index);
    }
  }
}

/** Harvest every mature plot, then sell the basket. */
function harvestAll(world) {
  let any = false;
  for (let index = 0; index < world.plots.length; index += 1) {
    if (world.plots[index].crop !== null && world.plots[index].stage >= 3) {
      harvest(world, index);
      any = true;
    }
  }
  if (any) sellHarvest(world);
}

/** One day of the autopilot: harvest, replant the empty beds with a
// rotation of crops, water everything, sleep. */
function autopilotDay(world, dayNumber) {
  harvestAll(world);
  refill(world);
  for (let index = 0; index < world.plots.length; index += 1) {
    const plot = world.plots[index];
    if (plot.crop !== null) continue;
    const crop = CROP_ORDER[(dayNumber + index) % CROP_ORDER.length];
    if ((world.seeds[crop] ?? 0) <= 0) buySeed(world, crop);
    if ((world.seeds[crop] ?? 0) > 0) plant(world, index, crop);
  }
  waterAll(world);
  endDay(world);
}

/** Fill the first row with one of each seed, water half of them. */
function plantStarterRow(world) {
  const row = ['carrot', 'sunflower', 'tomato', 'strawberry', 'pumpkin'];
  for (let col = 0; col < 5; col += 1) {
    plant(world, col, row[col]);
    if (col % 2 === 0) water(world, col);
  }
}

/**
 * Set `world` to the named scene and return what the page shows over it:
 * the tool in hand, the hovered plot, and whether the shop is open.
 * Any other name is the start scene.
 */
export function stageShot(name, world) {
  if (name === 'harvest') {
    for (let day = 0; day < 25; day += 1) autopilotDay(world, day);
    // Two days with no harvest, so ripe crops stand in the beds.
    for (let day = 25; day < 27; day += 1) {
      refill(world);
      for (let index = 0; index < world.plots.length; index += 1) {
        const plot = world.plots[index];
        if (plot.crop !== null) continue;
        const crop = CROP_ORDER[(day + index) % CROP_ORDER.length];
        if ((world.seeds[crop] ?? 0) <= 0) buySeed(world, crop);
        if ((world.seeds[crop] ?? 0) > 0) plant(world, index, crop);
      }
      waterAll(world);
      endDay(world);
    }
    // Pick a few ripe crops into the basket, leave the rest standing.
    let picked = 0;
    for (let index = 0; index < world.plots.length && picked < 4; index += 1) {
      const plot = world.plots[index];
      if (plot.crop !== null && plot.stage >= 3) {
        harvest(world, index);
        picked += 1;
      }
    }
    // Restock the pouch and the can for the camera.
    for (const id of CROP_ORDER) buySeed(world, id);
    refill(world);
    return { tool: 'basket', hover: 8, shopOpen: false };
  }
  if (name === 'play' || name === 'shop') {
    plantStarterRow(world);
    endDay(world);
    plant(world, 6, 'strawberry');
    plant(world, 7, 'pumpkin');
    plant(world, 12, 'carrot');
    waterAll(world);
    endDay(world);
    plant(world, 13, 'tomato');
    plant(world, 18, 'sunflower');
    waterAll(world);
    endDay(world);
    waterAll(world);
    refill(world);
    return { tool: 'can', hover: 9, shopOpen: name === 'shop' };
  }
  plantStarterRow(world);
  return { tool: 'can', hover: 2, shopOpen: false };
}

export { COLS, ROWS };
