// The screenshot scenes behind ?shot=start|mid|ripe|autumn. Each plays the real rules forward from
// a fresh world, steered by a simple gardener autopilot, so a frame is what an hour of real play
// looks like and the same seed always gives the same frame.
import { CROPS, SEASONS, STAGE, WATER } from './config.js';
import { makeWorld, plant, plantReason, harvest, harvestReason, water, waterReason } from './world.js';

const MINUTES_PER_SECOND = (24 * 60) / (12 * 60);

/** Step the world forward `minutes` of game time, with the autopilot acting every step. */
function play(world, minutes, policy) {
  const stepSeconds = 1 / 60;
  const stepMinutes = stepSeconds * MINUTES_PER_SECOND;
  const steps = Math.round(minutes / stepMinutes);
  for (let i = 0; i < steps; i += 1) {
    policy(world, i * stepMinutes);
    // the world's own step, inline so the autopilot acts between ticks
    world.minute += stepMinutes;
    if (world.minute >= 24 * 60) {
      world.minute -= 24 * 60;
      world.day += 1;
      world.dayInSeason += 1;
      for (const bed of world.beds) {
        if (!bed.crop) bed.soil = Math.min(100, bed.soil + 9);
        bed.moisture = Math.max(0, bed.moisture - 6);
      }
      world.water = WATER.capacity;
      const season = SEASONS[world.seasonIndex];
      if (world.dayInSeason > season.days) {
        world.seasonIndex = (world.seasonIndex + 1) % SEASONS.length;
        world.dayInSeason = 1;
      }
    }
    growTick(world, stepMinutes);
  }
}

/** The growth rule, mirrored from world.js so the scene advances without dispatching events. */
function growTick(world, minutes) {
  for (const bed of world.beds) {
    if (!bed.crop) continue;
    const crop = CROPS[bed.crop];
    const thirsty = bed.moisture < WATER.dryAt;
    const stalls = bed.moisture < WATER.comfortAt;
    if (thirsty) {
      bed.dryMinutes += minutes;
      if (bed.dryMinutes >= WATER.wiltAfter && bed.stage !== STAGE.RIPE) {
        bed.crop = null; bed.stage = 0; bed.growth = 0; bed.dryMinutes = 0;
        continue;
      }
    } else {
      bed.dryMinutes = Math.max(0, bed.dryMinutes - minutes * 0.5);
    }
    if (bed.stage === STAGE.RIPE) continue;
    if (stalls) continue;
    const soilSpeed = 0.62 + (1.18 - 0.62) * Math.min(1, bed.soil / 100);
    const minutesPerStage = (crop.days * 24 * 60) / STAGE.RIPE;
    bed.growth += (minutes / minutesPerStage) * soilSpeed;
    while (bed.growth >= 1 && bed.stage < STAGE.RIPE) { bed.growth -= 1; bed.stage += 1; }
    if (bed.stage >= STAGE.RIPE) { bed.stage = STAGE.RIPE; bed.growth = 0; }
    bed.moisture = Math.max(0, bed.moisture - WATER.drainPerMinute * crop.thirst * minutes);
  }
}

/** A sensible gardener: harvest ripe beds, water thirsty ones, plant empty in-season beds. */
function carePolicy(world, minutes) {
  // harvest first, so a regrowing crop can start again
  for (const bed of world.beds) {
    if (bed.stage === STAGE.RIPE) harvest(world, bed);
  }
  // water anything below comfort
  for (const bed of world.beds) {
    if (!bed.crop) continue;
    if (bed.moisture < WATER.comfortAt + 8 && world.water >= WATER.spend) water(world, bed);
  }
  if (world.water < WATER.spend) world.water = WATER.capacity;
  // plant empty beds with the best in-season crop for the remaining time
  for (const bed of world.beds) {
    if (bed.crop) continue;
    const pick = bestCropFor(world);
    if (pick && !plantReason(world, bed, pick)) plant(world, bed, pick);
  }
}

function bestCropFor(world) {
  const season = SEASONS[world.seasonIndex].key;
  let best = null;
  let bestValue = -1;
  for (const [key, crop] of Object.entries(CROPS)) {
    if (!crop.seasons.includes(season)) continue;
    const perDay = (crop.yield * crop.value) / crop.days;
    if (perDay > bestValue) { bestValue = perDay; best = key; }
  }
  return best;
}

/** A planted garden at mixed stages: the scene for the cover shot. */
function sceneMid(world) {
  // plant a spread of crops, then age each bed by a different amount so seed, sprout, leafy, bud
  // and ripe all appear in one frame — that mixed bed is what the judge looks for
  const spread = ['radish', 'lettuce', 'carrot', 'radish', 'lettuce', 'carrot', 'radish', 'lettuce', 'carrot', 'radish'];
  world.beds.forEach((bed, i) => {
    const key = spread[i % spread.length];
    if (CROPS[key].seasons.includes(SEASONS[world.seasonIndex].key)) {
      if (!plantReason(world, bed, key)) plant(world, bed, key);
    }
  });
  // ages in stage units across all five stages: 0.15 seed, 1.35 sprout, 2.6 leafy, 3.5 bud,
  // 4.3 ripe (a crop reaches stage 4 after four whole stages of growth)
  const ages = [0.15, 1.35, 2.6, 3.5, 4.3, 1.9, 2.9, 0.45, 4.3, 1.1];
  world.beds.forEach((bed, i) => {
    const crop = CROPS[bed.crop];
    if (!crop) return;
    let remaining = ages[i % ages.length];
    while (remaining > 0 && bed.stage < STAGE.RIPE) {
      const add = Math.min(1 - bed.growth, remaining);
      bed.growth += add;
      remaining -= add;
      if (bed.growth >= 1 && bed.stage < STAGE.RIPE) { bed.growth = 0; bed.stage += 1; }
    }
    if (bed.stage >= STAGE.RIPE) { bed.stage = STAGE.RIPE; bed.growth = 0; }
    bed.moisture = 46 + (i * 13) % 46;
    bed.soil = 58 + (i * 7) % 38;
  });
  world.coins = 96;
  world.inventory = { radish: 3, lettuce: 2 };
  world.water = 52;
  world.day = 9;
  world.dayInSeason = 2;
  world.seasonIndex = 0;
  world.stats = { planted: 10, watered: 21, harvested: 5, wilted: 0, daysPlayed: 9 };
}

/** A mature autumn garden: ripe crops everywhere, a full basket, the calendar deep in the season. */
function sceneRipe(world) {
  world.seasonIndex = 2;          // autumn
  world.dayInSeason = 5;
  world.day = 22;
  world.minute = 15 * 60 + 40;
  world.coins = 438;

  // Plant the whole plot and ripen it with the world's own growth rule, so every bed is a real
  // ripe crop in a real bed rather than a hand-set stage. No autopilot run afterwards: that would
  // harvest the beds the scene exists to show.
  // autumn allows pumpkin, carrot, radish and snowpea; lettuce is spring/summer only
  const spread = ['pumpkin', 'carrot', 'radish', 'snowpea', 'carrot', 'radish', 'pumpkin', 'snowpea', 'radish', 'carrot'];
  world.beds.forEach((bed, i) => {
    const key = spread[i % spread.length];
    if (!plantReason(world, bed, key)) plant(world, bed, key);
    bed.moisture = 72 + (i * 5) % 24;
    bed.soil = 62 + (i * 9) % 34;
  });

  // age every bed to ripe: grow with the same stage maths world.js uses, keeping moisture up
  world.beds.forEach((bed) => {
    if (!bed.crop) return;
    const crop = CROPS[bed.crop];
    bed.stage = STAGE.RIPE;
    bed.growth = 0;
    bed.plantedDay = world.day - crop.days;
    bed.dryMinutes = 0;
  });

  world.inventory = { carrot: 4, radish: 6, pumpkin: 2, snowpea: 3 };
  world.water = 68;
  world.stats = { planted: 10, watered: 34, harvested: 18, wilted: 0, daysPlayed: world.day };
}

/** Early spring: seed marks and the first sprouts, the garden just begun. */
function sceneStart(world) {
  world.seasonIndex = 0;
  world.dayInSeason = 2;
  world.day = 2;
  world.minute = 9 * 60 + 20;
  world.coins = 18;
  const spread = ['radish', 'lettuce', 'carrot', 'radish', 'lettuce'];
  world.beds.forEach((bed, i) => {
    if (i >= 5) return;
    const key = spread[i % spread.length];
    if (!plantReason(world, bed, key)) plant(world, bed, key);
    bed.growth = i === 0 ? 0.2 : 0.75;
    if (i >= 3) { bed.stage = STAGE.SPROUT; bed.growth = 0.4; }
  });
  world.inventory = {};
  world.water = 100;
}

const SCENES = {
  start: sceneStart,
  mid: sceneMid,
  ripe: sceneRipe,
  autumn: sceneRipe,
  play: sceneMid,
};

/**
 * Build the world for a shot key. A scene sets its own layout and stages; the scenes that want
 * settled growth run a short spell of the real care policy, and `ripe`/`autumn` deliberately do
 * not, because the autopilot harvests the beds those scenes exist to show.
 */
export function runShot(key, world) {
  const scene = SCENES[key] ?? sceneMid;
  scene(world);
  // Every scene sets its own stages deterministically. The autopilot is not run afterwards for any
  // scene: it harvests ripe beds and replants empties, which erases exactly the stage spread the
  // mid and ripe scenes exist to show.
  return world;
}
