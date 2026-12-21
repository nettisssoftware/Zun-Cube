import {
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  RoundedBoxGeometry,
  Shape
} from "./three.js";
import { Brush, Evaluator, SUBTRACTION, SphereGeometry } from "./three.js";

const PIECES_PER_AXIS = 3;
const PIECE_SIZE = 1.05;
const PIECE_GAP = 0.02;
const PIECE_SPACING = PIECE_SIZE + PIECE_GAP;

const ROUNDING_SEGMENTS = 8;
const CENTER_RADIUS = 0.15;
const EDGE_RADIUS = 0.025;
const CORNER_RADIUS = 0.045;
const CORE_RADIUS = 0.12;
const EDGE_CONCAVITY_RADIUS = 0.18;
const EDGE_CONCAVITY_SEGMENTS = 32;
const EDGE_CONCAVITY_INSET = 0.035;

const PLATFORM_SURFACE_Y = 0;
const PLATFORM_CLEARANCE = 2;

const PURE_WHITE = 0xffffff;

/**
 * Material físico base. El color permanece blanco puro; el aspecto visual
 * se controla mediante roughness, metalness y clearcoat, no alterando el color.
 */
function createPieceMaterial() {
  return new MeshPhysicalMaterial({
    color: PURE_WHITE,
    roughness: 0.58,
    metalness: 0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.42
  });
}

/**
 * Crea una geometría de pieza con sus propias dimensiones y redondeo.
 * Cada pieza recibe una geometría independiente para permitir modificaciones
 * geométricas posteriores sin afectar a las demás.
 */
function createRoundedPieceGeometry(radius) {
  const geometry = new RoundedBoxGeometry(
    PIECE_SIZE,
    PIECE_SIZE,
    PIECE_SIZE,
    ROUNDING_SEGMENTS,
    radius
  );

  geometry.computeVertexNormals();
  geometry.userData.baseSize = {
    x: PIECE_SIZE,
    y: PIECE_SIZE,
    z: PIECE_SIZE
  };

  return geometry;
}

/**
 * Genera las dos concavidades volumétricas de una arista mediante CSG.
 *
 * Cada sustracción utiliza una esfera de radio 0.18 situada en uno de los
 * dos vértices interiores de la pieza. La esfera elimina material real:
 * el resultado no depende de texturas ni de superficies superpuestas.
 *
 * El eje central de la posición de rejilla identifica la longitud de la
 * arista. Los otros dos ejes determinan la dirección hacia los centros.
 */
function createEdgePieceGeometry(gridPosition, material) {
  const axes = ["x", "y", "z"];
  const edgeAxis = axes.find(axis => gridPosition[axis] === 1);

  if (!edgeAxis) {
    throw new Error("Una arista debe tener exactamente un eje central.");
  }

  const inwardSigns = {
    x: gridPosition.x === 0 ? 1 : gridPosition.x === 2 ? -1 : 0,
    y: gridPosition.y === 0 ? 1 : gridPosition.y === 2 ? -1 : 0,
    z: gridPosition.z === 0 ? 1 : gridPosition.z === 2 ? -1 : 0
  };

  const half = PIECE_SIZE / 2;
  const baseGeometry = createRoundedPieceGeometry(EDGE_RADIUS);
  baseGeometry.clearGroups();

  const evaluator = new Evaluator();
  let currentBrush = new Brush(baseGeometry, material);
  currentBrush.updateMatrixWorld(true);

  for (const endpointSign of [-1, 1]) {
    const cutterGeometry = new SphereGeometry(
      EDGE_CONCAVITY_RADIUS,
      EDGE_CONCAVITY_SEGMENTS,
      EDGE_CONCAVITY_SEGMENTS / 2
    );
    cutterGeometry.clearGroups();

    const cutter = new Brush(cutterGeometry, material);
    const inset = EDGE_CONCAVITY_INSET;

    cutter.position.set(
      edgeAxis === "x"
        ? endpointSign * (half - inset)
        : inwardSigns.x * (half - inset),
      edgeAxis === "y"
        ? endpointSign * (half - inset)
        : inwardSigns.y * (half - inset),
      edgeAxis === "z"
        ? endpointSign * (half - inset)
        : inwardSigns.z * (half - inset)
    );

    cutter.updateMatrixWorld(true);

    const result = evaluator.evaluate(
      currentBrush,
      cutter,
      SUBTRACTION
    );

    if (currentBrush.geometry !== baseGeometry) {
      currentBrush.geometry.dispose();
    }
    cutter.geometry.dispose();

    currentBrush = result;
    currentBrush.updateMatrixWorld(true);
  }

  const geometry = currentBrush.geometry;
  geometry.computeVertexNormals();
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  geometry.userData.baseSize = {
    x: PIECE_SIZE,
    y: PIECE_SIZE,
    z: PIECE_SIZE
  };
  geometry.userData.hasRealConcavities = true;
  geometry.userData.concavityCount = 2;
  geometry.userData.concavityRadius = EDGE_CONCAVITY_RADIUS;

  return geometry;
}

/**
 * Genera una pieza mediante extrusión real de un perfil 2D.
 *
 * Los agujeros añadidos a profile.holes se convierten en cortes pasantes
 * reales a través de la profundidad de la pieza. Esto no es una textura
 * ni una superficie superpuesta.
 *
 * @param {Shape} profile Perfil 2D exterior. Puede contener Shape.holes.
 * @param {object} options Parámetros de extrusión.
 * @param {number} options.depth Profundidad de la pieza.
 * @param {number} options.bevelThickness Grosor del bisel.
 * @param {number} options.bevelSize Expansión del bisel.
 * @param {number} options.bevelSegments Segmentos del bisel.
 * @returns {ExtrudeGeometry}
 */
export function createExtrudedPieceGeometry(
  profile,
  {
    depth = PIECE_SIZE,
    bevelThickness = 0.025,
    bevelSize = 0.015,
    bevelSegments = 3
  } = {}
) {
  if (!(profile instanceof Shape)) {
    throw new TypeError("El perfil de extrusión debe ser una instancia de Shape.");
  }

  const geometry = new ExtrudeGeometry(profile, {
    depth,
    steps: 1,
    bevelEnabled: bevelThickness > 0,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: ROUNDING_SEGMENTS
  });

  geometry.translate(0, 0, -depth / 2);
  geometry.computeVertexNormals();

  geometry.userData.baseSize = {
    x: null,
    y: null,
    z: depth
  };
  geometry.userData.isExtrudedGeometry = true;
  geometry.userData.hasThroughCuts = profile.holes.length > 0;

  return geometry;
}

/**
 * Crea un perfil rectangular centrado. Se puede modificar antes de pasarlo
 * a createExtrudedPieceGeometry() y añadir cortes mediante profile.holes.
 */
export function createPieceProfile(width = PIECE_SIZE, height = PIECE_SIZE) {
  const halfWidth = width / 2;
  const halfHeight = height / 2;
  const profile = new Shape();

  profile.moveTo(-halfWidth, -halfHeight);
  profile.lineTo(halfWidth, -halfHeight);
  profile.lineTo(halfWidth, halfHeight);
  profile.lineTo(-halfWidth, halfHeight);
  profile.closePath();

  return profile;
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

function getPieceGeometry(type, gridPosition, material) {
  switch (type) {
    case "Core":
      return createRoundedPieceGeometry(CORE_RADIUS);
    case "Center":
      return createRoundedPieceGeometry(CENTER_RADIUS);
    case "Edge":
      return createEdgePieceGeometry(gridPosition, material);
    case "Corner":
      return createRoundedPieceGeometry(CORNER_RADIUS);
    default:
      throw new Error(`Tipo de pieza desconocido: ${type}`);
  }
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
        const geometry = getPieceGeometry(
          pieceType,
          gridPosition,
          pieceMaterial
        );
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
          gap: PIECE_GAP,
          customizableGeometry: true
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
