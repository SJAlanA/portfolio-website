// A generic automotive ECU, modelled in code. It rides inside the car and is
// the part the experience section opens up.
import {
  Group, Mesh, InstancedMesh, Matrix4, Vector3, Quaternion,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, CanvasTexture, SRGBColorSpace,
  Shape, Path, ExtrudeGeometry, BoxGeometry, CylinderGeometry, TorusGeometry, PlaneGeometry,
  RepeatWrapping,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const W = 10, D = 7.4;                       // housing footprint, world units
const ORANGE = 0xff6a2b;

function rrect(target, w, d, r) {
  const x = -w / 2, y = -d / 2;
  target.moveTo(x + r, y); target.lineTo(x + w - r, y); target.absarc(x + w - r, y + r, r, -Math.PI / 2, 0);
  target.lineTo(x + w, y + d - r); target.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2);
  target.lineTo(x + r, y + d); target.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI);
  target.lineTo(x, y + r); target.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5);
  return target;
}
// Extrude a plan-view shape upward: shape y becomes world -z.
function slab(shape, h, bevel = 0.05) {
  const g = new ExtrudeGeometry(shape, { depth: h - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 14 });
  g.translate(0, 0, bevel); g.rotateX(-Math.PI / 2);
  return g;
}
function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); return c;
}
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export function buildEcu() {
  // cast grain, shared by every aluminium part
  const grain = new CanvasTexture(canvas(256, 256, (x, w, h) => {
    const im = x.createImageData(w, h); for (let i = 0; i < im.data.length; i += 4) { const v = 118 + rnd() * 36; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } x.putImageData(im, 0, 0);
  })); grain.wrapS = grain.wrapT = RepeatWrapping; grain.repeat.set(0.35, 0.35);

  const M = {
    alu: new MeshStandardMaterial({ color: 0xb4bbbd, metalness: 0.86, roughness: 0.46, bumpMap: grain, bumpScale: 0.35 }),
    aluIn: new MeshStandardMaterial({ color: 0x9aa2a4, metalness: 0.8, roughness: 0.6 }),
    steel: new MeshStandardMaterial({ color: 0xdfe3e4, metalness: 1, roughness: 0.24 }),
    gold: new MeshStandardMaterial({ color: 0xe0b04c, metalness: 1, roughness: 0.28 }),
    solder: new MeshStandardMaterial({ color: 0xd5dadd, metalness: 0.95, roughness: 0.32 }),
    epoxy: new MeshStandardMaterial({ color: 0x16191a, metalness: 0.1, roughness: 0.52 }),
    plastic: new MeshStandardMaterial({ color: 0x1b1f20, metalness: 0.05, roughness: 0.42 }),
    gasket: new MeshPhysicalMaterial({ color: ORANGE, roughness: 0.5, clearcoat: 0.25, emissive: ORANGE, emissiveIntensity: 0.12 }),
    edge: new MeshStandardMaterial({ color: 0x1c5b41, roughness: 0.6 }),
    ceramic: new MeshStandardMaterial({ color: 0x8d7a63, roughness: 0.6 }),
    res: new MeshStandardMaterial({ color: 0x202426, roughness: 0.5 }),
    mark: new MeshBasicMaterial({ color: ORANGE, transparent: true, opacity: 0 }),
  };
  const add = (g, geo, mat, x = 0, y = 0, z = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const inst = (g, geo, mat, list) => {
    const m = new InstancedMesh(geo, mat, list.length), q = new Quaternion(), up = new Vector3(0, 1, 0), s = new Vector3(1, 1, 1), t = new Matrix4();
    list.forEach(([x, y, z, r = 0], i) => m.setMatrixAt(i, t.compose(new Vector3(x, y, z), q.setFromAxisAngle(up, r), s)));
    m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };

  const root = new Group();
  const P = {}; ['base', 'pcb', 'connector', 'memory', 'processor', 'gasket', 'cover'].forEach((n) => { P[n] = new Group(); root.add(P[n]); });

  /* ---- base tray ---- */
  {
    const floor = rrect(new Shape(), W, D, 0.7); add(P.base, slab(floor, 0.22, 0.06), M.alu, 0, -0.95);
    // wall ring, open at the front where the connector passes
    const s = new Shape(), w = W / 2, d = D / 2, r = 0.7, t = 0.32, gap = 3.35, ri = r - t;
    s.moveTo(gap, -d); s.lineTo(w - r, -d); s.absarc(w - r, -d + r, r, -Math.PI / 2, 0); s.lineTo(w, d - r); s.absarc(w - r, d - r, r, 0, Math.PI / 2);
    s.lineTo(-w + r, d); s.absarc(-w + r, d - r, r, Math.PI / 2, Math.PI); s.lineTo(-w, -d + r); s.absarc(-w + r, -d + r, r, Math.PI, Math.PI * 1.5);
    s.lineTo(-gap, -d); s.lineTo(-gap, -d + t); s.lineTo(-w + r, -d + t);
    s.absarc(-w + r, -d + r, ri, Math.PI * 1.5, Math.PI, true); s.lineTo(-w + t, d - r); s.absarc(-w + r, d - r, ri, Math.PI, Math.PI / 2, true);
    s.lineTo(w - r, d - t); s.absarc(w - r, d - r, ri, Math.PI / 2, 0, true); s.lineTo(w - t, -d + r); s.absarc(w - r, -d + r, ri, 0, -Math.PI / 2, true); s.lineTo(gap, -d + t);
    add(P.base, slab(s, 1.0, 0.04), M.alu, 0, -0.75);
    // mounting ears
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const e = new Shape(); const R = 0.62; e.moveTo(-R, 0); e.lineTo(-R, 0.55); e.absarc(0, 0.55, R, Math.PI, 0, true); e.lineTo(R, 0); e.closePath();
      const h = new Path(); h.absarc(0, 0.6, 0.27, 0, Math.PI * 2); e.holes.push(h);
      const m = add(P.base, slab(e, 0.26, 0.05), M.alu, sx * (W / 2 - 0.12), -0.95, sz * 2.35); m.rotation.y = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
    });
    // standoffs and floor ribs
    [[-4.1, -2.8], [4.1, -2.8], [-4.1, 2.1], [4.1, 2.1]].forEach(([x, z]) => add(P.base, new CylinderGeometry(0.3, 0.34, 0.55, 24), M.aluIn, x, -0.5, z));
    for (let i = -3; i <= 3; i++) add(P.base, new BoxGeometry(0.1, 0.16, 5.4), M.aluIn, i * 1.15, -0.68, -0.4);
  }

  /* ---- board ---- */
  const bw = 9.1, bd = 6.5;
  {
    const tex = new CanvasTexture(canvas(2048, Math.round(2048 * bd / bw), (x, w, h) => {
      const u = w / bw; x.fillStyle = '#12694a'; x.fillRect(0, 0, w, h);
      x.lineCap = x.lineJoin = 'round';
      const px = (a) => (a + bw / 2) * u, pz = (a) => (a + bd / 2) * u;
      // pours
      x.fillStyle = '#157553'; x.fillRect(px(-4.3), pz(1.2), 3.6 * u, 1.3 * u); x.fillRect(px(2.6), pz(-2.9), 1.7 * u, 2.4 * u);
      // routed buses, 45 degree corners
      const bus = (pts, n, gap, wd, c) => { for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * gap; x.strokeStyle = c; x.lineWidth = wd * u; x.beginPath(); pts.forEach(([a, b, ox = 1, oz = 1], k) => x[k ? 'lineTo' : 'moveTo'](px(a + o * ox), pz(b + o * oz))); x.stroke(); } };
      const T = '#2f9a72', T2 = '#23855f';
      bus([[-0.2, 0.9, 1, 0], [-0.2, 1.5, 1, 0.4], [-1.4, 2.4, 1, 0.4], [-1.4, 3.2, 1, 0]], 13, 0.13, 0.035, T);
      bus([[0.9, 0.9, 1, 0], [0.9, 1.6, 1, -0.4], [2.0, 2.4, 1, -0.4], [2.0, 3.2, 1, 0]], 11, 0.13, 0.035, T);
      bus([[1.7, -0.5, 0, 1], [2.3, -0.5, -0.4, 1], [2.7, -0.9, -0.4, 1], [3.6, -0.9, 0, 1]], 12, 0.1, 0.03, T);
      bus([[-1.3, -0.5, 0, 1], [-2.0, -0.5, 0.4, 1], [-2.6, -1.1, 0.4, 1], [-4.2, -1.1, 0, 1]], 9, 0.11, 0.035, T2);
      bus([[0.2, -1.6, 1, 0], [0.2, -2.2, 1, 0.4], [-0.6, -3.0, 1, 0.4]], 10, 0.12, 0.03, T2);
      bus([[-4.2, 0.2, 0, 1], [-2.8, 0.2, 0, 1], [-2.2, 0.8, -0.4, 1], [-2.2, 1.3, 1, 0]], 5, 0.14, 0.06, T2);
      // vias
      for (let i = 0; i < 260; i++) { const a = px((rnd() - 0.5) * 8.6), b = pz((rnd() - 0.5) * 6); x.fillStyle = '#d9b665'; x.beginPath(); x.arc(a, b, 0.034 * u, 0, 7); x.fill(); x.fillStyle = '#0c3b2b'; x.beginPath(); x.arc(a, b, 0.015 * u, 0, 7); x.fill(); }
      // mounting rings
      [[-4.1, -2.8], [4.1, -2.8], [-4.1, 2.1], [4.1, 2.1]].forEach(([a, b]) => { x.fillStyle = '#d9b665'; x.beginPath(); x.arc(px(a), pz(b), 0.34 * u, 0, 7); x.fill(); x.fillStyle = '#c9ced0'; x.beginPath(); x.arc(px(a), pz(b), 0.2 * u, 0, 7); x.fill(); });
      // silkscreen
      x.strokeStyle = x.fillStyle = '#e8f3ec'; x.lineWidth = 0.025 * u;
      x.strokeRect(px(-1.4), pz(-1.75), 3.1 * u, 2.6 * u);
      [[-3.95, -2.3], [-3.95, -0.75]].forEach(([a, b]) => x.strokeRect(px(a), pz(b), 1.7 * u, 1.3 * u));
      x.font = `600 ${0.24 * u}px sans-serif`;
      [['U1', -1.4, -1.84], ['U2', -3.95, -2.38], ['U3', -3.95, -0.83], ['L1', 2.7, 0.42], ['Q1', 3.4, 1.6], ['J1', -0.2, 3.1], ['C4', 2.5, -2.98]].forEach(([t, a, b]) => x.fillText(t, px(a), pz(b)));
      x.font = `700 ${0.34 * u}px sans-serif`; x.fillText('SJA', px(-4.0), pz(2.95) - 0.5 * u);
    }));
    tex.colorSpace = SRGBColorSpace; tex.anisotropy = 8;
    const s = rrect(new Shape(), bw, bd, 0.45);
    add(P.pcb, slab(s, 0.14, 0.02), M.edge, 0, -0.18);
    const top = new Mesh(new PlaneGeometry(bw - 0.06, bd - 0.06), new MeshPhysicalMaterial({ map: tex, roughness: 0.42, metalness: 0.05, clearcoat: 0.5, clearcoatRoughness: 0.35 }));
    top.rotation.x = -Math.PI / 2; top.position.y = -0.036; top.receiveShadow = true;
    // round the plane's corners to match the slab
    const a = document.createElement('canvas'); a.width = 1024; a.height = Math.round(1024 * bd / bw); const ax = a.getContext('2d'); ax.fillStyle = '#000'; ax.fillRect(0, 0, a.width, a.height); ax.fillStyle = '#fff'; ax.beginPath(); ax.roundRect(0, 0, a.width, a.height, 0.45 / bw * 1024); ax.fill();
    top.material.alphaMap = new CanvasTexture(a); top.material.alphaTest = 0.5;
    P.pcb.add(top);

    // passives
    const caps = [], ends = [], rs = [], rends = [];
    const row = (x, z, n, dx, dz, r, L = caps, E = ends) => { for (let i = 0; i < n; i++) { const a2 = x + dx * i, b = z + dz * i; L.push([a2, 0.02, b, r]); const c = Math.cos(r) * 0.11, sn = -Math.sin(r) * 0.11; E.push([a2 + c, 0.02, b + sn, r], [a2 - c, 0.02, b - sn, r]); } };
    row(-1.1, -2.1, 9, 0.32, 0, Math.PI / 2); row(1.95, -1.6, 8, 0, 0.3, 0); row(-1.75, -1.5, 7, 0, 0.32, 0);
    row(-1.1, 1.15, 9, 0.32, 0, Math.PI / 2, rs, rends); row(-3.9, 0.95, 8, 0.26, 0, Math.PI / 2, rs, rends); row(2.4, 1.6, 4, 0.26, 0, Math.PI / 2, rs, rends);
    inst(P.pcb, new BoxGeometry(0.2, 0.13, 0.15), M.ceramic, caps); inst(P.pcb, new BoxGeometry(0.06, 0.14, 0.16), M.solder, ends);
    inst(P.pcb, new BoxGeometry(0.2, 0.08, 0.15), M.res, rs); inst(P.pcb, new BoxGeometry(0.06, 0.09, 0.16), M.solder, rends);
    // electrolytics
    [[2.95, -2.25], [3.85, -2.25], [2.95, -1.35], [3.85, -1.35]].forEach(([x, z]) => {
      add(P.pcb, new RoundedBoxGeometry(0.78, 0.12, 0.78, 2, 0.05), M.plastic, x, 0.02, z); add(P.pcb, new CylinderGeometry(0.34, 0.34, 0.62, 32), M.steel, x, 0.38, z);
      const band = add(P.pcb, new CylinderGeometry(0.344, 0.344, 0.6, 32, 1, true, 0, 1.3), M.epoxy, x, 0.38, z); band.castShadow = false;
    });
    // inductor, power transistors, crystal, driver
    add(P.pcb, new RoundedBoxGeometry(1.15, 0.5, 1.0, 3, 0.1), M.epoxy, 3.3, 0.2, 0.0); add(P.pcb, new CylinderGeometry(0.36, 0.36, 0.06, 32), M.res, 3.3, 0.46, 0);
    [2.75, 3.65].forEach((x) => { add(P.pcb, new RoundedBoxGeometry(0.62, 0.2, 0.56, 2, 0.04), M.epoxy, x, 0.06, 1.15); add(P.pcb, new BoxGeometry(0.56, 0.06, 0.2), M.solder, x, 0.0, 0.8); });
    add(P.pcb, new RoundedBoxGeometry(0.7, 0.2, 0.3, 3, 0.09), M.steel, -2.0, 0.07, 1.75);
    add(P.pcb, new RoundedBoxGeometry(0.9, 0.18, 0.5, 2, 0.03), M.epoxy, -3.4, 0.06, 1.65);
    inst(P.pcb, new BoxGeometry(0.06, 0.05, 0.12), M.solder, Array.from({ length: 14 }, (_, i) => [-3.75 + (i % 7) * 0.117, -0.01, i < 7 ? 1.36 : 1.94]));
  }

  /* ---- chips ---- */
  const chipTop = (lines, w, h) => { const t = new CanvasTexture(canvas(512, Math.round(512 * h / w), (x, cw, ch) => { x.fillStyle = '#c9d2d2'; x.textAlign = 'left'; lines.forEach(([s, size, a, b, wt = 500]) => { x.font = `${wt} ${size}px sans-serif`; x.fillText(s, a * cw, b * ch); }); x.strokeStyle = '#7b8686'; x.lineWidth = 4; x.beginPath(); x.arc(cw * 0.9, ch * 0.13, 13, 0, 7); x.stroke(); })); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };
  const decal = (g, t, w, h, x, y, z) => { const m = new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); g.add(m); return m; };
  {
    const g = P.processor, cx = 0.15, cz = -0.45;
    add(g, new RoundedBoxGeometry(2.3, 0.26, 2.0, 3, 0.05), M.epoxy, cx, 0.13, cz);
    add(g, new RoundedBoxGeometry(1.35, 0.1, 1.15, 3, 0.05), M.steel, cx, 0.29, cz);
    const leads = []; for (let i = 0; i < 17; i++) { const o = (i - 8) * 0.122; leads.push([cx + o, 0.03, cz - 1.08], [cx + o, 0.03, cz + 1.08]); }
    const side = []; for (let i = 0; i < 14; i++) { const o = (i - 6.5) * 0.125; side.push([cx - 1.23, 0.03, cz + o], [cx + 1.23, 0.03, cz + o]); }
    inst(g, new BoxGeometry(0.06, 0.06, 0.24), M.solder, leads); inst(g, new BoxGeometry(0.24, 0.06, 0.06), M.solder, side);
    decal(g, chipTop([['AI', 150, 0.2, 0.62, 700]], 1.2, 1), 1.2, 1.0, cx, 0.345, cz).material.color.set(0x23292a);
  }
  {
    const g = P.memory;
    [[-3.1, -1.65], [-3.1, -0.1]].forEach(([x, z], i) => {
      add(g, new RoundedBoxGeometry(1.42, 0.22, 1.05, 3, 0.04), M.epoxy, x, 0.11, z);
      decal(g, chipTop([['FLASH', 96, 0.08, 0.42, 700], [i ? 'FW · B' : 'FW · A', 58, 0.08, 0.72]], 1.35, 1), 1.35, 1.0, x, 0.224, z);
      const l = []; for (let k = 0; k < 10; k++) l.push([x - 0.58 + k * 0.13, 0.02, z - 0.6], [x - 0.58 + k * 0.13, 0.02, z + 0.6]);
      inst(g, new BoxGeometry(0.055, 0.05, 0.2), M.solder, l);
    });
    // inspection frame, lit only when the page is talking about this part
    const f = rrect(new Shape(), 2.15, 3.35, 0.2); f.holes.push(rrect(new Path(), 2.03, 3.23, 0.15));
    const m = new Mesh(slab(f, 0.03, 0), M.mark); m.position.set(-3.1, 0.26, -0.87); g.add(m);
  }

  /* ---- connector ---- */
  {
    const g = P.connector, z0 = D / 2;
    add(g, new RoundedBoxGeometry(6.6, 1.32, 0.34, 3, 0.1), M.plastic, 0, 0.02, z0 - 0.02);
    add(g, new RoundedBoxGeometry(6.2, 0.9, 1.0, 3, 0.1), M.plastic, 0, 0.12, z0 - 0.7);
    [-1.62, 1.62].forEach((cx) => {
      const o = rrect(new Shape(), 3.0, 1.16, 0.22); o.holes.push(rrect(new Path(), 2.68, 0.84, 0.14));
      const shroud = new ExtrudeGeometry(o, { depth: 1.15, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.025, bevelSegments: 2, curveSegments: 10 });
      add(g, shroud, M.plastic, cx, 0.03, z0 + 0.12);
      add(g, new BoxGeometry(2.7, 0.86, 0.06), M.epoxy, cx, 0.03, z0 + 0.18);
      add(g, new RoundedBoxGeometry(0.7, 0.16, 0.7, 2, 0.04), M.plastic, cx, 0.68, z0 + 0.75);
      const pins = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) pins.push([cx - 1.13 + c * 0.25, -0.22 + r * 0.25, z0 + 0.55]);
      inst(g, new BoxGeometry(0.075, 0.075, 0.8), M.gold, pins);
    });
    inst(g, new BoxGeometry(0.06, 0.06, 0.5), M.gold, Array.from({ length: 36 }, (_, i) => [-3.0 + i * 0.171, -0.08, z0 - 1.35]));
  }

  /* ---- gasket, cover ---- */
  { const s = rrect(new Shape(), W - 0.14, D - 0.14, 0.62); s.holes.push(rrect(new Path(), W - 0.52, D - 0.52, 0.45)); add(P.gasket, slab(s, 0.12, 0.045), M.gasket, 0, 0.24); }
  {
    const g = P.cover, y = 0.36;
    add(g, slab(rrect(new Shape(), W, D, 0.7), 0.26, 0.07), M.alu, 0, y);
    add(g, slab(rrect(new Shape(), W - 1.0, D - 1.0, 0.5), 0.22, 0.08), M.alu, 0, y + 0.22);
    for (let i = 0; i < 12; i++) add(g, new RoundedBoxGeometry(8.2, 0.52, 0.15, 2, 0.06), M.alu, 0, y + 0.62, -2.85 + i * 0.325);
    // label pad
    add(g, slab(rrect(new Shape(), 8.2, 1.5, 0.2), 0.12, 0.04), M.aluIn, 0, y + 0.4, 2.05);
    const text = (fg, bg) => canvas(2048, 340, (x, w, h) => { if (bg) { x.fillStyle = bg; x.fillRect(0, 0, w, h); } x.fillStyle = fg; x.textBaseline = 'middle'; x.font = '700 190px "Funnel Display", sans-serif'; x.fillText('S J Alan', 70, h * 0.53); x.font = '500 84px "Funnel Display", sans-serif'; x.fillText('Engineer, program lead', 900, h * 0.56); });
    const t1 = new CanvasTexture(text('#1b2422')); t1.colorSpace = SRGBColorSpace; t1.anisotropy = 8;
    decal(g, t1, 8.0, 1.33, 0, y + 0.53, 2.05);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const x = a * 4.62, z = b * 3.32; add(g, new CylinderGeometry(0.24, 0.24, 0.16, 28), M.steel, x, y + 0.33, z); add(g, new CylinderGeometry(0.11, 0.11, 0.02, 6), M.epoxy, x, y + 0.415, z).castShadow = false; });
  }
  const seg = (v, a, b) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  // lid 0..1 lifts the cover away, mark 0..1 frames the firmware chips
  return { root, parts: P, set(lid, mark) {
    P.cover.position.y = seg(lid, 0, 1) * 7; P.gasket.position.y = seg(lid, 0.05, 1) * 6; P.cover.visible = P.gasket.visible = lid < 0.98;
    P.memory.position.y = mark * 0.34; M.mark.opacity = mark; M.mark.visible = mark > 0.01;
  } };
}
