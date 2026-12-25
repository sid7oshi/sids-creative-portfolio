# Sid's creative portfolio

The portfolio of Sid Doshi, filmmaker and video editor in Pune. Four pages: Home, Work, Experiments, Contact.

**Live:** https://sid7oshi.vercel.app

## The idea

When Sid was ten he took apart a friend's computer. So on this site, things open.

| Where | What opens |
|---|---|
| Opening | The name splits and four frames from the films appear inside it, then Sid does |
| Home | A 3D computer comes apart, goes back together, and comes apart again as you scroll |
| What I do | Each word opens around a clip |
| Work | A globe of films opens into a corridor you fly down: wide on the left, tall on the right |
| Experiments | One frame of Knock On comes apart into its six layers |
| Between pages | The next page opens like a pair of doors |

## Rules the design follows

- **Amber means click.** `--lamp` is never used on anything else, so the eye learns it once. A test enforces this.
- **No small text.** Nothing is under 18px, on any screen. A test enforces this too.
- **Colours come from one photo.** The wall, the sweater and the lamps.
- **One typeface.** Anek (Ek Type, OFL). It has a width axis, so letters can open too.
- **Nothing loads from another site** until someone presses play.

## Run it

Needs Node 22.23.4 or newer.

```bash
npm install
npm run dev
```

`npm test` builds the site and checks it in four screen sizes: errors, overflow, text size, accessibility, the player, the filters and the contact form.
Set `CHROME_PATH` to use a browser you already have, or run `npx playwright install chromium` once.
Keep the screen awake while they run: Chrome stops drawing when a Mac's display sleeps, and tests that wait for animation will time out.
GitHub runs the same tests in Safari's engine (iPhone and Mac) and Firefox on every push.

## Change things

- **Add a film:** put it in `src/data/films.json`, then run `python3 scripts/media.py <folder with the videos> <id>`. It cuts the loop, the poster and the stills. `cuts` are the three moments it uses, in seconds. Keep the list alternating wide and tall.
- **Change the words:** they are in `src/pages/`. Links are in `src/data/site.ts`.
- **Re-render the computer:** `Blender -b -P scripts/blender/computer.py -- <outdir> 0 39 1200 56`, then convert the PNGs to WebP in `public/pc/l` (1200px) and `public/pc/s` (720px).

## Deploy

The main address is https://sid7oshi.vercel.app. Publish to it with `npx vercel@latest deploy --prod`.

Every push to `main` runs the tests and then updates a second copy at https://sid7oshi.github.io/sids-creative-portfolio/. That copy names the Vercel address as the original, so search engines list one site.

## Credits

Phone photo in the Knock On frame: "Front of the Redmi 15C" by JGBlue1509, CC0. Everything else is Sid's.
