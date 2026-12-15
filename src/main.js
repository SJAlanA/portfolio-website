// Page behaviour. Everything here is an enhancement: without JS the page
// reads top to bottom, the nav is a plain list and the form still posts.

const wide = window.matchMedia('(min-width: 1100px)');

/* ----------------------------------------------------------- theme -- */
// The head script has already set data-theme before paint. Here: the toggle,
// saving an explicit choice, and following the system until there is one.
const root = document.documentElement;
const toggle = document.querySelector('.theme-toggle');
const tip = toggle.querySelector('.theme-toggle__tip');
const themeMeta = document.querySelector('meta[name="theme-color"]');
const THEME_COLOR = { dark: '#0D0C0A', light: '#F8F7F3' };
const systemLight = window.matchMedia('(prefers-color-scheme: light)');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function readTheme() {
  try {
    const t = localStorage.getItem('theme');
    return t === 'light' || t === 'dark' ? t : null;
  } catch { return null; }
}
function saveTheme(t) {
  try { localStorage.setItem('theme', t); } catch { /* storage blocked: choice lasts this visit */ }
}
let chosen = readTheme();
let animTimer;

function applyTheme(theme, animate) {
  if (animate && !reduceMotion.matches) {
    root.classList.add('theme-anim');
    clearTimeout(animTimer);
    animTimer = setTimeout(() => root.classList.remove('theme-anim'), 260);
  }
  root.dataset.theme = theme;
  if (themeMeta) themeMeta.content = THEME_COLOR[theme];
  const label = `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`;
  toggle.setAttribute('aria-label', label);
  tip.textContent = label;
}
applyTheme(root.dataset.theme === 'light' ? 'light' : 'dark', false);

toggle.addEventListener('click', () => {
  chosen = root.dataset.theme === 'dark' ? 'light' : 'dark';
  saveTheme(chosen);
  applyTheme(chosen, true);
});
systemLight.addEventListener('change', (ev) => {
  if (!chosen) applyTheme(ev.matches ? 'light' : 'dark', true);
});
// Keep other open tabs in step.
window.addEventListener('storage', (ev) => {
  if (ev.key === 'theme' && (ev.newValue === 'light' || ev.newValue === 'dark')) {
    chosen = ev.newValue;
    applyTheme(chosen, true);
  }
});

/* ------------------------------------------------------------ menu -- */
const masthead = document.getElementById('masthead');
const menuBtn = masthead.querySelector('.masthead__menu');
const nav = document.getElementById('site-nav');

function setMenu(open, { restoreFocus = false } = {}) {
  masthead.dataset.open = String(open);
  menuBtn.setAttribute('aria-expanded', String(open));
  menuBtn.textContent = open ? 'Close' : 'Menu';
  if (!open && restoreFocus) menuBtn.focus();
}
menuBtn.addEventListener('click', () => setMenu(masthead.dataset.open !== 'true'));
nav.addEventListener('click', (ev) => {
  if (ev.target.closest('a') && !wide.matches) setMenu(false);
});
document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && masthead.dataset.open === 'true') setMenu(false, { restoreFocus: true });
});
document.addEventListener('click', (ev) => {
  if (masthead.dataset.open === 'true' && !masthead.contains(ev.target)) setMenu(false);
});
// Tabbing out of the open menu closes it, so it never covers focused content.
masthead.addEventListener('focusout', (ev) => {
  if (masthead.dataset.open === 'true' && ev.relatedTarget && !masthead.contains(ev.relatedTarget)) setMenu(false);
});
wide.addEventListener('change', () => setMenu(false));
setMenu(false);

/* ------------------------------------------------- current section -- */
const links = new Map();
nav.querySelectorAll('.nav__list a').forEach((a) => links.set(a.getAttribute('href').slice(1), a));
let current = null;
function markCurrent(id) {
  if (id === current) return;
  if (current && links.get(current)) links.get(current).removeAttribute('aria-current');
  current = id;
  if (id && links.get(id)) links.get(id).setAttribute('aria-current', 'location');
}
if ('IntersectionObserver' in window) {
  const visible = new Set();
  const order = [...links.keys()];
  const sections = order.map((id) => document.getElementById(id)).filter(Boolean);
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id)));
    // The section crossing the reading line, top-most wins.
    markCurrent(order.find((id) => visible.has(id)) || null);
  }, { rootMargin: '-35% 0px -60% 0px' });
  sections.forEach((s) => io.observe(s));
}

/* ------------------------------------- direct links into "More projects" -- */
function revealTarget() {
  if (!location.hash) return;
  let el = null;
  try { el = document.querySelector(decodeURIComponent(location.hash)); } catch { return; }
  const details = el && el.closest('details');
  if (details && !details.open) {
    details.open = true;
    el.scrollIntoView({ block: 'start' });
  }
}
window.addEventListener('hashchange', revealTarget);
revealTarget();

/* ------------------------------------------------------------- print -- */
// Print everything: open every disclosure, then put each back as it was.
const disclosures = [...document.querySelectorAll('main details')];
let wasOpen = [];
window.addEventListener('beforeprint', () => {
  wasOpen = disclosures.map((d) => d.open);
  disclosures.forEach((d) => { d.open = true; });
});
window.addEventListener('afterprint', () => { disclosures.forEach((d, i) => { d.open = wasOpen[i]; }); });

/* -------------------------------------------------------------- form -- */
// Posts to Web3Forms. Reports the real outcome, keeps the message on any
// failure, blocks double submits and always offers direct email.
const form = document.getElementById('contact-form');
const status = form.querySelector('.form__status');
const button = form.querySelector('button[type="submit"]');
const EMAIL = 'sa2525@cornell.edu';
let pending = false;

function fallback(msg) {
  const body = form.elements.message.value;
  const href = `mailto:${EMAIL}?subject=${encodeURIComponent('Hello from your portfolio')}&body=${encodeURIComponent(body)}`;
  status.dataset.kind = 'err';
  status.textContent = `${msg} Your message is still here. `;
  const a = document.createElement('a');
  a.href = href;
  a.textContent = `Email it to ${EMAIL} instead`;
  status.append(a, '.');
}

form.addEventListener('submit', async (ev) => {
  ev.preventDefault();
  if (pending) return;
  if (!form.reportValidity()) return;
  pending = true;
  button.disabled = true;
  form.setAttribute('aria-busy', 'true');
  delete status.dataset.kind;
  status.textContent = 'Sending…';

  const ctrl = new AbortController();
  const ms = Number(form.dataset.timeout) || 15000;
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const res = await fetch(form.action, {
      method: 'POST',
      headers: { Accept: 'application/json' },
      body: new FormData(form),
      signal: ctrl.signal,
    });
    let data = null;
    try { data = await res.json(); } catch { /* not JSON */ }
    if (res.ok && data && data.success) {
      form.reset();
      status.dataset.kind = 'ok';
      status.textContent = `Sent. Thank you, I’ll reply from ${EMAIL}.`;
    } else {
      fallback('That didn’t send.');
    }
  } catch (err) {
    fallback(err && err.name === 'AbortError' ? 'The form timed out.' : 'That didn’t send. Check your connection.');
  } finally {
    clearTimeout(timer);
    pending = false;
    button.disabled = false;
    form.removeAttribute('aria-busy');
  }
});
