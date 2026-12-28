import './scrollcraft.js';
// Page choreography. Scroll writes targets, one rAF loop eases toward them and
// stops when nothing is moving. The engine (scrollcraft.js) is untouched.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 980px)');
const root = document.documentElement;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ss = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
// Write a style only when it really changed: an untouched page costs nothing.
const kept = new WeakMap(); const put = (el, k, v) => { if (typeof v === 'number') v = v.toFixed(3); let o = kept.get(el); if (!o) kept.set(el, o = {}); if (o[k] === v) return; o[k] = v; k.startsWith('--') ? el.style.setProperty(k, v) : (el.style[k] = v); };

const inside = $('#inside'), people = $('#people'), contact = $('#contact');
if (reduce) { inside.dataset.scSpan = '1.25'; people.dataset.scSpan = '1.25'; }
if (reduce && phone.matches) { root.classList.add('flat'); inside.dataset.scAct = 'flow'; }
window.ScrollCraft.mount(document.body);

/* ---- sheets: stick when the bottom arrives, so tall ones are never cut ---- */
const sheets = $$('.sheet');
const contactIn = $('.contact__in');
const fitSheets = () => { sheets.forEach((s) => s.style.setProperty('--top', Math.min(0, innerHeight - s.offsetHeight) + 'px')); contactIn.style.setProperty('--ctop', Math.min(0, innerHeight - contactIn.offsetHeight) + 'px'); };
if ('ResizeObserver' in window) { const ro = new ResizeObserver(fitSheets); [...sheets, contactIn].forEach((s) => ro.observe(s)); }
// A focused control in a covered sheet must be brought back into view.
$('#work').addEventListener('focusin', (e) => {
  const s = e.target.closest('.sheet'); if (!s || phone.matches || reduce) return;
  const t = e.target; if (!t.matches(':focus-visible')) return;
  // Place the sheet outright: within its own span nothing covers it.
  const inSheet = t.getBoundingClientRect().bottom - s.getBoundingClientRect().top + 60;
  scrollTo({ top: sheetTop(s) + Math.max(0, Math.min(inSheet, s.offsetHeight) - innerHeight), behavior: 'instant' });
});
// Sticky moves a sheet's own rect, so measure from the sum of heights instead.
function sheetTop(s) { let y = $('.work__h').getBoundingClientRect().bottom + scrollY; for (const k of sheets) { if (k === s) break; y += k.offsetHeight; } return y; }
function goTo(hash, focus) {
  const el = hash.length > 1 && document.getElementById(hash.slice(1)); if (!el) return false;
  const y = el.classList.contains('sheet') ? sheetTop(el) : el.id === 'inside' ? el.offsetTop + (reduce ? 0 : (el.offsetHeight - innerHeight) * 0.8) : el.id === 'contact' && !phone.matches ? root.scrollHeight : el.getBoundingClientRect().top + scrollY;
  scrollTo({ top: y, behavior: reduce || Math.abs(y - scrollY) > innerHeight * 3 ? 'instant' : 'smooth' });
  if (focus) { el.tabIndex = -1; el.focus({ preventScroll: true }); }
  return true;
}
document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (a && goTo(a.hash, true)) { e.preventDefault(); history.pushState(null, '', a.hash); setMenu(false); } });
// Links to the previous site's sections still land somewhere sensible.
const old = { '#title': '#top', '#ch1': '#education', '#ch2': '#experience', '#ch3': '#people', '#ch4': '#work', '#ch2-work': '#experience', '#projects': '#work', '#leadership': '#people', '#skills': '#education', '#project-risk-radar': '#risk-radar', '#project-trail-race': '#trail-race', '#project-figoro': '#figoro', '#project-silverfile': '#silverfile', '#project-vbf-analyzer': '#vbf' };
const start = () => goTo(old[location.hash] || (location.hash.startsWith('#project-') ? '#more-h' : location.hash)); if (location.hash) document.readyState === 'complete' ? start() : addEventListener('load', start);

/* ---- navigation ---- */
const stack = $('#stack'), menuBtn = $('.actions__menu');
function setMenu(o, back) { stack.dataset.open = o; menuBtn.setAttribute('aria-expanded', o); menuBtn.textContent = o ? 'Close' : 'Sections'; if (back) menuBtn.focus(); }
menuBtn.addEventListener('click', () => setMenu(stack.dataset.open !== 'true'));
addEventListener('keydown', (e) => { if (e.key === 'Escape' && stack.dataset.open === 'true') setMenu(false, true); });
const marks = $$('[data-nav]'), tones = $$('.hero, .inside, .exp, .work, .sheet, .more, .people, .contact');
const links = new Map($$('a', stack).map((a) => [a.hash.slice(1), a])); let cur;
function mark() {
  let id = 'top'; for (const s of marks) if (s.getBoundingClientRect().top <= innerHeight * 0.45) id = s.dataset.nav;
  if (id !== cur) { links.get(cur)?.removeAttribute('aria-current'); links.get(id)?.setAttribute('aria-current', 'location'); cur = id; }
  let tone = 'light'; for (const s of tones) if (s.getBoundingClientRect().top <= innerHeight / 2) tone = s.dataset.tone || 'light';
  if (stack.dataset.tone !== tone) stack.dataset.tone = tone;
}

// Tabbing to a part brings the teardown to the moment that part is showing.
$('.parts').addEventListener('focusin', (e) => {
  if (reduce || !e.target.matches(':focus-visible')) return;
  const i = ['body', 'ai', 'security', 'wiring', 'chassis'].indexOf(e.target.closest('li').dataset.part);
  scrollTo({ top: inside.offsetTop + (inside.offsetHeight - innerHeight) * (phone.matches ? [0.4, 0.53, 0.66, 0.79, 0.95][i] : 0.88), behavior: 'instant' });
});

/* ---- project graphics ---- */
const meet = $('#meet');
{
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const who = ['Ana', 'Ben', 'Chi', 'Dev'], free = [[0, 1, 0, 1, 1, 0], [1, 0, 0, 1, 1, 1], [0, 1, 1, 0, 1, 0], [1, 0, 0, 1, 0, 1]], body = $('tbody', meet);
  who.forEach((n, r) => { const tr = body.insertRow(); const th = document.createElement('th'); th.scope = 'row'; th.textContent = n; tr.append(th); days.forEach((d, c) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `${n}, ${d}`); b.onclick = () => { free[r][c] ^= 1; draw(); }; tr.insertCell().append(b); }); });
  const draw = () => {
    const sum = days.map((_, c) => free.reduce((a, f) => a + f[c], 0)), best = Math.max(...sum);
    free.forEach((f, r) => f.forEach((v, c) => { const b = body.rows[r].cells[c + 1].firstChild; b.setAttribute('aria-pressed', !!v); b.parentNode.className = sum[c] === 4 ? 'all' : ''; }));
    const on = days.filter((_, c) => sum[c] === best);
    $('.meet__a', meet).textContent = best === 0 ? 'Nobody is free yet.' : best === 4 ? `${on.join(' and ')} works for everyone.` : `Closest: ${on[0]}, ${best} of 4. ${best === 3 ? 'One more yes and it’s on.' : ''}`;
  };
  draw();
}
const G = (() => {
  const NS = 'http://www.w3.org/2000/svg', svg = $('#graph'), mk = (t, a, p = svg) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
  const N = { intake: [100, 90, 'Intake'], extract: [100, 280, 'Extraction'], elig: [100, 470, 'Eligibility'], comp: [540, 90, 'Computation'], review: [540, 280, 'Review'], human: [540, 470, 'Human review'] };
  const edges = Object.entries(N).map(([id, [x, y]]) => { const s = x < 320 ? -1 : 1; return [id, mk('path', { class: 'edge', d: `M${320 + s * 75} 280 C ${320 + s * 120} 280, ${x - s * 150} ${y}, ${x - s * 78} ${y}` })]; });
  const box = (x, y, t, c, w = 156, h = 62) => { const g = mk('g', { class: c }); mk('rect', { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 12 }, g); mk('text', { x, y }, g).textContent = t; };
  box(320, 280, 'Orchestrator', 'hub', 150, 92); for (const id in N) box(...N[id], id === 'review' ? 'mine' : '');
  const tok = mk('circle', { r: 10, class: 'tok' });
  let was = -1; return (p) => { p = clamp(p); if (p === was) return; was = p; const f = clamp(p) * edges.length * 0.9999, i = Math.floor(f), u = f - i, e = edges[i][1], q = u < 0.5 ? u * 2 : 2 - u * 2; const pt = e.getPointAtLength(e.getTotalLength() * q); tok.setAttribute('cx', pt.x); tok.setAttribute('cy', pt.y); edges.forEach(([, x], k) => x.classList.toggle('on', k <= i)); };
})();

/* ---- 150 dots into 14 groups ---- */
const dots = (() => {
  const c = $('#dots'), x = c.getContext('2d'); let w, h, D = [], was = -1; let s = 11; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const sizes = [14, 9, 12, 10, 8, 13, 11, 9, 12, 10, 16, 8, 9, 9];
  function size() {
    s = 11; const r = c.getBoundingClientRect(), d = Math.min(devicePixelRatio, 2); w = r.width; h = r.height; c.width = w * d; c.height = h * d; x.setTransform(d, 0, 0, d, 0, 0); D = []; was = -1;
    const ph = phone.matches, cols = ph ? 4 : 4, x0 = ph ? w * 0.05 : w * 0.46, x1 = ph ? w * 0.95 : w * 0.92, y0 = ph ? h * 0.05 : h * 0.13, y1 = ph ? h * 0.5 : h * 0.9, cw = (x1 - x0) / cols, ch = (y1 - y0) / 4, rad = ph ? 4.2 : Math.max(5, w * 0.0052);
    sizes.forEach((n, g) => { const row = Math.floor(g / 4), inRow = row === 3 ? 2 : 4, gx = x0 + cw * ((g % 4) + 0.5 + (4 - inRow) / 2), gy = y0 + ch * (row + 0.5); for (let i = 0; i < n; i++) { const a = i * 2.39996, q = rad * 2.15 * Math.sqrt(i + 0.3); D.push({ sx: w * (ph ? 0.04 + R() * 0.92 : 0.4 + R() * 0.56), sy: ph ? h * (0.03 + R() * 0.49) : h * (0.06 + R() * 0.88), tx: gx + Math.cos(a) * q, ty: gy + Math.sin(a) * q, d: R() * 0.35, lead: i === 0, r: rad }); } });
  }
  return { size, draw(p) { if (p === was) return; was = p; x.clearRect(0, 0, w, h); for (const o of D) { const t = ss(p, 0.08 + o.d, 0.5 + o.d); const bend = Math.sin(t * Math.PI) * 26; x.fillStyle = o.lead && t > 0.9 ? '#FF6A2B' : '#0C4A38'; x.beginPath(); x.arc(mix(o.sx, o.tx, t) + bend, mix(o.sy, o.ty, t) - bend, o.r * (o.lead ? 1 + 0.35 * t : 1), 0, 7); x.fill(); } } };
})();

/* ---- the unit ---- */
let unit = null; const cv = $('#unit'); let still = false;
const slots = Object.fromEntries($$('[data-slot]').map((e) => [e.dataset.slot, e]));
const parts = $$('.parts li'), leaders = $('.leaders');
const order = ['body', 'ai', 'security', 'wiring', 'chassis'];
const lines = Object.fromEntries(order.map((n) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = '<path/><circle r="5"/>'; leaders.append(g); return [n, g]; }));
const boxOf = (n) => { const r = slots[n].getBoundingClientRect(); return { cx: r.left + r.width / 2, cy: r.top + r.height / 2, w: r.width, h: r.height, top: r.top, bottom: r.bottom }; };
const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) addEventListener('pointermove', (e) => { mouse.tx = e.clientX / innerWidth * 2 - 1; mouse.ty = e.clientY / innerHeight * 2 - 1; wake(); }, { passive: true });

let intro = reduce ? 1 : 0, introT = 0;
let y = scrollY, busy = false, last = '';
function insideP() { const r = inside.getBoundingClientRect(); return clamp((y - (r.top + scrollY)) / Math.max(1, r.height - innerHeight)); }

// Everything the car does, as one function of scroll. Moves between sections are
// drawn in screen space, one direction each, so nothing stalls or turns back.
// Anything attached to the page uses the real layout, so it never drifts on it.
const easeOut = (t) => t * (1.5 - 0.5 * t * t);
function target() {
  const vh = innerHeight, ph = phone.matches, off = scrollY - y;
  const H = boxOf('hero'), I = boxOf('inside'), E = boxOf('exp'), C = boxOf('contact');
  const iTop = inside.offsetTop, iEnd = iTop + inside.offsetHeight - vh, stageTop = inside.firstElementChild.getBoundingClientRect().top;
  // size: pixels along the car's length. foc 0..1: the security computer leaves the car for its own place.
  const eco = { foc: 0, ex2: E.cx, ey2: E.cy, es: Math.min(E.w * 0.8, E.h * 0.95), lid: 0, mark: 0, hold: 0 };
  if (C.top < vh * 1.1) { const r = contact.getBoundingClientRect(), extra = contact.offsetHeight - contactIn.offsetHeight, q = reduce ? 1 : ph ? clamp((vh * 0.98 - C.cy - off) / (vh * 0.42)) : clamp((vh - (r.top + off)) / (vh * 0.5)) * 0.12 + 0.88 * clamp((extra - (r.bottom + off - vh)) / extra); const e = 1 - ss(q, 0.1, 0.78); return { cx: C.cx, cy: C.cy + e * 20, size: Math.min(C.w * (ph ? 1.02 : 0.94), C.h * (ph ? 1.75 : 1.9)) * (1 - (ph ? 0.4 : 0.36) * e), rx: 0.2 + e * 0.1, ry: mix(-1.02, -0.3, e), ex: e, power: ss(q, 0.8, 0.93), shadow: 1, roll: -e * 5, car: 1, ...eco }; }
  if (E.bottom < -80) return null;
  const isz = ph ? Math.min(I.w * 0.86, I.h * 0.92) : Math.min(I.w * 0.88, I.h * 0.98), icy = I.cy - stageTop;
  // Parked on the cover's bottom edge, side on. On load it drives in from the left.
  const far = (1 - intro) * (H.cx + H.w), px = (d, z) => d / (z * 0.072), hero = { cx: H.cx - far, cy: H.cy, size: H.w, rx: 0.035, ry: -0.1, ex: 0, power: 0, shadow: 1, roll: -px(far, H.w), car: 1, ...eco };
  // One turn toward the reader, started on the cover and finished as it comes apart.
  const pin = iEnd - iTop, turn = ss(y, ph ? vh * 0.6 : 0, iTop + pin * 0.42), ex = ss(y, iTop + pin * 0.1, iTop + pin * 0.6);
  const spin = { ...hero, cx: I.cx, cy: icy + Math.min(0, stageTop), size: isz, rx: mix(0.035, 0.3, turn), ry: mix(-0.1, -0.92, turn), ex, roll: 9 };
  if (reduce) { const still = { ...spin, cy: I.cy, rx: 0.3, ry: -0.92, ex: 1 }; return I.top > vh * 0.5 && H.bottom > 0 ? hero : I.bottom > vh * 0.45 ? still : { ...still, foc: 1, lid: 1, mark: 1, car: 0 }; }
  if (y < iTop) {
    if (ph) { // phone: leave to the right along the panel, come back from the left in the next section
      if (y < vh * 0.5) { const go = Math.pow(clamp(y / (vh * 0.34)), 1.5) * (innerWidth - H.cx + H.w); return { ...hero, cx: hero.cx + go, roll: hero.roll + px(go, H.w) }; }
      const back = (1 - easeOut(clamp((y - vh * 0.55) / (iTop - vh * 0.55)))) * (I.cx + isz); return { ...spin, cx: I.cx - back, cy: icy + Math.max(0, stageTop), roll: 9 - px(back, isz) };
    }
    const t = y / iTop, m = easeOut(t), grow = ss(t, 0, 1.15) / ss(1, 0, 1.15);
    return { ...spin, cx: mix(hero.cx, I.cx, m), cy: mix(H.cy + scrollY, icy, m), size: H.w * Math.pow(isz / H.w, grow), roll: hero.roll * (1 - m) + 9 * m };
  }
  // The computer lifts out and settles exactly where its section holds it.
  const box = slots.exp.parentElement.getBoundingClientRect(), pad = box.top - $('.exp').getBoundingClientRect().top, u = y - iEnd;
  const uEnd = ph ? vh * 0.75 : vh * 0.84 + pad, b = clamp(u / uEnd); if (u <= 0) return spin;
  const landed = ph ? E.cy + off * (1 - ss(u, uEnd, uEnd + vh * 0.25)) - Math.max(0, uEnd - u) : vh * 0.16 + E.h / 2;
  return { ...spin, foc: b, ey2: b < 1 || ph ? landed : E.cy, hold: Math.max(0, -stageTop), lid: ss(b, 0.6, 1), mark: ss(b, 0.8, 1), car: b < 1 || I.bottom > 0 ? 1 : 0 };
}

/* ---- phones ----
   The page scrolls on its own thread there, so anything drawn on a fixed layer
   trails behind it. The canvas is placed inside the section instead and scrolls
   with it; only turning and coming apart is left to draw. */
const pm = { on: false }, home = cv.parentNode, homeNext = cv.nextSibling; let host = 'page', dpr = 1;
function measure() {
  pm.on = phone.matches && !reduce; if (!pm.on) { hostTo('page'); return; }
  const stage = inside.firstElementChild, sr = stage.getBoundingClientRect(), sy = scrollY;
  Object.assign(pm, { w: root.clientWidth, h: stage.offsetHeight, iTop: inside.offsetTop, iEnd: inside.offsetTop + inside.offsetHeight - stage.offsetHeight });
  for (const n of ['hero', 'inside', 'contact']) { const r = slots[n].getBoundingClientRect(); pm[n] = { cx: r.left + r.width / 2, w: r.width, h: r.height, left: r.left, mid: r.top + r.height / 2 + sy, inStage: r.top - sr.top }; }
  const at = host; host = ''; if (at !== 'page' && unit) hostTo(at); else host = at;
}
function hostTo(n) {
  if (n === host) return; host = n; last = '';
  if (n === 'page') { if (cv.parentNode !== home) home.insertBefore(cv, homeNext); cv.style.cssText = ''; return; }
  const b = pm[n]; if (cv.parentNode !== slots[n]) slots[n].append(cv);
  cv.style.cssText = `position:absolute;inset:auto;left:${-b.left}px;top:${n === 'inside' ? -b.inStage : b.h / 2 - pm.h / 2}px;width:${pm.w}px;height:${pm.h}px`;
}
const rest = { foc: 0, ex2: 0, ey2: 0, es: 1, lid: 0, mark: 0, hold: 0, car: 1, shadow: 1, power: 0 };
function phoneTarget() {
  const { w, h, iTop, iEnd } = pm, H = pm.hero, I = pm.inside, C = pm.contact, px = (d, z) => d / (z * 0.072);
  if (y < h * 0.5) { hostTo('hero'); const far = (1 - intro) * (H.cx + H.w), go = Math.pow(clamp(y / (h * 0.34)), 1.5) * (w - H.cx + H.w); return { ...rest, cx: H.cx - far + go, cy: h / 2, size: H.w, rx: 0.035, ry: -0.1, ex: 0, roll: px(go - far, H.w) }; }
  if (y < iEnd + h * 1.05) {
    hostTo('inside'); const size = Math.min(I.w * 0.86, I.h * 0.92), pin = iEnd - iTop, turn = ss(y, h * 0.6, iTop + pin * 0.42), back = (1 - easeOut(clamp((y - h * 0.55) / (iTop - h * 0.55)))) * (I.cx + size);
    return { ...rest, cx: I.cx - back, cy: I.inStage + I.h / 2, size, rx: mix(0.035, 0.3, turn), ry: mix(-0.1, -0.92, turn), ex: ss(y, iTop + pin * 0.1, iTop + pin * 0.6), roll: 9 - px(back, size) };
  }
  if (C.mid - y < h * 1.3) { hostTo('contact'); const q = clamp((h * 0.98 - C.mid + y) / (h * 0.42)), e = 1 - ss(q, 0.1, 0.78); return { ...rest, cx: C.cx, cy: h / 2 + e * 20, size: Math.min(C.w * 1.02, C.h * 1.75) * (1 - 0.4 * e), rx: 0.2 + e * 0.1, ry: mix(-1.02, -0.3, e), ex: e, power: ss(q, 0.8, 0.93), roll: -e * 5 }; }
  return null;
}
// Slow phone: draw fewer pixels rather than fewer frames.
let slow = 0, seenFrames = 0;
function pace(dt) { if (!pm.on || dpr <= 1.25 || dt > 120) return; seenFrames++; if (dt > 22) slow++; if (seenFrames >= 40) { if (slow > 16) { dpr = dpr > 1.5 ? 1.5 : 1.25; unit.resize(pm.w, pm.h, dpr); last = ''; } slow = seenFrames = 0; } }

function drawParts() {
  const ph = phone.matches, p = pm.on ? clamp((y - pm.iTop) / Math.max(1, pm.iEnd - pm.iTop)) : insideP();
  put(inside, '--title', reduce ? 1 : ph ? (1 - ss(pm.on ? pm.iTop - y : inside.getBoundingClientRect().top, 0, innerHeight * 0.3)) * (innerHeight < 760 ? 1 - ss(p, 0.06, 0.2) : 1) : ss(y, inside.offsetTop * 0.74, inside.offsetTop) * (1 - ss(p, 0.3, 0.42))); put(inside, '--note', reduce ? 1 : ss(p, 0.7, 0.8) * (p < 1 ? 1 : 0));
  if (ph && !reduce) { // one part at a time, under the object
    const at = [0.36, 0.49, 0.62, 0.75, 0.88]; order.forEach((n, i) => { const li = parts.find((l) => l.dataset.part === n), o = ss(p, at[i] - 0.03, at[i] + 0.01) * (i === 4 ? 1 : 1 - ss(p, at[i] + 0.06, at[i] + 0.1)); put(li, '--o', o); put(li, 'pointerEvents', o < 0.5 ? 'none' : ''); });
    return;
  }
  const out = 1 - ss(innerHeight - inside.getBoundingClientRect().bottom, 0, innerHeight * 0.12);
  order.forEach((n, i) => {
    const li = parts.find((l) => l.dataset.part === n), o = reduce ? 1 : ss(p, 0.4 + i * 0.075, 0.48 + i * 0.075), g = lines[n];
    put(li, '--o', reduce ? 1 : o * (1 - ss(innerHeight - inside.getBoundingClientRect().bottom, innerHeight * 0.04, innerHeight * 0.3))); li.style.pointerEvents = o < 0.5 ? 'none' : ''; g.style.opacity = unit ? o * out : 0;
    if (!unit || ph || o < 0.01) return;
    const r = li.getBoundingClientRect(), [ax, ay] = unit.anchor(n), left = r.left < innerWidth / 2;
    const X = ax, Y = ay, bx = left ? r.right : r.left, by = r.top + 0.75, el = left ? bx + 34 : bx - 34;
    const tx = mix(bx, X, o), ty = mix(by, Y, o);
    g.children[0].setAttribute('d', `M${bx} ${by} L${mix(bx, el, o)} ${by} L${tx} ${ty}`); g.children[1].setAttribute('cx', tx); g.children[1].setAttribute('cy', ty);
  });
}

const hero = $('.hero'), cut = $('.cut'), cutN = $('#cut-n'), crewTop = people;
const enter = (el, a = 0.9, b = 0.35) => { const r = el.getBoundingClientRect(); return reduce ? 1 : clamp((innerHeight * a - r.top) / (innerHeight * (a - b))); };
let lastMin = -1, clock = 0; const lanes = $('.lanes'), graph = $('#graph'), unpack = $('.unpack'), unpacks = $$('.unpack li');
function frame(now) {
  const dt = busyFor++ ? clamp(now - clock, 1, 200) : 16.7; clock = now; // same speed at 30, 60 or 120 frames a second
  const dy = scrollY - y; y += reduce || Math.abs(dy) > innerHeight * 1.5 ? dy : dy * (1 - Math.exp(-dt * (pm.on ? 0.016 : 0.01046))); if (Math.abs(scrollY - y) < 0.3) y = scrollY;
  mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08;
  if (!reduce && !pm.on && y < innerHeight * 1.2) { put(hero, '--hy', y.toFixed(1) + 'px'); put(hero, '--mx', mouse.x); }
  // 4 h to 30 min
  const c = ss(enter(cut, 0.72, 0.18), 0, 1); put(cut, '--cut', c); const m = Math.round((240 - 210 * c) / 5) * 5;
  if (m !== lastMin) { lastMin = m; const h = Math.floor(m / 60), n = m % 60; cutN.textContent = h ? `${h} h${n ? ' ' + String(n).padStart(2, '0') : ''}` : `${n} min`; }
  put(lanes, '--in', ss(enter(lanes, 1, 0.55), 0, 1));
  G(enter(graph, 0.95, -0.35));
  const u = enter(unpack, 0.95, 0.1); unpacks.forEach((l, i) => put(l, '--f', ss(u, i * 0.17, i * 0.17 + 0.3)));
  const pr = people.getBoundingClientRect(); if (pr.top < innerHeight && pr.bottom > 0) dots.draw(reduce ? 1 : clamp((innerHeight * 0.35 - pr.top) / (pr.height - innerHeight * 0.75)));
  if (unit && intro < 1) { introT ||= now; intro = 1 - Math.pow(1 - clamp((now - introT) / 1900), 3); }
  if (unit) {
    const s = pm.on ? phoneTarget() : target();
    if (s) {
      s.ry += mouse.x * 0.12; s.rx += mouse.y * 0.04;
      const key = Object.values(s).map((v) => v.toFixed(3)).join(); if (key !== last || still) { unit.pose(s); unit.render(); last = key; pace(dt); }
      put(cv, 'visibility', '');
    } else { put(cv, 'visibility', 'hidden'); last = ''; }
  }
  const ir = inside.getBoundingClientRect(); const seen = ir.top < innerHeight && ir.bottom > 0; put(leaders, 'visibility', seen ? '' : 'hidden'); if (seen) drawParts();
  mark();
  busy = (unit && intro < 1) || Math.abs(scrollY - y) > 0.2 || Math.abs(mouse.tx - mouse.x) > 0.002 || Math.abs(mouse.ty - mouse.y) > 0.002;
  if (busy) requestAnimationFrame(frame);
}
let busyFor = 0; function wake() { if (!busy) { busy = true; busyFor = 0; requestAnimationFrame(frame); } }
function resize() { fitSheets(); dots.size(); measure(); if (unit) { if (pm.on) unit.resize(pm.w, pm.h, dpr = Math.min(devicePixelRatio, 1.75)); else unit.resize(cv.clientWidth, cv.clientHeight, Math.min(devicePixelRatio, 1.75)); last = ''; } wake(); }
if ('ResizeObserver' in window) { let tall = 0; new ResizeObserver(() => { const t = document.body.offsetHeight; if (t !== tall) { tall = t; if (phone.matches) { measure(); wake(); } } }).observe(document.body); }
addEventListener('scroll', wake, { passive: true });
let vwLast = 0, vhLast = 0; // phone toolbars resize the viewport constantly: ignore small height changes there
addEventListener('resize', () => { if (innerWidth === vwLast && phone.matches && Math.abs(innerHeight - vhLast) < 120) return; vwLast = innerWidth; vhLast = innerHeight; resize(); });
vwLast = innerWidth; vhLast = innerHeight; resize(); document.fonts.ready.then(resize);

// Reduced motion on a phone: stills that sit in the page. Nothing to load, nothing to trail behind.
if (reduce && phone.matches) { root.classList.add('no-3d'); drawParts(); } else (async () => {
  try {
    await document.fonts.load('700 20px "Funnel Display"');
    const { createUnit } = await import('./scene.js');
    const made = createUnit(cv, { mobile: phone.matches }); cv.style.visibility = 'hidden'; made.resize(innerWidth, innerHeight, 1); await made.warm(); unit = made; root.classList.add('has-unit'); resize();
    cv.addEventListener('webglcontextlost', () => { unit = null; root.classList.remove('has-unit'); root.classList.add('no-3d'); cv.style.visibility = 'hidden'; });
    window.__unit = unit;
  } catch (e) { root.classList.add('no-3d'); console.info('3D view unavailable, showing stills.'); drawParts(); }
})();

/* ---- résumé viewer: opens on the page, back button closes it, plain PDF link without script ---- */
const cvBox = $('#cv');
if (cvBox.showModal) {
  const zoom = $('.cv__zoom'), view = $('.cv__view');
  const setZoom = (on) => { const mid = (view.scrollTop + view.clientHeight / 2) / view.scrollHeight; cvBox.toggleAttribute('data-zoom', on); zoom.setAttribute('aria-pressed', on); zoom.textContent = on ? 'Zoom out' : 'Zoom in'; view.scrollTo(on ? (view.scrollWidth - view.clientWidth) * (phone.matches ? 0 : 0.5) : 0, view.scrollTop < 4 ? 0 : mid * view.scrollHeight - view.clientHeight / 2); };
  $$('[data-cv]').forEach((a) => { const n = $('.vh', a); if (n) n.textContent = ' (opens on this page)'; a.addEventListener('click', (e) => { if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return; e.preventDefault(); setMenu(false); setZoom(false); cvBox.showModal(); view.scrollTo(0, 0); $('#cv-h').focus(); history.pushState({ cv: true }, ''); }); });
  zoom.addEventListener('click', () => setZoom(!cvBox.hasAttribute('data-zoom')));
  $('.cv__x').addEventListener('click', () => cvBox.close());
  cvBox.addEventListener('click', (e) => { if (e.target === cvBox) cvBox.close(); });
  cvBox.addEventListener('close', () => { if (history.state?.cv) history.back(); });
  addEventListener('popstate', () => { if (cvBox.open) cvBox.close(); });
}

/* ---- form: same service as the live site, reports the real outcome ---- */
const form = $('#contact-form'), status = $('.form__status'), button = $('button[type="submit"]', form), EMAIL = 'sa2525@cornell.edu'; let pending = false;
function fallback(msg) { status.dataset.kind = 'err'; status.textContent = `${msg} Your message is still here. `; const a = document.createElement('a'); a.href = `mailto:${EMAIL}?subject=${encodeURIComponent('Hello from your portfolio')}&body=${encodeURIComponent(form.elements.message.value)}`; a.textContent = `Email it to ${EMAIL} instead`; status.append(a, '.'); }
form.addEventListener('submit', async (ev) => {
  ev.preventDefault(); if (pending || !form.reportValidity()) return;
  pending = true; button.disabled = true; form.setAttribute('aria-busy', 'true'); delete status.dataset.kind; status.textContent = 'Sending…';
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), Number(form.dataset.timeout) || 15000);
  try {
    const res = await fetch(form.action, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(form), signal: ctrl.signal }); let data = null; try { data = await res.json(); } catch { /* not JSON */ }
    if (res.ok && data && data.success) { form.reset(); status.dataset.kind = 'ok'; status.textContent = `Sent. Thank you, I’ll reply from ${EMAIL}.`; } else fallback('That didn’t send.');
  } catch (err) { fallback(err && err.name === 'AbortError' ? 'The form timed out.' : 'That didn’t send. Check your connection.'); }
  finally { clearTimeout(timer); pending = false; button.disabled = false; form.removeAttribute('aria-busy'); }
});
