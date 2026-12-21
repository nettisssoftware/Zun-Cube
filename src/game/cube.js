import {
  BoxGeometry,
  Group,
  Mesh,
  MeshPhysicalMaterial
} from "./three.js";
import { CUBE_PALETTE, FACE_COLORS } from "./palette.js";

const PIECES_PER_AXIS = 3;
const PIECE_SIZE = 1.05;
const PIECE_GAP = 0.02;
const PIECE_SPACING = PIECE_SIZE + PIECE_GAP;

const STICKER_SIZE = 1.04;
const STICKER_THICKNESS = 0.03;
const STICKER_CLEARANCE = 0.004;
const STICKER_OFFSET =
  PIECE_SIZE / 2 + STICKER_CLEARANCE + STICKER_THICKNESS / 2;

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

function createStickerMaterials() {
  const materials = {};

  for (const [colorName, color] of Object.entries(CUBE_PALETTE)) {
    materials[colorName] = new MeshPhysicalMaterial({
      color,
      roughness: 0.28,
      metalness: 0,
      clearcoat: 0.3,
      clearcoatRoughness: 0.2
    });
  }

  return materials;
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

function getStickerFaces(x, y, z) {
  const faces = [];

  if (x === 2) faces.push({ name: "right", color: FACE_COLORS.right, rotation: [0, 0, Math.PI / 2], position: [STICKER_OFFSET, 0, 0] });
  if (x === 0) faces.push({ name: "left", color: FACE_COLORS.left, rotation: [0, 0, Math.PI / 2], position: [-STICKER_OFFSET, 0, 0] });

  if (y === 2) faces.push({ name: "up", color: FACE_COLORS.up, rotation: [0, 0, 0], position: [0, STICKER_OFFSET, 0] });
  if (y === 0) faces.push({ name: "down", color: FACE_COLORS.down, rotation: [0, 0, 0], position: [0, -STICKER_OFFSET, 0] });

  if (z === 2) faces.push({ name: "front", color: FACE_COLORS.front, rotation: [Math.PI / 2, 0, 0], position: [0, 0, STICKER_OFFSET] });
  if (z === 0) faces.push({ name: "back", color: FACE_COLORS.back, rotation: [Math.PI / 2, 0, 0], position: [0, 0, -STICKER_OFFSET] });

  return faces;
}

function addStickers(piece, x, y, z, stickerGeometry, stickerMaterials) {
  const faces = getStickerFaces(x, y, z);

  for (const face of faces) {
    const colorName = Object.keys(CUBE_PALETTE).find(
      (key) => CUBE_PALETTE[key] === face.color
    );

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
      dimensions: {
        width: STICKER_SIZE,
        height: STICKER_SIZE,
        depth: STICKER_THICKNESS
      },
      clearance: STICKER_CLEARANCE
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
  const stickerGeometry = new BoxGeometry(
    STICKER_SIZE,
    STICKER_THICKNESS,
    STICKER_SIZE
  );

  const totalSize =
    PIECES_PER_AXIS * PIECE_SIZE +
    (PIECES_PER_AXIS - 1) * PIECE_GAP;

  const cubeCenterY = PLATFORM_SURFACE_Y + PLATFORM_CLEARANCE + totalSize / 2;
  cube.position.set(0, cubeCenterY, 0);

  const firstOffset = -((PIECES_PER_AXIS - 1) * PIECE_SPACING) / 2;
  let stickerCount = 0;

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

        stickerCount += addStickers(
          piece,
          x,
          y,
          z,
          stickerGeometry,
          stickerMaterials
        );

        cube.add(piece);
      }
    }
  }

  cube.userData = {
    pieceCount: cube.children.length,
    stickerCount,
    pieceSize: PIECE_SIZE,
    pieceGap: PIECE_GAP,
    pieceSpacing: PIECE_SPACING,
    stickerSize: STICKER_SIZE,
    stickerThickness: STICKER_THICKNESS,
    stickerClearance: STICKER_CLEARANCE,
    stickerOffset: STICKER_OFFSET,
    totalSize,
    materialColor: PURE_WHITE,
    palette: CUBE_PALETTE
  };

  return cube;
}
