import {
  ExtrudeGeometry,
  Shape
} from './three.js';

const CURVE_RADIUS = 0.23;
const CURVE_SEGMENTS = 36;
const SAG = 0.20;

/**
 * Sticker de arista con arco circular CONVEXO en el lado inward.
 * Variante: el bounding box total mide exactamente `size × size` (1.04 × 1.04),
 * incluso con la cúpula sobresaliendo `sag` unidades.
 *
 *  - Ancho total (X): ±fullHalf → 1.04
 *  - Alto total (Y del shape): de -fullHalf a +fullHalf → 1.04
 *  - Cuerpo: de -fullHalf a bodyTop = fullHalf - sag
 *  - Cúpula: de bodyTop a +fullHalf (altura exacta = sag)
 *
 * Marco base: inwardSide = 'top'. Luego se rota según inwardSide.
 */
export function createEdgeStickerGeometry({
  size = 1.04,
  thickness = 0.03,
  radius = CURVE_RADIUS,
  sag = SAG,
  inwardSide = 'top'
} = {}) {
  const fullHalf = size / 2;        // 0.52
  const halfX = fullHalf;           // ancho completo ±0.52
  const bodyTop = fullHalf - sag;   // borde superior del cuerpo
  const r = Math.min(radius, halfX, bodyTop + fullHalf);

  const base = [];
  const push = (x, y) => base.push([x, y]);
  const arc = (cx, cy, rad, a0, a1) => {
    for (let i = 0; i <= CURVE_SEGMENTS; i += 1) {
      const a = a0 + (a1 - a0) * (i / CURVE_SEGMENTS);
      push(cx + rad * Math.cos(a), cy + rad * Math.sin(a));
    }
  };

  // 1) Esquina inferior-izquierda convexa
  arc(-halfX + r, -fullHalf + r, r, Math.PI, Math.PI * 1.5);

  // 2) Lado inferior recto
  push(halfX - r, -fullHalf);

  // 3) Esquina inferior-derecha convexa
  arc(halfX - r, -fullHalf + r, r, Math.PI * 1.5, Math.PI * 2);

  // 4) Lado derecho recto hasta el extremo derecho del arco: (+halfX, bodyTop)
  push(halfX, bodyTop);

  // 5) Arco circular CONVEXO: pasa por (±halfX, bodyTop) y llega a (0, +fullHalf)
  const Rarc = (halfX * halfX + sag * sag) / (2 * sag);
  const cy = bodyTop - Rarc + sag; // centro debajo de los extremos

  const rightAng = Math.atan2(Rarc - sag,  halfX);
  const leftAng  = Math.atan2(Rarc - sag, -halfX);

  for (let i = 0; i <= CURVE_SEGMENTS; i += 1) {
    const a = rightAng + (leftAng - rightAng) * (i / CURVE_SEGMENTS);
    push(Math.cos(a) * Rarc, cy + Math.sin(a) * Rarc);
  }

  // 6) closePath() une (-halfX, bodyTop) con (-halfX, -fullHalf + r)
  //    por el lado izquierdo recto.

  // Rotación según inwardSide (marco base = 'top')
  let angle = 0;
  if (inwardSide === 'right') angle = -Math.PI / 2;
  else if (inwardSide === 'bottom') angle = Math.PI;
  else if (inwardSide === 'left') angle = Math.PI / 2;

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const rotated = base.map(([x, y]) => [
    x * cosA - y * sinA,
    x * sinA + y * cosA
  ]);

  const shape = new Shape();
  shape.moveTo(rotated[0][0], rotated[0][1]);
  for (let i = 1; i < rotated.length; i += 1) {
    shape.lineTo(rotated[i][0], rotated[i][1]);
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

/**
 * Sticker central: cuadrado con las 4 esquinas convexas redondeadas.
 */
export function createCenterStickerGeometry({
  size = 1.04,
  thickness = 0.03,
  radius = CURVE_RADIUS
} = {}) {
  const half = size / 2;
  const r = Math.min(radius, half);
  const base = [];
  const push = (x, y) => base.push([x, y]);
  const arc = (cx, cy, rad, a0, a1) => {
    for (let i = 0; i <= CURVE_SEGMENTS; i += 1) {
      const a = a0 + (a1 - a0) * (i / CURVE_SEGMENTS);
      push(cx + rad * Math.cos(a), cy + rad * Math.sin(a));
    }
  };

  arc(-half + r, -half + r, r, Math.PI, Math.PI * 1.5);        // inf-izq
  push(half - r, -half);                                       // lado inf
  arc(half - r, -half + r, r, Math.PI * 1.5, Math.PI * 2);     // inf-der
  push(half, half - r);                                        // lado der
  arc(half - r, half - r, r, 0, Math.PI / 2);                  // sup-der
  push(-half + r, half);                                       // lado sup
  arc(-half + r, half - r, r, Math.PI / 2, Math.PI);           // sup-izq
  push(-half, -half + r);                                      // lado izq

  const shape = new Shape();
  shape.moveTo(base[0][0], base[0][1]);
  for (let i = 1; i < base.length; i += 1) {
    shape.lineTo(base[i][0], base[i][1]);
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

/**
 * Bloque negro de arista: prisma cuya cara exterior tiene la misma
 * silueta convexa que el sticker (cuerpo cuadrado + cúpula).
 * - Ancho X: ±size/2 (1.05)
 * - Alto (Y shape): de -size/2 a +size/2 (1.05, incluyendo cúpula)
 * - Profundidad de extrusión: depth (1.05)
 * - La cúpula está en el lado inwardSide (misma orientación que el sticker)
 */
export function createEdgePieceGeometry({
  size = 1.05,
  depth = 1.05,
  radius = 0.23,
  sag = 0.18,
  inwardSide = 'top'
} = {}) {
  const fullHalf = size / 2;
  const halfX = fullHalf;
  const bodyTop = fullHalf - sag;
  const r = Math.min(radius, halfX, bodyTop + fullHalf);

  const base = [];
  const push = (x, y) => base.push([x, y]);
  const arc = (cx, cy, rad, a0, a1) => {
    for (let i = 0; i <= CURVE_SEGMENTS; i += 1) {
      const a = a0 + (a1 - a0) * (i / CURVE_SEGMENTS);
      push(cx + rad * Math.cos(a), cy + rad * Math.sin(a));
    }
  };

  // Misma silueta que el sticker convexo
  arc(-halfX + r, -fullHalf + r, r, Math.PI, Math.PI * 1.5);
  push(halfX - r, -fullHalf);
  arc(halfX - r, -fullHalf + r, r, Math.PI * 1.5, Math.PI * 2);
  push(halfX, bodyTop);

  const Rarc = (halfX * halfX + sag * sag) / (2 * sag);
  const cy = bodyTop - Rarc + sag;
  const rightAng = Math.atan2(Rarc - sag,  halfX);
  const leftAng  = Math.atan2(Rarc - sag, -halfX);

  for (let i = 0; i <= CURVE_SEGMENTS; i += 1) {
    const a = rightAng + (leftAng - rightAng) * (i / CURVE_SEGMENTS);
    push(Math.cos(a) * Rarc, cy + Math.sin(a) * Rarc);
  }

  // Rotación por inwardSide (marco base = 'top')
  let angle = 0;
  if (inwardSide === 'right') angle = -Math.PI / 2;
  else if (inwardSide === 'bottom') angle = Math.PI;
  else if (inwardSide === 'left') angle = Math.PI / 2;

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const rotated = base.map(([x, y]) => [
    x * cosA - y * sinA,
    x * sinA + y * cosA
  ]);

  const shape = new Shape();
  shape.moveTo(rotated[0][0], rotated[0][1]);
  for (let i = 1; i < rotated.length; i += 1) {
    shape.lineTo(rotated[i][0], rotated[i][1]);
  }
  shape.closePath();

  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: CURVE_SEGMENTS,
    steps: 1
  });

  // Centrar en profundidad
  geometry.translate(0, 0, -depth / 2);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();

  return geometry;
}

/**
 * Media pieza de arista: el cubo de soporte (size × size × depth) cortado
 * en diagonal a 45° justo por la línea donde se tocan los dos stickers.
 *
 * La cara exterior (z = 0 en el marco local, antes de rotar) tiene la misma
 * silueta convexa que el sticker. La cara interior es el plano diagonal a 45°
 * que va desde los bordes (z = 0) hasta el centro (z = -depth).
 *
 * Se desplaza `gap / 2` la cara exterior y `-gap / 2` la interior para que
 * las dos mitades queden separadas exactamente `gap` unidades.
 */
export function createHalfEdgePieceGeometry({
  size = 1.05,
  depth = 1.05,
  radius = 0.23,
  sag = 0.18,
  inwardSide = 'top',
  gap = 0.004
} = {}) {
  const fullHalf = size / 2;
  const halfX = fullHalf;
  const bodyTop = fullHalf - sag;
  const r = Math.min(radius, halfX, bodyTop + fullHalf);

  const base = [];
  const push = (x, y) => base.push([x, y]);
  const arc = (cx, cy, rad, a0, a1) => {
    for (let i = 0; i <= CURVE_SEGMENTS; i += 1) {
      const a = a0 + (a1 - a0) * (i / CURVE_SEGMENTS);
      push(cx + rad * Math.cos(a), cy + rad * Math.sin(a));
    }
  };

  // Silueta convexa idéntica al sticker
  arc(-halfX + r, -fullHalf + r, r, Math.PI, Math.PI * 1.5);
  push(halfX - r, -fullHalf);
  arc(halfX - r, -fullHalf + r, r, Math.PI * 1.5, Math.PI * 2);
  push(halfX, bodyTop);

  const Rarc = (halfX * halfX + sag * sag) / (2 * sag);
  const cy = bodyTop - Rarc + sag;
  const rightAng = Math.atan2(Rarc - sag,  halfX);
  const leftAng  = Math.atan2(Rarc - sag, -halfX);

  for (let i = 0; i <= CURVE_SEGMENTS; i += 1) {
    const a = rightAng + (leftAng - rightAng) * (i / CURVE_SEGMENTS);
    push(Math.cos(a) * Rarc, cy + Math.sin(a) * Rarc);
  }

  // Rotación por inwardSide (marco base = 'top')
  let angle = 0;
  if (inwardSide === 'right') angle = -Math.PI / 2;
  else if (inwardSide === 'bottom') angle = Math.PI;
  else if (inwardSide === 'left') angle = Math.PI / 2;

  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  const rotated = base.map(([x, y]) => [
    x * cosA - y * sinA,
    x * sinA + y * cosA
  ]);

  const shape = new Shape();
  shape.moveTo(rotated[0][0], rotated[0][1]);
  for (let i = 1; i < rotated.length; i += 1) {
    shape.lineTo(rotated[i][0], rotated[i][1]);
  }
  shape.closePath();

  // Prisma: extruimos toda la profundidad `depth`, pero la cara interior
  // se recorta con el plano diagonal a 45°.
  // Para lograrlo de forma exacta sin CSG, generamos la geometría extruida
  // y luego desplazamos los vértices de la cara interior (z = -depth)
  // según el plano diagonal: z = -depth + depth * max(|x|,|y|) / half.
  const geometry = new ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
    curveSegments: CURVE_SEGMENTS,
    steps: 1
  });

  // ExtrudeGeometry genera la cara frontal en z = 0 y la trasera en z = depth.
  // Trasladamos para centrar y luego rotamos como los stickers.
  geometry.translate(0, 0, -depth / 2);
  geometry.rotateX(-Math.PI / 2);
  geometry.computeVertexNormals();

  // Ahora la cara exterior está en y = +depth/2 y la interior en y = -depth/2
  // (tras rotateX(-π/2), el antiguo +z pasa a ser +y).
  // Aplicamos el corte diagonal en los vértices de la cara interior:
  const pos = geometry.attributes.position;
  const halfDepth = depth / 2;
  const offset = gap / 2;

  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i);
    let y = pos.getY(i);
    let z = pos.getZ(i);

    // En este marco (tras rotateX): la cara exterior está en y = +halfDepth.
    // La cara interior está en y = -halfDepth.
    // El plano diagonal corta desde los bordes (|x| o |z| ≈ half) a y = +halfDepth
    // hasta el centro (|x|,|z| ≈ 0) a y = -halfDepth.
    // Solo afectamos a los vértices que están en la cara interior (y < 0).
    if (y < 0) {
      const m = Math.max(Math.abs(x), Math.abs(z)) / fullHalf;
      const clamped = Math.min(1, Math.max(0, m));
      // Profundidad del corte: en los bordes y = 0, en el centro y = -halfDepth
      const targetY = -halfDepth * (1 - clamped);
      y = targetY - offset;
    } else {
      // Cara exterior: desplazamos ligeramente hacia afuera para separar mitades
      y = y + offset;
    }

    pos.setXYZ(i, x, y, z);
  }

  pos.needsUpdate = true;
  geometry.computeVertexNormals();

  return geometry;
}

export const EDGE_STICKER_CURVE_RADIUS = CURVE_RADIUS;