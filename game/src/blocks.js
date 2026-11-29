// The five block kinds and what each one is: its flat colour and its lit top and shadowed foot,
// how many hits it takes to break, whether it stops the body, and whether it falls when it is cut
// loose from the rock. Air is 0, so an empty cell is falsy and a cell outside the world reads as air.

export const AIR = 0;
export const LOAM = 1;
export const SLATE = 2;
export const GLASS = 3;
export const EMBER = 4;
export const VOID = 5;

/**
 * id -> kind. `loose` blocks fall when the slate rock no longer holds them; `hits` is how many mine
 * hits take one; `placeable` is false for the voidstone rim, which is the world's frame.
 */
export const BLOCKS = [
  { name: 'air', color: null, light: null, dark: null, solid: false, loose: false, hits: 0, placeable: false },
  { name: 'loam', color: '#6d4f33', light: '#8a6440', dark: '#4b3520', solid: true, loose: true, hits: 1, placeable: true },
  { name: 'slate', color: '#586576', light: '#6f8095', dark: '#3a4453', solid: true, loose: false, hits: 3, placeable: true },
  { name: 'glass', color: '#8ecfe6', light: '#cdeef9', dark: '#5d93a8', solid: true, loose: true, hits: 1, placeable: true },
  { name: 'ember', color: '#d8622a', light: '#ffa055', dark: '#7f3313', solid: true, loose: true, hits: 2, placeable: true },
  { name: 'voidstone', color: '#15131d', light: '#2b2440', dark: '#0a0910', solid: true, loose: false, hits: Infinity, placeable: false },
];

/** The blocks a run can place, in the order keys 1 to 4 pick them. */
export const HOTBAR = [LOAM, SLATE, GLASS, EMBER];

export const isSolid = (id) => BLOCKS[id].solid;
export const isLoose = (id) => BLOCKS[id].loose;
