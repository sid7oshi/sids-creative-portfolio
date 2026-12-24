import films from '../data/films.json';
type Film = { id: string; yt: string; title: string; shape: string; line: string; file?: string };

const dlg = document.querySelector<HTMLDialogElement>('[data-player]')!;
const screen = dlg.querySelector<HTMLElement>('.screen')!;
const title = dlg.querySelector('h2')!, line = dlg.querySelector('p')!;
let now: Film, from: HTMLElement | null = null;
const base = import.meta.env.BASE_URL.replace(/\/$/, '');

function show(f: Film) {
  now = f;
  title.textContent = f.title;
  line.textContent = f.line;
  screen.className = 'screen ' + f.shape;
  let el: HTMLElement;
  if (f.file) {
    const v = document.createElement('video');
    v.src = `${base}/${f.file}`; v.controls = true; v.autoplay = true; v.playsInline = true; v.poster = `${base}/posters/${f.id}.webp`;
    el = v;
  } else {
    const i = document.createElement('iframe');
    i.src = `https://www.youtube-nocookie.com/embed/${f.yt}?autoplay=1&rel=0&playsinline=1&color=white`;
    i.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; i.allowFullscreen = true; i.title = f.title;
    i.referrerPolicy = 'strict-origin-when-cross-origin';
    el = i;
  }
  screen.replaceChildren(el);
}
/* "Next" stays in the list the visitor was browsing: only films that are visible on this page */
function next() {
  const onPage = films.filter((f) => [...document.querySelectorAll<HTMLElement>(`[data-list] [data-film="${f.id}"]`)].some((a) => !a.closest('[hidden]')));
  const list = (onPage.length > 1 ? onPage : films) as Film[];
  show(list[(list.findIndex((f) => f.id === now.id) + 1) % list.length]);
}
document.addEventListener('click', (e) => {
  const a = (e.target as HTMLElement).closest<HTMLElement>('[data-film]');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  const f = films.find((x) => x.id === a.dataset.film) as Film | undefined;
  if (!f) return;
  e.preventDefault();
  from = a; show(f); dlg.showModal(); document.dispatchEvent(new Event('player'));
});
dlg.querySelector('[data-next]')!.addEventListener('click', next);
dlg.querySelector('[data-close]')!.addEventListener('click', () => dlg.close());
dlg.addEventListener('close', () => { screen.replaceChildren(); from?.focus({ preventScroll: true }); document.dispatchEvent(new Event('player')); });
