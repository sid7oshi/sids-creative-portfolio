import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import films from '../src/data/films.json' with { type: 'json' };

const pages = ['/', '/work/', '/experiments/', '/contact/', '/404.html'];
const seen = (page: Page) => page.addInitScript(() => { sessionStorage.opened = '1'; });

for (const path of pages) {
  test(`${path} loads clean, fits the screen, and has no small text`, async ({ page }) => {
    const bad: string[] = [];
    page.on('pageerror', (e) => bad.push(e.message));
    page.on('console', (m) => m.type() === 'error' && bad.push(m.text()));
    page.on('response', (r) => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`));
    await seen(page);
    await page.goto(path);
    // walk the page so everything lazy gets its chance to fail
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight * 0.8) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
    expect(bad).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const small = await page.evaluate(() => {
      const out: string[] = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (w.nextNode()) {
        const el = w.currentNode.parentElement!, t = w.currentNode.textContent!.trim();
        if (!t || el.closest('script,style,.scene')) continue;
        const px = parseFloat(getComputedStyle(el).fontSize);
        if (px < 18) out.push(`${px}px "${t.slice(0, 40)}"`);
      }
      return out;
    });
    expect(small).toEqual([]);
  });

  test(`${path} passes accessibility checks`, async ({ page }) => {
    await seen(page);
    await page.goto(path);
    await page.waitForTimeout(400);
    const { violations } = await new AxeBuilder({ page }).exclude('.scene').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target + ' ' + (n.any[0]?.message ?? '')).slice(0, 3)}`)).toEqual([]);
  });
}

test('the lamp colour is only used on things you can click', async ({ page }) => {
  await seen(page);
  for (const path of pages) {
    await page.goto(path);
    const wrong = await page.evaluate(() => [...document.querySelectorAll('body *')].filter((el) => {
      const s = getComputedStyle(el), lamp = 'rgb(240, 174, 78)';
      const own = s.backgroundColor === lamp || (s.color === lamp && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim()));
      return own && !el.closest('a,button');
    }).map((el) => el.outerHTML.slice(0, 80)));
    expect(wrong).toEqual([]);
  }
});

test('the opening plays once, ends by itself, and any input skips it', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveClass(/opening/);
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('html')).not.toHaveClass(/opening/);
  await page.reload();
  await expect(page.locator('html')).not.toHaveClass(/opening/);
});

test('the hero shows name, face and button without overlap', async ({ page }) => {
  await seen(page);
  await page.goto('/');
  const box = async (s: string) => (await page.locator(s).boundingBox())!;
  const say = await box('.say'), dock = await box('.dock'), view = page.viewportSize()!;
  expect(say.y + say.height).toBeLessThanOrEqual(dock.y);
  for (const s of ['.sid', '.doshi']) { const b = await box(s); expect(b.x).toBeGreaterThanOrEqual(-2); expect(b.x + b.width).toBeLessThanOrEqual(view.width + 2); }
});

test('the computer comes apart, goes back together, and opens again', async ({ page }) => {
  await seen(page);
  await page.goto('/');
  const at = async (p: number) => {
    await page.evaluate((p) => { const s = document.querySelector<HTMLElement>('[data-story]')!; scrollTo(0, s.offsetTop + (s.offsetHeight - innerHeight) * p); }, p);
    await page.waitForTimeout(500);
    return page.locator('.lines li.on').textContent();
  };
  expect(await at(0.05)).toContain('took apart');
  expect(await at(0.35)).toContain('didn’t go back');
  expect(await at(0.55)).toContain('YouTube');
  expect(await at(0.99)).toContain('Now I shoot');
  await expect(page.locator('[data-story]')).toHaveClass(/inside/);
  const painted = await page.locator('.stage canvas').evaluate((c: HTMLCanvasElement) => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data.some((v, i) => i % 4 === 3 && v > 0));
  expect(painted).toBe(true);
});

test('flying through the corridor names the film in front', async ({ page }) => {
  await page.goto('/work/');
  await page.evaluate(() => scrollTo(0, innerHeight * 2.4));
  await expect(page.locator('[data-now]')).toHaveClass(/on/);
  await expect(page.locator('[data-now] p').first()).not.toBeEmpty();
  await expect(page.locator('.tile canvas').first()).toBeAttached();
  expect(await page.locator('.tile canvas').count()).toBeLessThanOrEqual(8);
});

test('corridor alternates wide and tall', async ({ page }) => {
  await page.goto('/work/');
  const shapes = await page.locator('.tile:not(.extra)').evaluateAll((els) => els.map((e) => (e.classList.contains('wide') ? 'w' : 't')).join(''));
  expect(shapes).toBe('wtwtwtwtwtwtwtw');
});

test('filters show the right films and survive a shared link', async ({ page }) => {
  await page.goto('/work/#faceless-video');
  const shown = page.locator('[data-list] li:visible');
  await expect(shown).toHaveCount(films.filter((f) => f.kind === 'Faceless video').length);
  await page.getByRole('button', { name: 'Everything' }).click();
  await expect(shown).toHaveCount(films.length);
});

test('the player opens, moves on, and closes', async ({ page }) => {
  await page.route(/youtube/, (r) => r.fulfill({ contentType: 'text/html', body: 'film' }));
  await page.goto('/work/#video-editing');
  await page.locator('#lavish a').click();
  const dlg = page.locator('dialog');
  await expect(dlg).toBeVisible();
  await expect(dlg.locator('iframe')).toHaveAttribute('src', /TLN6IQtjKHU/);
  await dlg.getByRole('button', { name: 'Next film' }).click();
  await expect(dlg.locator('h2')).toHaveText('Style study');
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(dlg.locator('iframe')).toHaveCount(0);
});

test('no request leaves the site until someone presses play', async ({ page }) => {
  const out: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:')) out.push(r.url()); });
  for (const p of pages) await page.goto(p, { waitUntil: 'networkidle' });
  expect(out).toEqual([]);
});

test('the contact form writes a complete email', async ({ page }) => {
  // catch the mailto link instead of opening a mail app
  await page.addInitScript(() => addEventListener('click', (e) => { const a = (e.target as HTMLElement).closest?.('a[href^="mailto:"]') as HTMLAnchorElement | null; if (a) { e.preventDefault(); (window as any).mail = a.href; } }, true));
  await page.goto('/contact/');
  await page.getByRole('button', { name: 'Chai' }).click();
  await expect(page.getByLabel('Your name')).toBeFocused();
  await page.getByLabel('Your name').fill('Asha & Co');
  await page.getByLabel('Faceless video').check();
  await page.getByLabel('What’s on your mind?').fill('A channel about trains?');
  await page.getByRole('button', { name: 'Write the email' }).click();
  const gmail = new URL((await page.getByRole('link', { name: 'Open it in Gmail' }).getAttribute('href'))!);
  expect(gmail.searchParams.get('to')).toBe('sid.doshi.flame@gmail.com');
  expect(gmail.searchParams.get('su')).toBe('Chai with Asha & Co');
  expect(gmail.searchParams.get('body')).toContain('A channel about trains?');
  expect(gmail.searchParams.get('body')).toContain('Looking for: Faceless video');
  const mail = new URL(await page.evaluate(() => (window as any).mail));
  expect(mail.pathname).toBe('sid.doshi.flame@gmail.com');
  expect(mail.searchParams.get('subject')).toBe('Chai with Asha & Co');
});

test('with reduced motion, everything is readable without animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/opening/);
  await expect(page.locator('.lines li')).toHaveCount(5);
  for (const li of await page.locator('.lines li').all()) await expect(li).toHaveCSS('opacity', '1');
});

test('search engines can read it', async ({ page, request }) => {
  const titles = new Set<string>();
  for (const p of pages.slice(0, 4)) {
    await page.goto(p);
    titles.add(await page.title());
    expect((await page.locator('meta[name=description]').getAttribute('content'))!.length).toBeGreaterThan(50);
    await expect(page.locator('h1')).toHaveCount(1);
    await expect(page.locator('meta[name=robots]')).toHaveCount(0);
  }
  expect(titles.size).toBe(4);
  expect(await (await request.get('/sitemap.xml')).text()).toContain('experiments');
  expect((await request.get('/img/og.jpg')).status()).toBe(200);
});
