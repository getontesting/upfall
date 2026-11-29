// Keyboard and mouse. A and D walk, W jumps, S digs at the feet, the left button mines the aimed
// cell, the right button places, V flips gravity, 1 to 4 pick the block. One-shot presses (start,
// flip, restart) are queued as bit flags and taken once a frame by the loop.

export const ACTION_CONFIRM = 1;
export const ACTION_FLIP = 2;
export const ACTION_RESTART = 4;

export function createInput(canvas, view) {
  const held = new Set();
  const mouse = { x: view.width / 2, y: view.height / 2, left: false, right: false };
  let actions = 0;
  let slot = -1;

  window.addEventListener('keydown', (event) => {
    const fresh = !event.repeat;
    if (fresh && (event.code === 'Enter' || event.code === 'Space')) actions |= ACTION_CONFIRM;
    if (fresh && event.code === 'KeyV') actions |= ACTION_FLIP;
    if (fresh && event.code === 'KeyR') actions |= ACTION_RESTART;
    if (/^Digit[1-4]$/.test(event.code)) slot = Number(event.code.slice(5)) - 1;
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => held.delete(event.code));
  window.addEventListener('blur', () => {
    held.clear();
    mouse.left = false;
    mouse.right = false;
  });

  const aim = (event) => {
    const box = canvas.getBoundingClientRect();
    mouse.x = ((event.clientX - box.left) / box.width) * view.width;
    mouse.y = ((event.clientY - box.top) / box.height) * view.height;
  };

  canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerdown', (event) => {
    aim(event);
    if (event.button === 0) mouse.left = true;
    if (event.button === 2) mouse.right = true;
    actions |= ACTION_CONFIRM;
  });
  window.addEventListener('pointerup', (event) => {
    if (event.button === 0) mouse.left = false;
    if (event.button === 2) mouse.right = false;
  });

  return {
    mouse,
    /** -1, 0 or 1: the walk this step. */
    move() {
      const left = held.has('KeyA') || held.has('ArrowLeft');
      const right = held.has('KeyD') || held.has('ArrowRight');
      return (right ? 1 : 0) - (left ? 1 : 0);
    },
    jump: () => held.has('KeyW') || held.has('Space'),
    digDown: () => held.has('KeyS'),
    takeSlot() {
      const taken = slot;
      slot = -1;
      return taken;
    },
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
  };
}
