// Every tuning number and colour in one place. The garden is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720 };

// The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate.
export const STEP = 1 / 60;

// A season lasts this many days; the game runs one spring, one summer, one autumn.
export const DAYS_PER_SEASON = 10;
export const TOTAL_DAYS = 30;
export const GOAL_COINS = 500;
export const START_COINS = 40;

// Garden beds: 4 rows of 5 plots.
export const BEDS = { cols: 5, rows: 4, x: 52, y: 176, plot: 110, gap: 14 };

// Growth stages: 0 empty, 1 seed, 2 sprout, 3 growing, 4 mature (ready to harvest).
export const STAGE_EMPTY = 0;
export const STAGE_SEED = 1;
export const STAGE_SPROUT = 2;
export const STAGE_GROWING = 3;
export const STAGE_MATURE = 4;

// Crops: days to mature when watered every day in their favourite season, seed price,
// sell price, favourite season (0 spring, 1 summer, 2 autumn) and the colour story.
export const CROPS = [
  { id: 'lettuce',  name: 'Lettuce',  days: 1, cost: 2,  sell: 6,  season: 0, leaf: '#5da864', fruit: '#79bd7d', seed: '#f2e6c9' },
  { id: 'carrot',   name: 'Carrot',   days: 2, cost: 3,  sell: 9,  season: 0, leaf: '#4e9a51', fruit: '#e07840', seed: '#f2e6c9' },
  { id: 'tomato',   name: 'Tomato',   days: 3, cost: 5,  sell: 16, season: 1, leaf: '#3f8f46', fruit: '#d94f3d', seed: '#f2e6c9' },
  { id: 'sunflower',name: 'Sunflower',days: 2, cost: 4,  sell: 12, season: 1, leaf: '#4e9a51', fruit: '#f2b234', seed: '#f2e6c9' },
  { id: 'pumpkin',  name: 'Pumpkin',  days: 4, cost: 8,  sell: 26, season: 2, leaf: '#3f8f46', fruit: '#e08a2e', seed: '#f2e6c9' },
];

export const SEASONS = [
  { name: 'Spring', sky: '#bfe3f0', skyTop: '#8ec9e8', sun: '#ffd76a', ground: '#8a6b46', soil: '#6d4c2f' },
  { name: 'Summer', sky: '#a8d8f0', skyTop: '#5fb2e8', sun: '#ffcf3d', ground: '#7d5f3c', soil: '#64452a' },
  { name: 'Autumn', sky: '#f0d3a8', skyTop: '#e8b878', sun: '#ff9d4d', ground: '#6e5238', soil: '#573d26' },
];

export const WEATHER = [
  { id: 'sunny',  name: 'Sunny',  rain: false },
  { id: 'cloudy', name: 'Cloudy', rain: false },
  { id: 'rainy',  name: 'Rainy',  rain: true },
];

// Warm garden palette: cream panels, deep leaf green, terracotta accent. One accent only;
// coins are the same amber everywhere, water is the same blue everywhere.
export const PALETTE = {
  panel: '#fff8e7',
  panelEdge: '#e8d9b0',
  ink: '#2f3a26',
  muted: '#6b7a5e',
  accent: '#c96f3b',
  accentDark: '#a85428',
  leaf: '#4e9a51',
  leafDark: '#2f6b33',
  coin: '#e8a91c',
  water: '#4aa8d8',
  waterDark: '#2b7fb0',
  danger: '#c0453a',
  shadow: 'rgba(47, 58, 38, 0.16)',
};

export const FONT = '"Avenir Next", "Segoe UI", system-ui, -apple-system, sans-serif';
export const FONT_DISPLAY = 'Georgia, "Times New Roman", serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunny-acres.best';
