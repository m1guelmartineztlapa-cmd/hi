// Entrada para empaquetar solo lo que usa avatar3d.js de three.js (r187, licencia MIT).
// Se genera con: npx esbuild app/dev/zuri/three-entrada.js --bundle --minify --format=esm --outfile=app/vendor/three-zuri.min.js
export {
  WebGLRenderer, Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, AmbientLight, Clock, Quaternion, Vector3,
  Euler, Color, MathUtils, MeshToonMaterial, MeshStandardMaterial, DataTexture, RedFormat, NearestFilter, SRGBColorSpace,
  NoToneMapping, ACESFilmicToneMapping, NeutralToneMapping, Box3, Group,
} from 'three';
export { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
export { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
