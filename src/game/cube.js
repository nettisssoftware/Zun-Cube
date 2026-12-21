import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  RoundedBoxGeometry,
  Shape,
  ShapeGeometry
} from "./three.js";

const PIECES_PER_AXIS = 3;
const PIECE_SIZE = 1.05;
const PIECE_GAP = 0.02;
const PIECE_SPACING = PIECE_SIZE + PIECE_GAP;
const CENTER_ROUNDING = 0.15;
const CORNER_RADIUS = 0.04;
const ROUNDING_SEGMENTS = 6;
const INNER_EDGE_RADIUS = 0.15;
const INNER_EDGE_SEGMENTS = 8;
const PLATFORM_SURFACE_Y = 0;
const PLATFORM_CLEARANCE = 2;

function createRoundedFaceGeometry() {
  const half = PIECE_SIZE / 2;
  const radius = INNER_EDGE_RADIUS;
  const shape = new Shape();

  shape.moveTo(-half + radius, -half);
  shape.lineTo(half - radius, -half);
  shape.quadraticCurveTo(half, -half, half, -half + radius);
  shape.lineTo(half, half - radius);
  shape.quadraticCurveTo(half, half, half - radius, half);
  shape.lineTo(-half + radius, half);
  shape.quadraticCurveTo(-half, half, -half, half - radius);
  shape.lineTo(-half, -half + radius);
  shape.quadraticCurveTo(-half, -half, -half + radius, -half);

  return new ShapeGeometry(shape, INNER_EDGE_SEGMENTS);
}

export function createCube() {
  const cube = new Group();
  cube.name = "RubiksCubePrototype";

  const edgeGeometry = new BoxGeometry(
    PIECE_SIZE,
    PIECE_SIZE,
    PIECE_SIZE
  );
  const innerFaceGeometry = createRoundedFaceGeometry();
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
  const hiddenFaceMaterial = new MeshStandardMaterial({
    color: 0x00ff00,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const whiteCenterMaterial = new MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.68,
    metalness: 0.08
  });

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

        const piece = new Mesh(
          geometry,
          isGreenUpperEdge ? [
            edgeMaterial,
            edgeMaterial,
            edgeMaterial,
            edgeMaterial,
            edgeMaterial,
            edgeMaterial
          ] : pieceMaterial
        );

        if (isGreenUpperEdge) {
          const half = PIECE_SIZE / 2;
          const face = new Mesh(innerFaceGeometry, edgeMaterial);
          face.position.z = half + 0.0005;

          if (x === 0) {
            piece.material[0] = hiddenFaceMaterial;
            face.rotation.y = Math.PI / 2;
            face.position.set(half + 0.0005, 0, 0);
          } else if (x === 2) {
            piece.material[1] = hiddenFaceMaterial;
            face.rotation.y = -Math.PI / 2;
            face.position.set(-half - 0.0005, 0, 0);
          } else if (z === 0) {
            piece.material[4] = hiddenFaceMaterial;
            face.position.set(0, 0, half + 0.0005);
          } else if (z === 2) {
            piece.material[5] = hiddenFaceMaterial;
            face.rotation.y = Math.PI;
            face.position.set(0, 0, -half - 0.0005);
          }

          piece.add(face);
        }

        if (!isGreenUpperEdge) {
          piece.material = isWhiteCenter ? whiteCenterMaterial : pieceMaterial;
        }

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
