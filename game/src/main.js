// Entry point: sets up the canvas, owns the fixed-step loop, applies the player's verbs to the
// world, and drives the title and play screens. Also serves the ?shot= scenes that the screenshots
// are captured from, by playing the real rules forward with a simple gardener autopilot.
import { BED_COUNT, FIELD, PLOT, PLAYER, STEP, TIME_SCALE, WATER } from './config.js';
import { bedUnderPointer, CROP_KEYS, makeInput, moveVector } from './input.js';
import { SCREEN_PLAY, SCREEN_TITLE, draw } from './render.js';
import {
  canHarvest, harvest, harvestReason, makeWorld, plant, plantReason, refill, seasonOf, sellInventory,
  step, water, waterReason,
} from './world.js';
import { runShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d', { alpha: false });
const status = document.getElementById('status');

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(FIELD.width * dpr);
  canvas.height = Math.round(FIELD.height * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  canvas.style.width = '100%';
  canvas.style.height = '100%';
}

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const seed = Number(params.get('seed') ?? 1);

if (shot) {
  // A screenshot scene: play the real rules forward, then draw one frame and stop.
  resize();
  const world = makeWorld(seed);
  runShot(shot, world);
  const ui = { hoverBed: findRipeOrBestBed(world), selectedBed: null, selectedCrop: CROP_KEYS[0],
    playerX: FIELD.width / 2, playerY: FIELD.height - 96, moving: false, facing: 1,
    pouring: false, pourT: 0 };
  draw(ctx, world, SCREEN_PLAY, ui, 0.4);
  document.title = 'Season’s Plot';
  window.__shotReady = true;
  // expose the scene's world so a capture step can assert what the frame shows
  window.__shotState = {
    season: world.seasonIndex,
    dayInSeason: world.dayInSeason,
    day: world.day,
    coins: world.coins,
    water: world.water,
    inventory: world.inventory,
    beds: world.beds.map((b) => ({
      index: b.index, crop: b.crop, stage: b.stage,
      moisture: Math.round(b.moisture), soil: Math.round(b.soil),
    })),
  };
} else {
  startGame();
}

function findRipeOrBestBed(world) {
  const ripe = world.beds.find((b) => canHarvest(b));
  if (ripe) return ripe.index;
  const growing = world.beds.find((b) => b.crop);
  return growing ? growing.index : 0;
}

function startGame() {
  resize();
  let world = makeWorld(seed);
  let screen = SCREEN_TITLE;
  let ui = {
    hoverBed: null,
    selectedBed: null,
    selectedCrop: CROP_KEYS[0],
    playerX: FIELD.width / 2,
    playerY: FIELD.height - 96,
    moving: false,
    facing: 1,
    pouring: false,
    pourT: 0,
  };
  const { input, dispose } = makeInput(canvas);

  let last = performance.now();
  let acc = 0;
  let elapsed = 0;
  let message = '';
  let messageUntil = 0;

  const say = (text) => {
    message = text;
    messageUntil = elapsed + 2.2;
    status.textContent = text;
  };

  function applyVerbs() {
    const w = input.wants;
    if (w.nextCrop >= 0 && w.nextCrop < CROP_KEYS.length) {
      ui.selectedCrop = CROP_KEYS[w.nextCrop];
      w.nextCrop = 0;
    }
    const bedIndex = ui.hoverBed ?? ui.selectedBed;
    const bed = bedIndex !== null ? world.beds[bedIndex] : null;

    if (w.harvest && bed) {
      const why = harvestReason(world, bed);
      if (!why && harvest(world, bed)) say(`harvested ${bed.harvested ? 'a crop' : 'a crop'}`);
      else if (why) say(why);
      w.harvest = false;
    }
    if (w.water && bed) {
      const why = waterReason(world, bed);
      if (!why) {
        water(world, bed);
        ui.pouring = true;
        ui.pourT = 0;
        say('watered the bed');
      } else say(why);
      w.water = false;
    }
    if (w.plant && bed) {
      const why = plantReason(world, bed, ui.selectedCrop);
      if (!why) say(`planted ${ui.selectedCrop}`);
      else if (why !== 'bed is occupied') say(why);
      else {
        // an occupied bed that is ripe harvests instead, so one key always works
        if (!harvestReason(world, bed)) { harvest(world, bed); say('harvested'); }
      }
      w.plant = false;
    }
    if (w.sell) {
      const total = sellInventory(world);
      say(total ? `sold the basket for $${total}` : 'basket is empty');
      w.sell = false;
    }
    if (w.refill) {
      say(refill(world) ? 'refilled the can' : (world.water >= WATER.capacity ? 'can is full' : 'not enough coins'));
      w.refill = false;
    }
    w.start = false;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    elapsed += dt;
    acc += dt;

    ui.hoverBed = bedUnderPointer(input.mouseX, input.mouseY);
    const { dx, dy } = moveVector(input);
    const len = Math.hypot(dx, dy) || 1;
    ui.moving = (dx !== 0 || dy !== 0);
    if (ui.moving) {
      ui.playerX = Math.max(PLAYER.width, Math.min(FIELD.width - PLAYER.width, ui.playerX + (dx / len) * PLAYER.speed * dt));
      ui.playerY = Math.max(PLOT.top + 40, Math.min(FIELD.height - 40, ui.playerY + (dy / len) * PLAYER.speed * dt));
      if (dx !== 0) ui.facing = Math.sign(dx);
    }
    if (input.clicked) {
      input.clicked = false;
      ui.selectedBed = ui.hoverBed;
      if (ui.hoverBed !== null) {
        const bed = world.beds[ui.hoverBed];
        const r = { x: PLOT.left + bed.col * (PLOT.w + PLOT.gapX) };
        ui.playerX = r.x + PLOT.bedW / 2;
        ui.playerY = PLOT.top + bed.row * (PLOT.bedH + PLOT.gapY) + PLOT.bedH + 54;
      }
    }
    if (ui.pouring) {
      ui.pourT += dt * 2.4;
      if (ui.pourT > 1.4) { ui.pouring = false; ui.pourT = 0; }
    }

    if (screen === SCREEN_TITLE) {
      if (input.wants.start) { screen = SCREEN_PLAY; say('a new season begins'); }
    } else {
      applyVerbs();
      while (acc >= STEP) {
        step(world, STEP, (24 * 60) / (12 * 60) * TIME_SCALE);
        acc -= STEP;
      }
    }

    draw(ctx, world, screen, ui, elapsed);
    if (message && elapsed < messageUntil) {
      ctx.save();
      ctx.font = '700 15px system-ui, sans-serif';
      ctx.textAlign = 'center';
      const tw = ctx.measureText(message).width + 30;
      ctx.fillStyle = 'rgba(26, 20, 14, 0.8)';
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(FIELD.width / 2 - tw / 2, 168, tw, 32, 9)
        : ctx.rect(FIELD.width / 2 - tw / 2, 168, tw, 32);
      ctx.fill();
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText(message, FIELD.width / 2, 189);
      ctx.restore();
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.addEventListener('resize', resize);
  window.__dispose = dispose;
}
