/**
 * Paleta oficial de Zun-Cube.
 * Orientación BOY:
 * U = blanco, D = amarillo, R = rojo,
 * L = naranja, F = verde, B = azul.
 */
export const CUBE_PALETTE = Object.freeze({
  WHITE: 0xffffff,
  YELLOW: 0xffd500,
  RED: 0xc41e3a,
  ORANGE: 0xff5800,
  GREEN: 0x009b48,
  BLUE: 0x0051ba
});

export const FACE_COLORS = Object.freeze({
  right: CUBE_PALETTE.RED,
  left: CUBE_PALETTE.ORANGE,
  up: CUBE_PALETTE.WHITE,
  down: CUBE_PALETTE.YELLOW,
  front: CUBE_PALETTE.GREEN,
  back: CUBE_PALETTE.BLUE
});
