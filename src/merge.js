// Fuse still meshes that share a material into one, so a part costs a few draw
// calls instead of hundreds. Groups in `movers` keep moving on their own.
import { Matrix4, Mesh } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export function fuse(root, movers) {
  root.updateMatrixWorld(true); const own = new Set([root, ...movers]);
  for (const host of own) {
    const inv = new Matrix4().copy(host.matrixWorld).invert(), bins = new Map();
    const walk = (o) => { for (const c of o.children) { if (own.has(c)) continue; if (c.isMesh && !c.isInstancedMesh && !c.children.length && !Array.isArray(c.material)) { const key = [c.material.uuid, c.castShadow, c.receiveShadow, c.renderOrder, Object.keys(c.geometry.attributes).sort()].join(); (bins.get(key) || bins.set(key, []).get(key)).push(c); } walk(c); } };
    walk(host);
    for (const list of bins.values()) {
      if (list.length < 2) continue;
      const geo = mergeGeometries(list.map((m) => { const g = m.geometry.clone(); if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i)); g.applyMatrix4(new Matrix4().multiplyMatrices(inv, m.matrixWorld)); return g; }));
      if (!geo) continue;
      const a = list[0], one = new Mesh(geo, a.material); one.castShadow = a.castShadow; one.receiveShadow = a.receiveShadow; one.renderOrder = a.renderOrder;
      list.forEach((m) => m.removeFromParent()); host.add(one);
    }
  }
}
