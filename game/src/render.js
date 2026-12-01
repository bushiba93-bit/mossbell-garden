// Mossbell Garden — the renderer: draws the beds, the crops at every
// stage, the watering can in hand and the weather on one canvas.
// The page's bars and panels are DOM; this file only paints the garden.
import { COLS, CROPS, GAP, PLOT, ROWS } from './config.js';
import { cropOf, isMature } from './world.js';

export const CANVAS_WIDTH = 720;
export const CANVAS_HEIGHT = 500;
const ORIGIN_X = 42;
const ORIGIN_Y = 28;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function plotRect(col, row) {
  return {
    x: ORIGIN_X + col * (PLOT + GAP),
    y: ORIGIN_Y + row * (PLOT + GAP),
    w: PLOT,
    h: PLOT,
  };
}

export function plotAtPoint(px, py) {
  const col = Math.floor((px - ORIGIN_X) / (PLOT + GAP));
  const row = Math.floor((py - ORIGIN_Y) / (PLOT + GAP));
  if (col < 0 || col >= COLS || row < 0 || row >= ROWS) return -1;
  const r = plotRect(col, row);
  if (px < r.x || px > r.x + r.w || py < r.y || py > r.y + r.h) return -1;
  return row * COLS + col;
}

/** Draw one crop at its stage, centred on (cx, cy). */
function drawCrop(ctx, crop, stage, cx, cy, time) {
  if (stage === 0) {
    // A sown seed: three small dots on a mound.
    ctx.fillStyle = '#6b4a2f';
    ctx.beginPath();
    ctx.ellipse(cx, cy + 12, 16, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#3d2b1a';
    for (const dx of [-8, 0, 8]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + 10, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return;
  }
  const sway = Math.sin(time / 900 + cx) * 2;
  if (stage === 1) {
    // A sprout: two short stems, each with a small leaf.
    ctx.strokeStyle = crop.sprout;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx, cy + 14);
    ctx.quadraticCurveTo(cx - 3, cy + 2, cx - 8 + sway, cy - 8);
    ctx.moveTo(cx, cy + 14);
    ctx.quadraticCurveTo(cx + 3, cy + 2, cx + 8 + sway, cy - 8);
    ctx.stroke();
    ctx.fillStyle = crop.sprout;
    for (const [lx, ly, rot] of [[-11, -11, -0.6], [11, -11, 0.6]]) {
      ctx.save();
      ctx.translate(cx + lx + sway, cy + ly);
      ctx.rotate(rot);
      ctx.beginPath();
      ctx.ellipse(0, 0, 7, 3.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    return;
  }
  // A leafy plant: stems and leaves, taller at stage 3.
  const height = stage === 2 ? 34 : 44;
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy + 16);
  ctx.quadraticCurveTo(cx + sway, cy, cx + sway, cy - height);
  ctx.stroke();
  ctx.fillStyle = crop.leaf;
  for (const [dx, dy, rot] of [[-14, -12, -0.7], [14, -16, 0.7], [-10, -26, -0.4], [12, -30, 0.4]]) {
    ctx.save();
    ctx.translate(cx + dx + sway * 0.5, cy + dy);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.ellipse(0, 0, 11, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (stage === 3) {
    // Ripe fruit, three of them, with a highlight.
    ctx.fillStyle = crop.fruit;
    for (const [dx, dy, r] of [[-12, -6, 8], [10, -14, 9], [2, 2, 7]]) {
      ctx.beginPath();
      ctx.arc(cx + dx, cy + dy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.arc(cx + dx - 2.5, cy + dy - 2.5, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = crop.fruit;
    }
  }
}

/** Draw the watering can held over a plot, with droplets falling. */
function drawCan(ctx, x, y, time) {
  const bob = Math.sin(time / 300) * 2;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.25);
  // Body.
  ctx.fillStyle = '#4a90d9';
  roundRect(ctx, -26, -14, 44, 30, 8);
  ctx.fill();
  ctx.fillStyle = '#3570ad';
  roundRect(ctx, -26, 8, 44, 8, 4);
  ctx.fill();
  // Spout.
  ctx.strokeStyle = '#4a90d9';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(16, -4);
  ctx.lineTo(38, 6);
  ctx.stroke();
  // Handle.
  ctx.strokeStyle = '#3570ad';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(-26, 1, 10, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();
  ctx.restore();
  // Droplets under the spout.
  ctx.fillStyle = '#7cc4f0';
  for (let i = 0; i < 3; i += 1) {
    const fall = ((time / 240 + i * 0.33) % 1) * 34;
    ctx.beginPath();
    ctx.arc(x + 40, y + 12 + fall, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Paint the whole garden. `hover` is the plot index under the cursor (-1 if none). */
export function drawGarden(ctx, world, tool, hover, time) {
  ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  // Grass.
  ctx.fillStyle = '#79b657';
  roundRect(ctx, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT, 18);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.10)';
  for (let i = 0; i < 40; i += 1) {
    const gx = (i * 173) % CANVAS_WIDTH;
    const gy = (i * 97) % CANVAS_HEIGHT;
    ctx.beginPath();
    ctx.arc(gx, gy, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const index = row * COLS + col;
      const plot = world.plots[index];
      const r = plotRect(col, row);
      const cx = r.x + r.w / 2;
      const cy = r.y + r.h / 2;
      // Soil: dark and damp when wet, pale when dry.
      ctx.fillStyle = plot.moisture > 0 ? '#5d3d24' : '#8a6242';
      roundRect(ctx, r.x, r.y, r.w, r.h, 12);
      ctx.fill();
      // Furrows.
      ctx.strokeStyle = plot.moisture > 0 ? 'rgba(0,0,0,0.25)' : 'rgba(0,0,0,0.15)';
      ctx.lineWidth = 3;
      for (const fy of [r.y + 26, r.y + 52, r.y + 78]) {
        ctx.beginPath();
        ctx.moveTo(r.x + 10, fy);
        ctx.lineTo(r.x + r.w - 10, fy);
        ctx.stroke();
      }
      if (plot.crop !== null) drawCrop(ctx, cropOf(plot), plot.stage, cx, cy + 6, time);
      if (plot.justWatered > 0) {
        ctx.fillStyle = '#7cc4f0';
        for (const [dx, dy] of [[-24, -26], [24, -30], [0, -34]]) {
          ctx.beginPath();
          ctx.arc(cx + dx, cy + dy, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (isMature(plot)) {
        const pulse = 0.5 + Math.sin(time / 400) * 0.2;
        ctx.strokeStyle = `rgba(255,215,0,${pulse})`;
        ctx.lineWidth = 4;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
        ctx.stroke();
      }
      if (index === hover) {
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = 3;
        roundRect(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 10);
        ctx.stroke();
      }
    }
  }

  // The watering can in hand, over the hovered plot.
  if (tool === 'can' && hover >= 0) {
    const r = plotRect(hover % COLS, Math.floor(hover / COLS));
    drawCan(ctx, r.x + r.w / 2 - 8, r.y + 6, time);
  }

  // Rain streaks on a rainy morning.
  if (world.rainToday) {
    ctx.strokeStyle = 'rgba(180,210,255,0.5)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const x = (i * 53 + time / 40) % CANVAS_WIDTH;
      const y = (i * 89 + time / 25) % CANVAS_HEIGHT;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 6, y + 16);
      ctx.stroke();
    }
  }
}
