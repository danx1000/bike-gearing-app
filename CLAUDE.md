# BikesExplained project rules

## Working rules
- Propose a plan and wait for Daniel's approval before editing files.
- One task at a time. Report what changed and why.
- When a task needs a decision not covered here or in the specs, stop and ask.
- Run `npm run check` before reporting a task done.
- Stop any dev server you started before finishing.

## Structure
- Eleventy 3.1.7 builds the site. Input folder: content/. Output: _site/ (not committed).
- public/ is copied unchanged: assets (including the calculator scripts), _headers, _redirects.
- The calculator page is an Eleventy template (content/calculator/index.njk) with its own
  header, so it can share site data such as the footer links and quotes.
- src/ holds calculator code and tests. Never put Eleventy templates in src/.
- Shared menu and footer: content/_data/site.json.

## Dependencies and security
- Pin exact dependency versions (npm install --save-exact). No unpinned npx packages.
- No third-party scripts, fonts, trackers, or embeds. No CDN links. One exception: the Cloudflare
  Web Analytics beacon that Cloudflare Pages injects (cookieless).
- Analytics: Cloudflare Web Analytics only. No cookies.
- Do not loosen the Content Security Policy in public/_headers beyond the Web Analytics entries.
- No accounts, no backend, no database. The browser stores only the theme choice.
- Email signup: a link to a signup page hosted by Kit (site.json emailSignupUrl), never a form on the site.

## Design and copy
- Brand name is always "BikesExplained" (capital B and E).
- Dark theme is the calculator's default only. Content pages follow the device setting.
- The calculator shows the site header (logo and site menu), then its own row, in order:
  the task control, "How gears work" (600 px and wider), then a More menu holding
  How gears work (below 600 px), All tasks, Units, Theme, Reset. No Home button
  (the site logo and site menu lead home).
- Site copy: no em dashes, plain language for beginners.
- Voice: "I" (Dan) for opinions, promises and Dan's own experience. "You" for advice. Neither
  for facts, or for what the quiz and calculator do. No "we", "our" or "us" for the site;
  npm test (src/tests/voice.test.js) checks the built pages, with a short allow list.
- Layout: page container 72rem. Text (paragraphs, lists, headings) keeps a 46rem
  measure, left-aligned. Tables, card grids, photos and checklists use the full
  container; the quote card stays a 32rem card, centered; diagrams stop at 46rem.
  Phones are unchanged.
- "On this page" sidebar: built at build time (addPageToc) on pages with 3 or more h2s,
  shown at 1200px and wider, hidden in print. On those pages wide pieces fill the main
  column. Home and About opt out with toc: false.
- Print output must not change with screen layout: print rules keep the earlier widths,
  and both checklists print on one Letter page.

## Content pages
- Paths: lowercase, hyphenated, trailing slash (ARCH-S01).
- WCAG 2.2 AA. Alt text on every image. Keyboard access with visible focus.
  Nothing depends on hover. Honor reduced-motion settings.
- Every content page keeps a "reviewed" date (YYYY-MM-DD) in its front matter, except
  Home and the 404 page. It is not shown on the page. `npm run reviewed` lists pages
  oldest first. Privacy, Terms, Accessibility and Independence show "Last updated" with
  the build date, and no quote band.
- Where evidence is weak, the copy says so in plain words. No evidence labels.
- Shopping links that earn a commission are allowed. Put ui.shoppingNote() above the first one on a
  page, and mark each with rel="sponsored noopener".
- Links to other sites open in a new tab. The build adds target="_blank", noopener and a visually
  hidden " (opens in a new tab)" (openExternalInNewTab in eleventy.config.mjs); don't add them by hand. A commission never decides a recommendation
  (Independence page). No sponsored posts, no paid placement, no ads.
- No prices, since they go stale.
- Quotes live in quotes.json. Adding one needs no code change.

## Git
- Work on the preview branch only. Never commit to or push main.
- Do not push. Daniel reviews and pushes in GitHub Desktop.
- A pre-push hook (.githooks/pre-push) runs npm run check and blocks the push if it
  fails. It is active once a clone runs: git config core.hooksPath .githooks
  Emergency bypass, from a terminal: git push --no-verify

## Specs
- docs/ holds specifications. Not built, not served.
- docs/BikesExplained_Full_Site_Specification_v5.0.md is the site authority:
  architecture, page content, and ARCH requirement IDs.
- docs/Bike_Gearing_Phase_1_Calculation_and_Functional_Specification_v0.12.md
  is the calculator authority. v0.11, v0.10 and v0.9 are superseded and kept for history,
  as is Bike_Gearing_Specification_v0.12_Changes.md, the change list v0.12 was built from.
  Its Section 10 fixtures are the reference for engine tests.
- "docs/Compare Option A reference.html" is the approved look of Compare. Never ship or copy it.
- Where the two specs conflict, the site spec decides, except for calculator
  formulas, test vectors, and acceptance tests, where the calculator spec decides.
- Never edit a spec from a code task. Report disagreements instead.
