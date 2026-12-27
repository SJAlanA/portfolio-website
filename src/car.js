// An unbranded late-sixties style fastback, modelled in code. Metres, +x is forward.
// Shapes are lofted from side and plan curves. Glass, shut lines, stripes and the
// wheel openings are drawn in the paint shader, so every edge stays crisp.
import {
  Group, Mesh, InstancedMesh, Matrix4, Vector3, Quaternion, Euler, Color, BufferGeometry, Float32BufferAttribute, DoubleSide,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, CylinderGeometry, BoxGeometry, TorusGeometry, LatheGeometry, Vector2, TubeGeometry, CatmullRomCurve3,
  Shape, Path, ExtrudeGeometry, SphereGeometry, CapsuleGeometry, PlaneGeometry, CanvasTexture, SRGBColorSpace, Sprite, SpriteMaterial,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export const PAINTS = { white: ['#E4E6DF', '#0C4A38'], green: ['#0E4A37', '#F1F2EC'], black: ['#101514', '#FF6A2B'], orange: ['#F2571A', '#101514'] };
const FX = 1.4, RX = -1.34, WR = 0.338, TRACK = 0.775, ARCH = 0.385;

// monotone cubic through [x, value] pairs
function curve(p) {
  p = p.slice().sort((a, b) => a[0] - b[0]); const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2]; for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 / (1 / d[i - 1] + 1 / d[i]);
  return (x) => { if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1]; let i = 0; while (x > p[i + 1][0]) i++; const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * p[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * p[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ss = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t;

/* ---- body curves ---- */
const top = curve([[2.35, 0.765], [2.2, 0.8], [1.9, 0.835], [1.4, 0.872], [0.9, 0.9], [0.6, 0.912], [0, 0.915], [-0.9, 0.93], [-1.6, 0.945], [-2.05, 0.94], [-2.24, 0.955], [-2.35, 0.965]]);
const sh = curve([[2.35, 0.75], [2.0, 0.79], [1.4, 0.822], [0.6, 0.826], [-0.3, 0.828], [-0.8, 0.852], [-1.3, 0.888], [-1.9, 0.892], [-2.35, 0.905]]);
const wid = curve([[2.35, 0.8], [2.2, 0.842], [1.9, 0.872], [1.4, 0.893], [0.7, 0.878], [0, 0.872], [-0.6, 0.88], [-1.2, 0.918], [-1.6, 0.914], [-2.0, 0.882], [-2.35, 0.835]]);
const bot = curve([[2.35, 0.34], [2.2, 0.27], [1.9, 0.215], [1.2, 0.2], [-1.2, 0.205], [-1.8, 0.235], [-2.1, 0.3], [-2.35, 0.39]]);
let N = 132;
function section(x) { // half section, bottom centre to top centre
  const yb = bot(x), ys = sh(x), yt = top(x), w = wid(x), H = ys - yb;
  const P = [[0, yb], [0.55 * w, yb], [0.86 * w, yb + 0.004], [0.935 * w, yb + 0.035], [0.962 * w, yb + 0.1], [0.988 * w, yb + H * 0.42], [1.0 * w, yb + H * 0.66], [0.997 * w, yb + H * 0.72], [0.974 * w, ys - 0.045], [0.952 * w, ys - 0.012], [0.915 * w, ys + 0.008], [0.78 * w, mix(ys, yt, 0.42) + 0.012], [0.42 * w, mix(ys, yt, 0.88) + 0.004], [0, yt]];
  const c = new CatmullRomCurve3(P.map(([z, y]) => new Vector3(z, y, 0)), false, 'centripetal'); const out = [];
  for (let i = 0; i <= N; i++) { const t = i / N; const v = c.getPoint(t); out.push([Math.max(0, v.x), v.y]); } return out;
}
function deform(x, y, z) {
  const yb = bot(x), yt = top(x), w = wid(x), t = clamp((y - yb) / (yt - yb));
  // sculpted flank: a scoop that deepens toward the rear wheel, then stops
  if (y > 0.36 && y < 0.72 && z > 0.6) { const u = ss(0.95, -0.55, x) * (1 - ss(-0.66, -0.74, x)); const lo = mix(0.52, 0.42, ss(0.9, -0.7, x)), hi = mix(0.6, 0.66, ss(0.9, -0.7, x)); z -= 0.036 * u * ss(lo - 0.07, lo + 0.11, y) * (1 - ss(hi - 0.02, hi + 0.012, y)); }
  if (t > 0.85) { y += 0.03 * (1 - ss(0.2, 0.3, z)) * ss(0.62, 0.95, x) * (1 - ss(1.5, 2.15, x)); } // power bulge
  let dx = 0; const f = ss(1.95, 2.35, x), r = ss(-1.95, -2.35, x);
  dx -= f * (0.13 * Math.pow(1 - t, 1.3) + 0.075 * (z / w) ** 2 + 0.02 * ss(0.93, 1, t)); dx += r * (0.14 * Math.pow(1 - t, 1.2) + 0.05 * (z / w) ** 2);
  // wheel arches flare a touch
  for (const ax of [FX, RX]) { const q = Math.hypot(x - ax, y - WR); if (z > 0.6 && y < 0.8) z += 0.016 * Math.exp(-(((q - ARCH - 0.02) / 0.055) ** 2)); }
  return [x + dx, y, z];
}
function grid(rows, close) { // rows of half sections -> mirrored surface, attribute s = position round the section
  const pos = [], part = [], idx = [], C = rows[0].length * 2 - 1;
  rows.forEach((r) => { for (let i = r.length - 1; i > 0; i--) { pos.push(r[i][0], r[i][1], -r[i][2]); part.push(r[i][3] ?? 0); } r.forEach((v) => { pos.push(v[0], v[1], v[2]); part.push(v[3] ?? 0); }); });
  for (let a = 0; a < rows.length - 1; a++) for (let b = 0; b < C - 1; b++) { const i = a * C + b, j = i + C; close ? idx.push(i, i + 1, j, i + 1, j + 1, j) : idx.push(i, j, i + 1, i + 1, j, j + 1); }
  const g = new BufferGeometry(); g.setAttribute('position', new Float32BufferAttribute(pos, 3)); g.setAttribute('aS', new Float32BufferAttribute(part, 1)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const steps = (n) => Array.from({ length: n + 1 }, (_, i) => mix(2.35, -2.35, i / n)); let XS = steps(230);
const shell = () => grid(XS.map((x) => section(x).map(([z, y]) => [...deform(x, y, z), 0])), true);
const cap = (x) => { const s = section(x), cy = mix(bot(x), top(x), 0.5), rows = []; for (let k = 0; k <= 14; k++) { const q = 1 - k / 14; rows.push(s.map(([z, y]) => [...deform(x, cy + (y - cy) * q, z * q), 0])); } return grid(rows, x > 0 ? false : true); };

/* ---- cabin ---- */
const cT = curve([[0.8, 0.9], [0.62, 0.985], [0.36, 1.125], [0.14, 1.232], [-0.04, 1.278], [-0.3, 1.298], [-0.6, 1.296], [-0.9, 1.262], [-1.2, 1.195], [-1.5, 1.112], [-1.8, 1.02], [-2.04, 0.945], [-2.1, 0.925]]);
const cB = curve([[0.8, 0.68], [0.5, 0.745], [0.1, 0.77], [-0.5, 0.785], [-1.0, 0.785], [-1.5, 0.755], [-2.1, 0.69]]);
const cR = curve([[0.8, 0.66], [0.4, 0.625], [0.05, 0.568], [-0.5, 0.56], [-1.0, 0.565], [-1.5, 0.585], [-2.1, 0.63]]);
function cabin() {
  const rows = []; for (let i = 0; i <= 150; i++) {
    const x = mix(0.8, -2.1, i / 150), yT = cT(x), y0 = Math.min(yT - 0.02, sh(x) - 0.012), wb = cB(x), wr = cR(x), r = [], h = yT - y0;
    const c = new CatmullRomCurve3([[wb + 0.02, y0 - 0.02], [wb, y0 + h * 0.08], [mix(wb, wr, 0.42), y0 + h * 0.46], [wr + 0.02, y0 + h * 0.84], [wr - 0.03, y0 + h * 0.93], [wr * 0.78, y0 + h * 0.972], [wr * 0.4, y0 + h * 0.994], [0, yT]].map(([z, y]) => new Vector3(z, y, 0)), false, 'centripetal');
    for (let k = 0; k <= 48; k++) { const t = k / 48, v = c.getPoint(t); r.push([x, v.y, Math.max(0, v.x), t * 7]); } rows.push(r);
  }
  return grid(rows, true);
}

/* ---- paint shader ---- */
const GLSL = /* glsl */`
varying vec3 vP; varying float vS; varying vec3 vNo; uniform vec3 uStripe; uniform float uCabin;
float poly4(vec2 p, vec2 a, vec2 b, vec2 c, vec2 d){ // signed distance, convex, clockwise or not
  vec2 v[4]; v[0]=a; v[1]=b; v[2]=c; v[3]=d; float dd=dot(p-v[0],p-v[0]); float s=1.;
  for(int i=0;i<4;i++){ vec2 vi=v[i], vj=v[(i+3)%4]; vec2 e=vj-vi, w=p-vi; vec2 q=w-e*clamp(dot(w,e)/dot(e,e),0.,1.); dd=min(dd,dot(q,q)); bvec3 k=bvec3(p.y>=vi.y,p.y<vj.y,e.x*w.y>e.y*w.x); if(all(k)||all(not(k))) s*=-1.; } return s*sqrt(dd); }
float rbox(vec2 p, vec2 b, float r){ vec2 q=abs(p)-b+r; return min(max(q.x,q.y),0.)+length(max(q,0.))-r; }
float aa(float d){ float w=max(fwidth(d),1e-5); return 1.-smoothstep(-w,w,d); }
float ln(float d,float t){ return aa(abs(d)-t); }
`;
function paint(cabinFlag, U) {
  const m = new MeshPhysicalMaterial({ color: '#ffffff', metalness: 0.0, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.035, side: DoubleSide, envMapIntensity: 1 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uStripe = U.stripe; s.uniforms.uCabin = { value: cabinFlag };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aS; varying vec3 vP; varying float vS; varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vS = aS; vNo = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL)
      .replace('#include <map_fragment>', /* glsl */`
        float glass = 0., chrome = 0., dark = 0.; float az = abs(vP.z); vec2 sp = vP.xy; vec3 no = normalize(vNo);
        if (uCabin < .5) {
          if (az > .5) { if (length(sp - vec2(${FX}, ${WR})) < ${ARCH} || length(sp - vec2(${RX}, ${WR})) < ${ARCH}) discard; }
          if (vP.x > 2.0 && no.x > .55) { // nose: grille opening
            float g = rbox(vec2(vP.z, vP.y - .628), vec2(.565, .088), .03); if (g < 0.) discard; chrome = max(chrome, aa(g - .012)); 
            float l = length(vec2(az - .672, vP.y - .632)) - .083; if (l < 0.) discard; dark = max(dark, ln(l - .006, .005));
            float v = rbox(vec2(vP.z, vP.y - .405), vec2(.42, .035), .03); if (v < 0.) discard;
          }
          if (vP.x < -2.0 && no.x < -.5) dark = max(dark, aa(rbox(vec2(vP.z, vP.y - .735), vec2(.735, .098), .025)) );
          if (no.y < .75 && az > .6) { float d = poly4(sp, vec2(.70,.88), vec2(.64,.275), vec2(-.50,.275), vec2(-.60,.88)); if (vP.y < .845) dark = max(dark, ln(d, .0035)); }
          if (no.y > .5 && vP.y > .75) { float d = poly4(vec2(vP.x, az), vec2(2.16,-.4), vec2(2.16,.66), vec2(.80,.70), vec2(.80,-.4)); dark = max(dark, ln(d, .0035) * step(.03, vP.x)); 
            float t = poly4(vec2(vP.x, az), vec2(-2.06,-.4), vec2(-2.06,.69), vec2(-2.27,.67), vec2(-2.27,-.4)); dark = max(dark, ln(t, .003)); 
            for (int i=0;i<2;i++) { float h = rbox(vec2(vP.x - 1.28, az - .43 - float(i)*0.), vec2(.13, .05), .02); if (i==0) dark = max(dark, aa(h) * step(.35, fract((vP.x) * 26.))); } }
          if (no.y < .5 && az > .7) dark = max(dark, aa(rbox(sp - vec2(-.705, .545), vec2(.022, .085), .015)));
        } else {
          if (vS < 3.6) { // side glass
            float d = max(poly4(sp, vec2(.56,.905), vec2(.10,1.228), vec2(-.52,1.262), vec2(-.64,.905)), vP.y - 1.232) ; glass = max(glass, aa(d)); chrome = max(chrome, ln(d - .008, .007)); 
            dark = max(dark, ln(vP.x + .30 + (vP.y-.9)*.1, .006) * glass);
            for (int i=0;i<3;i++) dark = max(dark, aa(rbox(sp - vec2(-.80 - float(i)*.085 - (vP.y-1.)*.25, 1.035 - float(i)*.012), vec2(.022, .085 - float(i)*.012), .02)));
          }
          if (vS > 3.1) {
            float f = poly4(vec2(vP.x, az), vec2(.735,-1.), vec2(.735,.635), vec2(.115,.525), vec2(.115,-1.)); glass = max(glass, aa(f)); chrome = max(chrome, ln(f - .008, .007));
            float r = poly4(vec2(vP.x, az), vec2(-.98,-1.), vec2(-.98,.485), vec2(-1.80,.525), vec2(-1.80,-1.)); glass = max(glass, aa(r)); chrome = max(chrome, ln(r - .008, .007));
          }
        }
        float stripe = aa(abs(az - .165) - .088) * smoothstep(.12, .2, no.y + (uCabin < .5 && abs(vP.x) > 2.2 ? 1. : 0.));
        if (uCabin < .5 && no.y < .4 && az > .6) stripe = max(aa(abs(vP.y - .335) - .026), aa(abs(vP.y - .288) - .007)) * step(-.94, vP.x) * step(vP.x, .99);
        diffuseColor.rgb = mix(diffuseColor.rgb, uStripe, stripe);
        chrome *= 1. - glass; dark *= 1. - chrome;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.02,.034,.032), glass); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.85), chrome); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.008), dark);
        if (!gl_FrontFacing) { diffuseColor.rgb = vec3(.035,.045,.042); }
      `)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .06, max(glass, chrome)); roughnessFactor = mix(roughnessFactor, .7, dark); if(!gl_FrontFacing) roughnessFactor=.85;')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 1., chrome);')
      .replace('#include <clearcoat_normal_fragment_begin>', '#include <clearcoat_normal_fragment_begin>')
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\nmaterial.clearcoat *= gl_FrontFacing ? 1. - .9*dark : 0.;');
  };
  m.customProgramCacheKey = () => 'car' + cabinFlag; return m;
}

export function buildCar({ paint: pn = 'white', mobile = false, ecu = null } = {}) {
  N = mobile ? 92 : 132; XS = steps(mobile ? 150 : 230);
  const U = { stripe: { value: new Color(PAINTS[pn][1]) } }, bodyM = paint(0, U), cabM = paint(1, U);
  const M = {
    chrome: new MeshStandardMaterial({ color: 0xe8ecec, metalness: 1, roughness: 0.09 }), alu: new MeshStandardMaterial({ color: 0xaab2b4, metalness: 0.9, roughness: 0.38 }), steel: new MeshStandardMaterial({ color: 0x545c5d, metalness: 0.85, roughness: 0.45 }),
    black: new MeshStandardMaterial({ color: 0x15191a, roughness: 0.55, metalness: 0.2 }), frame: new MeshStandardMaterial({ color: 0x3a4445, roughness: 0.42, metalness: 0.55 }), rubber: new MeshStandardMaterial({ color: 0x141616, roughness: 0.82 }), void: new MeshBasicMaterial({ color: 0x050707 }),
    orange: new MeshPhysicalMaterial({ color: 0xff6a2b, roughness: 0.38, clearcoat: 0.6, emissive: 0xff6a2b, emissiveIntensity: 0.12 }), leather: new MeshStandardMaterial({ color: 0x8a5a35, roughness: 0.6 }), green: new MeshStandardMaterial({ color: 0x15694a, roughness: 0.45 }),
    lens: new MeshPhysicalMaterial({ color: 0xf4f8f8, roughness: 0.08, metalness: 0.35, clearcoat: 1, emissive: 0xfff1d6, emissiveIntensity: 0.05 }), tail: new MeshPhysicalMaterial({ color: 0xb01208, roughness: 0.2, clearcoat: 1, emissive: 0xff1c08, emissiveIntensity: 0.12 }), amber: new MeshPhysicalMaterial({ color: 0xff8a1e, roughness: 0.2, clearcoat: 1 }),
  };
  M.spoke = new MeshStandardMaterial({ color: 0xc9cfcf, metalness: 0.75, roughness: 0.32 });
  const root = new Group(), P = {}; ['chassis', 'wiring', 'security', 'ai', 'body'].forEach((n) => { P[n] = new Group(); root.add(P[n]); });
  const add = (g, geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const m = new Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  const tube = (g, pts, r, mat, seg = 60) => add(g, new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p)), false, 'centripetal'), seg, r, 10), mat);

  /* ---- body ---- */
  const b = P.body; add(b, shell(), bodyM); add(b, cap(2.35), bodyM); add(b, cap(-2.35), bodyM); add(b, cabin(), cabM);
  // arch lips and dark wells
  for (const ax of [FX, RX]) for (const s of [1, -1]) {
    const pts = [], skin = (x, y) => { let best = null; const q = section(x).map(([z, yy]) => deform(x, yy, z)); for (let k = 1; k < q.length; k++) { const [, y0, z0] = q[k - 1], [, y1, z1] = q[k]; if ((y - y0) * (y - y1) <= 0 && y1 !== y0) { const z = z0 + (z1 - z0) * (y - y0) / (y1 - y0); if (z > 0.5) best = Math.max(best ?? 0, z); } } return best; };
    for (let k = 0; k <= 60; k++) { const a = mix(-0.27, Math.PI + 0.27, k / 60), x = ax + Math.cos(a) * (ARCH + 0.002), y = WR + Math.sin(a) * (ARCH + 0.002), z = skin(x, y); if (z) pts.push(new Vector3(x, y, s * (z - 0.003))); }
    add(b, new TubeGeometry(new CatmullRomCurve3(pts), 120, 0.009, 8), plain);
    const well = new CylinderGeometry(ARCH + 0.004, ARCH + 0.004, 0.36, 40, 1, true, 0, Math.PI); well.rotateX(Math.PI / 2); well.rotateZ(Math.PI / 2 + (0)); const w = add(b, well, Object.assign(M.black.clone(), { side: DoubleSide }), ax, WR, s * 0.69); w.rotation.z = -Math.PI / 2 + Math.PI / 2; w.castShadow = false;
  }
  function bodyPlain() { return plain; }
  // nose
  add(b, new BoxGeometry(0.02, 0.3, 1.5), M.void, 2.1, 0.6, 0); add(b, new BoxGeometry(0.02, 0.16, 1.3), M.void, 2.1, 0.4, 0);
  for (let i = 0; i < 7; i++) add(b, new BoxGeometry(0.012, 0.006, 1.12), M.steel, 2.2, 0.555 + i * 0.0245, 0); for (let i = -11; i <= 11; i++) add(b, new BoxGeometry(0.01, 0.17, 0.005), M.steel, 2.195, 0.628, i * 0.05);
  const lamp = (x, y, z, r) => { const g = new Group(); g.position.set(x, y, z); g.rotation.y = z * 0.06; b.add(g); const ring = new TorusGeometry(r, 0.009, 12, 48); ring.rotateY(Math.PI / 2); add(g, ring, M.chrome); const l = new SphereGeometry(r * 1.55, 40, 16, 0, Math.PI * 2, 0, 0.68); l.rotateZ(-Math.PI / 2); add(g, l, M.lens, -r * 1.23, 0, 0); };
  for (const s of [1, -1]) { lamp(2.262, 0.632, s * 0.672, 0.078); lamp(2.235, 0.628, s * 0.30, 0.056); add(b, new RoundedBoxGeometry(0.02, 0.03, 0.12, 2, 0.008), M.amber, 2.205, 0.405, s * 0.52, 0, -s * 0.1); }
  // bumpers follow the plan curve of the ends
  const bumper = (x, y, dir, w) => { const pts = []; for (let i = 0; i <= 60; i++) { const z = mix(-w, w, i / 60), q = Math.abs(z / w); pts.push(new Vector3(x - dir * (0.07 * q * q + 0.15 * Math.pow(Math.max(0, q - 0.8) / 0.2, 2)), y, z)); } const c = new CatmullRomCurve3(pts); const s = new Shape(); s.moveTo(-0.036, 0); s.quadraticCurveTo(-0.034, 0.026, 0, 0.03); s.quadraticCurveTo(0.034, 0.026, 0.036, 0); s.quadraticCurveTo(0.034, -0.012, 0, -0.012); s.quadraticCurveTo(-0.034, -0.012, -0.036, 0); const g = new ExtrudeGeometry(s, { steps: 90, bevelEnabled: false, extrudePath: c, curveSegments: 10 }); return add(b, g, M.chrome); };
  bumper(2.285, 0.492, 1, 0.845); bumper(-2.3, 0.565, -1, 0.86);
  // tail
  for (const s of [1, -1]) { for (let i = 0; i < 3; i++) { const z = s * (0.44 + i * 0.105); add(b, new RoundedBoxGeometry(0.03, 0.15, 0.07, 4, 0.012), M.chrome, -2.308 + 0.03 * (z * z), 0.735, z); add(b, new RoundedBoxGeometry(0.036, 0.128, 0.05, 4, 0.012), M.tail, -2.315 + 0.03 * (z * z), 0.735, z); } add(b, new CylinderGeometry(0.036, 0.036, 0.16, 28), M.chrome, -2.2, 0.31, s * 0.48, 0, 0, Math.PI / 2); add(b, new CylinderGeometry(0.029, 0.029, 0.165, 28), M.void, -2.2, 0.31, s * 0.48, 0, 0, Math.PI / 2);
    // mirrors and handles
    add(b, new CapsuleGeometry(0.036, 0.07, 8, 20), plain, 0.42, 0.955, s * 0.9, Math.PI / 2 * 1, 0, 0).scale.set(0.8, 1, 1); add(b, new CylinderGeometry(0.011, 0.014, 0.09, 12), M.chrome, 0.43, 0.9, s * 0.845, s * 0.5, 0, 0); add(b, new CapsuleGeometry(0.009, 0.1, 6, 12), M.chrome, -0.42, 0.772, s * 0.876, 0, 0, Math.PI / 2); }
  add(b, new CylinderGeometry(0.062, 0.062, 0.03, 40), M.chrome, -2.318, 0.735, 0, 0, 0, Math.PI / 2); add(b, new TorusGeometry(0.04, 0.005, 8, 32), M.black, -2.335, 0.735, 0, 0, Math.PI / 2, 0);

  // number plates
  { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const x = cv.getContext('2d'); x.fillStyle = '#EDF1EC'; x.fillRect(0, 0, 512, 128); x.strokeStyle = x.fillStyle = '#08261E'; x.lineWidth = 7; x.beginPath(); x.roundRect(9, 9, 494, 110, 16); x.stroke(); x.font = '700 82px "Funnel Display", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('S J ALAN', 256, 68); const t = new CanvasTexture(cv); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; const m = new MeshStandardMaterial({ map: t, roughness: 0.5 });
    for (const [X, Y, r] of [[2.272, 0.4, 1], [-2.262, 0.44, -1]]) { add(b, new RoundedBoxGeometry(0.014, 0.115, 0.43, 2, 0.006), M.black, X, Y, 0); add(b, new PlaneGeometry(0.41, 0.102), m, X + r * 0.009, Y, 0, 0, r * Math.PI / 2, 0); } }
  // headlight glow, only when the lights are on
  const halo = (() => { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 2, 64, 64, 64); g.addColorStop(0, 'rgba(255,250,228,1)'); g.addColorStop(0.25, 'rgba(255,240,196,.55)'); g.addColorStop(1, 'rgba(255,236,186,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new SpriteMaterial({ map: new CanvasTexture(cv), transparent: true, opacity: 0, depthWrite: false, depthTest: false, toneMapped: false }); })();
  for (const [z, w] of [[0.672, 0.62], [-0.672, 0.62], [0.3, 0.4], [-0.3, 0.4]]) { const sp = new Sprite(halo); sp.position.set(2.27, 0.632, z); sp.renderOrder = 5; sp.scale.setScalar(w); b.add(sp); }

  /* ---- chassis ---- */
  const c = P.chassis;
  { const pl = new Shape(); pl.moveTo(-1.95, -0.62); pl.lineTo(0.95, -0.72); pl.lineTo(1.05, -0.42); pl.lineTo(2.05, -0.42); pl.lineTo(2.05, 0.42); pl.lineTo(1.05, 0.42); pl.lineTo(0.95, 0.72); pl.lineTo(-0.92, 0.72); pl.lineTo(-0.98, 0.5); pl.lineTo(-1.75, 0.5); pl.lineTo(-1.95, 0.62); const p2 = new Shape([[-2.0, -0.6], [-1.8, -0.5], [-0.98, -0.5], [-0.9, -0.74], [0.93, -0.74], [1.0, -0.44], [1.95, -0.42], [1.95, 0.42], [1.0, 0.44], [0.93, 0.74], [-0.9, 0.74], [-0.98, 0.5], [-1.8, 0.5], [-2.0, 0.6]].map((v) => new Vector2(...v)));
    const g = new ExtrudeGeometry(p2, { depth: 0.025, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }); g.rotateX(-Math.PI / 2); add(c, g, M.frame, 0, 0.255, 0); }
  for (const s of [1, -1]) { tube(c, [[2.1, 0.36, s * 0.42], [1.5, 0.36, s * 0.42], [1.0, 0.27, s * 0.5], [0.6, 0.24, s * 0.6], [-0.7, 0.24, s * 0.6], [-1.0, 0.36, s * 0.48], [-1.6, 0.4, s * 0.48], [-2.12, 0.38, s * 0.5]], 0.038, M.frame, 90); tube(c, [[1.2, 0.3, s * 0.22], [0.7, 0.21, s * 0.3], [-0.6, 0.21, s * 0.3], [-1.1, 0.26, s * 0.42], [-1.5, 0.3, s * 0.46], [-2.2, 0.31, s * 0.48]], 0.028, M.alu, 90); add(c, new CapsuleGeometry(0.075, 0.42, 8, 20), M.alu, -0.35, 0.215, s * 0.3, 0, 0, Math.PI / 2); }
  add(c, new CapsuleGeometry(0.1, 2.1, 8, 24), M.frame, -0.1, 0.27, 0, 0, 0, Math.PI / 2); add(c, new CylinderGeometry(0.035, 0.035, 1.5, 16), M.alu, -0.6, 0.31, 0, 0, 0, Math.PI / 2);
  add(c, new SphereGeometry(0.13, 28, 20), M.steel, RX, WR, 0); add(c, new CylinderGeometry(0.04, 0.05, 1.4, 20), M.steel, RX, WR, 0, Math.PI / 2, 0, 0);
  for (const s of [1, -1]) { for (const ax of [FX, RX]) { const coil = []; for (let i = 0; i <= 120; i++) { const a = i / 120 * Math.PI * 2 * 6; coil.push(new Vector3(Math.cos(a) * 0.052, i / 120 * 0.24, Math.sin(a) * 0.052)); } add(c, new TubeGeometry(new CatmullRomCurve3(coil), 260, 0.008, 6), M.orange, ax + (ax > 0 ? 0 : 0.1), 0.38, s * 0.5); add(c, new CylinderGeometry(0.022, 0.022, 0.3, 14), M.alu, ax + (ax > 0 ? 0 : 0.1), 0.5, s * 0.5); }
    tube(c, [[FX - 0.18, 0.3, s * 0.38], [FX, 0.27, s * 0.66], [FX + 0.18, 0.3, s * 0.38]], 0.02, M.steel, 30); }
  add(c, new RoundedBoxGeometry(0.07, 0.36, 0.78, 3, 0.02), M.black, 2.02, 0.52, 0); for (let i = 0; i < 15; i++) add(c, new BoxGeometry(0.075, 0.006, 0.72), M.alu, 2.022, 0.37 + i * 0.021, 0);
  // V8
  { const e = new Group(); e.position.set(1.32, 0.46, 0); c.add(e); add(e, new RoundedBoxGeometry(0.62, 0.26, 0.34, 3, 0.04), M.steel);
    for (const s of [1, -1]) { const h = new Group(); h.position.set(0, 0.13, s * 0.17); h.rotation.x = s * 0.78; e.add(h); add(h, new RoundedBoxGeometry(0.58, 0.14, 0.17, 3, 0.02), M.alu, 0, 0.03, 0); add(h, new RoundedBoxGeometry(0.56, 0.075, 0.13, 4, 0.03), M.orange, 0, 0.135, 0); for (let i = 0; i < 5; i++) add(h, new BoxGeometry(0.008, 0.01, 0.1), M.chrome, -0.2 + i * 0.1, 0.176, 0); for (let i = 0; i < 4; i++) tube(e, [[-0.21 + i * 0.14, 0.14, s * 0.27], [-0.2 + i * 0.13, 0.08, s * 0.36], [-0.24 + i * 0.09, -0.08, s * 0.34], [-0.34, -0.17, s * 0.26]], 0.017, M.alu, 24); }
    add(e, new RoundedBoxGeometry(0.4, 0.1, 0.18, 3, 0.02), M.alu, 0, 0.2, 0); add(e, new CylinderGeometry(0.155, 0.155, 0.06, 48), M.black, 0, 0.29, 0); add(e, new CylinderGeometry(0.165, 0.165, 0.014, 48), M.chrome, 0, 0.326, 0); add(e, new CylinderGeometry(0.165, 0.165, 0.012, 48), M.chrome, 0, 0.256, 0); add(e, new SphereGeometry(0.018, 16, 12), M.chrome, 0, 0.342, 0);
    for (const [y, z, r] of [[-0.03, 0, 0.09], [0.12, 0.13, 0.05], [0.15, -0.14, 0.055]]) add(e, new CylinderGeometry(r, r, 0.03, 32), M.black, 0.35, y, z, 0, 0, Math.PI / 2); for (let i = 0; i < 6; i++) add(e, new BoxGeometry(0.012, 0.035, 0.32), M.black, 0.4, 0.05, 0, i * Math.PI / 6); }
  // seats, dash, wheel, floor
  const seat = (x, z, w) => { add(c, new RoundedBoxGeometry(0.46, 0.13, w, 5, 0.05), M.leather, x, 0.4, z, 0, 0, 0.08); add(c, new RoundedBoxGeometry(0.13, 0.52, w, 5, 0.05), M.leather, x - 0.26, 0.64, z, 0, 0, 0.24); for (let i = 0; i < 4; i++) add(c, new RoundedBoxGeometry(0.012, 0.012, w * 0.7, 2, 0.004), M.orange, x - 0.17 - i * 0.026, 0.52 + i * 0.09, z, 0, 0, 0.24); };
  seat(0.02, 0.36, 0.46); seat(0.02, -0.36, 0.46); seat(-0.72, 0, 1.05);
  add(c, new RoundedBoxGeometry(0.2, 0.17, 1.32, 4, 0.05), M.black, 0.66, 0.7, 0); const sw = add(c, new TorusGeometry(0.165, 0.013, 12, 48), M.black, 0.42, 0.72, 0.36); sw.rotation.set(0, Math.PI / 2, 0); sw.rotateX(-0.35); add(c, new CylinderGeometry(0.016, 0.016, 0.26, 12), M.steel, 0.53, 0.7, 0.36, 0, 0, Math.PI / 2 - 0.2); add(c, new RoundedBoxGeometry(0.62, 0.14, 0.2, 3, 0.03), M.black, 0.2, 0.42, 0); add(c, new CylinderGeometry(0.008, 0.008, 0.16, 10), M.chrome, 0.36, 0.55, 0); add(c, new SphereGeometry(0.02, 16, 12), M.orange, 0.36, 0.64, 0);

  /* ---- wheels ---- */
  const wheels = [];
  const tyre = new LatheGeometry([[0.215, -0.1], [0.24, -0.112], [0.295, -0.118], [0.325, -0.108], [0.337, -0.088], [0.338, 0], [0.337, 0.088], [0.325, 0.108], [0.295, 0.118], [0.24, 0.112], [0.215, 0.1]].map((v) => new Vector2(...v)), 72), rim = new LatheGeometry([[0.2, -0.1], [0.19, -0.05], [0.185, 0.03], [0.205, 0.08], [0.222, 0.098], [0.229, 0.108], [0.226, 0.114], [0.215, 0.108]].map((v) => new Vector2(...v)), 72);
  const spoke = (() => { const s = new Shape(); s.moveTo(-0.034, 0.02); s.quadraticCurveTo(-0.022, 0.1, -0.03, 0.2); s.lineTo(0.03, 0.2); s.quadraticCurveTo(0.022, 0.1, 0.034, 0.02); s.closePath(); return new ExtrudeGeometry(s, { depth: 0.018, bevelEnabled: true, bevelSize: 0.007, bevelThickness: 0.01, bevelSegments: 3 }); })();
  const chr2 = M.chrome.clone(); chr2.side = DoubleSide;
  for (const ax of [FX, RX]) for (const s of [1, -1]) { const w = new Group(); w.position.set(ax, WR, s * TRACK); c.add(w); const sp = new Group(); w.add(sp); wheels.push(sp); const f = new Group(); sp.add(f); if (s < 0) f.rotation.y = Math.PI;
    add(f, tyre, M.rubber, 0, 0, 0, Math.PI / 2); add(f, rim, chr2, 0, 0, 0, Math.PI / 2); for (let i = 0; i < 5; i++) { const k = add(f, spoke, M.spoke, 0, 0, 0.055); k.rotation.z = i * Math.PI * 2 / 5; } add(f, new CylinderGeometry(0.042, 0.05, 0.05, 32), M.chrome, 0, 0, 0.085, Math.PI / 2); for (let i = 0; i < 5; i++) { const a = (i + 0.5) * Math.PI * 2 / 5; add(f, new CylinderGeometry(0.008, 0.008, 0.02, 8), M.chrome, Math.cos(a) * 0.062, Math.sin(a) * 0.062, 0.06, Math.PI / 2); }
    add(w, new CylinderGeometry(0.15, 0.15, 0.02, 48), M.alu, 0, 0, s * 0.015, Math.PI / 2); add(w, new RoundedBoxGeometry(0.07, 0.15, 0.06, 3, 0.015), M.orange, -0.125, 0.03, s * 0.02, 0, 0, 0.2); }

  /* ---- wiring: one loom that reaches every corner ---- */
  { const w = P.wiring, y = 0.62; tube(w, [[1.75, y, 0.3], [1.0, y + 0.02, 0.3], [0.7, y + 0.06, 0.1], [0, y, 0.02], [-0.9, y, 0.02], [-1.7, y + 0.04, 0.02]], 0.026, M.orange, 90);
    const ends = [[[1.75, y, 0.3], [2.0, y, 0.45], [2.12, y, 0.65]], [[1.75, y, 0.3], [1.95, y, 0], [2.0, y, -0.4], [2.12, y, -0.65]], [[1.1, y + 0.02, 0.3], [1.2, y, 0.55], [1.4, y - 0.05, 0.66]], [[0.8, y + 0.05, 0.18], [1.1, y, -0.3], [1.4, y - 0.05, -0.66]], [[0.62, y + 0.05, 0.08], [0.5, y, 0.5], [0.1, y - 0.04, 0.74], [-0.4, y - 0.04, 0.76]], [[0.62, y + 0.05, 0.08], [0.5, y, -0.5], [0.1, y - 0.04, -0.74], [-0.4, y - 0.04, -0.76]], [[-0.9, y, 0.02], [-1.1, y, 0.4], [-1.34, y - 0.05, 0.62]], [[-0.9, y, 0.02], [-1.1, y, -0.4], [-1.34, y - 0.05, -0.62]], [[-1.7, y + 0.04, 0.02], [-1.95, y + 0.05, 0.3], [-2.15, y + 0.06, 0.55]], [[-1.7, y + 0.04, 0.02], [-1.95, y + 0.05, -0.3], [-2.15, y + 0.06, -0.55]]];
    ends.forEach((p, i) => { tube(w, p, 0.013, i % 3 ? M.orange : M.green, 40); const e = p.at(-1); add(w, new RoundedBoxGeometry(0.075, 0.045, 0.06, 2, 0.01), M.black, ...e); add(w, new BoxGeometry(0.02, 0.03, 0.045), M.alu, e[0] + 0.045 * Math.sign(e[0]), e[1], e[2]); }); for (let i = 0; i < 9; i++) add(w, new CylinderGeometry(0.031, 0.031, 0.02, 20), M.black, 0.5 - i * 0.26, y + 0.004, 0.02, 0, 0, Math.PI / 2); }

  /* ---- the two computers ---- */
  const unit = (g, x, y, z, w, d, accent) => { const u = new Group(); u.position.set(x, y, z); u.scale.setScalar(1.5); g.add(u); add(u, new RoundedBoxGeometry(w, 0.075, d, 4, 0.018), M.alu); for (let i = 0; i < 9; i++) add(u, new RoundedBoxGeometry(w * 0.86, 0.035, 0.012, 2, 0.004), M.alu, 0, 0.052, -d * 0.36 + i * d * 0.06); add(u, new RoundedBoxGeometry(w * 0.86, 0.012, d * 0.24, 2, 0.005), accent, 0, 0.04, d * 0.32); add(u, new RoundedBoxGeometry(w * 0.62, 0.055, 0.09, 3, 0.01), M.black, 0, 0, d / 2 + 0.035); for (const a of [-1, 1]) for (const b2 of [-1, 1]) add(u, new CylinderGeometry(0.012, 0.012, 0.01, 12), M.steel, a * w * 0.45, 0.04, b2 * d * 0.44); return u; };
  if (ecu) { ecu.position.set(0.95, 0.8, 0); ecu.scale.setScalar(0.07); P.security.add(ecu); } else unit(P.security, 0.95, 0.78, 0, 0.42, 0.34, M.orange); unit(P.ai, -0.95, 0.78, 0, 0.5, 0.42, M.green); 

  const plainRef = plain;
  function setPaint(n) { const [a, s] = PAINTS[n]; for (const m of [bodyM, cabM, plainRef]) m.color.set(a); U.stripe.value.set(s); }
  setPaint(pn);
  const seg = (v, a, b2) => ss(a, b2, v);
  return { root, parts: P, wheels, setPaint,
    explode(e) { P.security.visible = P.ai.visible = P.wiring.visible = e > 0.01; P.body.position.y = seg(e, 0, 0.8) * 2.1; P.ai.position.y = seg(e, 0.3, 0.95) * 1.02; P.security.position.y = seg(e, 0.25, 0.9) * 1.02; P.wiring.position.y = seg(e, 0.15, 0.85) * 0.5; P.chassis.position.y = -seg(e, 0.1, 0.9) * 0.18; },
    lights(p) { halo.opacity = p; halo.visible = p > 0.01; M.lens.emissiveIntensity = 0.05 + p * 4; M.tail.emissiveIntensity = 0.12 + p * 2.4; }, roll(a) { wheels.forEach((w) => { w.rotation.z = -a; }); } };
}
const plain = new MeshPhysicalMaterial({ roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 });
