import { PerspectiveCamera } from "./three.js";

export function createCamera(width, height) {
  const camera = new PerspectiveCamera(
    50,
    width / height,
    0.1,
    150
  );

  // Vista inicial elevada 45 grados respecto al plano del suelo.
  const distance = 28;
  const angle = Math.PI / 4;
  const horizontalDistance = distance * Math.cos(angle);

  camera.position.set(
    horizontalDistance * Math.SQRT1_2,
    distance * Math.sin(angle),
    horizontalDistance * Math.SQRT1_2
  );

  camera.lookAt(0, 0, 0);
  return camera;
}
