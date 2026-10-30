# BikesExplained content site: design system and first templates (build 1)

Date: October 23, 2026. Built against the BikesExplained Site Design Specification v4.1.

## What's in this package

| Path | Purpose |
| --- | --- |
| `public/assets/css/site.css` | Design system: tokens (light and dark, from calculator spec THEME-002), type scale, layout, header, footer, callouts, evidence labels, tables, expandable entries, checklist, glossary terms, selected state (THEME-004), quiz, print styles |
| `public/assets/css/design.css` | Styles used only by the `/design/` reference page |
| `public/assets/js/theme.js` | Applies the theme before first paint. Shares the `be-theme` key with the calculator |
| `public/assets/js/site.js` | Theme toggle, mobile menu, print buttons, glossary terms |
| `public/assets/js/glossary.js` | Glossary definitions (9 starter terms, including cross-chained) |
| `public/assets/js/quiz-engine.js` | Bike Finder logic: questions, scoring matrix, gates, tie-breaks, reasons, notes. No DOM, so it is testable in Node |
| `public/assets/js/quiz.js` | Bike Finder interface |
| `public/assets/fonts/` | Nunito ExtraBold (WOFF2, self-hosted) and its SIL Open Font License |
| `public/assets/brand/README.txt` | Which two logo files to copy in |
| `public/bikes/`, `public/bikes/gravel/` | Section landing template and bike-type page template |
| `public/accessories/` | Printable checklist template |
| `public/choose/quiz/` | Bike Finder (also serves every `/choose/result/<type>/` path) |
| `public/design/` | Design system reference page (not for readers; marked noindex) |
| `tests/quiz.test.js` | 15 Bike Finder acceptance tests, including all seven personas from spec 5.8 |
| `deploy/` | Lines to append to `_redirects` and `_headers` |
| `docs/screens/` | Screenshots from the local test run |

## Install

1. Copy `public/` into the repo's `public/` folder, keeping paths. Nothing existing is overwritten except where a file of the same name already exists (none expected).
2. Copy the two logo SVGs into `public/assets/brand/` (see the README there).
3. Append `deploy/_redirects-additions.txt` to `public/_redirects` and `deploy/_headers-additions.txt` to `public/_headers`.
4. Copy `tests/quiz.test.js` into the repo's `tests/` folder and add a script to `package.json`: `"test:quiz": "node tests/quiz.test.js"`.
5. Push to the preview branch and check `/bikes/`, `/accessories/`, `/choose/quiz/`, and `/design/`.

**Local preview note:** VS Code Live Preview can't apply `_redirects`, so refreshing a `/choose/result/...` URL locally returns 404. Moving through the quiz works locally; the refresh case works once deployed.

## Decisions and interpretations to confirm

- **Theme.** I read your answer "Dark theme" as the calculator's default. Content pages still follow the device's setting and fall back to light (spec 12.2). One saved choice applies everywhere, because both use the `be-theme` key. If you meant dark everywhere, change one line in `theme.js`.
- **Accessories path changed from `/gear/` to `/accessories/`.** My v3 URL proposal put `/gear/` beside `/gears/`, which is confusing in the navigation. Spec v4.1 records the correction.
- **Pages not yet built.** Templates link to pages that don't exist yet (`/choose/fit/`, `/bikes/mountain/`, `/gears/`, and others). Those links return 404 until the pages are written.

## Decision needed soon: a template tool

Every page repeats the same header and footer. That's fine for five pages; at about 40 it becomes error-prone, because a navigation change means editing every file. I recommend adding a small static site generator (Eleventy is the usual choice for plain HTML) to the GitHub Actions build before drafting content pages. The output stays plain static files, so hosting and security headers don't change.

## Verified (headless Chromium, local server with a strict self-only Content Security Policy)

- No console errors or policy violations on any page.
- No horizontal page overflow at 320, 390, and 1280 px.
- Quiz: error when nothing is chosen, two-choice limit on Q1, exclusive "Not sure" and "None of these," focus moves to each question, result path `/choose/result/gravel/`, Back and Forward restore the question and result, shared result links, and unknown result slugs.
- Glossary term opens on keyboard focus and closes with Escape. Theme choice persists across reloads.
- All 15 quiz tests pass. All 26 new color pairings meet WCAG 2.2 AA contrast (4.5:1 text, 3:1 boundaries and focus).

## Not verified

Screen readers, physical phones, Safari and Firefox, the live Cloudflare rewrite and headers, and the real logo SVGs (local screenshots used stand-ins made from the PNG logos).
