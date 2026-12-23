# BikesExplained Full Site Specification v5.0

Nov 14, 2026 · Dan Schrader

Live editable version: https://claude.ai/artifact/XASwAcRPFhCCg5dq8rvyjR
This project copy is a snapshot. Edit the live doc, then re-export here.

## Executive summary

BikesExplained is one site with two parts: a content site of about 40 pages in eight sections, and a four-screen gearing calculator. About 6 content pages and a working calculator prototype exist today. A fully functional prototype needs every menu item to lead somewhere real, the quiz to end on pages that exist, and the calculator to live inside the site with one header, one theme setting, and working links both ways.

This spec merges three sources: Site Design Specification v4.1 (October 23), the calculator specification, and the November 13 site update. Where they conflict, this document decides and says so. The calculator's formulas, test vectors, and acceptance tests are not copied here; calculator spec v0.9 is the authority for those and is cited by requirement ID.

**Where the three findings in the first draft of this spec now stand:**

1. **The forked calculator spec is merged.** Two documents were both labeled v0.8 and neither contained the other. Calculator spec v0.9 (November 14) merges them, renumbers the colliding identifiers, and resolves all thirteen open decisions. It is now the single calculator authority.
2. **The calculator's address is decided:** /calculator/, with redirects from its current address so existing shared links keep working.
3. **Four links are still broken today:** /bikes/road/, /bikes/mountain/, /choose/fit/, and /choose/used/.

Section 10 defines the prototype milestone and the prioritized checklist. Items marked "Confirm" come from October records and are not verified against the repo.

## 1. Goals, audience, and scope

**Purpose.** Help people choose, understand, and get more from a bike, without overbuying. The site's philosophy: ride for joy and fitness, start with a used or older bike if you like, and budget for gear as well as the bike.

**Audience.** Beginners, riders moving from casual to more serious riding, and riders evaluating bikes or upgrades. Not competitive racers. Not children's bikes.

**Tone and look.** Light, plain language, easy to scan. Clean and professional with plenty of white space. Informal and a little cheeky in the rotating quotes; accurate everywhere, including the quotes when they touch safety or health.

**Voice.** BikesExplained is run by one person, Daniel Schrader. Use "I" for opinions, promises and Dan's own experience. Use "you" for advice. Use neither for facts, or for what the quiz and calculator do. Do not use "we", "our" or "us" for the site (a quote, or Dan's own story about other people, may). `npm test` checks the built pages for these words.

**Navigation.** Non-linear. Every section stands alone, and readers can jump straight to what they need.

**Language and geography.** English only. No regional focus, but where rules differ by place (e-bike classes, helmet standards, traffic law), state the United States baseline first and add a "Varies by location" callout.

### Scope rules

| Topic | In or out | What appears on the site |
| --- | --- | --- |
| Bike types, choosing, fit, buying used | In | Full sections |
| Gearing and the calculator | In | Primer plus four calculator screens |
| Accessories, upgrades (general guidance) | In | Checklist and goal pages; no product picks |
| Ride prep and safety tips | In | Checklists and practical tips |
| Riding skills instruction | Out | Nothing |
| Maintenance and repair how-tos | Out | Tools as purchases; links to videos and references |
| Fueling, hydration, clothing guides | Out | Checklist mentions only |
| Training | Out | One sentence with a link on the speed-upgrade page |
| Brand or product recommendations, reviews, affiliate links, prices | Out | Independence statement only |
| Accounts, saved data, a backend | Out | Nothing is stored except the theme choice |

**Boundary rule.** An out-of-scope topic gets at most a checklist mention and an outbound link, never how-to content.

### Content standard

- Every page shows a "Last reviewed" date. Safety and helmet pages are reviewed every 6 months, others yearly.
- Safety claims carry a reader-friendly evidence label: "Well established," "Evidence is mixed," "Early evidence," or "Our view." Labels use a shape as well as text.
- Prefer primary sources. Verify every external link before launch.
- Short sentences. Define jargon on first use or through the glossary. No em dashes. The name is always written BikesExplained.

## 2. Current status: templates, quiz, and a calculator prototype exist; most pages do not

| Item | Path | Status |
| --- | --- | --- |
| Design system, header, footer, theme toggle, glossary hover terms (9 starter terms) | site-wide | Built |
| Types of Bikes overview | /bikes/ | Built. Card photos are placeholders. |
| Gravel bike page | /bikes/gravel/ | Built. Hero is a placeholder. |
| Bike Finder quiz and results | /choose/quiz/, /choose/result/\<type>/ | Built. 15 acceptance tests pass. No photos or position illustrations. |
| Accessories checklist | /accessories/ | Built |
| Design reference page | /design/ | Built, hidden from search engines |
| Calculator prototype v0.9 | Confirm where it is served | Four screens work. Predates spec v0.9: lacks the cassette catalog, the corrected presets, the chainring stepper, and two queued Gears Explained layout changes. |
| Calculation engine and its tests | repo | Built (engine.js, acceptance tests). Several v0.9 fixtures moved when the baselines changed, so the tests need rechecking against it. |
| Home, Privacy, Terms in the site templates | /, /privacy/, /terms/ | Migration planned October 30. Confirm. |
| Build and hosting | Cloudflare Pages | Eleventy build works on the preview branch. Production cutover not confirmed. |
| Rotating quotes | site-wide | 38 quotes written and tagged. Not built. Claude Code prompt ready. |
| Photos | 3 bike photos | Road, gravel, hardtail in hand at 3:2. |

**Repo problem to fix first.** Page templates exist twice, in `content/` and `src/`. Project rules say `content/` is the site input and `src/` is calculator code. Confirm with the `input` line in the Eleventy config, then delete the duplicate page templates from `src/`.

## 3. Site architecture: eight sections, one header, calculator at /calculator/

### Site map

| # | Menu label | Path | Pages |
| --- | --- | --- | --- |
| Home | (logo) | / | Home page |
| 1 | Types of Bikes | /bikes/ | Overview and comparison table; /bikes/road/, /bikes/gravel/, /bikes/mountain/; expandable entries for Endurance, Cyclocross, Hybrid, City, e-bikes, Specialty |
| 2 | Choose a Bike | /choose/ | Landing; /choose/quiz/ and /choose/result/\<type>/; What to consider; /choose/fit/; /choose/used/; Test ride; After you buy |
| 3 | Gears | /gears/ | Primer; calculator at /calculator/ with four screens |
| 4 | Accessories | /accessories/ | Checklist; Helmets; Pedals; Dressing for the weather |
| 5 | Upgrade | /upgrade/ | Five goal pages; Repair, upgrade, or replace?; Will it fit my bike? |
| 6 | Ride Prep | /ride-prep/ | Finding routes; Tire pressure; Pre-ride checklist; Fixing a flat |
| 7 | Safety | /safety/ | Before you ride; On the road and trail; Etiquette; Rules of the road; Bike security |
| 8 | Resources | /resources/ | FAQ; Glossary; Useful links; Organizations; Bike registration; Maintenance references; Tools index; Articles (later) |
| Footer |  | /about/, /privacy/, /terms/, /accessibility/ | About; Independence statement; Privacy; Terms; Accessibility statement |

### Rules

- **ARCH-S01. Clean, stable paths.** Lowercase, hyphenated, trailing slash. Each quiz result has its own path so Cloudflare Web Analytics can count it; that tool records no query strings or custom events.
- **ARCH-S02. Calculator base path is /calculator/.** This settles the open item DEFER-004 in the calculator spec. Screens: /calculator/ (Gears Explained), /calculator/explore/, /calculator/compare/, /calculator/climb/. Any earlier calculator address redirects there, and old share links keep working.
- **ARCH-S03. One header.** The site header (logo, eight menu items, theme toggle) appears on every page, including the calculator. The calculator's four screen tabs sit below it as a second row, with units, Reset, and Share. This changes NAV-001 in the calculator spec, which assumed the calculator owned the header.
- **ARCH-S04. No dead ends.** A menu item appears only when its landing page exists. A section landing page lists only pages that exist.
- **ARCH-S05. Home page.** One-sentence promise, three entry points (Find your bike type, Understand your gears, Browse bike types), then the eight sections as cards. It is a hub, not a tour.
- **ARCH-S06. Breadcrumbs** on every content page below a section landing page.

## 4. Design system: one look for the content site and the calculator

- **DS-01. Colors.** Both parts use the color tokens in calculator spec THEME-002 (navy background #0B1724 in Dark, white in Light, brand orange #E8611A for graphics and large text only). Body text contrast is at least 4.5:1; large text, icons, and control borders at least 3:1.
- **DS-02. Type.** Headings in Nunito ExtraBold, hosted on the site itself. Body text in the device's system font. Nothing loads from another company's servers.
- **DS-03. Theme.** Content pages follow the device's light or dark setting and fall back to Light. The calculator defaults to Dark. One toggle in the header changes both, and one saved choice (`be-theme`) applies everywhere. Decided October 23.
- **DS-04. Logo.** Horizontal logo in the header, linked to the home page, at least 140 px wide, with the light or dark file to match the theme. On the calculator the logo also links to the site home, not the calculator's first screen.
- **DS-05. Signature element.** The logo's orange road ribbon is used for the quiz progress bar and section dividers. Everything else stays quiet.
- **DS-06. Selected state.** Every selected tab, toggle, or option uses a 3 px accent border, a shaded fill, and bold text, so it is clear without color (THEME-004).

### Shared components

| Component | Use | Status |
| --- | --- | --- |
| Header, mobile menu, footer, breadcrumbs | Every page | Built |
| Page note under the title (no "Last reviewed" date shown) | Content pages that need one | Built |
| "Varies by location" callout | Regional rules | Built |
| Evidence labels (4 kinds) | Safety claims | Built |
| Glossary term with definition on hover, keyboard focus, and tap; Escape closes it | Any page | Built, 9 terms. Needs the full term list. |
| Expandable entry | Shorter bike types, FAQ | Built |
| Printable checklist | Accessories, Pre-ride | Built |
| Comparison table with its own horizontal scroll | Bike types | Built |
| Photo placeholder (3:2, 16:9, square) | Slots awaiting art | Built |
| Image with width, height, alt text, lazy loading | Real photos | To build |
| Quote band above the footer | Most pages | To build |
| Card grid | Home, section landing pages | Partly built (bike type cards) |

### Accessibility: Web Content Accessibility Guidelines (WCAG) 2.2 Level AA

All interactions work by keyboard with visible focus. Touch targets are at least 44 by 44 px on the calculator and at least 24 by 24 px elsewhere. Every image has alt text. Nothing depends on hover. The drivetrain animation has a pause control and honors the device's reduced-motion setting. Publish an accessibility statement with a contact for reporting problems.

## 5. Content sections: what each page must contain

### 5.1 Types of Bikes

**Overview (/bikes/).** Three cards for Road, Gravel, and Mountain, each with a photo. A comparison table with columns: best surfaces, riding position, tires (described, not measured), strengths, trade-offs. Expandable entries for the other types. A button to the Bike Finder.

**Full pages** use one template with five parts: what it is for (one paragraph); strengths and trade-offs (balanced, no brands); who it suits, with a link to the Bike Finder; a 16:9 hero photo with alt text; related links to Sizing and Fit, the comparison table, and the calculator with that bike's preset.

| Page | Key content |
| --- | --- |
| /bikes/road/ | Speed on pavement; drop handlebars, narrower tires, lower position. Points to the Endurance entry for riders who want comfort. |
| /bikes/gravel/ | Pavement, gravel, and dirt roads; wider tires and more mounts than road bikes. Built. |
| /bikes/mountain/ | Trails; suspension and wide knobby tires. Includes a hardtail versus full-suspension comparison: front suspension only (simpler, cheaper, less upkeep) versus front and rear (more control, more cost and upkeep). Says a hardtail usually gives more for the money at lower budgets, matching the quiz note. |

**Expandable entries.** Endurance (a comfort-first kind of road bike). Cyclocross (how it differs from gravel). Hybrid (flat handlebar, moderately upright, medium tires; fitness and paths). City and commuter (fully upright, practical; fenders, rack, often step-through). E-bikes (types and the United States class system only, with a "Varies by location" callout). Specialty (three-wheel, folding, cargo).

### 5.2 Choose a Bike

| Page | Key content |
| --- | --- |
| /choose/ | Landing page: the quiz as the main action, then links to the pages below. |
| Bike Finder | See section 6. |
| What to consider | Fit; the right bike for the job; new versus used; drivetrain (speed versus climbing, link to Gears); frame material and why it matters less than people think; tires; brakes (rim brakes are fine on a used bike; why hydraulic discs help on steep descents and in the wet). |
| /choose/fit/ Sizing and Fit | Frame size labels vary by brand, so compare reach and stack. A quick saddle-height check. Signs of poor fit: numb hands, knee pain, sore neck or back. When to see a professional fitter. Encourage shop visits and test rides. Two diagrams. |
| /choose/used/ Buying used | What to inspect: frame cracks, chain and cassette wear, wheel true, brakes. Check the serial number against stolen-bike registries before paying. Judge price by comparing similar listings. Upgrade limits of older bikes, with a link to Compare Bikes. |
| Test ride | What to try and what to notice. "Do you want to keep going?" |
| After you buy | Register the serial number. Check whether home or renter's insurance covers the bike. |

### 5.3 Gears

**/gears/ primer.** Four or five short paragraphs: what gears do; why a bigger rear cog makes pedaling easier; gear range versus the size of steps between gears; one front chainring (1×) versus two (2×). One diagram reused from the calculator. Ends with three buttons into the calculator: see how gears work, try your own numbers, plan a climb. The calculator itself is specified in section 7.

### 5.4 Accessories

- **Checklist (/accessories/).** Printable, in priority tiers from "before your first ride" to situational. Each item says who needs it and why. Includes power meters at priority 4. Built; the list lives in a data file.
- **Helmets.** Explain safety ratings and link to the Virginia Tech and Bicycle Helmet Safety Institute ratings. Mention helmets with built-in lights and turn signals as a nice-to-have. State plainly that being visible makes riding safer, citing the Danish running-lights trial in v4.1 section 7.3 (3,845 cyclists, 19% fewer self-reported injury accidents over 12 months; one trial, self-reported). Do not extend that to a crash-reduction claim for turn-signal helmets.
- **Pedals.** Flat versus clipless, without declaring a winner. Types: road (3-bolt), mountain and gravel (2-bolt, walkable), dual-sided. The claim that clipless pedals add power is labeled "Evidence is mixed."
- **Dressing for the weather.** A short reminder about layers, descents, and sun. Not a clothing guide.

### 5.5 Upgrade Your Bike

Phase 1 is general guidance organized by the rider's goal. No product picks. Each page covers its topics in a paragraph or two each, in priority order.

| Page | Topics |
| --- | --- |
| Speed | Tires, wheels, drivetrain, handlebar and position. One closing sentence that fitness matters most. |
| Easier climbs | Lower gearing (link to Plan a Climb), lighter wheels and tires, tubeless. |
| Traction | Correct tire pressure (link to the calculator), wider tires, tread choice, and lower gears: smooth power beats more power on loose gravel, sand, and snow. |
| Comfort | Suspension seatposts and stems; fit (link to Sizing and Fit rather than repeating it); saddle height and foot position; one mention each of padded shorts and gloves, and of core strength. |
| Responsiveness | Weight reduction, cockpit adjustments, stiffer or low-profile rims, lighter tires or tubeless, tire pressure. Frame pressure as "the right pressure" and link to the calculator, not as higher pressure. |
| Repair, upgrade, or replace? | When an upgrade costs more than it is worth on an older bike. |
| Will it fit my bike? | The compatibility questions to ask a shop: speeds, axles, brake type, tire clearance. The site does not check compatibility. |

Topics are from v4.1 section 8.2. Two content cautions it records: drop "lowering the handlebars" from the climbing page, since that mainly improves aerodynamics and does little at climbing speeds; and mention bike fit once on the comfort page, not twice.

### 5.6 Ride Prep

- **Finding routes.** Common apps (Ride with GPS, Strava, Komoot), local clubs, local subreddits and Facebook groups.
- **Tire pressure.** Point to a good calculator such as the SRAM AXS guide.
- **Pre-ride checklist (printable).** Safety: helmet, charged lights, charged phone. Protection: glasses, sunscreen, clothes for the weather. Repair: tool kit, pump or CO2 inflator, spare tube, patch kit. Navigation: bike computer if used. Food and water. Bike: tire pressure. A two-item brake and wheel check is an open decision.
- **Fixing a flat.** Links to videos only (Park Tool, Global Cycling Network). Each link verified before launch.

### 5.7 Safety

- **Before you ride.** Tell someone your route and return time; emergency contact on the lock screen; share your location; check conditions and weather; bring a phone.
- **On the road and trail.** Ride defensively. Assume drivers have not seen you. Control speed. Watch for wet or icy surfaces, sand, gravel, debris, and potholes.
- **Etiquette.** Slow down on shared trails; warn before passing; slow or walk past horses; ask before drafting; signal; pass on the left; stop off the trail; stay off muddy trails; yield to pedestrians.
- **Rules of the road.** Laws vary and the rider is responsible for knowing them. "Varies by location" callout and a link to a state-by-state source, verified.
- **Bike security.** Lock the frame to a fixed object with a U-lock or chain. A cable is a second lock for the front wheel only. Link to registration and theft reporting.

### 5.8 Resources

FAQ seeded with 8 to 10 questions. Glossary page listing every hover term. Useful links (routes, maintenance channels, helmet ratings, tire pressure, tire comparisons). Cycling organizations. Bike registration (Bike Index and 529 Garage for the United States). Maintenance references. An index of calculators and tools, led by the site's own. Articles come after launch.

### 5.9 Footer pages

- **About.** /about/: Dan's story in his own words, with a banner photo and a portrait. Linked from the footer and from Home ("How I see it"), not from the top menu.
- **Independence statement.** "BikesExplained is independent. I don't earn commissions, accept payment for coverage, or take free products from brands. If that ever changes, I'll say so clearly on every page it affects." A disclosure policy must exist before the first affiliate link, free product, or sponsorship.
- **Privacy.** States that the site remembers only the theme choice on the device, that quiz answers are never saved or sent, and that calculator settings leave the browser only in a link the reader chooses to share.
- **Terms** and **Accessibility statement.**

## 6. Bike Finder quiz: seven questions, scored in the browser, one or two results

Built and tested. This section records the rules so changes are deliberate.

### Questions

| # | Question | Options | Select |
| --- | --- | --- | --- |
| Q1 | What will you mostly use the bike for? | Casual rides; Fitness; Errands; Commuting; Long day rides on roads; Multi-day touring; Moderate dirt trails; Rough or technical trails; Not sure | Up to 2 |
| Q2 | Where will you ride most often? | Paved roads and paths; Mostly pavement, some gravel; Mostly gravel or dirt roads; Trails with rocks, roots, or drops; Not sure | 1 |
| Q3 | How hilly is where you'll ride? | Mostly flat; Rolling hills; Frequent moderate climbs; Long or steep climbs; Not sure | 1 |
| Q4 | What matters most to you? | Comfort and ease; Speed; Versatility; Control and confidence on rough ground; Not sure | 1 |
| Q5 | Which riding position appeals to you? | Sitting upright; Leaning slightly forward; Low and stretched out, like a racer; Not sure. Each with an illustration. | 1 |
| Q6 | Total budget for the bike plus essential gear? | Under $500; $500 to $999; $1,000 to $1,999; $2,000 to $2,999; $3,000 to $4,999; $5,000 or more; Not sure | 1 |
| Q7 | Anything that makes riding harder for you? (optional) | Balance; Joint or back discomfort; Getting on and off; Hills or distance feel hard; None; Prefer not to say | Any |

### Scoring and result rules

1. Each answer adds 0 to 3 points to seven bike types: Road, Endurance, Gravel, Hardtail, Full-suspension, Hybrid, City. "Not sure" adds nothing. The point table lives in `quiz-engine.js` and the weights are judgment, to be tuned with feedback.
2. **Terrain gates first.** Rocky trails remove Road, Endurance, Hybrid, and City. Paved riding removes Full-suspension.
3. Show the top type. Show a second only if it scores at least 80% of the top. Never more than two.
4. Ties break toward versatility: Hybrid, Gravel, Endurance, Hardtail, City, Road, Full-suspension.
5. If the top score is under 5, show the "Hybrid or gravel" starting-point result instead.
6. Each result gives one or two reasons drawn from the reader's answers, and explains any conflict (for example, a low position chosen with rough trails).
7. Up to three notes: used-bike advice under $500; hardtail value at low budgets; e-bike for hills or distance; step-through or three-wheel for balance; gearing for hilly areas; touring bikes; cyclocross.

### Result page requirements

- **QUIZ-01.** Each result has its own path, /choose/result/\<type>/, carrying only the bike type. Q7 answers never appear in a path. Answers are never saved or sent.
- **QUIZ-02. New.** Each result card shows a photo of that bike type (section 8). The Full-suspension result never shows the hardtail photo.
- **QUIZ-03. New.** Q5 shows three matching illustrations of one rider in each position, each with a text label.
- **QUIZ-04.** Every result links to the bike type's page or entry, to Sizing and Fit, to Buying used, and to the comparison table. All four destinations must exist.
- **QUIZ-05. New.** Results in hilly areas (Q3 moderate or steep) link to Plan a Climb in the calculator with that bike type's preset.
- **QUIZ-06.** Seven test personas and 15 automated tests must keep passing after any change.

## 7. Gearing calculator: four screens sharing one bike, one ride, and one engine

Calculator spec v0.9 (November 14, 2026) is the authority for formulas, state rules, wording, and tests. This section summarizes it and records how it fits into the site. IDs in brackets refer to that spec.

### What it does

It teaches how gears work and lets a rider compare their bike with a possible change. It links gear ratio to distance per pedal turn, then to cadence, speed, and estimated power. It covers derailleur bikes with one or two front chainrings and 5 to 13 rear sprockets. It models steady riding only. It does not judge a rider's fitness or check whether parts fit together \[SCOPE-001, SCOPE-002\].

### The four screens

| Screen | Path | Purpose | Key features |
| --- | --- | --- | --- |
| Gears Explained | /calculator/ | Guided lesson | Three linked drawings (side, rear, top-down chainline). Shifts animate as on a real bike: the derailleur moves, then the chain follows while pedaling. A "Things to notice" list tracks five learning goals. No power shown \[GX-001 to GX-006\]. |
| Explore a Gear | /calculator/explore/ | Try your own numbers | Large drawing with Side and Behind views, Easier and Harder shift buttons, ratio and distance per pedal turn up front, then speed, cadence, and estimated power. One lesson line updates after each shift \[UX-001, EXP-003, EXPL-000\]. |
| Compare Bikes | /calculator/compare/ | Current bike versus a change | Two setups with their own gearing, wheel, and bike weight. Selected gears compared, full gear ranges compared, and one sentence explaining any power difference \[FUNC-014, CMP-S01 to S03\]. |
| Plan a Climb | /calculator/climb/ | Find a gear for a hill | Enter grade, a power target, and a target cadence. A table recommends a gear per setup, shows cadence in it, and counts easier gears left \[CLIMB-001 to 003\]. |

### Rules that hold on every screen

- **Shared state.** The current bike, its selected gear, and the ride inputs are one live object across screens. Shifting on one screen shows on the others \[STATE-012\].
- **Defaults.** Road bike with 50/34 chainrings, 7 mph, 5% grade, 175 lb rider, 22 lb bike, imperial units. The starting gear is the one closest to 75 pedal revolutions per minute \[RIDE-002, RIDE-007, FUNC-006\].
- **Two input modes.** The rider sets speed and sees cadence, or sets cadence and sees speed \[FUNC-015\].
- **Gear names.** Gears are numbered within each chainring from the easiest, for example "Small ring, gear 3 · 34 × 28" \[GEAR-004\].
- **Plain terms.** "Easier gear" and "harder gear." "Distance per pedal turn" always written in full \[TERM-001\].
- **Power messages.** Five tiers of plain-language guidance based on watts per kilogram of rider. The number itself is never shown, and messages describe the effort, not the rider \[POWER-003\]. The tiers rest on coaching classifications, not population data, and are labeled preliminary in the spec \[POWER-004\].
- **Drawings.** Drive side, bike facing right, physically consistent chain and derailleur cage. Pause control and reduced-motion support \[ANIM-001 to ANIM-014\].
- **Sharing.** A link carries the setup, gear, units, and screen. No personal data. Old links still open \[FUNC-011\].
- **Privacy and security.** Everything runs in the browser. No accounts, no database, no third-party scripts or fonts \[SEC-001 to SEC-021\].
- **Engine.** Calculations are pure code with no page, storage, or network access, so they can be tested on their own \[ARCH-001\].

### Site integration, now written into calculator spec v0.9

These seven were drafted here on November 13. All are now requirements in calculator spec v0.9, named in the right-hand column. They stay here so the site view of the integration reads in one place.

| ID | Change | Now in v0.9 as |
| --- | --- | --- |
| CALC-S01 | Base path is /calculator/. Redirect any earlier address. | NAV-002 |
| CALC-S02 | The site header sits above the calculator. The four screen tabs, units, Reset, and Share form a second row. The logo links to the site home. | NAV-001, THEME-005 |
| CALC-S03 | The "Cross-chained" label and other calculator terms link to the site glossary. | SITE-003 |
| CALC-S04 | Content pages link into the calculator with a preset: bike pages to Explore a Gear, the climbing upgrade page and hilly quiz results to Plan a Climb, Buying used to Compare Bikes. A preset link is a normal share link. | SITE-001 |
| CALC-S05 | The calculator links out: Gears Explained to the /gears/ primer, Plan a Climb to the "Easier climbs" upgrade page, Compare Bikes to "Will it fit my bike?" beside its statement that fit is not checked. | SITE-002 |
| CALC-S06 | Calculator pages show the quote band with gears quotes, below the tool, never between controls and results. | SITE-004 |
| CALC-S07 | The privacy note in the calculator matches the site Privacy page word for word. | FUNC-012 |

### Calculator work outstanding

1. **Build prototype v1.0 against spec v0.9.** Includes the two queued Gears Explained layout changes: move the rear shift control under the rear view and give that view more room; briefly outline the view that changes during a shift, in the accent color.
2. **Load the cassette catalog and corrected presets.** 15 verified cassettes and 31 presets, defined once as data. The v0.9 prototype's load-time code overwrote some presets with sequences no real cassette has; PRESET-003 forbids that.
3. **Add the 1× chainring stepper** (STEP-001 to 008), which replaces the front shift buttons on single-chainring setups.
4. **Move the calculator to /calculator/** under the site header, with one theme toggle and the links in CALC-S01 to S07.
5. **Confirm the engine tests match v0.9.** Its Section 10 fixtures were recomputed from the formulas on November 14, so several values moved when the baseline presets changed.
6. **Later, not for the prototype:** cable tension and barrel-adjuster lesson (DEFER-003); a 2× stepper (DEFER-005); Campagnolo Ekar cassettes (DEFER-006); ride file imports and a near-real-time gradient display (DEFER-001).

## 8. Images and rotating quotes

### Image slots

| Slot | Page | Shape | Image | Status |
| --- | --- | --- | --- | --- |
| Road, Gravel, Mountain cards | /bikes/ | 3:2 | White road bike; navy gravel bike; olive hardtail | Ready |
| Gravel hero | /bikes/gravel/ | 16:9 | Navy gravel bike | Interim crop ready; native 16:9 wanted |
| Road hero | /bikes/road/ | 16:9 | White road bike | Daniel generating |
| Mountain hero | /bikes/mountain/ | 16:9 | Olive hardtail | Daniel generating |
| Full-suspension | /bikes/mountain/ and its quiz result | 3:2 | New | Missing |
| Quiz results: Gravel, Hardtail | /choose/result/... | 3:2 | Card photos | Ready |
| Quiz result: Road | /choose/result/... | 3:2 | Road bike on a winding redwood road | Missing; road card photo stands in |
| Quiz results: Endurance, Hybrid, City | /choose/result/... | 3:2 | New | Missing |
| Riding positions (3) | Quiz Q5 | square | One rider: upright, slightly forward, low | Missing; draw as SVG illustrations |
| Home hero | / | 16:9 | New | Missing |
| Social share image | site-wide | 1200×630 | Logo plus one bike photo | Missing |
| Fit diagrams (2) | /choose/fit/ | diagram | Saddle height; reach and stack | Missing; SVG |
| Buying-used close-ups (2) | /choose/used/ | 3:2 | Chain wear; frame inspection | Missing |
| Gears primer diagram | /gears/ | diagram | Reuse a calculator drawing | Missing |

**Photo rules.** Side view, bike facing right, leaning on something that suits the setting, BikesExplained logo on the down tube, generated at the slot's shape. Served as WebP with width, height, and alt text. A slot without art shows the placeholder component, never a wrong photo.

**Known flaw.** All three current photos show the front brake rotor on the chain side. Real disc bikes have it on the left. Acceptable for the prototype; fix before public launch.

### Rotating quotes

- **QUOTE-01.** One quote per page load in a quiet band above the footer, under a small label. No quotation marks, no attribution. It never changes while the page is open.
- **QUOTE-02.** Quotes live in `quotes.json` (38 today), each tagged: buying, gears, riding, safety, maintenance, mindset. Adding a quote needs no code change.
- **QUOTE-03.** Pages draw from matching tags: bike, choosing, and upgrade pages use buying and mindset; gears and calculator pages use gears and mindset; Ride Prep uses riding, maintenance, safety; Safety uses safety; Accessories uses maintenance, safety, mindset; Home and Resources use all.
- **QUOTE-04.** Not shown on quiz question screens, /design/, Privacy, Terms, or the Accessibility statement.
- **QUOTE-05.** Chosen in the browser, with no repeats in a visit where the browser allows it. Without JavaScript the first matching quote shows.
- **QUOTE-06.** Plain static text, readable contrast in both themes, hidden in print, no new outside requests.
- **QUOTE-07. Content rule.** Under 20 words. Cheeky is welcome; wrong safety or health advice is not. No brands, no real people's words, no em dashes. Target 60 or more.

## 9. Technical architecture, deployment, and testing

### How the site is built

| Area | Decision |
| --- | --- |
| Content site | Eleventy 3.1.7 (a static site generator) builds pages from shared templates. Input folder `content/`, output `_site/`. Menu and footer come from one data file. |
| Calculator | A browser app with a pure calculation engine and separate drawing code. Its files are copied into the build unchanged from `public/`; its source and tests live in `src/`. |
| Shared between them | Color tokens, font, logo files, theme script and saved theme key, glossary data, header markup. |
| Hosting | Cloudflare Pages, built from the GitHub repo `bike-gearing-app`. Build command `npm run build`. |
| Branches | Work on `preview`, which deploys to its own address. `main` deploys to bikesexplained.com. |
| Redirects | `_redirects` sends every /choose/result/\* path to the quiz page and every /calculator/\* path to the calculator, so refreshes and shared links work. |
| Security headers | `_headers` sets a Content Security Policy allowing only the site's own scripts, styles, fonts, and images, plus the standard protections. |
| Analytics | Cloudflare Web Analytics, when turned on. Its two hosts must then be added to the security policy. |
| Dependencies | As few as possible, exact versions pinned. No third-party scripts, fonts, or trackers. |
| Data | No accounts, no database, no stored answers. The browser keeps only the theme choice. |

### Working rules

- Claude Code proposes a plan and waits for approval before editing. It never pushes; Daniel reviews and pushes from GitHub Desktop.
- `CLAUDE.md` in the repo root holds these rules and the folder layout.
- `npm test` and `npm run build` pass before any task is called done.

### Tests the prototype must pass

| Test | Covers | Exists |
| --- | --- | --- |
| Quiz tests (15, including 7 personas) | Scoring, gates, result paths | Yes |
| Calculator engine tests | Formulas and test vectors in the calculator spec | Yes; confirm against v0.9 |
| Quote tests | Valid file, unique ids, allowed tags, no repeats | To write |
| Link check on the built site | Zero broken internal links | To add |
| Route check | Every menu path, every quiz result path, and all four calculator paths load directly and on refresh | To add |
| Layout check | No sideways scrolling at 320, 390, and 1280 px | Done for built pages; extend |
| Accessibility check | Automated scan with no violations, plus a keyboard pass through the quiz and calculator | Extend to new pages |
| Security policy check | No console policy errors; no requests to other origins | Extend to new pages |
| Real devices | iPhone Safari, Windows Chrome and Edge, one Android phone | Not done |
| Screen reader | One pass through the quiz and Explore a Gear | Not done |

### Success measures after launch

Quiz completion rate (views of /choose/result/\* divided by views of /choose/quiz/); which results are most common; visits to each calculator screen; movement from content pages into the calculator. Cloudflare keeps six months of data and undercounts readers with ad blockers, so export monthly and read trends, not totals.

## 10. Prototype milestone and prioritized checklist

### What "fully functional prototype" means

The prototype is done when all nine statements are true on the preview address:

1. Every menu item and every link on every page leads to a real page. Zero broken internal links.
2. Every section has a landing page and at least its core pages with real, short content. Depth can come later; dead ends cannot.
3. The quiz runs start to finish, and every result links only to pages that exist.
4. The calculator lives at /calculator/ under the site header, with all four screens working on direct visit and refresh.
5. Content pages link into the calculator, and the calculator links back.
6. One theme toggle works across the whole site.
7. Every image slot shows a correct photo or a labeled placeholder.
8. The quote band works.
9. All automated tests in section 9 pass, and the site has been checked on one phone and one desktop browser.

**Not required for the prototype:** final photos, the About page, all upgrade and resource pages at full depth, the chainring stepper, analytics, the screen reader pass, and the production cutover.

### How this revises the November 13 checklist

- **Added:** calculator integration, which the earlier list left out entirely, and the calculator spec merge.
- **Reordered:** the earlier list built sections to full depth one after another. This one gets every section to "thin but real" first, because a prototype is judged by whether everything works, not by how much one section says.
- **Moved down:** new photo generation beyond the heroes. Placeholders satisfy the prototype.
- **Kept:** repo cleanup first; the four broken links as the top content fix.

### P0: Foundation. Nothing else is safe to build until these are done.

- [ ] Confirm which folder is the Eleventy input, then delete the duplicate page templates from the other one \[Claude Code; deletion approved Nov 15, conditional on the folder it reports\]
- [ ] Report where the calculator is served today and whether Home, Privacy, and Terms were migrated \[Claude Code\]
- [ ] Decide the calculator address and the header layout \[done Nov 15: /calculator/, site header on top\]
- [ ] Add every source spec to the project \[done Nov 15\]
- [ ] Add a link checker and route check to `npm test` \[Claude Code\]

### P1: Make what exists whole. Removes every current dead end.

- [ ] Home page per ARCH-S05; migrate Privacy and Terms into the site templates \[Claude Code\]
- [ ] Move the calculator to /calculator/ with redirects; put the site header above it; one theme toggle \[Claude Code\]
- [ ] Build /bikes/road/ and /bikes/mountain/ \[Claude drafts copy, Claude Code builds\]
- [ ] Build /choose/fit/ and /choose/used/ \[Claude drafts copy, Claude Code builds\]
- [ ] Build the /choose/ landing page \[Claude Code\]
- [ ] Swap in the three bike photos and the gravel hero; add the image component \[Claude Code, prompt ready\]
- [ ] Add photos or placeholders to every quiz result \[Claude Code, prompt ready\]
- [ ] Add the quote band \[Claude Code, prompt ready\]
- [ ] Generate road and mountain 16:9 heroes \[Daniel\]

### P2: Every section thin but real. After this the menu is complete.

- [ ] Expandable entries on /bikes/ for the six other bike types (confirm whether built)
- [ ] Choose a Bike: What to consider; Test ride; After you buy
- [ ] /gears/ primer with links into the calculator (CALC-S04)
- [ ] Accessories: Helmets; Pedals; Dressing for the weather
- [ ] Upgrade: landing page plus Easier climbs and Comfort first, since they link to the calculator and the fit page
- [ ] Ride Prep: landing page with all four topics on one page for now
- [ ] Safety: landing page with all five topics on one page for now
- [ ] Resources: Glossary page, Useful links, Bike registration
- [ ] Footer: Independence statement, Accessibility statement
- [ ] Riding-position illustrations for quiz Q5 \[Claude draws\]
- [ ] Hide any menu item whose landing page is not ready (ARCH-S04)

### P3: Connect and correct the calculator.

- [x] Merge the two v0.8 editions into calculator spec v0.9, with site integration as SITE-001 to 004 \[done Nov 14\]
- [x] Answer decisions D1 to D8 and the five fork decisions \[accepted Nov 14\]
- [ ] Load the verified cassette catalog and the 31 corrected presets as data; remove the load-time overrides \[Claude Code\]
- [ ] Add the 1× chainring stepper (STEP-001 to 008) \[Claude Code\]
- [ ] Links out of the calculator and glossary links on its terms (SITE-002, SITE-003) \[Claude Code\]
- [ ] Quiz results in hilly areas link to Plan a Climb (QUIZ-05, SITE-001) \[Claude Code\]
- [ ] Two queued Gears Explained layout changes \[Claude Code\]
- [ ] Recheck the engine tests against the v0.9 fixtures \[Claude Code\]

### P4: Prototype sign-off.

- [ ] All section 9 automated tests pass on the preview build
- [ ] Check on an iPhone and one Windows browser; fix what breaks
- [ ] Walk the nine statements above and tick each one \[Daniel\]

### P5: After the prototype, before public launch.

- [ ] Remaining pages at full depth: Upgrade (5 more), Resources (FAQ, organizations, maintenance references, tools index), separate Ride Prep and Safety pages if wanted
- [ ] Remaining photos: full-suspension, endurance, hybrid, city, redwood road, home hero, social share image; fit diagrams and buying-used close-ups
- [ ] Regenerate bike photos with the front rotor on the correct side
- [ ] 1× chainring stepper in the calculator
- [x] About page
- [ ] Grow quotes to 60 or more
- [ ] Verify every external link and "Last reviewed" date
- [ ] Screen reader pass; Android and Safari checks; first-use usability session
- [ ] Security gate in the calculator spec (SEC-GATE); turn on analytics and update the security policy
- [ ] Production cutover: merge `preview` to `main`, check bikesexplained.com

## 11. Open decisions

### Site decisions

| # | Decision | Recommended | Needed by |
| --- | --- | --- | --- |
| S1 | Calculator address | Decided Nov 15: /calculator/, with redirects from any earlier address | P0 |
| S2 | Header on calculator pages | Decided: site header on top, calculator tabs as a second row, written into calculator spec v0.9 as NAV-001. | P0 |
| S3 | Ride Prep and Safety as one page each for the prototype | Yes; split later if the pages grow long | P2 |
| S4 | Label above each quote | "Trail wisdom" | P1 |
| S5 | Riding positions as illustrations, not photos | Illustrations | P2 |
| S6 | Full-suspension photo on the Mountain page | Yes, beside the comparison | P5 |
| S7 | Two-item brake and wheel check on the pre-ride checklist | Add it. This is a judgment call, not a sourced claim. | P2 |
| S8 | Hide unfinished sections from the menu, or wait | Hide (ARCH-S04) | P2 |
| S9 | Articles section at launch | No | P5 |

### Calculator decisions: all thirteen resolved

The thirteen calculator decisions were accepted on November 14 and are written into spec v0.9: the eight carried from the October 15 edition (stepper step size, baseline presets, the stepper rear-sprocket rule, triple chainrings, number of examples, verification standard, Campagnolo Ekar, and a 2× stepper), and the five created by the fork between the two v0.8 editions (gear numbering, default ride values, bike weight, the drawing model, and the setup chooser). Appendix B of v0.9 records each one with the cost of overruling it. Nothing calculator-side is open.

The site decisions above are the ones still open.

## 12. Source documents

| Document | Date | Role now | In the project |
| --- | --- | --- | --- |
| Site Design Specification v4.1 | Oct 23, 2026 | Detailed reference for section content, the quiz point table, resource links marked VERIFY, the FTC endorsement analysis, and the reasoning behind each decision. | Yes |
| Calculator specification v0.9 | Nov 14, 2026 | The single calculator authority: formulas, wording, tests, cassette catalog, presets, stepper, and site integration. Merges both v0.8 editions and resolves all thirteen decisions. | Yes |
| Calculator specification v0.8, October 14 edition | Oct 14, 2026 | Superseded by v0.9. Historical record of the four-screen app shell, themes, and the drawing rewrite. | Yes |
| Calculator specification v0.8, October 15 edition | Oct 15, 2026 | Superseded by v0.9. Historical record of the cassette catalog, the presets, and the stepper. | Yes |
| Site Spec Update and Completion Checklist | Nov 13, 2026 | Superseded by this document | Artifact |
| quotes.json | Nov 13, 2026 | The 38 tagged quotes | Yes |
| Site Design v1; Product Specification v0.1; calculator spec v0.7; prototype v0.7 | Sept to Oct 2026 | Historical. Safe to remove from the project to avoid confusion. | Yes |

**Limits of this document.** Build status comes from records dated October 23 and 30 and from one file search on November 13, not from reading the repo. Anything marked "Confirm" should be checked by Claude Code against the repo as the first P0 task. Every source document has now been read directly. Section 5.5 was corrected against v4.1 on November 15, after this spec first carried proposed topics for three upgrade pages.
