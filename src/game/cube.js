import {
  ExtrudeGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial,
  RoundedBoxGeometry,
  Shape,
  Matrix4,
  Vector3
} from "./three.js";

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
const EDGE_CONCAVITY_CHORD = 0.32;
const EDGE_CONCAVITY_SEGMENTS = 32;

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
 * Genera las dos concavidades reales de una arista mediante extrusión de perfil.
 *
 * Cada sustracción utiliza una esfera de radio 0.18 situada en uno de los
 * dos vértices interiores de la pieza. La esfera elimina material real:
 * el resultado no depende de texturas ni de superficies superpuestas.
 *
 * El eje central de la posición de rejilla identifica la longitud de la
 * arista. Los otros dos ejes determinan la dirección hacia los centros.
 */
/**
 * Construye el perfil físico de una arista con dos concavidades circulares.
 * Las dos muescas se sitúan en los extremos del eje de la arista y miran
 * hacia uno de los dos bloques centrales adyacentes.
 *
 * El perfil se extruye sobre el tercer eje. La sección permanece alineada
 * con la rejilla original y no aumenta las dimensiones del cubito.
 */
function createEdgePieceGeometry(gridPosition) {
  const axes = ["x", "y", "z"];
  const edgeAxis = axes.find(axis => gridPosition[axis] === 1);

  if (!edgeAxis) {
    throw new Error("Una arista debe tener exactamente un eje central.");
  }

  const half = PIECE_SIZE / 2;
  const radius = EDGE_CONCAVITY_RADIUS;
  const chord = EDGE_CONCAVITY_CHORD;

  if (chord >= radius * 2) {
    throw new Error("La cuerda de la concavidad debe ser menor que el diámetro.");
  }

  const centerOffset = Math.sqrt(radius * radius - (chord / 2) ** 2);
  const alpha = Math.asin((chord / 2) / radius);
  const rightAngle = -alpha;
  const leftAngle = -Math.PI + alpha;

  const profile = new Shape();
  profile.moveTo(-half, -half);
  profile.lineTo(half, -half);
  profile.lineTo(half, half);

  // Primera concavidad circular, junto a un vértice interior.
  profile.absarc(
    half - chord / 2,
    half + centerOffset,
    radius,
    rightAngle,
    leftAngle,
    true
  );

  profile.lineTo(-half + chord, half);

  // Segunda concavidad circular, junto al otro vértice interior.
  profile.absarc(
    -half + chord / 2,
    half + centerOffset,
    radius,
    rightAngle,
    leftAngle,
    true
  );
  profile.closePath();

  const geometry = new ExtrudeGeometry(profile, {
    depth: PIECE_SIZE,
    steps: 1,
    bevelEnabled: false,
    curveSegments: EDGE_CONCAVITY_SEGMENTS
  });

  geometry.translate(0, 0, -half);

  // Perfil X sigue el eje de la arista; perfil Y mira hacia el centro.
  // El tercer eje se obtiene por producto vectorial para mantener una
  // base ortogonal y conservar exactamente el volumen exterior del bloque.
  const inwardAxis = axes.find(
    axis => axis !== edgeAxis && gridPosition[axis] !== 1
  );
  const inwardSign = gridPosition[inwardAxis] === 0 ? 1 : -1;

  const profileX = new Vector3(
    edgeAxis === "x" ? 1 : 0,
    edgeAxis === "y" ? 1 : 0,
    edgeAxis === "z" ? 1 : 0
  );
  const profileY = new Vector3(
    inwardAxis === "x" ? inwardSign : 0,
    inwardAxis === "y" ? inwardSign : 0,
    inwardAxis === "z" ? inwardSign : 0
  );
  const depthAxis = new Vector3().crossVectors(profileX, profileY).normalize();
  const orientation = new Matrix4().makeBasis(profileX, profileY, depthAxis);

  geometry.applyMatrix4(orientation);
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
  geometry.userData.concavityRadius = radius;
  geometry.userData.concavityChord = chord;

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
      return createEdgePieceGeometry(gridPosition);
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
