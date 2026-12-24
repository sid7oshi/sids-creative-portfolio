import { playClip, stopClip } from './clip';

const html = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const small = matchMedia('(max-width: 700px)').matches;

/* opening: runs once per visit, and any input skips it */
if (html.classList.contains('opening')) {
  const done = () => html.classList.remove('opening');
  setTimeout(done, 3000);
  for (const e of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(e, done, { once: true, passive: true });
}

/* story: scroll takes the computer apart, repairs it, and opens it again */
const LAST = 39;
const TRACK: [number, number][] = [[0, 0], [0.04, 0], [0.3, LAST], [0.42, LAST], [0.6, 0], [0.76, 0], [0.92, LAST], [1, LAST]];
const LINES = [0.22, 0.42, 0.62, 0.8, 2];
const story = document.querySelector<HTMLElement>('[data-story]')!;
const canvas = story.querySelector('canvas')!;
const ctx = canvas.getContext('2d')!;
const lines = [...story.querySelectorAll('.lines li')];
const frames: HTMLImageElement[] = [];
let drawn = -1;

const frameAt = (p: number) => {
  const i = Math.max(1, TRACK.findIndex(([x]) => x >= p));
  const [x0, f0] = TRACK[i - 1], [x1, f1] = TRACK[i];
  return Math.round(f0 + (f1 - f0) * Math.min(1, Math.max(0, (p - x0) / (x1 - x0))));
};
function draw(want: number) {
  // nearest loaded frame, so scrolling never waits for the network
  let f = want;
  for (let d = 0; d <= LAST; d++) {
    if (frames[want - d]?.complete && frames[want - d].naturalWidth) { f = want - d; break; }
    if (frames[want + d]?.complete && frames[want + d].naturalWidth) { f = want + d; break; }
  }
  const img = frames[f];
  if (f === drawn || !img?.naturalWidth) return;
  drawn = f;
  if (canvas.width !== img.naturalWidth) { canvas.width = img.naturalWidth; canvas.height = img.naturalHeight; }
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0);
}
let queued = false;
function update() {
  queued = false;
  const r = story.getBoundingClientRect();
  const p = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight)));
  draw(calm ? LAST : frameAt(p));
  const now = LINES.findIndex((x) => p < x);
  lines.forEach((l, i) => l.classList.toggle('on', i === now));
  story.classList.toggle('inside', p > 0.88);
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
function load() {
  const dir = story.dataset.frames + (small ? 's/' : 'l/');
  // first and last, then the halves between them: the motion is usable long before every frame is in
  const order = calm ? [LAST] : [0, LAST, 20, 10, 30, 5, 15, 25, 35];
  if (!calm) for (let i = 0; i <= LAST; i++) if (!order.includes(i)) order.push(i);
  for (const i of order) { const im = (frames[i] = new Image()); im.decoding = 'async'; im.fetchPriority = 'low'; im.onload = ask; im.src = `${dir}${String(i).padStart(2, '0')}.webp`; }
}
// the portrait and the type come first: frames wait for the page to finish, or for the first scroll
let asked = false;
const start = () => { if (!asked) { asked = true; load(); } };
if (document.readyState === 'complete') start(); else addEventListener('load', () => setTimeout(start, 200), { once: true });
addEventListener('scroll', start, { once: true, passive: true });
addEventListener('scroll', ask, { passive: true });
addEventListener('resize', ask);
update();

/* offers: hover opens a word with a mouse; on touch, the word nearest the middle opens itself */
const offers = [...document.querySelectorAll<HTMLElement>('[data-open]')];
function openOnly(el?: HTMLElement) {
  for (const o of offers) {
    const on = o === el, img = o.querySelector('img')!;
    if (on === o.classList.contains('is-open')) continue;
    o.classList.toggle('is-open', on);
    if (on) playClip(img); else stopClip(img);
  }
}
if (matchMedia('(hover: hover)').matches) {
  for (const o of offers) { o.addEventListener('pointerenter', () => openOnly(o)); o.addEventListener('pointerleave', () => openOnly()); }
} else {
  const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) openOnly(e.target as HTMLElement); }, { rootMargin: '-44% 0px -50% 0px' });
  offers.forEach((o) => io.observe(o));
}
for (const o of offers) { o.addEventListener('focus', () => openOnly(o)); o.addEventListener('blur', () => openOnly()); }
