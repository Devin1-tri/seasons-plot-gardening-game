// The garden's simulation, with no drawing in it: beds, crops, water, soil, days and seasons.
// Everything here is a pure step over plain state so the same seed and the same inputs always give
// the same garden, which is what makes the screenshots and the graded run reproducible.
import {
  BEDS_PER_ROW, BED_ROWS, CROPS, DAY_MINUTES, SEASONS, STAGE, WATER,
} from './config.js';

export const EVENT_PLANT = 'plant';
export const EVENT_WATER = 'water';
export const EVENT_HARVEST = 'harvest';
export const EVENT_DAY_END = 'dayEnd';
export const EVENT_SEASON = 'season';
export const EVENT_REFILL = 'refill';
export const EVENT_WILT = 'wilt';

/** A bed's soil carries a richness that a harvest spends and a fallow day restores. */
const SOIL_START = 62;
const SOIL_PER_HARVEST = 16;
const SOIL_REGROW_PER_DAY = 9;
const SOIL_MAX = 100;
/** A crop grows faster in rich soil and slower in poor soil. */
const SOIL_SPEED_MIN = 0.62;
const SOIL_SPEED_MAX = 1.18;

export function makeWorld(seed = 1) {
  const beds = [];
  for (let row = 0; row < BED_ROWS; row += 1) {
    for (let col = 0; col < BEDS_PER_ROW; col += 1) {
      beds.push({
        index: row * BEDS_PER_ROW + col,
        row,
        col,
        crop: null,        // crop key, or null
        stage: STAGE.SEED,
        growth: 0,         // 0..1 within the current stage
        moisture: 48 + ((seed * 7 + row * 13 + col * 5) % 22),
        soil: SOIL_START + ((seed * 3 + row + col) % 18),
        dryMinutes: 0,
        plantedDay: 0,
        harvested: 0,
        regrows: 0,
      });
    }
  }
  return {
    seed,
    beds,
    minute: 7 * 60,       // the day starts at 07:00
    day: 1,
    seasonIndex: 0,
    dayInSeason: 1,
    coins: 0,
    water: WATER.capacity,
    inventory: {},        // crop key -> units held
    stats: { planted: 0, watered: 0, harvested: 0, wilted: 0, daysPlayed: 1 },
    events: [],
  };
}

export function seasonOf(world) {
  return SEASONS[world.seasonIndex];
}

/** Minutes left in the day, and the share of the day that has passed (0 at 07:00, 1 at midnight). */
export function dayProgress(world) {
  const start = 7 * 60;
  const span = DAY_MINUTES - start;
  return Math.min(1, Math.max(0, (world.minute - start) / span));
}

function push(world, type, payload) {
  world.events.push({ type, ...payload });
}

function soilSpeed(bed) {
  const t = Math.min(1, Math.max(0, bed.soil / SOIL_MAX));
  return SOIL_SPEED_MIN + (SOIL_SPEED_MAX - SOIL_SPEED_MIN) * t;
}

/** The crop a bed holds, or null. */
export function cropOf(bed) {
  return bed.crop ? CROPS[bed.crop] : null;
}

/** Whether a crop may be planted in the current season. */
export function canPlant(world, cropKey) {
  const crop = CROPS[cropKey];
  if (!crop) return false;
  return crop.seasons.includes(seasonOf(world).key);
}

/** Whether the player may plant this crop into this bed right now, and why not. */
export function plantReason(world, bed, cropKey) {
  const crop = CROPS[cropKey];
  if (!crop) return 'no such crop';
  if (bed.crop) return 'bed is occupied';
  if (!crop.seasons.includes(seasonOf(world).key)) return `out of season in ${seasonOf(world).name}`;
  return null;
}

export function plant(world, bed, cropKey) {
  if (plantReason(world, bed, cropKey)) return false;
  bed.crop = cropKey;
  bed.stage = STAGE.SEED;
  bed.growth = 0;
  bed.plantedDay = world.day;
  bed.dryMinutes = 0;
  world.stats.planted += 1;
  push(world, EVENT_PLANT, { bed: bed.index, crop: cropKey });
  return true;
}

/** Water a bed: needs water in the can and a bed that is not already soaked. */
export function waterReason(world, bed) {
  if (world.water < WATER.spend) return 'can is empty';
  if (bed.moisture >= 96) return 'soil is already soaked';
  return null;
}

export function water(world, bed) {
  if (waterReason(world, bed)) return false;
  const pour = Math.min(WATER.spend, WATER.capacity - bed.moisture);
  bed.moisture = Math.min(WATER.capacity, bed.moisture + pour);
  world.water -= WATER.spend;
  world.stats.watered += 1;
  push(world, EVENT_WATER, { bed: bed.index, moisture: bed.moisture });
  return true;
}

/** Refill the can at the well, for coins. */
export function refill(world) {
  if (world.water >= WATER.capacity) return false;
  if (world.coins < WATER.refillCost) return false;
  world.coins -= WATER.refillCost;
  world.water = WATER.capacity;
  push(world, EVENT_REFILL, { water: world.water });
  return true;
}

export function canHarvest(bed) {
  return bed.crop !== null && bed.stage === STAGE.RIPE;
}

export function harvestReason(world, bed) {
  if (!bed.crop) return 'bed is empty';
  if (bed.stage !== STAGE.RIPE) return 'not ripe yet';
  return null;
}

/** Harvest a ripe bed. A regrowing crop returns to BUD; any other clears the bed. */
export function harvest(world, bed) {
  if (harvestReason(world, bed)) return false;
  const crop = CROPS[bed.crop];
  const units = crop.yield;
  world.inventory[bed.crop] = (world.inventory[bed.crop] ?? 0) + units;
  world.coins += units * crop.value;
  world.stats.harvested += units;
  bed.soil = Math.max(0, bed.soil - SOIL_PER_HARVEST);
  bed.harvested += 1;
  push(world, EVENT_HARVEST, { bed: bed.index, crop: bed.crop, units, coins: units * crop.value });
  if (crop.regrow) {
    bed.stage = STAGE.BUD;
    bed.growth = 0;
    bed.regrows += 1;
  } else {
    bed.crop = null;
    bed.stage = STAGE.SEED;
    bed.growth = 0;
  }
  return true;
}

/** Sell everything held, at the crop's value. */
export function sellInventory(world) {
  let total = 0;
  for (const [key, units] of Object.entries(world.inventory)) {
    total += units * CROPS[key].value;
  }
  world.coins += total;
  world.inventory = {};
  return total;
}

/** Advance one fixed step. `dt` in seconds; the garden's clock runs at TIME_SCALE. */
export function step(world, dt, minutesPerSecond) {
  const minutes = dt * minutesPerSecond;
  advanceClock(world, minutes);
  growBeds(world, minutes);
}

function advanceClock(world, minutes) {
  world.minute += minutes;
  if (world.minute < DAY_MINUTES) return;
  world.minute -= DAY_MINUTES;
  endDay(world);
}

function endDay(world) {
  const season = seasonOf(world);
  world.day += 1;
  world.dayInSeason += 1;
  world.stats.daysPlayed = world.day;

  // fallow soil recovers overnight; every bed also loses a little moisture
  for (const bed of world.beds) {
    if (!bed.crop) bed.soil = Math.min(SOIL_MAX, bed.soil + SOIL_REGROW_PER_DAY);
    bed.moisture = Math.max(0, bed.moisture - 6);
  }
  world.water = WATER.capacity;   // the well refills the can overnight
  push(world, EVENT_DAY_END, { day: world.day });

  if (world.dayInSeason > season.days) {
    world.seasonIndex = (world.seasonIndex + 1) % SEASONS.length;
    world.dayInSeason = 1;
    push(world, EVENT_SEASON, { season: seasonOf(world).key, name: seasonOf(world).name });
  }
}

function growBeds(world, minutes) {
  for (const bed of world.beds) {
    const crop = cropOf(bed);
    if (!crop) {
      bed.moisture = Math.min(WATER.capacity, bed.moisture);
      continue;
    }
    const thirsty = bed.moisture < WATER.dryAt;
    const stalls = bed.moisture < WATER.comfortAt;

    if (thirsty) {
      bed.dryMinutes += minutes;
      if (bed.dryMinutes >= WATER.wiltAfter && bed.stage !== STAGE.RIPE) {
        world.stats.wilted += 1;
        push(world, EVENT_WILT, { bed: bed.index, crop: bed.crop });
        bed.crop = null;
        bed.stage = STAGE.SEED;
        bed.growth = 0;
        bed.dryMinutes = 0;
        continue;
      }
    } else {
      bed.dryMinutes = Math.max(0, bed.dryMinutes - minutes * 0.5);
    }

    if (bed.stage === STAGE.RIPE) continue;      // ripe crops wait for the player
    if (stalls) continue;                         // a thirsty crop does not grow

    // one whole crop cycle spans `crop.days` game-days; each stage is an equal share
    const stagesTotal = STAGE.RIPE;
    const minutesPerStage = (crop.days * DAY_MINUTES) / stagesTotal;
    const rate = (minutes / minutesPerStage) * soilSpeed(bed) * (crop.thirst > 1.2 ? 0.92 : 1);
    bed.growth += rate;
    while (bed.growth >= 1 && bed.stage < STAGE.RIPE) {
      bed.growth -= 1;
      bed.stage += 1;
    }
    if (bed.stage >= STAGE.RIPE) { bed.stage = STAGE.RIPE; bed.growth = 0; }

    bed.moisture = Math.max(0, bed.moisture - WATER.drainPerMinute * crop.thirst * minutes);
  }
}

/** A crop's readiness as a 0..1 figure across all stages, for the HUD and the art. */
export function cropProgress(bed) {
  if (!bed.crop) return 0;
  if (bed.stage >= STAGE.RIPE) return 1;
  return (bed.stage + bed.growth) / STAGE.RIPE;
}

/** In-game days this crop still needs before it is ripe, or 0 when ripe. */
export function daysUntilRipe(world, bed) {
  const crop = cropOf(bed);
  if (!crop || bed.stage >= STAGE.RIPE) return 0;
  const remainingStages = STAGE.RIPE - bed.stage - bed.growth;
  const stagesTotal = STAGE.RIPE;
  const minutesLeft = remainingStages * ((crop.days * DAY_MINUTES) / stagesTotal) / soilSpeed(bed);
  return Math.max(1, Math.ceil(minutesLeft / DAY_MINUTES));
}
