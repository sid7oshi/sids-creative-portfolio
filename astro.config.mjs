import { defineConfig } from 'astro/config';

// Vercel serves the site from "/". GitHub Pages serves it from "/<repo>/", so its workflow sets SITE and BASE.
export default defineConfig({
  site: process.env.SITE ?? 'https://sid7oshi.vercel.app',
  base: process.env.BASE ?? '/',
  trailingSlash: 'ignore',
  build: { inlineStylesheets: 'always' },
  // the default CSS minifier folds `translate` into `transform`, which breaks animated elements
  vite: { build: { cssMinify: false } },
  devToolbar: { enabled: false },
});
