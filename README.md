# Bikes Explained: Gearing Calculator

Static site (no build step) for exploring gear ratio, development, cadence, speed and power.

## Layout
- `public/` is deployed as-is (Cloudflare Pages output directory)
- `public/app/gearing/engine.js` pure calculation, validation and guidance module (no DOM). Browser global `GearingEngine` and Node module.
- `public/app/gearing/` the Bike Gearing Lab UI (`index.html`, `app.css`, `app.js`), ported from prototype v0.7
- `src/tests/engine.spec.test.js` engine tests derived from spec v0.7 fixtures and acceptance scenarios
- `src/tests/smoke.test.js` loads the app in jsdom and exercises it
- `public/_headers` Cloudflare security headers (CSP, nosniff, framing, referrer, HSTS)
- `tools/ui-review/` real-browser conformance suite (Playwright + axe-core), see its README
- `doc/` specifications (plain-text Markdown), the v0.7 prototype, and `ui-conformance-review-2026-10-06.md`
- `doc/` specifications

## Develop
```
npm test      # run engine tests
npm run dev   # serve ./public at http://localhost:3000
```

## Status
Port steps 1 and 2 complete. Calculations are in `engine.js` and verified against spec v0.7 numerical fixtures (V1-V7, I1-I4, GR1-GR4, S1-S4) plus selected acceptance scenarios.
UI conformance review complete: 196 real-browser checks, 193 passing. Open items: diagram label size on phones, chain-animation speed cap, prototype header copy.
Not yet verified: Safari/Firefox/real phones, screen readers, beginner usability session, and SEC-GATE controls beyond headers.
Next: visual redesign.

## Note
The app's Content Security Policy (meta tag in `index.html`) allows only same-origin scripts. Adding Cloudflare Web Analytics will require allowing its beacon host.

## License
MIT
