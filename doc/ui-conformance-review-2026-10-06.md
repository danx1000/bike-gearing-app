# UI conformance review: Bike Gearing Lab against specification v0.7

Review date: October 6, 2026. Subject: the v0.7 prototype as ported to this repository (`public/app/gearing/`). Specification: Phase 1 Calculation and Functional Specification v0.7.

## Executive summary

The app conforms to the specification closely. An automated suite of **196 checks run in a real browser** (Chromium 141 through Playwright, plus the axe-core accessibility engine) records **193 passing**, **1 failing**, **1 partial** and **1 informational**. The review first found six defects. Four are fixed and covered by regression tests. One (missing HTTP security headers) is fixed in configuration and must be confirmed on the deployed site. One (diagram labels too small on phones) is open and belongs in the visual redesign. SETUP-004 was also changed to the specification default by decision.

## Method and environment

- Real Chromium 141, driven by Playwright (Python), at 320, 375, 414, 768, 1024 and 1280 px widths, against a local server that applies `public/_headers`, so every run uses the real Content Security Policy.
- axe-core 4 for accessibility rules, including color contrast, on all three views at desktop and phone widths with every panel expanded.
- Independent oracles wherever possible: the specification's own fixtures (V1 to V7, I1 to I4, GR1 to GR4, S1 to S4), brute-force recomputation for closest-gear matching, and full-precision comparison of the shared-link state for unit round trips.
- Tests are named by the specification IDs they verify. The suite is in `tools/ui-review/` and reproduces with `bash tools/ui-review/run-all.sh`.
- Several early failures were errors in my test probes, not in the app (for example, not ticking the wheel confirmation, entering millimeters as meters, and reading collapsed panels as empty). They were corrected before any result was counted here.

## Results by area

| Area | Checks | Passing |
| --- | --- | --- |
| Startup, defaults, input validation, units, sharing | 42 | 41 |
| Gear selection, animation geometry, modes, explanations, guidance | 37 | 37 |
| Power context and flags, coasting | 11 | 11 |
| Air density, expert settings, unit conversion, Reset | 10 | 10 |
| Setup editor and wheel handling | 10 | 10 |
| Console errors | 2 | 2 |
| Compare Setups | 19 | 19 |
| Reset with comparison | 2 | 2 |
| Plan a Climb | 17 | 17 |
| Setup identification | 6 | 6 |
| Responsive layout | 5 | 4 |
| Touch targets | 1 | 1 |
| Automated accessibility audit (axe-core) | 6 | 6 |
| Keyboard operation and dialogs | 9 | 9 |
| Live-region announcements | 3 | 3 |
| Reduced motion and animation scaling | 9 | 8 |
| Security and headers | 7 | 7 |

## Findings and their status

| Finding | Requirement | Status |
| --- | --- | --- |
| No HTTP security headers (clickjacking protection, referrer policy, HSTS); a meta tag cannot set them | SEC-015 | Fixed in `public/_headers`. Configuration verified locally under a server that applies it; **confirm on the deployed site with `curl -I`** |
| 38 gear controls had a visible label ("11T") missing from the accessible name | WCAG 2.5.3, A11Y-002 | Fixed. Ring and sprocket buttons now start with their visible text; gear-list rows take their name from visible text. axe reports no violations |
| Exact Metric endpoints rejected (96.56064 km/h, 36.2873896 kg, 4.5359237 kg) because bounds carried floating-point noise; error messages quoted noisy bounds | AT-048, UNIT-002 | Fixed. Bounds use one shared tolerance, messages show clean values, and every quoted bound is accepted in both unit systems |
| Initial explanation gave an instruction rather than explaining the ratio and distance; Reset showed a different text from first load | EXPL-000 | Fixed. One initial sentence: "34 front teeth and 15 rear teeth give 2.27 wheel turns per pedal turn, so each pedal turn moves the bike 15.8 ft." |
| Inherited out-of-range speed displayed as `68.82306740818727` | DISPLAY-001 | Fixed. Shown at 0.1 mph; the stored value keeps full precision |
| A tire change with a measured circumference blocked Apply until confirmed | SETUP-004 | **Changed by decision** to the specification default: the measurement is cleared automatically, the user is told, and ticking "Keep this measurement" preserves it. A new measurement entered with the tire change, and unrelated edits, are preserved |
| Diagram labels render at 8.9 px on a 375 px phone | A11Y, RESP-002 | **Open.** Handle in the redesign |
| Chain animation stops speeding up at 0.05 s per cycle (above about 106 RPM at 34T, 72 RPM at 50T). The specification allows a visual cap for the wheel only | ANIM-002 | **Open (partial).** Low impact; decide during the redesign |
| Header reads "Prototype v0.7 · Review copy" with a review footnote | none | **Open.** Replace before launch |

One regression was introduced and caught during this work: widening the bound tolerance made the displayed density bound fail a second, stricter check. The browser suite caught it, it was fixed, and a permanent test now covers it. That test was shown to fail when the bug is reintroduced.

## What was not verified

- Browsers and devices: only Chromium on desktop. Safari, Firefox and real phones are untested.
- Screen readers: none were used. Axe and the live-region checks confirm correct wiring, not what NVDA or VoiceOver actually say.
- Usability: USABILITY-001 and AT-044 need a session with real beginners.
- Transition timing: the 350 ms shift transition was confirmed from the source code, not measured.
- Security controls beyond headers: dependency scanning, secret scanning, branch protection and account MFA (SEC-008 to SEC-010, SEC-016 to SEC-018) were not assessed.
- Visual quality: judged from screenshots only.

## Deployment notes

- `public/_headers` is a Cloudflare Pages file. After the first deploy, run `curl -sI https://bikesexplained.com/` and confirm the Content-Security-Policy, X-Frame-Options, Referrer-Policy and Strict-Transport-Security headers appear.
- Enabling Cloudflare Web Analytics adds a third-party script. SEC-013 requires reviewing that first. If approved, add `https://static.cloudflareinsights.com` to `script-src` and `https://cloudflareinsights.com` to `connect-src` in both `_headers` and the page's meta policy.
- HSTS is set without `includeSubDomains`; add it only when every subdomain serves HTTPS.

## Screenshots

`doc/ui-review/` holds desktop (1280 px) and phone (375 px) captures of all three views.

## Appendix: every check

| ID | Check | Result |
| --- | --- | --- |
| RIDE-007 | Fresh load: desired speed 15.0 mph, Imperial | PASS |
| FUNC-006/AT-027 | Deterministic initial gear (S3: Gear 12, 34x15, ~83 RPM) | PASS |
| RIDE-002/003/004 | Default grade 0%, rider 175 lb, bike 22 lb | PASS |
| UX-002/INPUT-003 | View all gears and Advanced Settings collapsed initially | PASS |
| POWER-001 | Label "Estimated power needed" with the required hint | PASS |
| UX-002 | No "What changed" heading or box | PASS |
| EXPL-000 | Initial why-sentence explains current ratio and distance | PASS |
| RELEASE | Header still reads "Prototype v0.7 · Review copy" and a review footnote is shown | INFO |
| RIDE-007 | Slider: range 0-60 mph reachable at both ends | PASS |
| RIDE-007 | Slider keyboard step is 0.5 in the active unit | PASS |
| ERR-003/AT-048 | Speed input "0" accepted | PASS |
| ERR-003/AT-048 | Speed input "60" accepted | PASS |
| ERR-003/AT-048 | Speed input "60.1" rejected | PASS |
| ERR-003 |   last valid result retained after rejected draft | PASS |
| ERR-003/AT-048 | Speed input "-1" rejected | PASS |
| ERR-003 |   last valid result retained after rejected draft | PASS |
| ERR-003/AT-048 | Speed input "" rejected | PASS |
| ERR-003/AT-048 | Speed input "1e1" rejected | PASS |
| ERR-003 |   last valid result retained after rejected draft | PASS |
| ERR-003/AT-048 | Speed input "0.05" accepted | PASS |
| GUIDE-004 | Zero speed: "Stopped", 0 RPM, 0 W | PASS |
| UNIT-001/RIDE-007 | Metric: speed shows 24.1 km/h for 15 mph; weights in kg | PASS |
| RIDE-007 | Metric slider spans the same physical range (0-96.56064 km/h) | PASS |
| AT-048 | Metric speed 96.56064 km/h accepted | PASS |
| AT-048 | Metric speed 96.57 km/h rejected | PASS |
| AT-007 | Imperial -> Metric -> Imperial restores original displays | PASS |
| AT-020 | 100 unit round trips: serialized state identical (no drift) | PASS |
| UNIT-001 | Unit switch blocked while an invalid draft exists, naming the field | PASS |
| FUNC-011 | Share link is versioned, under 8 KiB, scalar fields only | PASS |
| FUNC-012 | No local persistence used (localStorage empty) | PASS |
| FUNC-011 | Opening a share link restores the same state | PASS |
| ERR-005 | Corrupt shared state (wrong version) -> safe defaults + nonblocking notice | PASS |
| ERR-005 | Corrupt shared state (grade out of range) -> safe defaults + nonblocking notice | PASS |
| ERR-005 | Corrupt shared state (markup in units) -> safe defaults + nonblocking notice | PASS |
| ERR-005 | Corrupt shared state (duplicate rear teeth) -> safe defaults + nonblocking notice | PASS |
| ERR-005/FUNC-011 | Oversized (>8 KiB) shared state rejected with defaults | PASS |
| ERR-005 | Non-JSON shared state rejected with defaults | PASS |
| SEC-012 | No script executed from crafted share parameters | PASS |
| ERR-006 | Console/page errors during part 1 | PASS |
| AT-001 | Select 34x34: Gear 1, ratio 1.00, both buttons pressed | PASS |
| ANIM-004 | Upper derailleur pulley aligns laterally with the selected sprocket (all 24 combos) | PASS |
| ANIM-005 | Cage take-up follows the three-state u rule (all 24 combos) | PASS |
| ANIM-006 | Front derailleur drawn for 2x only | PASS |
| AT-005 | 1x preset: front shift controls hidden; rear shifting works | PASS |
| AT-005 | 1x preset: rear shift changes results | PASS |
| FUNC-002 | Larger rear sprocket lowers the ratio | PASS |
| FUNC-002 | Larger front ring raises the ratio | PASS |
| FUNC-002 | Endpoints disabled without wrapping (largest front, smallest rear) | PASS |
| FUNC-002 | Endpoints disabled without wrapping (smallest front, largest rear) | PASS |
| AT-006/GEAR-003 | Extreme chainline shows advisory, no modal, selection not blocked | PASS |
| EXPL-001 | SPEED mode: lower-ratio shift explained (shorter distance, faster pedaling) | PASS |
| EXPL-002 | SPEED mode: higher-ratio shift explained (longer distance, slower pedaling) | PASS |
| EXPL-001/002 | Explanation never claims lower gearing reduces total power at fixed speed | PASS |
| EXPL-010/AT-043 | Exact sentence after a valid desired-speed edit | PASS |
| EXPL-005 | Grade change explained: operating speed unchanged, estimate reflects slope | PASS |
| AT-045 | 34x28 -> 34x34 at 15 mph: speed and power unchanged, cadence x 34/28 | PASS |
| AT-045 |   why-sentence describes faster pedaling | PASS |
| AT-046 | 15 -> 18 mph: cadence +20%, power rises | PASS |
| FUNC-015 | Switch to cadence: speed and power preserved, cadence carried at full precision | PASS |
| FUNC-015/AT-028 | Round trip speed -> cadence -> speed: no rounding jump | PASS |
| FUNC-017/AT-049 | Zero RPM inherited: shown with inline notice, not clamped | PASS |
| FUNC-017 |   slider parked at nearest endpoint with explanatory text | PASS |
| FUNC-017 |   a valid edit clears the notice | PASS |
| FUNC-017/AT-049 | Cadence above 130 RPM inherited and retained (not clamped) | PASS |
| FUNC-015 | Returning to the previous direction is allowed | PASS |
| AT-030/CAD-001..004 | CADENCE mode at 49 RPM: Very slow pedaling. | PASS |
| AT-030/CAD-001..004 | CADENCE mode at 50 RPM: no warning | PASS |
| AT-030/CAD-001..004 | CADENCE mode at 100 RPM: no warning | PASS |
| AT-030/CAD-001..004 | CADENCE mode at 101 RPM: Fast pedaling. | PASS |
| AT-030/CAD-001..004 | CADENCE mode at 120 RPM: Fast pedaling. | PASS |
| AT-030/CAD-001..004 | CADENCE mode at 121 RPM: Very high cadence. | PASS |
| GUIDE-003 | CADENCE-mode low advice changes the entered cadence | PASS |
| GUIDE-002/AT-041 | SPEED mode, lowest gear, low cadence: "already in its lowest gear" | PASS |
| GUIDE-002/AT-041 | SPEED mode, highest gear, high cadence: "already in its highest gear" | PASS |
| AT-047/S4 | S4 in SPEED mode: low-cadence warning, no FLAG-001 climbing claim | PASS |
| ERR-006 | Console/page errors during part 2 | PASS |
| POWER-002/BAND-001 | Target enabled: 106 W vs 180 W target shows the "Well below" band, watts still shown | PASS |
| AT-013 | Target disabled: band hidden, numeric watts remain | PASS |
| AT-014/FLAG-001 | V1: low-speed copy appears in CADENCE mode, exact wording | PASS |
| AT-014/FLAG-001 | V1: FLAG-001 absent in SPEED mode | PASS |
| AT-014/FLAG-002 | V4 SPEED: exact target-context copy; BAND-005 text omitted | PASS |
| AT-014/FLAG-002 | V4 CADENCE: mode-specific copy | PASS |
| AT-014/FLAG-002 | V4 power shown numerically (839 W) | PASS |
| AT-014/FLAG-003 | Uphill low power (SPEED): copy addresses the speed input | PASS |
| AT-009/V5 | V5 (50x11, 90 RPM, -10%): 0 W | PASS |
| EXPL-006/GUIDE-004 | Moving descent shows the coast/brake explanation | PASS |
| GUIDE-004 | Coasting at 105 RPM: pedaling-cadence warning suppressed | PASS |
| AT-019 | Expert defaults in Imperial: 0.0765 lb/ft³, 4.31 ft² | PASS |
| AT-019 | Expert defaults in Metric: 1.225 kg/m³, 0.40 m² | PASS |
| AT-022 | 3,000 ft preset sets density 0.0700 lb/ft³ | PASS |
| AT-023 | Density change alters power only (speed, cadence, ratio unchanged) | PASS |
| INPUT-004 | Metric elevation labels preserve physical elevation (914 m) and density 1.121 | PASS |
| INPUT-004 | Direct density edit selects Custom density | PASS |
| AT-024 | Custom density persists across screens and units | PASS |
| UNIT-002/AT-026 | cda: both bounds quoted in the error (1.614586563, 8.611128333 ft²) are themselves accepted | PASS |
| UNIT-002/AT-026 | rho: both bounds quoted in the error (0.05618516452, 0.08427774678 lb/ft³) are themselves accepted | PASS |
| FUNC-010 | Reset: sea level + default expert values, units retained (Metric) | PASS |
| AT-010/ERR-002 | Duplicate rear teeth rejected, duplicate identified, dialog stays open | PASS |
| AT-010/ERR-001 | Fractional teeth rejected | PASS |
| ERR-001 | Front tooth count out of range rejected (field identified) | PASS |
| FUNC-007 | Cancel/invalid apply leaves the setup unchanged | PASS |
| FUNC-007 | Valid edit keeps the selected tooth pair when it still exists (34x15) | PASS |
| SETUP-004/CFG-004 | Measured circumference accepted and labeled "measured" | PASS |
| SETUP-004 | Tire change clears a measured override automatically, tells the user, and keeps it only when explicitly confirmed | PASS |
| ERR-004/ERR-001 | Missing wheel width rejected with a field-specific message | PASS |
| FUNC-017/AT-049 | Speed above 60 mph inherited from CADENCE: shown with notice, not clamped | PASS |
| DISPLAY-001 | Inherited out-of-range speed is displayed at 0.1 mph precision in the input | PASS |
| ERR-006 | Console/page errors during part 3a | PASS |
| FUNC-014/AT-034 | Cards labeled "Current Setup" and "Comparison Setup"; no Swap or Open A/B | PASS |
| FUNC-001/AT-037 | One "Selected gear" dropdown per card (two total), no separate duplicate selectors | PASS |
| FUNC-014 | Edit buttons identify which setup is edited | PASS |
| CMP-S01 | Selected Gears Compared rows: ratio, distance, speed, cadence, estimated power | PASS |
| CMP-D01..04 | Full Setups Compared has the four required rows | PASS |
| CMP-S02 | "View all gears compared" collapsed initially; table region keyboard-focusable | PASS |
| CMP-S02/AT-035 | 2x12 vs 1x12: all combinations listed, dashes where counts differ | PASS |
| CMP-S02/A11Y-004 | Selected combination marked with text, not color alone | PASS |
| MATCH-001/AT-038 | Default comparison gear is the closest development (independent brute force) | PASS |
| MATCH-002 | Auto-match shows "Closest match to your current gear" | PASS |
| MATCH-002 | Manual comparison choice clears the automatic annotation, keeps the manual selection | PASS |
| AT-039/STATE-012 | Changing ride conditions preserves a manual comparison selection (no stale badge) | PASS |
| MATCH-002 | "Match current gear" rematches explicitly and restores the badge | PASS |
| AT-039/MATCH-002 | Changing the current gear never moves the comparison gear automatically | PASS |
| STATE-012/AT-033 | Changing Current Setup in Compare updates Understanding Gears | PASS |
| STATE-012 | Comparison Setup stays independent when Current Setup changes | PASS |
| MATCH-003 | "Start from Current Setup" copies once into an independent Comparison Setup | PASS |
| AT-050/FUNC-015 | SPEED mode: both setups share the same speed in the comparison table | PASS |
| AT-050 | CADENCE mode: both setups share the entered cadence; comparison gear not rematched | PASS |
| FUNC-010 | Reset restores default setup, SPEED 15 mph, grade, weights; keeps units | PASS |
| FUNC-010 | Reset preserves the independent Comparison Setup and its selected tooth pair | PASS |
| RIDE-005/006 | Defaults: 180 W and 75 RPM | PASS |
| INPUT-002 | Power label wording and "example, not an estimate of capability" hint | PASS |
| I1/AT-015 | 8%: 4.8 mph; Mountain 1x12 meets target | PASS |
| I1 | 8%: Road 2x12, Gravel 2x10 and Gravel 1x11 baselines do not match | PASS |
| I2/AT-015 | 10%: 3.9 mph; Mountain does not match; implied lowest-gear cadence about 72 RPM | PASS |
| AT-018/SOLVER-002 | Nonmatch wording does not say the climb is impossible | PASS |
| I3 | 12%: solved speed 3.3 mph | PASS |
| I4 | 15%: solved speed 2.7 mph | PASS |
| FUNC-013/RIDE-005/006 | climbGrade=21 rejected with a message | PASS |
| FUNC-013/RIDE-005/006 | climbPower=49 rejected with a message | PASS |
| FUNC-013/RIDE-005/006 | climbPower=501 rejected with a message | PASS |
| FUNC-013/RIDE-005/006 | climbCadence=59 rejected with a message | PASS |
| FUNC-013/RIDE-005/006 | climbCadence=91 rejected with a message | PASS |
| STATE-004 | Climb grade is the shared road grade (Understanding shows 8) | PASS |
| AT-031/FUNC-013 | Visiting Climb preserves ordinary speed state | PASS |
| AT-031/FUNC-013 | Negative shared grade: no inverse result, prompt for 0-20% | PASS |
| FUNC-013 | Negative grade is not silently reset | PASS |
| SETUP-002 | Chooser offers "I know my gearing" and "I'm exploring options" | PASS |
| SETUP-002/AT-042 | "I know my gearing" filters by front chainrings, rear count, cassette endpoints, with manufacturer-field help (Crank/Crankset/Chainrings; Cassette/Rea | PASS |
| SETUP-002 | Typing front chainrings 46,30 filters the example list | PASS |
| SETUP-001/003 | Details show Front/Rear teeth, tire (ISO), estimated circumference, and "Representative sequence; confirm your components." | PASS |
| SETUP-001 | Explains "2×10" and "T" notation | PASS |
| SETUP-001 | Every preset label follows "Category · NxM · Front ... · Rear ..." | PASS |
| ERR-006 | Console/page errors during part 3b | PASS |
| RESP-002/AT-011 | No page-level horizontal overflow at 320/375/414/768/1024/1280 px in all three views (details expanded) | PASS |
| RESP-002/CMP-S02 | Detailed comparison table scrolls horizontally inside its own focusable region at 375 px | PASS |
| RESP-002 | Climb results table scrolls inside its own region at 375 px | PASS |
| A11Y/RESP-002 | Diagram labels remain legible on a 375 px phone (>= 11 px rendered) | FAIL |
| A11Y-005 | Core touch targets are at least 44 x 44 CSS px at 375 px (three views and four dialogs) | PASS |
| A11Y-001..004 | axe-core: desktop understanding (details expanded): no violations | PASS |
| A11Y-001..004 | axe-core: desktop compare (details expanded): no violations | PASS |
| A11Y-001..004 | axe-core: desktop climb (details expanded): no violations | PASS |
| A11Y-001..004 | axe-core: phone understanding (details expanded): no violations | PASS |
| A11Y-001..004 | axe-core: phone compare (details expanded): no violations | PASS |
| A11Y-001..004 | axe-core: phone climb (details expanded): no violations | PASS |
| A11Y-001/AT-012 | Tab reaches all 39 visible controls without trapping (visited 39) | PASS |
| A11Y-001 | Skip link is the first Tab stop, becomes visible on focus, and jumps to the tool | PASS |
| A11Y-001 | Every focusable control shows a visible focus indicator (outline >= 2 px or shadow) | PASS |
| A11Y-001/AT-012 | Dialog customEditor: opens by keyboard, focus moves inside, Escape closes, focus returns to #editCustom | PASS |
| A11Y-001/AT-012 | Dialog setupChooser: opens by keyboard, focus moves inside, Escape closes, focus returns to #findSetup | PASS |
| A11Y-001/AT-012 | Dialog shareDialog: opens by keyboard, focus moves inside, Escape closes, focus returns to #shareButton | PASS |
| A11Y-001/AT-012 | Dialog zoomModal: opens by keyboard, focus moves inside, Escape closes, focus returns to #zoomDiagram | PASS |
| A11Y-001 | Gear buttons operate with Enter and Space | PASS |
| A11Y-003/FUNC-001 | Focus stays on the activated gear control after the update | PASS |
| A11Y-003 | Live region is silent while the animation runs idle (not per frame) | PASS |
| A11Y-003 | One gear change produces a single polite announcement with the key results | PASS |
| A11Y-003 | Live region is polite and atomic | PASS |
| ANIM-008/AT-008 | Reduced motion: no continuous animation; numbers remain; status note shown | PASS |
| ANIM-001..003 | Default motion: crank, wheel and chain animate continuously | PASS |
| ANIM-001/AT-003 | Crank period is proportional to cadence (30 -> 60 RPM halves it) | PASS |
| ANIM-002 | Chain period is proportional to chain speed below its cap (30 -> 60 RPM halves it) | PASS |
| ANIM-003 | Wheel period follows wheel RPM (30 -> 60 RPM halves it, below the cap) | PASS |
| ANIM-002 | Chain animation proportionality holds at all cadences (no cap) | PARTIAL |
| ANIM-001/GUIDE-004 | Stopped: crank, chain and wheel are static | PASS |
| ANIM-009 | Coasting: crank and chain static, wheel motion allowed | PASS |
| ANIM-007/A11Y-004 | Selected gear differs by border width and weight, not color alone | PASS |
| RIDE-007 | Slider pointer input snaps to 0.5 mph steps | PASS |
| SEC-012 | Only two innerHTML writes, both of diagramSVG() output built from validated integers and constants (no user text) | PASS |
| RESP-003 | Hover rules affect styling only (no content or recovery depends on hover) | PASS |
| SEC-013/SEC-001 | No third-party scripts, no network access, no storage in the app page (meta CSP: connect-src none) | PASS |
| SEC-015 | Response carries CSP (frame-ancestors none), nosniff, X-Frame-Options, Referrer-Policy, HSTS, Permissions-Policy (local server applying public/_header | PASS |
| SEC-015 | App runs with no CSP violations or console errors under the real headers | PASS |
| SEC-015 | / loads under the real headers with no console errors (title: Bikes Explained - Gearing Calculator) | PASS |
| SEC-015 | /privacy.html loads under the real headers with no console errors (title: Privacy - Bikes Explained) | PASS |
| SEC-015 | /terms.html loads under the real headers with no console errors (title: Terms - Bikes Explained) | PASS |
| UNIT-002/ERR-003 | Typing each quoted bound is accepted: speed, cadence, grade, weights, Crr, efficiency, CdA, density in both unit systems | PASS |
| AT-048/UNIT-002 | Exact decimal Metric endpoints are accepted (60 mph = 96.56064 km/h, 80 lb = 36.2873896 kg, 10 lb = 4.5359237 kg, ...) | PASS |
