/**
 * Punto central de importación de Three.js y sus addons.
 * Los módulos del simulador deben importar la API 3D desde este archivo.
 */
export * from "three";
export { OrbitControls } from "three/addons/controls/OrbitControls.js";
export { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export { Brush, Evaluator, SUBTRACTION } from "three-bvh-csg";
