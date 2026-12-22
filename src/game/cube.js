import { BoxGeometry, Group, Mesh, MeshPhysicalMaterial } from "./three.js";
import { CUBE_PALETTE, FACE_COLORS } from "./palette.js";
import {
  createEdgeStickerGeometry,
  createCenterStickerGeometry,
  createHalfEdgePieceGeometry,
} from "./geometry-desings.js";

const PIECES_PER_AXIS = 3;
const PIECE_SIZE = 1.05;
const PIECE_GAP = 0.02;
const PIECE_SPACING = PIECE_SIZE + PIECE_GAP;

const STICKER_SIZE = 1.04;
const STICKER_THICKNESS = 0.03;
const STICKER_CLEARANCE = 0.004;
const STICKER_OFFSET =
  PIECE_SIZE / 2 + STICKER_CLEARANCE + STICKER_THICKNESS / 2;

const STICKER_RADIUS = 0;
const STICKER_SAG = 0.18;

const PLATFORM_SURFACE_Y = 0;
const PLATFORM_CLEARANCE = 2;

const PURE_WHITE = "#000000";

function createPieceMaterial() {
  return new MeshPhysicalMaterial({
    color: PURE_WHITE,
    roughness: 0.58,
    metalness: 0,
    clearcoat: 0.12,
    clearcoatRoughness: 0.42,
  });
}

function createStickerMaterials() {
  const materials = {};
  for (const [colorName, color] of Object.entries(CUBE_PALETTE)) {
    materials[colorName] = new MeshPhysicalMaterial({
      color,
      roughness: 0.8,
      metalness: 0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.2,
    });
  }
  return materials;
}

function getPieceType(x, y, z) {
  const offCenterAxes = Number(x !== 1) + Number(y !== 1) + Number(z !== 1);
  if (offCenterAxes === 0) return "Core";
  if (offCenterAxes === 1) return "Center";
  if (offCenterAxes === 2) return "Edge";
  return "Corner";
}

function getInwardStickerSide(faceName, x, y, z) {
  // 1) Dirección "inward" en coords locales de la pieza (= mundo).
  let inwardX = 0,
    inwardY = 0,
    inwardZ = 0;

  if (faceName === "right" || faceName === "left") {
    if (y !== 1) inwardY = y === 0 ? 1 : -1;
    else inwardZ = z === 0 ? 1 : -1;
  } else if (faceName === "front" || faceName === "back") {
    if (x !== 1) inwardX = x === 0 ? 1 : -1;
    else inwardY = y === 0 ? 1 : -1;
  } else {
    if (x !== 1) inwardX = x === 0 ? 1 : -1;
    else inwardZ = z === 0 ? 1 : -1;
  }

  // 2) Inversa de la rotación del sticker -> coords del geometry.
  let gx = inwardX,
    gy = inwardY,
    gz = inwardZ;
  switch (faceName) {
    case "right":
      [gx, gy, gz] = [-gy, gx, gz];
      break;
    case "left":
      [gx, gy, gz] = [gy, -gx, gz];
      break;
    case "down":
      [gx, gy, gz] = [-gx, -gy, gz];
      break;
    case "front":
      [gx, gy, gz] = [gx, gz, -gy];
      break;
    case "back":
      [gx, gy, gz] = [gx, -gz, gy];
      break;
    // 'up' -> identidad
  }

  // 3) geometry -> shape: shapeX = gx, shapeY = -gz
  const shapeX = gx;
  const shapeY = -gz;

  if (shapeX < 0) return "left";
  if (shapeX > 0) return "right";
  if (shapeY < 0) return "bottom";
  return "top";
}

function getStickerFaces(x, y, z) {
  const faces = [];
  if (x === 2)
    faces.push({
      name: "right",
      color: FACE_COLORS.right,
      rotation: [0, 0, -Math.PI / 2],
      position: [STICKER_OFFSET, 0, 0],
    });
  if (x === 0)
    faces.push({
      name: "left",
      color: FACE_COLORS.left,
      rotation: [0, 0, Math.PI / 2],
      position: [-STICKER_OFFSET, 0, 0],
    });
  if (y === 2)
    faces.push({
      name: "up",
      color: FACE_COLORS.up,
      rotation: [0, 0, 0],
      position: [0, STICKER_OFFSET, 0],
    });
  if (y === 0)
    faces.push({
      name: "down",
      color: FACE_COLORS.down,
      rotation: [0, 0, Math.PI],
      position: [0, -STICKER_OFFSET, 0],
    });
  if (z === 2)
    faces.push({
      name: "front",
      color: FACE_COLORS.front,
      rotation: [Math.PI / 2, 0, 0],
      position: [0, 0, STICKER_OFFSET],
    });
  if (z === 0)
    faces.push({
      name: "back",
      color: FACE_COLORS.back,
      rotation: [-Math.PI / 2, 0, 0],
      position: [0, 0, -STICKER_OFFSET],
    });
  return faces;
}

function addStickers(
  piece,
  x,
  y,
  z,
  flatStickerGeometry,
  centerStickerGeometry,
  edgeGeometryCache,
  stickerMaterials,
) {
  const faces = getStickerFaces(x, y, z);
  const pieceType = getPieceType(x, y, z);

  for (const face of faces) {
    const colorName = Object.keys(CUBE_PALETTE).find(
      (key) => CUBE_PALETTE[key] === face.color,
    );

    let stickerGeometry = flatStickerGeometry;
    let inwardSide = null;

    if (pieceType === "Edge") {
      inwardSide = getInwardStickerSide(face.name, x, y, z);
      if (!edgeGeometryCache.has(inwardSide)) {
        edgeGeometryCache.set(
          inwardSide,
          createEdgeStickerGeometry({
            size: STICKER_SIZE,
            thickness: STICKER_THICKNESS,
            radius: STICKER_RADIUS,
            sag: STICKER_SAG,
            inwardSide,
          }),
        );
      }
      stickerGeometry = edgeGeometryCache.get(inwardSide);
    } else if (pieceType === "Center") {
      stickerGeometry = centerStickerGeometry;
    }

    const sticker = new Mesh(stickerGeometry, stickerMaterials[colorName]);
    sticker.name = `Sticker_${face.name}`;
    sticker.position.set(...face.position);
    sticker.rotation.set(...face.rotation);
    sticker.castShadow = true;
    sticker.receiveShadow = true;
    sticker.userData = {
      isSticker: true,
      face: face.name,
      color: face.color,
      pieceType,
      dimensions: {
        width: STICKER_SIZE,
        height: STICKER_SIZE,
        depth: STICKER_THICKNESS,
      },
      clearance: STICKER_CLEARANCE,
      concave: pieceType === "Edge",
      concaveRadius: pieceType === "Edge" ? STICKER_RADIUS : 0,
      concaveSide: inwardSide,
    };

    piece.add(sticker);
  }

  return faces.length;
}

export function createCube() {
  const cube = new Group();
  cube.name = "ZunCube";

  const pieceMaterial = createPieceMaterial();
  const stickerMaterials = createStickerMaterials();
  const edgePieceGeometryCache = new Map();

  // Sticker de esquina: cuadrado recto
  const flatStickerGeometry = new BoxGeometry(
    STICKER_SIZE,
    STICKER_THICKNESS,
    STICKER_SIZE,
  );

  // Sticker central: cuadrado con 4 esquinas redondeadas
  const centerStickerGeometry = createCenterStickerGeometry({
    size: STICKER_SIZE,
    thickness: STICKER_THICKNESS,
    radius: STICKER_RADIUS,
  });

  const edgeGeometryCache = new Map();

  const totalSize =
    PIECES_PER_AXIS * PIECE_SIZE + (PIECES_PER_AXIS - 1) * PIECE_GAP;

  const cubeCenterY = PLATFORM_SURFACE_Y + PLATFORM_CLEARANCE + totalSize / 2;
  cube.position.set(0, cubeCenterY, 0);

  const firstOffset = -((PIECES_PER_AXIS - 1) * PIECE_SPACING) / 2;
  let stickerCount = 0;
  let edgeStickerCount = 0;

  for (let x = 0; x < PIECES_PER_AXIS; x += 1) {
    for (let y = 0; y < PIECES_PER_AXIS; y += 1) {
      for (let z = 0; z < PIECES_PER_AXIS; z += 1) {
        const pieceType = getPieceType(x, y, z);
        const gridPosition = { x, y, z };

        let piece;

        if (pieceType === "Edge") {
          piece = new Group();
          piece.name = `${pieceType}_${x}_${y}_${z}`;
          piece.position.set(
            firstOffset + x * PIECE_SPACING,
            firstOffset + y * PIECE_SPACING,
            firstOffset + z * PIECE_SPACING,
          );

          // Dos mitades cortadas en diagonal a 45° (una por cada cara exterior)
          const faces = getStickerFaces(x, y, z);
          for (const face of faces) {
            const inwardSide = getInwardStickerSide(face.name, x, y, z);
            const key = `half_${inwardSide}`;
            if (!edgePieceGeometryCache.has(key)) {
              edgePieceGeometryCache.set(
                key,
                createHalfEdgePieceGeometry({
                  size: PIECE_SIZE,
                  depth: PIECE_SIZE,
                  radius: STICKER_RADIUS,
                  sag: STICKER_SAG,
                  inwardSide,
                  gap: STICKER_CLEARANCE,
                }),
              );
            }
            const half = new Mesh(
              edgePieceGeometryCache.get(key),
              pieceMaterial,
            );
            half.name = `EdgeHalf_${face.name}`;
            half.position.set(0, 0, 0);
            half.rotation.set(...face.rotation);
            half.castShadow = true;
            half.receiveShadow = true;
            half.userData = {
              isEdgeHalf: true,
              face: face.name,
              inwardSide,
              pieceType,
              gap: STICKER_CLEARANCE,
            };
            piece.add(half);
          }

          piece.userData = {
            pieceType,
            gridPosition,
            dimensions: {
              width: PIECE_SIZE,
              height: PIECE_SIZE,
              depth: PIECE_SIZE,
            },
            gap: PIECE_GAP,
            splitInHalf: true,
            halfGap: STICKER_CLEARANCE,
          };
        } else {
          const geometry = new BoxGeometry(PIECE_SIZE, PIECE_SIZE, PIECE_SIZE);
          piece = new Mesh(geometry, pieceMaterial);
          piece.name = `${pieceType}_${x}_${y}_${z}`;
          piece.position.set(
            firstOffset + x * PIECE_SPACING,
            firstOffset + y * PIECE_SPACING,
            firstOffset + z * PIECE_SPACING,
          );
          piece.userData = {
            pieceType,
            gridPosition,
            dimensions: {
              width: PIECE_SIZE,
              height: PIECE_SIZE,
              depth: PIECE_SIZE,
            },
            gap: PIECE_GAP,
          };
        }

        const added = addStickers(
          piece,
          x,
          y,
          z,
          flatStickerGeometry,
          centerStickerGeometry,
          edgeGeometryCache,
          stickerMaterials,
        );

        stickerCount += added;
        if (pieceType === "Edge") edgeStickerCount += added;

        cube.add(piece);
      }
    }
  }

  cube.userData = {
    pieceCount: cube.children.length,
    stickerCount,
    edgeStickerCount,
    edgePieceCount: 12,
    pieceSize: PIECE_SIZE,
    pieceGap: PIECE_GAP,
    pieceSpacing: PIECE_SPACING,
    stickerSize: STICKER_SIZE,
    stickerThickness: STICKER_THICKNESS,
    stickerClearance: STICKER_CLEARANCE,
    stickerOffset: STICKER_OFFSET,
    edgeStickerConcavityRadius: STICKER_SAG,
    edgeStickerCornerRadius: STICKER_RADIUS,
    totalSize,
    materialColor: PURE_WHITE,
    palette: CUBE_PALETTE,
  };

  return cube;
}