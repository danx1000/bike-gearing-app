BikesExplained Phase 1 Specification · v0.12 · December 26, 2026

**BikesExplained Phase 1 Calculation and Functional Specification**

Version 0.12 | December 26, 2026 | Consolidated implementation contract

This specification defines the BikesExplained gearing application for riders learning how gears work and comparing their current bike with possible changes. It connects gear ratio to distance per pedal turn, then to cadence, speed, and estimated power under selected ride conditions, and shows the drivetrain mechanics that produce those numbers. It is intended for product design, implementation, and acceptance testing.

Sections 1 through 11 contain the complete active specification. Every requirement has one authoritative definition. Acceptance tests reference those definitions without creating additional behavior. Appendix A records revision history, the change registers, and retired identifiers. Appendix B records the thirteen decisions resolved in v0.9. Appendix C records the decisions applied and left open in v0.10. Appendix D records the decisions applied and left open in v0.11, and Appendix E those of v0.12. No appendix has implementation authority.

**What v0.12 changes.** This edition replaces v0.11 in full. Early user feedback says "Compare two setups" is confusing: the live page led with "27% easier", then showed a table of two deliberately matched gears that looked almost identical, and it sent users to another task to change the ride. Daniel also decided that RPM (revolutions per minute) should not lead any task, because few riders know their cadence. Both are product decisions, not measured findings. No formula, preset, or first-load default changes. One threshold does, after the preview review: "Low enough" now starts 3 RPM below the target cadence (CALC-I09), which changes fixture CL1. Cadence is still calculated, because the climb verdict (CALC-I09) needs it.

- **Compare two setups (Section 6.6, CMP-V01 to CMP-V12).** One page with no modes and no ride inputs: "Your bike" and "Compare with" cards, a headline sentence, a chart of every gear, a two-row table, and one gear at a time behind a disclosure.
- **Make climbing easier (Section 6.8, CLIMB-V01 to CLIMB-V05).** The verdict in words is the headline. RPM moves into "How this was worked out" and the full table.
- **Explore my gears (Section 6.5, EXP-V01 to EXP-V03).** The gear ratio is the headline, and the rear chips run easier to harder.
- **Wheel choice (SETUP-006).** A preset from another category brings its own wheel/tire to the rider's bike too, as it already did for the comparison bike.
- **Build phases (ARCH-002).** The **[P1]** and **[P2]** tags are kept from v0.11. Phase 1 is built. Phase 2 is not, apart from what v0.12 builds or retires.

Appendix A.7 lists every changed requirement, and A.8 those from the preview review. `Bike_Gearing_Specification_v0.12_Changes.md`, the approved change list this edition was built from, is history.

# 1 Scope and mode conventions

**SCOPE-001 [ALL]** Phase 1 is the BikesExplained gearing application. It provides, in one app shell, a start screen with a task picker (TASK-001), three task screens (Plan a Climb, Compare Bikes, and Explore Gears), and the Gears Explained lesson (Section 6.4). It is a browser-first educational application for derailleur bicycles, with a shared calculation engine and shared drivetrain drawings. It is one part of the BikesExplained site and is served under the base path in NAV-002. Prototype review does not establish completion of the full application or release gates.

**SCOPE-002 [ALL]** The model describes steady riding. It does not estimate a rider's fitness, sustainable duration, acceleration, fatigue, standing versus seated climbing, or transient shifting losses. Power warnings in Section 7.1 and effort levels (RIDE-009) are generic teaching guidance, not an assessment of a particular rider. Calories, wind controls, drafting, mechanical compatibility checking, and a comprehensive bike catalog are outside Phase 1.

Tags identify the active input, not the visible screen. Every requirement and test carries a tag. ALL applies to every workflow. SPEED and CADENCE apply to Gears Explained and Explore Gears; Compare Bikes has no operating input (CMP-V11). CLIMB applies only to Plan a Climb. A combined tag applies to each listed mode. Build-phase tags **[P1]** and **[P2]** are separate from mode tags and are defined in ARCH-002.

| **Tag** | **User controls** | **Calculated operating value** |
| --- | --- | --- |
| SPEED | Desired speed and selected gear | Cadence for each selected gear |
| CADENCE | Cadence and selected gear | Speed for each selected gear |
| CLIMB | Climbing effort or power target, and target climbing cadence | Climbing speed, required development, a verdict for the user's bike, and alternative setups |

**SCOPE-003 [ALL]** Numerical definitions in this edition govern mockups and implementations. Changes to formulas, thresholds, or behavior require an intentional specification revision. Configurable teaching thresholds, including the power warning tiers, effort levels, and climb verdict bands, are product conventions, not physiological limits or industry standards.

**SCOPE-004 [ALL]** The default ride assumes a rider exploring gearing that makes climbing easier (RIDE-002, RIDE-007, TASK-001 task order). This is a product emphasis, not a restriction: every ride input keeps its full range.

# 2 Inputs and defaults

## 2.1 Setup inputs

| **ID and mode** | **Input** | **Default** | **Valid committed value** |
| --- | --- | --- | --- |
| CFG-001 [ALL] | Front chainrings | 50 and 34 teeth | One or two unique integers, 20–60 teeth; a single ring may also be changed with the 1× chainring stepper (STEP-001) within the same bounds |
| CFG-002 [ALL] | Rear cassette | Road sequence in Section 3 | 5–13 unique integers, 9–60 teeth; every count from 5 through 13 is supported on every screen (CAT-004) |
| CFG-003 [ALL] | Wheel and tire | ISO 28-622 | Supported ISO preset, or custom width 10–150 mm and bead seat diameter 100–800 mm; finite positive dimensions |
| CFG-004 [ALL] | Measured circumference | None | Optional 0.5–4.0 m; overrides the tire estimate |

## 2.2 Ride inputs

Ranges are inclusive. Imperial defaults define the same physical values in Metric. Increment values specify step buttons and slider interactions; valid typed decimal values and inherited full-precision values need not align with a step grid.

| **ID and mode** | **Input and default** | **Numeric range and step** | **Slider** |
| --- | --- | --- | --- |
| RIDE-007 [SPEED] | Desired speed; 7 mph exactly (3.12928 m/s; displays 11.3 km/h) **[D-F2]** | 0–60 mph, equivalent to 0–96.56064 km/h; step 0.1 in active speed unit | Same physical range; step 0.5 in active speed unit, with exact endpoints reachable |
| RIDE-001 [CADENCE] | Cadence; inherited from Current Setup on mode entry | 30–130 RPM; step 1 | 30–130 RPM; step 1 |
| RIDE-002 [ALL] | Road gradient; 5% **[D-F2]** | SPEED/CADENCE: −10% to +20%; CLIMB: 0% to +20%; step 0.5 percentage point | Same as numeric range and step |
| RIDE-003 [ALL] | Rider weight; 175 lb | 80–350 lb, equivalent Metric bounds; step 1 lb or 0.1 kg | Not required |
| RIDE-004 [ALL] | Bike weight (Current Setup); 22 lb **[D-F3]** | 10–80 lb, equivalent Metric bounds; step 1 lb or 0.1 kg | Not required |
| RIDE-008 [SPEED, CADENCE] | Comparison bike weight; copied from RIDE-004 when Comparison Setup is first created **[D-F3]**. No control since v0.12 (CMP-V11); kept so older links load | Same as RIDE-004 | Not required |
| RIDE-009 [CLIMB] | Climbing effort; Steady **[D-10.2]** | Easy, Steady, Hard, or Enter watts (RIDE-005) | Not applicable |
| RIDE-005 [CLIMB] | Climbing power target, used only when RIDE-009 is Enter watts; 180 W example | 50–500 W; step 1 W | Not required |
| RIDE-006 [CLIMB] | Target climbing cadence; 75 RPM | 60–90 RPM; step 1 RPM | Not required |

**INPUT-001 [SPEED, CADENCE]** Only the active ride input is editable. RIDE-001 has no independent startup or reset value; it is initialized by FUNC-015. Calculated speed and cadence are outputs and may exceed the corresponding editable range. Input bounds never clamp a calculated result. The speed maximum is an exploration bound, not a safe-speed recommendation.

**INPUT-002 [CLIMB]** RIDE-009 is a four-option radio group labeled "How hard do you want to work on the climb?" Its options describe the effort, never the rider: **[D-10.2]**

| **Option** | **Watts per kilogram of rider (CALC-I00)** | **Description shown** |
| --- | --- | --- |
| Easy | 1.0 | Comfortable. You could chat the whole way up. |
| Steady | 1.4 | Working, but you could keep it up for a long climb. |
| Hard | 1.9 | Tough. Hard to keep up for more than a few minutes. |
| Enter watts | RIDE-005 | For riders who know their power. |

When Enter watts is selected, label RIDE-005 "Power you want to use on a sustained climb." Identify 180 W as an example, never an estimate of capability, FTP (functional threshold power), threshold, or 20-minute power. RIDE-006 sits under "More options", collapsed initially, and is a planning preference, not an optimal cadence prescription. An optional target-relative comparison in ordinary screens uses the selected climbing power only when the user has explicitly enabled that context; it does not affect the forward calculation.

**INPUT-006 [ALL]** RIDE-008 has no control and is shown nowhere (CMP-V11). Its value is kept in state and in links (FUNC-011), and "Copy my bike" (MATCH-003) copies RIDE-004 into it. No weight appears in Compare Bikes.

**INPUT-007 [ALL] [P1]** Rider weight (RIDE-003) and bike weight (RIDE-004) are not in the Your bike bar (BIKE-001). They are edited in two places, which change the same shared state (STATE-005, STATE-012): on Plan a Climb, as two fields in the input column directly below the effort group (CLIMB-004); and on every task, in the Advanced Settings dialog (INPUT-003) under a "Rider and bike" heading placed before the physics fields. On Explore Gears the TASK-004 summary line names both weights, for example "Rider 175 lb · Bike 22 lb · Sea level · Typical road · Change". Weights affect power and the climbing solution only, never gearing, so no task without power needs them in view.

## 2.3 Advanced inputs

| **ID and mode** | **Input** | **Canonical default** | **Valid range** |
| --- | --- | --- | --- |
| ADV-001 [ALL] | Drag area CdA | 0.40 m² | 0.15–0.80 m² |
| ADV-002 [ALL] | Rolling resistance coefficient Crr | 0.005 | 0.0015–0.020 |
| ADV-003 [ALL] | Air density | 1.225 kg/m³ | 0.90–1.35 kg/m³ |
| ADV-004 [ALL] | Drivetrain efficiency | 0.97 | 0.85–1.00 |

**INPUT-003 [ALL]** Keep Advanced Settings collapsed initially, behind the one-line summary in TASK-004. Show descriptive help before expert numeric fields. Allow extra decimal precision in expert entry. All presets use the same physics assumptions until the user changes them; category alone never changes resistance or riding position. The Physics headwindMps field is fixed at zero in Phase 1. Advanced Settings is one native <dialog> element, opened modally from the "Change" action on any task's summary line (TASK-004): focus moves into it and stays there while it is open, Escape or its Close button closes it, and focus returns to the "Change" action that opened it. Every summary line updates when it closes. **[P1]** The dialog opens with the "Rider and bike" fields (INPUT-007), then the physics fields. Below 600 CSS px wide it fills the viewport.

**UNIT-001 [ALL]** Store and calculate in full-precision SI units. Convert only at input and display boundaries using 1 ft = 0.3048 m, 1 lb = 0.45359237 kg, and 1 mph = 0.44704 m/s. Imperial is the initial unit system. Conversion, focus, unchanged blur, and opening a panel do not commit rounded displays back to state. A real valid edit converts once. Block unit switching while an invalid draft exists and identify the field requiring correction.

**UNIT-002 [ALL]** Density uses kg/m³ in Metric and lb/ft³ in Imperial, meaning pounds of mass. Multiply kg/m³ by 0.3048³ / 0.45359237 for lb/ft³. Drag area uses m² or ft²; divide m² by 0.09290304 for ft². Convert validation bounds without changing the physical range. Show enough precision in boundary errors to make valid endpoint entry possible. Crr and efficiency are dimensionless.

**INPUT-004 [ALL]** Air density offers the elevation presets below and Custom density. Preset selection updates density and power. Direct density editing selects Custom density; selecting Custom initially preserves the value and focuses its field. Changing units or screens preserves the preset identifier and canonical density. For exact computation, convert geometric elevation h in metres to geopotential height H = 6356766h / (6356766 + h). Then rho = 1.225 × (1 − 0.0065H / 288.15)^(9.80665 / (287.05287 × 0.0065) − 1). The table is rounded verification data.

| **Elevation label Imperial** | **Metric label** | **Density kg/m³** | **Density lb/ft³ display** |
| --- | --- | --- | --- |
| Sea level | Sea level | 1.225000 | 0.0765 |
| 3,000 ft | 914 m | 1.121033 | 0.0700 |
| 5,000 ft | 1,524 m | 1.055585 | 0.0659 |
| 10,000 ft | 3,048 m | 0.904773 | 0.0565 |

**INPUT-005 [ALL]** Elevation help reads: "Estimated from elevation using standard dry-air conditions. Actual air density varies with temperature, air pressure, and humidity. Use Custom density if you have a better estimate." These are model estimates with a sea-level temperature of 59°F and decreasing temperature with altitude, not measured local conditions or annual averages. Use the exact foot-to-metre conversions for preset calculations, not the rounded Metric labels.

# 3 Setup identification and selection

## 3.1 Baseline presets

**PRESET-001 [ALL]** Supply these four baseline example setups with complete editable rear sequences. Each is representative of a category, not a claim about a named bicycle, even where its sequence matches a production cassette (CAT-001). Additional examples are defined in PRESET-002 and follow the same validation and labeling rules. Every baseline stays within CFG-001 (one or two chainrings); three-chainring examples are not offered in Phase 1 on any screen, including Gears Explained.

**[D-D2]** All four baselines carry verified sequences. See Appendix B, D2.

| **Setup ID** | **Setup** | **Front teeth** | **Rear sprocket teeth** | **ISO tire** | **Sequence status** |
| --- | --- | --- | --- | --- | --- |
| road-2x12-5034-hg710 | Road · 2×12 | 50/34 | 11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 36 | 28-622 | Verified: shimano_hg710_12_11_36 |
| gravel-2x10-4630-hg500 | Gravel · 2×10 | 46/30 | 11, 13, 15, 17, 19, 21, 23, 26, 30, 34 | 40-622 | Verified: shimano_hg500_10_11_34 |
| gravel-1x12-40-apex | Gravel · 1×12 | 40 | 11, 12, 13, 15, 17, 19, 21, 24, 28, 32, 38, 44 | 40-622 | Verified: sram_pg1231_12_11_44 |
| mtb-1x12-32-1051 | Mountain · 1×12 | 32 | 10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51 | 61-622 | Verified: shimano_m8100_12_10_51 |

**SETUP-001 [ALL]** Use a short category/count label such as "Gravel · 2×10" and detail "Front: 46/30 teeth · Rear: 11–34 teeth." A single-line picker may combine them. Display front counts descending and rear endpoints ascending; do not separate them with a plus sign. Explain that 2×10 means two front chainrings and ten rear sprockets and T means teeth; likewise 1×13 means one chainring and thirteen rear sprockets. It does not promise twenty distinct or equally usable ratios. Keep labels distinct from stable setup identifiers. **[P1]** The compact form used by the bike chip (BIKE-003) and by collapsed cards is "{front}/{front} · {rear min}–{rear max}" for 2× and "{front}T · {rear min}–{rear max}" for 1×, for example "50/34 · 11–36" and "40T · 11–44". The long sequence status line (for example "Verified sequence (Shimano CS-HG710-12 11–36); confirm your components") appears only inside an expanded setup control group (on the two Compare Bikes cards, inside "Help me identify my gearing") or the Edit dialog, never on a collapsed chip or card.

**SETUP-002 [ALL]** The rider's bike (Current Setup) is chosen in the Your bike bar (BIKE-001) or, in Compare Bikes, on the "Your bike" card (CMP-V03), and the Comparison Setup on the "Compare with" card (CMP-V04). Each place has one setup control group: a standard dropdown preset picker grouped by category (PRESET-003), with Edit beside it; then the wheel/tire line (SETUP-005, SETUP-006); then "Help me identify my gearing"; and, on the "Compare with" card only, "Copy my bike" (MATCH-003). On the two Compare Bikes cards the wheel/tire line sits inside a "Wheels and tires" disclosure. There is no setup chooser dialog and no "I'm exploring options" / "I know my gearing" toggle. Choosing a preset loads it at once. Focus stays on the dropdown, and one polite announcement states what loaded, for example "Loaded Gravel · 1×12 · Front 40 · Rear 11–44" (A11Y-003). After a preset replaces a custom setup, the dropdown keeps that custom setup as a "Custom · …" option until it is chosen again or the calculator is reset, so a wrong choice can be undone. "Help me identify my gearing" maps manufacturer fields Crank, Crankset, and Chainrings to front teeth, and Cassette or Rear Cogs to the rear sequence, carries the SETUP-007 paragraph for SRAM 10–52 cassettes, and also appears in the Edit dialog (SETUP-008). A preset is not proof of what is installed. No "Find a setup" link appears anywhere.

**SETUP-003 [ALL]** Endpoints and rear count do not identify intermediate sprockets. Retain the full sequence and mark it representative or verified, including source and component model when verified. Where sequences are ambiguous, offer identified cassette models already available or manual full-sequence entry. Do not invent an exact match or fetch unverified remote specifications. Full-sequence editing remains available through Edit without dominating the setup control group (SETUP-002).

**SETUP-004 [ALL]** Show tire size and whether circumference is estimated or measured. A tire or wheel change clears a prior measured override unless the user explicitly confirms it still applies; unrelated component edits preserve it. Missing wheel information follows ERR-004. A future bike catalog must distinguish brand, model, year, trim, market, and modifications; it is deferred.

**SETUP-005 [ALL]** When a preset loads whose typical wheel/tire differs from the current one, the wheel/tire line in that setup control group (SETUP-002) becomes a required two-option radio group that always has a selection, so no confirmation click is needed. Switching options applies at once and keeps the selected tooth pair. The radio group stays until that setup changes again: **[D-F5]**

- For Current Setup, on every screen: "Keep the previous wheel/tire: [size]", for example "Keep the previous wheel/tire: 700×28c (ISO 28-622)". On the "Compare with" card: "Keep the wheel/tire from your bike: [size]" (CMP-V05). [size] is Current Setup's tire label from SETUP-004, before the change when the preset loads into Current Setup. This option offers Current Setup's wheel/tire on both cards.

- "Use this bike's typical wheel/tire: [size]", where [size] is the preset's tire.

Use a colon before the size, never nested parentheses.

**SETUP-006 [ALL]** Default the SETUP-005 choice as follows. Loading a preset into either setup: keep Current Setup's wheel/tire when the preset category matches Current Setup's category (for a preset loaded into Current Setup, its category before the change), otherwise use the preset's typical wheel/tire. The rule is the same on every screen, and the SETUP-005 choice to switch back stays. When both sizes are identical, and whenever no preset has just loaded, the wheel/tire line is one line stating the size, with no radio group. Keeping a wheel also keeps any measured circumference under SETUP-004. Help text explains that a larger wheel travels farther per pedal turn, so using the wrong size misstates distance, speed, and cadence.

**SETUP-007 [ALL]** Every SRAM 10–52 option names its cassette under the PRESET-003 rule, for example "Mountain · 1×12 · Front 32 · Rear 10–52 · XG-1275" and "Mountain · 1×12 · Front 30 · Rear 10–52 · T-Type". "Help me identify my gearing" includes this paragraph, word for word, with the first sentence bold:

> **Got a SRAM 10-52 cassette?** There are two kinds. Count the teeth on the second-largest sprocket: 44 means Eagle Transmission (T-Type), 42 means the older Eagle. The model number on the cassette tells you too: XS-12xx is T-Type, XG-12xx is the older Eagle.

**SETUP-008 [ALL]** The Edit dialog, for Current Setup and Comparison Setup, shows "Help me identify my gearing" (SETUP-002) beside the chainring and rear sprocket fields, and, under the rear sprocket field, a "Cassette (optional)" dropdown and this help, word for word, with the first sentence bold. The dropdown lists the catalog cassettes (CAT-001) with as many sprockets as the rear field holds, or every cassette grouped by speed when the field holds no valid count. Choosing one fills the rear field and is announced politely (A11Y-003); the setup is still a custom setup once applied (CAT-003):

> **Not sure of every sprocket?** Most spec sheets only list the range, like "11-34." Get the smallest and largest numbers right; they set your easiest and hardest gears, and those are what matter most for climbing and for top speed. Then make sure you have the right number of sprockets (count them, or check the "speeds," like 11-speed).
>
> If you don't know the middle sizes, pick a cassette with the same range from the list, or fill in your best guess. Results for your easiest and hardest gears will be exact. Results for gears in between will be close, not exact.
>
> Want to be sure? Each sprocket has its tooth count stamped on its face.

## 3.2 Gear identity and shifting

**GEAR-001 [ALL]** Store validated front and rear arrays ascending. Generate every front × rear combination. Internally sort by unrounded ratio ascending, then front teeth ascending, then rear teeth ascending for exact ratio ties; the resulting position is the ratio rank, used for tie-breaks and near-overlap detection but never displayed as a gear number. Preserve selections by tooth pair, not by number or rank. A setup has between 5 and 26 combinations.

**GEAR-004 [ALL]** Displayed gear numbers count within each chainring, starting at 1 for the largest rear sprocket (the easiest gear on that chainring) and increasing toward the smallest sprocket. **[D-F1]** On 2× setups, prefix the chainring: "Small ring, gear 3 · 34 × 28" and "Large ring, gear 10 · 46 × 11". On 1× setups, omit the prefix: "Gear 5 · 32 × 28". Help text explains front × rear and that the same gear number on different chainrings is a different gear. Never number gears continuously across chainrings, because that would imply every large-ring gear is harder than every small-ring gear.

**GEAR-005 [ALL]** "View all gears" groups rows by chainring, small ring first, each in GEAR-004 order. It offers a "Sort by ratio" option that lists all combinations in ratio-rank order with their GEAR-004 identifiers, because only that order shows overlapping gears across chainrings. Compare Bikes has no gear dropdowns (CMP-V10).

**GEAR-002 [ALL]** Mark adjacent ratio-rank combinations as near-duplicates when (higher / lower − 1) ≤ 0.03. Show nominal combination count and overlap markers, but no numeric count of "usable distinct gears." Use the selected tooth pair consistently in drawings, selectors, and tables.

**GEAR-003 [ALL]** The generic cross-chain advisory applies only to 2×: large front with either of the two largest rear sprockets, or small front with either of the two smallest. It never blocks a selection. In gear lists and tables, label such combinations "Cross-chained" with an information icon whose accessible name and tooltip-free disclosure carry the EXPL-007 text. Do not use the words "warning" or "error" for this label. Manufacturer-specific chainline rules are deferred.

**FUNC-001 [SPEED, CADENCE]** Selecting a ring, sprocket, or complete gear commits selection, results, highlights, explanation, and drawing state as one transaction. In Compare Bikes the rider's gear is chosen with chips and the comparison gear follows it (CMP-V10). Gear selection needs no Edit dialog; preserve focus and announce the update.

**FUNC-002 [SPEED, CADENCE]** Shift buttons move to one adjacent tooth count and use a two-line label, primary line first:

| **Control** | **Primary line** | **Secondary line** | **Effect** |
| --- | --- | --- | --- |
| Rear, larger sprocket | Easier gear | Larger rear sprocket · [teeth]T | Lowers ratio |
| Rear, smaller sprocket | Harder gear | Smaller rear sprocket · [teeth]T | Raises ratio |
| Front, smaller chainring | Easier gear | Smaller front chainring · [teeth]T | Lowers ratio |
| Front, larger chainring | Harder gear | Larger front chainring · [teeth]T | Raises ratio |

Place the Easier button before the Harder button in reading order. Disable unavailable endpoint shifts without wrapping and omit the tooth count when disabled. In Light a disabled shift button looks unavailable through a flat fill, a dashed border, and regular-weight secondary text, not fading, and its text keeps at least 4.5:1. Hide front shifting for 1× setups and show the chainring stepper defined in STEP-001 in its place. Never use array-index direction as user meaning. **[P2]** Shift buttons appear in Gears Explained only. Explore Gears uses tooth chips (EXP-005) and has no shift buttons.

## 3.3 Cassette catalog and example presets

**CAT-001 [ALL]** The cassette catalog holds one entry per production cassette model: identifier, brand and model, rear speed count, fit group (CAT-006), and the full tooth sequence in ascending order. An entry is Verified only when a manufacturer page, or two independent retailer listings that reproduce manufacturer data, confirm the sequence and its source and review date are recorded in Section 11. **[D-D6]** Every other sequence is Representative. User-facing status wording follows SETUP-003.

**CAT-002 [ALL]** A preset that uses a catalog cassette references it by identifier and carries no second copy of the sequence, so one cassette has one definition everywhere. A preset whose sequence is not in the catalog embeds its sequence and is Representative. Loading a preset never alters its sequence.

**CAT-003 [ALL]** Editing a catalog-derived sequence in the component editor creates a custom setup. The Verified label does not carry over to an edited sequence.

**CAT-004 [ALL]** Every rear sprocket count from 5 through 13 is supported by validation (CFG-002), gear numbering (GEAR-001, GEAR-004), selectors, the comparison table (CMP-S02), shared URLs (FUNC-011), and drawings (ANIM-010, ANIM-015). A fourteenth sprocket is rejected under ERR-001 with the 5–13 range in the message and the last valid setup retained.

**CAT-005 [ALL]** When two models share endpoints and speed count but differ in intermediate sprockets, the catalog keeps separate entries and a preset names the one it represents. If a source does not say which model a bike uses, the preset is Representative.

**CAT-006 [ALL]** Each catalog entry may carry a fit group: a data label shared by cassettes that are plausible direct replacements for one another on the same bike (same speed count, freehub standard, and shifting system). Fit groups feed only the cassette alternatives in Plan a Climb (CALC-I08). They are data, not code, are recorded with a source and review date like sequences, and an entry without a confirmed fit group simply produces no cassette alternatives. A fit group is a filter for suggestions, never a compatibility claim (MATCH-003). Assigning fit groups is open decision D-10.5; until it is resolved, no entry has a fit group.

Verified catalog entries as of October 15, 2026, with the six V10-03 entries and three label updates reviewed November 29, 2026:

| **Catalog ID** | **Cassette** | **Speeds** | **Sprockets** |
| --- | --- | --- | --- |
| shimano_hg200_8_12_32 | Shimano CS-HG200-8 12–32 | 8 | 12, 14, 16, 18, 21, 24, 28, 32 |
| shimano_hg31_8_11_32 | Shimano CS-HG31-8 11–32 | 8 | 11, 13, 15, 18, 21, 24, 28, 32 |
| shimano_hg500_10_11_34 | Shimano CS-HG500-10 11–34 | 10 | 11, 13, 15, 17, 19, 21, 23, 26, 30, 34 |
| shimano_lg300_10_11_48 | Shimano CUES LG300 and LG400 11–48 | 10 | 11, 13, 15, 17, 20, 23, 28, 34, 41, 48 |
| shimano_hg700_11_11_34 | Shimano CS-HG700-11 11–34 | 11 | 11, 13, 15, 17, 19, 21, 23, 25, 27, 30, 34 |
| shimano_r7100_12_11_34 | Shimano 105 CS-R7100-12 and Ultegra CS-R8101 11–34 | 12 | 11, 12, 13, 14, 15, 17, 19, 21, 24, 27, 30, 34 |
| shimano_hg710_12_11_36 | Shimano CS-HG710-12 11–36 | 12 | 11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 36 |
| shimano_m8100_12_10_45 | Shimano XT CS-M8100-12 10–45 | 12 | 10, 12, 14, 16, 18, 21, 24, 28, 32, 36, 40, 45 |
| shimano_m8100_12_10_51 | Shimano XT CS-M8100-12 10–51 | 12 | 10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51 |
| sram_pg1231_12_11_44 | SRAM Apex XPLR PG-1231 11–44 | 12 | 11, 12, 13, 15, 17, 19, 21, 24, 28, 32, 38, 44 |
| sram_pg1210_12_11_50 | SRAM SX and NX Eagle PG-1210, NX Eagle PG-1230 11–50 | 12 | 11, 13, 15, 17, 19, 22, 25, 28, 32, 36, 42, 50 |
| sram_xg1275_12_10_50 | SRAM GX Eagle XG-1275 and X01 Eagle XG-1295 10–50 | 12 | 10, 12, 14, 16, 18, 21, 24, 28, 32, 36, 42, 50 |
| sram_xg1275_12_10_52 | SRAM GX Eagle XG-1275 10–52 | 12 | 10, 12, 14, 16, 18, 21, 24, 28, 32, 36, 42, 52 |
| sram_xg1270_12_10_36 | SRAM Force XG-1270 10–36 | 12 | 10, 11, 12, 13, 15, 17, 19, 21, 24, 28, 32, 36 |
| sram_xplr_13_10_46 | SRAM XPLR 10–46 (Rival XG-1351, Force XG-1371, Red XG-1391) | 13 | 10, 11, 12, 13, 15, 17, 19, 21, 24, 28, 32, 38, 46 |
| shimano_r8101_12_11_30 | Shimano Ultegra CS-R8101 / R8100 11–30 | 12 | 11, 12, 13, 14, 15, 16, 17, 19, 21, 24, 27, 30 |
| sram_xg_12_10_33 | SRAM XG-1270 (Force) and XG-1290 (Red) 10–33 | 12 | 10, 11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 33 |
| sram_xs_ttype_12_10_52 | SRAM Eagle Transmission (T-Type) XS-1270, XS-1275, XS-1295, XS-1297, XS-1299 10–52 | 12 | 10, 12, 14, 16, 18, 21, 24, 28, 32, 38, 44, 52 |
| shimano_lg400_11_11_50 | Shimano CUES CS-LG400-11 / LG700-11 11–50 | 11 | 11, 13, 15, 17, 20, 23, 26, 30, 36, 43, 50 |
| shimano_lg400_11_11_45 | Shimano CUES CS-LG400-11 / LG700-11 11–45 | 11 | 11, 13, 15, 17, 20, 23, 26, 30, 34, 39, 45 |
| shimano_lg300_9_11_46 | Shimano CUES CS-LG300-9 / LG400-9 11–46 | 9 | 11, 13, 15, 17, 20, 23, 28, 36, 46 |

Two entries carry limits on what was checked. The Shimano 10–51 sequence was confirmed on the XT cassette; Deore CS-M6100 and SLX CS-M7100 cassettes share the published 10–51 range but were not individually checked. The SRAM 10–36 sequence was confirmed on Force XG-1270; Rival XG-1250 shares the published 10–36 range but was not individually checked.

**PRESET-002 [ALL]** In addition to the four baselines in PRESET-001, supply the example setups below. "Catalog" rows use the cassette identifier; "Embedded" rows carry the listed sequence and are Representative. The Basis column records why the setup is offered. It is source documentation, not user-facing text, and no preset claims to be a named bicycle (SETUP-003). **[D-D5]**

| **Setup ID** | **Label** | **Front** | **Rear** | **ISO tire** | **Status** | **Basis (model years seen)** |
| --- | --- | --- | --- | --- | --- | --- |
| road-2x12-5236-r7100 | Road · 2×12 | 52/36 | Catalog shimano_r7100_12_11_34 | 28-622 | Verified | Tarmac SL8 Comp (2026) |
| road-2x12-5034-r7100 | Road · 2×12 | 50/34 | Catalog shimano_r7100_12_11_34 | 28-622 | Verified | Domane SL 5 Gen 4 (2025); S-Works Tarmac SL8 Dura-Ace (2025) |
| road-2x12-4835-sram | Road · 2×12 | 48/35 | Catalog sram_xg1270_12_10_36 | 28-622 | Verified | Madone SL 6 AXS Gen 8 (2026); SRAM also lists 46/33 and 50/37 rings |
| road-2x11-5034-hg700 | Road · 2×11 | 50/34 | Catalog shimano_hg700_11_11_34 | 28-622 | Verified | Domane SL 5 Gen 3 (2022), Domane AL 5 (2022) |
| road-2x10-5034-hg500 | Road · 2×10 | 50/34 | Catalog shimano_hg500_10_11_34 | 28-622 | Verified | Roubaix SL8 with Tiagra (2025); the source names Tiagra and a 10-speed 11–34, not the cassette model, so the catalog match is an inference |
| road-2x8-5034-hg31 | Road · 2×8 | 50/34 | Catalog shimano_hg31_8_11_32 | 28-622 | Verified | Domane AL 2 Gen 4 with Claris (2025) |
| road-2x11-5034-1128 | Road · 2×11 | 50/34 | Embedded 11, 12, 13, 14, 15, 17, 19, 21, 23, 25, 28 | 28-622 | Representative | Carried from v0.7 |
| road-2x11-5034-1132 | Road · 2×11 | 50/34 | Embedded 11, 12, 13, 14, 16, 18, 20, 22, 25, 28, 32 | 28-622 | Representative | Carried from v0.7 |
| road-2x11-5236-1128 | Road · 2×11 | 52/36 | Embedded 11, 12, 13, 14, 15, 17, 19, 21, 23, 25, 28 | 28-622 | Representative | Carried from v0.7 |
| road-2x11-5339-1128 | Road · 2×11 | 53/39 | Embedded 11, 12, 13, 14, 15, 17, 19, 21, 23, 25, 28 | 25-622 | Representative | Carried from v0.7 |
| road-2x12-5236-r8101 | Road · 2×12 | 52/36 | Catalog shimano_r8101_12_11_30 | 28-622 | Verified | Trek Madone SLR 7 Gen 8 (2025, 2026), Ultegra Di2, 700x28. Specialized Tarmac SL8 Pro and Expert Ultegra Di2 (2026) use the same gearing on 26 mm |
| road-2x12-4835-sram1033 | Road · 2×12 | 48/35 | Catalog sram_xg_12_10_33 | 26-622 | Verified | Specialized S-Works Tarmac SL8 SRAM Red AXS (2024), XG-1290 10-33, 700x26 |
| road-2x12-4633-sram1036 | Road · 2×12 | 46/33 | Catalog sram_xg1270_12_10_36 | 32-622 | Representative | Specialized Roubaix SL8 Expert Rival AXS (2026), 700x32; Argon 18 Krypton Rival AXS, 32-622. Both list Rival XG-1250 10-36, which v0.9 records as sharing the range with XG-1270 but not individually checked (CAT-005) |
| gravel-1x13-40-xplr | Gravel · 1×13 | 40 | Catalog sram_xplr_13_10_46 | 40-622 | Verified | Checkpoint SL 6 AXS and SL 7 AXS (2026) |
| gravel-1x12-40-grx1045 | Gravel · 1×12 | 40 | Catalog shimano_m8100_12_10_45 | 40-622 | Verified | Shimano GRX RX820 1×12 specification |
| gravel-1x12-40-grx1051 | Gravel · 1×12 | 40 | Catalog shimano_m8100_12_10_51 | 40-622 | Verified | Shimano GRX RX820 1×12 specification |
| gravel-2x12-4831-grx | Gravel · 2×12 | 48/31 | Catalog shimano_hg710_12_11_36 | 40-622 | Verified | Shimano GRX RX820 2×12 specification |
| gravel-2x11-4630-grx | Gravel · 2×11 | 46/30 | Catalog shimano_hg700_11_11_34 | 38-622 | Verified | Shimano GRX RX600 2×11 groupset specification; no complete bike sampled |
| gravel-2x10-4632-cues | Gravel · 2×10 | 46/32 | Embedded 11, 13, 15, 17, 20, 23, 26, 30, 34, 39 | 38-622 | Representative | Diverge E5 with CUES (2026); the source does not say whether the cassette is LG300 or LG400, which differ in the ninth sprocket (CAT-005) |
| gravel-1x12-42-xplr1044 | Gravel · 1×12 | 42 | Embedded 10, 11, 12, 13, 15, 17, 19, 21, 24, 28, 36, 44 | 40-622 | Representative | SRAM XPLR 10–44 on 12-speed Rival, Force, and Red through the 2025 model year |
| gravel-2x10-4832-1134 | Gravel · 2×10 | 48/32 | Embedded 11, 13, 15, 17, 19, 21, 24, 27, 30, 34 | 38-622 | Representative | Carried from v0.7; differs from the verified HG500 11–34 |
| gravel-1x10-42-1142 | Gravel · 1×10 | 42 | Embedded 11, 13, 15, 18, 21, 24, 28, 32, 36, 42 | 38-622 | Representative | Carried from v0.7 |
| gravel-1x12-40-sram1050 | Gravel · 1×12 | 40 | Catalog sram_xg1275_12_10_50 | 42-622 | Verified | Specialized S-Works Diverge STR, Red AXS with Eagle XG-1295 10-50 ("mullet"), 42 mm |
| gravel-1x12-40-pg1230 | Gravel · 1×12 | 40 | Catalog sram_pg1210_12_11_50 | 42-622 | Verified | Specialized Diverge STR Expert, Rival AXS levers with NX Eagle PG-1230 11-50, 42 mm |
| gravel-1x12-42-ttype | Gravel · 1×12 | 42 | Catalog sram_xs_ttype_12_10_52 | 44-622 | Verified | Cannondale Topstone Carbon 1 Lefty AXS (2026), Rival 42T with GX Eagle AXS T-Type, 44c. The page names the T-Type derailleur, not the cassette; T-Type derailleurs take only T-Type 10-52 cassettes, so the catalog match is an inference |
| gravel-2x12-4330-sram1036 | Gravel · 2×12 | 43/30 | Catalog sram_xg1270_12_10_36 | 40-622 | Verified | Cannondale Topstone Carbon 1 RLE, Force Wide 43/30 with XG-1270 10-36, WTB Vulpine 700x40c (US spec) |
| gravel-2x12-4831-r8101 | Gravel · 2×12 | 48/31 | Catalog shimano_r7100_12_11_34 | 40-622 | Verified | Canyon Grail CF SLX 8 Di2, GRX Di2 48/31 with CS-R8101 11-34, 40 mm |
| mtb-1x12-32-1052 | Mountain · 1×12 | 32 | Catalog sram_xg1275_12_10_52 | 61-622 | Verified | SRAM 10–52 mountain cassettes; corrects the v0.7 sequence |
| mtb-1x12-32-1050 | Mountain · 1×12 | 32 | Catalog sram_xg1275_12_10_50 | 60-622 | Verified | Carried from v0.7 |
| mtb-1x12-30-1150 | Mountain · 1×12 | 30 | Catalog sram_pg1210_12_11_50 | 61-622 | Verified | Marlin 7 Gen 3 with SX Eagle (2025) |
| mtb-1x11-30-1142 | Mountain · 1×11 | 30 | Embedded 11, 13, 15, 17, 19, 21, 24, 28, 32, 36, 42 | 57-584 | Representative | Carried from v0.7 |
| mtb-2x10-3622-1136 | Mountain · 2×10 | 36/22 | Embedded 11, 13, 15, 17, 19, 21, 24, 28, 32, 36 | 57-584 | Representative | Carried from v0.7 |
| mtb-1x12-30-ttype | Mountain · 1×12 | 30 | Catalog sram_xs_ttype_12_10_52 | 63-622 | Verified | Trek Fuel EX 9.8 GX AXS T-Type Gen 6 (2024, 2025), GX T-Type 30T with XS-1275 10-52, 29x2.5 |
| mtb-1x12-34-ttype | Mountain · 1×12 | 34 | Catalog sram_xs_ttype_12_10_52 | 60-622 | Verified | Specialized Epic 8 Comp (2026, S1000 T-Type, XS-1270) and Epic 8 Expert (2026, GX T-Type, XS-1275), both 34T, 29x2.35 |
| mtb-1x12-30-1052 | Mountain · 1×12 | 30 | Catalog sram_xg1275_12_10_52 | 63-622 | Verified | Trek Fuel EX 9.8 GX AXS Gen 6 (2023 to 2025), GX Eagle 30T with XG-1275 10-52, 29x2.5 |
| mtb-1x12-30-1051-deore | Mountain · 1×12 | 30 | Catalog shimano_m8100_12_10_51 | 61-622 | Representative | Specialized Stumpjumper 15 Alloy (2025, 2026), Deore M6120 30T with M6100 10-51. v0.9 records M6100 as sharing the 10-51 range but not individually checked. Tire width approximate (2.3 to 2.4 in) |
| hybrid-1x10-40-cues | Hybrid · 1×10 | 40 | Catalog shimano_lg300_10_11_48 | 38-622 | Verified | Trek FX with CUES (2026) |
| hybrid-2x8-4630-hg200 | Hybrid · 2×8 | 46/30 | Catalog shimano_hg200_8_12_32 | 38-622 | Verified | Trek FX+ 7S (2026); Giant Escape 3 (2024) is 2×7 with a different 12–32 sequence |
| hybrid-1x11-40-lg400-1150 | Hybrid · 1×11 | 40 | Catalog shimano_lg400_11_11_50 | 35-622 | Verified | Cannondale Quick 1 (2026), CUES 4000 40T with CUES 11-50, 35 mm |
| hybrid-1x11-42-lg400-1150 | Hybrid · 1×11 | 42 | Catalog shimano_lg400_11_11_50 | 40-622 | Verified | Specialized Sirrus X 4.0 (2026), 42T with CS-LG400-11 11-50, 700x40 |
| hybrid-1x11-42-lg400-1145 | Hybrid · 1×11 | 42 | Catalog shimano_lg400_11_11_45 | 40-622 | Verified | Giant FastRoad AR 1 (2026), FSA 42T with CS-LG400-11 11-45, 40 mm |
| hybrid-1x10-42-lg-1148 | Hybrid · 1×10 | 42 | Catalog shimano_lg300_10_11_48 | 40-622 | Verified | Giant FastRoad AR Advanced 2 (2025, 2027), 42T with CS-LG400-10 11-48, 700x40c; Trek FX Sport 4 (CUES), 42T with LG300 11-48 |
| hybrid-1x12-42-apex1144 | Hybrid · 1×12 | 42 | Catalog sram_pg1231_12_11_44 | 40-622 | Verified | Giant FastRoad AR Advanced 1 (2025), SRAM Apex 1 42T, 700x40c. Giant lists "SRAM Apex, 11x44"; the 12-speed Apex 11-44 is PG-1231, so the catalog match is an inference |
| hybrid-1x11-42-ms1142 | Hybrid · 1×11 | 42 | Embedded 11, 13, 15, 17, 19, 21, 24, 28, 32, 36, 42 | 40-622 | Representative | Trek FX Sport SL 5 (2026), Prowheel 42T with microSHIFT XLE CS-H113 11-42, 40 mm. Only one retailer listing gave the full sequence |
| hybrid-1x12-46-pg1230 | Hybrid · 1×12 | 46 | Catalog sram_pg1210_12_11_50 | 30-622 | Verified | Canyon Roadlite CF 8, SAMOX 46T with NX Eagle PG-1230 11-50, Schwalbe G-One Speed 30 mm (outlet listing; model year not shown) |
| hybrid-1x9-40-lg300-1146 | Hybrid · 1×9 | 40 | Catalog shimano_lg300_9_11_46 | 35-622 | Verified | Trek FX 2 Gen 4 (2026), 40T with LINKGLIDE LG300 11-46 9-speed, 700x35 |

**PRESET-003 [ALL]** The preset picker groups examples by category (SETUP-002), in the order Road, Gravel, Mountain, Hybrid. When a preset's cassette shares its speed count and endpoints with another catalog entry (CAT-005), the option text adds the cassette model, for example "Mountain · 1×12 · Front 32 · Rear 10–52 · XG-1275" and "Mountain · 1×12 · Front 30 · Rear 10–52 · T-Type". Where two options would still read the same, the option text adds the cassette model, or the tire when the cassette is the same too. No two presets may share the same front array, rear sequence, and tire. Preset sequences are defined once, in PRESET-001, PRESET-002, and the catalog; no load-time code may overwrite them.

**PRESET-004 [ALL]** Every preset has one or two chainrings (CFG-001). Triple-chainring examples are not offered in Phase 1. **[D-D4]**

**PRESET-005 [ALL]** The baseline and example lists reflect a convenience sample of manufacturer specifications reviewed October 15, 2026, and, for the V10-03 additions, November 29, 2026, not unit sales. Do not describe any preset as the most popular setup.

## 3.4 1× chainring stepper

**STEP-001 [SPEED, CADENCE]** For a Current Setup with exactly one chainring, show a "Chainring size" control in place of the front-ring buttons: a decrease button, a numeric field showing the tooth count in T, and an increase button. Place it with the gear controls on Gears Explained and Explore Gears. Compare Bikes has no stepper; use Edit there. Do not show it for 2× setups, which use the component editor. **[D-D8]** Its help text says it changes a component, not the selected gear.

**STEP-002 [SPEED, CADENCE]** Each button press changes the chainring by 2 teeth. **[D-D1]** A press that would pass a CFG-001 bound moves to the bound, and a button is disabled when the ring is already at its bound. The field accepts any whole number from 20 through 60; blank, fractional, malformed, or out-of-range drafts follow ERR-003 and ERR-001, and the last valid setup stays in effect. Arrow keys in the field use the same 2-tooth step.

**STEP-003 [SPEED, CADENCE]** A valid step commits as one transaction (FUNC-001). The selected rear sprocket is retained by tooth count, so the selected tooth pair changes only in its front value. **[D-D3]** This replaces the nearest-development fallback of FUNC-007 for chainring steps, because a step exists to show how the same rear gear changes. Operating-point behavior follows FUNC-003 and FUNC-018: in CADENCE mode the entered cadence is held and speed changes; in SPEED mode the desired speed is held and cadence changes. Estimated power at held speed does not change (CALC-N02).

**STEP-004 [ALL]** A stepped setup is a custom setup (CAT-003). Its rear sequence keeps the catalog reference and status. Label it "Modified chainring," show the starting size, and offer a "Back to {n}T" action that restores that size in one step. The action remains available until the setup is replaced by a preset or changed in the component editor.

**STEP-005 [SPEED, CADENCE]** A step on Current Setup leaves the Comparison Setup unchanged, re-matches the comparison gear (MATCH-002), and sets the label origin to user (LABEL-002). A stepped ring is serialized and restored by FUNC-011 and FUNC-012 like any edited ring; no URL version change is needed.

**STEP-006 [SPEED, CADENCE]** After a step show EXPL-012. Because ratio is front teeth divided by rear teeth, every gear in a 1× setup changes by the same percentage and the gear range (CALC-G08) does not change. The expanded details continue to show the unchanged range, which illustrates that only the cassette sets the spread of a 1× setup.

**STEP-007 [ALL]** Stepper results are gearing calculations. Do not claim that a ring fits the crank, frame, chain length, or derailleur. The control's help text carries the same non-compatibility language as MATCH-003.

**STEP-008 [ALL]** Buttons have accessible names that state direction, step, and current size, for example "Increase chainring by 2 teeth, currently 32." Targets meet A11Y-005. Results are announced politely once per committed change with focus preserved (A11Y-003). Nothing depends on hover, and press-and-hold repeat is optional.

# 4 Calculation definitions

Symbols use SI values: F and R are selected front and rear teeth; C is circumference in metres; d is development in metres per crank revolution; n is cadence in RPM; v is ground speed in m/s. For power, m is total mass in kg, theta is road angle, rho is density, eta is efficiency, and g = 9.80665 m/s². "Distance per pedal turn" is the user-facing name for development (TERM-001).

## 4.1 Wheel and gearing

| **ID and mode** | **Quantity** | **Definition** |
| --- | --- | --- |
| CALC-W01 [ALL] | Estimated diameter D | (BSD_mm + 2 × width_mm) / 1000 |
| CALC-W02 [ALL] | Estimated circumference C | pi × D |
| CALC-W03 [ALL] | Measured override | C = measured circumference; D = C / pi |
| CALC-G01 [ALL] | Ratio r | F / R |
| CALC-G02 [ALL] | Development d | C × r |
| CALC-G03 [ALL] | Gear inches | (D / 0.0254) × r |
| CALC-G04 [SPEED, CADENCE] | Wheel RPM | n × r, while pedaling |
| CALC-G05 [CADENCE] | Speed | v = d × n / 60 |
| CALC-G09 [SPEED] | Required cadence | n = 60 × v / d |
| CALC-G06 [ALL] | Ideal torque multiplier | 1 / r; mechanical explanation only |
| CALC-G07 [SPEED, CADENCE] | Chain speed | (n / 60) × F × 0.0127 m/s |
| CALC-G08 [ALL] | Gear range | 100 × maximum ratio / minimum ratio across the complete setup |

**CALC-N01 [ALL]** The nominal-width wheel formula is an approximation; tire construction, rim width, load, and pressure affect actual circumference. Wheel size matters: compare effective gearing using development whenever wheels differ. Gear ratio alone is insufficient. Chain pitch 0.0127 m is used for drawing geometry (ANIM-002).

## 4.1a Whole-setup comparison

These quantities compare Comparison Setup (B) with Current Setup (A), each with its own circumference C. dmin is C × the setup's minimum ratio and dmax is C × its maximum ratio.

| **ID and mode** | **Quantity** | **Definition** |
| --- | --- | --- |
| CALC-C01 [SPEED, CADENCE] **[P1]** | Lowest-gear change | p = 100 × (1 − dmin(B) / dmin(A)). Positive p: B's lowest gear is p% easier. Negative p: B's lowest gear is abs(p)% harder |
| CALC-C02 [SPEED, CADENCE] **[P1]** | Top-gear change | q = 100 × (dmax(B) / dmax(A) − 1). Positive q: B's top gear is q% higher (more speed at the same cadence). Negative q: abs(q)% lower |

**CALC-N04 [SPEED, CADENCE]** A change whose display value (DISPLAY-001) rounds to 0 is reported as "the same", never as "0% easier". Because both quantities use development, they account for wheel size (CALC-N01).

## 4.2 Steady power

| **ID and mode** | **Quantity** | **Definition** |
| --- | --- | --- |
| CALC-P01 [ALL] | Total mass m | riderKg + bikeKg of the setup being calculated (RIDE-004 for Current Setup, RIDE-008 for Comparison Setup) |
| CALC-P02 [ALL] | Road angle theta | atan(gradePct / 100) |
| CALC-P03 [ALL] | Relative air speed | vAir = v; no wind in Phase 1 |
| CALC-P04 [ALL] | Aerodynamic power | 0.5 × rho × CdA × vAir × abs(vAir) × v |
| CALC-P05 [ALL] | Rolling power | Crr × m × g × cos(theta) × v |
| CALC-P06 [ALL] | Gravity power | m × g × sin(theta) × v |
| CALC-P07 [ALL] | Net wheel power | P_aero + P_roll + P_gravity |
| CALC-P08 [ALL] | Estimated pedal power | max(0, P_wheel / eta) |
| CALC-P10 [ALL] | Power per rider kilogram | CALC-P08 / riderKg; rider mass only, never total mass; used only to select PWR tiers and never displayed |
| CALC-P11 [SPEED, CADENCE] | Comparison power difference | Comparison Setup CALC-P08 − Current Setup CALC-P08 at the shared active input; not displayed since v0.12 |

**CALC-N02 [SPEED, CADENCE]** Use the active input to establish speed before calculating power. At fixed speed and shared grade, mass, and physics, power is independent of selected gearing and wheel circumference in this model. At fixed cadence a gear change changes speed and therefore power; power can remain at zero on a descent. Do not report braking wattage or negative rider power. Display interpretation follows Section 7.

**CALC-N03 [SPEED, CADENCE]** In SPEED mode, CALC-P11 arises only from the bike weight difference (RIDE-008 − RIDE-004). In CADENCE mode it also reflects any speed difference between the two selected gears. EXPL-011 states which applies.

## 4.3 Power based climbing

**FUNC-013 [CLIMB]** Accept grade, mass, climbing effort or power target, and target cadence; return climbing speed, required development, optional equivalent reference ratio, a result for Current Setup, the alternative cards (CLIMB-004 to CLIMB-006), and the full comparison (CLIMB-007). Use shared rider and Current Setup bike mass and physics, and each candidate's own circumference. A negative shared grade disables the recommendation and prompts for 0% to +20%; it is not silently reset. Entering this workflow preserves ordinary speed/cadence state.

| **ID and mode** | **Step** | **Definition** |
| --- | --- | --- |
| CALC-I00 [CLIMB] | Selected climbing power | Easy 1.0 × riderKg; Steady 1.4 × riderKg; Hard 1.9 × riderKg; Enter watts: RIDE-005 **[D-10.2]** |
| CALC-I01 [CLIMB] | Target wheel power | CALC-I00 × eta |
| CALC-I02 [CLIMB] | Solve speed | Find v where the CALC-P07 wheel power equals CALC-I01 |
| CALC-I03 [CLIMB] | Required development | 60 × solved v / target climbing cadence |
| CALC-I04 [CLIMB] | Equivalent reference ratio | required development / reference circumference; display aid only |
| CALC-I05 [CLIMB] | Candidate match | candidate minimum development ≤ required development; also report 60 × solved v / minimum development as cadence in its lowest gear. The verdict and card selection use CALC-I09, not this match |
| CALC-I06 [CLIMB] | Recommended gear | Among the candidate's combinations without a GEAR-003 advisory (all combinations if every one is advised), the combination minimizing abs(60 × solved v / development − target cadence). Ties within 0.000001 RPM prefer the higher cadence, then lower ratio rank |
| CALC-I07 [CLIMB] | Easier gears left | Count of the candidate's combinations without a GEAR-003 advisory whose development is lower than the recommended gear's development |
| CALC-I08 [CLIMB] | Alternative candidates | Setups derived from Current Setup by changing one part, keeping wheel/tire, measured circumference, and bike weight. **Cassette:** each catalog entry in the same fit group (CAT-006) as Current Setup's cassette, with the same speed count and a larger largest sprocket; none if the current cassette is not a catalog entry or has no fit group. **Chainring, 1×:** rings smaller than the current ring in 2-tooth steps, down to the larger of 20T and the current ring minus 8T. **Chainring, 2×:** each distinct two-ring front array in PRESET-001 or PRESET-002 whose small ring is smaller than Current Setup's small ring and whose large ring is within 8 teeth of Current Setup's large ring, keeping the current cassette. Each candidate is evaluated with CALC-I05 to CALC-I07 **[D-10.7]** |
| CALC-I09 [CLIMB] | Climb verdict | From the cadence in the candidate's lowest gear (CALC-I05): **Low enough** when it is no more than 3 RPM below target climbing cadence (RIDE-006); **Workable** from 50 RPM up to that point; **Too hard** below 50 RPM. Use unrounded values. RIDE-006 is at least 60 RPM, so the bands never overlap. The 50 RPM boundary matches CAD-001 **[D-10.3]**. The 3 RPM margin closes D-11.1 |
| CALC-I10 [CLIMB] | Card selection | See CLIMB-005; deterministic given the candidate list |

**SOLVER-001 [CLIMB]** Use bisection on the monotonic level/uphill model. Start with [0, 5] m/s. Double the upper bound, capping it at 30 m/s, until the target is bracketed; explicitly evaluate 30 before declaring failure. Stop when bracket width ≤ 0.001 m/s or after 100 iterations. An unresolved bracket or convergence failure follows ERR-008. Use full-precision results in candidate matching and recommendation.

**SOLVER-002 [CLIMB]** A match means the candidate offers a sufficiently low gear to meet or exceed the chosen cadence at the selected power and solved speed. The recommended gear is the closest available cadence, which may be slightly above or below the target; it is not a promise of an exact cadence. A nonmatch means the lowest available gear requires a lower cadence, not that the climb is impossible; in that case CALC-I06 selects the lowest available gear and the card reports its cadence. Do not infer mechanical compatibility or personal capability.

# 5 State and transitions

## 5.1 Canonical state

The following fields define committed state. Draft input strings are separate and never sent directly to the calculation engine. Derived results are recalculated from committed state and are not independent editable settings.

| **ID and mode** | **State** | **Constraint or reference** |
| --- | --- | --- |
| STATE-001 [ALL] | Current selectedFrontIndex | Valid index; tooth-pair identity follows GEAR-001 |
| STATE-002 [ALL] | Current selectedRearIndex | Valid index; tooth-pair identity follows GEAR-001 |
| STATE-003 [SPEED, CADENCE] | activeInput and activeValue | Discriminated SPEED/speedMps or CADENCE/cadenceRpm; validation in Section 2; inherited transition handled by FUNC-015 |
| STATE-004 [ALL] | gradePct | RIDE-002; CLIMB eligibility checked separately |
| STATE-005 [ALL] | riderKg, bikeKg, Physics, densityPreset | Inputs in Section 2; bikeKg belongs to Current Setup |
| STATE-006 [SPEED, CADENCE] | previousGear | Prior tooth pair and development for explanations |
| STATE-007 [SPEED, CADENCE] | shiftDirection | front-larger, front-smaller, rear-larger, rear-smaller, chainring-step, direct |
| STATE-008 [ALL] | crossChainAdvisory | Derived using GEAR-003 |
| STATE-009 [ALL] | comparisonSetup | Independent optional drivetrain, wheel, tooth pair (always the MATCH-001 gear), and comparisonBikeKg (RIDE-008) |
| STATE-010 [ALL] | units, activeScreen, disclosures, explorerView | activeScreen is the route in NAV-002 (start, climb, compare, explore, or gears); explorerView is Side or Behind (EXP-003); disclosures include the bike chip's expanded state (BIKE-003), "Estimate effort" on Explore Gears (LAYOUT-004), and the Compare Bikes disclosures (CMP-V01, CMP-V03); all persist across screen changes |
| STATE-011 [CLIMB] | inverseQuery | Effort (RIDE-009), target power, target cadence, reference tire; shared grade/mass/physics |
| STATE-013 [ALL] | theme | Dark or Light; THEME-001 |
| STATE-014 [SPEED, CADENCE] | lessonState | Gears Explained only: pending shift, animation speed, play/pause, completed learning goals; never changes calculated values |
| STATE-015 [ALL] | chainringOrigin | Per setup: the chainring size before any STEP-003 change, for the STEP-004 restore action; cleared by a preset load or a component edit |
| STATE-016 [ALL] | labelOrigin | example or user, for Current Setup; governs LABEL-001 and is set by LABEL-002 |

**STATE-012 [ALL]** Current Setup, its selected tooth pair, labelOrigin, rider weight, bike weight, and the ride inputs are one live object shared by every screen. Its components and wheel/tire are changed only through the Your bike bar and the Compare Bikes "Your bike" card (BIKE-002); its weights through INPUT-007. Editing or shifting on Gears Explained, Explore Gears, or Compare Bikes updates the others. Plan a Climb reads the same Current Setup and shared conditions. Comparison Setup is independent. Switching tasks or screens preserves setup, ride inputs, input direction, units, theme, and disclosure state. The comparison gear follows the current gear (MATCH-002).

## 5.2 Initial gear and resets

**FUNC-006 [SPEED, CADENCE]** On a fresh default load, select the default Road setup, speed, and grade from Section 2, with labelOrigin example. At that speed, choose the valid combination minimizing abs(calculated cadence − 75 RPM); with the defaults this is Small ring, gear 3 · 34 × 28 at about 72.59 RPM, which leaves two easier gears to try. **[D-F2, D-D2]** On a new Current Setup preset in SPEED mode, use the same algorithm at the retained desired speed. For zero speed, use the default desired speed only as the selection reference while retaining the user's zero speed. Ties within 0.000001 RPM prefer no generic cross-chain advisory, then lower ratio rank. There is no exclusion of other valid gears. The 75 RPM value is an initialization convention matching the default climbing cadence (RIDE-006), not a fitness recommendation.

**FUNC-016 [CADENCE]** On a new Current Setup preset, preserve the entered cadence and choose the gear whose development is closest to the previous Current Setup development. Use the development tie-break in MATCH-001. If no previous valid development exists, use FUNC-006's default-speed selection algorithm. Selecting a Comparison Setup preset always uses MATCH-001, irrespective of active input mode.

**FUNC-010 [ALL]** Reset restores default Current Setup with labelOrigin example, SPEED mode, and all ordinary ride, climbing effort and target, and physics defaults in Section 2, including Sea level and the 5% grade. Select the initial current gear with FUNC-006. Preserve units, theme, the active screen, and independent Comparison Setup, including RIDE-008; re-match its gear (MATCH-002). Reset clears invalid drafts, any STEP-004 chainring origin, and optional target context, and returns disclosures to their initial state, including the bike chip (collapsed) and "Estimate effort" (collapsed). It does not erase a saved comparison.

## 5.3 Operating point and edits

**FUNC-015 [SPEED, CADENCE]** "Set cadence instead" and "Set speed instead" switch the active independent variable using Current Setup's full-precision derived value. Preserve its speed, cadence, and power without a rounding jump. The comparison then uses the newly shared independent value and may change its operating point. Do not claim both operating points are preserved when the two developments differ.

**FUNC-017 [SPEED, CADENCE]** If the inherited value lies outside the new input's editable range, retain and display the inherited operating point with an inline request for a valid edit. Do not clamp or snap. Mark it as an inherited value, not a valid manual entry; keep the slider at its nearest endpoint with text explaining it cannot represent that value. A valid edit clears the notice. Returning to the previous direction is allowed. This covers zero RPM and speeds above RIDE-007's maximum as well as cadence above 130 RPM.

**FUNC-003 [CADENCE]** A valid cadence edit holds selected gears fixed and continuously updates speed, power, and drawings while dragging. **FUNC-018 [SPEED]** A valid desired-speed edit holds selected gears fixed and continuously updates required cadence, power, and drawings. Neither interaction automatically shifts a gear. Explanations are selected by Section 7.

**FUNC-004 [ALL]** Grade changes recompute power or the climbing solution. They do not change selected gear or the ordinary speed/cadence pair. **FUNC-005 [ALL]** Rider and bike weight changes have the same scope; RIDE-008 has no control (INPUT-006). **FUNC-009 [ALL]** Advanced physics edits update power or the climbing solution; circumference edits also change development and whichever ordinary operating value is derived. **FUNC-008 [ALL]** Unit toggling follows UNIT-001 and UNIT-002.

**FUNC-007 [ALL]** Validate component edits together before Apply. Preserve the selected tooth pair if it still exists. If an edit removes Current Setup's pair, choose the nearest development to its previous selection; if it removes Comparison Setup's pair, use MATCH-001 against Current Setup. Apply wheel-edit handling from SETUP-004 first. Invalid or cancelled edits leave both setups unchanged. Do not replace a removed selection with an arbitrary gear. Chainring steps under STEP-003 are not component edits for this purpose and never use the nearest-development fallback.

**FUNC-011 [ALL]** Links into the calculator serialize validated configuration, labelOrigin, active input direction/value, selected tooth pairs, RIDE-008, climbing effort, units, the active screen route, and applicable comparison state in a versioned URL. A link opens on its screen. Do not include identifying personal data or the theme. Use bounded arrays and scalar types matching Section 2; limit serialized state to 8 KiB. Links that lack labelOrigin load with example when the setup equals a preset exactly and user otherwise. Links that lack effort load with Enter watts when they carry a power target and Steady otherwise. Older links that carry compareMode load, and the field is ignored. A comparison gear carried by a link is checked and then replaced by the closest match (MATCH-001). Links from earlier versions that lack v0.8 and later fields load with RIDE-008 equal to RIDE-004 and open on Explore Gears. Phase 1 has no Share button in the calculator (NAV-001); these links serve the content-site entry points in SITE-001.

**FUNC-012 [ALL]** The theme choice (STATE-013) is stored in browser-local storage under a single key, shared with the rest of the BikesExplained site, and applied before first paint on every screen. Optional local persistence of other configuration stores only the same non-sensitive fields as FUNC-011 and has a clear-data action; saving the user's bike between visits is open decision D-10.4 and is not built in v0.12. A supplied link state takes precedence over local configuration; it is validated using ERR-005. No persistence is required to operate the app; if storage is unavailable, the default theme applies and the app works normally. The privacy note states: "This site remembers your light or dark theme choice on this device. It does not store your gearing or ride settings unless you share a link." It matches the site Privacy page word for word.

# 6 Site structure, screens, and comparison

## 6.1 App shell and navigation

**NAV-001 [ALL] [P1]** The BikesExplained site header sits above every calculator screen and carries the site logo and the site menu. Below it, the calculator row is one row at every width from 320 CSS px. It holds, in order: the task control (TASK-002); at 600 CSS px and wider, the "How gears work" link; and a "More" button. The More button is a disclosure (aria-expanded) that opens a panel holding, in order: "How gears work" (below 600 CSS px only), "All tasks" (the start screen), the Units choice (Imperial or Metric), the theme toggle (THEME-001), and Reset. Escape or a second press closes the panel and returns focus to the More button; choosing an item closes it. There is no Share button and no Home button in the calculator row; the site logo and the site menu lead to the site home **[D-11.4]**. The selected task uses THEME-004 styling and aria-current="page". There is no second logo in the calculator row, and the site logo links to the site home, not to a calculator screen.

**NAV-002 [ALL]** The calculator lives at /calculator/ and uses hash routes inside one app shell: /calculator/ (or /calculator/#/) for the start screen, #/climb for Plan a Climb, #/compare for Compare Bikes, #/explore for Explore Gears, and #/gears for Gears Explained. **[D-10.8]** A request for /calculator without the trailing slash redirects permanently (301 or 308) to /calculator/ (site spec ARCH-S01). The start screen loads on a fresh visit with no hash. Task changes update the hash without a page reload; browser Back and Forward move between screens; refreshes and links open the requested screen with the shared state rules in STATE-012 and FUNC-011. If path-form calculator addresses (for example /calculator/explore/) were ever published, each redirects to the matching hash route. Whether to move to path routes is open decision D-11.3.

**NAV-003 [ALL]** Each route sets its own document title on entry: "Calculator | BikesExplained" for the start screen, "Make Climbing Easier | BikesExplained", "Compare Two Setups | BikesExplained", "Explore My Gears | BikesExplained", and "How Gears Work | BikesExplained". The delivered HTML at /calculator/ contains the start screen text and each screen's introductory sentence and headings, not only text injected by script, so search engines and AI assistants can read them. The page meta description describes the calculator as a whole.

**NAV-004 [ALL] [P1]** The calculator row never scrolls horizontally and never wraps to a second row. At 320 CSS px the three task segments, the gaps, and a 44 × 44 CSS px More button fit the row with every target meeting A11Y-005. The site header's own menu follows the site specification. RESP-002 applies.

**NAV-005 [ALL]** Screens without drawings (start, Compare Bikes, Plan a Climb) contain no animation. Moving between screens never resets the drawings' setup or gear; animation pauses on hidden screens and in background browser tabs.

**NAV-006 [ALL]** Delivered calculator pages contain no development, review, or version notes (such as a "review" or "About this version" section). Build and review notes live in the repository docs, not on the site.

## 6.2 Tasks, the Your bike bar, and labels

**TASK-001 [ALL]** The start screen (/calculator/) has the heading "What do you want to figure out?" and three task cards, in this order, each with a title, a one-line description, and a single action:

| **Task** | **Description** | **Opens** |
| --- | --- | --- |
| Make climbing easier | See if your gears are low enough for a hill, and what change would help. | Plan a Climb (#/climb) |
| Compare two setups | Put your bike next to another bike or an upgrade. | Compare Bikes (#/compare) |
| Explore my gears | Shift through your gears and see speed, cadence, and effort. | Explore Gears (#/explore) |

Below the cards, a text link reads "New to gears? See how they work" and opens Gears Explained (#/gears). The Your bike bar (BIKE-001) appears above the cards. **[D-10.1]**

**TASK-002 [ALL] [P1]** On every other screen, the task control shows the three tasks as one segmented row of links in TASK-001 order. At 1024 CSS px and wider the labels are "Make climbing easier", "Compare two setups", and "Explore my gears"; below 1024 CSS px they are "Climb", "Compare", and "Explore". Each link's accessible name is its visible label. The selected task follows THEME-004. "All tasks" is in the More menu (NAV-001). "How gears work" is a text link, styled as a link and never as a task, that opens Gears Explained. Gears Explained shows no task as selected.

**TASK-003 [ALL]** Each screen's H1 is its task title (TASK-001), followed by its introductory sentence. Each task shows only the inputs it needs. In reading order, the inputs that define the question come first, results second, and supporting detail last; LAYOUT-001 places them on screen. Plan a Climb asks for grade and effort (RIDE-002, RIDE-009); Compare Bikes asks for the two bikes (CMP-V01); Explore Gears offers gear controls and the active ride input.

**TASK-004 [ALL]** Inputs a task does not need to ask about appear as one summary line with a "Change" action, for example "Sea level · Road tires · Standard riding position · Change". The line opens Advanced Settings (INPUT-003). No task requires opening Advanced Settings to produce a result. **[P1]** On Explore Gears the line also names rider and bike weight (INPUT-007). Compare Bikes has no such line, because none of those inputs changes its results (CMP-V11).

**TASK-005 [ALL] [P1]** Results lead with the task's headline (LAYOUT-003): one word, percentage, or ratio at the largest result size with one plain-language sentence that answers the task, then the other numbers. Plan a Climb uses CLIMB-V01; Compare Bikes uses CMP-V06 with CALC-C01 and CALC-C02; Explore Gears uses EXP-V01 with the lesson line (EXPL-000). The polite announcement after each change (A11Y-003) reads the headline and its sentence.

**TASK-006 [ALL]** Every task screen ends with a "Next" row of links to the other two tasks with the same bike, so no screen is a dead end (site spec ARCH-S04).

**BIKE-001 [ALL] [P1]** A "Your bike" bar sits between the calculator row and the screen content on every screen, including the start screen, except Compare Bikes (CMP-V02). It shows as a one-line chip (BIKE-003). Expanded, it holds the Current Setup's setup control group (SETUP-002): the preset dropdown, Edit, the wheel/tire line, and "Help me identify my gearing"; the SETUP-001 detail and sequence status line; and, while labelOrigin is example, the example notice and "This is my bike" (BIKE-003). Gears are not chosen here, and rider and bike weight are not edited here (INPUT-007).

**BIKE-002 [ALL] [P1]** The Current Setup's components and wheel/tire are changed in two places that share one state: the Your bike bar and, in Compare Bikes, the "Your bike" card (CMP-V03). Explore Gears and Gears Explained have no setup controls of their own, apart from the 1× chainring stepper next to the gear controls (STEP-001).

**BIKE-003 [ALL] [P1]** The bar starts collapsed on every screen that shows it, at every width: on a fresh load, after Reset, and after any screen change. Collapsed, it is one line no taller than 56 CSS px holding the LABEL-001 label, the SETUP-001 compact form, the tire size (600 CSS px and wider), and one button with aria-expanded, reading "Set up my bike" while labelOrigin is example and "Change" once it is user. Below 600 CSS px the line may drop the tire size, never the label, the compact form, or the button. Below 420 CSS px the button reads "Set up" (example) or "Change" (user), and if the line still does not fit, the label is shortened with an ellipsis before the compact form is; the compact form is never cut. The button keeps its wording while the bar is open; aria-expanded carries the open state. At 600 CSS px and wider the bar expands in place and pushes the content down. Below 600 CSS px it opens as a modal native <dialog> that fills the viewport, titled "Your bike", with a Done button; Escape or Done closes it and focus returns to the chip's button. While labelOrigin is example, the expanded bar begins with "This is an example {category} bike. Set up your bike to get answers about yours." (category word from LABEL-001) and a "This is my bike" button (LABEL-002). Pressing "This is my bike" collapses the bar and moves focus to the chip's button. Choosing a preset, a wheel/tire, or using Edit does not collapse it, so the user can finish; Done, the chip's button, or a screen change does.

**BIKE-004 [ALL] [P1]** The bar's contents persist across tasks and screens for the visit (STATE-012). Collapsed, the bar adds at most 72 CSS px, chip and spacing together, above the task heading at every width. On a fresh load with defaults, each task screen's H1 starts no more than 260 CSS px from the top of the page at 390 × 844 CSS px, and its first input (on Compare Bikes, the "Your bike" preset dropdown) lies inside the first screenful at 375 × 667 CSS px.

**LABEL-001 [ALL]** "Current Setup" is the specification's name for the rider's bike; it never appears in visible or accessible text. The interface shows the label, written {label} in this specification:

- labelOrigin example: "Example {Category} Bike", where {Category} is the preset's category word (Road, Gravel, Mountain, or Hybrid), for example "Example Road Bike".
- labelOrigin user: "Your Bike".

**LABEL-002 [ALL]** labelOrigin becomes user when the user, for Current Setup: chooses a preset in the setup control group (SETUP-002, including the Compare Bikes "Your bike" card, CMP-V03), applies the component editor, applies a wheel/tire or measured-circumference change, steps the chainring (STEP-005), or presses "This is my bike" in the Your bike bar's example notice (BIKE-003). It stays example when the user shifts gears, changes ride, effort, weight, or physics inputs, or arrives from a content-site link that loads a preset (SITE-001). Reset (FUNC-010) returns it to example. A link carries labelOrigin (FUNC-011).

**LABEL-003 [ALL]** User-facing strings that refer to Current Setup use {label}. In particular:

| **Where** | **Text** |
| --- | --- |
| Compare Bikes card, chart, and table names | "Your bike", even while labelOrigin is example, and {name} (CMP-V05) |
| MATCH-003 copy action | Copy my bike |
| SETUP-005 wheel option for Current Setup, on every screen | Keep the previous wheel/tire: [size] |
| SETUP-005 wheel option on the "Compare with" card | Keep the wheel/tire from your bike: [size] |
| Plan a Climb first card heading | {label} |
| Accessible names and announcements | {label} wherever earlier editions said "Current Setup" or "your current" |

## 6.3 Visual system and themes

**THEME-001 [ALL]** Dark is the default theme for the calculator. A theme toggle in the calculator's More menu (NAV-001) switches between Dark and Light on all screens at once, with an accessible name stating the theme it will switch to. The choice persists under FUNC-012 and applies to the rest of the BikesExplained site, whose content pages follow the device setting until a choice is made. Both themes are maintained to the same accessibility standard; Light remains available for bright outdoor viewing, printing, and longer reading.

**THEME-002 [ALL]** Colors are defined as named tokens with Dark and Light values, shared with the rest of the site. The table gives the core tokens and their WCAG 2.2 (Web Content Accessibility Guidelines) contrast against the page background, computed for v0.9. Body text requires at least 4.5:1; large text, icons, and control boundaries at least 3:1. Decorative dividers are exempt but never serve as the only boundary of a control.

| **Token** | **Dark value** | **Contrast on #0B1724** | **Light value** | **Contrast on #FFFFFF** |
| --- | --- | --- | --- | --- |
| Background | #0B1724 | Reference | #FFFFFF | Reference |
| Panel | #12243A | Surface | #F4F6F9 | Surface |
| Body text | #E6EDF5 | 15.3:1 | #1E293B | 14.6:1 |
| Secondary text | #9FB0C3 | 8.2:1 | #526174 | 6.3:1 |
| Orange text | #F08A4B | 7.3:1 | #B65420 | 4.9:1 |
| Brand orange (graphics, large text) | #E8611A | 5.3:1 | #E8611A | 3.4:1, large text and graphics only |
| Brand navy | Not used for text | Not applicable | #102A43 | 14.6:1 |
| Control boundary | #5E7FA3 | 4.3:1 | #7A8A9E | 3.5:1 |
| Divider (decorative) | #26405C | 1.7:1 | #D3DBE4 | Decorative |

**THEME-003 [ALL]** Headings use Nunito ExtraBold (weight 800), self-hosted as a WOFF2 file served from the site's own origin under the SIL Open Font License. Body text uses the system interface font stack. No font, script, or stylesheet loads from a third-party origin (SEC-013, SEC-015).

**THEME-004 [ALL]** One selected-state style applies to every toggle, task, chip, gear button, card, and list row: a border of at least 3 px in the selected-accent color, a shaded fill distinct from the unselected fill, and bold text, plus aria-pressed, aria-selected, or aria-current as appropriate. Unselected controls use a 1 px Control boundary border. The selected state must be identifiable without color (A11Y-004).

**THEME-005 [ALL]** The site header shows the horizontal logo, linked to the site home, using logo-horizontal-color-on-dark.svg in Dark and logo-horizontal-color-on-light.svg in Light from the BikesExplained logo system v1.0. Both files have transparent backgrounds and outlined lettering. Display width is at least 140 px per the brand guide. The logo carries the accessible name "BikesExplained home". Favicons and app icons come from the same logo system. The product name is always written BikesExplained.

**THEME-006 [ALL] [P1]** Result type uses three sizes: the headline size, used for exactly one headline per task screen, which may be a word, a percentage, or a ratio (LAYOUT-003); the secondary result size, at most 60% of the headline size; and body text. Nothing else on a task screen uses the headline size. Verdict and severity colors follow A11Y-004 and are never the only carrier of meaning.

## 6.4 Gears Explained

**GX-001 [SPEED, CADENCE]** Gears Explained is the guided lesson, opened from the "How gears work" link (TASK-002) and the start screen link (TASK-001). It shows three linked drawings of the drive side of the Current Setup at its selected gear: the side view, the rear view (seen from behind), and the top-down chainline strip. Part names are always labeled. Drawings follow Section 8.2.

**GX-002 [SPEED, CADENCE]** Shift controls follow FUNC-002 labels. Chainring and sprocket chips follow THEME-004. In Gears Explained, a shift is animated as it happens on a bike: the rear view moves the derailleur sideways at once, and the chain moves to the new sprocket only while the cranks turn. While the drawing is paused, show "Shift waiting. The chain moves when you pedal." with Pedal and Play controls. The shared selected gear (STATE-001, STATE-002) changes when the animated shift completes. Leaving the screen with a shift waiting completes it immediately.

**GX-003 [SPEED, CADENCE]** Results show gear identity (GEAR-004), ratio as wheel turns per pedal turn, distance per pedal turn, the shared speed and cadence from the active input, and the derailleur cage position (swung back, middle, or swung forward). After each shift, show the change from the previous gear. Gears Explained does not show estimated power; it links to Explore Gears for power and ride conditions.

**GX-004 [SPEED, CADENCE]** An "Animation speed" slider sets the drawn pedaling rate for the lesson, labeled in visual terms (Slower, Faster) rather than RPM, so it is not mistaken for the rider's cadence. It never changes calculated values.

**GX-005 [SPEED, CADENCE]** A short lesson panel explains each completed shift in plain words: which sprocket or chainring changed, whether the gear is easier or harder, how ratio and distance per pedal turn changed, how the cage moved and why, and the sideways derailleur motion. A "Things to notice" list tracks these learning goals and marks each one as completed when the user has seen it: a bigger rear sprocket makes pedaling easier; the front chainring works the opposite way; the cage swings to take up or let out chain; the chain moves only while pedaling; cross-chained gears bend the chain sideways.

**GX-006 [SPEED, CADENCE]** Gears Explained uses the Current Setup from the Your bike bar (BIKE-002), and shows the chainring stepper for 1× setups (STEP-001). It never offers setups that violate CFG-001.

## 6.5 Explore Gears

**UX-001 [SPEED, CADENCE]** **[P1]** The headline is the gear ratio (EXP-V01), at the headline size (THEME-006) and in neutral text. Distance per pedal turn, speed, and cadence are secondary results at the secondary size; the active ride input is marked as the entered value. Cadence warning severity styling (Section 7.3) is separate from the headline's neutral style. The setup is shown only in the Your bike bar (BIKE-001). The results do not repeat rider and bike weight, which the TASK-004 summary line already names. **[P2]** Explore Gears uses one reading order: active ride input; drivetrain drawing and gear chips (EXP-005); the headline with the lesson line (EXPL-000) beside it; secondary results; the "Estimate effort" disclosure (LAYOUT-004). Estimated power and its PWR message appear only inside "Estimate effort". Until Phase 2, the v0.10 reading order, shift buttons, and visible power result stay as they are.

**EXP-V01 [SPEED, CADENCE]** The headline is the gear ratio, with "One pedal turn turns the wheel {ratio} times." below it. After a shift, add "{p}% easier than the last gear" or "{p}% harder than the last gear" from the change in ratio; 1% or less reads "Nearly the same as the last gear".

**EXP-V02 [SPEED, CADENCE]** Distance per pedal turn, speed, and cadence are secondary results. Cadence keeps its CAD-001 to CAD-004 guidance. The lesson line, drawing, speed or cadence input, grade, and power are unchanged.

**EXP-V03 [SPEED, CADENCE]** The rear chips run from the largest sprocket to the smallest, left to right, with "Easier" at the start of the row and "Harder" at the end, as on Compare. The shift buttons stay. The rest of EXP-005 is not built yet.

**UX-002 [SPEED, CADENCE]** Explain ratio as wheel turns per pedal turn and cadence as pedal revolutions per minute. Keep Set cadence instead and Set speed instead secondary. Collapse View all gears initially. Put gear inches, wheel RPM, gear range, and setup details in expanded views. Use conditional goal-specific interpretation, never a universal best-gear score or a claim that a manageable cadence proves adequate fitness.

**EXP-003 [SPEED, CADENCE]** The "Change gears" heading row also holds a two-option view toggle, Side and Behind, styled per THEME-004, with Side selected by default. Side shows the compact side view without part labels; Behind shows the rear view only. The choice persists across screens (STATE-010). The chainline strip appears only in Gears Explained.

**EXP-004 [SPEED, CADENCE]** Below the drawing, a "How gears work" link opens Gears Explained at the same setup and gear, with the description "Labeled views from the side, behind, and above." It navigates within the app shell (NAV-002), not to a new browser tab.

**EXP-005 [SPEED, CADENCE] [P2]** (v0.12 builds only the rear-chip order and its end labels, EXP-V03.) Explore Gears selects gears with tooth chips only. Front chips list the small ring first; rear chips list sprockets from largest (easiest) to smallest (hardest), left to right, so both rows read from easier to harder. Each row carries an "Easier" label at its start and a "Harder" label at its end. Each row is a radio group: arrow keys move the selection, and each chip's accessible name gives its teeth and position, for example "28-tooth rear sprocket, gear 3 of 12". There are no Easier gear / Harder gear shift buttons on Explore Gears (FUNC-002). For 1× setups the front row is replaced by the chainring stepper (STEP-001). Chips meet A11Y-005 and RESP-004.

**EXP-006 [SPEED, CADENCE] [P2]** Below 600 CSS px the drawing is at most 200 CSS px tall, keeping its aspect ratio, so the gear chips and the headline (or the result strip, LAYOUT-002) are visible together.

## 6.6 Compare Bikes

In this section p is CALC-C01, q is CALC-C02, A is Current Setup, and B is Comparison Setup. `Compare Option A reference.html` in docs/ is the approved visual reference, December 26, 2026; the text and rules here win if they differ.

**CMP-V01 [ALL] Page order.** H1 "Compare two setups", then "See how another bike or a gearing change stacks up against yours." Input column: "Your bike" card, then "Compare with" card. Results column: headline, gear chart, table. Below both, full width: "Compare one gear at a time" (collapsed), "View all gears compared" (collapsed, CMP-S02 unchanged), Next row. LAYOUT-001 widths and sticky rules still apply.

**CMP-V02 [ALL] No bike bar here.** The Your bike bar (BIKE-001) is not shown on this screen, because the "Your bike" card does its job. It stays on every other screen.

**CMP-V03 [ALL] "Your bike" card.** Holds the Current Setup preset dropdown labeled "Bike or gearing", the line "Shared with the other tabs.", Edit, "Help me identify my gearing" (collapsed; it opens with the SETUP-003 sequence status line, for example "Verified sequence (…); confirm your components."), and "Wheels and tires" (collapsed; SETUP-004 to SETUP-006), whose closed line also shows the current size, for example "Wheels and tires · 29×2.4 in" (the familiar name, or the ISO size when there is none), and updates when the bike changes. It changes the same shared Current Setup as the bar on other screens (STATE-012). Any change here sets labelOrigin to user (LABEL-002). When SETUP-005 needs a wheel/tire choice, the choice waits inside "Wheels and tires", which never opens by itself on either card; the SETUP-006 default applies meanwhile.

**CMP-V04 [ALL] "Compare with" card.** The same controls for Comparison Setup, plus "Copy my bike" beside Edit. "Copy my bike" is the MATCH-003 action. Each Edit, help, and wheels control has an accessible name that says which bike it belongs to.

**CMP-V05 [ALL] Names.** On this screen Current Setup is always "Your bike", even while labelOrigin is example. Comparison Setup is {name}: its category and count, for example "Mountain 1×12" or "Custom 2×11". One exception: when it has the same wheel/tire (and measured circumference) as Your bike, is the same category or Custom, and differs only in the chainrings or only in the cassette, {name} is that part plus "version": "46/30 version", "32T version", or "11–34 version". Never show "Comparison Setup". Use {name} in headers, never the full gearing description.

**CMP-V06 [ALL] Headline.** Heading "On the {name}". Headline from CALC-C01: "{p}% easier" or "{p}% harder", or "The same", followed by "in the easiest gear". Then one sentence, using CALC-C01 (p) and CALC-C02 (q):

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

"Same" follows CALC-N04. This table replaces the retired EXPL-009.

**CMP-V07 [ALL] Gear chart, "Every gear, side by side".** Always visible, never collapsed. Two rows, "Your bike" and {name}. Each gear combination is one vertical tick on a shared logarithmic scale of distance per pedal turn, from 0.93 × the smaller minimum to 1.07 × the larger maximum, over a band spanning that bike's range. In Light the band uses the Divider color with a Control boundary outline. Ends are labeled "← Easier" and "Harder →".

- Comparison ticks easier than Your bike's easiest gear, or harder than its hardest, use brand orange in Dark and the Orange text color in Light (THEME-002), and are taller than the other ticks, so they differ by shape as well as color. They keep at least 3:1 contrast against the band. A difference of 0.05% or less does not count. All other ticks use the secondary text color.
- Below the chart, one line with an orange key mark: "{n} gears easier than anything on your bike.", "{n} gears harder than anything on your bike.", or "{n} gears easier and {m} gears harder than anything on your bike." Use "gear" when a count is 1. If there are none, drop the key mark and say "No gear here goes beyond what your bike already has."
- Each row has role="img" and an accessible name with the bike and its easiest and hardest ratios. The line of text carries the meaning, so nothing depends on color.

**CMP-V08 [ALL] Table, "The whole bike, in numbers".** Two rows only. Column headers: blank, "Your bike" with its SETUP-001 compact form, {name} with its compact form, and "{name} is…".

| Row | Line under the label | Each bike's cell | "{name} is…" cell |
| --- | --- | --- | --- |
| Up the hill | Lower gear ratios make climbs easier. | Minimum ratio, with "Easiest gear ratio" below | CALC-C01 as "{p}% easier", "{p}% harder", or "the same", with "in its easiest gear" below |
| Going fast | Higher gear ratios give you more speed. | Maximum ratio, with "Hardest gear ratio" below | CALC-C02 as "{q}% faster", "{q}% slower", or "the same", with "in its hardest gear" below |

Ratios show 2 decimals. The last column is bold. "Faster" and "slower" mean speed at the same pedaling pace. There is no Gear range, distance, cadence, speed, or power row. Below 600 CSS px each row becomes a card with the same content: the two ratios side by side, "Your bike" first, and the "{name} is…" result below them.

Under the table, after the CMP-V09 note when it shows, always say: "Gearing math only. Check that any new part fits your bike." (SITE-002)

**CMP-V09 [ALL] Wheel size note.** Percentages always use development (CALC-C01, CALC-C02), so they include wheel size and can differ from the ratios alone. When the two circumferences differ by more than 0.5%, show below the table:

- Same rim diameter, different tire widths, neither circumference measured: "Percentages include wheel size. With its {wider or narrower} tires, the {name}'s wheels are {taller or shorter} ({B height} vs {A height}), so each gear is about {w}% {harder or easier} than its ratio suggests."
- Every other case: "Percentages include wheel size. The {name}'s wheels are {taller or shorter} ({B height} vs {A height}), so each gear is about {w}% {harder or easier} than its ratio suggests."

Height is CALC-W01, or CALC-W03 when measured: 0.1 in, or whole mm in Metric. {w} is abs(100 × (circumference B / circumference A − 1)), rounded to a whole percent. Round it, never truncate it.

**CMP-V10 [ALL] "Compare one gear at a time".** Collapsed initially. It opens with "Pick a gear on your bike to see the closest match on the other one." It has gear chips for Your bike only, ordered easier to harder as in EXP-005, and changes the shared selected gear. The comparison gear is always the closest match (MATCH-001), so there is no second gear picker, "Match gear" button, or match badge on this screen. Show both GEAR-004 identifiers with their ratios, never RPM. For a 1× bike, hide the front row. Then one message, from the unrounded development difference:

- Within 5%: "These feel nearly identical. That's expected, because this is the closest match. Look at the easiest and hardest gears to see the real difference."
- Otherwise: "This is the closest gear there is, and it's still {d}% {harder or easier}."
- When CMP-V09 shows its note, add: "The ratios don't line up exactly because the wheels are different sizes."

**CMP-V11 [ALL] No ride inputs.** This screen has no speed, cadence, grade, weight, or power, and no TASK-004 summary line, because none of them changes its results. RIDE-008 has no control. Its value is kept so older links still load.

**CMP-V12 [ALL] Default.** The first-visit comparison stays Road against Mountain, as today.

**CMP-S02 [ALL]** One collapsed "View all gears compared" table lists each setup's combinations in ratio-rank order, so lower gears appear higher in both columns. Each cell shows the GEAR-004 identifier with front/rear teeth, ratio, and distance per pedal turn. Rows align by list position only; explain that rows are not equivalent gears. Use a dash for missing rows when counts differ. Mark each selection with text and color, and mark Cross-chained and near-overlap combinations. Use semantic grouped headers, "Your bike" and {name} (CMP-V05), and a keyboard-focusable horizontal-scroll region on narrow screens.

## 6.7 Closest comparison gear

**MATCH-001 [SPEED, CADENCE]** Creating Comparison Setup or selecting a new comparison preset selects the combination minimizing abs(comparison development − current development), using each wheel and unrounded values. For differences tied within 0.000001 m per pedal turn, prefer no generic cross-chain advisory, then lower ratio rank. Preserve Current Setup and ride inputs. If Current Setup lies outside the comparison range, choose the nearest endpoint and show the CMP-V10 "closest gear there is" message. Missing circumference follows ERR-004.

**MATCH-002 [ALL]** The comparison gear is always the MATCH-001 gear. Match again whenever the current gear, either setup, or either wheel changes, and after a link loads. The match describes distance similarity, not fitness or component compatibility. Compare Bikes has no second gear picker, "Match gear" button, or match badge (CMP-V10). Highlight both gears in the "View all gears compared" table.

**MATCH-003 [ALL]** "Copy my bike", on the "Compare with" card (CMP-V04), copies components, tire/circumference, bike weight, and selected tooth pair once into an independent Comparison Setup. This is the only general setup-copy action. Subsequent component edits follow FUNC-007. Upgrade results are gearing calculations and never assert that parts fit or shift correctly together.

## 6.8 Plan a Climb

**CLIMB-004 [CLIMB] [P1]** Plan a Climb's input column asks for grade (RIDE-002, 0% to +20%) and effort (RIDE-009), then rider weight and bike weight (INPUT-007) after the effort group and its Enter watts field, with target cadence under "More options" (INPUT-002). Results begin with the {label} card, which holds, in order: the heading {label}; the verdict headline, its line, and its sentence (CLIMB-V01); the recommended gear; the "Try this gear" action (CLIMB-002); and "How this was worked out" (CLIMB-V02). When the verdict is Low enough, the recommended gear row shows the GEAR-004 identifier and Easier gears left (CALC-I07). Otherwise the recommended gear is the easiest gear, and the row reads "Use your easiest gear: {GEAR-004 identifier}" with no Easier gears left count. Below the cards, in secondary text: "At this effort you would climb at about {speed}." Required distance per pedal turn (CALC-I03) moves to the CLIMB-007 table caption.

**CLIMB-V01 [CLIMB]** On the {label} card, the headline is the CALC-I09 verdict in words ("Low enough", "Workable", or "Too hard") with its icon, at the headline size. The next line reads "on a {grade}% climb at {an easy, a steady, a hard} effort" (or "at {W} W"). Below it, one sentence says what the verdict means:

- Low enough: "You have a gear easy enough to keep a good pedaling pace."
- Workable: "You can ride it, but you'd be pushing harder and pedaling slower than ideal."
- Too hard: "Even your easiest gear would have you grinding."

This replaced the RPM headline, the "Target {n} RPM" text, and the EXPL-013 sentence.

**CLIMB-V02 [CLIMB]** RPM appears in only two places: a collapsed "How this was worked out" on the {label} card, and the cadence columns of the full table (CLIMB-007). The disclosure reads: "In your easiest gear you'd pedal at about {n} RPM. RPM is how many times the pedals go around in a minute. The target is {target} RPM. {target − 3} RPM or more (up to 3 below the target) counts as low enough, 50 up to {target − 3} as workable, and anything under 50 as too hard." When {n}, rounded to a whole number, would contradict the verdict, show one decimal, rounded down, here and in the full table: 71.5 RPM, not 72, for a Workable setup against a 75 RPM target. Target cadence stays under "More options", where its field label also names RPM.

**CLIMB-V03 [CLIMB]** Alternative cards keep the verdict, recommended gear, and easier gears left, drop "at about {n} RPM", and add the easiest gear ratio against {label}'s, for example "Easiest gear ratio 0.83, 12% easier than now".

**CLIMB-V04 [CLIMB]** EXPL-008 reads: "None of these changes gets your gears low enough for this climb. Bigger rear sprockets, smaller chainrings, or an easier effort would help."

**CLIMB-V05 [CLIMB]** "Compare side by side" (CLIMB-006) opens Compare with that candidate in "Compare with". There is no compare mode to set.

**CLIMB-005 [CLIMB]** Below the {label} card, show at most three alternative cards chosen from the CALC-I08 candidates. "Meets" means the CALC-I09 verdict is Low enough. **[D-10.7]** The letters A, B, and C are internal labels in this specification and the code. They never appear in a visible heading or an accessible name: the headings are "Smallest change that works", "Another way", and "Most room to spare".

| **Case** | **Cards, in order** |
| --- | --- |
| {label} verdict is Low enough | No cards. A collapsed "See easier options" disclosure shows the two meeting candidates with the lowest minimum development, if any |
| At least one candidate meets | **A. Smallest change that works:** the meeting candidate with the largest minimum development. **B. Another way:** the best candidate of the other type (cassette or chainring), being the meeting candidate of that type with the largest minimum development, or, if none of that type meets, the candidate of that type with the lowest minimum development. **C. Most room to spare:** the meeting candidate with the lowest minimum development, if it is not already A or B |
| No candidate meets | Up to two "Closest available" cards: for each type that has candidates, the candidate with the lowest minimum development. Add EXPL-008 below the cards |
| No candidates | No cards. Show: "There's no suggested change for this bike. Compare it with another setup to see what would help." with a link to Compare Bikes |

Ties within 0.000001 m per pedal turn prefer the cassette candidate, then the candidate whose changed part differs least in teeth from Current Setup's part (for a cassette, the change in its largest sprocket; for chainrings, the sum of the changes in each ring), then catalog or preset table order.

**CLIMB-006 [CLIMB]** Each alternative card shows: its heading, without a letter (CLIMB-005); what changes, for example "Bigger cassette: Shimano XT CS-M8100-12 10–51" or "Smaller chainrings: 46/30" or "Smaller chainring: 30T", followed by what stays, for example "Keeps your chainrings and wheels"; the CALC-I09 verdict; recommended gear; Easier gears left; the easiest gear ratio against {label}'s (CLIMB-V03); and the note "Gearing calculation only. Check that your derailleur, chain length, and crank work with this part." with a link to "Will it fit my bike?" (SITE-002). Its action is "Compare side by side", which opens Compare Bikes with that candidate in "Compare with" (CLIMB-V05); the comparison gear there is the closest match (MATCH-002). No card shows a price, brand preference, or shopping link.

**CLIMB-007 [CLIMB]** Below the cards, a collapsed disclosure "Show all {N} setups compared" holds the full table, with columns in this order: Setup; Recommended gear; Cadence in that gear; Easier gears left; Verdict (CALC-I09); Cadence in lowest gear (secondary styling); Action. Its caption states the required distance per pedal turn (CALC-I03). A note below it states the CALC-I09 bands with the numbers for the current target. Row groups: {label} first, then every CALC-I08 candidate (cassette group, then chainring group), then the four PRESET-001 baselines under "Other bike types, for reference", each evaluated with its own wheel. {N} counts all rows.

**CLIMB-002 [CLIMB]** The {label} card has a "Try this gear" action. It selects the recommended tooth pair as the current gear, sets SPEED mode with desired speed equal to the solved climbing speed (FUNC-017 applies if it exceeds RIDE-007), keeps the shared grade, opens Explore Gears, and announces what changed. "Compare side by side" (CLIMB-006) and the full-table Action never change Current Setup components; baseline rows apply SETUP-006 for the wheel.

**CLIMB-003 [CLIMB]** When RIDE-009 is Enter watts, show beside the power target the PWR message (Section 7.1) for the target power divided by rider mass, worded for a sustained climb, for example, with the default 175 lb rider, "180 W is very hard for most recreational riders on a sustained climb." This describes the target, not the rider. Effort options carry their own descriptions (INPUT-002) and show no PWR message.

**CLIMB-008 [CLIMB]** Card verdicts, recommended gears, and selection update live when grade, effort, target cadence, weights, physics, or the bike change, with one polite announcement per committed change (A11Y-003), which reads the verdict headline, its line, and its sentence (CLIMB-V01), then the outcome, never RPM. When nothing meets, the outcome begins "No change gets your gears low enough for this climb." Card order follows CLIMB-005 only; never reorder cards by any other score.

**CLIMB-009 [CLIMB] [P2]** Beside the grade field, a row of four grade buttons sets RIDE-002 in one press: "Gentle 3%", "Moderate 6%", "Steep 10%", and "Very steep 15%". The button whose value equals the committed grade shows the THEME-004 selected state with aria-pressed; typing any other value leaves none selected. The names match the Explore Gears grade legend.

## 6.9 Links between screens

**LINK-001 [ALL]** Links between screens open the destination in the same app shell with the current setup and gear (NAV-002), and never in a new browser tab.

**LINK-002 [SPEED, CADENCE]** A Cross-chained label in Explore Gears offers "Why?", opening Gears Explained scrolled to the chainline strip. Low-cadence guidance that suggests an easier gear offers "How easier gears work", opening Gears Explained at its lesson panel.

**LINK-003 [SPEED, CADENCE]** Gears Explained ends with an "Explore gears" button, opening Explore Gears at the same setup and gear, and a link to the start screen.

## 6.10 Links with the rest of the site

**SITE-001 [ALL]** Content pages link into the calculator with a preset already loaded, using an ordinary link (FUNC-011) with labelOrigin example: each bike type page opens Explore Gears at that category's baseline preset; the "Easier climbs" upgrade page and quiz results for hilly areas open Plan a Climb; the buying-used page opens Compare Bikes with both bikes loaded. Content pages that teach gearing may link to the start screen.

**SITE-002 [ALL]** The calculator links out: Gears Explained links to the /gears/ primer, Plan a Climb links to the "Easier climbs" upgrade page, and Compare Bikes and every Plan a Climb alternative card link to "Will it fit my bike?" beside the statement that compatibility is not checked (CMP-V08, CLIMB-006). Until that page exists, Compare Bikes shows the CMP-V08 statement alone and the climb cards show the page name as plain text; the links come with the page.

**SITE-003 [ALL]** Calculator terms link to the site glossary on first use on each screen, starting with Cross-chained (GEAR-003), then distance per pedal turn, cadence, ratio, and gear range.

**SITE-004 [ALL]** Calculator screens show the site's rotating quote band below the tool, never between controls and results, drawing from the gears and mindset tags. Below the quote band, a small footer of site links (the site's main sections, Privacy, and Terms) closes every calculator screen.

## 6.11 Answer-first layout

These five rules govern every task screen (Plan a Climb, Compare Bikes, Explore Gears). Width classes: narrow is below 600 CSS px, medium is 600 to 1023 CSS px, and wide is 1024 CSS px and wider.

**LAYOUT-001 [ALL] [P1] The answer stays in view of the controls that change it.** At wide widths, each task screen uses two columns inside a centered container no wider than 1440 CSS px, with at least 24 CSS px side padding: an input column of 40% (at least 360 CSS px) and a results column of 60%. The results column is sticky, with a top offset of 16 CSS px (the site header scrolls away with the page and is not sticky), whenever it is shorter than the viewport below the header; otherwise it scrolls with the page. Content that spans both columns follows them: full tables (CLIMB-007, CMP-S02, View all gears), the Next row (TASK-006), the quote band, and the footer (SITE-004).

| **Screen** | **Input column** | **Results column** |
| --- | --- | --- |
| Plan a Climb | Grade (and CLIMB-009 buttons), effort, weights, More options | {label} card, alternative cards stacked, EXPL-008 text, climbing speed line |
| Compare Bikes | "Your bike" card, "Compare with" card | CMP-V06 headline, gear chart (CMP-V07), table (CMP-V08) |
| Explore Gears | Active ride input, drawing, gear controls | Headline with lesson line, secondary results, estimated power with Ride conditions (grade) directly below it in Phase 1, "Estimate effort" holding both in Phase 2. Setup details goes below both columns, after View all gears |

At narrow and medium widths the screen is one column in TASK-003 reading order, with the result strip (LAYOUT-002). Gears Explained keeps its own layout (RESP-001). Measured on a fresh load with defaults and the bike chip collapsed: at 1440 × 900 and 1280 × 720 CSS px, each task screen's headline (LAYOUT-003) is entirely inside the viewport without scrolling; at 390 × 844 CSS px, at every scroll position where any input of the task is visible, either the whole headline or the result strip is visible too.

**LAYOUT-002 [ALL] [P1] Result strip at narrow and medium widths.** Below 1024 CSS px, a result strip, one line where the text fits, sticks to the top of the viewport whenever the task's headline number is not entirely inside the viewport, and hides once all of it is visible. Both may show for a moment while the number scrolls into view; that is intended, because a partly visible number cannot be read. Visibility is driven by an IntersectionObserver, not by polling scroll position. The strip is 44 to 56 CSS px tall, shows the verdict icon where the task has a verdict (A11Y-004), and reads:

| **Screen** | **Strip text** | **Example with defaults** |
| --- | --- | --- |
| Plan a Climb | {verdict} · {grade}% climb, {effort} effort (or "at {W} W") | Workable · 5% climb, steady effort |
| Compare Bikes | {name}: {p}% easier in the easiest gear (or harder, or "same easiest gear"). Below 375 CSS px, "in the easiest gear" becomes "uphill"; "same easiest gear" stays | Mountain 1×12: 27% easier in the easiest gear |
| Explore Gears | Gear ratio {ratio} | Gear ratio 1.21 |

The Compare Bikes strip keeps {name} at every width. Text that does not fit on one line wraps and is never cut off. The A11Y-003 announcement keeps the full wording at every width.

The strip is not interactive in Phase 1. It carries aria-hidden="true" and never takes focus, because the same content is in the headline and in the A11Y-003 announcement. Page scroll padding accounts for its height so that a focused control is never hidden beneath it (WCAG 2.2 success criterion 2.4.11, Focus Not Obscured (Minimum)). It appears and disappears without motion under prefers-reduced-motion, and otherwise with a fade of at most 150 ms.

**LAYOUT-003 [ALL] [P1] Each task leads with one headline.** The headline is the one word, percentage, or ratio at the THEME-006 headline size, with its TASK-005 sentence. Plan a Climb: the verdict on {label} (CLIMB-V01). Compare Bikes: lowest-gear change (CALC-C01, CMP-V06). Explore Gears: the gear ratio (EXP-V01). RPM, distance per pedal turn, gear range, and gear inches are never the headline.

**LAYOUT-004 [SPEED, CADENCE] [P2] No task opens with an unrequested warning.** On a fresh load with defaults, no power message (PWR-002 to PWR-005), flag (FLAG-001 to FLAG-003), or target band (BAND-001 to BAND-005) is visible on any task screen before the user opens the section that holds it. Compare Bikes meets this rule by having no ride inputs (CMP-V11). Explore Gears puts estimated power, its PWR message, the grade input, and the climbing-target context (POWER-002) in a collapsed disclosure titled "Estimate effort" with the summary "See the power this takes". Once opened it stays open across screens (STATE-010) until Reset. Cadence guidance (Section 7.3) stays beside the gear controls because it is about gearing, not effort. A Plan a Climb verdict is the task's answer and is exempt. Default values do not change **[D-11.5]**.

**LAYOUT-005 [ALL] [P2] No task sends the user to another task to finish.** Every input that changes a task's result is editable on that task's screen, directly or in the Advanced Settings dialog opened from it. No text, button, or link on a task screen sends the user to another task to change an input; Compare Bikes meets this rule by having no ride inputs (CMP-V11). Deliberate navigation stays: the Next row (TASK-006), "Try this gear" (CLIMB-002), "Compare side by side" (CLIMB-006), and links to Gears Explained.

# 7 Guidance and explanations

## 7.1 Power interpretation

**POWER-001 [SPEED, CADENCE]** Label the ordinary result "Estimated power needed" with "Based on selected ride conditions; your actual power may differ." Show watts even when no target context exists. Expanded help explains mechanical pedal power, steady riding, and sensitivity to position, tires/surface, slope, mass, density, and efficiency. Do not infer capability from age, riding history, or speed alone. At fixed speed, shifting changes cadence and pedal force rather than estimated power in this constant-efficiency model. **[P2]** On Explore Gears this result sits inside "Estimate effort" (LAYOUT-004).

**POWER-003 [SPEED, CADENCE]** Beside every positive estimated power in Explore Gears, and for an entered-watts target in Plan a Climb (CLIMB-003), show one generic power message selected by CALC-P10. Show the message only, never the watts-per-kilogram number. Severity increases by tier through styling and an icon, and the message text carries the meaning on its own (A11Y-004). Suppress the message when stopped or when net wheel power is nonpositive.

| **ID and mode** | **CALC-P10, watts per kilogram of rider** | **Message** | **Severity** |
| --- | --- | --- | --- |
| PWR-001 [SPEED, CADENCE, CLIMB] | Below 1.2 | None | None |
| PWR-002 [SPEED, CADENCE, CLIMB] | 1.2 to below 1.6 | Steady effort for many newer riders | Information |
| PWR-003 [SPEED, CADENCE, CLIMB] | 1.6 to below 2.2 | Hard: near the most many newer riders can hold for an hour | Caution |
| PWR-004 [SPEED, CADENCE, CLIMB] | 2.2 through 3.0 | Very hard for most recreational riders | Warning |
| PWR-005 [SPEED, CADENCE, CLIMB] | Above 3.0 | Beyond most recreational riders except for short efforts | Strong warning |

**POWER-004 [ALL]** Basis and limits [Preliminary]. The tiers assume a sex-neutral reference functional threshold power (FTP, roughly the most power a rider can hold for about an hour) of about 2.0 W/kg for a newer rider. That reference lies between the published "untrained" upper limits of 1.90 W/kg for women and 2.23 W/kg for men in the Allen and Coggan classification (Section 11). PWR-002 begins near 60% of the reference, inside the commonly used endurance zone of 56–75% of FTP. The RIDE-009 effort levels sit on the same reference: Easy (1.0 W/kg) is about 50%, Steady (1.4) about 70%, and Hard (1.9) about 95% of it. These are coaching classifications rather than population survey data, the app does not collect sex or fitness, and individual capability varies widely. Present the messages and effort levels as general guidance and never as an assessment of the user.

**POWER-002 [SPEED, CADENCE]** Optional context compares positive estimated power with the explicitly enabled climbing target (CALC-I00). When enabled, the target band below replaces the PWR message beside watts. Keep it secondary and omit it when disabled, stopped, or coasting/braking. These are UX comparison bands, not physiological zones. Use the single set of boundaries below.

| **ID and mode** | **Required power as percent of selected target** | **Label** |
| --- | --- | --- |
| BAND-001 [SPEED, CADENCE] | Below 75% | Well below selected climbing target |
| BAND-002 [SPEED, CADENCE] | 75% to below 90% | Below selected climbing target |
| BAND-003 [SPEED, CADENCE] | 90% through 110% | Near selected climbing target |
| BAND-004 [SPEED, CADENCE] | Above 110% through 130% | Above selected climbing target |
| BAND-005 [SPEED, CADENCE] | Above 130% | Well above selected climbing target |

## 7.2 Mode aware flags

**FLAG-001 [CADENCE]** When positive calculated speed is below 8 mph at exactly 0% grade, show "At your entered cadence, this gear produces a low road speed. Select a harder gear or increase cadence if you want to go faster." This is an optional-speed-goal explanation, not an assertion that the gear is for climbing. The flag is disabled in SPEED and CLIMB modes; speed-mode low-cadence guidance is defined by CAD-001.

**FLAG-002 [SPEED, CADENCE]** When positive required power exceeds 130% of an enabled climbing target at exactly 0% grade, show mode-specific text. SPEED: "Your selected speed requires substantially more estimated power than the selected climbing target. Reducing speed would lower the estimate." CADENCE: "The speed produced by this gear at your entered cadence requires substantially more estimated power than the selected climbing target. An easier gear or lower cadence would reduce speed and the estimate." Do not imply shifting at fixed speed reduces power.

**FLAG-003 [SPEED, CADENCE]** When speed is positive, grade is above 3%, and estimated pedal power is below 40 W, show mode-specific text. SPEED: "Your selected speed gives a low estimated climbing power. Check that the speed matches the climb you want to explore." CADENCE: "This gear at your entered cadence gives a low estimated climbing speed and power. Check that the cadence matches the climb you want to explore." Do not ask a speed-mode user to correct an input they did not enter.

**GUIDE-001 [SPEED, CADENCE]** Flags and power messages are advisory and never block selection, change values, or open a modal. Suppress them while stopped or when net wheel power is nonpositive. Keep cadence advice beside its gear selector and power context beside watts. Show at most one flag: FLAG-002, then FLAG-003, then FLAG-001 in priority order. When FLAG-002 appears, omit the redundant BAND-005 text while retaining numeric power. These conditions do not classify physiological plausibility. **[P2]** Flags appear inside "Estimate effort" (LAYOUT-004).

## 7.3 Cadence guidance

| **ID and mode** | **Cadence while moving and pedaling** | **Heading** |
| --- | --- | --- |
| CAD-001 [SPEED, CADENCE] | Below 50 RPM | Very slow pedaling |
| CAD-002 [SPEED, CADENCE] | 50 through 100 RPM | No warning |
| CAD-003 [SPEED, CADENCE] | Above 100 through 120 RPM | Fast pedaling |
| CAD-004 [SPEED, CADENCE] | Above 120 RPM | Very high cadence |

**GUIDE-002 [SPEED]** Low-cadence advice suggests an easier gear: "Choose an easier gear to pedal faster at your selected speed," followed by the LINK-002 link. At the easiest gear, say "This setup is already in its easiest gear. A higher target speed would increase cadence, but would also change estimated power." For high cadence with a harder gear available, say "Choose a harder gear or reduce your target speed." At the hardest gear, say "This setup is already in its hardest gear. A lower target speed would reduce cadence." Determine endpoints by development, not a visual index.

**GUIDE-003 [CADENCE]** Low-cadence advice says "Increase the entered cadence if you want to pedal faster." High-cadence advice says "Lower the entered cadence if you want to pedal more slowly." Do not suggest that shifting changes the entered cadence. Cadence warnings do not claim the selected cadence or power is sustainable or unsustainable for a particular rider.

**GUIDE-004 [SPEED, CADENCE]** At zero speed show zero cadence, zero power, and "Stopped"; suppress cadence warnings and coasting text. For a moving descent label cadence as the rate needed to pedal at that speed; coasting does not require it. If net wheel power is nonpositive, show the coast/brake explanation and suppress pedaling-cadence warnings. If pedal power is positive, warnings describe pedaling at that speed and never claim the rider must pedal while coasting. Retain actual derived values, including values outside editable ranges.

## 7.4 Lesson line and explanations

**EXPL-000 [SPEED, CADENCE]** One short lesson line sits directly beside the primary results in Explore Gears and updates after every shift. It states the central lesson, not the tooth change, which the selected-gear label already shows. Validation messages, cadence warnings, and power messages remain separate. Do not stack previous messages. Coasting and stopped interpretations (EXPL-006, GUIDE-004) take precedence. Initial text on load and after reset:

- SPEED: "At the same speed, an easier gear makes you pedal faster with less force on each stroke. Estimated power stays the same in this model."

- CADENCE: "At the same pedaling pace, an easier gear makes you go slower and need less power."

**EXPL-001 [SPEED, CADENCE]** After a ratio decrease greater than 1%: SPEED "Easier gear: you pedal faster, with less force on each stroke. At the same speed, power stays the same." CADENCE "Easier gear: at the same pedaling pace, you go slower and need less power." **EXPL-002 [SPEED, CADENCE]** After a ratio increase greater than 1%: SPEED "Harder gear: you pedal slower, with more force on each stroke. At the same speed, power stays the same." CADENCE "Harder gear: at the same pedaling pace, you go faster and need more power." In CADENCE mode, omit the power clause when estimated power is zero both before and after the shift. Never call an easier gear a reduction in required power at fixed speed.

**EXPL-003 [SPEED, CADENCE]** A ratio change of 1% or less says "Nearly the same gear: the overall ratio barely changed." Mention chainline or preparation for the next shift only when applicable to the actual change. **EXPL-004 [CADENCE]** For an increased or decreased cadence, explain that the same gear gives correspondingly higher or lower road speed. **EXPL-010 [SPEED]** After a valid desired-speed change use exactly "Cadence and power changed to reflect the new speed."

**EXPL-005 [SPEED, CADENCE]** A grade increase explains that the ordinary operating speed stays the same and the estimate reflects the changed slope. Avoid claiming the displayed power must increase when it remains at the zero floor. **EXPL-006 [SPEED, CADENCE]** When moving with nonpositive net wheel power, say gravity can sustain or increase that speed, so pedal power is zero and coasting or braking may be needed. It does not apply while stopped.

**EXPL-007 [ALL]** The Cross-chained explanation says the chain runs at an extreme sideways angle, which may increase noise, friction, or wear, and that the rule is generic and manufacturer guidance varies. **EXPL-008 [CLIMB]** When no candidate meets (CLIMB-005), show below the cards, word for word: "None of these changes gets your gears low enough for this climb. Bigger rear sprockets, smaller chainrings, or an easier effort would help." (CLIMB-V04). The text must never imply that parts fit; it is not a fit recommendation, and the compatibility note on each card (CLIMB-006) says so on screen.

**EXPL-012 [SPEED, CADENCE]** After a chainring step (STEP-003) use one sentence: "A {larger or smaller} chainring {raises or lowers} the ratio of every gear by {p}%, so {SPEED: you pedal {slower or faster} to hold {speed}; CADENCE: you travel {faster or slower} at the same cadence}." The value p is the magnitude of the unrounded change in ratio, displayed under DISPLAY-001. It is identical for every gear in the setup. The sentence follows EXPL-000 and does not stack with earlier explanations.

**EXPL-013 [CLIMB] [P1]** The line under the Plan a Climb headline follows CLIMB-V01. The article before the grade is "an" for 8, 8.5, 11, 11.5, 18, and 18.5% and "a" otherwise. The A11Y-003 announcement reads the verdict, this line, and the CLIMB-V01 sentence.

# 8 Presentation accessibility and validation

## 8.1 Display precision and terms

**DISPLAY-001 [ALL]** Apply this table only at rendering boundaries. Comparisons, matching, state transitions, and calculations use unrounded values. A display round trip returns the same values without drift. Guidance thresholds use unrounded results, even near a displayed boundary.

| **Metric** | **Display** |
| --- | --- |
| Ratio | 2 decimals; 3 in expanded detail |
| Distance per pedal turn and required development | 0.1 ft or 0.01 m per pedal turn |
| Speed | 0.1 mph or 0.1 km/h |
| Cadence and power | Whole RPM and whole watts; one exception for easiest-gear cadence in CLIMB-V02 |
| Power difference | Signed whole watts, for example +4 W |
| Watts per kilogram (CALC-P10, CALC-I00) | Not displayed |
| Wheel size percentage in the CMP-V09 note | Nearest whole percent, rounded, never truncated |
| Wheel height (CMP-V09) | 0.1 in or whole mm |
| Gear range | Nearest whole percent |
| Equivalent required ratio | 2 decimals |
| Gear inches | 1 decimal, detail only |
| Gradient | 1 decimal only when needed |
| Weight | Whole lb or 0.1 kg |
| Percent change, including CALC-C01 and CALC-C02 | Whole percent for absolute change ≥ 10%; otherwise 1 decimal |
| Density | 4 decimals lb/ft³ or 3 decimals kg/m³ |
| Drag area | 2 decimals in either unit system |
| Chainring size | Whole teeth, with T, for example 32T |

**TERM-001 [ALL]** Use "distance per pedal turn" in full in every label, column header, accessible name, and announcement; never the bare "per turn", "/turn", or "per pedal". A pedal turn is one full revolution of the cranks; help text says so once on each screen where the term first appears. Use "easier gear" and "harder gear" for lower and higher ratios in user-facing text; "lower" and "higher" may appear only together with "ratio". The CMP-V08 lines "Lower gear ratios make climbs easier." and "Higher gear ratios give you more speed." follow that rule. Never show "Current Setup" (LABEL-001).

## 8.2 Drivetrain drawings and animation

**[D-F4]** This section is the October 14 drawing model: physically solved geometry with the direction defect corrected.

**ANIM-001 [ALL]** Every drawing shows the drive side with the bike facing right: rear axle on the left, crank on the right. Forward pedaling turns the crank and the rear wheel clockwise on screen, the top chain run moves from the rear sprocket toward the chainring, and the bottom run moves toward the derailleur. This rule corrects the v0.7 schematic, which faced left while turning clockwise, so it appeared to pedal backward.

**ANIM-002 [ALL]** Sprockets, chainrings, and pulleys use pitch radii computed from tooth counts with 12.7 mm chain pitch. Chain length is sized once per setup. The derailleur cage angle is solved from the chain length for each gear, so cage swing is physically consistent; this replaces the v0.7 three-state cage approximation. The derailleur hanger is fixed to the frame.

**ANIM-003 [ALL]** Crank, chainring, chain, rear sprocket, pulleys, and wheel move as one linkage: chain travel equals crank rotation times the chainring pitch radius, and wheel rotation equals chain travel divided by the rear sprocket pitch radius.

**ANIM-004 [SPEED, CADENCE]** In Explore Gears, the drawn pedaling rate is clamp(0.3 × cadence, 10, 30) RPM, further limited to 100 / ratio RPM so the drawn wheel stays at or below 100 RPM and the spokes do not appear to stand still or run backward. Faster calculated cadence still looks faster within the clamp. The motion note reads "Pedaling is slowed down so you can follow the chain." Gears Explained uses GX-004 instead.

**ANIM-005 [SPEED, CADENCE]** While pedaling, a shift completes as the cranks turn: about three-eighths of a crank turn for a rear shift and about one-half turn for a front shift. The changing sprocket outline is highlighted, and the cage swing is shown with an arrow and an outline of the cage's starting position.

**ANIM-006 [SPEED, CADENCE]** In Explore Gears, when not pedaling (stopped, coasting, paused, reduced motion, or screen hidden), the drawing changes gear instantly so it always matches the results. Gears Explained follows GX-002 instead.

**ANIM-007 [SPEED, CADENCE]** Coasting (moving with nonpositive net wheel power): the wheel turns while the crank and chain stay still, at a drawn rate of clamp(0.3 × wheel RPM, 4, 40) RPM, with the note "Coasting: the wheel turns while the cranks and chain stay still." Stopped: everything is still and the note reads "Stopped." Do not present computed pedaling cadence as observed rider activity.

**ANIM-008 [SPEED, CADENCE]** Honor prefers-reduced-motion with static drawings, instant gear changes, and continued numeric updates. The note reads "Reduced motion is on, so the drawing stays still. Numbers update live." Changes to the setting take effect without reload.

**ANIM-009 [SPEED, CADENCE]** Whenever motion is possible, show a Pause motion / Resume motion toggle (aria-pressed) next to the motion note, meeting WCAG 2.2 success criterion 2.2.2 (Pause, Stop, Hide). Hide it when stopped or under reduced motion. While paused, the note reads "Motion paused. Gear changes still show in the drawing."

**ANIM-010 [SPEED, CADENCE]** The rear view shows the derailleur moving sideways so the guide pulley aligns with the selected sprocket. This alignment holds for every supported sprocket count, including 13 (CAT-004).

**ANIM-011 [SPEED, CADENCE]** The chainline strip shows the chain from above, exaggerating sideways offset 2× for visibility, with a label stating the exaggeration; Cross-chained combinations show the bend clearly.

**ANIM-012 [ALL]** A front derailleur is not drawn in Phase 1; front shifts are shown by the chain moving between chainrings.

**ANIM-013 [ALL]** Drawings consume calculated state and never supply numerical results. Advance motion by elapsed time, capping any single frame step at 50 ms so a slow device never jumps or reverses. Selection uses stroke, shape, or text in addition to color.

**ANIM-014 [ALL]** Each drawing has an accessible title and a description updated with the gear, for example "Chain on the 34-tooth chainring and the 28-tooth rear cog. One pedal turn turns the rear wheel 1.21 times." Descriptions are not announced on every frame.

**ANIM-015 [ALL]** Drawn ring and sprocket radii follow ANIM-002, so they increase with tooth count and a chainring step (STEP-003) visibly resizes the ring. Cassette views draw every sprocket of a setup with 5 through 13 sprockets at distinct positions. Drawings are geometrically consistent but not to scale with the rest of the bicycle.

## 8.3 Accessibility and layout

| **ID and mode** | **Requirement** |
| --- | --- |
| A11Y-001 [ALL] | All task cards, task control items, the More button and panel, the bike chip and its dialog, selectors, sliders, inputs, comparison actions, climb cards and disclosures, grade buttons, view toggles, stepper controls, and gear chips work by keyboard with visible focus in both themes |
| A11Y-002 [ALL] | Rings/sprockets expose tooth count and selection; controls expose active unit and mode in accessible labels |
| A11Y-003 [ALL] | Polite result announcements after meaningful changes, never every animation frame; preserve focus |
| A11Y-004 [ALL] | Selection, warnings, flags, power messages, climb verdicts, and comparison states use text or shape as well as color; secondary text retains sufficient contrast |
| A11Y-005 [ALL] | Core touch targets at least 44 × 44 CSS px |
| A11Y-006 [ALL] | Suppressing motion loses no calculation or selection information |
| A11Y-007 [ALL] | Both themes meet THEME-002 contrast minimums for text, icons, focus indicators, and control boundaries |
| A11Y-008 [ALL] | Task control items are navigation links with aria-current="page"; the More button, bike chip button, theme toggle, view toggle, pause toggle, grade buttons, and disclosures expose their state |
| A11Y-009 [ALL] | Climb cards are a list with each card's heading as its accessible name; card order in the DOM matches visual order (CLIMB-005) |
| A11Y-010 [ALL] **[P1]** | The result strip (LAYOUT-002) is aria-hidden, never focusable, and never covers the focused element (WCAG 2.2 success criterion 2.4.11) |
| RESP-001 [ALL] | Desktop keeps the drivetrain drawing dominant with adjacent controls and results on Gears Explained. **[P1]** Task screens at wide widths follow LAYOUT-001: Explore Gears places the drawing in the input column; Plan a Climb stacks the {label} card and alternative cards in the results column. The v0.10 rule placing climb cards in one row at 1280 CSS px and wider is retired |
| RESP-002 [ALL] | Narrow and medium widths follow TASK-003 and LAYOUT-002, then secondary ride conditions and collapsed details; no page-level horizontal overflow; only detailed comparison tables (CMP-S02, CLIMB-007, View all gears) may scroll horizontally. The calculator row never scrolls (NAV-004) |
| RESP-003 [ALL] | No definition, selection, or error recovery depends on hover |
| RESP-004 [ALL] | Gear buttons and chips for setups of up to 13 sprockets wrap within a 320 CSS px viewport without page-level horizontal overflow, and each keeps the A11Y-005 target size |

## 8.4 Invalid and exceptional state

| **ID and mode** | **Condition** | **Behavior** |
| --- | --- | --- |
| ERR-001 [ALL] | Invalid tooth count or missing field | Reject Apply, identify field, retain last valid setup. A rear count outside 5–13 states that range in the message |
| ERR-002 [ALL] | Duplicate teeth | Reject and identify duplicate; sorting is allowed but deduplication is not |
| ERR-003 [ALL] | Invalid numeric draft | Parse the complete string; reject blanks, malformed values, NaN, Infinity, and out-of-range manual input. Retain visible draft and last valid result with an error; slider interactions stay within bounds. Inherited mode values use FUNC-017 |
| ERR-004 [ALL] | Missing wheel information | Show ratio; disable development, speed/cadence derivation, power, and inverse matching; say "Select a wheel/tire size." Defer automatic matching until information is valid; never guess a match |
| ERR-005 [ALL] | Corrupt link state | Reject invalid fields; validate related setup/selection as a unit, fall back to safe defaults, and show a nonblocking notice. Never silently substitute tooth counts within an invalid setup |
| ERR-006 [ALL] | Non-finite calculation | Never render NaN or Infinity; record a diagnostic without personal data and show "Unable to calculate with these settings" |
| ERR-007 [ALL] | Unsupported combination | Keep editable; never silently substitute teeth or claim mechanical compatibility. Drawings still render; a chain that cannot be tensioned is drawn slack without implying a fault |
| ERR-008 [CLIMB] | Bracket or convergence failure | Report calculation failure with ERR-006 wording; do not call the rider's inputs impossible |
| ERR-009 [ALL] | Unknown hash route | Open the start screen with a nonblocking notice; never show a blank page |

# 9 Architecture and release controls

**ARCH-001 [ALL]** Implement calculations and derived guidance as pure TypeScript modules with no React, DOM, animation, network, or storage dependencies. Separate setup, ride, physics, inverse query, and UI state. Results include ratio, development, speed, cadence, pedal power, power tier, and typed mode-specific advisories. The inverse result includes climbing speed, required development, optional reference ratio, the Current Setup result, the CALC-I08 candidate records with recommended gear, easier-gears-left count, and verdict, and the CLIMB-005 card selection. Drivetrain geometry (pitch radii, chain length, cage angle) is a pure module; the side view, rear view, and chainline strip are rendering modules that consume committed state and geometry and expose no calculation outputs. The cassette catalog, including fit groups, is data, not code, and is validated on load against CAT-001, CAT-002, and CAT-006. The approved V10-08 deviation stands: the modules are plain JavaScript with JSDoc types. CALC-C01 and CALC-C02 are pure functions in the same engine module, with unit tests for J1 to J3.

**ARCH-002 [ALL]** Build and verify calculations and validation first, then static gear selection, mode/state transitions, comparison and explanations, then the app shell, tasks, and routes, and finally continuous animation. Keep the model shared across all screens. Usability tuning changes configurable guidance only through a versioned specification update.

Build phases. A requirement tagged **[P1]** or **[P2]** is built in that phase; where only part of a requirement carries the tag, only that part is. Untagged requirements are unchanged from v0.10.

| **Phase** | **Scope, in build order** | **Requirements** | **Acceptance** |
| --- | --- | --- | --- |
| **Phase 1: layout** (built) | 1. Calculator row: task control, More menu, no Home button. 2. Bike chip and narrow-width bike dialog; weights out of the bar into Plan a Climb and Advanced Settings. 3. Wide two-column task layout with sticky results column. 4. Headline type size and the Plan a Climb, Compare Bikes, and Explore Gears headlines. 5. Result strip below 1024 CSS px. 6. Compare Bikes card order (replaced in v0.12). 7. Remove repeated text (Climb card, collapsed cards, the weights line in the Explore results) | NAV-001, NAV-004, TASK-002, TASK-004, TASK-005, THEME-001, THEME-006, BIKE-001 to BIKE-004, INPUT-003, INPUT-007, SETUP-001, LAYOUT-001 to LAYOUT-003, UX-001 (headline part), CALC-C01, CALC-C02, CALC-N04, CLIMB-004, CLIMB-007, EXPL-013, A11Y-010, RESP-001, RESP-002 | AT-086 to AT-092, J1 to J3, and the amended AT-011, AT-059, AT-070, AT-079, AT-081 |
| **Phase 2: task behavior** (not built) | 1. "Estimate effort" disclosure on Explore Gears. 2. Explore Gears tooth chips as the only gear control, front chip order, no shift buttons, compact narrow drawing. 3. Plan a Climb grade buttons | LAYOUT-004, UX-001 (reading order and power), EXP-005, EXP-006, FUNC-002, CLIMB-009, POWER-001, GUIDE-001 | AT-093, AT-094, AT-098, and the amended AT-027, AT-032, AT-061 |
| **v0.12: plain answers** (start now) | 1. Compare two setups. 2. Verdict-led Plan a Climb. 3. Ratio-led Explore Gears | CMP-V01 to CMP-V12, CLIMB-V01 to CLIMB-V05, EXP-V01 to EXP-V03, SETUP-006, LAYOUT-005, and the Section 4 rules listed in Appendix A.7 | K1 to K5, AT-097, AT-099 to AT-109, and the amended tests in Appendix A.7 |

Phase 1 changes no calculation result, fixture, or default value. After Phase 1, run the USABILITY-001 session before Phase 2 is finished, so its findings can change Phase 2.

**ARCH-003 [ALL]** Hash routing needs no host fallback for screen routes. Hosting configuration for the /calculator to /calculator/ redirect and any path-form redirects (NAV-002) is part of the release, not a manual step.

## 9.1 Security requirements

Security controls apply in every input mode. Their operational verification record is the separate Bike App Security Checklist in 01 Project Management. This specification defines required behavior, not completion status.

| **ID and mode** | **Control** | **Requirement** | **Gate** |
| --- | --- | --- | --- |
| SEC-001 [ALL] | Browser-first execution | Gearing calculations, inverse solving, comparison logic, drawing state, and educational explanations run client-side wherever practical. | Required |
| SEC-002 [ALL] | No Phase 1 user accounts | Do not implement registration, login, password handling, sessions, or user identity in Phase 1. | Required |
| SEC-003 [ALL] | No Phase 1 application database | Do not deploy an application database or server-side user-state store. Browser-local storage holds only the theme choice (FUNC-012) and optional non-sensitive configuration that the user can clear. | Required |
| SEC-004 [ALL] | No sensitive data collection | Phase 1 shall not request or persist passwords, payment data, health data, precise location, government identifiers, or other sensitive personal information. Rider weight stays in the browser and in links the user chooses to share. | Required |
| SEC-005 [ALL] | Private source repository | The development repository remains private through Phase 1 unless a deliberate decision is made to open-source the project. | Required |
| SEC-006 [ALL] | No secrets in source | Passwords, API keys, tokens, private keys, and cloud credentials may not be hardcoded, committed, placed in documentation, or included in screenshots. Local secrets use ignored environment files; production secrets use the hosting platform secret store if ever needed. | Required |
| SEC-007 [ALL] | Minimize dependencies | Prefer platform and framework capabilities over unnecessary packages. Every added dependency must have a clear purpose; production dependency versions are locked reproducibly. | Required |
| SEC-008 [ALL] | Automated dependency scanning | Continuous integration or repository automation scans direct and transitive dependencies for known vulnerabilities on changes and on a recurring basis. | Required before beta |
| SEC-009 [ALL] | Automated source-code scanning | Static security analysis runs automatically on pull requests or equivalent pre-release changes and on the production branch. | Required before beta |
| SEC-010 [ALL] | Automated secret scanning | Repository history and new pushes are scanned for credentials and tokens; a detected secret is treated as compromised and rotated rather than merely deleted from the latest file. | Required before beta |
| SEC-011 [ALL] | Strict input validation | All editable numeric and drivetrain inputs, route hashes, and link fields are validated for type, finite value, allowed range, length, and duplicate/invalid tooth-count conditions before use. Invalid state never reaches the calculation engine. | Required |
| SEC-012 [ALL] | Safe rendering of user-entered text | Do not render user-controlled content as executable HTML. Avoid unsafe HTML injection APIs; any future exception requires documented sanitization and security review. | Required |
| SEC-013 [ALL] | Third-party resources are exceptional | Do not add advertising, analytics, widgets, tag managers, hosted fonts, or other third-party scripts or resources unless their product value and data/security implications have been reviewed. Fonts are self-hosted (THEME-003). | Required |
| SEC-014 [ALL] | Local development is local by default | Development servers bind to localhost by default. Do not expose a development port to the public Internet or bind to all interfaces unless there is a documented, temporary need. | Required |
| SEC-015 [ALL] | HTTPS and browser security headers | Production is HTTPS-only. Configure appropriate browser protections, including a restrictive Content Security Policy that allows scripts, styles, fonts, and images from the site's own origin only, MIME sniffing protection, clickjacking protection, and a deliberate referrer policy. Deliver the policy as an HTTP header rather than a meta tag. | Required before public beta |
| SEC-016 [ALL] | Administrative MFA/passkeys | Repository, hosting, DNS, domain registrar, and other production-administration accounts use MFA (multi-factor authentication) or passkeys where the service supports them. | Required before public beta |
| SEC-017 [ALL] | Least-privilege deployment credentials | CI/CD (continuous integration and deployment) and deployment tokens receive only the permissions needed for their task and are not reused as personal administrator credentials. | Required before beta |
| SEC-018 [ALL] | Separate preview and production | Experimental builds use preview/development environments. Production configuration and credentials are not used for ordinary development testing. | Required before beta |
| SEC-019 [ALL] | Security update discipline | Supported OS, browser, IDE, runtime, framework, and dependencies are kept current. Known security updates are not deferred without an explicit reason. | Required |
| SEC-020 [ALL] | Recoverability | Source control history, reproducible builds, and a documented rollback path allow the last known-good production release to be restored. | Required before beta |
| SEC-021 [ALL] | Development-workstation baseline | The primary development PC keeps Bitdefender real-time protections active, Windows and development tools updated, screen/login protection enabled, and full-disk encryption enabled where available. | Required |

**SEC-GATE [ALL]** Before beta release, verify applicable SEC controls or record explicit approved exceptions in the operational checklist with evidence, owner, and verification date. No known Critical or High vulnerability may remain without documented acceptance. A new backend, account system, application database, uploaded user content, or third-party service requires scope and security review before implementation. Maintain the security checklist separately from feature acceptance; prototype review is not release approval.

# 10 Verification

Tests below are verification scenarios for the referenced requirements. They do not override their definitions. Perform numerical checks before display rounding, then verify displayed values and interaction behavior. This publication does not claim that an implementation has passed them.

Fixture values carried from v0.9 were recomputed from the Section 4 formulas with the Section 2 defaults and the Section 3 baselines on November 14, 2026, using an independent implementation of the model. The v0.10 fixtures E1–E3 and CL1–CL4 were computed on December 3, 2026 with a separate independent implementation of Section 4. The v0.11 fixtures J1–J3 were computed on December 19, 2026 with a further independent implementation of CALC-W01, CALC-W02, CMP-D01, CMP-D02, CALC-C01, CALC-C02, and CALC-G10.

## 10.1 Numerical fixtures

**V1–V9 [CADENCE]** use defaults in Section 2 except as shown. Tire size is ISO width-BSD. Values below are rounded display references; the unrounded formula result is the test oracle. Power context is tested separately so fixtures do not embed obsolete flags.

| **Vector** | **Gear and tire** | **RPM** | **Grade** | **Development ft per pedal turn** | **Speed mph** | **Power W** |
| --- | --- | --- | --- | --- | --- | --- |
| V1 | 34×34; 28-622 | 80 | 0% | 7.0 | 6.4 | 19 |
| V2 | 34×28; 28-622 | 80 | 6% | 8.5 | 7.7 | 212 |
| V3 | 34×34; 28-622 | 80 | 6% | 7.0 | 6.4 | 172 |
| V4 | 50×11; 28-622 | 90 | 0% | 31.8 | 32.5 | 839 |
| V5 | 50×11; 28-622 | 90 | −10% | 31.8 | 32.5 | 0 |
| V6 | 40×44; 40-622 | 75 | 8% | 6.6 | 5.6 | 196 |
| V7 | 32×51; 61-622; bike 30 lb | 70 | 10% | 4.8 | 3.8 | 169 |
| V8 | 40×46; 40-622 | 75 | 8% | 6.3 | 5.4 | 187 |
| V9 | 40×10; 40-622 | 90 | 0% | 28.9 | 29.6 | 645 |

**I1–I6 [CLIMB]** use rider 190 lb, bike 22 lb, Enter watts at 180 W, 75 RPM target cadence, and default physics. Match among the Section 3 baseline presets using each wheel.

| **Vector** | **Grade** | **Speed mph** | **Required development m per pedal turn** | **Matching baseline presets** |
| --- | --- | --- | --- | --- |
| I1 | 8% | 4.8 | 1.72 | Mountain only |
| I2 | 10% | 3.9 | 1.41 | None; Mountain lowest gear implies about 72 RPM |
| I3 | 12% | 3.3 | 1.19 | None; Mountain lowest gear implies about 61 RPM |
| I4 | 15% | 2.7 | 0.96 | None; Mountain lowest gear implies about 49 RPM |
| I5 | 5% | 7.2 | 2.57 | All four |
| I6 | 6% | 6.2 | 2.21 | All four |

**RG1–RG12 [CLIMB]** check CALC-I06 and CALC-I07 on the I-vectors against the Section 3 baselines.

| **ID** | **Vector and setup** | **Recommended gear** | **Cadence RPM** | **Easier gears left** |
| --- | --- | --- | --- | --- |
| RG1 | I1, Road · 2×12 | Small ring, gear 1 · 34 × 36 | 64.3 | 0 |
| RG2 | I1, Gravel · 2×10 | Small ring, gear 1 · 30 × 34 | 66.4 | 0 |
| RG3 | I1, Gravel · 1×12 | Gear 1 · 40 × 44 | 64.5 | 0 |
| RG4 | I1, Mountain · 1×12 | Gear 2 · 32 × 45 | 77.8 | 1 |
| RG5 | I5, Road · 2×12 | Small ring, gear 3 · 34 × 28 | 74.5 | 2 |
| RG6 | I5, Gravel · 2×10 | Small ring, gear 3 · 30 × 26 | 75.8 | 2 |
| RG7 | I5, Gravel · 1×12 | Gear 3 · 40 × 32 | 69.9 | 2 |
| RG8 | I5, Mountain · 1×12 | Gear 5 · 32 × 28 | 72.2 | 4 |
| RG9 | I6, Road · 2×12 | Small ring, gear 2 · 34 × 32 | 73.4 | 1 |
| RG10 | I6, Gravel · 2×10 | Small ring, gear 2 · 30 × 30 | 75.3 | 1 |
| RG11 | I6, Gravel · 1×12 | Gear 2 · 40 × 38 | 71.6 | 1 |
| RG12 | I6, Mountain · 1×12 | Gear 4 · 32 × 33 | 73.3 | 3 |

**E1–E3 [CLIMB]** check effort levels (CALC-I00) and verdicts (CALC-I09) on the fresh-load defaults: Road baseline (50/34, 11–36, 28-622), rider 175 lb, bike 22 lb, 5% grade, 75 RPM target cadence, default physics.

| **ID** | **Effort** | **Selected power W** | **Speed mph** | **Required development m per pedal turn** | **Recommended gear** | **Cadence RPM** | **Lowest-gear cadence RPM** | **Verdict** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| E1 | Easy | 79.4 | 3.5 | 1.26 | Small ring, gear 1 · 34 × 36 | 47.1 | 47.1 | Too hard |
| E2 | Steady (default) | 111.1 | 4.9 | 1.75 | Small ring, gear 1 · 34 × 36 | 65.2 | 65.2 | Workable |
| E3 | Hard | 150.8 | 6.5 | 2.33 | Small ring, gear 2 · 34 × 32 | 77.2 | 86.9 | Low enough, 1 easier gear left |

E2 is the result a first-time visitor sees on Plan a Climb: the default example bike is Workable, not Low enough, at a steady effort on a 5% climb, so an alternative card appears on first load: 46/30 (73.9 RPM) is Low enough and is "Smallest change that works". Under CLIMB-V01 its headline reads "Workable", "How this was worked out" gives 65 RPM, and its recommended gear row reads "Use your easiest gear: Small ring, gear 1 · 34 × 36". Under E3 the headline reads "Low enough", the disclosure gives 87 RPM, and the recommended gear row shows Small ring, gear 2 · 34 × 32 with 1 easier gear left (77 RPM in the full table).

**CL1–CL4 [CLIMB]** check card selection (CLIMB-005) independently of catalog data. Each uses the E-fixture defaults with the effort and grade shown, and a test-supplied candidate list in place of CALC-I08: cassettes 11–34 (shimano_r7100_12_11_34), 11–44 (sram_pg1231_12_11_44), and 10–51 (shimano_m8100_12_10_51) on 50/34; chainrings 48/31 and 46/30 with the 11–36 cassette; all on 28-622. The list tests the selection logic only and implies nothing about compatibility.

| **ID** | **Effort, grade** | **{label} verdict** | **Cards shown, in order** |
| --- | --- | --- | --- |
| CL1 | Steady, 5% | Workable (65.2 RPM) | A: 46/30, Low enough, Small ring, gear 1 · 30 × 36 at 73.9 RPM, 0 left. B: 11–44, Low enough, Small ring, gear 1 · 34 × 44 at 79.7 RPM, 0 left. C: 10–51, Low enough, Small ring, gear 3 · 34 × 39 at 70.6 RPM, 2 left |
| CL2 | Hard, 8% | Workable (58.0 RPM) | A: 10–51, Low enough, Small ring, gear 2 · 34 × 45 at 72.6 RPM, 1 left. B: 46/30, Workable, 30 × 36 at 65.8 RPM. No C (it would equal A) |
| CL3 | Hard, 5% | Low enough (Small ring, gear 2 · 34 × 32 at 77.2 RPM) | No cards; "See easier options" holds 10–51 and 11–44 |
| CL4 | Steady, 8% | Too hard (43.0 RPM) | Closest available: 10–51, Workable, Small ring, gear 1 · 34 × 51 at 60.9 RPM. Closest available: 46/30, Too hard, 30 × 36 at 48.7 RPM. EXPL-008 shown |

**J1–J3 [SPEED, CADENCE]** check the whole-setup changes (CALC-C01, CALC-C02), with {label} the Road baseline (50/34, 11–36, 28-622). Values are display references; unrounded values are the oracle.

| **ID** | **Comparison Setup** | **Lowest distance per pedal turn, m ({label} / Comparison)** | **Highest, m ({label} / Comparison)** | **CALC-C01** | **CALC-C02** |
| --- | --- | --- | --- | --- | --- |
| J1 | Mountain baseline (32, 10–51, 61-622) | 2.0117 / 1.4666 | 9.6818 / 7.4795 | +27.097 | −22.747 |
| J2 | Road 50/34 with 11–34 (shimano_r7100_12_11_34, 28-622) | 2.0117 / 2.1300 | 9.6818 / 9.6818 | −5.882 | 0.000 |
| J3 | Gravel 2×10 baseline (46/30, 11–34, 40-622) | 2.0117 / 1.9459 | 9.6818 / 9.2226 | +3.267 | −4.743 |

**K1–K5 [ALL]** check the Compare Bikes display (CMP-V06 to CMP-V09) with Your bike at the Road baseline (50/34, 11–36, 28-622):

| ID | Compare with | Easiest ratios | Up the hill | Hardest ratios | Going fast | Wheel note |
| --- | --- | --- | --- | --- | --- | --- |
| K1 | Mountain 1×12 (32, 10–51, 61-622) | 0.94 / 0.63 | 27% easier | 4.55 / 3.20 | 23% slower | Wider tires, taller, 29.3 in vs 26.7 in, about 10% harder |
| K2 | Road 2×12 (50/34, 11–34, 28-622) | 0.94 / 1.00 | 5.9% harder | 4.55 / 4.55 | the same | None |
| K3 | Gravel 2×10 (46/30, 11–34, 40-622) | 0.94 / 0.88 | 3.3% easier | 4.55 / 4.18 | 4.7% slower | Wider tires, taller, 27.6 in vs 26.7 in, about 4% harder |
| K4 | Mountain 2×10 (36/22, 11–36, 57-584) | 0.94 / 0.61 | 33% easier | 4.55 / 3.27 | 26% slower | Different rims, so no tire wording: taller, 27.5 in vs 26.7 in, about 3% harder |
| K5 | Copy my bike | 0.94 / 0.94 | the same | 4.55 / 4.55 | the same | None |

| **Range vector [ALL]** | **Setup** | **Minimum ratio** | **Maximum ratio** | **Display range** |
| --- | --- | --- | --- | --- |
| GR1 | 50/34; 11–36 (Road baseline) | 0.944 | 4.545 | 481% |
| GR2 | 50/34; 11–28 | 1.214 | 4.545 | 374% |
| GR3 | 40; 11–44 (Gravel 1× baseline) | 0.909 | 3.636 | 400% |
| GR4 | 32; 10–51 (Mountain baseline) | 0.627 | 3.200 | 510% |
| GR5 | 40; 10–46 | 0.870 | 4.000 | 460% |
| GR7 | 48/35; 10–36 | 0.972 | 4.800 | 494% |
| GR8 | 40; 10–45 | 0.889 | 4.000 | 450% |
| GR9 | 46/30; 11–34 (Gravel 2× baseline) | 0.882 | 4.182 | 474% |

GR6 is retired. In the October 15 edition it covered 40 with 11–44, which is now the Gravel 1× baseline and therefore identical to GR3.

S1 [SPEED] has development 5 m per pedal turn and speed 5 m/s: cadence 60 RPM. S2 [SPEED] doubles development at that speed: cadence 30 RPM with identical power. S3 [SPEED] uses the fresh-load defaults (Road, 7 mph, 5%, rider 175 lb, bike 22 lb): FUNC-006 selects Small ring, gear 3 · 34 × 28 at about 72.59 RPM, estimated power about 163 W, message PWR-003, with two easier gears available on that chainring. Under LAYOUT-004 (Phase 2) that message sits inside the collapsed "Estimate effort" disclosure on a fresh load. S4 [SPEED] uses 50×11, 28-622 at 6.4 mph: cadence about 17.73 RPM; the low-cadence warning applies and FLAG-001 does not.

**PT1–PT6 [SPEED]** use the S3 defaults with only the grade changed.

| **ID** | **Grade** | **Estimated power W** | **W/kg of rider (not displayed)** | **Message** |
| --- | --- | --- | --- | --- |
| PT1 | 0% | 22 | 0.28 | PWR-001, none |
| PT2 | 3% | 107 | 1.34 | PWR-002 |
| PT3 | 4% | 135 | 1.70 | PWR-003 |
| PT4 | 5% | 163 | 2.05 | PWR-003 |
| PT5 | 6% | 191 | 2.41 | PWR-004 |
| PT6 | 8% | 247 | 3.12 | PWR-005 |

**PB1 [SPEED, CADENCE]** tests tier boundaries for the 175 lb rider (79.379 kg): estimated power just below and at 95.25, 127.01, 174.63, and 238.14 W selects the lower and upper tier respectively, except that exactly 3.0 W/kg (238.14 W) remains PWR-004.

**CW1 [SPEED]** uses the S3 defaults with Comparison Setup identical except bike weight 27 lb: Comparison power is about 3.9 W higher (2.4%). It checks CALC-P11 in the engine and is not displayed.

**ST1–ST4** anchor the 1× chainring stepper. All use the Mountain baseline (32 with 10–51, 61-622), rear sprocket 28 selected, 0% grade, and default weights and physics.

| **Vector** | **Condition** | **Result** |
| --- | --- | --- |
| ST1 [CADENCE] | 70 RPM held; ring 32 to 34 | Ratio 1.1429 to 1.2143 (+6.25%); speed 6.97 to 7.41 mph (+6.25%); power 21.7 to 24.1 W; cadence stays 70 RPM |
| ST2 [SPEED] | 10 mph held; ring 32 to 34 | Required cadence 100.41 to 94.50 RPM (−5.88%); power 42.8 W before and after within TOL-008 |
| ST3 [ALL] | Ring 32 and ring 34 | Gear range 510% for both; minimum ratio 0.627 and 0.667; maximum ratio 3.200 and 3.400 |
| ST4 [CADENCE] | 70 RPM; ring 32 to 36, or any typed value 28 to 40 | Rear sprocket stays 28 under STEP-003; the FUNC-007 nearest-development rule would instead select 33 at 36 and 40, and 24 at 28 |

| **ID** | **Setup and tooth pair** | **GEAR-004 identifier** |
| --- | --- | --- |
| GN1 | Road · 2×12, 34 × 36 | Small ring, gear 1 · 34 × 36 |
| GN2 | Road · 2×12, 34 × 28 | Small ring, gear 3 · 34 × 28 |
| GN3 | Road · 2×12, 50 × 11 | Large ring, gear 12 · 50 × 11 |
| GN4 | Gravel · 2×10, 46 × 11 | Large ring, gear 10 · 46 × 11 |
| GN5 | Mountain · 1×12, 32 × 28 | Gear 5 · 32 × 28 |

| **Tolerance ID and mode** | **Quantity** | **Maximum absolute error against full-precision reference** |
| --- | --- | --- |
| TOL-001 [ALL] | Ratio | 0.001 |
| TOL-002 [ALL] | Circumference and development | 0.001 m |
| TOL-003 [SPEED, CADENCE] | Speed; derived cadence | 0.01 m/s; 0.01 RPM |
| TOL-004 [ALL] | Component and total power; power difference | 0.5 W |
| TOL-005 [CLIMB] | Solved speed | 0.001 m/s |
| TOL-006 [CLIMB] | Required development; equivalent ratio | 0.005 m per pedal turn; 0.005 |
| TOL-007 [ALL] | Gear range | 1 percentage point |
| TOL-008 [SPEED] | Power invariance when only gearing/wheel changes | 0.000000001 W at identical speed and resistance |
| TOL-009 [ALL] | THEME-002 contrast ratios | 0.1 |
| TOL-010 [ALL] | CALC-C01 and CALC-C02 | 0.01 percentage point |

## 10.2 Acceptance scenarios

| **ID and mode** | **Scenario** | **Verification reference and observation** |
| --- | --- | --- |
| AT-001 [SPEED, CADENCE] | Select 34×34 | CALC-G01, FUNC-001, ANIM-010: ratio 1.00, selected highlights and rear alignment, consistent results. |
| AT-002 [CADENCE] | Shift 34×28 to 34×34 at 80 RPM | CALC-G05, EXPL-001: lower development and speed; Easier gear lesson line in CADENCE wording; derailleur aligns to 34T. |
| AT-003 [CADENCE] | Increase cadence from 80 to 90 RPM | FUNC-003, EXPL-004, ANIM-004: speed increases 12.5%; drawn pedaling rate increases within its clamp. |
| AT-004 [SPEED, CADENCE] | Change grade from 0% to 6% while moving | FUNC-004, CALC-P08: unchanged ratio and speed; higher estimated power under default resistance. |
| AT-005 [SPEED, CADENCE] | Load a 1× preset | FUNC-002, GEAR-004, STEP-001: front shift buttons hidden and the chainring stepper shown; identifiers have no ring prefix; rear shifts and results work. |
| AT-006 [SPEED, CADENCE] | Select generic extreme chainline | GEAR-003, EXPL-007, LINK-002: "Cross-chained" label with explanation and Why? link; no warning wording, block, or modal. |
| AT-007 [ALL] | Toggle Imperial to Metric and back | UNIT-001: canonical state and original displays unchanged. |
| AT-008 [SPEED, CADENCE] | Enable reduced motion | ANIM-008, A11Y-006: all information remains available in static state; gear changes appear instantly. |
| AT-009 [SPEED, CADENCE] | Run V5 and a zero-speed case | CALC-P08, GUIDE-004, EXPL-006, ANIM-007: moving descent shows zero pedal power, coast/brake text, and wheel-only motion; stopped has its distinct state. |
| AT-010 [ALL] | Apply duplicate or fractional cassette teeth | FUNC-007, ERR-001–002: reject, identify errors, preserve last valid setup. |
| AT-011 [ALL] | Inspect narrow phone layout | RESP-002–003, NAV-004, BIKE-003, BIKE-004, LAYOUT-002: core controls fit without page-level horizontal scrolling or hover; the calculator row does not scroll; only detailed tables use their own scroll regions; the Your bike bar is a one-line chip; the result strip appears when the headline scrolls away. |
| AT-012 [ALL] | Complete every screen's workflow by keyboard | A11Y-001–003, A11Y-008: all actions reachable, visible focus in both themes, meaningful result announcements. |
| AT-013 [SPEED, CADENCE] | Enable and disable a 180 W target on V2 speed | POWER-001–003: numeric watts remain; target band replaces the PWR message only when enabled. Exercise exact band boundaries. |
| AT-014 [SPEED, CADENCE] | Evaluate each flag in both input modes | FLAG-001–003, GUIDE-001: V1 low-speed copy only in CADENCE; V4 mode-specific target copy; uphill low-power copy addresses active input. Suppress at zero and coast/brake. |
| AT-015 [CLIMB] | Run I2 | CALC-I03–007: required development about 1.41 m per pedal turn; no baseline match; each setup recommends its easiest gear; Mountain about 72 RPM. |
| AT-016 [SPEED, CADENCE] | Compare 50/34 with 11–28 against the Road baseline | CALC-C01, CMP-V08: GR2 versus GR1; lower minimum development identified at equal wheels. |
| AT-017 [ALL] | Load each baseline and range fixture | CALC-G08: GR1–GR5 and GR7–GR9 within TOL-007. |
| AT-018 [CLIMB] | Compare unequal wheels in I2 | CALC-I05: Mountain does not pass solely because its ratio is below a reference ratio on a smaller wheel. |
| AT-019 [ALL] | Load expert defaults in both units | UNIT-002, DISPLAY-001: 0.0765 lb/ft³ and 4.31 ft²; 1.225 kg/m³ and 0.40 m²; unchanged canonical defaults. |
| AT-020 [ALL] | Repeat 100 unit round trips | UNIT-001: no drift for default, custom, and each elevation value. |
| AT-021 [ALL] | Enter equivalent expert inputs | UNIT-002: 0.076474251706 lb/ft³ and 4.305564166684 ft² convert to default density/area within 0.000001. |
| AT-022 [ALL] | Select all elevation presets | INPUT-004–005: densities match references within 0.000001 kg/m³ and labels preserve physical elevation. |
| AT-023 [SPEED, CADENCE] | Change density while holding operating point | CALC-P04–008: only aerodynamic component and total change; no gearing or speed change. |
| AT-024 [ALL] | Edit custom density then reset | INPUT-004, FUNC-010: custom state persists across screens and units; reset restores default expert values in retained units and theme. |
| AT-025 [ALL] | Enter invalid numbers and blur unchanged rounded fields | ERR-003, UNIT-001: invalid drafts retain valid calculations; unchanged text causes no numerical edit. |
| AT-026 [ALL] | Operate units and expert controls accessibly | A11Y-001–005: active units in labels, keyboard and touch operation, field-specific errors, stable focus. |
| AT-027 [SPEED] | Fresh load and reset | NAV-002, TASK-001, RIDE-002, RIDE-007, FUNC-006, FUNC-010, LABEL-001: the start screen opens with "Example Road Bike" on the bike chip; Explore Gears shows 7 mph and S3 gear Small ring, gear 3 · 34 × 28, with an easier gear available; the 5% grade is shown with power (inside "Estimate effort" after Phase 2); Reset returns the label to "Example Road Bike" and collapses the chip. |
| AT-028 [SPEED, CADENCE] | Run S1 and S2, then switch mode | CALC-G09, FUNC-015: specified cadence values; Current Setup operating point preserved at full precision. |
| AT-029 [SPEED, CADENCE] | Shift with fixed input and unequal wheels | CALC-N02: fixed-speed power invariant within TOL-008; fixed-cadence speeds and power follow formulas, including zero floor. |
| AT-030 [SPEED, CADENCE] | Cadence boundaries and invalid drafts | CAD-001–004, FUNC-017: test just below/at/above 50, 100, 120; zero; above 130; actual values retained. Unit switching cannot reinterpret invalid text. |
| AT-031 [ALL] | Move between all tasks and Gears Explained | NAV-001–002, TASK-002, FUNC-013, STATE-012: task order and labels exact at both label widths; "How gears work" is a link, not a task; state retained; CLIMB driver clearly identified; negative grade does not run inverse solver. |
| AT-032 [SPEED, CADENCE] | Inspect the initial Explore Gears screen | UX-001–002, EXP-V01–V02, EXPL-000, LAYOUT-003, LAYOUT-004: no setup editor apart from the 1× stepper; collapsed details; the gear ratio is the headline at the THEME-006 size, with "One pedal turn turns the wheel {ratio} times."; the lesson line has the initial SPEED text; distance per pedal turn, speed, and cadence are at the secondary size. After Phase 2: no power message or flag is visible until "Estimate effort" is opened. |
| AT-033 [SPEED, CADENCE] | Change Current Setup from each screen | BIKE-002, STATE-012, FUNC-007, FUNC-010: changes happen only through the Your bike bar and the Compare Bikes "Your bike" card; shared state remains synchronized across all screens; comparison independent; cancel/invalid apply unchanged. |
| AT-034 [ALL] | Inspect Compare Bikes labels and accessible names | CMP-V04, CMP-V05, MATCH-003, LABEL-001–003: "Your bike" and {name} on cards, chart, and tables; "Copy my bike"; each Edit, help, and wheels control names its bike; neither "Comparison Setup" nor "Current Setup" appears in visible or accessible text. |
| AT-035 [SPEED, CADENCE] | Expand 2×12 versus 1×12 gear table | CMP-S02: ratio-rank order with GEAR-004 identifiers, missing-row dashes, selection text/color, Cross-chained and overlap markers, grouped headers, consistent unit conversion. |
| AT-036 [SPEED, CADENCE] | Cross-screen regression | Run AT-007, 009, 011, 012, 029 and 030 together after preset and wheel changes; verify no stale results. |
| AT-037 [ALL] | Select a gear in Compare Bikes | FUNC-001, CMP-V10: chips for the rider's bike only; no Edit required; results and table highlights update; the selection is shared with other screens. |
| AT-038 [SPEED, CADENCE] | Start Gravel 2×10 at Large ring, gear 10 · 46 × 11; load each comparison preset | MATCH-001: independently computed nearest development, including exact match, unequal wheels, ties, and outside-range cases; never an arbitrary gear. |
| AT-039 [ALL] | Change the gear, either bike, or ride conditions | STATE-012, MATCH-002: the comparison gear is always the closest match; ride conditions change nothing in Compare Bikes. |
| AT-040 [SPEED, CADENCE] | Copy Current Setup then edit components | MATCH-003, FUNC-007, SETUP-004: "Copy my bike" on the "Compare with" card makes an independent copy including bike weight, measured-wheel handling, no mutation on cancel/error. |
| AT-041 [SPEED, CADENCE] | Exercise warnings at gear endpoints | GUIDE-002–003: easier/harder wording for available gears and endpoints; cadence-mode advice changes entered cadence. |
| AT-042 [ALL] | Choose a setup from the setup control group | SETUP-001–008: the Your bike bar and both Compare Bikes cards each hold the dropdown, Edit, wheel/tire line, and "Help me identify my gearing" in one group; no setup chooser dialog or exploring/known toggle; a preset loads at once with focus kept on the dropdown and one polite announcement; a replaced custom setup stays selectable; wheel choice radio with colon wording and correct default per target and category, single-line case for identical sizes; manufacturer-field help with the SRAM 10–52 paragraph beside the picker and in the Edit dialog; Edit dialog rear sprocket help word for word; representative status; no "Find a setup" link. |
| AT-043 [SPEED] | Edit desired speed | EXPL-010, UX-001, POWER-001: exact approved sentence, neutral cadence, power label and hint. |
| AT-044 [SPEED, CADENCE] | First-use comparison walkthrough | USABILITY-001: identify both bikes, say which climbs easier and which is faster, change a gear; distinguish match from fitness/compatibility; no duplicate selectors. |
| AT-045 [SPEED] | Shift 34×28 to 34×36 at 15 mph | CALC-G09, EXPL-001: speed and power unchanged; cadence increases by 36/28; lesson line reads the SPEED Easier gear text. |
| AT-046 [SPEED] | Increase desired speed from 15 to 18 mph | FUNC-018, EXPL-010: cadence increases 20% with gear held; power increases according to formulas. |
| AT-047 [SPEED] | Reproduce S4 hardest-gear low-speed case | FLAG-001, CAD-001: no climbing-gear claim; low derived cadence and easier-gear advice. |
| AT-048 [SPEED] | Test desired-speed endpoints, units, and stepping | RIDE-007, UNIT-001, ERR-003: zero accepted; exact maximum accepted; beyond maximum rejected; numeric/slider increments and Metric bounds correct; default remains same physical speed. |
| AT-049 [SPEED, CADENCE] | Switch with zero RPM, >130 RPM, and >60 mph derived speed | FUNC-015–017: preserve operating point, visibly mark inherited out-of-range value, allow valid correction or return; no silent clamping. |
| AT-050 [SPEED, CADENCE] | Switch mode with different current/comparison developments | FUNC-015: Current operating point preserved; the comparison gear and Compare Bikes results do not change. |
| AT-051 [SPEED, CADENCE] | Test startup selection and preset changes | FUNC-006, FUNC-016: deterministic S3, tie-breaks, zero-speed fallback, retained input; current component edits use FUNC-007 instead of startup logic. |
| AT-052 [ALL] | Validate URLs, persistence, and architecture | FUNC-011–012, ERR-005, ARCH-001: safe defaults on corrupt/oversized state, correct precedence, v0.7, v0.8, v0.9, v0.10, and v0.11 links load (labelOrigin and effort defaults per FUNC-011; compareMode ignored), no invalid values reaching pure engine; run separate SEC-GATE. |
| AT-053 [ALL] | Check drawing direction | ANIM-001, ANIM-003: on every drawing, crank and wheel angles increase clockwise while pedaling, and top-run chain rollers move toward the chainring. |
| AT-054 [SPEED, CADENCE] | Shift in Explore Gears while pedaling, stopped, coasting, paused, and hidden | ANIM-004–009: animated shift only while pedaling; otherwise instant; pause toggle state; motion notes exact. |
| AT-055 [SPEED, CADENCE] | Shift in Gears Explained while paused, then pedal | GX-002: derailleur moves sideways first; "Shift waiting" shown; shared gear changes on completion; leaving the screen completes the shift. |
| AT-056 [SPEED, CADENCE] | Shift in Gears Explained, then open Explore Gears and Compare Bikes | STATE-012, LINK-003: same setup and tooth pair everywhere. |
| AT-057 [ALL] | Visit each hash route directly, refresh, use Back/Forward, open a content-site link, request /calculator without the slash, and visit an unknown hash | NAV-002–003, ARCH-003, FUNC-011, ERR-009: correct screen and title; start screen and screen headings present in delivered HTML; permanent redirect (301 or 308) to /calculator/; notice and start screen on an unknown hash. |
| AT-058 [ALL] | Theme default, toggle, reload, and blocked storage | THEME-001, FUNC-012, A11Y-007: Dark on first visit; toggle in the More menu applies to all screens and to site content pages; default Dark with storage blocked; contrast meets THEME-002 within TOL-009. |
| AT-059 [ALL] | Calculator row at 320, 390, 768, 1024, and 1440 CSS px widths | NAV-001, NAV-004, TASK-002: one row, no wrapping and no horizontal scroll; short labels below 1024 and full labels from 1024; "How gears work" inline from 600 and in the More menu below 600; 44 px targets; selected task shown per THEME-004. |
| AT-060 [ALL] | Gear numbering and lists | GEAR-004–005, GN1–GN5: identifiers exact; View all gears grouped by ring; Sort by ratio shows overlaps across rings. |
| AT-061 [SPEED, CADENCE] | Shift buttons at middle gears and endpoints, 2× and 1× | FUNC-002: two-line labels and tooth counts; Easier before Harder; disabled endpoints omit counts; front buttons replaced by the stepper on 1×. After Phase 2 this runs on Gears Explained only, and Explore Gears shows no shift buttons (EXP-005). |
| AT-062 [ALL] | Load an older link whose two bikes have different weights | RIDE-008, INPUT-006, CMP-V11, CW1: the link loads and its weight is kept in state; Compare Bikes shows no weight or power. |
| AT-063 [ALL] | Load Current and Comparison presets across categories | SETUP-005–006: the radio group appears beside the picker after a preset with a different wheel loads, with defaults per rule; a Mountain preset uses its 61-622 wheel by default in either setup when the rider's bike was a Road bike; a preset in the same category keeps the current wheel; switching back applies at once; on Compare Bikes the choice is inside "Wheels and tires", which stays closed; the option reads "Keep the previous wheel/tire" for the rider's bike and "Keep the wheel/tire from your bike" on the "Compare with" card. |
| AT-064 [CLIMB] | Run I1, I5, I6 in Enter watts; use Try this gear and Compare side by side | CALC-I06–007, CLIMB-002, CLIMB-006, CLIMB-007, RG1–RG12: recommended gears and counts exact in the full table; actions open the right screens without changing Current Setup components. |
| AT-065 [SPEED, CADENCE, CLIMB] | Run PT1–PT6 and PB1; check stopped, coasting, and target context | POWER-003–004, CLIMB-003: messages exact; no W/kg number shown; suppression and BAND replacement correct; no PWR message beside effort options. |
| AT-066 [SPEED, CADENCE] | Shift easier, harder, and nearly equal in both modes, including a zero-power descent | EXPL-000–003: exact lesson-line copy; power clause omitted at zero power in CADENCE. |
| AT-067 [ALL] | Inspect every selectable control in both themes | THEME-004, A11Y-004: 3 px border, shaded fill, bold text, and state attribute; identifiable in grayscale. |
| AT-068 [ALL] | Load each route with network logging | THEME-003, SEC-013, SEC-015: no requests to any origin other than the site's own. |
| AT-069 [SPEED, CADENCE] | Switch Explore Gears view to Behind, change screens, return | EXP-003, STATE-010: Behind persists; Side remains default on a fresh load. |
| AT-070 [ALL] | Inspect the site header and calculator row on each screen in both themes | NAV-001, THEME-005: one logo, correct file per theme, transparent background, at least 140 px wide, accessible name, links to the site home; More menu holds All tasks, Units, Theme, and Reset (and How gears work below 600 CSS px) in that order; no Home button and no Share button in the calculator row; no second logo in the calculator row. |
| AT-071 [ALL] | Check terminology on every screen | TERM-001: no bare "per turn" or "per pedal"; easier/harder wording in user-facing guidance, apart from the CALC-C02 top-gear wording; no "Current Setup". |
| AT-072 [ALL] | Enter, load, link, and compare 1×13 and 2×13 setups | CFG-002, CAT-004, GEAR-001, GEAR-003, GEAR-004, FUNC-011: editor, preset picker, link URL, and comparison accept 13 sprockets; 13 and 26 combinations; GR5 within TOL-007; exactly four generic cross-chain combinations on 2×13 and none on 1×13; a fourteenth sprocket is rejected with the 5–13 message and the setup is unchanged. |
| AT-073 [ALL] | Inspect a 13-sprocket layout on a 320 px phone | RESP-002, RESP-004, A11Y-001, A11Y-005: gear buttons and chips wrap without page-level overflow, 44 px targets, unchanged keyboard order, shift controls disable at the first and last sprocket without wrapping. |
| AT-074 [SPEED, CADENCE] | Press the chainring stepper on the Mountain baseline | STEP-001–003, STEP-006, EXPL-012, ST1–ST4: rear sprocket retained, ratio changes by the same percentage in every gear, range unchanged, held input behaves per mode, one explanation sentence. |
| AT-075 [SPEED, CADENCE] | Exercise stepper bounds and invalid entries | STEP-002, ERR-001, ERR-003: ring 59 plus one press gives 60 and disables the increase button; ring 20 disables the decrease button; typed 19, 61, 32.5, blank, and text are rejected with the last valid setup retained and focus stable. |
| AT-076 [SPEED, CADENCE] | Step the ring, then link and reset | STEP-004–005, STATE-015, MATCH-002, FUNC-010, FUNC-011: Comparison Setup unchanged by a step, with its gear matched again; a Current step sets the label to "Your Bike"; "Back to {n}T" restores the starting ring; the stepped ring survives a link URL; Reset clears the origin; 2× setups never show the stepper. |
| AT-077 [ALL] | Check catalog and preset integrity | CAT-001–003, CAT-005–006, PRESET-001–004: every sequence ascending and unique, length equal to its speed count, endpoints equal to its label; at most two rings; no duplicate presets; catalog presets reference the catalog; no load-time overrides; Verified label absent after an edit; all four baselines Verified; fit groups, where present, have a source and date. |
| AT-078 [ALL] | Open the start screen and each task | TASK-001–006: heading, card order, titles, descriptions, and destinations exact; "New to gears? See how they work" opens Gears Explained; each task shows only its own inputs; the summary line (Explore Gears and Plan a Climb) opens Advanced Settings; headline and sentence first; Next row present. |
| AT-079 [ALL] | Use the Your bike bar | BIKE-001–004, INPUT-007: collapsed one-line chip on every screen except Compare Bikes, which has no bar, on a fresh load, after Reset, and after each screen change, at most 56 px tall; "Set up my bike" while the label is the example, "Change" after; expands in place from 600 CSS px and as a full-screen dialog below 600 with focus returned to the chip on close; the bike changes only there and on the Compare Bikes "Your bike" card; no weight fields in the bar; the example notice and "This is my bike" inside the expanded bar; H1 within 260 px of the top at 390 × 844 and first input inside the first screenful at 375 × 667. |
| AT-080 [ALL] | Exercise the labeling rule | LABEL-001–003, STATE-016: fresh load "Example Road Bike"; a Mountain content-site link shows "Example Mountain Bike"; shifting, grade, effort, and weight changes keep the example label; choosing a preset, applying the editor, a wheel change, a chainring step, or "This is my bike" shows "Your Bike"; Reset returns to the example label; a link preserves the label. |
| AT-081 [CLIMB] | Run CL1–CL4 with the test-supplied candidates | CALC-I09, CALC-I10, CLIMB-004–008, EXPL-008, EXPL-013, A11Y-009: verdicts, card headings (with no letters), order, contents, and omissions exact; the {label} card follows CLIMB-V01 and CLIMB-004; cards show no RPM and give the easiest gear ratio against {label}'s; "See easier options" collapsed in CL3; every alternative card carries the compatibility note and the Compare side by side action; no shopping links. |
| AT-082 [CLIMB] | Run E1–E3 and switch effort options | RIDE-009, INPUT-002, CALC-I00, CALC-I09, EXPL-013: Steady default; selected power, speed, required development, recommended gear, and verdicts exact; Enter watts reveals RIDE-005 and the CLIMB-003 message; target cadence under More options; the CLIMB-V01 sentence for each verdict. On a fresh load the only card is "Smallest change that works", 46/30, Low enough; the full table shows 48/31 as Workable at 71.5 RPM. |
| AT-083 [ALL] | Search every delivered calculator page for development notes | NAV-006: no "review", "About this v0.x", or version-note section. |
| AT-084 [ALL] | Inspect every SRAM 10–52 option | SETUP-007, PRESET-003: every SRAM 10–52 option ends in its cassette (T-Type or XG-1275), and only options whose cassette shares speed count and endpoints with another catalog entry carry a suffix (apart from the identical-text fallback). |
| AT-085 [CLIMB] | Load a setup whose cassette has no fit group, and a custom cassette | CALC-I08, CAT-006, CLIMB-005: only chainring alternatives appear; with no candidates at all, the no-suggestion message and Compare Bikes link appear. |
| AT-086 [ALL] **[P1]** | Load each task screen fresh at 1440 × 900 and 1280 × 720 CSS px | LAYOUT-001, LAYOUT-003, THEME-006: two columns at 40/60 inside a container no wider than 1440 px; the headline entirely in the viewport without scrolling; the results column stays in view while the input column scrolls, where it fits; exactly one headline at the headline size; full tables, Next row, quote band, and footer below both columns. |
| AT-087 [ALL] **[P1]** | Scroll each task screen at 390 × 844 and 768 × 1024 CSS px | LAYOUT-001, LAYOUT-002, A11Y-010: wherever an input is visible, the headline or the strip is visible; strip text matches the LAYOUT-002 table with defaults (Plan a Climb "Workable · 5% climb, steady effort"; Compare Bikes "Mountain 1×12: 27% easier in the easiest gear", or "Mountain 1×12: 27% easier uphill" below 375, never cut off with the longest name; Explore Gears "Gear ratio 1.21"); strip is aria-hidden, never focused, never covers a focused control when tabbing; no strip at 1024 px and wider; no motion under reduced motion. |
| AT-088 [SPEED] **[P1]** | Tap each rear gear on Explore Gears at 390 × 844 | LAYOUT-001, LAYOUT-002: after every tap the current gear ratio is visible without scrolling, in the headline or the strip, and matches the full results. |
| AT-089 [CLIMB] **[P1]** | Run E2 and E3 on Plan a Climb | CLIMB-V01, CLIMB-V02, CLIMB-004, INPUT-007: E2 headline "Workable", then "on a 5% climb at a steady effort" and the Workable sentence, recommended gear row "Use your easiest gear: Small ring, gear 1 · 34 × 36", and 65 RPM only in "How this was worked out"; E3 headline "Low enough" with 87 RPM in the disclosure and 1 easier gear left; rider and bike weight fields below effort; climbing speed line below the cards. |
| AT-090 [ALL] **[P1]** | Run J1 to J3 on Compare Bikes | CALC-C01, CALC-C02, CALC-N04, CMP-V06, CMP-V08, DISPLAY-001: values within TOL-010; displayed as in K1 to K3, including "the same" for J2's hardest gear. |
| AT-091 [ALL] **[P1]** | Open Compare Bikes at 375 × 667 and 390 × 844 | CMP-V01, CMP-V03, CMP-V08: "Your bike" card first in visual, reading, and focus order; its preset dropdown inside the first screenful; the "Compare with" dropdown inside the first two; each table row is a card with the two ratios side by side and the result below. |
| AT-092 [ALL] **[P1]** | Use Advanced Settings and the summary line | INPUT-003, INPUT-007, TASK-004: "Rider and bike" fields first in the dialog; edits there change Plan a Climb's weight fields and power results on every screen; the Explore Gears summary line names both weights, and Compare Bikes has no summary line; the dialog fills the viewport below 600 px. |
| AT-093 [SPEED, CADENCE] **[P2]** | Fresh load of Explore Gears, then open "Estimate effort" | LAYOUT-004, POWER-001, GUIDE-001, S3: no PWR message, flag, or band before opening; after opening, S3 shows 163 W with PWR-003, and the disclosure stays open across screens until Reset. |
| AT-094 [SPEED, CADENCE] **[P2]** | Use Explore Gears gear chips by touch and keyboard | EXP-005, EXP-006, FUNC-002: chips ordered easier to harder with end labels; arrow keys move selection; accessible names give teeth and position; no shift buttons on Explore Gears; drawing no taller than 200 px below 600 px. |
| AT-097 [ALL] **[P2]** | Search every task screen for cross-task instructions | LAYOUT-005: no text or control sends the user to another task to change an input; Compare Bikes has no ride inputs; Next row, "Try this gear", "Compare side by side", and Gears Explained links remain. |
| AT-098 [CLIMB] **[P2]** | Use the grade buttons on Plan a Climb | CLIMB-009: each button sets its grade and shows the selected state; typing 7 leaves none selected; typing 10 selects "Steep 10%". |
| AT-099 [ALL] | Run K1 to K5 | CMP-V06–V09, K1–K5: Table, headline, sentence, and note exactly as specified |
| AT-100 [ALL] | Search the Compare screen, visible and accessible text | CMP-V05, CMP-V08, CMP-V11: No RPM, watts, weight, grade, "Comparison Setup", "Difference", or "Gear range" |
| AT-101 [ALL] | Swap K1: Your bike Mountain, compare with Road, using the two dropdowns alone | SETUP-006, CMP-V06, CMP-V09: 37% harder and 29% faster; narrower tires, shorter wheels, about 9% easier |
| AT-102 [ALL] | Change Your bike on Compare, then open Climb and Explore | CMP-V02, CMP-V03, LABEL-002, STATE-012: Same bike and label "Your Bike" there; the bike bar is present there and absent on Compare |
| AT-103 [ALL] | Gear chart on K1 and K5 | CMP-V07: K1: 3 orange ticks and "3 gears easier than anything on your bike." K5: none, with the no-gear line |
| AT-104 [ALL] | Compare one gear at a time, K1, 34 × 28 | CMP-V10, MATCH-001: Gear 5 · 32 × 28; ratios 1.21 and 1.14; nearly identical message plus the wheel-size line |
| AT-105 [CLIMB] | Fresh load of Climb | CLIMB-V01, CLIMB-V02: Headline "Workable"; no RPM until "How this was worked out" or the full table is opened |
| AT-106 [SPEED, CADENCE] | Fresh load of Explore, then tap 24T | EXP-V01, LAYOUT-002: Headline 1.21, then 1.42 with "17% harder than the last gear"; 1.42 shows in the headline or the strip |
| AT-107 [ALL] | Keyboard, screen reader, and 320, 390, 768, 1280, and 1440 CSS px | A11Y-001–010, RESP-001–004: Existing A11Y and RESP rules pass; no page-level horizontal scroll |
| AT-108 [ALL] | On Climb, use Compare side by side for a chainring change and for a cassette change (with a test-supplied fit group, because no catalog cassette has one yet); then compare bikes with other wheels or both parts changed | CMP-V05, CLIMB-V05: {name} is "46/30 version" and "11–44 version" ("30T version" on a 1× bike); otherwise category and count |
| AT-109 [SPEED, CADENCE] | Rear chips on Explore | EXP-V03: Largest to smallest with "Easier" and "Harder" at the ends; shift buttons present |

**USABILITY-001 [ALL]** In a separate first-use session with riders new to the site, verify that a beginner can pick a task from the start screen and reach a verdict for their own bike without opening Advanced Settings; can set up their bike once and see it carried to the other tasks; can tell an example bike from their own; can find gear controls and primary results; can explain ratio and distance per pedal turn; can predict cadence at fixed speed and speed at fixed cadence; can say that a bigger rear sprocket makes pedaling easier and that the chain only changes gears while pedaling; can distinguish selected gears from whole setups; and understands the climbing cards as conditional and not as a compatibility promise. Record where each participant stalls and the time to first verdict, rather than treating numerical correctness as proof of usability. For v0.12, run the session on a phone as well as a desktop browser after Phase 1, and add these tasks without naming the screen to use: find out how a cassette with a bigger largest sprocket would change the bike's gearing; find the bike chip and change the bike; find Units and Theme; change the bike on Compare, then find it again on Climb (D-12.2).

# 11 References and deferred scope

These references describe the evidence basis. Manufacturer examples document variation in notation, not a universal format. Source review dates are distinct from implementation verification.

Martin, Milliken, Cobb, McFadden and Coggan (1998), Validation of a Mathematical Model for Road Cycling Power, Journal of Applied Biomechanics 14(3), 276–291. The application uses a simplified steady-state subset with aerodynamic, rolling, gravity, and drivetrain terms. Acceleration and wheel-bearing terms are omitted; numerical defaults are illustrative product assumptions.

ISO 5775-1:2023, Bicycle tyres and rims, Part 1, supplies the width and bead-seat-diameter convention. The nominal circumference approximation is a product model, not an ISO formula.

U.S. Standard Atmosphere, 1976, NOAA, NASA, and USAF. Elevation-density model normalized to the existing sea-level default. https://ntrs.nasa.gov/citations/19770009539

NIST Guide to the International System of Units, Appendix B.9, Mass Divided by Volume and Area. https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9

Allen, H., and Coggan, A. (2010), Training and Racing with a Power Meter, VeloPress. FTP classification by watts per kilogram (untrained below 2.23 W/kg for men and below 1.90 W/kg for women; fair 2.23–2.78 and 1.90–2.35) as reproduced in Garmin product documentation, reviewed October 14, 2026: https://www8.garmin.com/manuals-apac/webhelp/fenix8series/EN-SG/GUID-EEBA82D1-6647-46B9-87E7-3C06F944F9A0-7614.html. Coggan power zones (endurance 56–75% of FTP, tempo 76–90%, threshold 91–105%) as listed in the Stages Dash L10 manual, reviewed October 14, 2026: https://manuals.stagescycling.com/en/dash-l10/l10-user-manual/training-zones/power-zones/. Basis for POWER-004 and the RIDE-009 effort levels; coaching classifications, not population norms.

Piepenbrock, C., et al. (2013), Positive display polarity is advantageous for both younger and older adults, Ergonomics 56(7); and Piepenbrock, C., Mayr, S., and Buchner, A. (2014), Smaller pupil size and better proofreading performance with positive than with negative polarity displays, Ergonomics 57(11). Basis for keeping the Light theme available (THEME-001): dark text on a light background measured better for reading performance in these studies.

W3C (2023), Web Content Accessibility Guidelines (WCAG) 2.2, success criteria 1.4.3 Contrast (Minimum), 1.4.11 Non-text Contrast, 2.2.2 Pause, Stop, Hide, and 2.4.11 Focus Not Obscured (Minimum). https://www.w3.org/TR/WCAG22/

BikesExplained logo system v1.0 and brand guide, October 2026 (project asset). Colors, logo files, clear space, and minimum sizes used by THEME-002 and THEME-005.

BikesExplained Full Site Specification v5.0, November 14, 2026 (project document). Defines the site around this calculator and the integration requirements in Section 6.10.

BikesExplained calculator usability review, December 15, 2026 (project conversation). Inspection of the live calculator at bikesexplained.com/calculator/ at 1040 CSS px and 500 CSS px wide (the narrowest width the review browser allowed), with two external AI reviews. Findings behind v0.11: on a narrow screen the task heading started about 770 px down, below the calculator row and the expanded bike bar; the Plan a Climb verdict started about 1,300 px down at 1040 px wide and about 1,500 px down at 500 px wide; on Explore Gears at 500 px, the cadence result left the screen when a sprocket was tapped; Explore Gears opened with a PWR-003 message; Compare Bikes led with a selected-gear table whose power row is equal by design, sent users to Explore Gears to change ride conditions, and wrapped PWR messages inside narrow table cells. These are single observations of one build, not measured user behavior; USABILITY-001 is the test.

The atmosphere and conversion references were reviewed September 25, 2026. Manufacturer notation examples reviewed September 28, 2026: Cannondale Topstone 2 C15702U lists Crank and Rear Cogs; Giant Revolt 2 uses Crankset and Cassette with different ordering and separators. Preserve source labels when presenting verified details.

https://www.cannondale.com/en-us/bikes/road/gravel/topstone-alloy/topstone-2-c15702u

https://www.giant-bicycles.com/us/revolt-2

Cassette sequences in the catalog were reviewed October 15, 2026. The Shimano and SRAM pages below reproduce manufacturer data; replacing them with Shimano and SRAM primary specification pages before public launch is decision D6. Sources by catalog entry: shimano_hg200_8_12_32 https://www.bike24.de/p1269533.html; shimano_hg31_8_11_32 https://allterraincycles.co.uk/products/shimano-cs-hg31-8-speed-cassette-11-32t; shimano_hg500_10_11_34 https://www.rabe-bike.de/en/shimano-cs-hg500-11-34; shimano_lg300_10_11_48 https://www.lecyclo.com/nl-be/products/cassette-shimano-cues-cs-lg300-10-vitesses; shimano_hg700_11_11_34 https://meinhartje.com/en/shimano-cassette-cs-hg-700-11/07373004; shimano_r7100_12_11_34 https://allterraincycles.co.uk/products/shimano-105-cs-r7100-105-12-speed-cassette-11-34t; shimano_hg710_12_11_36 https://allterraincycles.co.uk/products/shimano-cs-hg710-12-speed-cassette-11-36t; shimano_m8100_12_10_45 and shimano_m8100_12_10_51 https://meinhartje.com/en/shimano-cassette-xt-cs-m8100/07372592; sram_pg1231_12_11_44 https://www.allterraincycles.co.uk/products/sram-cassette-pg-1231-xplr-12-speed-11-44; sram_pg1210_12_11_50 https://sram.com/en/sram/models/cs-pg-1210-a1; sram_xg1275_12_10_50 and sram_xg1275_12_10_52 https://meinhartje.com/en/sram-cassette-xg-1275/03372893; sram_xg1270_12_10_36 https://www.bike24.de/p1944704.html; sram_xplr_13_10_46 https://mikesbikes.com/products/sram-red-xplr-xg-1391-cassette.

Setup examples in PRESET-002 reflect a convenience sample of about 40 model-year specifications from Trek, Specialized, Giant, and Canyon pages and retailer listings reviewed October 15, 2026, plus Shimano and SRAM groupset pages. The sample is small and not weighted by sales, so it supports inclusion, not a ranking. The V10-03 additions came from a further sample of 2024 to 2026 model-year bikes from Trek, Specialized, Giant, Canyon, Cannondale, and Argon 18, reviewed November 29, 2026; docs/preset-additions-v0.10.md lists each bike and its source.

The six V10-03 catalog entries and three label updates were reviewed November 29, 2026, on manufacturer pages. Sources by catalog entry: shimano_r8101_12_11_30, and the R8101 11–34 label update on shimano_r7100_12_11_34, https://bike.shimano.com/en-AU/product/component/grx-12-speed/CS-R8101-12.html; sram_xg_12_10_33 https://www.sram.com/sram/models/CS-XG-1270-E1 and https://www.sram.com/en/sram/models/cs-xg-1290-e1; sram_xs_ttype_12_10_52 https://www.sram.com/en/sram/models/cs-xs-1270-a1 and https://www.sram.com/en/sram/models/cs-xs-1295-a1; shimano_lg400_11_11_50, shimano_lg400_11_11_45, and shimano_lg300_9_11_46 https://si.shimano.com/pl/pdfs/ev/CS-LG700-11-4937/EV-CS-LG700-11-4937.pdf; the PG-1230 label update on sram_pg1210_12_11_50 https://www.sram.com/en/sram/models/cs-pg-1230-a1; the XG-1295 label update on sram_xg1275_12_10_50 https://www.sram.com/en/sram/models/cs-xg-1295-a3.

**DEFER-001 [ALL]** At Phase 2 kickoff, revisit ride imports and goal-based analysis with Daniel before choosing scope. Evaluate FIT and GPX exports from services such as Ride with GPS and Strava using current official documentation and representative files. Assess elevation accuracy, gradient smoothing, sample spacing, timing, measured versus estimated cadence, and recorded electronic shifting. Do not infer engaged gear or pedaling cadence from speed alone during coasting. Revisit location privacy, file-parser security, connections, and uncertainty before implementation. These are discussion items, not Phase 1 commitments.

**DEFER-003 [ALL]** A later Gears Explained phase adds cable tension and barrel adjuster teaching in the rear view, including which direction to turn the adjuster as seen by the rider.

**DEFER-005 [ALL]** A two-chainring stepper is deferred (D8). It would need its own rule for which tooth pair survives a ring change, since STEP-003's "keep the rear sprocket" rule is written for a single ring.

**DEFER-006 [ALL]** **[D-D7]** Campagnolo Ekar 13-speed cassettes (9–36, 9–42, 10–44) are not in the catalog (D7). Adding them needs three catalog entries, one preset, and a 9-tooth smallest sprocket, which is already inside the CFG-002 bound.

**DEFER-007 [ALL]** The hills-by-rider-level grid chosen for Quick Answers on November 16, 2026 (how riders at different effort levels would do on a set of hills) is not in v0.12 (D-10.6). Plan a Climb answers the same question for one hill and one effort at a time.

**DEFER-008 [ALL]** Saving the user's bike on the device between visits is not in v0.12 (D-10.4). Building it requires a new FUNC-012 privacy note, a matching Privacy page change, and a visible clear-data action.

**DEFER-009 [ALL]** Path routes for the tasks (for example /calculator/climb/), so each task and common upgrade questions can be found by search, are open decision D-11.3. Hash routes stay until it is decided.

# Appendix A Revision history and identifier migration

This appendix is non-normative. Earlier editions remain historical records. No requirement in them supplements or overrides Sections 1 through 11.

## A.1 Edition history

| **Edition** | **Historical change** |
| --- | --- |
| v0.1 | Forward gearing, wheel model, power, and drivetrain interaction baseline |
| v0.2 | Inverse climbing solver, range comparisons, target context, and simplified cage animation |
| v0.3 | Wheel-aware inverse matching, revised power context, and security baseline |
| v0.4 | Expert Imperial/Metric units, elevation presets, and desired-speed-first amendment |
| v0.5 | Simplified teaching layout and live Current Setup comparison |
| v0.6 | Readable setup notation, direct gear selectors, closest-development matching, and power wording |
| v0.7 | Consolidated active contract; mode tags; explicit desired-speed input and deterministic initial gear; rewritten flags, transitions, reset, state model, and tests |
| v0.8, October 14 edition | BikesExplained branding; four-screen app shell with Gears Explained first; dark default theme; physically drawn drivetrain with corrected direction; chainring-based gear numbers; easier/harder labels; comparison bike weight; climbing gear recommendation; generic power messages; climbing-oriented defaults |
| v0.8, October 15 edition | Cassette catalog with verification status; 28 added example presets and corrected baseline sequences; explicit support for 5 to 13 sprockets; 1× chainring stepper; added vectors V8–V9, GR5–GR8, ST1–ST4 |
| v0.9 | Merge of both v0.8 editions; all thirteen open decisions resolved; all four baselines verified; site integration; fixtures recomputed |
| v0.10 | Task-first calculator: start screen and task selector, Your bike bar, example/user labeling, Plan a Climb cards with effort levels and verdicts; catch-up of decisions from November 16 to December 3, 2026 |
| v0.11 | Answer-first layout: five layout rules, one-row calculator chrome with a More menu, bike chip, headline numbers, result strip, Compare Bikes part-change and two-bike modes with whole-bike summary, Explore Gears cadence headline and "Estimate effort"; Phase 1 and Phase 2 build tags; fixtures J1–J3 |
| v0.12 | Plain answers: Compare two setups rebuilt as one page with a sentence, a chart of every gear, and a two-row table; the climb verdict and the gear ratio replace RPM as headlines; a preset from another category brings its own wheels; compare modes retired unbuilt; fixtures K1–K5 |

November 16, 2026: calculator screen paths given trailing slashes to match site spec ARCH-S01 (NAV-002). Superseded in v0.10 by hash routes.

## A.2 Why two documents carried the number v0.8

Both October editions were written from v0.7 within a day of each other and neither incorporated the other. The October 14 edition came from a product review of the prototype and changed the shape of the application. The October 15 edition came from a rider complaint that the preset gear sets did not match real bikes, and changed the data and one control. Each declared that it "replaces all earlier editions in full," which was true of v0.7 but not of its sibling. v0.9 merged them; see the v0.9 edition, Appendix A.3, for the full conflict table.

## A.3 Conflicts between the two v0.8 editions (summary)

v0.9 resolved: four screens over three workflows; per-chainring gear numbers (D-F1); 7 mph, 5%, 75 RPM defaults (D-F2); per-setup bike weight (D-F3); the October 14 drawing model plus ANIM-015 (D-F4); the radio-based wheel chooser (D-F5); the verified HG710 Road baseline (D-D2); the catalog, presets, stepper, and 5–13 sprockets carried in; EXPL-012, ANIM-015, and AT-072 to AT-077 renumbered from the October 15 edition; GR6 retired.

## A.4 Identifier migration

| **Legacy item** | **Current location or disposition** |
| --- | --- |
| Sections 21–25 override clauses | Removed in v0.7; content integrated by subject into Sections 2–10 |
| STATE-003 unconditional cadence range | Replaced by active-input state in Section 5 |
| FUNC-006 valid or mid-range starting gear | Deterministic selection in Section 5 |
| Derived desired-speed default at 80 RPM | Retired; RIDE-007 and FUNC-006 define initialization |
| RIDE-007 default 15 mph; RIDE-002 default 0% | Defaults are 7 mph and 5% |
| FLAG-001 climbing-gear inference | Retired wording; cadence-only conditional speed guidance in Section 7 |
| CALC-P09 | Retired braking wattage output; sign handling remains CALC-P08 |
| ADV-005 | Deferred user wind input; internal field fixed to zero |
| REV-001 through REV-010 | Retired duplicate tuning register |
| Understanding Gears; Explore a Gear | Explore Gears, Section 6.5 (renamed November 22, 2026) |
| Compare Setups | Compare Bikes, Section 6.6 |
| GEAR-001 displayed gear numbers by ratio | Ratio rank kept internally; displayed numbers per chainring in GEAR-004 |
| Wheel/tire confirmation checkbox in SETUP-002 | SETUP-005–006 radio choice |
| ANIM-001–008 (v0.7 schematic) | Replaced by ANIM-001–015 |
| DEFER-002 glossary link | Implemented as SITE-003 |
| DEFER-004 app base path | /calculator/ in NAV-002 |
| v0.9 path routes /calculator/explore/, /compare/, /climb/ | Hash routes #/explore, #/compare, #/climb; Gears Explained moves from /calculator/ to #/gears; /calculator/ is the start screen |
| v0.9 four screen tabs | Task selector (TASK-002) plus "How gears work" link |
| v0.9 CLIMB-001 recommendation table | CLIMB-004 to CLIMB-007 cards plus full table; CLIMB-001 retired |
| v0.9 "Current Setup" in visible text | {label} per LABEL-001 to LABEL-003 |
| v0.9 "Share settings" utility | Removed; Home button in NAV-001; links kept for SITE-001 |
| v0.9 "Try it with your numbers" | "Explore gears" (LINK-003) |
| "Compare with mine" | "Compare side by side" (CLIMB-006) |
| "Match current gear" | "Match gear" (LABEL-003) |
| v0.9 "About this v0.9 review" section on the delivered page | Removed; NAV-006 |
| v0.10 horizontally scrolling task strip (NAV-004) | One-row task control that fits 320 CSS px (NAV-004, TASK-002) |
| v0.10 Home button in the calculator row (NAV-001) | Removed; the site logo and site menu lead home (D-11.4) |
| v0.10 "All tasks" link in the calculator row | More menu (NAV-001) |
| v0.10 Units, theme toggle, and Reset in the calculator row | More menu (NAV-001, THEME-001) |
| v0.10 bar expanded by default at 600 CSS px and wider (BIKE-003) | Collapsed chip at every width (BIKE-003) |
| v0.10 rider and bike weight in the Your bike bar | Plan a Climb inputs and Advanced Settings (INPUT-007) |
| v0.10 UX-001 emphasis on gear ratio and distance per pedal turn | Cadence or speed headline (UX-001, LAYOUT-003, D-11.6) |
| v0.10 Plan a Climb secondary line above the card | Climbing speed line below the cards; required distance per pedal turn in the CLIMB-007 caption (CLIMB-004) |
| v0.10 RESP-001 climb cards in one row at 1280 CSS px | Cards stacked in the results column (LAYOUT-001) |
| v0.10 FUNC-014 Comparison Setup card first below 600 CSS px | {label} card first at every width, one row below 600 (FUNC-014) |
| v0.10 Compare Bikes "Change ride inputs and physics in Explore Gears." | Removed; ride inputs edited in place (LAYOUT-005) |
| Explore Gears shift buttons (FUNC-002) | Gears Explained only; Explore Gears uses chips (EXP-005) |
| FUNC-014, CMP-S01, CMP-S03, CMP-S04 | Retired in v0.12; CMP-V01 to CMP-V12 |
| CMP-D01 to CMP-D04 | Retired in v0.12; dmin and dmax are defined in Section 4.1a, ratios in CMP-V08 |
| CMP-D05, CALC-G10 (biggest jump) | Retired in v0.12 before being built |
| CMP-M01 to CMP-M05, STATE-017 (compare modes) | Retired in v0.12 before being built; compareMode in older links is ignored |
| EXPL-009, EXPL-011 | Retired in v0.12; CMP-V06 sentence; no power in Compare Bikes |
| AT-095, AT-096 | Retired in v0.12 with the compare modes |
| "Start from {label}" | "Copy my bike" (MATCH-003) |
| "Match gear" and the closest-match badge | Removed; the comparison gear is always the closest match (MATCH-002) |
| "Compare effective gear ranges" | "Every gear, side by side" (CMP-V07) |
| v0.11 cadence or speed headline on Explore Gears (UX-001) | Gear ratio (EXP-V01) |
| v0.11 RPM headline on Plan a Climb (CLIMB-004) | Verdict in words (CLIMB-V01) |

## A.5 v0.10 change register

| **Area** | **Requirements** | **Change** | **Source** |
| --- | --- | --- | --- |
| Task picker | SCOPE-001, NAV-001–003, NAV-006, TASK-001–006, ERR-009, ARCH-002–003, AT-027, AT-031, AT-057, AT-059, AT-070, AT-078, AT-083 | New start screen and task selector; hash routes; Gears Explained becomes a link; no review notes on delivered pages | Daniel's site feedback, December 3, 2026 (items 1, 3, 4); hash routes and Home button decided November 18, 2026 |
| Your bike bar | BIKE-001–004, STATE-012, SETUP-002, GX-006, UX-001, FUNC-014, AT-011, AT-032, AT-033, AT-079 | One shared bike with rider and bike weight, changed in one place | Feedback item 1 |
| Labeling | LABEL-001–003, STATE-016, FUNC-006, FUNC-010, FUNC-011, STEP-005, SETUP-005, MATCH-002–003, INPUT-006, TERM-001, AT-034, AT-080 | "Example {Category} Bike" until the user picks or edits; then "Your Bike" | Feedback item 6 |
| Plan a Climb cards | FUNC-013, CALC-I08–I10, CLIMB-002–008, CAT-006, EXPL-008, EXPL-013, A11Y-009, RESP-001, SITE-002, CL1–CL4, AT-064, AT-081, AT-085 | User's bike plus up to three alternatives; expandable full table | Feedback item 2 |
| Effort levels | RIDE-009, INPUT-002, CALC-I00, CLIMB-003, POWER-004, E1–E3, AT-082 | Easy, Steady, Hard at 1.0, 1.4, 1.9 W/kg; Enter watts kept | Quick Answers decision, November 16, 2026 |
| Explore Gears rename | All references | "Explore a Gear" becomes "Explore Gears" | Decision November 22, 2026 |
| Setup chooser fixes | SETUP-002, SETUP-005, SETUP-007, AT-042, AT-084 | No "Find a setup" link; colon wording for wheel options; SRAM 10–52 suffixes and identification tip | Decisions November 29–30, 2026 |
| Site footer | SITE-004 | Small footer of site links below the calculator | Decision November 18, 2026 |
| Usability test | USABILITY-001 | Adds task, bar, and label checks and time to first verdict | Feedback item 3 |
| V10-01 · Setup chooser removed | SETUP-002, SETUP-003, SETUP-005, SETUP-006, MATCH-003, GX-006, FUNC-014, PRESET-003, AT-040, AT-042, AT-063, AT-072 (v0.9 numbering) | Carried from the v0.9 register. The separate setup chooser is removed. Explore Gears, both Compare Bikes cards, and Gears Explained each keep a standard dropdown preset picker and Edit, with "Help me identify my gearing", the wheel/tire choice (SETUP-005, SETUP-006 defaults), and, on the Comparison card only, "Start from {label}" (MATCH-003) beside it in one control group. The "I'm exploring options" / "I know my gearing" toggle is dropped; filters are an open question. A preset loads at once, focus stays on the dropdown, and one polite announcement says what loaded. A custom setup a preset replaces stays selectable. Later additions: the "keep" option offers Current Setup's wheel on both cards, with colon wording ("Keep the wheel/tire from {label}: [size]", "Use this bike's typical wheel/tire: [size]"); option text names the cassette wherever two catalog cassettes share speed count and endpoints (CAT-005), so every SRAM 10–52 option ends in "T-Type" or "XG-1275"; and the help explains the two SRAM 10–52 cassettes. Implemented in commits 7ca30e7, b85e809, and ee95486. Now reflected in the active text: SETUP-002, SETUP-003, SETUP-005, SETUP-006, SETUP-007, BIKE-001 to BIKE-003, FUNC-014, MATCH-003, and AT-040, AT-042, AT-063, AT-072, AT-079, AT-084. The setup control group for Current Setup moves into the Your bike bar when the bar is built; until then the calculator shows it on Explore Gears, the Compare Bikes card, and Gears Explained. | Approved November 29, 2026; additions November 30, 2026 |
| V10-03 · Presets and catalog | CAT-001, CAT-002, PRESET-001–005, AT-077, Section 3.3 tables, Section 11 sources, Section 10 fixture tests | Carried from the v0.9 register. Adds the 20 presets and 6 catalog cassettes in docs/preset-additions-v0.10.md, updates labels on three catalog entries, and removes gravel-2x10-4630-hg500-38, which differed only in tire: 21 cassettes and 50 presets (Road 14, Gravel 16, Mountain 10, Hybrid 10). This work also implemented v0.9 Section 3.3, which the code never had: it still carried the v0.7 list with load-time overrides. The Edit dialog gets a cassette picker filtered by sprocket count. Implemented in commits 31ae777, ecb454f, and 146b491. Now reflected in the active text: Section 3.3 tables, PRESET-003, PRESET-005, and the Section 11 sources. | Approved November 30, 2026 |
| V10-04 · Edit dialog help | SETUP-008 (SETUP-007 in the v0.9 edition), SETUP-002, AT-042 | Carried from the v0.9 register. The Edit dialog, for both setups, shows "Help me identify my gearing" beside the chainring and rear sprocket fields, and under the rear field the cassette picker and a three-paragraph help text, word for word: "Not sure of every sprocket?" (bold) … "Want to be sure? Each sprocket has its tooth count stamped on its face." Implemented in commits 7ca30e7 and 146b491. Now reflected in the active text as SETUP-008. | Approved November 30, 2026 |
| V10-05 · Labeling implemented | LABEL-001–003, STATE-016, BIKE-003, FUNC-011, MATCH-002–003, SETUP-005, AT-034, AT-080 | The labeling rule in the calculator as it is now: {label} in every visible string, accessible name, and announcement that referred to Current Setup, including Plan a Climb's "Compare with {label}" button. labelOrigin is serialized in links; links without it follow FUNC-011. Implemented in commit bbee885. LABEL-002 amended December 4, 2026: no "I know my gearing" trigger, no special case for re-choosing the loaded preset, and a "This is my bike" button in the example notice (BIKE-003), implemented in commit 9fa075b as a notice above every screen until the Your bike bar is built. Not built yet: the rest of the Your bike bar, the Plan a Climb card heading, and the STEP-005 trigger (no 1× chainring stepper yet). | Daniel, December 4, 2026 |
| V10-06 · Your bike bar implemented | BIKE-001–004, STATE-012, FUNC-014, GX-006, UX-001, AT-079 | The bar sits above every screen and holds the label, the Current Setup control group (dropdown, Edit, wheel/tire line, help), the setup detail, and rider and bike weight. Explore Gears and Gears Explained have no setup controls; the Compare card for Current Setup is a read-only summary. Amended December 4, 2026 (BIKE-003, BIKE-004): below 600 CSS px the bar always starts collapsed and "This is my bike" sits inside the expanded bar; the 390 × 844 rule applies to the default state; the bar collapses on "This is my bike" or on the next screen change. A Chrome check in test:site measures it (first task input at most 824 px; expanded bar 507 px, 596 px with the wheel choice open). Implemented in commit 7dffb6c. | Daniel, December 4, 2026 |
| V10-07 · Start screen and tasks implemented | TASK-001–006, NAV-001–004, ERR-009, INPUT-003, AT-027, AT-031, AT-057, AT-059, AT-078 | Start screen at #/, task strip with "All tasks" and "How gears work", Gears Explained at #/gears, route titles, unknown-hash notice, task H1s, Next rows, Compare result sentence first, and one native <dialog> for Advanced Settings opened from each task's summary line (INPUT-003 amended to say so). Every link that relied on #/ for Gears Explained now uses #/gears, and a test:site check keeps it that way; old /#/ links from Home forward to #/gears. /calculator without the slash already gets a 308 from Cloudflare Pages (checked on preview), so no _redirects rule is added; NAV-002 and AT-057 now accept 301 or 308. Not yet built: the site header's menu (NAV-001; the calculator still has its own header row) and Plan a Climb's verdict sentence (TASK-005), which ships with the cards. Implemented in commit d3622cf. | Daniel, December 4, 2026 |
| V10-08 · Climb engine ahead of the cards | ARCH-001, CALC-I00, CALC-I05–I10, CLIMB-005, E1–E3, CL1–CL4 | Pure functions in public/assets/js/calc-engine.js: the existing climbing math moved unchanged (commit 03c7b6a), then effortPower, climbVerdict, evaluateCandidate, changedTeeth, and selectCards with tests for E1–E3, CL1–CL4, boundaries, and ties (commit 41b983c). CLIMB-005 amended to define the tooth-difference tie-break. ARCH-001 deviation: the modules are plain JavaScript with JSDoc types, not TypeScript, because the site has no script build step; approved December 4, 2026. Candidate generation (CALC-I08) and the cards are not built yet. | Daniel, December 4, 2026 |
| V10-09 · Site header on the calculator | NAV-001, NAV-004, BIKE-004, AT-059, AT-079 | The calculator shows the site header (logo and site menu) from the include the content pages use, with shared header.css and menu.js; the site header's own theme toggle is left out because the calculator row carries one. The calculator row holds, in order, the task strip, "How gears work", Home, Units, Theme, Reset; the separate Gears link is gone (the site menu has Gears) and there is no second logo. On wide screens the strip and utilities share one row. On a 390 px phone the two rows measure 73 + 119 px, down from 222 px. The layout check adds 375 × 667: Explore Gears (529 px) and Plan a Climb (513 px) put their first input inside it; Compare Bikes does not (839 px) and is reported only. Measured December 4, 2026 at 375 × 667: showing the Comparison card before the read-only summary card on narrow screens would put #setupB at 542 px, and collapsing the summary card to its heading at 608 px; either would fit. The first was adopted: FUNC-014 amended December 4, 2026, and Compare Bikes is now required at 375 × 667 too (first input at 542 px). Implemented in commit 0c4e53d. | Daniel, December 4, 2026 |
| V10-10 · Effort levels implemented | RIDE-009, INPUT-002, CALC-I00, CLIMB-003, FUNC-011, E1–E3, AT-082 | Four-option radio group with the INPUT-002 descriptions; Steady default; Enter watts reveals RIDE-005 with the CLIMB-003 message; target cadence under a collapsed "More options". The Explore target comparison (POWER-002) uses the selected climbing power. Links carry effort; links without it open on Enter watts when they carry a power target and on Steady otherwise; quiz and content-page links carry Steady. RIDE-005's 50–500 W range applies to entered watts only, so a light rider on Easy (for example 36 W at 80 lb) still gets a result. Implemented in commit 84dea6f. | Daniel, December 4, 2026 |
| V10-11 · Plan a Climb candidates and cards implemented | CALC-I08–I10, CLIMB-002, CLIMB-004–008, CAT-006, EXPL-008, EXPL-013, TASK-005, A11Y-009, SITE-002, CL1–CL4, AT-081, AT-085 | climbCandidates in calc-engine.js generates CALC-I08 candidates (commit e78e2d6); for the Road baseline they are 46/30, 48/31, 46/32, 48/32, 46/33 and 43/30. No catalog entry has a fit group (D-10.5), so only chainring alternatives appear. The cards, "See easier options", the closest-available explanation, the no-candidate message, and "Show all {N} setups compared" follow CLIMB-004 to CLIMB-007 (commit e089791); "Compare side by side" replaces "Compare with {label}". "Will it fit my bike?" is plain text until that page exists. The TASK-005 sentence leads the {label} card and the announcement (commit 965ced9); EXPL-013 amended December 4, 2026 for "1 easier gear left" and for "an" before 8, 8.5, 11, 11.5, 18 and 18.5%. | Daniel, December 4, 2026 |

## A.6 v0.11 change register

| **Area** | **Requirements** | **Change** | **Phase** | **Source** |
| --- | --- | --- | --- | --- |
| Layout rules | LAYOUT-001–005 (new), Section 6.11 | Answer in view; result strip; headline number per task; no unrequested warnings; finish in place | P1 (001–003), P2 (004–005) | December 15, 2026 review; Daniel approved writing the rules December 19, 2026 |
| Calculator row | NAV-001, NAV-004, TASK-002, THEME-001, AT-058, AT-059, AT-070 | One row at 320 CSS px; short task labels below 1024; More menu with How gears work (narrow), All tasks, Units, Theme, Reset; no Home button | P1 | Same |
| Bike chip | BIKE-001–004, SETUP-001, STATE-010, STATE-012, FUNC-010, AT-011, AT-079 | Collapsed one-line chip at every width; full-screen dialog below 600 CSS px; compact setup form; H1 within 260 px at 390 × 844 | P1 | Same |
| Weights | INPUT-007 (new), INPUT-003, TASK-004, CLIMB-004, AT-092 | Rider and bike weight move from the bar to Plan a Climb and Advanced Settings; summary line names them | P1 | Same |
| Headlines | THEME-006 (new), TASK-005, CLIMB-004, EXPL-013, CMP-S04 (new), CALC-C01, CALC-C02, CALC-N04 (new), DISPLAY-001, TERM-001, J1–J3, TOL-010, AT-086, AT-089, AT-090 | One headline size; Plan a Climb leads with easiest-gear cadence and drops repeated numbers; Compare Bikes leads with lowest-gear and top-gear change | P1 | Same |
| Wide layout | LAYOUT-001, RESP-001, RESP-002, A11Y-001, A11Y-008, A11Y-010 (new), AT-086–AT-088 | Two columns at 1024 CSS px and wider; sticky results; climb cards stacked; strip accessibility | P1 | Same |
| Compare Bikes, Phase 1 | FUNC-014, CMP-S01, AT-091 | {label} card first at every width and one row below 600; PWR messages below the table on narrow screens | P1 | Same; reverses the December 4, 2026 FUNC-014 amendment, which the collapsed chip makes unnecessary |
| Compare Bikes, Phase 2 | CMP-M01–M05 (new), CMP-D04, CMP-D05 (new), CALC-G10 (new), STATE-017 (new), FUNC-011, MATCH-003, CLIMB-006, SITE-001, CAT-006, AT-052, AT-095, AT-096 | Part-change and two-bike modes; summary first with biggest jump; individual gears and power behind disclosures; narrow metric cards | P2 | Same |
| Explore Gears, Phase 2 | UX-001, EXP-005 (new), EXP-006 (new), FUNC-002, LAYOUT-004, POWER-001, GUIDE-001, AT-027, AT-032, AT-061, AT-093, AT-094 | "Estimate effort" disclosure; tooth chips easier to harder; no shift buttons; compact narrow drawing | P2 | Same |
| Plan a Climb, Phase 2 | CLIMB-009 (new), AT-098 | Grade buttons | P2 | Same |
| Finish in place | LAYOUT-005, FUNC-014, AT-097 | Compare Bikes edits ride inputs in place; cross-task instructions removed | P2 | Same |
| Build phases | ARCH-001, ARCH-002, SCOPE-002 | Phase tags and build order; usability session after Phase 1 | Not applicable | Same |
| Usability test | USABILITY-001 | Phone and desktop session after Phase 1; part-change, bike chip, and More menu tasks | Not applicable | Same |
| Corrections | SCOPE-001 | Gears Explained reference corrected from Section 6.1 to Section 6.4 | Not applicable | Found while editing |
| Explore headline in Phase 1 | UX-001, LAYOUT-003, ARCH-002, AT-032 | Explore Gears' cadence (or speed) headline moves to Phase 1, so AT-086's one-headline rule holds on every task screen; the rest of UX-001 stays in Phase 2 | P1 | Gap raised by Claude Code's Phase 1 plan; Daniel approved December 19, 2026 |
| Phase 1 review, items 1 and 2 | BIKE-003, CLIMB-004, UX-001, LAYOUT-001, LAYOUT-002, ARCH-002 | Bike line never cuts the compact form, with a short button label below 420 CSS px; button wording stays the same while open; climb weights follow the Enter watts field; Explore results drop their repeated weights line; sticky offsets measured from the top of the viewport because the site header is not sticky | P1 | Claude Code review notes; Daniel approved December 19, 2026 |
| Phase 1 questions, items 3 to 6 | LAYOUT-001, FUNC-014, EXPL-009 | Explore grade sits under estimated power in the results column and Setup details below both columns; narrow Compare {label} card is two lines; the EXPL-009 sentence drops its own percentage and uses plain wording | P1 | Claude Code questions; Daniel approved December 19, 2026 |
| Result strip edge | LAYOUT-001, LAYOUT-002 | The strip stays until the whole headline number is in view, so a number cut off at the screen edge never stands alone | P1 | Claude Code AT-088 scratch run; Daniel approved December 19, 2026 |

## A.7 v0.12 change register

Source for every row: `Bike_Gearing_Specification_v0.12_Changes.md`, approved by Daniel December 26, 2026, with the six amendments approved the same day. "Follow-on" rows are requirements that document did not name but would contradict.

| **Area** | **Requirements** | **Change** |
| --- | --- | --- |
| Compare two setups | CMP-V01–V12 (new), CMP-S02, MATCH-001–003, K1–K5, AT-099–AT-104, AT-108 | One page, no modes, no ride inputs; the comparison gear is always the closest match |
| Retired | FUNC-014, CMP-S01, CMP-S03, CMP-S04, CMP-D01–D05, CMP-M01–M05, STATE-017, CALC-G10, EXPL-009, EXPL-011, AT-095, AT-096 | See Appendix A.4. The J table loses its headline and biggest-jump columns; its values are unchanged |
| Make climbing easier | CLIMB-V01–V05 (new), CLIMB-004, CLIMB-006, CLIMB-008, EXPL-008, EXPL-013, AT-081, AT-089, AT-105 | The verdict leads; RPM only in "How this was worked out", the full table, and the target cadence field |
| Explore my gears | EXP-V01–V03 (new), UX-001, EXP-005, AT-032, AT-088, AT-106, AT-109 | Gear ratio leads; rear chips easier to harder; shift buttons stay |
| Headlines and strip | LAYOUT-001–005, THEME-006, TASK-005, AT-086, AT-087 | A headline may be a word or a ratio; new strip text |
| Bike and names | BIKE-001–004, LABEL-002, LABEL-003, AT-034, AT-079 | No bar on Compare Bikes; "Your bike" and {name} there |
| Wheels | SETUP-005, SETUP-006, AT-063, AT-101 | A preset from another category uses its typical wheel/tire in either setup |
| Weights and stepper | INPUT-006, INPUT-007, RIDE-008, STEP-001, STEP-005, AT-062, AT-092 | None on Compare Bikes |
| Follow-on | SETUP-001, SETUP-002, GEAR-005, FUNC-001, FUNC-004/005/009, FUNC-010, FUNC-011, CAT-006, CALC-P11, CW1, STATE-009, STATE-010, STATE-012, TASK-003, TASK-004, LINK-002, SITE-001, POWER-001, POWER-003, DISPLAY-001, TERM-001, A11Y-001, ARCH-001, ARCH-002, TOL-010, USABILITY-001, AT-016, AT-033, AT-037, AT-039, AT-040, AT-042, AT-044, AT-050, AT-052, AT-076, AT-078, AT-090, AT-091, AT-093, AT-097 | References to removed controls and modes updated |

## A.8 v0.12 preview review changes

Approved by Daniel December 26, 2026, after reviewing v0.12 on the preview site.

| **Area** | **Requirements** | **Change** |
| --- | --- | --- |
| Climb verdict | CALC-I05, CALC-I09, CLIMB-005, D-11.1, CL1, AT-082 | Low enough starts 3 RPM below the target, unrounded; "meets" is the same rule. CL1 becomes A 46/30, B 11–44, C 10–51 |
| Climb wording | CLIMB-V01, CLIMB-V02, CLIMB-V04, CLIMB-004, CLIMB-007, CLIMB-008, EXPL-008, EXPL-013, DISPLAY-001, AT-089 | A sentence for each verdict; new EXPL-008 text; the explanation gives the 3 RPM rule; one decimal when a whole number would contradict the verdict |
| Climb cards | CLIMB-005, CLIMB-006, AT-081 | No letters in headings or accessible names |
| Wheel choice | CMP-V03, SETUP-005, LABEL-003, AT-063 | "Wheels and tires" never opens by itself on Compare Bikes; "Keep the previous wheel/tire" for the rider's bike |
| Compare table | CMP-V08, SITE-002, AT-091 | Side-by-side ratios on narrow cards; a fit statement under the table |
| Explore link | EXP-004 | The page now says "How gears work", as EXP-004 already required |

Approved by Daniel December 26, 2026, as a follow-up:

| **Area** | **Requirements** | **Change** |
| --- | --- | --- |
| Gear chart | CMP-V07 | Stronger band and darker orange in Light; orange ticks taller in both themes |
| Disabled shift buttons | FUNC-002 | Readable text in Light |
| Wheel size | CMP-V03, CMP-V04 | The closed "Wheels and tires" line shows the size |
| Result strip | LAYOUT-002, AT-087 | Compare Bikes keeps the bike name at every width; below 375 CSS px it ends in "uphill"; long text wraps |

# Appendix B The thirteen decisions resolved in v0.9

This appendix is non-normative and unchanged in substance from v0.9. Each row states what was applied, why, and what changes if the decision goes the other way. Overruling any of them is a specification edit.

## B.1 Decisions carried from the October 15 Appendix B

| **ID** | **Decision** | **Applied** | **Why, and the cost of overruling** |
| --- | --- | --- | --- |
| D1 | Chainring stepper step size | 2 teeth per press; typed entry accepts any whole number from 20 through 60 (STEP-002) | Every 1× chainring in the sampled specifications was an even size, from 28 through 46. A 1-tooth step changes STEP-002, AT-075, and ST1–ST4. |
| D2 | Baseline presets whose sequences match no production cassette | All four baselines Verified; Road is Shimano HG710 11–36 | Presets are defined once and labeled honestly. See B.3. |
| D3 | Whether a chainring step keeps the selected rear sprocket | Keeps the rear sprocket (STEP-003) | The stepper exists to show what changing only the ring does; ST4 shows the alternative hides that. |
| D4 | Triple chainrings in Phase 1 | Excluded (CFG-001, PRESET-004) | Including them changes CFG-001, GEAR-003, GEAR-004, FUNC-002, and every drawing. |
| D5 | Number of examples in the chooser | 31: four baselines plus 27 examples; 21 Verified, 10 Representative | Trimming Representative examples is a data edit. |
| D6 | Verification standard before public launch | Retailer listings with two agreeing sources now; manufacturer primary pages before public launch | Retailer listings can carry transcription errors. |
| D7 | Campagnolo Ekar 13-speed | Not added; DEFER-006 | No complete bike in the sample used it. |
| D8 | Stepper for 2× setups | Not supported; DEFER-005 | Needs its own tooth-pair rule. |

## B.2 Decisions created by the fork between the two v0.8 editions

| **ID** | **Decision** | **Applied** | **Why, and the cost of overruling** |
| --- | --- | --- | --- |
| F1 | Displayed gear numbers | Within each chainring (GEAR-004) | Continuous numbering implies every large-ring gear is harder than every small-ring gear. |
| F2 | Default ride values | 7 mph, 5%, 75 RPM | The product emphasis is easier climbing (SCOPE-004). |
| F3 | Bike weight | One per setup (RIDE-004, RIDE-008) | A shared weight makes "should I buy this bike" unanswerable. |
| F4 | Drawing model | Solved geometry (ANIM-001–015) | The v0.7 schematic appeared to pedal backward. |
| F5 | Setup chooser | Radio with a default (SETUP-002, SETUP-005, SETUP-006) | The confirmation checkbox was skipped, letting a Mountain preset be compared on a road wheel. |

## B.3 The one tradeoff inside D2: which verified Road cassette

| | **Shimano 105 R7100, 11–34** | **Shimano HG710, 11–36 (applied)** |
| --- | --- | --- |
| Sprockets | 11, 12, 13, 14, 15, 17, 19, 21, 24, 27, 30, 34 | 11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 36 |
| S3 starting gear | Small ring, gear 2 · 34 × 30 at 77.8 RPM | Small ring, gear 3 · 34 × 28 at 72.59 RPM |
| Easier gears left on that ring | 1 | 2 |
| Gear range (GR1) | 455% | 481% |

The HG710 keeps the starting gear with two easier gears still to try. The R7100 11–34 remains available as road-2x12-5034-r7100.

## B.4 What to check first if you overrule any of these

Changing D2 or F2 changes numbers in Section 10. Changing F1 changes text throughout the interface. Changing F3 removes a feature. Changing F4 or F5 reverts a fix. In every case, rerun the fixture computation before editing the tables by hand.

# Appendix C Decisions in v0.10

This appendix is non-normative. "Applied" decisions are in Sections 1 to 11 and marked **[D-10.n]** where they govern. "Open" decisions need Daniel's call; the specification works as written until they are made.

| **ID** | **Decision** | **Status** | **What v0.10 does, and the cost of changing it** |
| --- | --- | --- | --- |
| D-10.1 | Where the Gears Explained lesson lives | **Open** | v0.10 keeps it inside the calculator at #/gears, reached by "How gears work", and drops it as a task. The alternative is to move the animation onto the /gears/ content page so the calculator is calculation only. Moving it changes GX-001 to GX-006, LINK-002, LINK-003, EXP-004, NAV-001, and the shared-state rules for the drawings, and needs the drawings to run outside the app shell. |
| D-10.2 | Effort levels in place of required watts | Applied | Easy, Steady, Hard at 1.0, 1.4, 1.9 W/kg of rider mass, with Enter watts kept (RIDE-009, CALC-I00), from the November 16 Quick Answers decision. Changing the values moves E1–E3, CL1–CL4, and the default first-load verdict. |
| D-10.3 | Climb verdict bands | Applied | Low enough at or above target cadence; Workable from 50 RPM; Too hard below 50 (CALC-I09). 50 RPM matches CAD-001 so the two never disagree. Since v0.12, Low enough starts 3 RPM below the target (D-11.1). |
| D-10.4 | Saving the user's bike between visits | **Open** (DEFER-008) | Not built. Within a visit the bike already carries across tasks. Building it changes FUNC-012, the Privacy page, and SEC-003 wording. |
| D-10.5 | Cassette fit groups | **Open, data** | CAT-006 defines the field, but no entry has a fit group yet, so Plan a Climb shows chainring alternatives only until fit groups are entered with sources. Freehub standards and derailleur capacity differ within a brand and speed count (for example, Shimano road HG versus Microspline mountain cassettes), so groups need checking against manufacturer compatibility charts, not inference. Recommended: enter them alongside the D6 primary-source review. |
| D-10.6 | Hills-by-rider-level grid | **Open** (DEFER-007) | Not in v0.10. Plan a Climb gives one verdict for one hill and effort. The grid could later sit under "Show all" as a second view. |
| D-10.7 | Alternative card rules | Applied | One-part changes only; A smallest change that works, B the other type, C most room to spare; at most three cards (CLIMB-005). Two-part changes (cassette and chainring together) appear in neither cards nor table in v0.10. Adding them grows the candidate list and needs a rule to keep A as the smaller change. |
| D-10.8 | Hash routes | Applied | Decided November 18, 2026: keep the prototype's hash routes and change the specification. The cost is that per-screen URLs are not separately indexed; NAV-003 keeps all screen headings in the delivered HTML to compensate. Revisited as D-11.3. |

# Appendix D Decisions in v0.11

This appendix is non-normative. "Applied" decisions are in Sections 1 to 11 and marked **[D-11.n]** where they govern. "Open" decisions need Daniel's call; the specification works as written until they are made, and none of them blocks Phase 1.

| **ID** | **Decision** | **Status** | **What v0.11 does, and the cost of changing it** |
| --- | --- | --- | --- |
| D-11.1 | Near-miss climb verdict | **Closed in v0.12**: Low enough starts 3 RPM below the target, and card selection uses the same rule (CALC-I09, CLIMB-005) | v0.11 keeps the v0.10 bands, so a setup at 74 RPM against a 75 RPM target reads Workable, and EXPL-008 says no change reaches the target (CL1, card B, at 73.9 RPM). Options: a "Just short" verdict within 3 RPM of the target, or within 5% of it, counted as meeting for card selection or not. Either changes CALC-I09, CALC-I05's use in CLIMB-005, EXPL-008, EXPL-013, the verdict text, CL1–CL4, and AT-081. Decide before Phase 2 ends. |
| D-11.2 | Compare Bikes default mode | **Closed in v0.12**: no compare modes | "Try a part change" is the default (CMP-M01), because comparing an upgrade to your own bike is the more common question and needs no second bike. Changing the default is a one-value edit to STATE-017, plus AT-095. |
| D-11.3 | Path routes in place of hash routes | **Open** (DEFER-009) | Hash routes stay (D-10.8). Path routes such as /calculator/climb/ would let each task, and pages that answer common upgrade questions, be found by search, which matters for the site's search-driven pages. Changing changes NAV-002, NAV-003, ARCH-003, FUNC-011, ERR-009, AT-057, and the hosting fallback. Phase 3. |
| D-11.4 | Home button in the calculator row | Applied | Removed, reversing the November 18, 2026 labeled Home button, because one row at 320 CSS px (NAV-004) has no room for it and the site logo and site menu already lead home. To restore it, put it in the More menu; putting it back in the row breaks NAV-004 at 320 px. |
| D-11.5 | Explore Gears defaults | Applied | The defaults stay 7 mph and 5% (D-F2), and LAYOUT-004 hides power, its message, and grade behind "Estimate effort" so the screen opens without a warning. The alternative, flat ground at 15 mph on Explore Gears only, would split the shared grade (STATE-004) and change FUNC-006, S3, PT1–PT6, AT-027, and AT-051. |
| D-11.6 | Explore Gears headline | **Reversed in v0.12**: the gear ratio leads (EXP-V01) | Cadence (SPEED) or speed (CADENCE) becomes the headline, reversing the v0.10 UX-001 emphasis on gear ratio and distance per pedal turn. Cadence answers "am I in the right gear?"; ratio and distance stay visible as secondary results and in the lesson. Reverting changes UX-001, LAYOUT-003, AT-032, and the strip text. |
| D-11.7 | Part-change starting point | **Closed in v0.12**: no compare modes | Part-change mode starts with an unchanged copy and asks which part to change, because without fit groups any automatic cassette choice could be one that doesn't fit the bike (for example a SRAM cassette offered for a Shimano road bike). Once fit groups exist, it starts with the next larger cassette in the bike's fit group. |
| D-11.8 | "All tasks" and utilities | Applied | "All tasks", Units, Theme, and Reset move into the More menu so the task control has the row to itself. The start screen stays reachable there and from the site menu. |

# Appendix E Decisions in v0.12

This appendix is non-normative. The specification works as written until the open decisions are made.

| **ID** | **Decision** | **Status** | **What v0.12 does** |
| --- | --- | --- | --- |
| D-12.1 | Whether "Compare two setups" should become "Compare my bike" | **Open** | Keeps the current name |
| D-12.2 | Whether removing the bike bar from Compare alone feels inconsistent | **Open** | Removes it (CMP-V02). Watch for it in USABILITY-001: ask someone to change their bike on Compare, then find it again on Climb |
