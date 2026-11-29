// Every tuning number of Upfall in one place: the world and where its two islands sit, the mass
// economy that pays for a flip, HP and the damage that ends a run, and the body that walks it.
// Cells are the unit of length, seconds the unit of time.

/** The fixed simulation step, in seconds. */
export const STEP = 1 / 60;
/** The drawing surface, in pixels; the canvas is scaled to the window. */
export const VIEW = { width: 1280, height: 720 };
/** One cell on screen, in pixels: the world is exactly thirty cells tall, so both islands always show. */
export const TILE = 24;

/** The world in cells. Under the lower island is the abyss: the bottom of the world is open. */
export const WORLD = { width: 118, height: 30 };
/** Row 8 is the upper island's underside (the floor when gravity is up); row 20 is the lower surface. */
export const ISLAND = { ceiling: 8, floor: 20 };
/** The columns each island reaches, inclusive. */
export const LOWER_SPAN = { from: 6, to: 111 };
export const UPPER_SPAN = { from: 14, to: 103 };
/** The slate column that joins the two islands, near the middle of the world. */
export const COLUMN = { from: 57, to: 58 };

/**
 * The twelve spark cores: six worked into the lower island's rock, six hanging in the shadow of the
 * upper island, on its underside -- those six need the field turned over to reach.
 */
export const SPARK_SPOTS = [
  [19, 22], [37, 23], [51, 24], [70, 22], [89, 23], [105, 22],
  [26, 10], [40, 9], [48, 10], [62, 11], [82, 9], [98, 10],
];

/** Mass: what a flip costs, what a place costs, what a mine pays back, and what a run starts with. */
export const START_MASS = 12;
export const FLIP_COST = 3;
export const PLACE_COST = 1;
export const MINE_REFUND = 1;
/** A mine hit and a place land this often while the button is held, in seconds. */
export const HIT_EVERY = 0.16;
export const PLACE_EVERY = 0.26;

/** The goal, the body, and what hurts it. */
export const SPARKS = 12;
export const MAX_HP = 100;
export const FALL_SAFE = 7;
export const FALL_DAMAGE = 9;
export const EMBER_DPS = 12;

/** A loose block cut free falls one cell this often, in seconds. */
export const FALL_EVERY = 0.14;

/** The body: its box, its walk, its jump and how far an arm reaches. */
export const PLAYER = { width: 0.78, height: 1.7, speed: 8.4, jump: 13.0, gravity: 33, reach: 5.2, maxFall: 26 };

/** The run's modes. */
export const MODE_TITLE = 'title';
export const MODE_PLAY = 'play';
export const MODE_WON = 'won';
export const MODE_LOST = 'lost';

export const TITLE = 'UPAFALL';
export const TAGLINE = 'Gravity is a resource. Flip it, fall up, and walk the island overhead.';
