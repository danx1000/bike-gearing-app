# Bikes Explained: Gearing Calculator

Static site (no build step) for exploring gear ratio, development, cadence, speed and power.

## Layout
- `public/` is deployed as-is (Cloudflare Pages output directory)
- `public/app/gearing/` the Bike Gearing Lab app (`index.html`, `app.css`, `app.js`), ported from prototype v0.7
- `src/tests/smoke.test.js` loads the app in jsdom and exercises it (`npm test`)
- `doc/` specifications

## Develop
```
npm test      # run engine tests
npm run dev   # serve ./public at http://localhost:3000
```

## Status
Port step 1 complete: prototype v0.7 runs unchanged in this repo.
Next: extract calculation functions into a module and test them against spec v0.7; then visual redesign.

## Note
The app's Content Security Policy (meta tag in `index.html`) allows only same-origin scripts. Adding Cloudflare Web Analytics will require allowing its beacon host.

## License
MIT
