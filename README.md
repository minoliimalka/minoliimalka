# Minoli Imalka — Architecture Portfolio

A React + TypeScript portfolio with curved paper transitions, scroll/swipe navigation, keyboard controls, full-resolution drawing inspection, URL hash deep linking, and an accessible CV viewer.

Production address: https://minoliimalka.studio/

## Develop locally

Use **Node.js 24.x** and npm. The Node version is also declared in package.json and .mise.toml.

```sh
npm ci
npm run dev
```

Open http://localhost:8443/. The PORT environment variable can override the development port.

## GitHub → Vercel

1. Create an empty GitHub repository and push this project's source files, including package-lock.json, vercel.json and public/.
2. In Vercel, import that GitHub repository.
3. Use the repository root as the Root Directory. The committed vercel.json sets:
   - Framework: **Vite**
   - Install command: **npm ci**
   - Build command: **npm run build**
   - Output directory: **dist**
   - Security and caching headers for assets and CV PDFs.
4. Use **Node.js 24.x**. No environment variables, database or server functions are required.
5. Deploy. Assign minoliimalka.studio to the project if available, then verify the portfolio and contact links at that address.

Commit **source files and public artwork**, not dist/ or node_modules/. Vercel builds the site from GitHub. GitHub Actions runs formatting, linting, tests, and production-build checks on pushes and pull requests.

The .gitignore excludes build output, dependencies, environment files, Vercel local state, editor files and local design references. Artwork is committed as ordinary Git files; Git LFS is not required. Keep package-lock.json committed for reproducible installations.

Official guides: [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite), [GitHub integration](https://vercel.com/docs/git/vercel-for-github).

## Checks and other static hosts

```sh
npm run format:check
npm run lint
npm test
npm run build
npm run preview
```

The build checks TypeScript before generating dist/. Preview serves that output locally on port 8443; stop the development server first, or run `npm run preview -- --port 8444`.

For manual static hosting, upload only the contents of dist/. Relative asset URLs support domain roots and subdirectories; keep a trailing slash on subdirectory URLs. URL hash routing (`#about`, `#museum-of-pure-air`, `#cv`, etc.) works without SPA rewrite rules.

`npm run format` formats TypeScript and React source. `npm run typecheck` runs TypeScript checks separately.

## Project structure

- `src/App.tsx`: reader navigation, hash deep linking, zoom triggers, and interactive project/contact hotspots.
- `src/PageTurn.tsx`: curved paper animation, cached underside color, and `ResizeObserver`-backed sizing.
- `src/CvModal.tsx`: native `<dialog>` CV viewer with Open/Download links and mobile fallback.
- `src/ZoomModal.tsx`: native `<dialog>` full-resolution drawing inspection lightbox.
- `src/portfolio.ts`: page metadata, slugs, section mappings, contact links, hash helpers, and LRU image loader.
- `src/index.css`: standalone responsive CSS with container queries and WCAG AA contrast.
- `src/main.tsx`: React entry point.
- `src/test-setup.ts`, `src/portfolio.test.ts`, `src/App.test.tsx`: Vitest + Testing Library unit and reader tests.
- `public/portfolio/`: 15 WebP pages (`page-NN.webp`) plus 1280px responsive variants (`page-NN-1280.webp`) with a 16:9 aspect ratio.
- `public/CV/minoli-imalka-cv.pdf`: downloadable Curriculum Vitae PDF.
- `public/og-image.jpg`: 1200 × 630 Open Graph / Twitter social preview image.
- `public/favicon.svg`, `robots.txt`, `sitemap.xml`: public site metadata.
- `index.html`: title, description, LCP preload, social tags, JSON-LD structured data, and semantic `<noscript>` fallback.
- `vite.config.ts`, `vitest.config.ts`, `tsconfig.json`: build, test, and type-check settings.

Replace artwork using the same `page-NN.webp` and `page-NN-1280.webp` filenames and 16:9 ratio. If the page count or order changes, update `src/portfolio.ts` (and hotspot coordinates in `src/portfolio.ts` / `src/index.css` if layout positions change). Original pages are 2400 × 1350; the updated contact page is 1920 × 1080.

Both outgoing and destination images are decoded before a turn starts, with an LRU cache capped at 6 decoded images. Neighboring pages preload, reduced-motion preferences skip animation, and failed navigation keeps the current page available with a Retry control.

If the public domain changes, update `index.html`, `public/robots.txt`, `public/sitemap.xml`, `contactLinks` in `src/portfolio.ts`, and the contact artwork.
