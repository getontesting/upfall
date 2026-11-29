// The gravity field: which way it pulls, what a flip costs out of the run's mass, and which way a
// cut-loose block drops. Pulling down is +1 (toward larger cell y); inverted is -1.

import { FLIP_COST } from './config.js';

export const DOWN = 1;
export const UP = -1;

export function createGravity() {
  const field = { dir: DOWN, flips: 0 };

  return {
    field,
    /** +1 while gravity pulls down, -1 while it pulls up. */
    get dir() {
      return field.dir;
    },
    inverted: () => field.dir === UP,
    /** One cell in the direction a loose block drops. */
    dropStep: () => field.dir,
    /** What the HUD prints: DOWN or UP. */
    label: () => (field.dir === DOWN ? 'DOWN' : 'UP'),

    /**
     * Spend the flip's mass and turn the field over. Returns 'flipped', or 'poor' when the run cannot
     * pay for it (nothing changes then).
     */
    flip(run) {
      if (run.mass < FLIP_COST) return 'poor';
      run.mass -= FLIP_COST;
      field.dir = -field.dir;
      field.flips += 1;
      return 'flipped';
    },

    /**
     * At mass 0 the field snaps back to normal -- no free flip is granted -- and the body drops.
     * Returns true when it snapped this step.
     */
    enforce(run) {
      if (run.mass <= 0 && field.dir === UP) {
        run.mass = 0;
        field.dir = DOWN;
        return true;
      }
      return false;
    },

    reset() {
      field.dir = DOWN;
      field.flips = 0;
    },
  };
}
