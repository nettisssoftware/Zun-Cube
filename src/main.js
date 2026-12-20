import { createScene } from "./scene.js";
import { createCamera } from "./camera.js";
import { createRenderer, resizeRenderer } from "./renderer.js";
import { createControls } from "./controls.js";

const viewport = document.querySelector("#viewport");

if (!viewport) {
  throw new Error("No se encontró el contenedor #viewport.");
}

const scene = createScene();
const camera = createCamera(window.innerWidth, window.innerHeight);
const renderer = createRenderer(viewport);
const controls = createControls(camera, renderer.domElement);

function handleResize() {
  resizeRenderer(renderer, camera);
}

window.addEventListener("resize", handleResize, { passive: true });

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});
