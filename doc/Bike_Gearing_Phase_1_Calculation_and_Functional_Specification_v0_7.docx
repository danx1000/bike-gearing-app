Bike Gearing Phase 1 Calculation and Functional Specification

Version 0.7 | October 3, 2026 | Consolidated implementation contract

This specification defines the educational gearing application for riders comparing their current bike with possible changes. It connects gear ratio to distance per pedal turn, then to cadence, speed, and estimated power under selected ride conditions. It is intended for product design, implementation, and acceptance testing.

Sections 1 through 11 contain the complete active specification. Every requirement has one authoritative definition. Acceptance tests reference those definitions without creating additional behavior. Appendix A records revision history and retired identifiers; it has no implementation authority. This edition replaces all earlier editions in full.

# 1 Scope and mode conventions

**SCOPE-001 [ALL]** Phase 1 provides Understanding Gears, Compare Setups, and a separate power-based climbing workflow. It is a browser-first educational application for derailleur bicycles, with a shared calculation engine. Prototype review does not establish completion of the full application or release gates.

**SCOPE-002 [ALL]** The model describes steady riding. It does not estimate a rider's fitness, sustainable duration, acceleration, fatigue, standing versus seated climbing, or transient shifting losses. Calories, wind controls, drafting, mechanical compatibility checking, and a comprehensive bike catalog are outside Phase 1.

Tags identify the active input, not the visible screen. Every requirement and test carries a tag. ALL applies to every workflow. SPEED and CADENCE apply to both ordinary screens. CLIMB applies only to the inverse workflow. A combined tag applies to each listed mode.

| **Tag** | **User controls** | **Calculated operating value** |
| --- | --- | --- |
| SPEED | Desired speed and selected gear | Cadence for each selected gear |
| CADENCE | Cadence and selected gear | Speed for each selected gear |
| CLIMB | Climbing power target and target climbing cadence | Climbing speed and required development |

**SCOPE-003 [ALL]** Numerical definitions in this edition govern mockups and implementations. Changes to formulas, thresholds, or behavior require an intentional specification revision. Configurable teaching thresholds are product conventions, not physiological limits or industry standards.

# 2 Inputs and defaults

## 2.1 Setup inputs

| **ID and mode** | **Input** | **Default** | **Valid committed value** |
| --- | --- | --- | --- |
| CFG-001 [ALL] | Front chainrings | 50 and 34 teeth | One or two unique integers, 20–60 teeth |
| CFG-002 [ALL] | Rear cassette | Road sequence in Section 3 | 5–13 unique integers, 9–60 teeth |
| CFG-003 [ALL] | Wheel and tire | ISO 28-622 | Supported ISO preset, or custom width 10–150 mm and bead seat diameter 100–800 mm; finite positive dimensions |
| CFG-004 [ALL] | Measured circumference | None | Optional 0.5–4.0 m; overrides the tire estimate |

## 2.2 Ride inputs

Ranges are inclusive. Imperial defaults define the same physical values in Metric. Increment values specify step buttons and slider interactions; valid typed decimal values and inherited full-precision values need not align with a step grid.

| **ID and mode** | **Input and default** | **Numeric range and step** | **Slider** |
| --- | --- | --- | --- |
| RIDE-007 [SPEED] | Desired speed; 15 mph exactly (6.7056 m/s; displays 24.1 km/h) | 0–60 mph, equivalent to 0–96.56064 km/h; step 0.1 in active speed unit | Same physical range; step 0.5 in active speed unit, with exact endpoints reachable |
| RIDE-001 [CADENCE] | Cadence; inherited from Current Setup on mode entry | 30–130 RPM; step 1 | 30–130 RPM; step 1 |
| RIDE-002 [ALL] | Road gradient; 0% | SPEED/CADENCE: −10% to +20%; CLIMB: 0% to +20%; step 0.5 percentage point | Same as numeric range and step |
| RIDE-003 [ALL] | Rider weight; 175 lb | 80–350 lb, equivalent Metric bounds; step 1 lb or 0.1 kg | Not required |
| RIDE-004 [ALL] | Bike weight; 22 lb | 10–80 lb, equivalent Metric bounds; step 1 lb or 0.1 kg | Not required |
| RIDE-005 [CLIMB] | Climbing power target; 180 W example | 50–500 W; step 1 W | Not required |
| RIDE-006 [CLIMB] | Target climbing cadence; 75 RPM | 60–90 RPM; step 1 RPM | Not required |

**INPUT-001 [SPEED, CADENCE]** Only the active ride input is editable. RIDE-001 has no independent startup or reset value; it is initialized by FUNC-015. Calculated speed and cadence are outputs and may exceed the corresponding editable range. Input bounds never clamp a calculated result. The speed maximum is an exploration bound, not a safe-speed recommendation.

**INPUT-002 [CLIMB]** Label RIDE-005 “Power you want to use on a sustained climb.” Identify 180 W as an example, never an estimate of capability, FTP, threshold, or 20-minute power. RIDE-006 is a planning preference, not an optimal cadence prescription. An optional target-relative comparison in ordinary screens uses this target only when the user has explicitly enabled that context; it does not affect the forward calculation.

## 2.3 Advanced inputs

| **ID and mode** | **Input** | **Canonical default** | **Valid range** |
| --- | --- | --- | --- |
| ADV-001 [ALL] | Drag area CdA | 0.40 m² | 0.15–0.80 m² |
| ADV-002 [ALL] | Rolling resistance coefficient Crr | 0.005 | 0.0015–0.020 |
| ADV-003 [ALL] | Air density | 1.225 kg/m³ | 0.90–1.35 kg/m³ |
| ADV-004 [ALL] | Drivetrain efficiency | 0.97 | 0.85–1.00 |

**INPUT-003 [ALL]** Keep Advanced Settings collapsed initially. Show descriptive help before expert numeric fields. Allow extra decimal precision in expert entry. All presets use the same physics assumptions until the user changes them; category alone never changes resistance or riding position. The Physics headwindMps field is fixed at zero in Phase 1.

**UNIT-001 [ALL]** Store and calculate in full-precision SI units. Convert only at input and display boundaries using 1 ft = 0.3048 m, 1 lb = 0.45359237 kg, and 1 mph = 0.44704 m/s. Imperial is the initial unit system. Conversion, focus, unchanged blur, and opening a panel do not commit rounded displays back to state. A real valid edit converts once. Block unit switching while an invalid draft exists and identify the field requiring correction.

**UNIT-002 [ALL]** Density uses kg/m³ in Metric and lb/ft³ in Imperial, meaning pounds of mass. Multiply kg/m³ by 0.3048³ / 0.45359237 for lb/ft³. Drag area uses m² or ft²; divide m² by 0.09290304 for ft². Convert validation bounds without changing the physical range. Show enough precision in boundary errors to make valid endpoint entry possible. Crr and efficiency are dimensionless.

**INPUT-004 [ALL]** Air density offers the elevation presets below and Custom density. Preset selection updates density and power. Direct density editing selects Custom density; selecting Custom initially preserves the value and focuses its field. Changing units or screens preserves the preset identifier and canonical density. For exact computation, convert geometric elevation h in metres to geopotential height H = 6356766h / (6356766 + h). Then rho = 1.225 × (1 − 0.0065H / 288.15)^(9.80665 / (287.05287 × 0.0065) − 1). The table is rounded verification data.

| **Elevation label Imperial** | **Metric label** | **Density kg/m³** | **Density lb/ft³ display** |
| --- | --- | --- | --- |
| Sea level | Sea level | 1.225000 | 0.0765 |
| 3,000 ft | 914 m | 1.121033 | 0.0700 |
| 5,000 ft | 1,524 m | 1.055585 | 0.0659 |
| 10,000 ft | 3,048 m | 0.904773 | 0.0565 |

**INPUT-005 [ALL]** Elevation help reads: “Estimated from elevation using standard dry-air conditions. Actual air density varies with temperature, air pressure, and humidity. Use Custom density if you have a better estimate.” These are model estimates with a sea-level temperature of 59°F and decreasing temperature with altitude, not measured local conditions or annual averages. Use the exact foot-to-metre conversions for preset calculations, not the rounded Metric labels.

# 3 Setup identification and selection

## 3.1 Baseline presets

**PRESET-001 [ALL]** Supply at least these four baseline example setups with complete editable rear sequences. Each is representative, not a verified stock specification for a named bicycle. Additional examples follow the same validation and labeling rules.

| **Setup** | **Front teeth** | **Rear sprocket teeth** | **ISO tire** |
| --- | --- | --- | --- |
| Road · 2×12 | 50/34 | 11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 34 | 28-622 |
| Gravel · 2×10 | 46/30 | 11, 13, 15, 17, 19, 21, 24, 28, 32, 36 | 40-622 |
| Gravel · 1×11 | 40 | 10, 12, 14, 16, 18, 21, 24, 28, 32, 38, 44 | 40-622 |
| Mountain · 1×12 | 32 | 10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51 | 61-622 |

**SETUP-001 [ALL]** Use a short category/count label such as “Gravel · 2×10” and detail “Front: 46/30 teeth · Rear: 11–36 teeth.” A single-line picker may combine them. Display front counts descending and rear endpoints ascending; do not separate them with a plus sign. Explain that 2×10 means two front chainrings and ten rear sprockets and T means teeth. It does not promise twenty distinct or equally usable ratios. Keep labels distinct from stable setup identifiers.

**SETUP-002 [ALL]** Offer “I know my gearing” and “I’m exploring options.” The first filters presets by front chainrings, rear count, and cassette endpoints; the second groups examples by category. Both allow editing and require wheel/tire confirmation for distance-based results. “Help me identify my gearing” maps manufacturer fields Crank, Crankset, and Chainrings to front teeth, and Cassette or Rear Cogs to the rear sequence. A preset is not proof of what is installed.

**SETUP-003 [ALL]** Endpoints and rear count do not identify intermediate sprockets. Retain the full sequence and mark it representative or verified, including source and component model when verified. Where sequences are ambiguous, offer identified cassette models already available or manual full-sequence entry. Do not invent an exact match or fetch unverified remote specifications. Full-sequence editing remains available without dominating the initial chooser.

**SETUP-004 [ALL]** Show tire size and whether circumference is estimated or measured. A tire or wheel change clears a prior measured override unless the user explicitly confirms it still applies; unrelated component edits preserve it. Missing wheel information follows ERR-004. A future bike catalog must distinguish brand, model, year, trim, market, and modifications; it is deferred.

## 3.2 Gear identity and shifting

**GEAR-001 [ALL]** Store validated front and rear arrays ascending. Generate every front × rear combination; sort by unrounded ratio ascending, then front teeth ascending, then rear teeth ascending for exact ratio ties. Assign contiguous gear numbers starting at 1. Numbers identify combinations within the current setup and are regenerated after component edits. Display “Gear 20 · 46 × 11” for the highest baseline Gravel 2×10 combination, with help identifying front × rear. Preserve selections by tooth pair, not old number.

**GEAR-002 [ALL]** Mark adjacent sorted ratios as near-duplicates when (higher / lower − 1) ≤ 0.03. Show nominal combination count and overlap markers, but no numeric count of “usable distinct gears.” Use the selected tooth pair consistently in diagrams, selectors, and tables.

**GEAR-003 [ALL]** The generic cross-chain advisory applies only to 2×: large front with either of the two largest rear sprockets, or small front with either of the two smallest. It never blocks a selection. Manufacturer-specific chainline rules are deferred.

**FUNC-001 [SPEED, CADENCE]** Selecting a ring, sprocket, or complete gear commits selection, results, highlights, explanation, and animation state as one transaction. Every comparison card has one visible Selected gear dropdown below its setup details. Gear selection needs no Edit dialog; preserve focus and announce the update.

**FUNC-002 [SPEED, CADENCE]** Shift controls move to one adjacent tooth count. A larger rear sprocket or smaller front ring lowers ratio. A smaller rear or larger front raises it. Use tooth counts or semantic directions, never array-index direction as user meaning. Disable unavailable endpoint shifts without wrapping. Hide front shifting for 1× setups.

# 4 Calculation definitions

Symbols use SI values: F and R are selected front and rear teeth; C is circumference in metres; d is development in metres per crank revolution; n is cadence in RPM; v is ground speed in m/s. For power, m is total mass in kg, theta is road angle, rho is density, eta is efficiency, and g = 9.80665 m/s². “Distance per pedal turn” is the user-facing name for development.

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

CALC-N01 [ALL] The nominal-width wheel formula is an approximation; tire construction, rim width, load, and pressure affect actual circumference. Wheel size matters: compare effective gearing using development whenever wheels differ. Gear ratio alone is insufficient. Chain pitch 0.0127 m is used only for proportional animation.

## 4.2 Steady power

| **ID and mode** | **Quantity** | **Definition** |
| --- | --- | --- |
| CALC-P01 [ALL] | Total mass m | riderKg + bikeKg |
| CALC-P02 [ALL] | Road angle theta | atan(gradePct / 100) |
| CALC-P03 [ALL] | Relative air speed | vAir = v; no wind in Phase 1 |
| CALC-P04 [ALL] | Aerodynamic power | 0.5 × rho × CdA × vAir × abs(vAir) × v |
| CALC-P05 [ALL] | Rolling power | Crr × m × g × cos(theta) × v |
| CALC-P06 [ALL] | Gravity power | m × g × sin(theta) × v |
| CALC-P07 [ALL] | Net wheel power | P_aero + P_roll + P_gravity |
| CALC-P08 [ALL] | Estimated pedal power | max(0, P_wheel / eta) |

CALC-N02 [SPEED, CADENCE] Use the active input to establish speed before calculating power. At fixed speed and shared grade, mass, and physics, power is independent of selected gearing and wheel circumference in this model. At fixed cadence a gear change changes speed and therefore power; power can remain at zero on a descent. Do not report braking wattage or negative rider power. Display interpretation follows Section 7.

## 4.3 Power based climbing

**FUNC-013 [CLIMB]** Accept grade, mass, target power, and target cadence; return climbing speed, required development, optional equivalent reference ratio, and a candidate setup table. Use shared mass and physics, and each candidate's own circumference. A negative shared grade disables the recommendation and prompts for 0% to +20%; it is not silently reset. Entering this workflow preserves ordinary speed/cadence state.

| **ID and mode** | **Step** | **Definition** |
| --- | --- | --- |
| CALC-I01 [CLIMB] | Target wheel power | selected climbing power × eta |
| CALC-I02 [CLIMB] | Solve speed | Find v where the CALC-P07 wheel power equals CALC-I01 |
| CALC-I03 [CLIMB] | Required development | 60 × solved v / target climbing cadence |
| CALC-I04 [CLIMB] | Equivalent reference ratio | required development / reference circumference; display aid only |
| CALC-I05 [CLIMB] | Candidate match | candidate minimum development ≤ required development; report lowest ratio, minimum development, and 60 × solved v / minimum development as cadence in its lowest gear |

**SOLVER-001 [CLIMB]** Use bisection on the monotonic level/uphill model. Start with [0, 5] m/s. Double the upper bound, capping it at 30 m/s, until the target is bracketed; explicitly evaluate 30 before declaring failure. Stop when bracket width ≤ 0.001 m/s or after 100 iterations. An unresolved bracket or convergence failure follows ERR-008. Use full-precision results in candidate matching.

**SOLVER-002 [CLIMB]** A match means the candidate offers a sufficiently low gear to meet or exceed the chosen cadence at the selected power and solved speed. It does not promise a discrete gear that achieves exactly the target cadence. A nonmatch means the lowest available gear requires a lower cadence, not that the climb is impossible. Report that cadence so the user can judge the tradeoff. Do not infer mechanical compatibility or personal capability.

# 5 State and transitions

## 5.1 Canonical state

The following fields define committed state. Draft input strings are separate and never sent directly to the calculation engine. Derived results are recalculated from committed state and are not independent editable settings.

| **ID and mode** | **State** | **Constraint or reference** |
| --- | --- | --- |
| STATE-001 [ALL] | Current selectedFrontIndex | Valid index; tooth-pair identity follows GEAR-001 |
| STATE-002 [ALL] | Current selectedRearIndex | Valid index; tooth-pair identity follows GEAR-001 |
| STATE-003 [SPEED, CADENCE] | activeInput and activeValue | Discriminated SPEED/speedMps or CADENCE/cadenceRpm; validation in Section 2; inherited transition handled by FUNC-015 |
| STATE-004 [ALL] | gradePct | RIDE-002; CLIMB eligibility checked separately |
| STATE-005 [ALL] | riderKg, bikeKg, Physics, densityPreset | Inputs in Section 2; bike mass shared across compared setups |
| STATE-006 [SPEED, CADENCE] | previousGear | Prior tooth pair and development for explanations |
| STATE-007 [SPEED, CADENCE] | shiftDirection | front-larger, front-smaller, rear-larger, rear-smaller, direct |
| STATE-008 [ALL] | crossChainAdvisory | Derived using GEAR-003 |
| STATE-009 [ALL] | comparisonSetup | Independent optional drivetrain, wheel, tooth pair, and selection origin |
| STATE-010 [ALL] | units, activeScreen, disclosures | Persist across ordinary screen changes |
| STATE-011 [CLIMB] | inverseQuery | Target power, target cadence, reference tire; shared grade/mass/physics |

**STATE-012 [SPEED, CADENCE]** Current Setup is one live object shared by Understanding Gears and Compare Setups. Editing it in either screen updates the other. Comparison Setup is independent. Switching screens preserves setup, ride inputs, input direction, units, and disclosure state. Valid comparison selections persist across changes to current gear, ride conditions, units, and screens, whether originally automatic or manual.

## 5.2 Initial gear and resets

**FUNC-006 [SPEED, CADENCE]** On a fresh default load, select the default Road setup and speed from Section 2. At that speed, choose the valid combination minimizing abs(calculated cadence − 85 RPM). On a new Current Setup preset in SPEED mode, use the same algorithm at the retained desired speed. For zero speed, use the default desired speed only as the selection reference while retaining the user's zero speed. Ties within 0.000001 RPM prefer no generic cross-chain advisory, then lower canonical gear number. There is no exclusion of other valid gears. The 85 RPM value is an initialization convention, not a fitness recommendation.

**FUNC-016 [CADENCE]** On a new Current Setup preset, preserve the entered cadence and choose the gear whose development is closest to the previous Current Setup development. Use the development tie-break in MATCH-001. If no previous valid development exists, use FUNC-006's default-speed selection algorithm. Selecting a Comparison Setup preset always uses MATCH-001, irrespective of active input mode.

**FUNC-010 [ALL]** Reset restores default Current Setup, SPEED mode, and all ordinary ride, climbing-target, and physics defaults in Section 2, including Sea level. Select the initial current gear with FUNC-006. Preserve units and independent Comparison Setup, including its selected tooth pair; revalidate its closest-match annotation. Reset clears invalid drafts and optional target context and returns disclosures to their initial state. It does not erase a saved comparison.

## 5.3 Operating point and edits

**FUNC-015 [SPEED, CADENCE]** “Set cadence instead” and “Set speed instead” switch the active independent variable using Current Setup's full-precision derived value. Preserve its speed, cadence, and power without a rounding jump. The comparison then uses the newly shared independent value and may change its operating point. Do not claim both operating points are preserved when the two developments differ.

**FUNC-017 [SPEED, CADENCE]** If the inherited value lies outside the new input's editable range, retain and display the inherited operating point with an inline request for a valid edit. Do not clamp or snap. Mark it as an inherited value, not a valid manual entry; keep the slider at its nearest endpoint with text explaining it cannot represent that value. A valid edit clears the notice. Returning to the previous direction is allowed. This covers zero RPM and speeds above RIDE-007's maximum as well as cadence above 130 RPM.

**FUNC-003 [CADENCE]** A valid cadence edit holds selected gears fixed and continuously updates speed, power, and animation while dragging. **FUNC-018 [SPEED]** A valid desired-speed edit holds selected gears fixed and continuously updates required cadence, power, and animation. Neither interaction automatically shifts a gear. Explanations are selected by Section 7.

**FUNC-004 [ALL]** Grade changes recompute power or the climbing solution. They do not change selected gear or the ordinary speed/cadence pair. **FUNC-005 [ALL]** Weight changes have the same scope. **FUNC-009 [ALL]** Advanced physics edits update power or the climbing solution; circumference edits also change development and whichever ordinary operating value is derived. **FUNC-008 [ALL]** Unit toggling follows UNIT-001 and UNIT-002.

**FUNC-007 [ALL]** Validate component edits together before Apply. Preserve the selected tooth pair if it still exists. If an edit removes Current Setup's pair, choose the nearest development to its previous selection; if it removes Comparison Setup's pair, use MATCH-001 against Current Setup. Apply wheel-edit handling from SETUP-004 first. Invalid or cancelled edits leave both setups unchanged. Do not replace a removed selection with an arbitrary numbered gear.

**FUNC-011 [ALL]** Sharing serializes validated configuration, active input direction/value, selected tooth pairs, units, and applicable comparison state in a versioned URL. Do not include identifying personal data. Use bounded arrays and scalar types matching Section 2; limit serialized state to 8 KiB. **FUNC-012 [ALL]** Optional local persistence stores only the same non-sensitive configuration and has a clear-data action. A supplied shared state takes precedence over local state; it is validated using ERR-005. No persistence is required to operate the app.

# 6 Screen behavior and comparison

## 6.1 Understanding Gears

**UX-001 [SPEED, CADENCE]** Use one reading order: compact setup and active ride input; dominant drivetrain and gear controls; primary results; one concise why sentence. Gear ratio and distance per pedal turn receive greatest emphasis. Cadence stays visible in neutral gray with accessible contrast; warning severity styling is separate. Speed, estimated power, and rider/bike weights remain visible and secondary.

**UX-002 [SPEED, CADENCE]** Explain ratio as wheel turns per pedal turn and cadence as pedal revolutions per minute. Keep Set cadence instead and Set speed instead secondary. Remove the What changed heading and separate box. Collapse View all gears initially. Put gear inches, wheel RPM, gear range, and setup details in expanded views. Use conditional goal-specific interpretation, never a universal best-gear score or a claim that a manageable cadence proves adequate fitness.

## 6.2 Compare Setups

**FUNC-014 [SPEED, CADENCE]** Label the cards Current Setup and Comparison Setup throughout visible and accessible text. Each Edit button changes components and wheel/tire details and identifies which setup is being edited. Remove Swap and Open A/B in Understanding Gears. Gear controls follow FUNC-001. Shared conditions are explicit and editable: active speed or cadence, slope, rider weight, bike weight, and physics. The shared bike weight isolates gearing; different candidate bike weights are not modeled in ordinary comparison.

CMP-S01 [SPEED, CADENCE] “Selected Gears Compared” shows ratio, distance per pedal turn, speed, cadence, and Estimated power needed for the two chosen combinations. Each setup uses its own circumference. Do not duplicate the card gear selectors above this table.

“Full Setups Compared” contains the following four rows for the complete available gearing. Detailed range visualization is collapsed initially.

| **ID and mode** | **Summary row** | **Definition** |
| --- | --- | --- |
| CMP-D01 [ALL] | Lowest distance per pedal turn | Own circumference × minimum ratio |
| CMP-D02 [ALL] | Highest distance per pedal turn | Own circumference × maximum ratio |
| CMP-D03 [ALL] | Gear range | CALC-G08 for each setup and difference in percentage points |
| CMP-D04 [ALL] | Lowest gear ratio | Minimum ratio for each setup |

CMP-S02 [SPEED, CADENCE] Replace separate numbered lists with one collapsed “View all gears compared” table. Group gear number plus front/rear teeth, ratio, and distance per pedal turn under each setup. Include every combination, aligned by list position only; explain that row numbers are identifiers, not equivalent gearing. Use a dash for missing rows when counts differ. Mark each selection with text and color. Use semantic grouped headers and a keyboard-focusable horizontal-scroll region on narrow screens.

## 6.3 Closest comparison gear

**MATCH-001 [SPEED, CADENCE]** Creating Comparison Setup or selecting a new comparison preset selects the combination minimizing abs(comparison development − current development), using each wheel and unrounded values. For differences tied within 0.000001 m per turn, prefer no generic cross-chain advisory, then lower canonical gear number. Preserve Current Setup and ride inputs. If Current Setup lies outside the comparison range, choose the nearest endpoint and explain that its distance cannot be matched exactly. Missing circumference follows ERR-004.

**MATCH-002 [SPEED, CADENCE]** Mark an automatically matched selection “Closest match to your current gear.” This describes distance similarity, not fitness or component compatibility. Re-evaluate the annotation after relevant changes; remove it if no longer closest, without changing the selected gear. Provide “Match current gear” for explicit rematching. A manual choice clears the automatic annotation. Highlight the actual selected combination in the combined table regardless of selection origin.

**MATCH-003 [SPEED, CADENCE]** “Start from Current Setup” in the comparison chooser copies components, tire/circumference, and selected tooth pair once into an independent Comparison Setup. This is the only general setup-copy action. Subsequent component edits follow FUNC-007. Upgrade results are gearing calculations and never assert that parts fit or shift correctly together.

# 7 Guidance and explanations

## 7.1 Power interpretation

**POWER-001 [SPEED, CADENCE]** Label the ordinary result “Estimated power needed” with “Based on selected ride conditions; your actual power may differ.” Show watts even when no target context exists. Expanded help explains mechanical pedal power, steady riding, and sensitivity to position, tires/surface, slope, mass, density, and efficiency. Do not infer capability from age, riding history, or speed alone. At fixed speed, shifting changes cadence and pedal force rather than estimated power in this constant-efficiency model.

**POWER-002 [SPEED, CADENCE]** Optional context compares positive estimated power with the explicitly enabled climbing target. Keep it secondary and omit it when disabled, stopped, or coasting/braking. These are UX comparison bands, not physiological zones. Use the single set of boundaries below.

| **ID and mode** | **Required power as percent of selected target** | **Label** |
| --- | --- | --- |
| BAND-001 [SPEED, CADENCE] | Below 75% | Well below selected climbing target |
| BAND-002 [SPEED, CADENCE] | 75% to below 90% | Below selected climbing target |
| BAND-003 [SPEED, CADENCE] | 90% through 110% | Near selected climbing target |
| BAND-004 [SPEED, CADENCE] | Above 110% through 130% | Above selected climbing target |
| BAND-005 [SPEED, CADENCE] | Above 130% | Well above selected climbing target |

## 7.2 Mode aware flags

**FLAG-001 [CADENCE]** When positive calculated speed is below 8 mph at exactly 0% grade, show “At your entered cadence, this gear produces a low road speed. Select a higher gear or increase cadence if you want to go faster.” This is an optional-speed-goal explanation, not an assertion that the gear is for climbing. The flag is disabled in SPEED and CLIMB modes; speed-mode low-cadence guidance is defined by CAD-001.

**FLAG-002 [SPEED, CADENCE]** When positive required power exceeds 130% of an enabled climbing target at exactly 0% grade, show mode-specific text. SPEED: “Your selected speed requires substantially more estimated power than the selected climbing target. Reducing speed would lower the estimate.” CADENCE: “The speed produced by this gear at your entered cadence requires substantially more estimated power than the selected climbing target. A lower gear or lower cadence would reduce speed and the estimate.” Do not imply shifting at fixed speed reduces power.

**FLAG-003 [SPEED, CADENCE]** When speed is positive, grade is above 3%, and estimated pedal power is below 40 W, show mode-specific text. SPEED: “Your selected speed gives a low estimated climbing power. Check that the speed matches the climb you want to explore.” CADENCE: “This gear at your entered cadence gives a low estimated climbing speed and power. Check that the cadence matches the climb you want to explore.” Do not ask a speed-mode user to correct an input they did not enter.

**GUIDE-001 [SPEED, CADENCE]** Flags are advisory and never block selection, change values, or open a modal. Suppress them while stopped or when net wheel power is nonpositive. Keep cadence advice beside its gear selector and power context beside watts. Show at most one power flag: FLAG-002, then FLAG-003, then FLAG-001 in priority order. When FLAG-002 appears, omit the redundant BAND-005 text while retaining numeric power. These conditions do not classify physiological plausibility.

## 7.3 Cadence guidance

| **ID and mode** | **Cadence while moving and pedaling** | **Heading** |
| --- | --- | --- |
| CAD-001 [SPEED, CADENCE] | Below 50 RPM | Very slow pedaling |
| CAD-002 [SPEED, CADENCE] | 50 through 100 RPM | No warning |
| CAD-003 [SPEED, CADENCE] | Above 100 through 120 RPM | Fast pedaling |
| CAD-004 [SPEED, CADENCE] | Above 120 RPM | Very high cadence |

**GUIDE-002 [SPEED]** Low-cadence advice suggests selecting a lower effective gear. At the lowest gear, say “This setup is already in its lowest gear. A higher target speed would increase cadence, but would also change estimated power.” With a lower gear available, the corresponding explanation may mention that increasing speed also raises cadence, without recommending it as a fitness solution. For high cadence with a higher gear available, say “Choose a higher gear or reduce your target speed.” At the highest effective gear, say “This setup is already in its highest gear. A lower target speed would reduce cadence.” Determine endpoints by development, not a visual index.

**GUIDE-003 [CADENCE]** Low-cadence advice says “Increase the entered cadence if you want to pedal faster.” High-cadence advice says “Lower the entered cadence if you want to pedal more slowly.” Do not suggest that shifting changes the entered cadence. Cadence warnings do not claim the selected cadence or power is sustainable or unsustainable for a particular rider.

**GUIDE-004 [SPEED, CADENCE]** At zero speed show zero cadence, zero power, and “Stopped”; suppress cadence warnings and coasting text. For a moving descent label cadence as the rate needed to pedal at that speed; coasting does not require it. If net wheel power is nonpositive, show the coast/brake explanation and suppress pedaling-cadence warnings. If pedal power is positive, warnings describe pedaling at that speed and never claim the rider must pedal while coasting. Retain actual derived values, including values outside editable ranges.

## 7.4 One sentence explanation

**EXPL-000 [SPEED, CADENCE]** Use one dynamic why sentence adjacent to results, allowed to wrap naturally. It reflects the latest successful action; validation messages, cadence warnings, and optional power context remain separate. Initial text explains the current ratio and distance. Do not stack previous change reports. Coasting/stopped interpretation takes precedence over ordinary shift explanations; the approved speed-edit sentence remains the action feedback while the state label appears with the results.

**EXPL-001 [SPEED, CADENCE]** A ratio decrease greater than 1% links the selected tooth change to shorter distance per turn. SPEED ends with faster pedaling to maintain selected speed; CADENCE ends with lower speed at entered cadence. **EXPL-002 [SPEED, CADENCE]** A ratio increase greater than 1% makes the inverse comparison: longer distance, slower pedaling at fixed speed, or higher speed at fixed cadence. Do not call lower gearing a reduction in total required power at fixed speed.

**EXPL-003 [SPEED, CADENCE]** A ratio change of 1% or less says the overall ratio is nearly the same. Mention chainline or preparation for the next shift only when applicable to the actual change. **EXPL-004 [CADENCE]** For an increased or decreased cadence, explain that the same gear gives correspondingly higher or lower road speed. **EXPL-010 [SPEED]** After a valid desired-speed change use exactly “Cadence and Power changed to reflect the new speed.”

**EXPL-005 [SPEED, CADENCE]** A grade increase explains that the ordinary operating speed stays the same and the estimate reflects the changed slope. Avoid claiming the displayed power must increase when it remains at the zero floor. **EXPL-006 [SPEED, CADENCE]** When moving with nonpositive net wheel power, say gravity can sustain or increase that speed, so pedal power is zero and coasting or braking may be needed. It does not apply while stopped.

**EXPL-007 [ALL]** The cross-chain advisory explains that extreme chain angles may increase noise, friction, or wear and that the rule is generic and manufacturer guidance varies. **EXPL-008 [CLIMB]** A nonmatch explains that the lowest gear moves the bike farther per turn than the target development and reports its implied cadence; smaller front teeth, larger rear teeth, or smaller circumference would reduce development. This is not a fit recommendation. **EXPL-009 [SPEED, CADENCE]** The complete-setup comparison sentence identifies the lower minimum development, accounting for wheels, or states equality. Keep it separate from selected-gear numeric results.

# 8 Presentation accessibility and validation

## 8.1 Display precision

**DISPLAY-001 [ALL]** Apply this table only at rendering boundaries. Comparisons, matching, state transitions, and calculations use unrounded values. A display round trip returns the same values without drift. Guidance thresholds use unrounded results, even near a displayed boundary.

| **Metric** | **Display** |
| --- | --- |
| Ratio | 2 decimals; 3 in expanded detail |
| Distance per pedal turn and required development | 0.1 ft/rev or 0.01 m/rev |
| Speed | 0.1 mph or 0.1 km/h |
| Cadence and power | Whole RPM and whole watts |
| Gear range | Nearest whole percent |
| Equivalent required ratio | 2 decimals |
| Gear inches | 1 decimal, detail only |
| Gradient | 1 decimal only when needed |
| Weight | Whole lb or 0.1 kg |
| Percent change | Whole percent for absolute change ≥ 10%; otherwise 1 decimal |
| Density | 4 decimals lb/ft³ or 3 decimals kg/m³ |
| Drag area | 2 decimals in either unit system |

## 8.2 Animation

| **ID and mode** | **Element** | **Required behavior** |
| --- | --- | --- |
| ANIM-001 [SPEED, CADENCE] | Crank | Continuous rotation proportional to calculated or entered cadence; zero at stopped |
| ANIM-002 [SPEED, CADENCE] | Chain | Proportional to CALC-G07; shifting transition 250–450 ms |
| ANIM-003 [SPEED, CADENCE] | Rear wheel | Proportional to CALC-G04; visual cap allowed at high speed |
| ANIM-004 [SPEED, CADENCE] | Rear derailleur | Upper pulley lateral position aligns with selected sprocket |
| ANIM-005 [SPEED, CADENCE] | Cage take-up | Three states by normalized engaged tooth sum u = (F + R − Smin) / (Smax − Smin): u < 1/3 retracted; 1/3 ≤ u < 2/3 neutral; otherwise extended. If equal endpoints, neutral |
| ANIM-006 [SPEED, CADENCE] | Front derailleur | Simplified lateral movement for 2× only |
| ANIM-007 [SPEED, CADENCE] | Selection | Stroke, shape, or text change in addition to color |
| ANIM-008 [SPEED, CADENCE] | Reduced motion | Honor prefers-reduced-motion with static gear states and numeric updates; no continuous motion required |

**ANIM-009 [SPEED, CADENCE]** On a coasting interpretation use a static crank/chain and a labeled wheel motion or static state; do not present computed pedaling cadence as observed rider activity. Animation consumes calculated state and never supplies numerical results. A static prototype can support behavior review, but does not satisfy the final continuous-animation requirement.

## 8.3 Accessibility and layout

| **ID and mode** | **Requirement** |
| --- | --- |
| A11Y-001 [ALL] | All selectors, sliders, inputs, comparison actions, and disclosures work by keyboard with visible focus |
| A11Y-002 [ALL] | Rings/sprockets expose tooth count and selection; controls expose active unit and mode in accessible labels |
| A11Y-003 [ALL] | Polite result announcements after meaningful changes, never every animation frame; preserve focus |
| A11Y-004 [ALL] | Selection, warnings, flags, and comparison states use text or shape as well as color; neutral cadence text retains sufficient contrast |
| A11Y-005 [ALL] | Core touch targets at least 44 × 44 CSS px |
| A11Y-006 [ALL] | Suppressing motion loses no calculation or selection information |
| RESP-001 [ALL] | Desktop keeps the drivetrain dominant with adjacent controls and results |
| RESP-002 [ALL] | Mobile follows UX-001, then secondary ride conditions and collapsed details; no page-level horizontal overflow; only the detailed comparison table may scroll horizontally |
| RESP-003 [ALL] | No definition, selection, or error recovery depends on hover |

## 8.4 Invalid and exceptional state

| **ID and mode** | **Condition** | **Behavior** |
| --- | --- | --- |
| ERR-001 [ALL] | Invalid tooth count or missing field | Reject Apply, identify field, retain last valid setup |
| ERR-002 [ALL] | Duplicate teeth | Reject and identify duplicate; sorting is allowed but deduplication is not |
| ERR-003 [ALL] | Invalid numeric draft | Parse the complete string; reject blanks, malformed values, NaN, Infinity, and out-of-range manual input. Retain visible draft and last valid result with an error; slider interactions stay within bounds. Inherited mode values use FUNC-017 |
| ERR-004 [ALL] | Missing wheel information | Show ratio; disable development, speed/cadence derivation, power, and inverse matching; say “Select a wheel/tire size.” Defer automatic matching until information is valid; never guess a match |
| ERR-005 [ALL] | Corrupt shared state | Reject invalid fields; validate related setup/selection as a unit, fall back to safe defaults, and show a nonblocking notice. Never silently substitute tooth counts within an invalid setup |
| ERR-006 [ALL] | Non-finite calculation | Never render NaN or Infinity; record a diagnostic without personal data and show “Unable to calculate with these settings” |
| ERR-007 [ALL] | Unsupported combination | Keep editable; never silently substitute teeth or claim mechanical compatibility |
| ERR-008 [CLIMB] | Bracket or convergence failure | Report calculation failure with ERR-006 wording; do not call the rider's inputs impossible |

# 9 Architecture and release controls

**ARCH-001 [ALL]** Implement calculations and derived guidance as pure TypeScript modules with no React, DOM, animation, network, or storage dependencies. Separate setup, ride, physics, inverse query, and UI state. Results include ratio, development, speed, cadence, pedal power, and typed mode-specific advisories. The inverse result includes climbing speed, required development, optional reference ratio, and candidate match records. Eliminate legacy cadence-only state and the misleading climbing-gear-on-flat flag type.

**ARCH-002 [ALL]** Build and verify calculations and validation first, then static gear selection, mode/state transitions, comparison and explanations, and finally continuous animation. Keep the model shared between ordinary and inverse workflows. Usability tuning changes configurable guidance only through a versioned specification update.

## 9.1 Security requirements

Security controls apply in every input mode. Their operational verification record is the separate Bike App Security Checklist in 01 Project Management. This specification defines required behavior, not completion status.

| **ID and mode** | **Control** | **Requirement** | **Gate** |
| --- | --- | --- | --- |
| SEC-001 [ALL] | Browser-first execution | Gearing calculations, inverse solving, comparison logic, animation state, and educational explanations run client-side wherever practical. | Required |
| SEC-002 [ALL] | No Phase 1 user accounts | Do not implement registration, login, password handling, sessions, or user identity in Phase 1. | Required |
| SEC-003 [ALL] | No Phase 1 application database | Do not deploy an application database or server-side user-state store. Optional preferences may use browser-local storage only when they are non-sensitive and can be cleared by the user. | Required |
| SEC-004 [ALL] | No sensitive data collection | Phase 1 shall not request or persist passwords, payment data, health data, precise location, government identifiers, or other sensitive personal information. | Required |
| SEC-005 [ALL] | Private source repository | The development repository remains private through Phase 1 unless a deliberate decision is made to open-source the project. | Required |
| SEC-006 [ALL] | No secrets in source | Passwords, API keys, tokens, private keys, and cloud credentials may not be hardcoded, committed, placed in documentation, or included in screenshots. Local secrets use ignored environment files; production secrets use the hosting platform secret store if ever needed. | Required |
| SEC-007 [ALL] | Minimize dependencies | Prefer platform and framework capabilities over unnecessary packages. Every added dependency must have a clear purpose; production dependency versions are locked reproducibly. | Required |
| SEC-008 [ALL] | Automated dependency scanning | Continuous integration or repository automation scans direct and transitive dependencies for known vulnerabilities on changes and on a recurring basis. | Required before beta |
| SEC-009 [ALL] | Automated source-code scanning | Static security analysis runs automatically on pull requests or equivalent pre-release changes and on the production branch. | Required before beta |
| SEC-010 [ALL] | Automated secret scanning | Repository history and new pushes are scanned for credentials and tokens; a detected secret is treated as compromised and rotated rather than merely deleted from the latest file. | Required before beta |
| SEC-011 [ALL] | Strict input validation | All editable numeric and drivetrain inputs are validated for type, finite value, allowed range, length, and duplicate/invalid tooth-count conditions before use. Invalid state never reaches the calculation engine. | Required |
| SEC-012 [ALL] | Safe rendering of user-entered text | Do not render user-controlled content as executable HTML. Avoid unsafe HTML injection APIs; any future exception requires documented sanitization and security review. | Required |
| SEC-013 [ALL] | Third-party scripts are exceptional | Do not add advertising, analytics, widgets, tag managers, or other third-party scripts unless their product value and data/security implications have been reviewed. | Required |
| SEC-014 [ALL] | Local development is local by default | Development servers bind to localhost by default. Do not expose a development port to the public Internet or bind to all interfaces unless there is a documented, temporary need. | Required |
| SEC-015 [ALL] | HTTPS and browser security headers | Production is HTTPS-only. Configure appropriate browser protections, including a restrictive Content Security Policy, MIME sniffing protection, clickjacking protection, and a deliberate referrer policy. | Required before public beta |
| SEC-016 [ALL] | Administrative MFA/passkeys | Repository, hosting, DNS, domain registrar, and other production-administration accounts use MFA or passkeys where the service supports them. | Required before public beta |
| SEC-017 [ALL] | Least-privilege deployment credentials | CI/CD and deployment tokens receive only the permissions needed for their task and are not reused as personal administrator credentials. | Required before beta |
| SEC-018 [ALL] | Separate preview and production | Experimental builds use preview/development environments. Production configuration and credentials are not used for ordinary development testing. | Required before beta |
| SEC-019 [ALL] | Security update discipline | Supported OS, browser, IDE, runtime, framework, and dependencies are kept current. Known security updates are not deferred without an explicit reason. | Required |
| SEC-020 [ALL] | Recoverability | Source control history, reproducible builds, and a documented rollback path allow the last known-good production release to be restored. | Required before beta |
| SEC-021 [ALL] | Development-workstation baseline | The primary development PC keeps Bitdefender real-time protections active, Windows and development tools updated, screen/login protection enabled, and full-disk encryption enabled where available. | Required |

**SEC-GATE [ALL]** Before beta release, verify applicable SEC controls or record explicit approved exceptions in the operational checklist with evidence, owner, and verification date. No known Critical or High vulnerability may remain without documented acceptance. A new backend, account system, application database, uploaded user content, or third-party service requires scope and security review before implementation. Maintain the security checklist separately from feature acceptance; prototype review is not release approval.

# 10 Verification

Tests below are verification scenarios for the referenced requirements. They do not override their definitions. Perform numerical checks before display rounding, then verify displayed values and interaction behavior. This publication does not claim that an implementation has passed them.

## 10.1 Numerical fixtures

V1–V7 [CADENCE] use defaults in Section 2 except as shown. Tire size is ISO width-BSD. Values below are rounded display references; the unrounded formula result is the test oracle. Power context is tested separately so fixtures do not embed obsolete flags.

| **Vector** | **Gear and tire** | **RPM** | **Grade** | **Development ft/rev** | **Speed mph** | **Power W** |
| --- | --- | --- | --- | --- | --- | --- |
| V1 | 34×34; 28-622 | 80 | 0% | 7.0 | 6.4 | 19 |
| V2 | 34×28; 28-622 | 80 | 6% | 8.5 | 7.7 | 212 |
| V3 | 34×34; 28-622 | 80 | 6% | 7.0 | 6.4 | 172 |
| V4 | 50×11; 28-622 | 90 | 0% | 31.8 | 32.5 | 839 |
| V5 | 50×11; 28-622 | 90 | −10% | 31.8 | 32.5 | 0 |
| V6 | 40×44; 40-622 | 75 | 8% | 6.6 | 5.6 | 196 |
| V7 | 32×51; 61-622; bike 30 lb | 70 | 10% | 4.8 | 3.8 | 169 |

I1–I4 [CLIMB] use rider 190 lb, bike 22 lb, 180 W target, 75 RPM target cadence, and default physics. Match among the baseline presets using each wheel.

| **Vector** | **Grade** | **Speed mph** | **Required development m/rev** | **Matching baseline presets** |
| --- | --- | --- | --- | --- |
| I1 | 8% | 4.8 | 1.72 | Mountain only |
| I2 | 10% | 3.9 | 1.41 | None; Mountain lowest gear implies about 72 RPM |
| I3 | 12% | 3.3 | 1.19 | None |
| I4 | 15% | 2.7 | 0.96 | None |

| **Range vector [ALL]** | **Setup** | **Minimum ratio** | **Maximum ratio** | **Display range** |
| --- | --- | --- | --- | --- |
| GR1 | 50/34; 11–34 | 1.000 | 4.545 | 455% |
| GR2 | 50/34; 11–28 | 1.214 | 4.545 | 374% |
| GR3 | 40; 10–44 | 0.909 | 4.000 | 440% |
| GR4 | 32; 10–51 | 0.627 | 3.200 | 510% |

S1 [SPEED] has development 5 m/rev and speed 5 m/s: cadence 60 RPM. S2 [SPEED] doubles development at that speed: cadence 30 RPM with identical power. S3 [SPEED] uses default Road at 15 mph: FUNC-006 selects Gear 12, 34×15, about 83.33 RPM. S4 [SPEED] uses 50×11, 28-622 at 6.4 mph: cadence about 17.73 RPM; the low-cadence warning applies and FLAG-001 does not. These cases anchor the revised default and reported regression.

| **Tolerance ID and mode** | **Quantity** | **Maximum absolute error against full-precision reference** |
| --- | --- | --- |
| TOL-001 [ALL] | Ratio | 0.001 |
| TOL-002 [ALL] | Circumference and development | 0.001 m |
| TOL-003 [SPEED, CADENCE] | Speed; derived cadence | 0.01 m/s; 0.01 RPM |
| TOL-004 [ALL] | Component and total power | 0.5 W |
| TOL-005 [CLIMB] | Solved speed | 0.001 m/s |
| TOL-006 [CLIMB] | Required development; equivalent ratio | 0.005 m/rev; 0.005 |
| TOL-007 [ALL] | Gear range | 1 percentage point |
| TOL-008 [SPEED] | Power invariance when only gearing/wheel changes | 0.000000001 W at identical speed and resistance |

## 10.2 Acceptance scenarios

| **ID and mode** | **Scenario** | **Verification reference and observation** |
| --- | --- | --- |
| AT-001 [SPEED, CADENCE] | Select 34×34 | CALC-G01, FUNC-001, ANIM-004: ratio 1.00, selected highlights and rear alignment, consistent results. |
| AT-002 [CADENCE] | Shift 34×28 to 34×34 at 80 RPM | CALC-G05, EXPL-001: lower development and speed; easier ratio explained; derailleur aligns to 34T. |
| AT-003 [CADENCE] | Increase cadence from 80 to 90 RPM | FUNC-003, EXPL-004, ANIM-001–003: speed increases 12.5%; uncapped animation drivers scale proportionally. |
| AT-004 [SPEED, CADENCE] | Change grade from 0% to 6% while moving | FUNC-004, CALC-P08: unchanged ratio and speed; higher estimated power under default resistance. |
| AT-005 [SPEED, CADENCE] | Load a 1× preset | FUNC-002: front controls hidden; rear shifts and results work. |
| AT-006 [SPEED, CADENCE] | Select generic extreme chainline | GEAR-003, EXPL-007: advisory appears without blocking or modal. |
| AT-007 [ALL] | Toggle Imperial to Metric and back | UNIT-001: canonical state and original displays unchanged. |
| AT-008 [SPEED, CADENCE] | Enable reduced motion | ANIM-008, A11Y-006: all information remains available in static state. |
| AT-009 [SPEED, CADENCE] | Run V5 and a zero-speed case | CALC-P08, GUIDE-004, EXPL-006: moving descent shows zero pedal power and coast/brake; stopped has its distinct state. |
| AT-010 [ALL] | Apply duplicate or fractional cassette teeth | FUNC-007, ERR-001–002: reject, identify errors, preserve last valid setup. |
| AT-011 [ALL] | Inspect narrow phone layout | RESP-002–003: core controls fit without horizontal scrolling or hover; detailed table uses its own scroll region. |
| AT-012 [ALL] | Complete ordinary and climbing workflows by keyboard | A11Y-001–003: all actions reachable, visible focus, meaningful result announcements. |
| AT-013 [SPEED, CADENCE] | Enable and disable a 180 W target on V2 speed | POWER-001–002: numeric watts remain; above-target band appears only when enabled. Exercise exact band boundaries. |
| AT-014 [SPEED, CADENCE] | Evaluate each power flag in both input modes | FLAG-001–003, GUIDE-001: V1 low-speed copy only in CADENCE; V4 mode-specific target copy; uphill low-power copy addresses active input. Suppress at zero and coast/brake. |
| AT-015 [CLIMB] | Run I2 | CALC-I03–005: required development about 1.41 m/rev; no baseline match; Mountain lowest-gear cadence about 72 RPM. |
| AT-016 [SPEED, CADENCE] | Compare 50/34 with 11–28 against 11–34 | CMP-D01–004: GR2 versus GR1; lower minimum development identified at equal wheels. |
| AT-017 [ALL] | Load each baseline and range fixture | CALC-G08: GR1–GR4 within TOL-007. |
| AT-018 [CLIMB] | Compare unequal wheels in I2 | CALC-I05: Mountain does not pass solely because its ratio is below a reference ratio on a smaller wheel. |
| AT-019 [ALL] | Load expert defaults in both units | UNIT-002, DISPLAY-001: 0.0765 lb/ft³ and 4.31 ft²; 1.225 kg/m³ and 0.40 m²; unchanged canonical defaults. |
| AT-020 [ALL] | Repeat 100 unit round trips | UNIT-001: no drift for default, custom, and each elevation value. |
| AT-021 [ALL] | Enter equivalent expert inputs | UNIT-002: 0.076474251706 lb/ft³ and 4.305564166684 ft² convert to default density/area within 0.000001. |
| AT-022 [ALL] | Select all elevation presets | INPUT-004–005: densities match references within 0.000001 kg/m³ and labels preserve physical elevation. |
| AT-023 [SPEED, CADENCE] | Change density while holding operating point | CALC-P04–008: only aerodynamic component and total change; no gearing or speed change. |
| AT-024 [ALL] | Edit custom density then reset | INPUT-004, FUNC-010: custom state persists across screens and units; reset restores default expert values in retained units. |
| AT-025 [ALL] | Enter invalid numbers and blur unchanged rounded fields | ERR-003, UNIT-001: invalid drafts retain valid calculations; unchanged text causes no numerical edit. |
| AT-026 [ALL] | Operate units and expert controls accessibly | A11Y-001–005: active units in labels, keyboard and touch operation, field-specific errors, stable focus. |
| AT-027 [SPEED] | Fresh load and reset | RIDE-007, FUNC-006, FUNC-010: exact default speed and deterministic S3 gear; mode controls accessible. |
| AT-028 [SPEED, CADENCE] | Run S1 and S2, then switch mode | CALC-G09, FUNC-015: specified cadence values; Current Setup operating point preserved at full precision. |
| AT-029 [SPEED, CADENCE] | Shift with fixed input and unequal wheels | CALC-N02: fixed-speed power invariant within TOL-008; fixed-cadence speeds and power follow formulas, including zero floor. |
| AT-030 [SPEED, CADENCE] | Cadence boundaries and invalid drafts | CAD-001–004, FUNC-017: test just below/at/above 50, 100, 120; zero; above 130; actual values retained. Unit switching cannot reinterpret invalid text. |
| AT-031 [ALL] | Navigate all three workflows | FUNC-013, STATE-012: ordinary state retained, CLIMB driver clearly identified; negative grade does not run inverse solver. |
| AT-032 [SPEED, CADENCE] | Inspect initial teaching screen | UX-001–002: visual hierarchy, neutral cadence, collapsed details, no What changed box, one wrapping why sentence. |
| AT-033 [SPEED, CADENCE] | Change Current Setup from each screen | STATE-012, FUNC-007, FUNC-010: shared state remains synchronized; comparison independent; cancel/invalid apply unchanged. |
| AT-034 [SPEED, CADENCE] | Inspect controls and accessible names | FUNC-014, CMP-S01, MATCH-002–003: prescribed labels; no Swap or Open A/B; focused copy/rematch actions available. |
| AT-035 [SPEED, CADENCE] | Expand 2×12 versus 1×12 gear table | CMP-S02: all combinations, missing-row dashes, selection text/color, grouped headers, consistent unit conversion. |
| AT-036 [SPEED, CADENCE] | Cross-screen regression | Run AT-007, 009, 011, 012, 029 and 030 together after preset and wheel changes; verify no stale results. |
| AT-037 [SPEED, CADENCE] | Select either compared gear directly | FUNC-001: no Edit required; results and table highlights update; Current selection shared with Understanding Gears. |
| AT-038 [SPEED, CADENCE] | Start Gravel 2×10 at Gear 20; load each comparison preset | MATCH-001: independently computed nearest development, including exact match, unequal wheels, ties, and outside-range cases; never arbitrary Gear 4. |
| AT-039 [SPEED, CADENCE] | Change conditions after automatic and manual comparison choices | STATE-012, MATCH-002: preserve choices, remove stale badge, rematch only on explicit action or new preset. |
| AT-040 [SPEED, CADENCE] | Copy Current Setup then edit components | MATCH-003, FUNC-007, SETUP-004: independent copy, retained tooth pair where available, correct removed-pair fallback, measured-wheel handling, no mutation on cancel/error. |
| AT-041 [SPEED, CADENCE] | Exercise warnings at gear endpoints | GUIDE-002–003: actionable copy for higher/lower gear available and endpoints; cadence-mode advice changes entered cadence. |
| AT-042 [ALL] | Identify or explore a setup | SETUP-001–004: front/rear/count labels, manufacturer-field help, no fabricated sequence, representative status and wheel confirmation. |
| AT-043 [SPEED] | Edit desired speed | EXPL-010, UX-001, POWER-001: exact approved sentence, neutral cadence, power label and hint on both screens. |
| AT-044 [SPEED, CADENCE] | First-use comparison walkthrough | USABILITY-001: identify setup, change both gears, distinguish match from fitness/compatibility; no duplicate selectors. |
| AT-045 [SPEED] | Shift 34×28 to 34×34 at 15 mph | CALC-G09, EXPL-001: speed and power unchanged; cadence increases by 34/28; why describes faster pedaling. |
| AT-046 [SPEED] | Increase desired speed from 15 to 18 mph | FUNC-018, EXPL-010: cadence increases 20% with gear held; default flat-ground power increases according to formulas. |
| AT-047 [SPEED] | Reproduce S4 hardest-gear low-speed case | FLAG-001, CAD-001: no climbing-gear claim; low derived cadence and appropriate gear advice. |
| AT-048 [SPEED] | Test desired-speed endpoints, units, and stepping | RIDE-007, UNIT-001, ERR-003: zero accepted; exact maximum accepted; beyond maximum rejected; numeric/slider increments and Metric bounds correct; default remains same physical speed. |
| AT-049 [SPEED, CADENCE] | Switch with zero RPM, >130 RPM, and >60 mph derived speed | FUNC-015–017: preserve operating point, visibly mark inherited out-of-range value, allow valid correction or return; no silent clamping. |
| AT-050 [SPEED, CADENCE] | Switch mode with different current/comparison developments | FUNC-015: Current operating point preserved; comparison recalculated using shared new input without rematching gears. |
| AT-051 [SPEED, CADENCE] | Test startup selection and preset changes | FUNC-006, FUNC-016: deterministic S3, tie-breaks, zero-speed fallback, retained input; current component edits use FUNC-007 instead of startup logic. |
| AT-052 [ALL] | Validate URLs, persistence, and architecture | FUNC-011–012, ERR-005, ARCH-001: safe defaults on corrupt/oversized state, correct precedence, no invalid values reaching pure engine; run separate SEC-GATE. |

**USABILITY-001 [ALL]** In a separate first-use session, verify that a beginner can find gear controls and primary results, explain ratio and distance, predict cadence at fixed speed and speed at fixed cadence, distinguish selected gears from whole setups, and understand the climbing match as conditional. Record results rather than treating numerical correctness as proof of usability.

# 11 References and deferred scope

These references describe the inherited evidence basis. Manufacturer examples document variation in notation, not a universal format. Source review dates are distinct from implementation verification.

Martin, Milliken, Cobb, McFadden and Coggan (1998), Validation of a Mathematical Model for Road Cycling Power, Journal of Applied Biomechanics 14(3), 276–291. The application uses a simplified steady-state subset with aerodynamic, rolling, gravity, and drivetrain terms. Acceleration and wheel-bearing terms are omitted; numerical defaults are illustrative product assumptions.

ISO 5775-1:2023, Bicycle tyres and rims, Part 1, supplies the width and bead-seat-diameter convention. The nominal circumference approximation is a product model, not an ISO formula.

U.S. Standard Atmosphere, 1976, NOAA, NASA, and USAF. Elevation-density model normalized to the existing sea-level default. https://ntrs.nasa.gov/citations/19770009539

NIST Guide to the International System of Units, Appendix B.9, Mass Divided by Volume and Area. https://www.nist.gov/pml/special-publication-811/nist-guide-si-appendix-b-conversion-factors/nist-guide-si-appendix-b9

The atmosphere and conversion references were reviewed September 25, 2026. Manufacturer notation examples reviewed September 28, 2026: Cannondale Topstone 2 C15702U lists Crank and Rear Cogs; Giant Revolt 2 uses Crankset and Cassette with different ordering and separators. Preserve source labels when presenting verified details.

https://www.cannondale.com/en-us/bikes/road/gravel/topstone-alloy/topstone-2-c15702u

https://www.giant-bicycles.com/us/revolt-2

**DEFER-001 [ALL]** At Phase 2 kickoff, revisit ride imports and goal-based analysis with Daniel before choosing scope. Evaluate FIT and GPX exports from services such as Ride with GPS and Strava using current official documentation and representative files. Assess elevation accuracy, gradient smoothing, sample spacing, timing, measured versus estimated cadence, and recorded electronic shifting. Do not infer engaged gear or pedaling cadence from speed alone during coasting. Revisit location privacy, file-parser security, connections, and uncertainty before implementation. These are discussion items, not Phase 1 commitments.

# Appendix A Revision history and identifier migration

This appendix is non-normative. Earlier editions remain historical records. No requirement in them supplements or overrides Sections 1 through 11.

| **Edition** | **Historical change** |
| --- | --- |
| v0.1 | Forward gearing, wheel model, power, and drivetrain interaction baseline |
| v0.2 | Inverse climbing solver, range comparisons, target context, and simplified cage animation |
| v0.3 | Wheel-aware inverse matching, revised power context, and security baseline |
| v0.4 | Expert Imperial/Metric units, elevation presets, and desired-speed-first amendment |
| v0.5 | Simplified teaching layout and live Current Setup comparison |
| v0.6 | Readable setup notation, direct gear selectors, closest-development matching, and power wording |
| v0.7 | Consolidated active contract; mode tags; explicit desired-speed input and deterministic initial gear; rewritten flags, transitions, reset, state model, and tests |

The historical v0.6.1 review prototype contained two screens and a static schematic. That status does not establish completion of continuous animation, the separate climbing workflow, or security release checks.

| **Legacy item** | **Current location or disposition** |
| --- | --- |
| Sections 21–25 override clauses | Removed; content integrated by subject into Sections 2–10 |
| STATE-003 unconditional cadence range | Replaced by active-input state in Section 5 |
| FUNC-006 valid or mid-range starting gear | Deterministic selection in Section 5 |
| Derived desired-speed default at 80 RPM | Retired; RIDE-007 and FUNC-006 define initialization |
| FLAG-001 climbing-gear inference | Retired wording; cadence-only conditional speed guidance in Section 7 |
| FLAG-002 and FLAG-003 | Mode-aware definitions in Section 7 |
| FUNC-003, EXPL-004, AT-002, AT-003 | Explicit CADENCE tags; speed counterparts FUNC-018, EXPL-010, AT-045 and AT-046 |
| CALC-P09 | Retired braking wattage output; sign handling remains CALC-P08 |
| ADV-005 | Deferred user wind input; internal field fixed to zero |
| REV-001 through REV-010 | Retired duplicate tuning register; values appear only at their active definitions |
| Early Gear Sets Compared wording | Full Setups Compared in Section 6, reflecting wheel/tire effects |
| Legacy cadence-only interfaces and flag enum | Replaced by STATE definitions and ARCH-001 |

Boundary decisions made explicit during consolidation include input bounds and stepping, zero-speed initialization, mode switching through out-of-range derived values, comparison behavior when switching the shared independent variable, and unambiguous gear numbering. Changes to those decisions belong in their single active definition, not in a new override section.

Bike Gearing Specification v0.7  |