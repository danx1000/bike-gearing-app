# BikesExplained calculator specification: v0.12 changes

December 26, 2026 | Applies to v0.11 (December 19, 2026)

v0.11 stays in force except where this document changes it. Where they differ, this document wins. The first build step folds these changes into a complete v0.12 file in `docs/`; after that, the complete file is the authority and this one is history.

**Why.** Early user feedback says "Compare two setups" is confusing. The live page led with "27% easier", then showed a table of two deliberately matched gears that looked almost identical, and it sent users to another task to change the ride. Daniel also decided that RPM (revolutions per minute) should not lead any task, because few riders know their cadence. Both are product decisions, not measured findings.

**Amended December 26, 2026.** Daniel approved the build plan with six changes, folded in below: no "I" in calculator text (CMP-V10, CLIMB-V02), a preset from another category brings its own wheel/tire to Your bike too (SETUP-006), Explore's rear chips run easier to harder (EXP-V03), part-change names (CMP-V05), and the sequence status line's place (CMP-V03).

**What does not change.** No formula, threshold, preset, first-load default, or existing numeric fixture. The one changed default is the wheel/tire choice after picking a preset for Your bike (SETUP-006, Section 4). Cadence is still calculated, because the climb verdict (CALC-I09) needs it.

**Visual reference.** `Compare Option A reference.html`, approved by Daniel December 26, 2026. The text and rules here win over the reference if they differ. The reference has five sample bikes; the site uses its full preset list.

# 1 Compare two setups

These requirements replace FUNC-014, CMP-S01, CMP-S03, CMP-S04, and CMP-D01 to CMP-D05 on this screen.

**CMP-V01 Page order.** H1 "Compare two setups", then "See how another bike or a gearing change stacks up against yours." Input column: "Your bike" card, then "Compare with" card. Results column: headline, gear chart, table. Below both, full width: "Compare one gear at a time" (collapsed), "View all gears compared" (collapsed, CMP-S02 unchanged), Next row. LAYOUT-001 widths and sticky rules still apply.

**CMP-V02 No bike bar here.** The Your bike bar (BIKE-001) is not shown on this screen, because the "Your bike" card does its job. It stays on every other screen.

**CMP-V03 "Your bike" card.** Holds the Current Setup preset dropdown labeled "Bike or gearing", the line "Shared with the other tabs.", Edit, "Help me identify my gearing" (collapsed; it opens with the SETUP-003 sequence status line, for example "Verified sequence (…); confirm your components."), and "Wheels and tires" (collapsed; SETUP-004 to SETUP-006). It changes the same shared Current Setup as the bar on other screens (STATE-012). Any change here sets labelOrigin to user (LABEL-002). When SETUP-005 needs a wheel/tire choice, "Wheels and tires" opens by itself.

**CMP-V04 "Compare with" card.** The same controls for Comparison Setup, plus "Copy my bike" beside Edit. "Copy my bike" is the MATCH-003 action and replaces the label "Start from {label}". Each Edit, help, and wheels control has an accessible name that says which bike it belongs to.

**CMP-V05 Names.** On this screen Current Setup is always "Your bike", even while labelOrigin is example. Comparison Setup is {name}: its category and count, for example "Mountain 1×12" or "Custom 2×11". One exception: when it has the same wheel/tire (and measured circumference) as Your bike, is the same category or Custom, and differs only in the chainrings or only in the cassette, {name} is that part plus "version": "46/30 version", "32T version", or "11–34 version". Never show "Comparison Setup". Use {name} in headers, never the full gearing description.

**CMP-V06 Headline.** Heading "On the {name}". Headline from CALC-C01: "{p}% easier" or "{p}% harder", or "The same", followed by "in the easiest gear". Then one sentence, using CALC-C01 (p) and CALC-C02 (q):

| p (easiest gear) | q (hardest gear) | Sentence |
| --- | --- | --- |
| Easier | Lower | Climbing gets easier. The trade: the hardest gear is {q}% easier too, so you spin out sooner going fast. |
| Easier | Same | Climbing gets easier, and you keep the same hardest gear. |
| Easier | Higher | You gain at both ends: an easier gear for hills and a harder one for speed. |
| Harder | Higher | Climbing gets harder. In return, the hardest gear is {q}% harder, for more speed. |
| Harder | Same | Climbing gets harder, and the hardest gear stays the same. The steps between gears change instead. |
| Harder | Lower | Climbing gets harder, and the top end drops too. |
| Same | Higher | Climbing stays the same. The hardest gear is {q}% harder, for more speed. |
| Same | Lower | Climbing stays the same. The hardest gear is {q}% easier, so you spin out sooner. |
| Same | Same | The easiest and hardest gears don't change. |

"Same" follows CALC-N04. This table replaces EXPL-009.

**CMP-V07 Gear chart, "Every gear, side by side".** Always visible, never collapsed; it replaces "Compare effective gear ranges". Two rows, "Your bike" and {name}. Each gear combination is one vertical tick on a shared logarithmic scale of distance per pedal turn, from 0.93 × the smaller minimum to 1.07 × the larger maximum, over a band spanning that bike's range. Ends are labeled "← Easier" and "Harder →".

- Comparison ticks easier than Your bike's easiest gear, or harder than its hardest, use brand orange. A difference of 0.05% or less does not count. All other ticks use the secondary text color.
- Below the chart, one line with an orange key mark: "{n} gears easier than anything on your bike.", "{n} gears harder than anything on your bike.", or "{n} gears easier and {m} gears harder than anything on your bike." Use "gear" when a count is 1. If there are none, drop the key mark and say "No gear here goes beyond what your bike already has."
- Each row has role="img" and an accessible name with the bike and its easiest and hardest ratios. The line of text carries the meaning, so nothing depends on color.

**CMP-V08 Table, "The whole bike, in numbers".** Two rows only. Column headers: blank, "Your bike" with its SETUP-001 compact form, {name} with its compact form, and "{name} is…".

| Row | Line under the label | Each bike's cell | "{name} is…" cell |
| --- | --- | --- | --- |
| Up the hill | Lower gear ratios make climbs easier. | Minimum ratio, with "Easiest gear ratio" below | CALC-C01 as "{p}% easier", "{p}% harder", or "the same", with "in its easiest gear" below |
| Going fast | Higher gear ratios give you more speed. | Maximum ratio, with "Hardest gear ratio" below | CALC-C02 as "{q}% faster", "{q}% slower", or "the same", with "in its hardest gear" below |

Ratios show 2 decimals. The last column is bold. "Faster" and "slower" mean speed at the same pedaling pace. There is no Gear range, distance, cadence, speed, or power row. Below 600 CSS px each row becomes a card with the same content, "Your bike" first.

**CMP-V09 Wheel size note.** Percentages always use development (CALC-C01, CALC-C02), so they include wheel size and can differ from the ratios alone. When the two circumferences differ by more than 0.5%, show below the table:

- Same rim diameter, different tire widths, neither circumference measured: "Percentages include wheel size. With its {wider or narrower} tires, the {name}'s wheels are {taller or shorter} ({B height} vs {A height}), so each gear is about {w}% {harder or easier} than its ratio suggests."
- Every other case: "Percentages include wheel size. The {name}'s wheels are {taller or shorter} ({B height} vs {A height}), so each gear is about {w}% {harder or easier} than its ratio suggests."

Height is CALC-W01, or CALC-W03 when measured: 0.1 in, or whole mm in Metric. {w} is abs(100 × (circumference B / circumference A − 1)), rounded to a whole percent. Round it, never truncate it.

**CMP-V10 "Compare one gear at a time".** Collapsed initially. It opens with "Pick a gear on your bike to see the closest match on the other one." It has gear chips for Your bike only, ordered easier to harder as in EXP-005, and changes the shared selected gear. The comparison gear is always the closest match (MATCH-001), so there is no second gear picker, "Match gear" button, or match badge on this screen. Show both GEAR-004 identifiers with their ratios, never RPM. For a 1× bike, hide the front row. Then one message, from the unrounded development difference:

- Within 5%: "These feel nearly identical. That's expected, because this is the closest match. Look at the easiest and hardest gears to see the real difference."
- Otherwise: "This is the closest gear there is, and it's still {d}% {harder or easier}."
- When CMP-V09 shows its note, add: "The ratios don't line up exactly because the wheels are different sizes."

**CMP-V11 No ride inputs.** This screen has no speed, cadence, grade, weight, or power, and no TASK-004 summary line, because none of them changes its results. RIDE-008 has no control. Its value is kept so older links still load.

**CMP-V12 Default.** The first-visit comparison stays Road against Mountain, as today.

# 2 Make climbing easier: the verdict leads

**CLIMB-V01** On the {label} card, the headline is the CALC-I09 verdict in words ("Low enough", "Workable", or "Too hard") with its icon, at the headline size. The next line reads "on a {grade}% climb at {an easy, a steady, a hard} effort" (or "at {W} W"). This replaces the RPM headline, the "Target {n} RPM" text, and the EXPL-013 sentence.

**CLIMB-V02** RPM appears in only two places: a collapsed "How this was worked out" on the {label} card, and the cadence columns of the full table (CLIMB-007). The disclosure reads: "In your easiest gear you'd pedal at about {n} RPM. RPM is how many times the pedals go around in a minute. {target} RPM or more counts as low enough, 50 up to {target} as workable, and anything under 50 as too hard." Target cadence stays under "More options".

**CLIMB-V03** Alternative cards keep the verdict, recommended gear, and easier gears left, drop "at about {n} RPM", and add the easiest gear ratio against {label}'s, for example "Easiest gear ratio 0.83, 12% easier than now".

**CLIMB-V04** EXPL-008 becomes: "None of these changes makes this climb low enough. Bigger rear sprockets, smaller chainrings, or an easier effort would help."

**CLIMB-V05** "Compare side by side" (CLIMB-006) opens Compare with that candidate in "Compare with". There is no compare mode to set.

# 3 Explore my gears: gear ratio leads

**EXP-V01** The headline is the gear ratio, with "One pedal turn turns the wheel {ratio} times." below it. After a shift, add "{p}% easier than the last gear" or "{p}% harder than the last gear" from the change in ratio; 1% or less reads "Nearly the same as the last gear".

**EXP-V02** Distance per pedal turn, speed, and cadence are secondary results. Cadence keeps its CAD-001 to CAD-004 guidance. The lesson line, drawing, speed or cadence input, grade, and power are unchanged.

**EXP-V03** The rear chips run from the largest sprocket to the smallest, left to right, with "Easier" at the start of the row and "Harder" at the end, as on Compare. The shift buttons stay. The rest of EXP-005 is not built yet.

# 4 Changes to shared rules

| v0.11 requirement | Change |
| --- | --- |
| LAYOUT-003, THEME-006, TASK-005 | The headline may be a word or a ratio. Delete "Gear ratio ... never the headline". Still one headline per task |
| LAYOUT-002 result strip | Climb: "{verdict} · {grade}% climb, {effort} effort". Compare: "{name}: {p}% easier in the easiest gear" (or harder, or "same easiest gear"). Explore: "Gear ratio {ratio}" |
| BIKE-001, BIKE-002 | Exception for Compare (CMP-V02, CMP-V03) |
| LABEL-001, LABEL-003 | Compare uses "Your bike" and {name} (CMP-V05) |
| SETUP-006 | Choosing a preset for Your bike from a different category uses that bike's typical wheel/tire, as Comparison Setup already does. The same category keeps the current wheel/tire. Applies on every screen; the SETUP-005 choice to switch back stays |
| INPUT-006, INPUT-007 | No weights on Compare. Unchanged on Climb and in Advanced Settings |
| STEP-001 | No chainring stepper on Compare; use Edit |
| LAYOUT-004, LAYOUT-005 | Still apply to Explore. Compare meets both by having no ride inputs |
| CMP-M01 to CMP-M05, STATE-017, CALC-G10, CMP-D05 | Retired before being built. Older links that carry compareMode load, and the field is ignored |
| D-11.2, D-11.7 | Closed: no compare modes |
| D-11.6 | Reversed: ratio leads Explore |

# 5 Verification

J1 to J3 values still hold. Displayed results with Your bike at the Road baseline (50/34, 11–36, 28-622):

| ID | Compare with | Easiest ratios | Up the hill | Hardest ratios | Going fast | Wheel note |
| --- | --- | --- | --- | --- | --- | --- |
| K1 | Mountain 1×12 (32, 10–51, 61-622) | 0.94 / 0.63 | 27% easier | 4.55 / 3.20 | 23% slower | Wider tires, taller, 29.3 in vs 26.7 in, about 10% harder |
| K2 | Road 2×12 (50/34, 11–34, 28-622) | 0.94 / 1.00 | 5.9% harder | 4.55 / 4.55 | the same | None |
| K3 | Gravel 2×10 (46/30, 11–34, 40-622) | 0.94 / 0.88 | 3.3% easier | 4.55 / 4.18 | 4.7% slower | Wider tires, taller, 27.6 in vs 26.7 in, about 4% harder |
| K4 | Mountain 2×10 (36/22, 11–36, 57-584) | 0.94 / 0.61 | 33% easier | 4.55 / 3.27 | 26% slower | Different rims, so no tire wording: taller, 27.5 in vs 26.7 in, about 3% harder |
| K5 | Copy my bike | 0.94 / 0.94 | the same | 4.55 / 4.55 | the same | None |

| Test | Scenario | Expected |
| --- | --- | --- |
| AT-099 | Run K1 to K5 | Table, headline, sentence, and note exactly as specified |
| AT-100 | Search the Compare screen, visible and accessible text | No RPM, watts, weight, grade, "Comparison Setup", "Difference", or "Gear range" |
| AT-101 | Swap K1: Your bike Mountain, compare with Road, using the two dropdowns alone | 37% harder and 29% faster; narrower tires, shorter wheels, about 9% easier |
| AT-102 | Change Your bike on Compare, then open Climb and Explore | Same bike and label "Your Bike" there; the bike bar is present there and absent on Compare |
| AT-103 | Gear chart on K1 and K5 | K1: 3 orange ticks and "3 gears easier than anything on your bike." K5: none, with the no-gear line |
| AT-104 | Compare one gear at a time, K1, 34 × 28 | Gear 5 · 32 × 28; ratios 1.21 and 1.14; nearly identical message plus the wheel-size line |
| AT-105 | Fresh load of Climb | Headline "Workable"; no RPM until "How this was worked out" or the full table is opened |
| AT-106 | Fresh load of Explore, then tap 24T | Headline 1.21, then 1.42 with "17% harder than the last gear"; 1.42 shows in the headline or the strip |
| AT-108 | On Climb, use Compare side by side for a chainring change and for a cassette change (with a test-supplied fit group, because no catalog cassette has one yet); then compare bikes with other wheels or both parts changed | {name} is "46/30 version" and "11–44 version" ("30T version" on a 1× bike); otherwise category and count |
| AT-109 | Rear chips on Explore | Largest to smallest with "Easier" and "Harder" at the ends; shift buttons present |
| AT-107 | Keyboard, screen reader, and 320, 390, 768, 1280, and 1440 CSS px | Existing A11Y and RESP rules pass; no page-level horizontal scroll |

Amend AT-032, AT-034, AT-062, AT-063, AT-078, AT-079, and AT-086 to AT-092 to match. Retire AT-095 and AT-096. The complete v0.12 file also amends tests and requirements this document did not name but would contradict; its Appendix A.7 lists them. Limit AT-037 to AT-040, AT-044, AT-050, AT-093, and AT-097 to the controls that still exist.

# 6 Open decisions

- **D-12.1** Whether "Compare two setups" should become "Compare my bike". This document keeps the current name.
- **D-12.2** Whether removing the bike bar from Compare alone feels inconsistent. Watch for it in USABILITY-001: ask someone to change their bike on Compare, then find it again on Climb.
