import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial
} from "./three.js";

const PIECES_PER_AXIS = 3;
const PIECE_SIZE = 1.05;
const PIECE_GAP = 0.02;
const PIECE_SPACING = PIECE_SIZE + PIECE_GAP;
const PLATFORM_SURFACE_Y = 0;
const PLATFORM_CLEARANCE = 2;

export function createCube() {
  const cube = new Group();
  cube.name = "RubiksCubePrototype";

  const pieceGeometry = new BoxGeometry(
    PIECE_SIZE,
    PIECE_SIZE,
    PIECE_SIZE
  );
  const pieceMaterial = new MeshStandardMaterial({
    color: 0x080808,
    roughness: 0.68,
    metalness: 0.08
  });

  // El grupo se centra horizontalmente y se eleva para dejar 2 unidades
  // libres entre la plataforma y la cara inferior del cubo.
  const totalSize =
    PIECES_PER_AXIS * PIECE_SIZE +
    (PIECES_PER_AXIS - 1) * PIECE_GAP;
  const cubeCenterY = PLATFORM_SURFACE_Y + PLATFORM_CLEARANCE + totalSize / 2;

  cube.position.set(0, cubeCenterY, 0);

  const firstOffset = -((PIECES_PER_AXIS - 1) * PIECE_SPACING) / 2;

  for (let x = 0; x < PIECES_PER_AXIS; x += 1) {
    for (let y = 0; y < PIECES_PER_AXIS; y += 1) {
      for (let z = 0; z < PIECES_PER_AXIS; z += 1) {
        const piece = new Mesh(pieceGeometry, pieceMaterial);
        piece.name = `Piece_${x}_${y}_${z}`;
        piece.position.set(
          firstOffset + x * PIECE_SPACING,
          firstOffset + y * PIECE_SPACING,
          firstOffset + z * PIECE_SPACING
        );
        cube.add(piece);
      }
    }
  }

  return cube;
}
