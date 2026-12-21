import {
  BoxGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial
} from "./three.js";

const PIECES_PER_AXIS = 3;
const PIECE_SIZE = 1.05;
const PIECE_GAP = 0.02;
const PIECE_SPACING = PIECE_SIZE + PIECE_GAP;

const PLATFORM_SURFACE_Y = 0;
const PLATFORM_CLEARANCE = 2;

const PURE_WHITE = 0xffffff;

function createPieceMaterial() {
  return new MeshPhysicalMaterial({
    color: PURE_WHITE,
    roughness: 0.58,
    metalness: 0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.42
  });
}

function getPieceType(x, y, z) {
  const offCenterAxes =
    Number(x !== 1) +
    Number(y !== 1) +
    Number(z !== 1);

  if (offCenterAxes === 0) return "Core";
  if (offCenterAxes === 1) return "Center";
  if (offCenterAxes === 2) return "Edge";
  return "Corner";
}

export function createCube() {
  const cube = new Group();
  cube.name = "ZunCube";

  const pieceMaterial = createPieceMaterial();

  const totalSize =
    PIECES_PER_AXIS * PIECE_SIZE +
    (PIECES_PER_AXIS - 1) * PIECE_GAP;

  const cubeCenterY = PLATFORM_SURFACE_Y + PLATFORM_CLEARANCE + totalSize / 2;
  cube.position.set(0, cubeCenterY, 0);

  const firstOffset = -((PIECES_PER_AXIS - 1) * PIECE_SPACING) / 2;

  for (let x = 0; x < PIECES_PER_AXIS; x += 1) {
    for (let y = 0; y < PIECES_PER_AXIS; y += 1) {
      for (let z = 0; z < PIECES_PER_AXIS; z += 1) {
        const pieceType = getPieceType(x, y, z);
        const gridPosition = { x, y, z };

        const geometry = new BoxGeometry(PIECE_SIZE, PIECE_SIZE, PIECE_SIZE);
        const piece = new Mesh(geometry, pieceMaterial);

        piece.name = `${pieceType}_${x}_${y}_${z}`;
        piece.position.set(
          firstOffset + x * PIECE_SPACING,
          firstOffset + y * PIECE_SPACING,
          firstOffset + z * PIECE_SPACING
        );

        piece.userData = {
          pieceType,
          gridPosition,
          dimensions: {
            width: PIECE_SIZE,
            height: PIECE_SIZE,
            depth: PIECE_SIZE
          },
          gap: PIECE_GAP
        };

        cube.add(piece);
      }
    }
  }

  cube.userData = {
    pieceCount: cube.children.length,
    pieceSize: PIECE_SIZE,
    pieceGap: PIECE_GAP,
    pieceSpacing: PIECE_SPACING,
    totalSize,
    materialColor: PURE_WHITE
  };

  return cube;
}