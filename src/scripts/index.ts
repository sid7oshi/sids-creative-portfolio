/* Film list: filters, plus silent previews on hover (mouse) or in view (touch). */
import { playClip, stopClip } from './clip';
const list = document.querySelector<HTMLElement>('[data-list]')!;
const buttons = [...list.querySelectorAll<HTMLButtonElement>('[data-kind]')].filter((b) => b.tagName === 'BUTTON');
const items = [...list.querySelectorAll<HTMLElement>('li[data-kind]')];

function filter(kind: string) {
  for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.kind === kind));
  for (const li of items) li.hidden = !!kind && li.dataset.kind !== kind;
  for (const s of list.querySelectorAll<HTMLElement>('[data-shelf]')) s.hidden = !s.querySelector('li:not([hidden])');
}
for (const b of buttons) b.addEventListener('click', () => { filter(b.dataset.kind!); history.replaceState(null, '', b.dataset.kind ? '#' + b.dataset.kind : location.pathname); });
function fromHash() {
  const k = location.hash.slice(1);
  if (buttons.some((b) => b.dataset.kind && b.dataset.kind === k)) { filter(k); list.scrollIntoView(); }
}
addEventListener('hashchange', fromHash);
fromHash(); addEventListener('load', fromHash, { once: true });

const pics = [...list.querySelectorAll<HTMLImageElement>('.pic img')];
if (matchMedia('(hover: hover)').matches) {
  for (const p of pics) { const a = p.closest('a')!; a.addEventListener('pointerenter', () => playClip(p)); a.addEventListener('pointerleave', () => stopClip(p)); }
} else {
  const io = new IntersectionObserver((es) => { for (const e of es) { const p = e.target.querySelector('img')!; if (e.isIntersecting) playClip(p); else stopClip(p, true); } }, { rootMargin: '-25% 0px -25% 0px' });
  pics.forEach((p) => io.observe(p.closest('.pic')!));
}
