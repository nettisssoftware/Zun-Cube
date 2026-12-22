import { createScene } from "./scene.js";
import { createCamera } from "./camera.js";
import { createRenderer, resizeRenderer } from "./renderer.js";
import { createControls } from "./controls.js";
import { createCube } from "./cube.js";

const viewport = document.querySelector("#viewport");
if (!viewport) throw new Error("No se encontró el contenedor #viewport.");

const scene = createScene();
const cube = createCube();
scene.add(cube);

const camera = createCamera(window.innerWidth, window.innerHeight);
const renderer = createRenderer(viewport);
const controls = createControls(camera, renderer.domElement);

window.addEventListener("resize", () => {
  resizeRenderer(renderer, camera);
}, { passive: true });

renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
});


window.__DEBUG__ = { scene, cube, camera, renderer, controls };