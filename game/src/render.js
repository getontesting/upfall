// Drawing: the two islands in flat colours, the spark cores, the body with its gravity chevron, the
// aimed cell and the cut in it, the HUD, and the title, win and fall screens over the world.

import { AIR, BLOCKS, EMBER, GLASS, LOAM } from './blocks.js';
import {
  FLIP_COST, ISLAND, MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON, PLAYER, SPARKS, TAGLINE, TILE, TITLE, VIEW,
} from './config.js';
import { FONT, MONO, drawHotbar, drawHud } from './hud.js';

const SKY = '#080c15';
const GAP_AIR = '#0e1a2c';
const ABYSS = '#04060b';

export function formatTime(seconds) {
  const s = Math.floor(seconds);
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

/** Text with tracking, since canvas letter-spacing is not everywhere yet. */
function spaced(g, text, cx, y, tracking) {
  const widths = [...text].map((ch) => g.measureText(ch).width);
  const total = widths.reduce((a, b) => a + b, 0) + tracking * (text.length - 1);
  let x = cx - total / 2;
  g.textAlign = 'left';
  [...text].forEach((ch, i) => {
    g.fillText(ch, x, y);
    x += widths[i] + tracking;
  });
  g.textAlign = 'center';
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const g = canvas.getContext('2d');

  // A still field of motes behind everything, so the empty air reads as depth.
  const motes = [];
  let seed = 20261129;
  const roll = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let i = 0; i < 150; i += 1) motes.push({ x: roll(), y: roll(), r: 0.7 + roll() * 1.6, a: 0.12 + roll() * 0.30 });

  function drawBackdrop(camera, time = 0) {
    g.fillStyle = SKY;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const gapTop = (ISLAND.ceiling + 1) * TILE - camera.y;
    const gapH = (ISLAND.floor - ISLAND.ceiling - 1) * TILE;
    g.fillStyle = GAP_AIR;
    g.fillRect(0, Math.round(gapTop), VIEW.width, Math.round(gapH));
    const abyss = (ISLAND.floor + 6) * TILE - camera.y;
    if (abyss < VIEW.height) {
      g.fillStyle = ABYSS;
      g.fillRect(0, Math.round(abyss), VIEW.width, VIEW.height - Math.round(abyss));
    }
    g.fillStyle = '#9fd8ff';
    for (const m of motes) {
      const x = m.x * VIEW.width - camera.x * 0.12;
      const y = m.y * VIEW.height - camera.y * 0.12;
      if (x < -4 || x > VIEW.width + 4 || y < -4 || y > VIEW.height + 4) continue;
      g.globalAlpha = m.a * (0.6 + 0.4 * Math.sin(time * 1.5 + m.x * 9));
      g.fillRect(Math.round(x), Math.round(y), m.r, m.r);
    }
    g.globalAlpha = 1;
  }

  function drawTiles(world, camera) {
    const x0 = Math.max(0, Math.floor(camera.x / TILE));
    const y0 = Math.max(0, Math.floor(camera.y / TILE));
    const x1 = Math.min(world.width - 1, x0 + Math.ceil(VIEW.width / TILE) + 1);
    const y1 = Math.min(world.height - 1, y0 + Math.ceil(VIEW.height / TILE) + 1);
    for (let y = y0; y <= y1; y += 1) {
      for (let x = x0; x <= x1; x += 1) {
        const id = world.get(x, y);
        if (id === AIR) continue;
        const sx = Math.round(x * TILE - camera.x);
        const sy = Math.round(y * TILE - camera.y);
        const kind = BLOCKS[id];
        if (id === GLASS) {
          g.fillStyle = 'rgba(146,206,232,0.22)';
          g.fillRect(sx, sy, TILE, TILE);
          g.strokeStyle = 'rgba(200,240,253,0.55)';
          g.lineWidth = 1;
          g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
          g.fillStyle = 'rgba(230,250,255,0.18)';
          g.fillRect(sx + 3, sy + 3, TILE - 12, 3);
          continue;
        }
        if (id === EMBER) {
          g.fillStyle = 'rgba(255,138,58,0.10)';
          g.fillRect(sx - 5, sy - 5, TILE + 10, TILE + 10);
        }
        g.fillStyle = kind.color;
        g.fillRect(sx, sy, TILE, TILE);
        // One grain pass per cell, so a band of slate is not one flat stripe.
        const grain = (x * 31 + y * 17) & 7;
        if (grain < 2) {
          g.fillStyle = 'rgba(0,0,0,0.12)';
          g.fillRect(sx, sy, TILE, TILE);
        } else if (grain === 7) {
          g.fillStyle = 'rgba(255,255,255,0.05)';
          g.fillRect(sx, sy, TILE, TILE);
        }
        g.fillStyle = kind.light;
        g.fillRect(sx, sy, TILE, 2);
        g.fillStyle = kind.dark;
        g.fillRect(sx, sy + TILE - 2, TILE, 2);
        g.strokeStyle = 'rgba(0,0,0,0.22)';
        g.lineWidth = 1;
        g.strokeRect(sx + 0.5, sy + 0.5, TILE - 1, TILE - 1);
        if (id === EMBER) {
          const pulse = 0.55 + 0.45 * Math.sin(grain + sx * 0.05);
          g.fillStyle = `rgba(255,214,150,${0.35 + pulse * 0.4})`;
          g.fillRect(sx + 8, sy + 8, TILE - 16, TILE - 16);
        } else if (id === LOAM) {
          g.fillStyle = 'rgba(0,0,0,0.16)';
          g.fillRect(sx + 4, sy + 7, 3, 2);
          g.fillRect(sx + 13, sy + 14, 4, 2);
          g.fillStyle = 'rgba(255,231,196,0.10)';
          g.fillRect(sx + 8, sy + 5, 2, 2);
        }
      }
    }
  }

  function drawSparks(world, camera, time) {
    for (const s of world.sparkList()) {
      const sx = (s.x + 0.5) * TILE - camera.x;
      const sy = (s.y + 0.5) * TILE - camera.y;
      if (sx < -50 || sx > VIEW.width + 50 || sy < -50 || sy > VIEW.height + 50) continue;
      g.save();
      g.translate(sx, sy);
      if (s.taken) {
        const t = 1 - Math.max(0, s.flash) / 0.45;
        g.strokeStyle = `rgba(150,240,255,${0.7 * (1 - t)})`;
        g.lineWidth = 2;
        const r = TILE * (0.28 + t * 0.9);
        g.strokeRect(-r, -r, r * 2, r * 2);
        g.restore();
        continue;
      }
      g.rotate(Math.PI / 4);
      const pulse = 0.85 + 0.15 * Math.sin(time * 4 + s.x * 0.7);
      const outer = TILE * 0.40 * pulse;
      g.fillStyle = 'rgba(120,240,255,0.16)';
      g.fillRect(-outer, -outer, outer * 2, outer * 2);
      const inner = TILE * 0.20;
      g.fillStyle = '#8ff2ff';
      g.fillRect(-inner, -inner, inner * 2, inner * 2);
      g.strokeStyle = '#e2ffff';
      g.lineWidth = 1.5;
      g.strokeRect(-inner, -inner, inner * 2, inner * 2);
      g.restore();
    }
  }

  function drawBody(player, gravity, camera) {
    const b = player.body;
    const px = b.x * TILE - camera.x;
    const py = b.y * TILE - camera.y;
    const w = PLAYER.width * TILE;
    const h = PLAYER.height * TILE;
    const dir = gravity.dir;

    g.save();
    g.beginPath();
    g.moveTo(px + 6, py);
    g.arcTo(px + w, py, px + w, py + h, 6);
    g.arcTo(px + w, py + h, px, py + h, 6);
    g.arcTo(px, py + h, px, py, 6);
    g.arcTo(px, py, px + w, py, 6);
    g.closePath();
    g.fillStyle = '#f0e6cf';
    g.fill();
    g.strokeStyle = 'rgba(255,246,224,0.55)';
    g.lineWidth = 1.5;
    g.stroke();

    // The head is the end away from the feet, so the body reads as upside down on the ceiling.
    const headY = dir === 1 ? py + 5 : py + h - 17;
    g.fillStyle = '#233149';
    g.fillRect(px + 4, headY, w - 8, 12);
    g.fillStyle = '#9ff0ff';
    g.fillRect(b.facing > 0 ? px + w - 14 : px + 7, headY + 3, 6, 5);
    g.restore();

    // A chevron showing which way the field pulls.
    const cx = px + w / 2;
    const cy = dir === 1 ? py + h + 13 : py - 13;
    const tip = dir === 1 ? cy + 9 : cy - 9;
    const base = dir === 1 ? cy - 4 : cy + 4;
    g.fillStyle = 'rgba(150,232,255,0.8)';
    g.beginPath();
    g.moveTo(cx - 8, base);
    g.lineTo(cx + 8, base);
    g.lineTo(cx, tip);
    g.closePath();
    g.fill();
  }

  /** A red edge wash while HP is being lost, so a hard landing or an ember burn is felt. */
  function drawHurt(run) {
    if (run.hurt <= 0) return;
    const t = Math.min(1, run.hurt / 0.45);
    g.fillStyle = `rgba(206,54,38,${0.20 * t})`;
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    g.strokeStyle = `rgba(255,92,64,${0.55 * t})`;
    g.lineWidth = 14;
    g.strokeRect(7, 7, VIEW.width - 14, VIEW.height - 14);
  }

  function drawAim(session, mouse) {
    const cell = session.cellAt(mouse.x, mouse.y);
    const { player, world } = session;
    const id = world.get(cell.x, cell.y);
    if (id === AIR || !player.reaches(cell.x, cell.y)) return;
    const sx = Math.round(cell.x * TILE - session.camera.x);
    const sy = Math.round(cell.y * TILE - session.camera.y);
    g.strokeStyle = 'rgba(255,255,255,0.85)';
    g.lineWidth = 2;
    g.strokeRect(sx + 1, sy + 1, TILE - 2, TILE - 2);
    const aim = player.aim;
    const need = BLOCKS[id].hits;
    if (aim.x === cell.x && aim.y === cell.y && aim.hits > 0 && Number.isFinite(need)) {
      g.fillStyle = 'rgba(0,0,0,0.55)';
      g.fillRect(sx + 3, sy + TILE - 8, TILE - 6, 4);
      g.fillStyle = '#ffd28a';
      g.fillRect(sx + 3, sy + TILE - 8, ((TILE - 6) * aim.hits) / need, 4);
    }
  }

  /** A dimmed frame with a slab behind the words, so a screen reads over any world behind it. */
  function slab(box) {
    g.fillStyle = 'rgba(4,7,13,0.55)';
    g.fillRect(0, 0, VIEW.width, VIEW.height);
    const r = 18;
    const { x, y, w, h } = box;
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
    g.fillStyle = 'rgba(6,10,18,0.93)';
    g.fill();
    g.strokeStyle = 'rgba(110,190,235,0.30)';
    g.lineWidth = 1.5;
    g.stroke();
  }

  function card(lines, box) {
    slab(box);
    g.textAlign = 'center';
    for (const [text, size, y, color] of lines) {
      if (!text) continue;
      g.fillStyle = color ?? '#eaf6ff';
      g.font = `${size >= 40 ? '800 ' : ''}${size}px ${size >= 40 ? FONT : MONO}`;
      g.fillText(text, VIEW.width / 2, y);
    }
  }

  function drawTitle(session) {
    const { run } = session;
    slab({ x: 150, y: 130, w: 980, h: 500 });
    g.textAlign = 'center';
    g.fillStyle = '#eaf8ff';
    g.font = `800 92px ${FONT}`;
    spaced(g, TITLE, VIEW.width / 2, 262, 18);
    g.fillStyle = 'rgba(84,215,255,0.85)';
    g.fillRect(VIEW.width / 2 - 216, 286, 432, 3);
    g.fillStyle = '#bfe4ff';
    g.font = `21px ${FONT}`;
    g.fillText(TAGLINE, VIEW.width / 2, 330);
    g.fillStyle = '#f2f7ff';
    g.font = `bold 26px ${MONO}`;
    g.fillText('A / D  move      W  jump      S  dig', VIEW.width / 2, 412);
    g.fillText('LEFT CLICK  mine      RIGHT CLICK  place', VIEW.width / 2, 450);
    g.fillStyle = '#9fd8ea';
    g.fillText(`V  flip gravity (-${FLIP_COST} mass)      1-4  choose block`, VIEW.width / 2, 488);
    const pulse = 0.65 + 0.35 * Math.sin(run.time * 3);
    g.fillStyle = `rgba(255,255,255,${pulse})`;
    g.font = `bold 24px ${MONO}`;
    g.fillText(`press ENTER for ${TITLE}`, VIEW.width / 2, 566);
  }

  /** Paint the whole frame for `session` in its mode. */
  function draw(session, mouse) {
    const { world, player, gravity, run, camera } = session;
    drawBackdrop(camera, run.time);
    drawTiles(world, camera);
    drawSparks(world, camera, run.time);
    drawBody(player, gravity, camera);

    if (run.mode === MODE_PLAY) {
      drawHurt(run);
      drawAim(session, mouse);
      drawHud(g, run, player.hp);
      drawHotbar(g, run);
      if (run.note && run.noteTime > 0) {
        g.textAlign = 'center';
        g.font = `bold 20px ${MONO}`;
        g.fillStyle = `rgba(232,248,255,${Math.min(1, run.noteTime)})`;
        g.fillText(run.note, VIEW.width / 2, 96);
      }
    } else if (run.mode === MODE_TITLE) {
      drawTitle(session);
    } else if (run.mode === MODE_WON) {
      drawHud(g, run, player.hp);
      card([
        ['ALL TWELVE CORES', 64, 316, '#d9f7ff'],
        [`Time  ${formatTime(run.time)}`, 34, 380],
        [`${run.dug} blocks cut  ·  ${run.placed} placed  ·  ${run.flips} flips`, 18, 418, '#9fc4d8'],
        ['press Enter for the title', 24, 492],
        ['R  back to the title', 18, 530, '#9fc4d8'],
      ], { x: 300, y: 230, w: 680, h: 340 });
    } else if (run.mode === MODE_LOST) {
      drawHud(g, run, player.hp);
      card([
        ['THE RUN ENDS', 60, 308, '#ffcfbf'],
        [run.message || 'The fall was too far.', 24, 362, '#ffb59c'],
        [`SPARK ${run.sparks}/${SPARKS}  ·  ${formatTime(run.time)}`, 22, 404],
        ['press Enter for the title', 24, 478],
        ['R  back to the title', 18, 516, '#9fc4d8'],
      ], { x: 300, y: 222, w: 680, h: 340 });
    }
  }

  return { draw };
}
