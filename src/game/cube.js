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
const EDGE_CURVE_SEGMENTS = 16;
const EDGE_SAG = 0.18;
const PLATFORM_SURFACE_Y = 0;
const PLATFORM_CLEARANCE = 2;

function createConcaveEdgeGeometry(inwardFaces) {
  const geometry = new BoxGeometry(
    PIECE_SIZE,
    PIECE_SIZE,
    PIECE_SIZE,
    EDGE_CURVE_SEGMENTS,
    EDGE_CURVE_SEGMENTS,
    EDGE_CURVE_SEGMENTS
  );

  const positions = geometry.attributes.position;
  const halfSize = PIECE_SIZE / 2;
  const epsilon = 0.000001;

  // Cada cara seleccionada se hunde hacia el interior de la pieza.
  // El perfil tiene SAG máximo en el centro y transición suave en el perímetro.
  for (let i = 0; i < positions.count; i += 1) {
    const point = [
      positions.getX(i),
      positions.getY(i),
      positions.getZ(i)
    ];

    for (const face of inwardFaces) {
      const { axis, sign } = face;

      if (Math.abs(point[axis] - sign * halfSize) > epsilon) {
        continue;
      }

      const otherAxes = [0, 1, 2].filter((candidate) => candidate !== axis);
      const u = point[otherAxes[0]] / halfSize;
      const v = point[otherAxes[1]] / halfSize;
      const edgeProfile = Math.pow(1 - u * u, 2) *
        Math.pow(1 - v * v, 2);
      const depth = EDGE_SAG * edgeProfile;

      point[axis] -= sign * depth;
      break;
    }

    positions.setXYZ(i, point[0], point[1], point[2]);
  }

  positions.needsUpdate = true;
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();

  return geometry;
}

function getInwardCenterFaces(x, y, z) {
  const coordinates = [x, y, z];
  const inwardFaces = [];

  for (let axis = 0; axis < coordinates.length; axis += 1) {
    const coordinate = coordinates[axis];

    if (coordinate !== 1) {
      inwardFaces.push({
        axis,
        sign: coordinate === 0 ? 1 : -1
      });
    }
  }

  return inwardFaces;
}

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
        } else if (nonCenterAxes === 2) {
          geometry = createConcaveEdgeGeometry(
            getInwardCenterFaces(x, y, z)
          );
        }

        const piece = new Mesh(geometry, pieceMaterial);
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
