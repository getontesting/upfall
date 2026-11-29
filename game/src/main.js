// Boot and the one loop: a run is a world, a body, the gravity field and the counters. The loop takes
// the input once a frame, advances the run in fixed 1/60 s steps and paints what is there. The modes
// are the title, play, the win screen and the fall screen, and only the loop changes between them.
//
// ?seed=N fixes the world. ?shot=start|play|build|end (with &seed=N) stages that scene instead of
// running the loop, paints it and sets window.__shotReady for a screenshot.

import { HOTBAR } from './blocks.js';
import {
  FLIP_COST, HIT_EVERY, MODE_LOST, MODE_PLAY, MODE_TITLE, MODE_WON, PLACE_EVERY, PLAYER, SPARKS, START_MASS, STEP, TILE, VIEW,
} from './config.js';
import { createGravity } from './gravity.js';
import { ACTION_CONFIRM, ACTION_FLIP, ACTION_RESTART, createInput } from './input.js';
import { createPlayer } from './player.js';
import { createRandom } from './random.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

export function createSession(random) {
  const world = createWorld(random);
  const gravity = createGravity();
  const player = createPlayer(world, gravity);
  const camera = { x: 0, y: 0 };
  const run = {
    mode: MODE_TITLE, time: 0, sparks: 0, mass: START_MASS, slot: 0,
    dug: 0, placed: 0, flips: 0, gravity: 'DOWN', message: '', note: '', noteTime: 0, hurt: 0, hintFlip: false,
  };
  let hitClock = 0;
  let placeClock = 0;

  /** Ease the camera toward the body, kept inside the world. */
  function follow(rate) {
    const b = player.body;
    const tx = (b.x + PLAYER.width / 2) * TILE - VIEW.width / 2;
    const ty = (b.y + PLAYER.height / 2) * TILE - VIEW.height / 2;
    camera.x += (tx - camera.x) * rate;
    camera.y += (ty - camera.y) * rate;
    camera.x = Math.max(0, Math.min(world.width * TILE - VIEW.width, camera.x));
    camera.y = Math.max(0, Math.min(world.height * TILE - VIEW.height, camera.y));
  }

  /** The cell under a point of the screen. */
  const cellAt = (px, py) => ({ x: Math.floor((px + camera.x) / TILE), y: Math.floor((py + camera.y) / TILE) });

  function reset() {
    world.restore();
    gravity.reset();
    player.reset();
    player.spawn(22);
    Object.assign(run, {
      mode: MODE_TITLE, time: 0, sparks: 0, mass: START_MASS, slot: 0,
      dug: 0, placed: 0, flips: 0, gravity: 'DOWN', message: '', note: '', noteTime: 0, hurt: 0, hintFlip: false,
    });
    camera.x = 0;
    camera.y = 0;
    hitClock = 0;
    placeClock = 0;
    follow(1);
  }

  function note(text, seconds = 1.8) {
    run.note = text;
    run.noteTime = seconds;
  }

  /** Touching a core takes it: the cell flashes and the counter goes up. */
  function collect(dt) {
    const b = player.body;
    for (const s of world.sparkList()) {
      if (s.taken) {
        s.flash = Math.max(0, s.flash - dt);
        continue;
      }
      if (s.x + 1 > b.x && s.x < b.x + PLAYER.width && s.y + 1 > b.y && s.y < b.y + PLAYER.height) {
        s.taken = true;
        s.flash = 0.45;
        run.sparks += 1;
        note(run.sparks === SPARKS ? 'The last core!' : `Core ${run.sparks} of ${SPARKS}`, 1.2);
      }
    }
  }

  /** One hit of the mine on a cell, honouring the hit clock. */
  function mineCell(cx, cy) {
    if (hitClock > 0) return null;
    hitClock = HIT_EVERY;
    return player.hit(cx, cy, run);
  }

  function placeCell(cx, cy) {
    if (placeClock > 0 || !player.build(cx, cy, run, HOTBAR[run.slot])) return false;
    placeClock = PLACE_EVERY;
    return true;
  }

  /** How many cells the feet are below the island's generated surface: a hole deeper than a jump. */
  function feetBelowGround() {
    const b = player.body;
    const cx = Math.floor(b.x + PLAYER.width / 2);
    return Math.floor(b.y + PLAYER.height + 0.02) - world.surfaceAt(cx);
  }

  /** One step of play. */
  function step(dt, controls) {
    if (run.mode !== MODE_PLAY) return;
    run.time += dt;
    hitClock -= dt;
    placeClock -= dt;
    if (run.noteTime > 0) run.noteTime -= dt;
    if (run.hurt > 0) run.hurt = Math.max(0, run.hurt - dt);

    // A body in a hole deeper than its jump, holding jump, is stuck: the field is the way out, and
    // the run says so once. A flip is only offered when its mass is there to pay for it.
    if (!run.hintFlip && gravity.dir === 1 && controls.jump && player.body.onGround
      && run.mass >= FLIP_COST && feetBelowGround() >= 3) {
      run.hintFlip = true;
      note('Trapped? V flips gravity and lifts you out', 3);
    }

    // Every point HP lost -- a landing or an ember burn -- flashes the frame red for a moment.
    const hpBefore = player.hp;
    player.update(dt, controls.move, controls.jump);
    if (player.hp < hpBefore) run.hurt = 0.45;

    if (controls.flip) {
      if (gravity.flip(run) === 'poor') note('Not enough mass to flip', 1.4);
      else note('Field flipped: -3 mass', 1.2);
      run.flips = gravity.field.flips;
    }
    if (gravity.enforce(run)) note('Mass gone: gravity snaps back down', 2);
    if (controls.slot >= 0) run.slot = controls.slot;

    const cell = cellAt(controls.mouse.x, controls.mouse.y);
    if (controls.mine) mineCell(cell.x, cell.y);
    if (controls.digDown) {
      const foot = player.footCell();
      mineCell(foot.x, foot.y);
    }
    if (controls.place) placeCell(cell.x, cell.y);

    world.settle(dt, gravity.dir, player.occupies);
    collect(dt);
    run.gravity = gravity.label();
    follow(0.16);

    if (run.sparks >= SPARKS) {
      run.mode = MODE_WON;
      return;
    }
    if (player.hp <= 0) {
      player.hp = 0;
      run.message = player.cause === 'ember' ? 'Burned out in an ember vein.' : 'The fall was too far.';
      run.mode = MODE_LOST;
    }
  }

  reset();
  return {
    world, player, gravity, camera, run,
    reset, step, follow, cellAt, note,
    flip: () => gravity.flip(run),
    mine: (cx, cy) => player.hit(cx, cy, run),
    place: (cx, cy, id) => {
      const ok = player.build(cx, cy, run, id);
      return ok;
    },
    /** Stage helper: hammer one cell until it breaks. */
    cut: (cx, cy, limit = 6) => {
      for (let i = 0; i < limit; i += 1) if (player.hit(cx, cy, run).kind === 2) return true;
      return false;
    },
  };
}

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const session = createSession(createRandom(seed));
const renderer = createRenderer(canvas);

function runShot(name) {
  const mouse = { x: VIEW.width / 2 + 96, y: VIEW.height / 2 - 24 };
  stageShot(name, session);
  // Paint once straight away (so a headless screenshot always finds a frame) and again next frame.
  renderer.draw(session, mouse);
  window.__shotReady = true;
  requestAnimationFrame(() => renderer.draw(session, mouse));
}

function runGame() {
  const input = createInput(canvas, VIEW);
  let accumulator = 0;
  let last = performance.now();

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    const actions = input.takeActions();
    const mode = session.run.mode;

    if (actions & ACTION_RESTART) session.reset();
    else if (actions & ACTION_CONFIRM) {
      if (mode === MODE_TITLE) {
        session.reset();
        session.run.mode = MODE_PLAY;
      } else if (mode === MODE_WON || mode === MODE_LOST) session.reset();
    }

    let flip = (actions & ACTION_FLIP) !== 0;
    const slot = input.takeSlot();
    while (accumulator >= STEP) {
      session.step(STEP, {
        move: input.move(),
        jump: input.jump(),
        digDown: input.digDown(),
        mine: input.mouse.left,
        place: input.mouse.right,
        flip,
        slot,
        mouse: input.mouse,
      });
      flip = false;
      accumulator -= STEP;
    }
    renderer.draw(session, input.mouse);
  }

  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
