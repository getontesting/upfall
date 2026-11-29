// The screenshot scenes behind ?shot=start|play|build|end. Each one starts a fresh world from the
// seed and plays the real rules forward -- cutting blocks, spending mass on a flip, landing on the
// ceiling, building a ledge there -- so the same seed always gives the same frame.

import { LOAM } from './blocks.js';
import { MODE_PLAY, MODE_TITLE, MODE_WON, PLAYER, SPARKS, STEP } from './config.js';

const IDLE = { move: 0, jump: false, digDown: false, mine: false, place: false, flip: false, slot: -1, mouse: { x: 0, y: 0 } };

/** Hold the controls for `seconds` of play. */
function hold(session, seconds, controls = {}) {
  for (let t = 0; t < seconds; t += STEP) session.step(STEP, { ...IDLE, ...controls });
}

/** The column the body is in, and the row of its feet along the gravity direction. */
function stance(session) {
  const b = session.player.body;
  return {
    x: Math.floor(b.x + PLAYER.width / 2),
    dir: session.gravity.dir,
    head: Math.floor(b.y),
    foot: Math.floor(b.y + PLAYER.height),
  };
}

/**
 * Set `session` to the named scene. `start` is the title, `play` the field turned over mid-rise,
 * `build` a shelf of loam hanging off the ceiling, `end` the win screen.
 */
export function stageShot(name, session) {
  session.reset();
  const { run } = session;
  if (name !== 'play' && name !== 'build' && name !== 'end') {
    run.mode = MODE_TITLE;
    return;
  }
  run.mode = MODE_PLAY;
  hold(session, 0.5);

  if (name === 'play') {
    // Step down into the pit beside the spawn and take the core in it, then turn the field over
    // and hold the rise, so the frame is mid-air with a core already banked.
    hold(session, 0.55, { move: -1 });
    hold(session, 0.2);
    session.flip();
    hold(session, 0.68, { move: 1 });
    run.time += 37;
    run.note = 'Field flipped: -3 mass';
    run.noteTime = 1.6;
    return;
  }

  if (name === 'build') {
    // Spend a moment cutting, flip up to the ceiling, and hang a two-row shelf of loam off it.
    const at = stance(session);
    session.cut(at.x + 2, at.foot);
    session.cut(at.x + 3, at.foot);
    session.cut(at.x + 3, at.foot - 1);
    hold(session, 0.3);
    session.flip();
    hold(session, 1.35, { move: 1 });
    const high = stance(session);
    // The first air row under the ceiling is the body's own top row: a shelf placed there sits flush.
    const top = Math.max(2, Math.floor(session.player.body.y));
    for (let dx = 2; dx <= 5; dx += 1) session.place(high.x + dx, top, LOAM);
    hold(session, 0.35);
    for (let dx = 2; dx <= 5; dx += 1) session.place(high.x + dx, top + 1, LOAM);
    hold(session, 0.7);
    run.time += 64;
    return;
  }

  // The win screen, over a world half dug through.
  session.cut(stance(session).x + 2, stance(session).foot);
  hold(session, 0.5);
  run.sparks = SPARKS;
  run.time = 187;
  run.dug = 63;
  run.placed = 14;
  run.flips = 9;
  run.mass = 6;
  run.mode = MODE_WON;
}
