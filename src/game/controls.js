import { OrbitControls, MathUtils } from "./three.js";

export function createControls(camera, domElement) {
  const controls = new OrbitControls(camera, domElement);
  controls.target.set(0, 0, 0);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minPolarAngle = MathUtils.degToRad(4);
  controls.maxPolarAngle = MathUtils.degToRad(88);
  controls.minDistance = 12;
  controls.maxDistance = 55;
  controls.enablePan = false;
  controls.rotateSpeed = 0.75;
  controls.zoomSpeed = 0.85;
  controls.update();
  return controls;
}
