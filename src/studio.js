// Lighting for the car: long soft boxes, the way cars are photographed.
import { WebGLRenderer, Scene, PerspectiveCamera, Mesh, BoxGeometry, PlaneGeometry, MeshBasicMaterial, BackSide, PMREMGenerator, DirectionalLight, NeutralToneMapping, PCFShadowMap, Color, ShadowMaterial } from 'three';
export function studio(cv, { mobile = false } = {}) {
  const renderer = new WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
  renderer.toneMapping = NeutralToneMapping; renderer.toneMappingExposure = 1.0; renderer.shadowMap.enabled = !mobile; renderer.shadowMap.type = PCFShadowMap; renderer.setClearColor(0, 0);
  const env = new Scene(), box = (w, h, x, y, z, i, tx = 0, ty = 0, tz = 0) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(i, i, i), side: 2 })); m.position.set(x, y, z); m.lookAt(tx, ty, tz); env.add(m); };
  env.add(new Mesh(new BoxGeometry(40, 40, 40), new MeshBasicMaterial({ color: 0x6d7774, side: BackSide }))); box(40, 40, 0, -8, 0, 0.16, 0, 0, 0);
  box(16, 3.2, 0, 11, 0, 9); box(18, 2.2, 0, 6, 12, 5); box(18, 1.6, 0, 6, -12, 4.5); box(9, 3, 14, 3, 3, 3.2); box(9, 3, -14, 3, 3, 2.6); box(3, 5, 13, 4, 5, 4); box(3, 5, -13, 5, -4, 3.5);
  const scene = new Scene(); scene.environment = new PMREMGenerator(renderer).fromScene(env, 0.012).texture; scene.environmentIntensity = 0.72;
  const cam = new PerspectiveCamera(24, 1, 0.1, 100), key = new DirectionalLight(0xffffff, 1.35); key.position.set(3, 8, 5); key.castShadow = true; key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.045; key.shadow.radius = 6; Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 4.6, bottom: -3.4, near: 1, far: 20 }); scene.add(key);
  const floor = new Mesh(new PlaneGeometry(30, 30), new ShadowMaterial({ opacity: 0.32 })); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  return { renderer, scene, cam, key, floor };
}
