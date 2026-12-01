// Mossbell Garden — the world: plots, seeds, water, seasons and the day.
// Nothing here touches the screen; render.js draws whatever this holds.
// A plot grows one stage a day, but only while its soil is wet: water
// carries between days, and rain waters every plot at once.
import {
  CAN_CAPACITY,
  COLS,
  CROPS,
  CROP_ORDER,
  DAYS_PER_SEASON,
  RAIN_CHANCE,
  ROWS,
  SEASONS,
  START_COINS,
} from './config.js';

export const EVENT_NONE = 0;
export const EVENT_PLANTED = 1;
export const EVENT_WATERED = 2;
export const EVENT_HARVESTED = 4;
export const EVENT_DAY = 8;
export const EVENT_YEAR = 16;

/** A fresh plot: no crop, dry soil. */
export function emptyPlot() {
  return { crop: null, stage: 0, age: 0, moisture: 0, justWatered: 0 };
}

/** A fresh world: tilled beds, a full can, a starter pouch of seeds. */
export function createWorld(random) {
  const plots = [];
  for (let index = 0; index < COLS * ROWS; index += 1) plots.push(emptyPlot());
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = id === 'carrot' ? 5 : 3;
    harvest[id] = 0;
  }
  return {
    random,
    plots,
    seeds,
    harvest,
    coins: START_COINS,
    earned: 0,
    harvestedCount: 0,
    plantedCount: 0,
    waterUsed: 0,
    day: 1,
    seasonIndex: 0,
    year: 1,
    can: CAN_CAPACITY,
    rainToday: false,
    yearOver: false,
    log: ['Welcome to Mossbell Garden! Plant a seed, water it, harvest it.'],
  };
}

export function seasonOf(world) {
  return SEASONS[world.seasonIndex];
}

export function seasonDay(world) {
  return ((world.day - 1) % DAYS_PER_SEASON) + 1;
}

export function isMature(plot) {
  return plot.crop !== null && plot.stage >= 3;
}

export function cropOf(plot) {
  return plot.crop === null ? null : CROPS[plot.crop];
}

/** What one harvest of this plot pays, before the season bonus. */
export function plotYield(plot, world) {
  const crop = cropOf(plot);
  if (crop === null) return 0;
  return crop.season === seasonOf(world) ? 2 : 1;
}

function pushLog(world, message) {
  world.log.unshift(message);
  if (world.log.length > 4) world.log.length = 4;
}

/** Plant the named seed on a plot. Returns an event flag. */
export function plant(world, index, cropId) {
  const plot = world.plots[index];
  if (plot === undefined || plot.crop !== null) return EVENT_NONE;
  if ((world.seeds[cropId] ?? 0) <= 0) {
    pushLog(world, `No ${CROPS[cropId].name} seeds left — buy more at the shop.`);
    return EVENT_NONE;
  }
  world.seeds[cropId] -= 1;
  plot.crop = cropId;
  plot.stage = 0;
  plot.age = 0;
  world.plantedCount += 1;
  pushLog(world, `Planted ${CROPS[cropId].name}. Keep it watered!`);
  return EVENT_PLANTED;
}

/** Water a plot from the can. Returns an event flag. */
export function water(world, index) {
  const plot = world.plots[index];
  if (plot === undefined) return EVENT_NONE;
  if (world.can <= 0) {
    pushLog(world, 'The can is empty — click the well to refill it.');
    return EVENT_NONE;
  }
  if (plot.moisture >= 2) {
    pushLog(world, 'That soil is already soaked.');
    return EVENT_NONE;
  }
  world.can -= 1;
  world.waterUsed += 1;
  plot.moisture = 2;
  plot.justWatered = 1;
  pushLog(world, 'Splish! The soil drinks it in.');
  return EVENT_WATERED;
}

/** Harvest a mature plot into the basket. Returns an event flag. */
export function harvest(world, index) {
  const plot = world.plots[index];
  if (plot === undefined || !isMature(plot)) return EVENT_NONE;
  const crop = cropOf(plot);
  const count = plotYield(plot, world);
  world.harvest[plot.crop] += count;
  world.harvestedCount += count;
  world.plots[index] = emptyPlot();
  pushLog(
    world,
    count > 1
      ? `Harvested ${count} ${crop.name}s — in-season bonus!`
      : `Harvested a ${crop.name}.`,
  );
  return EVENT_HARVESTED;
}

/** Clear a plot back to bare soil. Returns an event flag. */
export function clearPlot(world, index) {
  const plot = world.plots[index];
  if (plot === undefined || (plot.crop === null && plot.moisture === 0)) return EVENT_NONE;
  world.plots[index] = emptyPlot();
  pushLog(world, 'Cleared the bed.');
  return EVENT_PLANTED;
}

/** Refill the watering can at the well. */
export function refill(world) {
  if (world.can >= CAN_CAPACITY) return EVENT_NONE;
  world.can = CAN_CAPACITY;
  pushLog(world, 'Can refilled at the old stone well.');
  return EVENT_WATERED;
}

/** Buy one seed of a crop, if the coins cover it. */
export function buySeed(world, cropId) {
  const crop = CROPS[cropId];
  if (world.coins < crop.seedPrice) {
    pushLog(world, `Not enough coins for ${crop.name} seeds.`);
    return EVENT_NONE;
  }
  world.coins -= crop.seedPrice;
  world.seeds[cropId] += 1;
  pushLog(world, `Bought a ${crop.name} seed for ${crop.seedPrice} coins.`);
  return EVENT_PLANTED;
}

/** Sell everything in the harvest basket. */
export function sellHarvest(world) {
  let total = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const n = world.harvest[id];
    if (n > 0) {
      total += n * CROPS[id].sellPrice;
      count += n;
      world.harvest[id] = 0;
    }
  }
  if (count === 0) {
    pushLog(world, 'The basket is empty — nothing to sell yet.');
    return EVENT_NONE;
  }
  world.coins += total;
  world.earned += total;
  pushLog(world, `Sold ${count} crops at market for ${total} coins!`);
  return EVENT_HARVESTED;
}

/** End the day: crops grow where the soil is wet, water dries one step,
// rain soaks every bed, and the season turns every ten days. */
export function endDay(world) {
  const rain = world.random() < RAIN_CHANCE;
  world.rainToday = rain;
  for (const plot of world.plots) {
    if (plot.crop !== null) {
      if (plot.moisture > 0 || rain) {
        plot.age += 1;
        const crop = CROPS[plot.crop];
        if (plot.age >= crop.days) plot.stage = 3;
        else if (plot.age >= Math.ceil(crop.days * 0.66)) plot.stage = 2;
        else if (plot.age >= 1) plot.stage = 1;
      }
    }
    plot.moisture = Math.max(0, plot.moisture - 1);
    if (rain) plot.moisture = 2;
    plot.justWatered = 0;
  }
  world.day += 1;
  if (world.day > DAYS_PER_SEASON * SEASONS.length) {
    world.yearOver = true;
    pushLog(world, `Year ${world.year} complete! You earned ${world.earned} coins.`);
    return EVENT_DAY | EVENT_YEAR;
  }
  world.seasonIndex = Math.floor((world.day - 1) / DAYS_PER_SEASON) % SEASONS.length;
  pushLog(
    world,
    rain
      ? `Day ${world.day} — rain overnight! Every bed is soaked.`
      : `Day ${world.day} — a new morning in ${seasonOf(world)}.`,
  );
  return EVENT_DAY;
}

/** Start a fresh year after the year-over screen. */
export function nextYear(world) {
  world.year += 1;
  world.day = 1;
  world.seasonIndex = 0;
  world.yearOver = false;
  world.rainToday = false;
  world.can = CAN_CAPACITY;
  for (const plot of world.plots) {
    plot.moisture = 0;
    plot.justWatered = 0;
  }
  pushLog(world, `Year ${world.year} begins — fresh seasons, fresh soil.`);
}
