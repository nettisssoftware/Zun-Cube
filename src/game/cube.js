import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  RoundedBoxGeometry
} from "./three.js";

const PIECES_PER_AXIS = 3;
const PIECE_SIZE = 1.05;
const PIECE_GAP = 0.02;
const PIECE_SPACING = PIECE_SIZE + PIECE_GAP;
const CENTER_ROUNDING = 0.15;
const CORNER_RADIUS = 0.04;
const ROUNDING_SEGMENTS = 6;
const PLATFORM_SURFACE_Y = 0;
const PLATFORM_CLEARANCE = 2;

export function createCube() {
  const cube = new Group();
  cube.name = "RubiksCubePrototype";

  // Las geometrías se comparten entre piezas del mismo tipo.
  const edgeGeometry = new BoxGeometry(
    PIECE_SIZE,
    PIECE_SIZE,
    PIECE_SIZE
  );
  const centerGeometry = new RoundedBoxGeometry(
    PIECE_SIZE,
    PIECE_SIZE,
    PIECE_SIZE,
    ROUNDING_SEGMENTS,
    CENTER_ROUNDING
  );
  const cornerGeometry = new RoundedBoxGeometry(
    PIECE_SIZE,
    PIECE_SIZE,
    PIECE_SIZE,
    ROUNDING_SEGMENTS,
    CORNER_RADIUS
  );

  const pieceMaterial = new MeshStandardMaterial({
    color: 0x080808,
    roughness: 0.68,
    metalness: 0.08
  });
  const edgeMaterial = new MeshStandardMaterial({
    color: 0x00ff00,
    roughness: 0.68,
    metalness: 0.08
  });
  const whiteCenterMaterial = new MeshStandardMaterial({
    color: 0xffffff,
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
        const nonCenterAxes =
          Number(x !== 1) +
          Number(y !== 1) +
          Number(z !== 1);

        let geometry = edgeGeometry;
        let pieceType = "Edge";

        if (nonCenterAxes === 1) {
          geometry = centerGeometry;
          pieceType = "Center";
        } else if (nonCenterAxes === 3) {
          geometry = cornerGeometry;
          pieceType = "Corner";
        }

        const isWhiteCenter = pieceType === "Center" &&
          x === 1 && y === 2 && z === 1;
        const isGreenUpperEdge = pieceType === "Edge" &&
          y === 2 &&
          ((x !== 1 && z === 1) || (x === 1 && z !== 1));

        const material = isWhiteCenter
          ? whiteCenterMaterial
          : isGreenUpperEdge
            ? edgeMaterial
            : pieceMaterial;
        const piece = new Mesh(geometry, material);
        piece.name = `${pieceType}_${x}_${y}_${z}`;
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
