# BikesExplained

Plain-language help for choosing, fitting, and understanding bikes, plus an interactive gearing calculator. Live at bikesexplained.com.

## What's here

- **Content site.** Built with Eleventy 3.1.7. Pages in `content/` build to `_site/` (not committed).
- **Calculator.** At `/calculator/`, built from `content/calculator/index.njk`. Its scripts are in `public/assets/js/` (`gears-explained-v09.js` is the calculator; `quiz-engine.js` builds the quiz and the calculator links on content pages).
- **No backend.** No accounts, database, or third-party scripts. The browser stores only the theme choice.

## Layout

| Path | What it holds |
| --- | --- |
| `content/` | Pages (Nunjucks and Markdown), layouts, and site data (`content/_data/site.json` for the menu and footer) |
| `public/` | Copied unchanged into `_site/`: assets, calculator scripts, `_headers` (security headers, including the Content Security Policy), `_redirects` |
| `src/tests/` | Tests and test helpers |
| `src/legacy/` | The v0.7 calculation engine, used only by `src/tests/engine.spec.test.js`; never served |
| `docs/` | Specifications and project notes; not built or served |
| `.githooks/` | The pre-push hook |
| `doc/`, `Archive/`, `tools/ui-review/` | Older specs, the original prototype, and an earlier browser review suite. Kept for reference, not maintained |

## Commands

Node.js 22 or later. Run `npm ci` once; it installs the exact locked versions.

| Command | What it does |
| --- | --- |
| `npm start` | Local dev server at http://localhost:8080, reloads on save. Doesn't apply `_headers` or `_redirects` |
| `npm run build` | Builds the site into `_site/` |
| `npm run preview:cf` | Builds, then serves `_site/` with `_headers` and `_redirects` applied, like Cloudflare Pages |
| `npm test` | Unit tests: calculation engine, headers, quiz, calculator page, quotes, print, review dates, page contents |
| `npm run test:site` | Built-site checks: links, routes, every page under the production CSP in Chrome, and an accessibility scan |
| `npm run check` | Everything: `npm test`, `npm run test:site`, the build, and a link check of `_site/`. Takes about 4 minutes |
| `npm run reviewed` | Lists content pages by review date, oldest first |

The site checks need Google Chrome installed, or `CHROME_PATH` set to its executable. On Windows, run commands from `C:\GitHub\...` with that exact letter case; Eleventy builds nothing from a differently cased path, and the tests stop with a message if you try.

## Branches and deploy

- Work happens on `preview`, which Cloudflare Pages deploys to its own preview address. `main` deploys to bikesexplained.com. Changes reach `main` by merging `preview`.
- Cloudflare Pages settings: build command `npm run build`, output directory `_site`. `_headers` and `_redirects` in `public/` are applied there.
- A pre-push hook runs `npm run check` and blocks the push if it fails. Turn it on once per clone with `git config core.hooksPath .githooks`. Emergency bypass from a terminal: `git push --no-verify`.
- GitHub Actions runs `npm test` on pushes to `main` and on pull requests.

## Specifications

- `docs/BikesExplained_Full_Site_Specification_v5.0.md` is the site authority: architecture, page content, and ARCH requirement IDs.
- The calculator authority is the calculation and functional specification in `docs/`; `CLAUDE.md` names the current version. Its Section 10 fixtures are the reference for calculation tests. Appendix A.5 records changes and their implementation status.
- Where the two conflict, the site spec decides, except for calculator formulas, test vectors, and acceptance tests, where the calculator spec decides.
- `docs/CHANGELOG.md` lists notable changes. `CLAUDE.md` holds the working rules for this project.

## License

MIT
