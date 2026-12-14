# Squish

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Nuxt](https://img.shields.io/badge/Nuxt-4.6.x-00DC82?logo=nuxt.js&logoColor=white)](https://nuxt.com/)
[![Vue](https://img.shields.io/badge/Vue-3.5.x-4FC08D?logo=vue.js&logoColor=white)](https://vuejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.x-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Nuxt UI](https://img.shields.io/badge/Nuxt_UI-4.12.x-00DC82)](https://ui.nuxt.com/)
[![Nuxt SEO](https://img.shields.io/badge/Nuxt_SEO-4.0.x-00DC82)](https://nuxtseo.com/)

> **Image compression for writers and developers**

Squish makes pictures smaller inside your own browser. You drop in a picture, pick a quality, optionally change its format or dimensions, compare the result against the original with a slider, and download it. Nothing is uploaded: the site has no server program to upload to, its security policy forbids the page from contacting any other website, and after the first visit it works with no internet connection at all.

Live at **[squish.icjia.app](https://squish.icjia.app/)**. A plain-language, interactive explanation of how it works is at **[squish.icjia.app/technical-details](https://squish.icjia.app/technical-details)**.

## Contents

- [Screenshots](#screenshots)
- [Features](#features)
- [Quick start](#quick-start)
- [How it works](#how-it-works)
- [Known limits](#known-limits)
- [Tech stack](#tech-stack)
- [Testing](#testing)
- [Project structure](#project-structure)
- [Deployment](#deployment)
- [Security and accessibility audits](#security-and-accessibility-audits)
- [Contributing](#contributing)
- [License](#license)

## Screenshots

### The tool

The sample image loaded at quality 30, with the comparison slider and zoom controls.

![Squish with the sample image loaded: quality slider, zoom controls and a before/after comparison of a city skyline](documentation/screenshot.jpg)

The controls: quality, output format, longest side, and a running total of what was saved.

![Quality guidance, Save as and Longest side menus, and a summary showing 67% saved](documentation/tool-controls.jpg)

### The technical details page

A live demo opens the page: the browser draws a picture, then compresses it on the device as the slider moves. The panel on the right magnifies part of it eight times.

![Technical details page: headline "Squish makes pictures smaller. They never leave your device." above a live compression demo](documentation/technical-details-hero.jpg)

A calculator for what unsquished pictures cost a reader in waiting time.

![Load-time calculator comparing 19 seconds before with 5.8 seconds after](documentation/technical-details-load-time.jpg)

Where a picture travels with Squish compared with a typical upload site.

![Diagram of three stations, Your device, The internet and Someone else's computer, with only the first in use](documentation/technical-details-privacy.jpg)

The five steps from drop to download, and how much room the picture takes up at each.

![Five-step walkthrough: Check, Hand off, Unpack, Repack, Save](documentation/technical-details-steps.jpg)

## Features

- **Private by construction**: all processing happens in the browser. The Content Security Policy lists no third-party host, so the page cannot send data elsewhere.
- **Works offline**: after the first visit the tool runs with no connection, and can be installed as an app. Turning on airplane mode and squishing a picture is the simplest proof that nothing is uploaded.
- **Live comparison**: a divider between the original and the compressed picture, moved by mouse, touch or the arrow keys.
- **Zoom and pan**: 100% to 800% with the buttons or the mouse wheel; drag to pan when zoomed in.
- **Real-time quality control**: a 10 to 100 quality slider, with the new size and saving shown as you move it and colour-coded warnings at low settings.
- **Format conversion**: keep the original format, or save as JPG or WebP. This is how a PNG gets much smaller.
- **Resizing**: scale large pictures down to a chosen longest side, from 2,560 px to 800 px.
- **Five input formats**: PNG, JPG, WebP and AVIF everywhere; HEIC (iPhone photos) in Safari.
- **Three ways in**: drag and drop, the file picker, or paste from the clipboard.
- **Batch processing**: add several pictures and download them individually or together as one ZIP file.
- **Sample image**: try the tool without a file of your own. The sample is served from the site itself.
- **Technical details page**: an interactive, jargon-free explanation at `/technical-details`, with a live compression demo, a load-time calculator, a privacy diagram, a step-by-step walkthrough and a rounding demo.
- **Dark, responsive, accessible**: no sideways scroll from 320 px up; both pages pass axe-core at WCAG 2.1 AA with zero violations.

## Quick start

Requires Node.js 22.22.3 or later (Nuxt 4.6 refuses to install on older 22.x releases; `.nvmrc` pins a known-good version) and yarn.

```bash
git clone https://github.com/ICJIA/icjia-squish-2026.git
cd icjia-squish-2026
yarn install
yarn dev
```

The app is then at `http://localhost:3000`.

```bash
yarn generate   # build the static site into dist/
yarn preview    # preview the build
```

`yarn dev` sends no security headers and runs no service worker. To check a change against the production Content Security Policy:

```bash
yarn generate
yarn serve:dist   # serves dist/ with the headers from netlify.toml on port 4391
```

## How it works

1. **Check**: the file must be PNG, JPG, WebP, AVIF or HEIC, and 50 MB or less. Anything else is refused with a message and never added to the list.
2. **Hand off**: the work goes to a Web Worker (`public/compression-worker.js`) so the page stays responsive. One worker serves the whole page and keeps recently decoded pictures (up to 80 megapixels in total), so changing the quality re-encodes without decoding again. Browsers without `OffscreenCanvas` do the same work on the main thread.
3. **Unpack**: `createImageBitmap()` decodes the picture and it is drawn onto a canvas, scaled down if a longest side was chosen. A picture of more than 100 megapixels is refused at this point.
4. **Repack**: `convertToBlob()` re-encodes with the browser's own JPEG, WebP or PNG encoder at the chosen quality. By default the picture keeps its format; AVIF and HEIC, which browsers cannot write, become JPG.
5. **Save**: the result is held in memory as a Blob for the comparison slider and for download as `<name>_compressed.<ext>`. Several pictures are packed into `squish-images.zip` by a small ZIP writer in `app/utils/zip.ts`. The original file is never modified.

Changing the quality, format or size recompresses every picture after a 150 ms pause.

## Known limits

- **PNG output ignores the quality slider.** PNG is lossless, so the browser's encoder has no quality setting. The tool shows a note when this applies and suggests saving as JPG or WebP.
- **HEIC opens only where the browser can decode it.** Today that is Safari. In Chrome, Edge and Firefox a HEIC photo is refused with a message that says so. This was tested only through the refusal path; it has not been tested in Safari.
- **Output is JPG, WebP or PNG.** Browsers cannot write AVIF or HEIC.
- **Metadata is removed.** Because only the pixels are saved, EXIF data (camera model, time, GPS position) and embedded colour profiles do not survive. This is usually desirable for sharing, but it is not optional.
- **Transparency becomes white in a JPG.** JPG has no transparency.
- **GIF, SVG and TIFF are refused.**

## Tech stack

- **[Nuxt 4](https://nuxt.com/)** with **[Vue 3](https://vuejs.org/)** and **[TypeScript](https://www.typescriptlang.org/)**, pre-rendered to static files with `nuxt generate`
- **[Nuxt UI 4](https://ui.nuxt.com/)** on **[Tailwind CSS 4](https://tailwindcss.com/)**, with Lucide icons compiled into the bundle at build time
- **[Nuxt SEO](https://nuxtseo.com/)** for the sitemap, robots.txt and meta tags
- **Canvas API** and a **Web Worker** for compression; no compression library is shipped
- **[Vite PWA](https://vite-pwa-org.netlify.app/frameworks/nuxt)** (Workbox) for the offline service worker and web app manifest
- **[Vitest 4](https://vitest.dev/)** with happy-dom and Vue Test Utils for unit tests
- **[Playwright](https://playwright.dev/)** for browser tests against the built site
- **[Netlify](https://www.netlify.com/)** static hosting; **GitHub Actions** for CI

## Testing

```bash
yarn test              # 146 unit tests
yarn test:e2e          # build the site, then run 25 browser tests against it
yarn test:e2e:only     # browser tests against an existing dist/
yarn test:watch        # unit tests in watch mode
yarn test:coverage     # unit tests with a coverage report
yarn lint              # ESLint
yarn typecheck         # vue-tsc
```

The browser tests need a one-time `npx playwright install chromium`.

### Unit tests (Vitest)

| Test file | Tests |
|-----------|-------|
| `composables/useImageCompression.test.ts` | 39 |
| `components/ComparisonSlider.test.ts` | 32 |
| `components/QualityIndicator.test.ts` | 24 |
| `components/ImageCompressor.test.ts` | 21 |
| `utils/zip.test.ts` | 12 |
| `utils/explainers.test.ts` | 11 |
| `utils/structuredData.test.ts` | 7 |

Statement coverage, measured 2026-11-10: `QualityIndicator.vue` 100%, `ImageCompressor.vue` 72%, `useImageCompression.ts` 62%, `ComparisonSlider.vue` 59%, `components/tech/*.vue` 0%. happy-dom has no `OffscreenCanvas`, so the unit tests exercise the main-thread path; the worker, the service worker and the technical details components are covered by the browser tests instead.

### Browser tests (Playwright)

These run in Chromium against `dist/`, served by `scripts/serve-dist.mjs` with the security headers from `netlify.toml`, so anything the production Content Security Policy would block fails the test.

| File | Tests | What it checks |
|------|-------|----------------|
| `e2e/tool.spec.ts` | 15 | Sample image with no request to another host and no console errors; every icon drawn; format conversion (the downloaded file really is WebP); resizing; ZIP download; refusal of unsupported files; paste; keyboard control of the divider and thumbnails; no sideways scroll at 320, 375, 768 and 1,366 px |
| `e2e/technical-details.spec.ts` | 9 | The live demo, the calculator, the privacy diagram, the step walkthrough and the rounding demo all respond; no sideways scroll |
| `e2e/offline.spec.ts` | 1 | After one visit, with the network switched off: the page reloads, a picture is compressed, and the technical details page opens |

### Continuous integration

`.github/workflows/ci.yml` runs lint, type check, unit tests, the build and the browser tests on every pull request and on every push to `main`.

## Project structure

```
icjia-squish-2026/
├── app/
│   ├── assets/css/main.css          # Theme tokens and shared styles
│   ├── components/
│   │   ├── ImageCompressor.vue      # The tool: upload, settings, state, download
│   │   ├── ComparisonSlider.vue     # Before/after divider with zoom and pan
│   │   ├── QualityIndicator.vue     # Plain-language quality guidance
│   │   └── tech/                    # Sections of the technical details page
│   │       ├── LiveLab.vue          # Live compression demo
│   │       ├── LoadTime.vue         # Load-time calculator
│   │       ├── PrivacyRoute.vue     # Where a picture travels
│   │       ├── Pipeline.vue         # Five-step walkthrough
│   │       └── Rounding.vue         # How lossy compression works
│   ├── composables/
│   │   ├── useImageCompression.ts   # Validation, compression, worker management
│   │   └── useDebounce.ts
│   ├── pages/
│   │   ├── index.vue                # The tool
│   │   └── technical-details.vue    # How it works, in plain words
│   ├── utils/
│   │   ├── constants.ts             # Limits, formats and defaults
│   │   ├── zip.ts                   # ZIP writer for "Download all"
│   │   ├── demoScene.ts             # Draws the live demo's picture
│   │   ├── explainers.ts            # Pure helpers for the explainers
│   │   └── structuredData.ts        # schema.org JSON-LD
│   ├── app.config.ts
│   └── app.vue
├── public/
│   ├── compression-worker.js        # The Web Worker
│   ├── sample-cityscape.jpg         # Sample image, served locally
│   ├── pwa-*.png                    # Install icons
│   └── llms.txt
├── test/                            # Vitest unit tests, fixtures and helpers
├── e2e/                             # Playwright browser tests and fixtures
├── scripts/
│   ├── serve-dist.mjs               # Serves dist/ with netlify.toml's headers
│   ├── generate-pwa-icons.mjs       # Renders the install icons from favicon.svg
│   └── convert-og-image.mjs         # Renders og-image.svg to PNG
├── documentation/                   # Screenshots used in this README
├── docs/plans/                      # Design notes
├── .github/workflows/ci.yml         # Lint, type check, tests and build
├── nuxt.config.ts
├── netlify.toml                     # Build settings and security headers
├── playwright.config.ts
└── vitest.config.ts
```

## Deployment

Netlify builds with `yarn generate` and publishes `dist/`. `netlify.toml` sets:

- **Node 22.23.4** (pinned, matching `.nvmrc`) and the `netlify-static` Nitro preset
- **Content-Security-Policy** with no third-party host in any directive: `default-src 'self'`, `connect-src 'self'`, `img-src 'self' blob: data:`, `worker-src 'self'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`
- **HSTS**, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Resource-Policy: same-origin`

The build also writes `dist/_headers`, which gives the hashed files under `/_nuxt/` a one-year immutable cache.

The service worker (`sw.js`) precaches about 630 KB: both pages, their scripts and styles, the compression worker and the icons. The 823 KB sample image is not precached; it is stored the first time someone loads it. A new deploy replaces the cache automatically on the next visit.

A push to `main` triggers a production deploy. Pull requests get a Deploy Preview.

## Security and accessibility audits

> Last audited: 2026-12-14. Security: release 1.5.4 (a full second pass after the 1.5.3 audit), with its one open finding fixed in 1.5.5. Accessibility: release 1.5.5. Earlier audits are kept below for history. Details of every finding are in [CHANGELOG.md](CHANGELOG.md).

### Security (red team / blue team)

#### 2026-12-14 (second pass) — release 1.5.4

A full repeat of the audit after the compression pipeline was reworked. Besides the new code, the red team covered:

- **Published files:** everything in `dist/`, the 404 page, `_headers`, `_redirects`, `robots.txt`, `llms.txt` and `nitro.json`.
- **Offline cache:** the service worker's precache and runtime cache.
- **Repository and CI:** git history for secrets, the CI trigger and token, and the lockfile.

The blue team checked each defence against the code, the build output and the live site.

| Severity | Found | Fixed | Open, mitigated or accepted |
|----------|-------|-------|-----------------------------|
| Critical | 0 | 0 | 0 |
| High | 0 | 0 | 0 |
| Medium | 1 | 1 | 0 |
| Low | 4 | 3 | 1 |
| Informational | 8 | 0 | 8 |

| # | Severity | Finding | Outcome |
|---|----------|---------|---------|
| M1 | Medium | **A download could differ from what the page showed.** Adding a picture and changing a setting could compress the same picture twice at once, and whichever finished last was kept. An older result could replace a newer one, so the file downloaded was compressed at settings other than those on screen, and the result it replaced was never released from memory. | **Fixed.** Every result now goes through one function, `storeResult`, and each request gets a version number. Only the latest request's result is kept; any other result is discarded and its memory released, as is the result it replaces. Unit-tested with results arriving out of order. |
| L1 | Low | **Your quality setting was lost on every drop.** Dropping or choosing files reset quality to 75%, so pictures already in the list were silently recompressed at a setting you had not chosen. | **Fixed.** Quality goes back to 75% only when your files replace the sample, which is shown at 30%. Otherwise your setting stays, and a picture already compressed at the current settings is not redone. Unit-tested. |
| L2 | Low | **Removing a picture mid-compression left its result in memory, and Clear all did not stop a batch.** Pictures still waiting to be added appeared again after Clear all. | **Fixed.** A result for a picture that is gone is released. Clear all ends the batch in progress, and failures for removed pictures are no longer reported. Unit-tested. |
| L3 | Low | **The worker could keep a picture the page had released.** A release that arrived while a job was running was undone when the job finished and cached the picture again. The technical-details page never released its demo picture at all. Each can hold up to 80 megapixels (about 320 MB) of decoded image. | **Fixed.** The worker counts releases and does not cache a picture released while its job ran. The demo releases its picture when the page closes. The worker script now has its own unit tests. |
| L4 | Low | **The worker cache was the same size on every device.** 80 megapixels (about 320 MB), plus the full-size previews, may exceed what mobile Safari allows a tab, and it then reloads the page. | **Open in 1.5.4; fixed in 1.5.5.** The budget now follows the device: 12 megapixels where 2 GB or less is reported and 24 megapixels where 4 GB or less is reported. Phones and tablets that report nothing (iPhone, iPad) get 24 megapixels, and desktop computers keep 80. A picture over the budget is still compressed but not kept open. Unit-tested (`app/utils/deviceMemory.ts`). |
| I1 | Info | `script-src` and `style-src` allow `'unsafe-inline'`. | **Accepted** (unchanged). Required by Nuxt's inline hydration script. No user-supplied HTML is rendered, and `connect-src 'self'` leaves an injected script nowhere to send data. |
| I2 | Info | Yarn `resolutions` force newer tar, glob and minimatch than their parents ask for. | **Mitigated** (unchanged). Each is scoped to one parent and covered by the offline browser test. Remove each once its parent ships a fixed range. |
| I3 | Info | `nitro.json` is published, showing the Nuxt and Nitro versions and the build time. | **Accepted.** The project is open source, so its versions are public anyway. The file contains no configuration or secrets (`"config": {}`). |
| I4 | Info | The JSON-LD block is written with `innerHTML` from `JSON.stringify`. | **Accepted** (unchanged). The data is fixed at build time and contains no user input. |
| I5 | Info | No limit on how many pictures can be queued at once. | **Accepted** (unchanged). Each is capped at 50 MB and 100 megapixels, so at worst visitors can exhaust only their own tab. |
| I6 | Info | `Strict-Transport-Security` includes `preload`, which has no effect on a subdomain. | **Accepted** (unchanged). Harmless. |
| I7 | Info | The CI actions are pinned to commit SHAs, but nothing proposes updates to them: there is no `.github/dependabot.yml`. | **Accepted for now.** Pinning stops a moved tag from running new code. Add a monthly `github-actions` entry in `.github/dependabot.yml` to get update pull requests. |
| I8 | Info | The ZIP writer has no ZIP64 support, so an archive over 4 GB would come out corrupt. | **Accepted.** A browser cannot allocate a buffer that large, so building the ZIP fails first and the page says so. Compressed pictures are far smaller in practice. |

**Blue team verification (2026-12-14, second pass).**

- **Results:** every write of a compression result goes through `storeResult`, and results that are no longer wanted are released. 160 unit tests (14 new) and 25 browser tests pass.
- **Worker cache:** the worker script is now unit-tested directly. It keeps a picture between quality changes, never keeps one released during a job, and still keeps a picture opened again after a release.
- **Live site:** the 404 page and every other page send the full header set. `_headers` sets only caching and `noindex` rules, and `_redirects` only serves the 404 page. The service worker precaches the site's own files, and its one runtime rule caches only the same-origin sample picture.
- **Repository:** git history holds no `.env`, key or credential files and no hard-coded tokens. No build output (`dist/`, `.nuxt/`, `test-results/`) is tracked.
- **CI:** it runs on `pull_request` (not `pull_request_target`) with a read-only token and no secrets, and installs with `--frozen-lockfile`.
- **Dependencies:** `yarn audit` reports 0 vulnerabilities and GitHub shows 0 open Dependabot alerts. Vite is 8.4.3, which GHSA-p4f5-76q4-ffq7 does not affect.

#### 2026-12-14 — release 1.5.3

The red team tried to make the page freeze, leak data, write files outside the download folder, disguise a download's type, load code from elsewhere, and tamper with the build. The blue team checked each defence against the code, the build output and the live site.

| Severity | Found | Fixed | Mitigated or accepted |
|----------|-------|-------|-----------------------|
| Critical | 0 | 0 | 0 |
| High | 0 | 0 | 0 |
| Medium | 1 | 1 | 0 |
| Low | 2 | 2 | 0 |
| Informational | 6 | 0 | 6 |

| # | Severity | Finding | Outcome |
|---|----------|---------|---------|
| M1 | Medium | **A hostile picture could freeze the page.** When the compression worker timed out (60 seconds) or crashed, the same picture was retried on the main thread. A file crafted to stall the image decoder would then lock up the whole tab, and every other picture waiting in the worker was retried there too. | **Fixed.** A timed-out or crashed worker now fails the picture with an error ("Failed to compress … Please try again.") and the picture is removed. Ordinary worker errors, such as a format the worker cannot open, still fall back to the main thread. Unit tests cover the timeout, the crash and the remaining fallback. |
| L1 | Low | **A file name could disguise a download's type.** Right-to-left override (U+202E) and zero-width characters were kept in download and ZIP names, so `photo\u202Egpj.exe…` could display as a different extension. The real extension was always `.jpg`, `.png` or `.webp`. | **Fixed.** Bidi controls and invisible formatting characters are removed from every output name, for single downloads as well as ZIP entries. Unit-tested. |
| L2 | Low | **CI actions were referenced by movable tags** (`actions/checkout@v4` and others), so a compromised tag would run new code in CI. | **Fixed.** All three actions are pinned to full commit SHAs, with the version in a comment. The workflow token is still read-only. |
| I1 | Info | `script-src` and `style-src` allow `'unsafe-inline'`. | **Accepted** (unchanged). Nuxt's static pages carry an inline hydration script. No user-supplied HTML is rendered, and `connect-src 'self'` leaves an injected script nowhere to send data. |
| I2 | Info | Yarn `resolutions` force newer tar, glob and minimatch under parents that ask for older ones. A forced version can break a parent silently: forcing minimatch 11 under glob 11 emptied the offline cache during 1.5.2. | **Mitigated.** Every forced version is scoped to one parent. The offline browser test catches the failure seen in 1.5.2. Remove each resolution once its parent ships a fixed range. |
| I3 | Info | The JSON-LD block in `<head>` is written with `innerHTML` from `JSON.stringify`, which does not escape `</script>`. | **Accepted.** The data is fixed at build time (`app/utils/structuredData.ts`) and contains no user input. |
| I4 | Info | No limit on how many pictures can be queued at once. | **Accepted.** Each picture is capped at 50 MB and 100 megapixels, so at worst visitors can exhaust only their own tab. |
| I5 | Info | `Strict-Transport-Security` includes `preload`, which has no effect on a subdomain (`squish.icjia.app`). | **Accepted.** Harmless; HTTPS is still enforced by the header itself. |
| I6 | Info | Vite dev-server advisory GHSA-p4f5-76q4-ffq7 (critical, network-exposed dev servers). | **Not affected.** The only Vite in the lockfile is 8.4.3; 8.4.0 and later are not affected. |

**Blue team verification (2026-12-14).**

- The live site (`squish.icjia.app`) sends exactly the headers in `netlify.toml`: the CSP names no third-party host, plus HSTS, `X-Frame-Options: DENY`, `nosniff`, COOP, CORP, `Referrer-Policy` and `Permissions-Policy`.
- `sw.js` is served `must-revalidate`, and the service worker uses `autoUpdate` with `skipWaiting`, so a fix reaches visitors on their next visit.
- Icons are compiled in (`provider: 'none'`, `fallbackToApi: false`). The Iconify API addresses left in the bundle are never called, and `connect-src 'self'` would block them.
- No `v-html`, `eval`, `new Function` or `document.write` in the app. Every external link uses `rel="noopener noreferrer"`. No source maps are published.
- ZIP entry names drop folders, control characters, leading dots and bidi characters. The local test server refuses paths outside `dist/`.
- `yarn audit` reports 0 vulnerabilities, and GitHub shows 0 open Dependabot alerts.
- CI runs lint, type check, 151 unit tests and 25 browser tests against `dist/` served with the production headers.

#### 2026-11-10 — releases 1.5.0 to 1.5.2

| Severity | Found | Fixed | Mitigated or accepted |
|----------|-------|-------|-----------------------|
| Critical | 0 | 0 | 0 |
| High | 0 | 0 | 0 |
| Medium | 2 | 1 | 1 |
| Low | 5 | 5 | 0 |
| Informational | 3 | 0 | 3 |

| # | Severity | Finding | Outcome |
|---|----------|---------|---------|
| M1 | Medium | The sample image was fetched from `images.unsplash.com`, disclosing each visitor's IP address to a third party and requiring that host in the CSP's `img-src` and `connect-src`. | **Fixed.** The sample is served from the site. The CSP now names no third-party host. A browser test fails if any request leaves the site. |
| M2 | Medium | `yarn audit` reported 305 advisories (6 critical, 163 high) in build and test tooling. | **Mitigated.** Dependencies refreshed, and Vitest, happy-dom, sharp and Nuxt UI moved to their current major versions: 10 remain, none critical or high (8 moderate, 2 low). None of this code is shipped to visitors. See I2. |
| L1 | Low | No limit on pixel dimensions: a small file describing an enormous picture could exhaust memory and crash the tab. | **Fixed.** Pictures over 100 megapixels are refused, and the worker's cache of open pictures is capped at 80 megapixels. |
| L2 | Low | A Web Worker that never answered was never stopped. | **Fixed.** A job unanswered after 60 seconds stops the worker; the next job starts a fresh one. |
| L3 | Low | A dropped file of an unsupported type was added to the list before being refused, and stayed as a broken thumbnail. | **Fixed.** Files are validated before they are added; a picture that fails to compress is removed. |
| L4 | Low | Moving the quality slider quickly could let an older compression overwrite a newer one, and released a result's memory while it was still displayed. | **Fixed.** Each recompression run is numbered; stale results are discarded. |
| L5 | Low | No `Cross-Origin-Opener-Policy` or `Cross-Origin-Resource-Policy`; the CSP lacked `upgrade-insecure-requests`. | **Fixed.** All three added; `Permissions-Policy` widened. |
| I1 | Info | `script-src` and `style-src` allow `'unsafe-inline'`. | **Accepted.** Nuxt's static pages carry an inline hydration script. The site renders no user-supplied HTML (no `v-html`), and `connect-src 'self'` leaves an injected script nowhere to send data. |
| I2 | Info | The 10 advisories left after 1.5.1, plus the 34 Dependabot alerts that followed (tar, glob, minimatch, cross-spawn, ws, terser, node-forge, esbuild), all inside build and test tools. | **Fixed in 1.5.2.** Patched versions came through updated parent packages, plus scoped Yarn `resolutions` where a parent has not released a fix yet. `yarn audit` reports 0. |
| I3 | Info | New in 1.5.0: a service worker and a ZIP writer, both of which are new attack surface. | **Reviewed.** The service worker is same-origin only, caches only the site's own files, and needs no CSP change. File names written into a ZIP have folders and control characters removed, so an entry cannot be extracted outside its folder. |

**Blue team assessment (2026-11-10).** The site is static files with no server-side code, no accounts, no cookies and no analytics. Input is validated by type, byte size and pixel count. No `v-html`, `eval` or dynamic script loading is used. The worker, the service worker and every asset are same-origin. Using Squish contacts no host other than the site itself, and that is now enforced by a test.

### Accessibility

#### 2026-12-14 — release 1.5.5

Tested with axe-core 4.14.1 (WCAG 2.0, 2.1 and 2.2 A and AA, plus best practices) at desktop (1440 px) and phone (390 px) widths, including a live run with a picture loaded and an error showing. contrastcap also checked every text element pixel by pixel. Keyboard, scrolling, touch and screen-reader behaviour, which axe cannot judge, was reviewed by hand and is covered by browser tests (`e2e/accessibility.spec.ts`).

| Page and state | Desktop | Phone |
|----------------|---------|-------|
| Tool, empty | 0 | 0 |
| Tool, picture loaded and an error showing | 0 (was 1: `color-contrast`) | 0 |
| Technical details | 0 | 0 |
| contrastcap, every text element | 201 of 201 pass | — |

| Finding | WCAG | Outcome |
|---------|------|---------|
| Error text was 2.8:1 against its red-tinted box (found when testing with an error showing). | 1.4.3 Contrast (Minimum), AA | **Fixed.** Error text uses a new `--color-destructive-text` (5.6:1). |
| The drop zone showed no focus indicator when its (invisible) file picker had keyboard focus. | 2.4.7 Focus Visible, AA | **Fixed.** A ring appears around the drop zone on keyboard focus; the sample button has one too. |
| Error messages disappeared after 5 seconds. | 2.2.1 Timing Adjustable, A | **Fixed.** Messages stay until dismissed (new Dismiss button) or until the next batch starts. |
| In a batch, only the last error was shown; earlier ones were overwritten. | 3.3.1 Error Identification, A | **Fixed.** Every message in the batch is listed. |
| Progress and completion were not announced to screen readers. | 4.1.3 Status Messages, AA | **Fixed.** An always-present `role="status"` region announces "Compressing 2 of 5…" and then "5 images compressed" or "3 images updated". The error region is always present too, so new errors are announced. |
| Scrolling over the preview zoomed it instead of scrolling the page, so the page could not be scrolled past it with a mouse wheel. | Best practice | **Fixed.** A plain scroll scrolls the page; Ctrl or ⌘ with scroll, or a trackpad pinch, zooms. The hint on screen says so. |
| On touch screens, dragging the divider or panning a zoomed picture also scrolled the page. | Best practice | **Fixed.** The divider has `touch-action: none`, and so does the preview while it is zoomed in. At 100% the preview scrolls normally. |

#### 2026-11-10 — releases 1.5.0 to 1.5.2

| Page and state | Violations before | Violations after |
|----------------|-------------------|------------------|
| Tool, empty | 0 | 0 |
| Tool, with an image loaded | 2 rules, 3 elements | 0 |
| Technical details, desktop | new page | 0 |
| Technical details, mobile | new page | 0 |

The March 2026 audit tested only the empty tool. Testing with an image loaded found white text on the green accent at about 1.8:1 contrast (the size badges and "Download all"), and Download and Remove buttons nested inside another button. Both are fixed. The comparison divider, which axe cannot assess, was mouse and touch only; it is now a keyboard-operable slider.

## Contributing

1. Fork the project
2. Create a branch (`git checkout -b feature/your-change`)
3. Run `yarn lint`, `yarn typecheck`, `yarn test` and `yarn test:e2e`
4. Open a pull request

## License

MIT. See [LICENSE](LICENSE).

The sample image is a photograph from [Unsplash](https://unsplash.com/) (photo ID `photo-1477959858617-67f85cf4f1df`), used under the Unsplash License.

## Contact

ICJIA, the Illinois Criminal Justice Information Authority.
