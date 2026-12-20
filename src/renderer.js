import {
  WebGLRenderer,
  SRGBColorSpace,
  AgXToneMapping
} from "./three.js";

const MAX_PIXEL_RATIO = 1.75;

export function createRenderer(container) {
  const renderer = new WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "default"
  });

  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
  );
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.domElement.setAttribute("aria-hidden", "true");

  container.appendChild(renderer.domElement);
  return renderer;
}

export function resizeRenderer(renderer, camera) {
  const width = window.innerWidth;
  const height = window.innerHeight;

  renderer.setPixelRatio(
    Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
  );
  renderer.setSize(width, height);

  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
