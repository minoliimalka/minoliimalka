# Minoli Imalka — Architecture Portfolio

Standalone React 19 + TypeScript + Vite 8 + plain CSS project. Hosted as a static site through GitHub and Vercel.

## Development and checks

- Use Node.js 24.x and npm; package-lock.json is the only dependency lockfile.
- Check for an existing server before starting `npm run dev`. Default port: 8443.
- Run `npm run format` for TypeScript/React formatting.
- Run `npm run format:check`, `npm run lint`, `npm test`, and `npm run build` before delivery. The build includes TypeScript checking.
- Vercel builds from source using vercel.json and publishes dist/. Do not commit generated output or node_modules/.

## Structure

- src/App.tsx: reader controls, hash deep linking, navigation, zoom triggers, and image hotspots.
- src/PageTurn.tsx: paper animation, cached underside color, and ResizeObserver sizing.
- src/CvModal.tsx: native `<dialog>` CV viewer with mobile fallback, open-in-new-tab, and download actions.
- src/ZoomModal.tsx: native `<dialog>` full-resolution spread inspector with zoom toggle and arrow navigation.
- src/portfolio.ts: page entries/slugs/sections, contact links, hash helpers, responsive image helpers, and LRU image loader.
- src/main.tsx: React entry point and global CSS import.
- src/index.css: standalone global styling (no Tailwind CSS dependency).
- src/test-setup.ts, src/portfolio.test.ts, src/App.test.tsx: Vitest + Testing Library setup and tests.
- public/portfolio/: WebP artwork, `page-01.webp` through `page-15.webp`, plus `page-NN-1280.webp` responsive variants.
- public/CV/minoli-imalka-cv.pdf: CV PDF served with a URL-safe filename.
- public/og-image.jpg: 1200×630 social preview image derived from page 1.
- index.html: metadata, LCP preload, OG/Twitter tags, JSON-LD structured data, and semantic `<noscript>` fallback.
- vite.config.ts, vitest.config.ts: Vite and Vitest configs, relative asset base.
- .mise.toml and package.json: Node.js version.
- .github/workflows/ci.yml: formatting, lint, test, and production-build checks.

## Code quality

Preserve existing artwork and aspect ratios. Preload and decode both images before page turns. Keep forward/backward navigation, reduced motion, keyboard controls, and touch support working.

Use native `<dialog>` with `showModal()` for modals (no manual `role="dialog"`, `aria-modal`, or `body` overflow locking).

Use double quotes for strings containing apostrophes or escape single quotes. Close JSX tags and balance braces. Export components as default exports.

Keep secrets, local references and temporary verification files out of Git. Do not add Git LFS rules for this artwork.
