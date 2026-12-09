# Changelog

Notable changes to the BikesExplained site and calculator, newest first. Dates are commit dates on the `preview` branch. Requirement IDs refer to the calculator spec.

## December 4, 2026

- EXPL-008 amended to quote the closest-available sentence word for word; it must never imply parts fit, which the cards' compatibility note covers on screen. With one closest card the announcement says "Showing the closest option."
- Plan a Climb no longer shows the "Rider · Bike" line or its "Change weight or physics" button; weights are in the Your bike bar and physics in Advanced Settings.
- Plan a Climb closest-available wording: "None of these changes gets you to {target} RPM. Even in its easiest gear, {label} needs about {n} RPM on this climb. Bigger rear sprockets, smaller chainrings, an easier effort, or a lower target cadence would help." The announcement says "No change gets you to {target} RPM. Showing the {count} closest options."
- EXPL-013 amended: the Plan a Climb sentence says "an" before 8, 8.5, 11, 11.5, 18 and 18.5% and "a" otherwise (the code already did; the test now covers every case).
- **Compare on phones (FUNC-014).** Below 600 px the Comparison card comes before the read-only summary card, in focus order too, so its preset dropdown is on the first screen: 542 px at 375 × 667. The layout check now requires all three tasks at 375 × 667.
- Calculator spec v0.10: EXPL-013 now reads "1 easier gear left" when one gear is left; A.5 records the site header, effort levels, candidates and cards (V10-09 to V10-11), including the Compare measurements at 375 × 667.
- **Plan a Climb answer sentence (v0.10 TASK-005, EXPL-013).** The bike card opens with one sentence, for example "Example Road Bike: workable on a 5% climb at a steady effort. Your easiest gear needs about 65 RPM." When the bike is Low enough it names the recommended gear and how many easier gears are left ("1 easier gear left"). Enter watts says "at 180 W"; grades of 8, 11 and 18% take "an". The polite announcement reads the same sentence.
- **Plan a Climb cards (v0.10 CLIMB-004 to CLIMB-008, EXPL-008, A11Y-009).** Results show the climbing speed and distance per pedal turn, then a card for the bike (verdict with an icon, recommended gear, easier gears left, cadence in the lowest gear, Try this gear) and up to three alternatives chosen by CLIMB-005: A. Smallest change that works, B. Another way, C. Most room to spare, or Closest available with an explanation. Each alternative says what changes and what stays, carries the compatibility note ("Will it fit my bike?" is plain text until that page exists), and opens Compare Bikes with "Compare side by side". A bike that is already Low enough gets a collapsed "See easier options"; a bike with no candidates gets a message and a link to Compare. The full table moves behind "Show all {N} setups compared": the bike, its candidates, and the four baselines for reference, with Low enough, Workable and Too hard verdicts. Only chainring alternatives appear until cassette fit groups exist (D-10.5). The calculator row now shows the task strip first, beside the utilities on wide screens.
- **Climb candidates (v0.10 CALC-I08).** The engine lists the alternatives Plan a Climb considers: smaller chainrings (2-tooth steps for 1×; for 2×, ring pairs from the preset tables with a smaller small ring and a large ring within 8 teeth) and, once fit groups exist (D-10.5), bigger cassettes in the same group. The Road baseline gets 46/30, 48/31, 46/32, 48/32, 46/33 and 43/30. No catalog entry has a fit group yet, so no cassette alternatives appear.
- **Effort levels (v0.10 RIDE-009, INPUT-002, CLIMB-003).** Plan a Climb asks "How hard do you want to work on the climb?" with Easy, Steady (default), Hard, and Enter watts, at 1.0, 1.4 and 1.9 W per kg of rider. Enter watts shows the power field with its power message; target cadence moves under a collapsed "More options". The Explore target comparison uses the selected climbing power. Links carry the effort; older links with a power target open on Enter watts (FUNC-011), and quiz and content-page links carry Steady. An effort level can give less than 50 W for a light rider on Easy; the 50 to 500 W range now applies only to entered watts. New intro: "Pick a hill and how hard you want to ride."
- **Site header on the calculator (v0.10 NAV-001).** The calculator now shows the site header with the logo and the site menu, from one shared include (`content/_includes/site-header.njk`), with its CSS in `public/assets/css/header.css` and the menu script in `public/assets/js/menu.js`, both loaded by every page. Below it, the calculator row holds the task strip, How gears work, Home, Units, Theme and Reset. The calculator no longer has its own logo or a separate Gears link (the site menu has Gears). On a 390 px phone the two rows are 192 px tall, down from 222 px. The layout check adds a 375 × 667 viewport: Explore Gears and Plan a Climb must fit their first input there; Compare Bikes is reported.
- The calculator page no longer shows the "About this v0.9 review" notes. Delivered pages carry no development notes; the still-useful parts are below under October 14.
- README rewritten for the current repo.
- **Bike label (v0.10 LABEL-001 to LABEL-003).** The calculator never says "Current Setup". The bike is "Example {Category} Bike" until the user picks a preset, applies the Edit dialog, changes the wheel/tire, or presses "This is my bike" in the example notice; then "Your Bike". Reset goes back to the example label, and links carry it. "Match current gear" is now "Match gear".
- The Compare Bikes intro reads "Put your bike next to another bike or an upgrade."
- **Your bike bar (v0.10 BIKE-001 to BIKE-004).** One bar above every screen holds the bike: its label, the preset dropdown and Edit, the wheel/tire line, the help, the setup detail, and rider and bike weight. Explore Gears, Gears Explained and the Compare card for the bike no longer have setup controls. While the bike is an example the bar opens with "This is my bike"; below 600 px it starts as one line. A phone layout check (390 × 844) joins `npm run test:site`.
- **Start screen and tasks (v0.10 TASK-001 to TASK-006, NAV-001 to NAV-004).** `/calculator/` opens on "What do you want to figure out?" with three tasks: Make climbing easier, Compare two setups, Explore my gears. The header row is a one-row task strip with "All tasks" and "How gears work". Gears Explained moves to `#/gears`; old `/#/` links forward there. Each route has its own title; an unknown hash opens the start screen with a notice. Each task ends with a settings summary whose "Change" opens one Advanced Settings dialog, and a Next row. Compare leads with its result sentence. A new `test:site` check keeps every Gears Explained link on `#/gears`.
- **Calculator engine.** The pure climbing math moves into `public/assets/js/calc-engine.js`, which also gains effort levels (CALC-I00), climb verdicts (CALC-I09), candidate evaluation, and Plan a Climb card selection (CLIMB-005), tested against the spec fixtures E1–E3 and CL1–CL4 in `npm test`. The climb cards themselves come next.

## November 30, 2026

- **Setup chooser removed (V10-01).** Explore Gears, both Compare Bikes cards, and Gears Explained each have one control group: preset dropdown and Edit, the wheel/tire line, and "Help me identify my gearing". Picking a preset loads it at once, keeps focus on the dropdown, and makes one polite announcement. A custom setup that a preset replaces stays in the dropdown as "Custom · …".
- **Edit dialog help (V10-04).** "Help me identify my gearing" and a three-paragraph rear sprocket help text in the Edit dialog.
- **Catalog and presets (V10-03).** The calculator gets the cassette catalog and presets it never had (v0.9 Section 3.3), then the V10-03 additions: 21 cassettes and 50 presets. The default Road setup is now Shimano HG710 11–36. The Edit dialog has a cassette picker filtered by sprocket count.
- SRAM 10–52 options name their cassette (T-Type or XG-1275); the help explains how to tell them apart.
- Wheel/tire options read "Keep the wheel/tire from Current Setup: [size]" and "Use this bike's typical wheel/tire: [size]".
- Quiz: Hybrid and City climb links open Hybrid presets.
- Tests: catalog and preset integrity (AT-077) and the Section 10 fixtures that depend on the baselines run against the served calculator.
- Line endings normalized to LF in the repository.

## November 29, 2026

- `npm run check` runs unit tests, built-site checks (links, routes, CSP, accessibility), the build, and a link check of `_site`. A pre-push hook runs it and blocks a failing push.
- Accessibility scan (axe-core) of every page in light and dark themes at phone and desktop widths.
- Every page is loaded under the production Content Security Policy in Chrome.
- `npm run preview:cf` serves `_site` with `_headers` and `_redirects` applied.

## November 28, 2026

- Wider desktop layout with an "On this page" sidebar.
- Gears diagram labels work at every size.

## November 22, 2026

- "Explore a Gear" renamed "Explore Gears".

## October 14, 2026: calculator v0.9 build

Built against Calculation and Functional Specification v0.8: BikesExplained header and four screens, Gears Explained first; dark default theme; chainring-based gear numbers; easier and harder shift labels; Side and Behind views; comparison bike weight with power difference; climbing gear recommendations; generic power messages; and climbing-oriented defaults of 7 mph on a 5% grade.

Checked in headless Chromium only. Screen-reader and physical-device checks are still outstanding.
