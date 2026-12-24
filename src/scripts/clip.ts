/* A silent loop that sits on top of its poster only while it is wanted.
   The video itself stays out of the page and is painted to a canvas: Chrome drops the whole page
   to about 30 fps while a 24 fps <video> is on screen, which ruins scrolling through the corridor. */
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const saver = (navigator as any).connection?.saveData === true;
const live = new WeakMap<HTMLImageElement, { video: HTMLVideoElement; canvas: HTMLCanvasElement; raf: number }>();

export function playClip(img: HTMLImageElement) {
  if (calm || saver) return;
  let c = live.get(img);
  if (!c) {
    const video = document.createElement('video'), canvas = document.createElement('canvas');
    video.muted = true; video.loop = true; video.playsInline = true; video.preload = 'auto';
    canvas.className = 'clip'; canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'opacity:0;transition:opacity .25s';
    video.addEventListener('loadedmetadata', () => { canvas.width = video.videoWidth; canvas.height = video.videoHeight; }, { once: true });
    video.src = img.dataset.clip!;
    img.after(canvas);
    c = { video, canvas, raf: 0 };
    live.set(img, c);
  }
  if (!c.video.paused) return;
  const { video, canvas } = c, ctx = canvas.getContext('2d', { alpha: false })!, me = c;
  let seen = -1;
  const paint = () => {
    if (video.paused) return;
    if (video.readyState >= 2 && video.currentTime !== seen) { seen = video.currentTime; ctx.drawImage(video, 0, 0); canvas.style.opacity = '1'; }
    next();
  };
  const next = () => { if ('requestVideoFrameCallback' in video) (video as any).requestVideoFrameCallback(paint); else me.raf = requestAnimationFrame(paint); };
  video.play().then(next, () => {});
}
export function stopClip(img: HTMLImageElement, drop = false) {
  const c = live.get(img);
  if (!c) return;
  c.video.pause(); cancelAnimationFrame(c.raf);
  if (drop) { c.video.removeAttribute('src'); c.video.load(); c.canvas.remove(); live.delete(img); }
}
