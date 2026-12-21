import {
  ExtrudeGeometry,
  Shape
} from "./three.js";

const CURVE_RADIUS = 0.18;
const CURVE_SEGMENTS = 24;

export function createEdgeStickerGeometry({
  size = 1.04,
  thickness = 0.03,
  radius = CURVE_RADIUS,
  inwardSide = "top"
} = {}) {
  const half = size / 2;
  const r = Math.min(radius, half);
  const points = [];
  const add = (x, y) => points.push([x, y]);
  const arc = (fn) => {
    for (let i = 0; i <= CURVE_SEGMENTS; i += 1) {
      points.push(fn(i / CURVE_SEGMENTS));
    }
  };

  add(-half, -half);

  if (inwardSide === "bottom") {
    add(-r, -half);
    arc((t) => {
      const a = Math.PI - Math.PI * t;
      return [r * Math.cos(a), -half + r * Math.sin(a)];
    });
    add(half, -half);
  } else {
    add(half, -half);
  }

  if (inwardSide === "right") {
    add(half, -r);
    arc((t) => {
      const a = Math.PI * t;
      return [half - r * Math.sin(a), -r * Math.cos(a)];
    });
    add(half, half);
  } else {
    add(half, half);
  }

  if (inwardSide === "top") {
    add(r, half);
    arc((t) => {
      const a = Math.PI * t;
      return [r * Math.cos(a), half - r * Math.sin(a)];
    });
    add(-half, half);
  } else {
    add(-half, half);
  }

  if (inwardSide === "left") {
    add(-half, r);
    arc((t) => {
      const a = Math.PI * t;
      return [-half + r * Math.sin(a), r * Math.cos(a)];
    });
    add(-half, -half);
  } else {
    add(-half, -half);
  }

  const shape = new Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const geometry = new ExtrudeGeometry(shape, {
    depth: thickness,
    bevelEnabled: false,
    curveSegments: CURVE_SEGMENTS,
    steps: 1
  });

  geometry.translate(0, 0, -thickness / 2);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();

  return geometry;
}

export const EDGE_STICKER_CURVE_RADIUS = CURVE_RADIUS;
