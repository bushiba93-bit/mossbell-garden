// Mossbell Garden — boot and the one loop: input is read on events, the
// renderer paints the garden every frame, and the DOM panels show the
// season calendar, the seed pouch and the harvest basket.
//
// ?seed=N fixes the weather. ?shot=start|play|harvest|shop (with &seed=N)
// stages that scene instead of running the game, paints it twice and sets
// window.__shotReady for a screenshot.
import {
  BEST_KEY,
  CAN_CAPACITY,
  CROPS,
  CROP_ORDER,
  DAYS_PER_SEASON,
  SEASONS,
  TOOLS,
} from './config.js';
import { createRandom } from './random.js';
import {
  buySeed,
  clearPlot,
  createWorld,
  endDay,
  harvest,
  nextYear,
  plant,
  refill,
  seasonDay,
  seasonOf,
  sellHarvest,
  water,
  EVENT_DAY,
  EVENT_HARVESTED,
  EVENT_PLANTED,
  EVENT_WATERED,
  EVENT_YEAR,
} from './world.js';
import { createInput } from './input.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, drawGarden } from './render.js';
import { stageShot } from './shots.js';
import {
  isMuted,
  soundCoin,
  soundDay,
  soundHarvest,
  soundPlant,
  soundWater,
  toggleMute,
} from './audio.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
canvas.width = CANVAS_WIDTH;
canvas.height = CANVAS_HEIGHT;
const ctx = canvas.getContext('2d');

const world = createWorld(createRandom(seed));
let screen = 'title';
let tool = 'can';
let hover = -1;
let shopOpen = false;
let best = readBest();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

function announce(message) {
  status.textContent = message;
}

/** Rebuild the DOM panels from the world: calendar, coins, pouch, basket, tools. */
function syncHud() {
  document.getElementById('season-name').textContent = seasonOf(world);
  document.getElementById('day-label').textContent =
    `Day ${world.day} · Y${world.year} · ${seasonOf(world)} ${seasonDay(world)}/${DAYS_PER_SEASON}`;
  document.getElementById('weather').textContent = world.rainToday ? '🌧️ Rain' : '☀️ Clear';
  document.getElementById('coins').textContent = `🪙 ${world.coins}`;
  document.getElementById('best').textContent = `Best ${Math.max(best, world.coins)}`;
  document.getElementById('level').textContent =
    `Lv ${1 + Math.floor(world.harvestedCount / 10)} · 🌻 ${world.harvestedCount}`;

  const dots = document.getElementById('day-dots');
  dots.innerHTML = '';
  for (let day = 1; day <= DAYS_PER_SEASON; day += 1) {
    const dot = document.createElement('span');
    dot.className = 'dot' + (day < seasonDay(world) ? ' past' : day === seasonDay(world) ? ' today' : '');
    dot.title = `${seasonOf(world)} ${day}`;
    dots.appendChild(dot);
  }

  const seeds = document.getElementById('seeds');
  seeds.innerHTML = '';
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const row = document.createElement('div');
    row.className = 'inv-row';
    row.innerHTML =
      `<span>${crop.emoji} ${crop.name}</span>` +
      `<span>${world.seeds[id]} seeds · ${crop.days}d · ${crop.season} ★</span>`;
    seeds.appendChild(row);
  }

  const basket = document.getElementById('harvest');
  basket.innerHTML = '';
  let value = 0;
  let count = 0;
  for (const id of CROP_ORDER) {
    const n = world.harvest[id];
    if (n === 0) continue;
    const crop = CROPS[id];
    value += n * crop.sellPrice;
    count += n;
    const row = document.createElement('div');
    row.className = 'inv-row';
    row.innerHTML = `<span>${crop.emoji} ${crop.name}</span><span>× ${n}</span>`;
    basket.appendChild(row);
  }
  if (count === 0) basket.innerHTML = '<div class="inv-row"><span>Nothing yet — harvest a ripe crop!</span></div>';
  const sell = document.getElementById('sell-btn');
  sell.textContent = count > 0 ? `💰 Sell all (${value} coins)` : '💰 Sell all';
  sell.disabled = count === 0;

  document.getElementById('can-level').textContent = `🚿 Can ${world.can}/${CAN_CAPACITY}`;
  document.getElementById('refill-btn').disabled = world.can >= CAN_CAPACITY;

  for (const button of document.querySelectorAll('#tools .tool-btn')) {
    button.classList.toggle('active', button.dataset.tool === tool);
  }
  const toolName = TOOLS.find((t) => t.id === tool);
  document.getElementById('tool-name').textContent = toolName === undefined ? '' : `${toolName.icon} ${toolName.name}`;
  const log = document.getElementById('log');
  log.innerHTML = world.log.map((line) => `<div>${line}</div>`).join('');

  document.getElementById('shop').classList.toggle('open', shopOpen);
  if (shopOpen) syncShop();
}

/** Rebuild the shop list: every seed, its price and how many you own. */
function syncShop() {
  const list = document.getElementById('shop-list');
  list.innerHTML = '';
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const row = document.createElement('div');
    row.className = 'shop-row';
    const bonus = crop.season === seasonOf(world) ? ' · in season ★ double yield' : '';
    row.innerHTML =
      `<span>${crop.emoji} <b>${crop.name}</b> — ${crop.days} days, sells ${crop.sellPrice}${bonus}</span>` +
      `<span>own ${world.seeds[id]}</span>`;
    const buy = document.createElement('button');
    buy.textContent = `Buy ${crop.seedPrice} 🪙`;
    buy.disabled = world.coins < crop.seedPrice;
    buy.addEventListener('click', () => {
      if (buySeed(world, id) !== 0) {
        soundPlant();
        syncHud();
      }
    });
    row.appendChild(buy);
    list.appendChild(row);
  }
}

/** Use the selected tool on a plot. */
function applyTool(index) {
  if (screen !== 'play') return;
  let event = 0;
  if (tool === 'can') event = water(world, index);
  else if (tool === 'basket') event = harvest(world, index);
  else if (tool === 'shovel') event = clearPlot(world, index);
  else if (tool.startsWith('seed:')) event = plant(world, index, tool.slice(5));
  if (event & EVENT_PLANTED) soundPlant();
  if (event & EVENT_WATERED) soundWater();
  if (event & EVENT_HARVESTED) soundHarvest();
  if (event !== 0) {
    announce(world.log[0]);
    syncHud();
  }
}

function sleep() {
  if (screen !== 'play') return;
  const event = endDay(world);
  soundDay();
  if (event & EVENT_YEAR) {
    screen = 'yearover';
    document.getElementById('year-summary').textContent =
      `Year ${world.year} complete — ${world.harvestedCount} crops harvested, ` +
      `${world.plantedCount} planted, ${world.earned} coins earned. Best purse: ${Math.max(best, world.coins)} coins.`;
    document.getElementById('year-screen').classList.add('open');
    if (world.coins > best) {
      best = world.coins;
      saveBest(best);
    }
  }
  announce(world.log[0]);
  syncHud();
}

/** Build the toolbar buttons from the tool list. */
function buildToolbar() {
  const bar = document.getElementById('tools');
  for (const t of TOOLS) {
    const button = document.createElement('button');
    button.className = 'tool-btn';
    button.dataset.tool = t.id;
    button.textContent = `${t.icon} ${t.name}`;
    button.title = `Press ${t.key}`;
    button.addEventListener('click', () => {
      tool = t.id;
      syncHud();
    });
    bar.appendChild(button);
  }
  document.getElementById('sleep-btn').addEventListener('click', sleep);
  document.getElementById('refill-btn').addEventListener('click', () => {
    if (refill(world) !== 0) {
      soundWater();
      syncHud();
    }
  });
  document.getElementById('sell-btn').addEventListener('click', () => {
    if (sellHarvest(world) !== 0) {
      soundCoin();
      syncHud();
    }
  });
  document.getElementById('shop-btn').addEventListener('click', () => {
    shopOpen = !shopOpen;
    syncHud();
  });
  document.getElementById('shop-close').addEventListener('click', () => {
    shopOpen = false;
    syncHud();
  });
  document.getElementById('mute-btn').addEventListener('click', (event) => {
    const muted = toggleMute();
    event.currentTarget.textContent = muted ? '🔇 Muted' : '🔊 Sound';
  });
  document.getElementById('start-btn').addEventListener('click', () => {
    screen = 'play';
    document.getElementById('title-screen').classList.remove('open');
    announce('Playing. Plant a seed, water it, harvest it.');
    syncHud();
  });
  document.getElementById('year-btn').addEventListener('click', () => {
    nextYear(world);
    screen = 'play';
    document.getElementById('year-screen').classList.remove('open');
    syncHud();
  });
}

function runShot(name) {
  const scene = stageShot(name, world);
  tool = scene.tool;
  hover = scene.hover;
  shopOpen = scene.shopOpen;
  screen = 'play';
  syncHud();
  let painted = 0;
  function paint(time) {
    drawGarden(ctx, world, tool, hover, time);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  buildToolbar();
  createInput(canvas, {
    onPlot: applyTool,
    onHover(index) {
      hover = index;
    },
    onTool(id) {
      tool = id;
      syncHud();
    },
    onEndDay: sleep,
    onRefill() {
      if (refill(world) !== 0) {
        soundWater();
        syncHud();
      }
    },
    onSell() {
      if (sellHarvest(world) !== 0) {
        soundCoin();
        syncHud();
      }
    },
    onShop() {
      shopOpen = !shopOpen;
      syncHud();
    },
    onMute(event) {
      const button = document.getElementById('mute-btn');
      button.textContent = toggleMute() ? '🔇 Muted' : '🔊 Sound';
    },
  });
  document.getElementById('title-screen').classList.add('open');
  syncHud();
  function frame(time) {
    drawGarden(ctx, world, tool, hover, time);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot !== null) runShot(shot);
else runGame();
