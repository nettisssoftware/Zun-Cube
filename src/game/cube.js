import {
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  RoundedBoxGeometry,
  Shape
} from "./three.js";

const PIECES_PER_AXIS = 3;
const PIECE_SIZE = 1.05;
const PIECE_GAP = 0.02;
const PIECE_SPACING = PIECE_SIZE + PIECE_GAP;
const CENTER_ROUNDING = 0.15;
const CORNER_RADIUS = 0.04;
const ROUNDING_SEGMENTS = 6;
const EDGE_CURVE_SEGMENTS = 24;
const EDGE_SAG = 0.18;
const PLATFORM_SURFACE_Y = 0;
const PLATFORM_CLEARANCE = 2;

function createConcaveEdgeGeometry(coordinates) {
  const halfSize = PIECE_SIZE / 2;
  const [firstAxis, secondAxis] = coordinates
    .map((coordinate, axis) => coordinate !== 1 ? axis : -1)
    .filter((axis) => axis !== -1);
  const depthAxis = [0, 1, 2].find(
    (axis) => axis !== firstAxis && axis !== secondAxis
  );

  // La concavidad mira desde cada pieza de arista hacia su centro vecino.
  const firstInwardSign = coordinates[firstAxis] === 0 ? 1 : -1;
  const secondInwardSign = coordinates[secondAxis] === 0 ? 1 : -1;

  const shape = new Shape();
  shape.moveTo(-halfSize, -halfSize);

  // Lado inferior del perfil 2D.
  if (secondInwardSign === -1) {
    shape.quadraticCurveTo(
      0, -halfSize + EDGE_SAG * 2,
      halfSize, -halfSize
    );
  } else {
    shape.lineTo(halfSize, -halfSize);
  }

  // Lado derecho.
  if (firstInwardSign === 1) {
    shape.quadraticCurveTo(
      halfSize - EDGE_SAG * 2, 0,
      halfSize, halfSize
    );
  } else {
    shape.lineTo(halfSize, halfSize);
  }

  // Lado superior.
  if (secondInwardSign === 1) {
    shape.quadraticCurveTo(
      0, halfSize - EDGE_SAG * 2,
      -halfSize, halfSize
    );
  } else {
    shape.lineTo(-halfSize, halfSize);
  }

  // Lado izquierdo.
  if (firstInwardSign === -1) {
    shape.quadraticCurveTo(
      -halfSize + EDGE_SAG * 2, 0,
      -halfSize, -halfSize
    );
  } else {
    shape.lineTo(-halfSize, -halfSize);
  }

  const geometry = new ExtrudeGeometry(shape, {
    depth: PIECE_SIZE,
    bevelEnabled: false,
    curveSegments: EDGE_CURVE_SEGMENTS
  });
  geometry.translate(0, 0, -halfSize);

  // Reubica el perfil y su profundidad en los ejes reales de esta arista.
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i += 1) {
    const localX = positions.getX(i);
    const localY = positions.getY(i);
    const localZ = positions.getZ(i);
    const point = [0, 0, 0];

    point[firstAxis] = localX;
    point[secondAxis] = localY;
    point[depthAxis] = localZ;
    positions.setXYZ(i, point[0], point[1], point[2]);
  }

  // Algunas permutaciones de ejes invierten la orientación de los triángulos.
  const axisOrder = [firstAxis, secondAxis, depthAxis];
  const inversions = Number(axisOrder[0] > axisOrder[1]) +
    Number(axisOrder[0] > axisOrder[2]) +
    Number(axisOrder[1] > axisOrder[2]);

  if (inversions % 2 === 1 && geometry.index) {
    const index = geometry.index;
    for (let i = 0; i < index.count; i += 3) {
      const second = index.getX(i + 1);
      const third = index.getX(i + 2);
      index.setX(i + 1, third);
      index.setX(i + 2, second);
    }
    index.needsUpdate = true;
  }

  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createCube() {
  const cube = new Group();
  cube.name = "RubiksCubePrototype";

  const centerGeometry = new RoundedBoxGeometry(
    PIECE_SIZE, PIECE_SIZE, PIECE_SIZE, ROUNDING_SEGMENTS, CENTER_ROUNDING
  );
  const cornerGeometry = new RoundedBoxGeometry(
    PIECE_SIZE, PIECE_SIZE, PIECE_SIZE, ROUNDING_SEGMENTS, CORNER_RADIUS
  );

  const pieceMaterial = new MeshStandardMaterial({
    color: 0x080808,
    roughness: 0.68,
    metalness: 0.08
  });

  const totalSize = PIECES_PER_AXIS * PIECE_SIZE + (PIECES_PER_AXIS - 1) * PIECE_GAP;
  const cubeCenterY = PLATFORM_SURFACE_Y + PLATFORM_CLEARANCE + totalSize / 2;
  cube.position.set(0, cubeCenterY, 0);

  const firstOffset = -((PIECES_PER_AXIS - 1) * PIECE_SPACING) / 2;

  for (let x = 0; x < PIECES_PER_AXIS; x += 1) {
    for (let y = 0; y < PIECES_PER_AXIS; y += 1) {
      for (let z = 0; z < PIECES_PER_AXIS; z += 1) {
        const coordinates = [x, y, z];
        const nonCenterAxes = coordinates.filter(
          (coordinate) => coordinate !== 1
        ).length;

        let geometry;
        let pieceType;

        if (nonCenterAxes === 1) {
          geometry = centerGeometry;
          pieceType = "Center";
        } else if (nonCenterAxes === 3) {
          geometry = cornerGeometry;
          pieceType = "Corner";
        } else {
          geometry = createConcaveEdgeGeometry(coordinates);
          pieceType = "Edge";
        }

        const piece = new Mesh(geometry, pieceMaterial);
        piece.name = pieceType + "_" + x + "_" + y + "_" + z;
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
