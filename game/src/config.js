// Mossbell Garden — tuning: every crop, season and price in one place.
// The game is a small garden sim: plant seeds, keep the soil wet, harvest
// on time, and sell before the year ends. Crops pay off on different
// schedules, and each one has a favourite season that doubles its yield.
export const COLS = 6;
export const ROWS = 4;
export const PLOT = 96;
export const GAP = 10;
export const DAYS_PER_SEASON = 10;
export const SEASONS = ['Spring', 'Summer', 'Autumn'];
export const SEASON_COLORS = {
  Spring: '#8fce6e',
  Summer: '#f2c14e',
  Autumn: '#e08a4c',
};
export const START_COINS = 30;
export const CAN_CAPACITY = 12;
export const RAIN_CHANCE = 0.25;
export const STEP = 1 / 60;

/** A crop: how long it takes, what it costs, what it sells for, and the season it loves. */
export const CROPS = {
  carrot: {
    id: 'carrot',
    name: 'Carrot',
    emoji: '🥕',
    days: 2,
    seedPrice: 2,
    sellPrice: 5,
    season: 'Spring',
    sprout: '#7ec850',
    leaf: '#4c9a3f',
    fruit: '#e8833a',
  },
  sunflower: {
    id: 'sunflower',
    name: 'Sunflower',
    emoji: '🌻',
    days: 2,
    seedPrice: 3,
    sellPrice: 7,
    season: 'Summer',
    sprout: '#7ec850',
    leaf: '#4c9a3f',
    fruit: '#f7c948',
  },
  tomato: {
    id: 'tomato',
    name: 'Tomato',
    emoji: '🍅',
    days: 3,
    seedPrice: 4,
    sellPrice: 9,
    season: 'Summer',
    sprout: '#7ec850',
    leaf: '#3f7d33',
    fruit: '#e23b2e',
  },
  strawberry: {
    id: 'strawberry',
    name: 'Strawberry',
    emoji: '🍓',
    days: 4,
    seedPrice: 5,
    sellPrice: 12,
    season: 'Spring',
    sprout: '#7ec850',
    leaf: '#2f7d33',
    fruit: '#e83e6b',
  },
  pumpkin: {
    id: 'pumpkin',
    name: 'Pumpkin',
    emoji: '🎃',
    days: 5,
    seedPrice: 6,
    sellPrice: 16,
    season: 'Autumn',
    sprout: '#7ec850',
    leaf: '#3f7d33',
    fruit: '#ef7d1a',
  },
};
export const CROP_ORDER = ['carrot', 'sunflower', 'tomato', 'strawberry', 'pumpkin'];

/** Tool ids, in toolbar order. Keys 1-8 pick them. */
export const TOOLS = [
  { id: 'can', name: 'Watering Can', key: '1', icon: '🚿' },
  { id: 'seed:carrot', name: 'Carrot Seed', key: '2', icon: '🥕' },
  { id: 'seed:sunflower', name: 'Sunflower Seed', key: '3', icon: '🌻' },
  { id: 'seed:tomato', name: 'Tomato Seed', key: '4', icon: '🍅' },
  { id: 'seed:strawberry', name: 'Strawberry Seed', key: '5', icon: '🍓' },
  { id: 'seed:pumpkin', name: 'Pumpkin Seed', key: '6', icon: '🎃' },
  { id: 'basket', name: 'Harvest Basket', key: '7', icon: '🧺' },
  { id: 'shovel', name: 'Shovel', key: '8', icon: '⛏️' },
];

export const BEST_KEY = 'mossbell-garden-best-coins';
