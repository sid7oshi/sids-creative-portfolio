/* The work page: a sphere made of every film. Scrolling dives through it, and the films line up
   into a corridor: wide on the left, tall on the right, one after the other. CSS 3D, no library. */
import { playClip, stopClip } from './clip';

const root = document.querySelector<HTMLElement>('[data-fly]')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!calm) {
  const N = +root.dataset.fly!;
  root.style.setProperty('--n', String(N));
  const title = root.querySelector<HTMLElement>('h1')!, hint = root.querySelector<HTMLElement>('[data-hint]')!;
  const now = root.querySelector<HTMLElement>('[data-now]')!, [nowT, nowL] = [...now.children] as HTMLElement[];
  const els = [...root.querySelectorAll<HTMLElement>('.tile')];
  const GAP = 860, PERSP = 1000, FOG = 4600, END = N - 0.55;
  const golden = Math.PI * (3 - Math.sqrt(5));
  const tiles = els.map((el, i) => {
    // spread the 45 tiles evenly over a sphere; stride keeps stills of one film apart
    const k = (i * 17) % els.length, y = 1 - (2 * (k + 0.5)) / els.length, r = Math.sqrt(1 - y * y), a = k * golden;
    return { el, img: el.querySelector('img')!, main: i < N, i, f: i % N, n: Math.floor(i / N), sx: Math.cos(a) * r, sy: y, sz: Math.sin(a) * r, wide: el.classList.contains('wide'), op: -1, vis: false };
  });
  let W = 0, H = 0, R = 0, dive = 0, step = 0, top = 0;
  const size = () => {
    W = innerWidth; H = innerHeight; R = Math.min(W * 0.56, H * 0.47, 560);
    top = root.offsetTop; dive = H * 1.1; step = (root.offsetHeight - H - dive * 0.55) / END;
  };
  const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;

  // swap a small still for the full poster only once it is decoded, so the swap never costs a frame
  const sharpen = (img: HTMLImageElement) => {
    const full = new Image(); full.src = img.dataset.full!; delete img.dataset.full;
    full.decode().then(() => { img.src = full.src; }, () => {});
  };
  let s = scrollY, spin = 0, px = 0, py = 0, mx = 0, my = 0, active = -1, raf = 0, last = 0;
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; } }, { passive: true });

  function frame(ts: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(50, ts - last || 16); last = ts;
    s += (scrollY - s) * (1 - Math.exp(-dt / 95));
    px += (mx - px) * 0.06; py += (my - py) * 0.06;
    const y = s - top;
    const d = smooth(clamp(y / dive));                    // 0 sphere → 1 corridor
    const cam = clamp((y - dive * 0.55) / step, 0, END);      // films travelled
    spin += dt * 0.00016 * (1 - d);
    const cs = Math.cos(spin + d * 0.9 + px * 0.9), sn = Math.sin(spin + d * 0.9 + px * 0.9);
    const shrink = W < 700 ? 0.27 : 0.2;
    title.style.opacity = String(1 - clamp(d * 2.2)); title.style.transform = `scale(${1 + d * 0.5})`;
    hint.style.opacity = d > 0.04 ? '0' : '1';

    let best = -1, bestGap = 1e9;
    for (const t of tiles) {
      const rx = t.sx * cs - t.sz * sn, rz = t.sx * sn + t.sz * cs;
const bx = rx * R, by = t.sy * R - H * 0.05, bz = rz * R - R * 0.3;
      const shade = 0.4 + 0.6 * ((rz + 1) / 2);
      // corridor: wide films on the left, tall on the right; each film's other stills hang further out
      const side = (t.wide ? -1 : 1) * (t.main || t.n === 1 ? 1 : -1);
      let lx: number, ly: number, ls = 1, dim = 1;
      if (t.main) {
        lx = side * W * (W < 700 ? (t.wide ? 0.1 : 0.2) : t.wide ? 0.21 : 0.24);
        ly = (W < 700 ? -H * 0.07 : -H * 0.03) + ((t.i % 4) - 1.5) * H * 0.022;
      } else {
        lx = side * W * (W < 700 ? 0.85 : 0.68 + (t.f % 3) * 0.12);
        ly = (t.n === 1 || side < 0 ? -1 : 1) * H * (0.42 + (t.f % 4) * 0.09); // bottom left stays clear for the caption
        ls = W < 700 ? 0.6 : 0.52; dim = 0.62;
      }
      lx -= px * 60; ly -= py * 40;
      const lz = -(t.f + 0.35 + (t.main ? 0 : 0.45)) * GAP + cam * GAP;
      const x = mix(bx, lx, d), yy = mix(by, ly, d), z = mix(bz, lz, d), sc = mix(shrink, ls, d);
      const fog = clamp(1 + (z + 400) / FOG), near = clamp((PERSP * 0.6 - z) / 240);
      const op = mix(shade, smooth(fog) * near * dim, d);
      if (t.main && d > 0.7 && z < 330) { const g = Math.abs(z - 40); if (g < bestGap) { bestGap = g; best = t.i; } }
      const vis = op > 0.02 && z < PERSP * 0.8;
      if (vis !== t.vis) { t.vis = vis; t.el.style.visibility = vis ? 'visible' : 'hidden'; }
      if (!vis) continue;
      t.el.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${yy.toFixed(1)}px,${z.toFixed(1)}px) scale(${sc.toFixed(3)})`;
      if (Math.abs(op - t.op) > 0.01) { t.op = op; t.el.style.opacity = op.toFixed(2); }
    }
    if (best !== active) {
      active = best;
      now.classList.toggle('on', best >= 0);
      if (best >= 0) { nowT.textContent = els[best].dataset.title!; nowL.textContent = els[best].dataset.line!; }
      for (let i = 0; i < N; i++) {
        const { img } = tiles[i];
        if (best >= 0 && i >= best - 1 && i <= best + 3 && img.dataset.full) sharpen(img);
        if (best >= 0 && (i === best || i === best + 1)) playClip(img); else stopClip(img, Math.abs(i - best) > 3);
      }
    }
  }
  const run = (on: boolean) => { if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); } else if (!on && raf) { cancelAnimationFrame(raf); raf = 0; active = -1; tiles.forEach((t) => stopClip(t.img)); } };
  let seen = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; run(seen && !document.querySelector('dialog[open]')); }).observe(root);
  document.addEventListener('player', () => run(seen && !document.querySelector('dialog[open]')));
  size(); addEventListener('resize', size); addEventListener('load', size);
  // keyboard: tabbing to a film flies to it
  for (const t of tiles) if (t.main) t.el.addEventListener('focus', () => { if (t.el.matches(':focus-visible')) scrollTo({ top: top + dive * 0.55 + (t.i + 0.35) * step, behavior: 'instant' as ScrollBehavior }); });
}
