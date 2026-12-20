import {
  Scene,
  Color,
  BoxGeometry,
  Mesh,
  MeshStandardMaterial,
  AmbientLight,
  DirectionalLight
} from "./three.js";

const PLATFORM_WIDTH = 40;
const PLATFORM_DEPTH = 40;
const PLATFORM_HEIGHT = 0.7;

export function createScene() {
  const scene = new Scene();
  scene.background = new Color(0x111820);

  // Plataforma sólida: la cara superior permanece en Y = 0.
  const platformGeometry = new BoxGeometry(
    PLATFORM_WIDTH,
    PLATFORM_HEIGHT,
    PLATFORM_DEPTH
  );
  const platformMaterial = new MeshStandardMaterial({
    color: 0x777f89,
    roughness: 0.8,
    metalness: 0.0
  });

  const platform = new Mesh(platformGeometry, platformMaterial);
  platform.position.y = -PLATFORM_HEIGHT / 2;
  platform.receiveShadow = true;
  scene.add(platform);

  // Iluminación ambiental uniforme.
  const ambientLight = new AmbientLight(0xffffff, 0.7);
  scene.add(ambientLight);

  // Luz direccional principal, orientada hacia el centro de la plataforma.
  const directionalLight = new DirectionalLight(0xffffff, 2.0);
  directionalLight.position.set(12, 18, 10);
  scene.add(directionalLight);

  return scene;
}
