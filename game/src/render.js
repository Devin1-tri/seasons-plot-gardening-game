// The renderer: sky and season light, the beds with their soil and crops, the gardener with the
// watering can, the seed and harvest inventory, and the season calendar. One draw call per frame
// from the world state; nothing here changes the world.
import {
  BEDS_PER_ROW, BED_ROWS, COLOURS, CROPS, FIELD, HUD, PLOT, PLAYER, SEASONS, STAGE,
  STAGE_NAMES, WATER,
} from './config.js';
import { drawCrop } from './crops.js';
import { cropOf, cropProgress, dayProgress, daysUntilRipe, seasonOf } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';

/** Where a bed's soil rectangle sits, in logical pixels. */
export function bedRect(bed) {
  return {
    x: PLOT.left + bed.col * (PLOT.bedW + PLOT.gapX),
    y: PLOT.top + bed.row * (PLOT.bedH + PLOT.gapY),
    w: PLOT.bedW,
    h: PLOT.bedH,
  };
}

export function draw(ctx, world, screen, ui, time) {
  ctx.clearRect(0, 0, FIELD.width, FIELD.height);
  drawSky(ctx, world, time);
  drawPlotGround(ctx, world);
  for (const bed of world.beds) drawBed(ctx, world, bed, ui, time);
  drawGardener(ctx, world, ui, time);
  drawTopBar(ctx, world, time);
  drawSeasonCalendar(ctx, world);
  drawSeedDrawer(ctx, world, ui);
  drawHarvestPanel(ctx, world);
  drawPrompts(ctx, world, ui);
  if (screen === SCREEN_TITLE) drawTitle(ctx, world);
}

function drawSky(ctx, world, time) {
  const season = seasonOf(world);
  const p = dayProgress(world);
  const night = p > 0.82 ? (p - 0.82) / 0.18 : 0;
  const g = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  g.addColorStop(0, mix(season.sky, '#243a58', night * 0.85));
  g.addColorStop(0.55, mix('#e9f3e2', '#2f4664', night * 0.8));
  g.addColorStop(1, mix(COLOURS.grassLight, '#3c5a3a', night * 0.7));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // the sun tracks across the sky with the day
  const sunX = 120 + p * (FIELD.width - 240);
  const sunY = 150 - Math.sin(p * Math.PI) * 92;
  ctx.save();
  ctx.globalAlpha = 0.85 - night * 0.6;
  const glow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 88);
  glow.addColorStop(0, season.sun);
  glow.addColorStop(1, 'rgba(255, 244, 196, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 88, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = mix(season.sun, '#ffe9a0', 0.4);
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // drifting clouds, seeded by the world so a screenshot is reproducible at a given time
  ctx.save();
  ctx.globalAlpha = 0.55 - night * 0.35;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 5; i += 1) {
    const cx = ((i * 317 + time * 9 + world.seed * 41) % (FIELD.width + 260)) - 130;
    const cy = 60 + (i * 47) % 90;
    const s = 0.7 + ((i * 7) % 5) * 0.12;
    cloud(ctx, cx, cy, s);
  }
  ctx.restore();

  // distant hills so the garden sits in a place
  ctx.fillStyle = mix('#8fbf72', '#3f5c48', 0.25 + night * 0.5);
  ctx.beginPath();
  ctx.moveTo(0, 250);
  for (let x = 0; x <= FIELD.width; x += 40) {
    ctx.lineTo(x, 250 - Math.sin(x * 0.006 + 1.2) * 34 - Math.cos(x * 0.013) * 16);
  }
  ctx.lineTo(FIELD.width, FIELD.height);
  ctx.lineTo(0, FIELD.height);
  ctx.closePath();
  ctx.fill();
}

function cloud(ctx, x, y, s) {
  ctx.beginPath();
  ctx.ellipse(x, y, 46 * s, 22 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 34 * s, y + 6 * s, 32 * s, 17 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 30 * s, y + 8 * s, 28 * s, 15 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlotGround(ctx, world) {
  const season = seasonOf(world);
  const plotW = BEDS_PER_ROW * PLOT.bedW + (BEDS_PER_ROW - 1) * PLOT.gapX;
  const plotH = BED_ROWS * PLOT.bedH + (BED_ROWS - 1) * PLOT.gapY;
  const pad = 30;

  ctx.save();
  ctx.fillStyle = 'rgba(38, 28, 18, 0.16)';
  roundRect(ctx, PLOT.left - pad + 6, PLOT.top - pad + 10, plotW + pad * 2, plotH + pad * 2, 22);
  ctx.fill();
  ctx.fillStyle = mix(COLOURS.grass, season.tint, 0.16);
  roundRect(ctx, PLOT.left - pad, PLOT.top - pad, plotW + pad * 2, plotH + pad * 2, 22);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 3;
  roundRect(ctx, PLOT.left - pad, PLOT.top - pad, plotW + pad * 2, plotH + pad * 2, 22);
  ctx.stroke();

  // plank fence along the back of the plot
  const fenceY = PLOT.top - pad - 14;
  ctx.strokeStyle = COLOURS.wood;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(PLOT.left - pad, fenceY);
  ctx.lineTo(PLOT.left - pad + plotW + pad * 2, fenceY);
  ctx.stroke();
  ctx.fillStyle = COLOURS.woodDark;
  for (let i = 0; i <= 12; i += 1) {
    const x = PLOT.left - pad + (i * (plotW + pad * 2)) / 12;
    ctx.fillRect(x - 4, fenceY - 20, 8, 40);
  }
  ctx.restore();
}

function drawBed(ctx, world, bed, ui, time) {
  const r = bedRect(bed);
  const crop = cropOf(bed);
  const hovered = ui.hoverBed === bed.index;
  const selected = ui.selectedBed === bed.index;

  ctx.save();
  // wooden bed frame
  ctx.fillStyle = 'rgba(38, 28, 18, 0.2)';
  roundRect(ctx, r.x + 3, r.y + 5, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = COLOURS.wood;
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = COLOURS.woodDark;
  roundRect(ctx, r.x + 4, r.y + 4, r.w - 8, r.h - 8, 9);
  ctx.fill();

  // soil, shaded by how wet it is
  const wet = Math.min(1, bed.moisture / WATER.capacity);
  const soilX = r.x + PLOT.soilPadX;
  const soilY = r.y + PLOT.soilTop;
  const soilW = r.w - PLOT.soilPadX * 2;
  const soilH = r.h - PLOT.soilTop - 12;
  ctx.fillStyle = mix(COLOURS.soilDry, COLOURS.soilWet, wet);
  roundRect(ctx, soilX, soilY, soilW, soilH, 7);
  ctx.fill();

  // furrows
  ctx.strokeStyle = 'rgba(40, 24, 12, 0.22)';
  ctx.lineWidth = 1.5;
  for (let i = 1; i < 4; i += 1) {
    const y = soilY + (soilH * i) / 4;
    ctx.beginPath();
    ctx.moveTo(soilX + 6, y);
    ctx.lineTo(soilX + soilW - 6, y);
    ctx.stroke();
  }

  // moisture sheen when soaked
  if (wet > 0.62) {
    ctx.fillStyle = `rgba(120, 180, 220, ${(wet - 0.62) * 0.5})`;
    roundRect(ctx, soilX, soilY, soilW, soilH, 7);
    ctx.fill();
  }

  // the crop itself
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, soilX, soilY, soilW, soilH, 7);
  ctx.clip();
  if (crop) {
    drawCrop(ctx, bed.crop, bed.stage, bed.growth,
      soilX + 6, soilY + 4, soilW - 12, soilH - 6, time * 1.6 + bed.index);
  } else {
    ctx.fillStyle = 'rgba(40, 26, 14, 0.25)';
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('empty bed', soilX + soilW / 2, soilY + soilH / 2 + 5);
  }
  ctx.restore();

  // hover / selection ring
  if (hovered || selected) {
    ctx.strokeStyle = selected ? COLOURS.gold : 'rgba(255,255,255,0.8)';
    ctx.lineWidth = selected ? 4 : 2.5;
    roundRect(ctx, r.x - 2, r.y - 2, r.w + 4, r.h + 4, 14);
    ctx.stroke();
  }

  // the bed's own label row: crop name, stage word, days to ripe
  ctx.textAlign = 'left';
  if (crop) {
    ctx.fillStyle = COLOURS.panel;
    ctx.font = '700 15px system-ui, sans-serif';
    ctx.fillText(crop.name, r.x + 12, r.y + 27);
    const stageWord = bed.stage === STAGE.RIPE ? 'ripe' : STAGE_NAMES[bed.stage];
    const days = daysUntilRipe(world, bed);
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.fillStyle = bed.stage === STAGE.RIPE ? '#ffd98a' : 'rgba(248, 240, 224, 0.78)';
    const tail = bed.stage === STAGE.RIPE ? 'ready!' : `${stageWord} · ${days}d`;
    ctx.textAlign = 'right';
    ctx.fillText(tail, r.x + r.w - 12, r.y + 27);
  }

  // growth bar across the bottom of the bed
  if (crop) {
    const p = cropProgress(bed);
    const barY = r.y + r.h - 9;
    ctx.fillStyle = 'rgba(30, 20, 10, 0.4)';
    roundRect(ctx, r.x + 12, barY, r.w - 24, 5, 2.5);
    ctx.fill();
    ctx.fillStyle = bed.stage === STAGE.RIPE ? COLOURS.gold : '#8fd06a';
    roundRect(ctx, r.x + 12, barY, (r.w - 24) * p, 5, 2.5);
    ctx.fill();
  }
  ctx.restore();
}

/** The gardener: a body with a hat, and the watering can held out toward the hovered bed. */
function drawGardener(ctx, world, ui, time) {
  const px = ui.playerX;
  const py = ui.playerY;
  const bob = Math.sin(time * 3.4) * (ui.moving ? 2.6 : 1.1);

  ctx.save();
  ctx.fillStyle = 'rgba(38, 28, 18, 0.22)';
  ctx.beginPath();
  ctx.ellipse(px, py + 4, 26, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  // legs
  ctx.strokeStyle = '#3f4a63';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  const stride = ui.moving ? Math.sin(time * 11) * 6 : 0;
  ctx.beginPath();
  ctx.moveTo(px - 6, py - 22);
  ctx.lineTo(px - 6 + stride, py);
  ctx.moveTo(px + 6, py - 22);
  ctx.lineTo(px + 6 - stride, py);
  ctx.stroke();

  // body
  ctx.fillStyle = '#4f8f6a';
  roundRect(ctx, px - 15, py - 58 + bob, 30, 38, 11);
  ctx.fill();

  // head and hat
  ctx.fillStyle = '#e8c39a';
  ctx.beginPath();
  ctx.arc(px, py - 68 + bob, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9b45c';
  ctx.beginPath();
  ctx.ellipse(px, py - 76 + bob, 21, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(px, py - 83 + bob, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // the watering can, held on the side toward the hovered bed
  const holding = ui.hoverBed !== null;
  const side = ui.facing ?? 1;
  const canX = px + side * 26;
  const canY = py - 40 + bob + (holding ? Math.sin(time * 5) * 1.5 : 0);
  drawWateringCan(ctx, canX, canY, side, world.water / WATER.capacity, ui.pouring ? ui.pourT : 0);
  ctx.restore();
}

function drawWateringCan(ctx, x, y, side, fill, pour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(side, 1);

  // spout, tipped forward while pouring
  ctx.strokeStyle = '#8fa8bb';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, 2);
  ctx.lineTo(24, -10 - pour * 8);
  ctx.stroke();

  ctx.fillStyle = '#a9c1d4';
  roundRect(ctx, -12, -11, 20, 18, 5);
  ctx.fill();
  ctx.strokeStyle = '#7e97a9';
  ctx.lineWidth = 2;
  roundRect(ctx, -12, -11, 20, 18, 5);
  ctx.stroke();

  // water level inside the can
  ctx.save();
  roundRect(ctx, -11, -10, 18, 16, 4);
  ctx.clip();
  ctx.fillStyle = 'rgba(90, 168, 216, 0.85)';
  const h = 16 * Math.min(1, fill);
  ctx.fillRect(-11, 6 - h, 18, h);
  ctx.restore();

  // handle
  ctx.strokeStyle = '#7e97a9';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(-10, -1, 7, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.stroke();

  // droplets while pouring
  if (pour > 0) {
    ctx.fillStyle = 'rgba(120, 190, 235, 0.9)';
    for (let i = 0; i < 5; i += 1) {
      const t = (pour * 3 + i * 0.4) % 1;
      ctx.beginPath();
      ctx.arc(26 + t * 10, -8 + t * 26, 2.2 * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawTopBar(ctx, world, time) {
  const season = seasonOf(world);
  ctx.save();
  ctx.fillStyle = 'rgba(246, 239, 221, 0.94)';
  roundRect(ctx, 24, 16, FIELD.width - 340 - 48, 52, 14);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, 24, 16, FIELD.width - 340 - 48, 52, 14);
  ctx.stroke();

  const clock = gameClock(world);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(clock, 46, 50);

  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.inkSoft;
  ctx.fillText(`Day ${world.day}`, 132, 50);

  // day arc
  const p = dayProgress(world);
  ctx.strokeStyle = 'rgba(109, 91, 72, 0.25)';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(214, 44);
  ctx.lineTo(392, 44);
  ctx.stroke();
  ctx.strokeStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.moveTo(214, 44);
  ctx.lineTo(214 + 178 * p, 44);
  ctx.stroke();

  // coins
  ctx.fillStyle = COLOURS.gold;
  ctx.beginPath();
  ctx.arc(452, 38, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a97a1c';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('$', 452, 43);
  ctx.fillStyle = COLOURS.ink;
  ctx.font = '800 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(world.coins), 470, 45);

  // water gauge
  ctx.fillStyle = COLOURS.inkSoft;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('water', 556, 34);
  const wx = 556;
  const wy = 40;
  const ww = 150;
  ctx.fillStyle = 'rgba(109, 91, 72, 0.2)';
  roundRect(ctx, wx, wy, ww, 12, 6);
  ctx.fill();
  ctx.fillStyle = COLOURS.water;
  roundRect(ctx, wx, wy, ww * (world.water / WATER.capacity), 12, 6);
  ctx.fill();

  // season chip
  ctx.fillStyle = mix('#ffffff', season.tint, 0.35);
  roundRect(ctx, 736, 26, 118, 32, 10);
  ctx.fill();
  ctx.fillStyle = COLOURS.ink;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(season.name, 795, 47);
  ctx.restore();
}

export function gameClock(world) {
  const total = Math.floor(world.minute) % (24 * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** The season calendar: four seasons, the current one lit, with the days as pips. */
function drawSeasonCalendar(ctx, world) {
  const season = seasonOf(world);
  const x = 24;
  const y = 82;
  const w = FIELD.width - 340 - 48;
  const h = 92;
  ctx.save();
  ctx.fillStyle = 'rgba(246, 239, 221, 0.94)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();

  ctx.fillStyle = COLOURS.inkSoft;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEASON CALENDAR', x + 16, y + 22);
  ctx.textAlign = 'right';
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText(`day ${world.dayInSeason} of ${season.days}`, x + w - 16, y + 22);

  const cellW = (w - 32) / SEASONS.length;
  SEASONS.forEach((s, i) => {
    const cx = x + 16 + i * cellW;
    const cy = y + 32;
    const active = i === world.seasonIndex;
    ctx.fillStyle = active ? mix('#ffffff', s.tint, 0.42) : 'rgba(255,255,255,0.5)';
    roundRect(ctx, cx + 3, cy, cellW - 6, 46, 9);
    ctx.fill();
    if (active) {
      ctx.strokeStyle = COLOURS.gold;
      ctx.lineWidth = 2.5;
      roundRect(ctx, cx + 3, cy, cellW - 6, 46, 9);
      ctx.stroke();
    }
    ctx.fillStyle = active ? COLOURS.ink : COLOURS.inkSoft;
    ctx.font = active ? '800 14px system-ui, sans-serif' : '600 14px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(s.name, cx + cellW / 2, cy + 19);
    // day pips
    const pipW = Math.min(9, (cellW - 28) / s.days - 2);
    for (let d = 0; d < s.days; d += 1) {
      const px = cx + cellW / 2 - ((s.days * (pipW + 2)) / 2) + d * (pipW + 2) + pipW / 2;
      ctx.fillStyle = active && d < world.dayInSeason - 1 ? s.tint
        : active && d === world.dayInSeason - 1 ? COLOURS.gold : 'rgba(109, 91, 72, 0.22)';
      ctx.beginPath();
      ctx.arc(px, cy + 33, pipW / 2, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

/** The seed drawer on the right: every crop, its season fit, cost and time to ripe. */
function drawSeedDrawer(ctx, world, ui) {
  const x = HUD.drawerX;
  const y = 82;
  const w = HUD.drawerW - 24;
  const h = 380;
  ctx.save();
  ctx.fillStyle = 'rgba(246, 239, 221, 0.96)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();

  ctx.fillStyle = COLOURS.ink;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('SEEDS', x + 14, y + 24);
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.fillStyle = COLOURS.inkSoft;
  ctx.fillText('1–6 · click a bed to plant', x + 14, y + 40);

  const keys = Object.keys(CROPS);
  keys.forEach((key, i) => {
    const crop = CROPS[key];
    const rowY = y + 52 + i * 52;
    const inSeason = crop.seasons.includes(seasonOf(world).key);
    const selected = ui.selectedCrop === key;

    if (selected) {
      ctx.fillStyle = 'rgba(224, 168, 60, 0.22)';
      roundRect(ctx, x + 8, rowY - 2, w - 16, 46, 9);
      ctx.fill();
    }

    // seed swatch
    ctx.fillStyle = inSeason ? crop.seedColour : 'rgba(140, 130, 115, 0.45)';
    ctx.beginPath();
    ctx.arc(x + 26, rowY + 20, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = inSeason ? COLOURS.ink : 'rgba(109, 91, 72, 0.5)';
    ctx.font = '700 14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}  ${crop.name}`, x + 44, rowY + 16);

    ctx.font = '600 11px system-ui, sans-serif';
    ctx.fillStyle = inSeason ? COLOURS.inkSoft : 'rgba(109, 91, 72, 0.45)';
    ctx.fillText(`${crop.days}d · $${crop.value}/ea · ${crop.seasons.join('/')}`, x + 44, rowY + 33);

    if (selected) {
      ctx.fillStyle = COLOURS.gold;
      ctx.beginPath();
      ctx.arc(x + w - 22, rowY + 20, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  ctx.restore();
}

/** The harvest inventory: what is in the basket, what it is worth, and the sell key. */
function drawHarvestPanel(ctx, world) {
  const x = HUD.drawerX;
  const y = 476;
  const w = HUD.drawerW - 24;
  const h = 200;
  ctx.save();
  ctx.fillStyle = 'rgba(246, 239, 221, 0.96)';
  roundRect(ctx, x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = COLOURS.panelEdge;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 14);
  ctx.stroke();

  ctx.fillStyle = COLOURS.ink;
  ctx.font = '800 15px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('HARVEST BASKET', x + 14, y + 24);

  const entries = Object.entries(world.inventory);
  if (entries.length === 0) {
    ctx.fillStyle = COLOURS.inkSoft;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillText('empty — harvest a ripe bed', x + 14, y + 52);
  } else {
    entries.forEach(([key, units], i) => {
      const rowY = y + 46 + i * 26;
      const crop = CROPS[key];
      ctx.fillStyle = crop.palette.ripe;
      ctx.beginPath();
      ctx.arc(x + 22, rowY + 5, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = COLOURS.ink;
      ctx.font = '700 13px system-ui, sans-serif';
      ctx.fillText(crop.name, x + 38, rowY + 9);
      ctx.textAlign = 'right';
      ctx.fillStyle = COLOURS.inkSoft;
      ctx.fillText(`${units} × $${crop.value} = $${units * crop.value}`, x + w - 16, rowY + 9);
      ctx.textAlign = 'left';
    });
    const total = entries.reduce((s, [k, u]) => s + u * CROPS[k].value, 0);
    ctx.fillStyle = COLOURS.ink;
    ctx.font = '800 14px system-ui, sans-serif';
    ctx.fillText(`basket $${total}`, x + 14, y + h - 34);
  }

  ctx.fillStyle = 'rgba(224, 168, 60, 0.9)';
  roundRect(ctx, x + 14, y + h - 28, w - 28, 22, 6);
  ctx.fill();
  ctx.fillStyle = '#5a4410';
  ctx.font = '800 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('S — sell basket', x + w / 2, y + h - 13);
  ctx.restore();
}

/** Context prompts: what the key would do on the hovered bed right now. */
function drawPrompts(ctx, world, ui) {
  if (ui.hoverBed === null) {
    ctx.save();
    ctx.fillStyle = COLOURS.panel;
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    const bx = FIELD.width / 2 - 260;
    ctx.fillStyle = 'rgba(26, 20, 14, 0.55)';
    roundRect(ctx, bx, FIELD.height - 46, 520, 30, 8);
    ctx.fill();
    ctx.fillStyle = '#f6efdd';
    ctx.fillText('WASD / arrows to walk · hover a bed · SPACE plant · E water · F harvest', FIELD.width / 2, FIELD.height - 26);
    ctx.restore();
    return;
  }
  const bed = world.beds[ui.hoverBed];
  const r = bedRect(bed);
  const lines = [];
  if (!bed.crop) {
    const crop = CROPS[ui.selectedCrop];
    const ok = crop && crop.seasons.includes(seasonOf(world).key);
    lines.push(ok ? `SPACE plant ${crop.name}` : `${crop.name} is out of season`);
  } else if (bed.stage === STAGE.RIPE) {
    lines.push('F harvest');
  } else {
    lines.push('E water');
  }
  ctx.save();
  const text = lines[0];
  ctx.font = '700 13px system-ui, sans-serif';
  const tw = ctx.measureText(text).width + 26;
  const bx = r.x + r.w / 2 - tw / 2;
  const by = r.y - 34;
  ctx.fillStyle = 'rgba(26, 20, 14, 0.82)';
  roundRect(ctx, bx, by, tw, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#ffe9b0';
  ctx.textAlign = 'center';
  ctx.fillText(text, r.x + r.w / 2, by + 18);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(24, 18, 12, 0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.fillStyle = '#f6efdd';
  ctx.textAlign = 'center';
  ctx.font = '800 62px system-ui, sans-serif';
  ctx.fillText('Season’s Plot', FIELD.width / 2, 300);
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillStyle = '#e3d5b8';
  ctx.fillText('a small garden, four seasons, and a basket to fill', FIELD.width / 2, 342);
  ctx.fillStyle = 'rgba(224, 168, 60, 0.95)';
  roundRect(ctx, FIELD.width / 2 - 130, 386, 260, 46, 12);
  ctx.fill();
  ctx.fillStyle = '#3b2d21';
  ctx.font = '800 19px system-ui, sans-serif';
  ctx.fillText('press SPACE to plant yourself', FIELD.width / 2, 416);
  ctx.font = '600 14px system-ui, sans-serif';
  ctx.fillStyle = '#cfc0a4';
  ctx.fillText('WASD walk · SPACE plant · E water · F harvest · S sell', FIELD.width / 2, 470);
  ctx.restore();
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, Math.hypot(w, h) / 2, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function mix(a, b, t) {
  const pa = parseHex(a);
  const pb = parseHex(b);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${Math.round(pa[0] + (pb[0] - pa[0]) * k)}, ${Math.round(pa[1] + (pb[1] - pa[1]) * k)}, ${Math.round(pa[2] + (pb[2] - pa[2]) * k)})`;
}

function parseHex(c) {
  if (c.startsWith('rgb')) {
    const m = c.match(/\d+/g).map(Number);
    return [m[0], m[1], m[2]];
  }
  const h = c.replace('#', '');
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}
