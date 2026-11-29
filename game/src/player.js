// The body: a box that walks, jumps and falls the way the gravity field pulls, takes fall damage on
// a normal-gravity landing and burns in ember, and does the mining (a block takes its hits) and the
// placing (one mass a block) at the cell the mouse aims at.

import { AIR, BLOCKS, EMBER, VOID, isSolid } from './blocks.js';
import { EMBER_DPS, FALL_DAMAGE, FALL_SAFE, MAX_HP, MINE_REFUND, PLACE_COST, PLAYER } from './config.js';

/** What one mine hit did. */
export const HIT_NONE = 0;
export const HIT_CHIP = 1;
export const HIT_BROKE = 2;

export function createPlayer(world, gravity) {
  const body = { x: 0, y: 0, vx: 0, vy: 0, onGround: false, facing: 1 };
  const aim = { x: -1, y: -1, hits: 0 };
  /** Where the body was when it last left the ground: the top of the drop it is in. */
  let fallFrom = 0;

  /** Stand the body on the lower island's surface at column x. */
  function spawn(x) {
    body.x = x + 0.5 - PLAYER.width / 2;
    body.y = world.surfaceAt(x) - PLAYER.height - 0.001;
    body.vx = 0;
    body.vy = 0;
    body.onGround = true;
    body.facing = 1;
    fallFrom = body.y;
    aim.x = -1;
    aim.hits = 0;
  }

  function blocked(x, y) {
    const x0 = Math.floor(x);
    const x1 = Math.floor(x + PLAYER.width - 1e-4);
    const y0 = Math.floor(y);
    const y1 = Math.floor(y + PLAYER.height - 1e-4);
    for (let cy = y0; cy <= y1; cy += 1) {
      for (let cx = x0; cx <= x1; cx += 1) if (isSolid(world.get(cx, cy))) return true;
    }
    return false;
  }

  /** Whether a cell is within reach of the middle of the body. */
  function reaches(cx, cy) {
    const mx = body.x + PLAYER.width / 2;
    const my = body.y + PLAYER.height / 2;
    return Math.hypot(cx + 0.5 - mx, cy + 0.5 - my) <= PLAYER.reach;
  }

  /** Whether a cell overlaps the body: no placing a block inside yourself. */
  function overlaps(cx, cy) {
    return cx + 1 > body.x && cx < body.x + PLAYER.width && cy + 1 > body.y && cy < body.y + PLAYER.height;
  }

  /** The run step: walk and jump, fall the way the field pulls, and take what landing and ember cost. */
  function update(dt, move, jump) {
    const dir = gravity.dir;
    const wasGround = body.onGround;
    body.vx = move * PLAYER.speed;
    if (move !== 0) body.facing = move;
    if (jump && body.onGround) {
      body.vy = -PLAYER.jump * dir;
      body.onGround = false;
      fallFrom = body.y;
    }
    body.vy = Math.max(-PLAYER.maxFall, Math.min(PLAYER.maxFall, body.vy + PLAYER.gravity * dir * dt));

    const nx = body.x + body.vx * dt;
    if (!blocked(nx, body.y)) {
      body.x = nx;
    } else {
      // A one-cell ledge is a step, not a wall: lift the body over it and walk on.
      let stepped = false;
      if (body.onGround) {
        for (let lift = 0.1; lift <= 1.001 && !stepped; lift += 0.1) {
          const ny = body.y - dir * lift;
          if (!blocked(body.x, ny) && !blocked(nx, ny)) {
            body.y = ny;
            body.x = nx;
            stepped = true;
          }
        }
      }
      if (!stepped) body.vx = 0;
    }

    const ny = body.y + body.vy * dt;
    const falling = body.vy * dir > 0;
    if (!blocked(body.x, ny)) {
      body.y = ny;
      if (falling) body.onGround = false;
    } else {
      body.y = body.vy > 0 ? Math.floor(ny + PLAYER.height) - PLAYER.height - 0.001 : Math.ceil(ny);
      body.vy = 0;
      body.onGround = falling;
    }

    if (!body.onGround) {
      if (wasGround) fallFrom = body.y;
    } else if (!wasGround) {
      // A landing. Only a normal-gravity drop hurts, by what it fell past the safe seven cells.
      const drop = Math.floor(body.y - fallFrom);
      if (dir === 1 && drop > FALL_SAFE) {
        player.hp = Math.max(0, player.hp - (drop - FALL_SAFE) * FALL_DAMAGE);
        player.cause = 'fall';
      }
      fallFrom = body.y;
    }

    if (blocked(body.x, body.y)) {
      // A block landed around the body: slide out of it rather than stay stuck in the rock.
      for (let push = 0.1; push <= 1.4; push += 0.1) {
        if (!blocked(body.x, body.y - push)) {
          body.y -= push;
          break;
        }
        if (!blocked(body.x, body.y + push)) {
          body.y += push;
          break;
        }
      }
    }

    if (inEmber()) {
      // Ember burns at EMBER_DPS a second, banked until a whole point is owed: HP stays an integer.
      player.burn += EMBER_DPS * dt;
      const whole = Math.floor(player.burn);
      if (whole > 0) {
        player.burn -= whole;
        player.hp = Math.max(0, player.hp - whole);
      }
      player.cause = 'ember';
    }
  }

  /**
   * Whether ember is under the body: the cells it overlaps, and -- since the feet rest on a block's
   * face, not inside it -- the cell just past the feet in the gravity direction.
   */
  function inEmber() {
    const x0 = Math.floor(body.x);
    const x1 = Math.floor(body.x + PLAYER.width - 1e-4);
    const y0 = Math.floor(body.y);
    const y1 = Math.floor(body.y + PLAYER.height - 1e-4);
    const foot = gravity.dir === 1 ? Math.floor(body.y + PLAYER.height + 0.25) : Math.floor(body.y - 0.25);
    for (let cx = x0; cx <= x1; cx += 1) {
      if (world.get(cx, foot) === EMBER) return true;
      for (let cy = y0; cy <= y1; cy += 1) if (world.get(cx, cy) === EMBER) return true;
    }
    return false;
  }

  /**
   * One mine hit at a cell. A block takes as many hits as its kind says; the last one breaks it and
   * pays its mass back. Returns { kind, id, done, need }.
   */
  function hit(cx, cy, run) {
    const id = world.get(cx, cy);
    if (id === AIR) {
      aim.hits = 0;
      return { kind: HIT_NONE, id, done: 0, need: 0 };
    }
    if (id === VOID || !reaches(cx, cy)) return { kind: HIT_NONE, id, done: 0, need: BLOCKS[id].hits };
    if (aim.x !== cx || aim.y !== cy) {
      aim.x = cx;
      aim.y = cy;
      aim.hits = 0;
    }
    aim.hits += 1;
    const need = BLOCKS[id].hits;
    if (aim.hits < need) return { kind: HIT_CHIP, id, done: aim.hits, need };
    aim.hits = 0;
    world.dig(cx, cy);
    run.mass += MINE_REFUND;
    run.dug += 1;
    return { kind: HIT_BROKE, id, done: need, need };
  }

  /** Place block `id` at a cell, one mass a block. False when nothing could be placed. */
  function build(cx, cy, run, id) {
    if (!BLOCKS[id].placeable || run.mass < PLACE_COST) return false;
    if (!reaches(cx, cy) || overlaps(cx, cy)) return false;
    if (!world.place(cx, cy, id)) return false;
    run.mass -= PLACE_COST;
    run.placed += 1;
    return true;
  }

  /**
   * The cell just past the feet in the gravity direction: what S digs. The body rests a hair short
   * of the block face, so the cell is found by stepping 2/100 of a cell on, not by flooring the feet.
   */
  function footCell() {
    const dir = gravity.dir;
    const x = Math.floor(body.x + PLAYER.width / 2);
    const y = dir === 1 ? Math.floor(body.y + PLAYER.height + 0.02) : Math.floor(body.y - 0.02);
    return { x, y };
  }

  /** Whether the body overlaps a cell: where a falling block may not drop. */
  const occupies = (cx, cy) => overlaps(cx, cy);

  const player = {
    body,
    occupies,
    hp: MAX_HP,
    /** Fraction of the next ember hit already banked. */
    burn: 0,
    cause: 'fall',
    spawn,
    update,
    reaches,
    overlaps,
    hit,
    build,
    footCell,
    aim,
    reset() {
      this.hp = MAX_HP;
      this.burn = 0;
      this.cause = 'fall';
    },
  };
  return player;
}
