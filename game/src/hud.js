// The counters: one compact block of text at the top-left -- SPARK n/12, MASS n and GRAV DOWN or
// GRAV UP -- with the HP bar under it, and the row of blocks the run can place along the bottom.

import { BLOCKS, GLASS, HOTBAR } from './blocks.js';
import { FLIP_COST, MAX_HP, SPARKS, VIEW } from './config.js';

export const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

/** A rounded dark slab, the backing for every panel. */
export function panel(g, x, y, w, h, radius = 10) {
  g.beginPath();
  g.moveTo(x + radius, y);
  g.arcTo(x + w, y, x + w, y + h, radius);
  g.arcTo(x + w, y + h, x, y + h, radius);
  g.arcTo(x, y + h, x, y, radius);
  g.arcTo(x, y, x + w, y, radius);
  g.closePath();
  g.fillStyle = 'rgba(7,11,20,0.76)';
  g.fill();
  g.strokeStyle = 'rgba(118,198,236,0.30)';
  g.lineWidth = 1.5;
  g.stroke();
}

export function drawHud(g, run, hp) {
  panel(g, 18, 18, 386, 108);
  g.textAlign = 'left';
  g.textBaseline = 'alphabetic';
  g.font = `bold 20px ${MONO}`;

  g.fillStyle = '#dcf2ff';
  g.fillText(`SPARK ${run.sparks}/${SPARKS}`, 34, 48);
  g.fillStyle = run.mass < FLIP_COST ? '#ff9a72' : '#a8f2ff';
  g.fillText(`MASS ${run.mass}`, 196, 48);
  g.fillStyle = run.gravity === 'UP' ? '#9df0b0' : '#c9d6e6';
  g.fillText(`GRAV ${run.gravity}`, 290, 48);

  // The HP bar: filled, dimmed past the mark, labelled inside it.
  const x = 34;
  const y = 66;
  const w = 354;
  const h = 18;
  const ratio = Math.max(0, Math.min(1, hp / MAX_HP));
  g.fillStyle = 'rgba(255,255,255,0.10)';
  g.fillRect(x, y, w, h);
  g.fillStyle = ratio > 0.55 ? '#4fd98a' : ratio > 0.28 ? '#e8c15a' : '#e8603c';
  g.fillRect(x, y, Math.round(w * ratio), h);
  g.strokeStyle = 'rgba(200,235,255,0.35)';
  g.lineWidth = 1;
  g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  g.fillStyle = '#08101c';
  g.font = `bold 12px ${MONO}`;
  g.fillText(`HP ${Math.ceil(hp)}`, x + 8, y + 13);
}

export function drawHotbar(g, run) {
  const size = 50;
  const gap = 8;
  const total = HOTBAR.length * size + (HOTBAR.length - 1) * gap;
  const x0 = Math.round(VIEW.width / 2 - total / 2);
  const y = VIEW.height - size - 22;
  HOTBAR.forEach((id, i) => {
    const x = x0 + i * (size + gap);
    panel(g, x, y, size, size, 8);
    g.globalAlpha = id === GLASS ? 0.55 : 1;
    g.fillStyle = BLOCKS[id].color;
    g.fillRect(x + 10, y + 10, size - 20, size - 20);
    g.globalAlpha = 1;
    g.fillStyle = '#7f90a8';
    g.font = `bold 11px ${MONO}`;
    g.textAlign = 'left';
    g.fillText(String(i + 1), x + 6, y + 15);
    if (i === run.slot) {
      g.strokeStyle = '#eaf8ff';
      g.lineWidth = 2;
      g.strokeRect(x + 2, y + 2, size - 4, size - 4);
    }
  });
}
