// Crop art: one function per stage, drawn into a bed's soil rectangle. Everything is drawn from the
// crop's own palette, so every plant is recognisable at seed, sprout, leaf, bud and ripe.
import { CROPS, STAGE } from './config.js';

/**
 * Draw plants into the box (x, y, w, h). `rows` and `cols` decide how many plants fit; a ripe bed
 * shows its fruit, a seed bed shows turned soil and seed marks, and the stages in between show the
 * plant getting taller and bushier so growth is visible between screenshots.
 */
export function drawCrop(ctx, cropKey, stage, growth, x, y, w, h, sway = 0) {
  const crop = CROPS[cropKey];
  if (!crop) return;
  const p = crop.palette;
  const cols = 3;
  const rows = stage === STAGE.SEED ? 1 : 2;
  const spanX = w / (cols + 1);
  const spanY = h / (rows + 1);

  if (stage === STAGE.SEED) {
    drawSeedMarks(ctx, crop, x, y, w, h);
    return;
  }

  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      const cx = x + spanX * (c + 1) + ((r % 2) ? spanX * 0.28 : 0);
      const cy = y + spanY * (r + 1);
      const wobble = Math.sin(sway + r * 1.7 + c * 2.3) * 1.6;
      drawPlant(ctx, crop, stage, growth, cx + wobble, cy, spanY);
    }
  }
}

function drawSeedMarks(ctx, crop, x, y, w, h) {
  // turned soil with a row of seed holes: reads instantly as "just planted"
  ctx.save();
  ctx.strokeStyle = 'rgba(46, 30, 18, 0.45)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i += 1) {
    const yy = y + 12 + i * ((h - 20) / 3);
    ctx.beginPath();
    ctx.moveTo(x + 10, yy);
    ctx.lineTo(x + w - 10, yy);
    ctx.stroke();
  }
  ctx.fillStyle = crop.seedColour;
  for (let i = 0; i < 9; i += 1) {
    const sx = x + 14 + (i % 3) * ((w - 28) / 2);
    const sy = y + 14 + Math.floor(i / 3) * ((h - 26) / 2);
    ctx.beginPath();
    if (crop.seedShape === 'flat') ctx.ellipse(sx, sy, 4, 2.4, 0.4, 0, Math.PI * 2);
    else ctx.arc(sx, sy, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlant(ctx, crop, stage, growth, cx, cy, cell) {
  const p = crop.palette;
  const scale = stage === STAGE.SPROUT ? 0.42
    : stage === STAGE.LEAFY ? 0.68
      : stage === STAGE.BUD ? 0.86 : 1;
  const height = Math.max(7, cell * scale * 1.5);

  ctx.save();
  ctx.translate(cx, cy);

  // stem
  ctx.strokeStyle = p.stem;
  ctx.lineWidth = Math.max(1.8, 2.6 * scale);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(1.5, -height * 0.6, 0, -height);
  ctx.stroke();

  // leaves
  const leaves = stage === STAGE.SPROUT ? 2 : stage === STAGE.LEAFY ? 4 : 5;
  ctx.fillStyle = p.leaf;
  for (let i = 0; i < leaves; i += 1) {
    const t = i / Math.max(1, leaves - 1);
    const ly = -height * (0.18 + 0.62 * t);
    const side = i % 2 === 0 ? 1 : -1;
    const lw = (stage === STAGE.SPROUT ? 5 : 8.5) * scale * (1 - t * 0.35);
    const lh = lw * 0.46;
    ctx.beginPath();
    ctx.ellipse(side * (lw * 0.85), ly, lw, lh, side * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // fruit: bud is a small closed shape, ripe is the full crop in its ripe colour
  if (stage === STAGE.BUD || stage === STAGE.RIPE) {
    const ripe = stage === STAGE.RIPE;
    ctx.fillStyle = ripe ? p.ripe : p.fruit;
    if (crop.seedShape === 'flat') {
      // round fruit: tomato, pumpkin
      const rr = (ripe ? 6.4 : 3.6) * scale;
      const count = crop.name === 'Pumpkin' ? 1 : 2;
      for (let i = 0; i < count; i += 1) {
        const ox = count === 1 ? 0 : (i === 0 ? -4.6 : 4.6) * scale;
        const oy = -height * (count === 1 ? 0.42 : 0.5) - (i === 0 ? 2.4 : 0) * scale;
        ctx.beginPath();
        ctx.arc(ox, oy, rr, 0, Math.PI * 2);
        ctx.fill();
        if (ripe) {
          ctx.fillStyle = 'rgba(255,255,255,0.35)';
          ctx.beginPath();
          ctx.arc(ox - rr * 0.32, oy - rr * 0.34, rr * 0.3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = p.ripe;
        }
      }
      if (crop.name === 'Pumpkin') {
        ctx.strokeStyle = 'rgba(120, 60, 10, 0.5)';
        ctx.lineWidth = 1.2;
        for (let i = -1; i <= 1; i += 1) {
          ctx.beginPath();
          ctx.arc(i * 2.2 * scale, -height * 0.42, 6.4 * scale, -0.6, 0.6);
          ctx.stroke();
        }
      }
    } else {
      // pod / root fruit: carrot, radish, snow pea
      const rw = (ripe ? 4.2 : 2.4) * scale;
      const rh = (ripe ? 8.4 : 4.6) * scale;
      ctx.beginPath();
      ctx.ellipse(0, -height * 0.34, rw, rh, crop.name === 'Snow Pea' ? -0.35 : 0.08, 0, Math.PI * 2);
      ctx.fill();
      if (ripe) {
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath();
        ctx.ellipse(-rw * 0.3, -height * 0.34 - rh * 0.3, rw * 0.3, rh * 0.28, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // lettuce reads as a head, not a stem: fill the middle with leaf colour
  if (crop.name === 'Lettuce' && stage >= STAGE.LEAFY) {
    ctx.fillStyle = stage === STAGE.RIPE ? p.ripe : p.leaf;
    const rr = (stage === STAGE.RIPE ? 8.2 : 5.4) * scale;
    ctx.beginPath();
    ctx.ellipse(0, -height * 0.36, rr, rr * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
