# BikesExplained project rules

## Structure
- Eleventy 3.1.7 builds the site. Input folder: content/. Output: _site/ (not committed).
- public/ is copied unchanged: calculator, assets, _headers, _redirects.
- src/ holds calculator code and tests. Never put Eleventy templates in src/.
- Shared menu and footer: content/_data/site.json.

## Rules
- Pin exact dependency versions (npm install --save-exact). No unpinned npx packages.
- Dark theme is the calculator's default only. Content pages follow the device setting.
- Brand name is always "BikesExplained" (capital B and E).
- Site copy: no em dashes, plain language for beginners.
- Run `npm test` and `npm run build` before declaring any task done.

## Git
- Work on the preview branch only. Never commit to or push main.
- Do not push. Daniel reviews and pushes in GitHub Desktop.
