// The block grid: two islands generated from one seed, the slate column that joins them, the twelve
// spark cores, digging and placing, and the twist's fall -- a loose block cut free of the rock drops
// one cell at a time in whichever direction gravity pulls.

import { AIR, EMBER, GLASS, LOAM, SLATE, VOID, isLoose, isSolid } from './blocks.js';
import { COLUMN, FALL_EVERY, ISLAND, LOWER_SPAN, SPARK_SPOTS, UPPER_SPAN, WORLD } from './config.js';

export function createWorld(random) {
  const w = WORLD.width;
  const h = WORLD.height;
  const cells = new Uint8Array(w * h);
  /** 1 where a solid cell is joined to the slate and voidstone rock: that is what holds the rest up. */
  const held = new Uint8Array(w * h);
  /** The lower island's surface row, per column. */
  const ground = new Int16Array(w);
  const state = { sparks: [], fallClock: 0, falls: 0 };
  let dirty = true;

  const index = (x, y) => y * w + x;
  const inside = (x, y) => x >= 0 && y >= 0 && x < w && y < h;
  const get = (x, y) => (inside(x, y) ? cells[index(x, y)] : AIR);
  const set = (x, y, id) => {
    if (!inside(x, y)) return;
    cells[index(x, y)] = id;
    dirty = true;
  };
  const solid = (x, y) => isSolid(get(x, y));

  /** The row of the lower island's surface at column x (what the body spawns on). */
  const surfaceAt = (x) => ground[Math.max(0, Math.min(w - 1, Math.round(x)))];

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function generate() {
    cells.fill(AIR);
    held.fill(0);
    state.sparks.length = 0;
    state.fallClock = 0;
    state.falls = 0;
    dirty = true;

    // The frame: voidstone walls at both edges, across the roof, and a bed under the island, so a
    // shaft dug down ends on rock instead of opening into a fall no run comes back from.
    for (let y = 0; y < h; y += 1) {
      set(0, y, VOID);
      set(w - 1, y, VOID);
    }
    for (let x = 0; x < w; x += 1) {
      set(x, 0, VOID);
      set(x, h - 3, VOID);
    }

    // The lower island: two rows of loam crust over a slate core, its surface rolling a cell every
    // few columns so the walk has ledges in it.
    ground.fill(ISLAND.floor);
    let top = ISLAND.floor;
    for (let x = LOWER_SPAN.from - 1; x <= LOWER_SPAN.to + 1; x += 1) {
      if (x > LOWER_SPAN.from && (x - LOWER_SPAN.from) % 9 === 0) {
        top = ISLAND.floor + (top === ISLAND.floor ? 1 : 0);
      }
      if (inside(x, 0)) ground[x] = top;
      // The island runs out into a keel at both ends, and its underside is a little ragged.
      const edge = Math.min(x - LOWER_SPAN.from, LOWER_SPAN.to - x);
      const keel = Math.min(ISLAND.floor + 5, top + 2 + Math.max(1, Math.min(5, edge)));
      const bottom = edge < 0 ? keel : keel - ((x * 5) % 7 === 0 ? 1 : 0);
      for (let y = top; y <= bottom; y += 1) set(x, y, y - top < 2 ? LOAM : SLATE);
    }

    // The upper island: a flat slate underside at row 8 -- the floor once gravity turns over --
    // with a rolling crust above it, tapering thin at both ends.
    let crest = ISLAND.ceiling - 5;
    for (let x = UPPER_SPAN.from - 1; x <= UPPER_SPAN.to + 1; x += 1) {
      if (random() < 0.14) crest = clamp(crest + (random() < 0.5 ? -1 : 1), ISLAND.ceiling - 6, ISLAND.ceiling - 3);
      const edge = Math.min(x - UPPER_SPAN.from, UPPER_SPAN.to - x);
      const crown = edge < 0 ? ISLAND.ceiling - 1 : Math.max(crest, ISLAND.ceiling - edge);
      for (let y = crown; y <= ISLAND.ceiling; y += 1) set(x, y, y - crown < 2 ? LOAM : SLATE);
    }

    // The column: slate from the ceiling down through the lower island's crust, two cells wide.
    for (let x = COLUMN.from; x <= COLUMN.to; x += 1) {
      for (let y = ISLAND.ceiling; y <= ISLAND.floor + 2; y += 1) set(x, y, SLATE);
    }

    // Ember: glowing pockets left in the lower core, and a few vents open on its surface.
    for (let vent = 0; vent < 5; vent += 1) {
      const x = LOWER_SPAN.from + 8 + Math.floor(random() * (LOWER_SPAN.to - LOWER_SPAN.from - 16));
      const y = surfaceAt(x);
      set(x, y, EMBER);
      if (random() < 0.6) set(x + 1, y, EMBER);
    }
    for (let vein = 0; vein < 5; vein += 1) {
      const x = LOWER_SPAN.from + 6 + Math.floor(random() * (LOWER_SPAN.to - LOWER_SPAN.from - 12));
      const y = ISLAND.floor + 3 + Math.floor(random() * 3);
      set(x, y, EMBER);
      set(x + 1, y, EMBER);
    }

    // Glass: pockets left in both cores to be cut out and built with. Nothing hangs in the gap at
    // body height, so a walk along the underside is never stopped by a pane.
    for (let pocket = 0; pocket < 5; pocket += 1) {
      const inUpper = pocket > 2;
      const span = inUpper ? UPPER_SPAN : LOWER_SPAN;
      const x = span.from + 10 + Math.floor(random() * (span.to - span.from - 20));
      const y = inUpper ? ISLAND.ceiling - 3 : ISLAND.floor + 2 + Math.floor(random() * 2);
      for (let dx = 0; dx < 2; dx += 1) {
        for (let dy = 0; dy < 2; dy += 1) if (get(x + dx, y + dy) === SLATE) set(x + dx, y + dy, GLASS);
      }
    }

    placeSparks();
    markHeld();
  }

  /**
   * The twelve cores. One worked into an island is first opened by a small pocket, so it is never
   * left buried in solid rock; the six under the upper island need no work -- they hang in the open.
   * No core ever sits in the upper island's underside, because a hole there would be a one-way drop
   * for a body that gravity pulls upward.
   */
  function placeSparks() {
    for (const [sx, sy] of SPARK_SPOTS) {
      const x = Math.max(3, Math.min(w - 4, sx + (random() < 0.5 ? 0 : random() < 0.5 ? -1 : 1)));
      // The six cores under the upper island hang in the open above the ground. The six on the lower
      // island sit in a shallow open trench: three cells wide and two deep, so a body can drop in,
      // collect the core and jump straight back out -- no capped shaft that only a staircase of placed
      // blocks can climb.
      if (sy > ISLAND.ceiling) {
        const y = surfaceAt(x) + 1;
        for (let dy = 0; dy < 2; dy += 1) {
          for (let dx = -1; dx <= 1; dx += 1) {
            const cx = x + dx;
            if (get(cx, y + dy) !== VOID) set(cx, y + dy, AIR);
          }
        }
        state.sparks.push({ x: x, y: y, taken: false, flash: 0 });
      } else {
        const y = sy;
        if (get(x, y) !== AIR) {
          for (let dy = -1; dy <= 1; dy += 1) {
            for (let dx = -1; dx <= 1; dx += 1) {
              if (get(x + dx, y + dy) !== VOID) set(x + dx, y + dy, AIR);
            }
          }
        }
        state.sparks.push({ x: x, y: y, taken: false, flash: 0 });
      }
    }
  }

  /**
   * Mark every solid cell joined to the slate and voidstone rock through solid cells: the rock holds
   * them. A loose block not in this mask has nothing holding it, so it falls.
   */
  function markHeld() {
    held.fill(0);
    const queue = [];
    for (let i = 0; i < cells.length; i += 1) {
      if (cells[i] === SLATE || cells[i] === VOID) {
        held[i] = 1;
        queue.push(i);
      }
    }
    while (queue.length > 0) {
      const i = queue.pop();
      const y = (i / w) | 0;
      const x = i - y * w;
      const spread = (nx, ny) => {
        if (!inside(nx, ny)) return;
        const j = index(nx, ny);
        if (held[j] === 0 && cells[j] !== AIR) {
          held[j] = 1;
          queue.push(j);
        }
      };
      spread(x - 1, y);
      spread(x + 1, y);
      spread(x, y - 1);
      spread(x, y + 1);
    }
    dirty = false;
  }

  /**
   * The twist. Every loose block the rock no longer holds drops one cell in the direction gravity
   * pulls, unless the cell it would enter is taken or `stop` says the body is there. Returns how many
   * blocks moved.
   */
  function settle(dt, dir, stop) {
    state.fallClock += dt;
    if (state.fallClock < FALL_EVERY) return 0;
    state.fallClock -= FALL_EVERY;
    if (dirty) markHeld();
    let moved = 0;
    for (let i = 0; i < h; i += 1) {
      // Sweep from the far end in the fall direction, so a stack of blocks falls as one.
      const y = dir === 1 ? h - 1 - i : i;
      for (let x = 1; x < w - 1; x += 1) {
        const id = get(x, y);
        if (!isLoose(id) || held[index(x, y)] === 1) continue;
        const ny = y + dir;
        if (!inside(x, ny) || get(x, ny) !== AIR) continue;
        if (stop && stop(x, ny)) continue;
        set(x, ny, id);
        set(x, y, AIR);
        moved += 1;
      }
    }
    state.falls += moved;
    return moved;
  }

  /** Break the block at a cell; returns the block that was there, or air. */
  function dig(x, y) {
    const id = get(x, y);
    if (!inside(x, y) || id === AIR || id === VOID) return AIR;
    set(x, y, AIR);
    return id;
  }

  /** Put block `id` in an empty cell; false when the cell is taken or off the grid. */
  function place(x, y, id) {
    if (!inside(x, y) || get(x, y) !== AIR) {
      return false;
    }
    set(x, y, id);
    return true;
  }

  /** The core in a cell, or null. */
  const sparkAt = (x, y) => state.sparks.find((s) => !s.taken && s.x === x && s.y === y) ?? null;

  generate();
  // The world as generated: a restart puts it back exactly, so one seed always gives one island pair.
  const initial = cells.slice();
  const initialSparks = state.sparks.map((s) => ({ x: s.x, y: s.y }));

  function restore() {
    cells.set(initial);
    state.sparks.length = 0;
    for (const s of initialSparks) state.sparks.push({ x: s.x, y: s.y, taken: false, flash: 0 });
    state.fallClock = 0;
    state.falls = 0;
    dirty = true;
  }

  return {
    state,
    restore,
    width: w,
    height: h,
    get,
    set,
    solid,
    dig,
    place,
    settle,
    generate,
    surfaceAt,
    sparkAt,
    sparkList: () => state.sparks,
  };
}
