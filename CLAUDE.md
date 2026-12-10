# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A suite of whimsical text transformations (Oodle, Wibble, Snorfle, Bloop, Zazzle, Flumph) with text-to-speech and sharing. The production site runs at oodle.online.

## Development

This is a vanilla JavaScript/HTML/CSS project with no build process. All dependencies are vendored.

**To run locally:** Serve `/code/public/` with any HTTP server (e.g., `python -m http.server 8000` from that directory).

**To run tests:**
```bash
npm install   # First time only
npm test
```

## Architecture

```
code/public/
├── index.html                    # Home page: the Oodle transformation
├── oodle/index.html              # Forwards to / (keeps ?name= share links)
├── {wibble,snorfle,...}/index.html # Other transformation pages
└── assets/
    ├── js/
    │   ├── transformations.js    # Pure transformation functions (testable)
    │   ├── app.js                # Shared UI logic (speech, sharing, events, picker modal)
    │   ├── ads.js                # Bottom AdSense bar; off until AD_CONFIG is filled in
    │   └── vendor/               # Vendored libraries
    └── css/styles.css
test/
├── transformations.test.js
└── ads.test.js
```

## Key Files

**transformations.js** - Pure functions for each transformation:
- `oodleText(text)` - Vowels → "oodle"
- `wibbleText(text)` - Consonants + "ib"
- `snorfleText(text)` - Words + "snorf"
- `bloopText(text)` - Vowels + "oop"
- `zazzleText(text)` - s/z → "zazzle"
- `flumphText(text)` - Labials + "lumph"

**app.js** - Shared app logic:
- `WhimsicalApp.init({ transformationType })` - Initializes a transformation page
- Handles text-to-speech, sharing, URL parameters, and events
- The home icon opens a picker modal built from the `transformations` registry

**ads.js** - Bottom ad bar:
- `AD_CONFIG.client` is set, so the live site loads the AdSense script (Google uses it to verify the site); `code/public/ads.txt` names the same publisher
- `AD_CONFIG.slot` is the "oodle bottom bar" display unit. The bar collapses when AdSense answers `data-ad-status="unfilled"`. With no slot: no bar in production, a dashed placeholder on localhost
- The bar is 728x90 from 768px wide, 320x50 below; `--ad-height` in `styles.css` must match

## Asset caching

The production server sends `/assets/` with a 30-day `immutable` cache. The pages load `transformations.js`, `app.js`, `ads.js` and `styles.css` with a `?v=YYYYMMDD` stamp. When one of those files changes, bump the stamp in all six transformation pages and in `about/` and `privacy/` (which load `styles.css`), or returning visitors keep the old file. `test/content.test.js` fails when the stamps differ.

## Written content

Each transformation page has a static "How it works" section below the tool, and the site has `about/` and `privacy/` pages. The example tables are plain HTML: `test/content.test.js` checks every row against the real transformation function, so change a rule and its examples together.

## Adding a New Transformation

1. Add the transformation function to `transformations.js`
2. Add it to the `transformations` registry object
3. Create a new directory and `index.html` (copy from existing), then rewrite its "How it works" section and add it to the other pages' "More transformations" lists and to `about/`
4. Nothing to add for the picker: its cards come from the registry
5. Add tests to `test/transformations.test.js`
