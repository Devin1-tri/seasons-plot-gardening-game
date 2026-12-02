// Every tuning number and colour in one place. The garden is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Minutes of in-game time per real second while playing. A day is 12 real minutes at 1.0. */
export const TIME_SCALE = 1.0;
export const DAY_MINUTES = 24 * 60;

/** How many beds the plot holds, laid out in rows of BEDS_PER_ROW. */
export const BEDS_PER_ROW = 5;
export const BED_ROWS = 2;
export const BED_COUNT = BEDS_PER_ROW * BED_ROWS;

/** The playable bed grid geometry, in logical pixels. */
export const PLOT = {
  left: 64,
  top: 196,
  bedW: 208,
  bedH: 118,
  gapX: 24,
  gapY: 22,
  soilPadX: 18,
  soilTop: 40,
};

/** A crop's growth stages: seed, sprout, leafy, bud, ripe. */
export const STAGE = { SEED: 0, SPROUT: 1, LEAFY: 2, BUD: 3, RIPE: 4 };
export const STAGE_NAMES = ['seed', 'sprout', 'leafy', 'bud', 'ripe'];

/**
 * The crops. `days` is how many in-game days from planting to ripe. `yield` is how many units a
 * harvest pays. `thirst` is how fast this crop drains a bed's moisture, as a multiplier. `value`
 * is coins per unit. `regrow` makes a ripe crop return to BUD after harvest instead of dying.
 * `seasons` are the seasons it may be planted in.
 */
export const CROPS = {
  radish: {
    name: 'Radish', days: 1, yield: 2, thirst: 0.8, value: 4, regrow: false,
    seasons: ['spring', 'autumn'], palette: { stem: '#5f8f4a', leaf: '#79b05c', fruit: '#d4567a', ripe: '#e8607f' },
    seedColour: '#8a6a4a', seedShape: 'tiny',
  },
  lettuce: {
    name: 'Lettuce', days: 2, yield: 3, thirst: 1.0, value: 5, regrow: true,
    seasons: ['spring', 'summer'], palette: { stem: '#6b9c52', leaf: '#8dc267', fruit: '#a8d47e', ripe: '#b9e08c' },
    seedColour: '#c8b98a', seedShape: 'flat',
  },
  carrot: {
    name: 'Carrot', days: 3, yield: 2, thirst: 0.7, value: 11, regrow: false,
    seasons: ['spring', 'autumn'], palette: { stem: '#4f7f3e', leaf: '#69a052', fruit: '#e08a3c', ripe: '#f09a44' },
    seedColour: '#b09070', seedShape: 'tiny',
  },
  tomato: {
    name: 'Tomato', days: 4, yield: 4, thirst: 1.35, value: 9, regrow: true,
    seasons: ['summer'], palette: { stem: '#5a8244', leaf: '#77a95a', fruit: '#c9452f', ripe: '#e04b31' },
    seedColour: '#d8caa0', seedShape: 'flat',
  },
  pumpkin: {
    name: 'Pumpkin', days: 6, yield: 1, thirst: 1.2, value: 58, regrow: false,
    seasons: ['autumn'], palette: { stem: '#4c7136', leaf: '#658f47', fruit: '#e07a22', ripe: '#f08a28' },
    seedColour: '#c9bb92', seedShape: 'flat',
  },
  snowpea: {
    name: 'Snow Pea', days: 3, yield: 3, thirst: 1.1, value: 8, regrow: true,
    seasons: ['autumn', 'winter'], palette: { stem: '#57804a', leaf: '#6f9f58', fruit: '#8dc45c', ripe: '#a6d873' },
    seedColour: '#a8b878', seedShape: 'tiny',
  },
};

/** The four seasons, in order, each with its length in days and its light tint. */
export const SEASONS = [
  { key: 'spring', name: 'Spring', days: 7, sky: '#bfe3f2', sun: '#fff4c4', tint: '#78c85a' },
  { key: 'summer', name: 'Summer', days: 7, sky: '#a9dcf7', sun: '#fff0a8', tint: '#e0d24a' },
  { key: 'autumn', name: 'Autumn', days: 7, sky: '#f3d9b0', sun: '#ffd894', tint: '#e0913c' },
  { key: 'winter', name: 'Winter', days: 7, sky: '#cddcea', sun: '#e8f0f8', tint: '#8fb6d4' },
];

/** Water: a full can holds this many units, and one watering pass spends `spend` on a bed. */
export const WATER = {
  capacity: 100,
  spend: 30,
  /** A bed drains this much moisture per in-game minute when a crop is growing. */
  drainPerMinute: 0.055,
  /** Moisture below this reads as dry, above this as soaked. */
  dryAt: 22,
  wetAt: 62,
  /** Water above this share of a crop's thirst makes it grow without a setback. */
  comfortAt: 40,
  /** A dry bed stalls growth and, past `wiltAfter` dry minutes, kills a young crop. */
  wiltAfter: 260,
  refillCost: 2,
};

/** Player movement and interaction reach, in logical pixels. */
export const PLAYER = {
  x: 0,
  y: 0,
  width: 44,
  height: 78,
  speed: 320,
  reach: 96,
};

/** The HUD panels. */
export const HUD = {
  topBar: 60,
  drawerW: 300,
  drawerX: FIELD.width - 300,
};

/** Palette shared by the renderer and the crop art. */
export const COLOURS = {
  grass: '#6da24f',
  grassDark: '#5a8c41',
  grassLight: '#7fb45d',
  path: '#b79b6d',
  soil: '#6b4a33',
  soilWet: '#4a3122',
  soilDry: '#8a6444',
  soilEdge: '#543826',
  wood: '#8a6242',
  woodDark: '#6b4a31',
  panel: '#f6efdd',
  panelEdge: '#c8b494',
  ink: '#3b2d21',
  inkSoft: '#6d5b48',
  gold: '#e0a83c',
  water: '#5aa8d8',
  waterDark: '#3d87b8',
  shadow: 'rgba(38, 28, 18, 0.18)',
};
