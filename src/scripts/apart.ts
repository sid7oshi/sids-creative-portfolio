/* One Knock On frame, pulled apart layer by layer. */
import { playClip, stopClip } from './clip';
const reel = document.querySelector<HTMLImageElement>('[data-auto]')!;
new IntersectionObserver(([e]) => (e.isIntersecting ? playClip(reel) : stopClip(reel))).observe(reel);

const root = document.querySelector<HTMLElement>('[data-apart]')!;
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stack = root.querySelector<HTMLElement>('.stack')!;
const layers = [...root.querySelectorAll<HTMLElement>('.layer')];
const steps = [...root.querySelectorAll<HTMLElement>('.step')];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const ease = (t: number) => t * t * (3 - 2 * t);
let queued = false;
function update() {
  queued = false;
  const r = root.getBoundingClientRect();
  if (r.bottom < 0 || r.top > innerHeight) return;
  const p = clamp(-r.top / (r.height - innerHeight));
  const e = calm ? 1 : ease(clamp((p - 0.05) / 0.13)) * (1 - ease(clamp((p - 0.93) / 0.07)));
  const n = p < 0.14 ? 0 : Math.min(layers.length, 1 + Math.floor((p - 0.14) / (0.8 / layers.length)));
  const tall = innerWidth < 700 || innerWidth < innerHeight;
  const spread = stack.offsetHeight * (tall ? 0.19 : 0.205);
  stack.style.transform = `rotateX(${8 * e}deg) rotateY(${-52 * e}deg) scale(${1 - 0.14 * e})`;
  stack.style.setProperty('--e', e.toFixed(3));
  layers.forEach((l, i) => {
    const lit = e > 0.5 && n - 1 === i;
    l.style.transform = `translateZ(${((i - 2.5) * spread * e).toFixed(1)}px)`;
    l.classList.toggle('lit', lit);
    l.style.opacity = e > 0.5 && n > 0 && !lit && !calm ? '.38' : '1';
  });
  steps.forEach((s, i) => s.classList.toggle('on', i === n));
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(update); } };
addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask); update();
