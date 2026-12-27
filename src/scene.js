// One canvas, one car, posed in page pixels so the layout decides where it sits.
import { Group, Vector3, Quaternion, Matrix4, Mesh, PlaneGeometry, MeshBasicMaterial, CanvasTexture, DirectionalLight, Euler } from 'three';
import { buildCar } from './car.js'; import { buildEcu } from './ecu.js'; import { studio } from './studio.js'; import { fuse } from './merge.js';
const LEN = 4.7, ECU_W = 10, FOV = 22, DIST = 40;
export function createUnit(cv, { mobile = false } = {}) {
  const { renderer, scene, cam, key, floor } = studio(cv, { mobile });
  cam.fov = FOV; cam.near = 1; cam.far = 120; cam.position.set(0, 0, DIST);
  const rim = new DirectionalLight(0xffffff, 1.6); scene.add(key.target, rim, rim.target);
  const ecu = buildEcu(), seat = new Group(), car = buildCar({ paint: 'black', mobile, ecu: seat });
  const root = new Group(), inner = new Group(); root.add(inner); inner.add(car.root); scene.add(root, ecu.root); inner.add(floor); ecu.root.matrixAutoUpdate = false;
  fuse(car.root, [...Object.values(car.parts), ...car.wheels, seat]); fuse(ecu.root, Object.values(ecu.parts));
  const g = document.createElement('canvas'); g.width = g.height = 256; { const x = g.getContext('2d'), r = x.createRadialGradient(128, 128, 10, 128, 128, 127); r.addColorStop(0, 'rgba(4,16,12,.75)'); r.addColorStop(0.6, 'rgba(4,16,12,.42)'); r.addColorStop(1, 'rgba(4,16,12,0)'); x.fillStyle = r; x.fillRect(0, 0, 256, 256); }
  const soft = (w, d, y, to) => { const m = new Mesh(new PlaneGeometry(w, d), new MeshBasicMaterial({ map: new CanvasTexture(g), transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = y; m.renderOrder = -1; to.add(m); return m; };
  const shade = soft(5.7, 2.9, 0.004, inner), ecuShade = soft(15, 12, -1.05, ecu.root);
  let vw = 1, vh = 1, k = 1;
  const seg = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const A = new Matrix4(), p0 = new Vector3(), q0 = new Quaternion(), s0 = new Vector3(), p1 = new Vector3(), q1 = new Quaternion(), s1 = new Vector3(), e1 = new Euler(), c = new Vector3();
  const place = (x, y, v) => v.set((x - vw / 2) * k, -(y - vh / 2) * k, 0);
  function pose(s) {
    place(s.cx, s.cy, root.position); root.scale.setScalar(Math.max(1e-4, s.size * k / LEN)); root.rotation.set(s.rx, s.ry, 0, 'XYZ');
    inner.position.y = -0.6 - seg(s.ex, 0, 0.8) * 1.02; car.root.visible = s.car > 0; car.explode(s.ex); car.lights(s.power); car.roll(s.roll);
    const sh = (1 - seg(s.ex, 0, 0.3)) * s.shadow; floor.material.opacity = sh * 0.3; shade.material.opacity = sh; floor.visible = shade.visible = sh > 0.01;
    // the computer: riding in the car, or on its own
    root.updateMatrixWorld(true); A.copy(seat.matrixWorld).decompose(p0, q0, s0);
    const f = s.foc; ecu.root.visible = s.ex > 0.01 || f > 0; ecu.set(s.lid, s.mark); ecuShade.material.opacity = seg(f, 0.6, 1) * 0.6; ecuShade.visible = f > 0.6;
    if (f > 0) { p0.y -= (s.hold || 0) * k; place(s.ex2, s.ey2, p1); q1.setFromEuler(e1.set(0.86, 0.32 + (s.tilt || 0), 0)); s1.setScalar(s.es * k / ECU_W); p1.z = Math.sin(f * Math.PI) * 3; { const x = p0.x + (p1.x - p0.x) * seg(f, 0, 0.62); p0.lerp(p1, seg(f, 0, 1)); p0.x = x; } q0.slerp(q1, seg(f, 0, 0.9)); s0.lerp(s1, seg(f, 0.1, 1)); }
    ecu.root.matrix.compose(p0, q0, s0); ecu.root.matrixWorldNeedsUpdate = true;
    c.copy(root.position); if (f > 0.4) c.copy(p0); const r = f > 0.4 ? 9.5 * s0.x : 3.9 * root.scale.x;
    key.target.position.copy(c); key.position.copy(c).add(p1.set(-7, 15, 13)); rim.target.position.copy(c); rim.position.copy(c).add(p1.set(10, 7, -9));
    Object.assign(key.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 50 }); key.shadow.camera.updateProjectionMatrix(); key.shadow.normalBias = r * 0.012;
  }
  const at = { body: [1.55, 0.88, -0.5], ai: [-1.3, 0.8, 0.2], wiring: [2.12, 0.62, -0.65], chassis: [-1.34, 0.34, 0.9] }, v = new Vector3();
  function anchor(n) { if (n === 'security') v.set(4.6, 0.7, -3.2).applyMatrix4(ecu.root.matrix); else { v.fromArray(at[n]); car.parts[n].updateWorldMatrix(true, false); v.applyMatrix4(car.parts[n].matrixWorld); } v.project(cam); return [(v.x + 1) / 2 * vw, (1 - v.y) / 2 * vh]; }
  // Build every shader and upload every shape now, not in the middle of a scroll.
  async function warm() { const all = { cx: vw / 2, cy: vh / 2, size: vw * 0.5, rx: 0.3, ry: -0.9, power: 1, shadow: 1, roll: 0, car: 1, ex2: vw / 2, ey2: vh / 2, es: vw * 0.4, hold: 0 }; pose({ ...all, ex: 1, foc: 1, lid: 0.5, mark: 1 }); floor.visible = shade.visible = true; await renderer.compileAsync(scene, cam); renderer.render(scene, cam); }
  return { warm, pose, anchor, renderer, render: () => renderer.render(scene, cam), resize(w, h, dpr) { vw = w; vh = h; renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); k = (2 * DIST * Math.tan(FOV * Math.PI / 360)) / h; } };
}
