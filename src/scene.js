import {
  Scene,
  Color,
  PlaneGeometry,
  Mesh,
  MeshStandardMaterial,
  AmbientLight,
  DirectionalLight
} from "./three.js";

export function createScene() {
  const scene = new Scene();
  scene.background = new Color(0x111820);

  // Plataforma horizontal de 40 x 40 unidades.
  const floorGeometry = new PlaneGeometry(40, 40);
  const floorMaterial = new MeshStandardMaterial({
    color: 0x777f89,
    roughness: 0.8,
    metalness: 0.0
  });

  const floor = new Mesh(floorGeometry, floorMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0;
  floor.receiveShadow = true;
  scene.add(floor);

  // Iluminación ambiental uniforme.
  const ambientLight = new AmbientLight(0xffffff, 0.7);
  scene.add(ambientLight);

  // Luz direccional principal, orientada hacia el centro de la plataforma.
  const directionalLight = new DirectionalLight(0xffffff, 2.0);
  directionalLight.position.set(12, 18, 10);
  scene.add(directionalLight);

  return scene;
}
