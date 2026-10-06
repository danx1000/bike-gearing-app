Bike Gearing | Phase 1 Calculation and Functional Specification

**Bike Gearing Phase 1**

**Calculation and Functional Specification**

Version 0.1 | September 17, 2026

| **Purpose  **Convert the approved Phase 1 product concept into an implementation-ready definition of calculations, defaults, state transitions, UI behaviors, validation rules, and acceptance tests. This document is intended to be used by design and development as the source of truth for Phase 1 behavior. |
| --- |

| **Adopted product defaults  **Beginner-to-intermediate audience; both 1x and 2x drivetrains; beginner-first power controls with Advanced Settings; semi-realistic components; drivetrain-focused primary visual; learning-first interaction; Road + Gravel + Mountain presets; working name during Phase 1. |
| --- |

| **Review focus  **The main items to review are the hidden power-model defaults, rounding/display rules, cross-chaining threshold, and the exact wording/behavior of shift explanations. These are flagged as tuning parameters rather than blockers. |
| --- |

# 1. Scope and governing behavior

Phase 1 is a client-side web application that teaches how derailleur bicycle gearing works by connecting a visible drivetrain state to quantitative results and plain-English explanations. The application models steady-state riding at the speed implied by the selected gear, wheel circumference, and cadence.

The drivetrain configuration determines which gear combinations are available.

The selected front chainring and rear sprocket determine gear ratio.

Wheel/tire size converts gear ratio into distance traveled per crank revolution.

Cadence and development determine road speed.

Road speed and riding conditions determine estimated steady-state pedal power required.

Animations must reflect the selected drivetrain state but do not need to simulate flexible-chain physics.

All core calculations must be isolated from UI code and unit tested independently.

| **Model limitation  **This is an educational steady-state model, not a physiological performance predictor. It does not estimate whether a particular rider can sustain the displayed power, nor does it model acceleration, fatigue, standing versus seated climbing, tire deformation in real time, or transient shifting losses. |
| --- |

# 2. Inputs, defaults, and validation

| **ID** | **Input** | **Internal unit/type** | **Default** | **Validation** | **Behavior** |
| --- | --- | --- | --- | --- | --- |
| CFG-001 | Front chainrings | 1 or 2 values; integer teeth | Road: 50,34 | 20-60 teeth each | Sort/display largest to smallest; no duplicates. |
| CFG-002 | Rear cassette | 5-13 integer sprocket values | Road: 11-34 example set | 9-60 teeth | Store ordered smallest to largest; no duplicates. |
| CFG-003 | Tire / wheel | ISO tire designation or measured circumference | 700x28c / 28-622 | Supported preset list | Allow manual measured circumference in Advanced Settings. |
| RIDE-001 | Cadence | RPM | 80 RPM | 30-130 RPM | Slider + numeric input; step 1 RPM. |
| RIDE-002 | Road gradient | percent rise/run | 0% | -10% to +20% | Slider + numeric input; step 0.5%; compute angle with atan(grade/100). |
| RIDE-003 | Rider weight | lb or kg | 175 lb | 80-350 lb / equivalent | Convert internally to kg. |
| RIDE-004 | Bike weight | lb or kg | 22 lb | 10-80 lb / equivalent | Convert internally to kg. |
| ADV-001 | CdA | m^2 | 0.40 | 0.15-0.80 | Hidden by default; product modeling assumption, not rider measurement. |
| ADV-002 | Crr | dimensionless | 0.005 | 0.0015-0.020 | Hidden by default; surface type/tire dependent. |
| ADV-003 | Air density | kg/m^3 | 1.225 | 0.90-1.35 | Hidden by default; may later be derived from altitude/weather. |
| ADV-004 | Drivetrain efficiency | fraction | 0.97 | 0.85-1.00 | Hidden by default; applies to positive propulsion power. |
| ADV-005 | Headwind | mph or km/h | 0 | -30 to +30 mph | Optional Advanced control; positive = headwind, negative = tailwind. |

## 2.1 Preset drivetrains

| **Preset** | **Front** | **Rear sprockets (teeth)** | **Tire model** |
| --- | --- | --- | --- |
| Road 2x | 50/34 | 11, 12, 13, 14, 15, 17, 19, 21, 24, 28, 32, 34 | 28-622 (700x28c) |
| Gravel 2x | 46/30 | 11, 13, 15, 17, 19, 21, 24, 28, 32, 36 | 40-622 (700x40c) |
| Gravel 1x | 40 | 10, 12, 14, 16, 18, 21, 24, 28, 32, 38, 44 | 40-622 (700x40c) |
| Mountain 1x | 32 | 10, 12, 14, 16, 18, 21, 24, 28, 33, 39, 45, 51 | 61-622 (approx. 29x2.4) |

| **Preset note  **The exact cassette progressions above are representative product defaults for the educational tool, not claims that every commercial drivetrain uses these sequences. They should remain editable by the user. |
| --- |

# 3. Wheel and tire model

For a selected ISO/ETRTO tire size written as width-BSD (for example 28-622), Phase 1 will estimate effective unloaded wheel diameter from bead-seat diameter (BSD) and nominal tire width. A manually measured circumference overrides the estimate.

| **ID** | **Quantity** | **Formula** | **Unit** |
| --- | --- | --- | --- |
| CALC-W01 | Estimated diameter | D_m = (BSD_mm + 2 * width_mm) / 1000 | meters |
| CALC-W02 | Estimated circumference | C_m = pi * D_m | meters |
| CALC-W03 | Manual override | If measured circumference is supplied, C_m = measured value and D_m = C_m / pi | meters |

| **Accuracy note  **Actual circumference varies with tire construction, rim width, load, pressure, and measurement method. The UI should label calculated circumference as an estimate unless the user enters a measured value. |
| --- |

# 4. Gearing calculations

| **ID** | **Quantity** | **Formula** | **Unit** | **Display** |
| --- | --- | --- | --- | --- |
| CALC-G01 | Gear ratio | R = T_front / T_rear | dimensionless | 3 decimals in details; 2 decimals in primary UI |
| CALC-G02 | Development | Dev_m = C_m * R | m / crank rev | 2 decimals metric; 0.1 ft imperial |
| CALC-G03 | Gear inches | GI = D_in * R | inches | 1 decimal |
| CALC-G04 | Wheel RPM | wheel_rpm = cadence_rpm * R | RPM | whole number only if shown |
| CALC-G05 | Road speed | v_mps = Dev_m * cadence_rpm / 60 | m/s | convert/display to 0.1 mph or 0.1 km/h |
| CALC-G06 | Wheel torque multiplier | M = T_rear / T_front = 1/R | dimensionless | Internal/explanation use; optional display later |
| CALC-G07 | Chain linear speed | v_chain = cadence_rpm/60 * T_front * 0.0127 | m/s | Animation driver only |

The 0.0127 m factor in CALC-G07 is standard bicycle-chain pitch (1/2 inch). Chain animation speed should be proportional to this result; it does not need to match pixels to physical meters.

# 5. Estimated steady-state power model

The tool calculates the mechanical pedal power needed to maintain the speed implied by gearing and cadence. The model uses gravity, rolling resistance, and aerodynamic drag, then accounts for drivetrain efficiency. It intentionally omits acceleration and wheel-bearing terms in Phase 1.

| **ID** | **Quantity** | **Formula / rule** | **Unit** |
| --- | --- | --- | --- |
| CALC-P01 | Total mass | m = rider_kg + bike_kg | kg |
| CALC-P02 | Road angle | theta = atan(grade_percent / 100) | radians |
| CALC-P03 | Relative air speed | v_air = v_ground + headwind | m/s; headwind positive |
| CALC-P04 | Aerodynamic power | P_aero = 0.5 * rho * CdA * v_air * abs(v_air) * v_ground | W |
| CALC-P05 | Rolling power | P_roll = Crr * m * g * cos(theta) * v_ground | W |
| CALC-P06 | Gravity power | P_gravity = m * g * sin(theta) * v_ground | W |
| CALC-P07 | Net wheel power | P_wheel = P_aero + P_roll + P_gravity | W |
| CALC-P08 | Positive pedal power | P_pedal = P_wheel / eta when P_wheel > 0; otherwise 0 | W |
| CALC-P09 | Descent/braking power | P_brake = abs(P_wheel) when P_wheel < 0; otherwise 0 | W at wheel |

| **Required UI behavior on descents  **Never present negative rider power as if the rider were producing negative watts. If net wheel power is zero or negative, display estimated pedal power as 0 W and explain that gravity/tailwind would sustain or increase speed; maintaining the selected cadence/gear speed may require coasting and, if P_brake > 0, braking. |
| --- |

| **Evidence basis  **The force/power decomposition follows the standard road-cycling modeling approach validated by Martin et al. (1998). The Phase 1 implementation is deliberately simplified to the dominant steady-state terms. Default CdA, Crr, air density, and drivetrain efficiency are product assumptions for illustration and should remain editable under Advanced Settings. |
| --- |

# 6. Units, precision, and rounding

| **Metric** | **Display rule** | **Example** |
| --- | --- | --- |
| Gear ratio | 2 decimals primary; 3 in expanded details | 1.00 |
| Gear inches | 1 decimal | 32.4 in |
| Development | 0.1 ft/rev Imperial; 0.01 m/rev Metric | 8.5 ft/rev |
| Speed | 0.1 mph or 0.1 km/h | 7.7 mph |
| Cadence | whole RPM | 80 RPM |
| Gradient | 1 decimal only when needed | 6% or 6.5% |
| Power | nearest whole watt | 212 W |
| Weight | whole lb; 0.1 kg | 175 lb |
| Percent change | nearest 1% when >=10%; otherwise 1 decimal | -18% / +3.2% |

Calculations must use full internal precision. Rounding is display-only and must never feed back into subsequent calculations.

# 7. Drivetrain state model and shifting

| **ID** | **State** | **Meaning** | **Constraint** |
| --- | --- | --- | --- |
| STATE-001 | selectedFrontIndex | Index into configured front chainrings | Always valid. |
| STATE-002 | selectedRearIndex | Index into configured cassette | Always valid. |
| STATE-003 | cadence | Current cadence RPM | 30-130. |
| STATE-004 | grade | Current road gradient percent | -10 to +20. |
| STATE-005 | bike/rider settings | Mass and power-model settings | Validated before calculation. |
| STATE-006 | previousGear | Front/rear pair before last successful shift | Used for transition explanation. |
| STATE-007 | shiftDirection | front-up/front-down/rear-up/rear-down/direct | Used for animation/explanation. |
| STATE-008 | crossChainAdvisory | none/advisory | Never blocks selection. |

## 7.1 Rear shifting

Selecting a larger rear sprocket lowers the gear ratio and is described as an easier/lower rear gear.

Selecting a smaller rear sprocket raises the gear ratio and is described as a harder/higher rear gear.

Rear +/- controls, if used, must be labeled by tooth-count direction or accompanied by the resulting tooth count so the meaning is unambiguous.

At cassette endpoints, the unavailable direction is disabled; no wraparound is permitted.

## 7.2 Front shifting

Selecting a smaller front chainring lowers the ratio and is described as an easier/lower front gear.

Selecting a larger front chainring raises the ratio and is described as a harder/higher front gear.

For a 1x drivetrain, all front-shift controls are hidden rather than disabled.

# 8. Animation and mechanical visualization

| **ID** | **Element** | **Requirement** |
| --- | --- | --- |
| ANIM-001 | Crank | Continuous rotation at cadence RPM. If reduced-motion is enabled, use a static crank with numeric cadence updates. |
| ANIM-002 | Chain | Move continuously; speed proportional to CALC-G07. On shifts, transition chain path to selected ring/sprocket over 250-450 ms. |
| ANIM-003 | Rear wheel | Angular speed proportional to wheel RPM. It may be visually capped at high speed to avoid aliasing while retaining a numeric speed readout. |
| ANIM-004 | Rear derailleur lateral | Upper pulley x-position aligns with selected sprocket center after shift transition. |
| ANIM-005 | Cage take-up | Use a visual approximation based on front teeth + rear teeth. Larger total engaged teeth = more extended cage; smaller total = more retracted. |
| ANIM-006 | Front derailleur | For 2x, show simplified lateral movement and chain transition; exact cage geometry is not required. |
| ANIM-007 | Selected gear highlight | Highlight active front and rear gears without relying on color alone; include stroke/shape or label change. |
| ANIM-008 | Reduced motion | Honor prefers-reduced-motion. Replace continuous rotation/chain movement with state changes and short fades. |

Cage animation normalization: let S = T_front + T_rear. Across the configured drivetrain, normalize u = (S - S_min) / (S_max - S_min). Map u linearly to designer-calibrated retracted and extended cage angles. This is a visualization rule, not a chain-length engineering calculation.

# 9. Functional interaction requirements

| **ID** | **Function** | **Required behavior** |
| --- | --- | --- |
| FUNC-001 | Direct gear selection | Tap/click any front chainring or rear sprocket to select it. Update state, calculations, highlight, animation, and explanation as one transaction. |
| FUNC-002 | Shift buttons | Provide front and rear shift controls with disabled endpoint states. Each action changes exactly one indexed gear position. |
| FUNC-003 | Cadence change | Update speed and power continuously while dragging; animation rate follows cadence. Debounce expensive text/URL updates if needed. |
| FUNC-004 | Gradient change | Update power immediately; gearing/speed remain unchanged because cadence and gear are unchanged. |
| FUNC-005 | Weight change | Update power immediately; gearing/speed remain unchanged. |
| FUNC-006 | Preset change | Load full preset, reset selected gear to a valid mid/easy combination, and show a brief confirmation. Preserve units preference. |
| FUNC-007 | Custom gearing | Validate all teeth values before applying. Prevent duplicates and impossible blank states; show inline errors. |
| FUNC-008 | Unit toggle | Convert displayed values only. Internal SI values remain unchanged; toggling units must not change the physical state. |
| FUNC-009 | Advanced settings | Collapsed by default. Changing any advanced value updates power but not gearing or speed, except measured circumference which updates development/speed. |
| FUNC-010 | Reset | Restore current preset defaults plus 80 RPM, 0% grade, 175 lb rider, 22 lb bike, hidden power defaults. |
| FUNC-011 | URL share | If implemented in Phase 1, serialize configuration/state into URL query parameters without requiring an account. |
| FUNC-012 | Local persistence | Optional: save last valid configuration locally. A shared URL takes precedence over local state when both exist. |

# 10. Gear comparison, range, and cross-chaining

## 10.1 Direct comparison

User selects a baseline gear and a comparison gear from the current drivetrain.

Show front/rear teeth, ratio, gear inches, development, speed at current cadence, estimated pedal power at current conditions, and percent change.

Percent change = (comparison / baseline - 1) * 100. If baseline is zero, suppress percentage and show n/a.

Do not imply that a lower gear automatically reduces physiological effort; state that it lowers speed at the same cadence and changes torque/mechanical advantage.

## 10.2 Gear-range visualization

Generate every valid front x rear combination and sort by gear ratio ascending (easiest to hardest).

Mark the currently selected combination.

For 2x drivetrains, mark near-overlapping ratios when adjacent sorted ratios differ by <= 3% (tuning parameter).

Display nominal total combinations separately from distinct/near-distinct ratios if this teaching point is surfaced.

## 10.3 Cross-chaining advisory

Applies only to 2x drivetrains.

Default generic advisory: large chainring with the two largest rear sprockets, or small chainring with the two smallest rear sprockets.

The advisory is informational and never blocks a gear.

Copy must state that manufacturer guidance varies and the warning is generic unless drivetrain-specific rules are later added.

# 11. Explanation-generation rules

Explanations should be generated from actual before/after values rather than from fixed prose alone. The primary comparison variable is gear ratio; speed change at fixed cadence follows the same percentage as development when wheel size is unchanged.

| **ID** | **Trigger** | **Template intent** |
| --- | --- | --- |
| EXPL-001 | Ratio decreases by >1% | “You shifted to a lower/easier gear. Each pedal revolution moves the bike a shorter distance, giving more wheel torque for the same crank torque.” |
| EXPL-002 | Ratio increases by >1% | “You shifted to a higher/harder gear. Each pedal revolution moves the bike farther, so the same cadence produces more speed.” |
| EXPL-003 | Ratio change <=1% | “This shift produces nearly the same overall ratio. It may mainly change chainline or prepare for the next shift.” |
| EXPL-004 | Cadence increases | “With the same gear selected, higher cadence increases wheel speed and road speed.” |
| EXPL-005 | Grade increases | “The selected gear and cadence still imply the same speed, but more power is required to hold that speed uphill.” |
| EXPL-006 | P_wheel <= 0 | “At these settings, gravity/tailwind can sustain or increase this speed. Pedal power is shown as 0 W; coasting or braking may be needed.” |
| EXPL-007 | Cross-chain advisory | “This is an extreme chain angle on a generic 2x drivetrain. It may increase noise, friction, or wear; manufacturer guidance varies.” |

| **Language rule  **Prefer “lower/higher gear ratio” and “easier/harder gear” only in the mechanical sense. Avoid claiming that a given gear is objectively easier for a particular rider at a particular speed without explaining cadence, torque, and power context. |
| --- |

# 12. Responsive and accessibility behavior

| **ID** | **Area** | **Requirement** |
| --- | --- | --- |
| A11Y-001 | Keyboard | All gear selections, sliders, numeric inputs, preset controls, unit toggle, comparison controls, and Advanced Settings are keyboard reachable. |
| A11Y-002 | Accessible names | Each sprocket/ring exposes tooth count and selected state, e.g., “Rear sprocket 28 teeth, selected.” |
| A11Y-003 | Live results | Primary calculated results use a polite live region or equivalent pattern that avoids announcing every animation frame. |
| A11Y-004 | Color independence | Selection, warning, and comparison states use text/shape/stroke in addition to color. |
| A11Y-005 | Touch | Core targets at least 44 x 44 CSS px where practical. |
| A11Y-006 | Reduced motion | Continuous drivetrain motion can be suppressed without losing information. |
| RESP-001 | Desktop | Drivetrain is the dominant panel; controls/results adjacent. |
| RESP-002 | Mobile | Order: drivetrain -> shift controls -> current gear/results -> cadence/grade -> comparison -> advanced. |
| RESP-003 | No hover dependency | Definitions and gear selection must work by tap/focus, not hover alone. |

# 13. Validation and error handling

| **ID** | **Condition** | **Required behavior** |
| --- | --- | --- |
| ERR-001 | Invalid tooth count | Reject on apply; retain last valid drivetrain; show field-level message. |
| ERR-002 | Duplicate sprocket/ring | Reject duplicate value and identify duplicate. |
| ERR-003 | Out-of-range numeric input | Clamp only on slider; typed input shows error until corrected or blur can restore last valid value. |
| ERR-004 | Missing tire size | Disable speed/development/power and show “Select a wheel/tire size.” Gear ratio may still be shown. |
| ERR-005 | Corrupt shared URL | Ignore invalid parameter(s), fall back to safe defaults, and show a non-blocking notice. |
| ERR-006 | Calculation non-finite | Never render NaN/Infinity. Log developer error; show “Unable to calculate with these settings.” |
| ERR-007 | Unsupported combination | Do not silently substitute tooth counts. Keep configuration editable and explain validation failure. |

# 14. Golden calculation test vectors

These vectors use the Phase 1 default physics assumptions unless otherwise stated: CdA 0.40 m^2, Crr 0.005, air density 1.225 kg/m^3, drivetrain efficiency 0.97, no wind, rider 175 lb, bike 22 lb. Tolerances are defined below.

| **Vector** | **Gear** | **RPM** | **Grade** | **Ratio** | **Gear in** | **Dev** | **Speed** | **Pedal P** | **Mode** |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| V1 ratio unity | 34x34 | 80 | 0% | 1.000 | 26.7 | 7.0 ft | 6.4 mph | 19 W | pedal |
| V2 34x28 climb | 34x28 | 80 | 6% | 1.214 | 32.4 | 8.5 ft | 7.7 mph | 212 W | pedal |
| V3 34x34 climb | 34x34 | 80 | 6% | 1.000 | 26.7 | 7.0 ft | 6.4 mph | 172 W | pedal |
| V4 high road gear | 50x11 | 90 | 0% | 4.545 | 121.3 | 31.8 ft | 32.5 mph | 839 W | pedal |
| V5 descent | 50x11 | 90 | -10% | 4.545 | 121.3 | 31.8 ft | 32.5 mph | 0 W | braking/coast |
| V6 gravel | 40x44 | 75 | 8% | 0.909 | 25.1 | 6.6 ft | 5.6 mph | 196 W | pedal |

## 14.1 Calculation tolerances

Gear ratio: absolute error <= 0.001 before display rounding.

Wheel circumference/development: absolute error <= 0.001 m for identical inputs.

Speed: absolute error <= 0.01 m/s before display rounding.

Component and total power: absolute error <= 0.5 W for identical assumptions.

Unit conversion: displayed Imperial/Metric values must represent the same internal SI value within rounding tolerance.

# 15. Functional acceptance tests

| **ID** | **Scenario** | **Pass condition** |
| --- | --- | --- |
| AT-001 | 34x34 selection | Shows ratio 1.00; selected ring/sprocket highlighted; derailleur aligns to 34T; calculations update. |
| AT-002 | 34x28 -> 34x34 | Ratio, development, and speed decrease at 80 RPM; explanation identifies lower/easier ratio; derailleur moves toward larger sprocket. |
| AT-003 | 80 -> 90 RPM | With gear unchanged, speed increases exactly 12.5%; crank/chain/wheel animation rate increases. |
| AT-004 | 0% -> 6% grade | Gear ratio and speed remain unchanged; estimated pedal power increases. |
| AT-005 | 1x preset | Front-shift controls hidden; rear shifting and calculations remain fully functional. |
| AT-006 | 2x extreme chainline | Gear remains selectable; advisory appears; no modal interruption. |
| AT-007 | Unit toggle twice | Imperial -> Metric -> Imperial returns same internal state and same displayed values within rounding. |
| AT-008 | Reduced motion | All calculations and gear-state changes remain understandable with continuous animation disabled. |
| AT-009 | Negative net power | Pedal power displays 0 W; text explains coasting/braking; no negative rider wattage shown. |
| AT-010 | Invalid custom cassette | Cannot apply duplicate or non-integer sprockets; last valid drivetrain remains active. |
| AT-011 | Mobile layout | At phone width, no core control requires horizontal page scrolling or hover. |
| AT-012 | Keyboard-only | User can select gears, adjust inputs, open Advanced, compare gears, and reset without a mouse. |

# 16. Implementation contract

Implement calculations in a pure TypeScript module with no React, DOM, or animation dependencies.

Expose typed functions for wheel geometry, gearing, speed, power, comparison, and validation.

Use SI units internally. Unit conversions occur at input/output boundaries only.

Represent drivetrain configuration and riding state as serializable objects so they can later be encoded in URLs or saved locally.

The SVG layer consumes calculated state; it must not independently calculate gear ratios or speed.

Unit tests must include all golden vectors in Section 14 before UI integration.

UI components should receive calculated values from a single derived-state selector/service to avoid inconsistent numbers across panels.

## 16.1 Suggested TypeScript data structures

type Units = 'imperial' | 'metric';

interface TireSpec { widthMm: number; beadSeatDiameterMm: number; measuredCircumferenceM?: number; }

interface Drivetrain { frontTeeth: number[]; rearTeeth: number[]; tire: TireSpec; }

interface RideState { frontIndex: number; rearIndex: number; cadenceRpm: number; gradePct: number; riderKg: number; bikeKg: number; }

interface Physics { cdaM2: number; crr: number; airDensityKgM3: number; drivetrainEfficiency: number; headwindMps: number; }

interface Results { ratio: number; developmentM: number; gearInches: number; speedMps: number; pedalPowerW: number; brakingPowerW: number; }

# 17. Recommended build sequence

Implement and unit-test wheel, gearing, speed, and unit-conversion functions.

Implement and unit-test the power model, including negative-net-power descent behavior.

Implement drivetrain/state validation and preset loading.

Create low-fidelity desktop and mobile wireframes using the functional requirements in Sections 7-12.

Build the SVG drivetrain with static selectable gear states before continuous animation.

Connect state changes to the calculation engine and verify all acceptance tests.

Add continuous cadence/chain/wheel animation and shift transitions.

Add comparison, range visualization, cross-chain advisory, and explanation templates.

Conduct usability testing with beginner/intermediate cyclists and tune copy, warning thresholds, and defaults.

Publish a Phase 1 prototype and instrument only the minimal analytics needed to understand feature usage, if analytics are desired.

# 18. Owner review items and tuning parameters

| **ID** | **Item** | **v0.1 value** | **Review note** |
| --- | --- | --- | --- |
| REV-001 | Hidden CdA default | 0.40 m^2 | Reasonable illustrative default; not personalized. Keep editable. |
| REV-002 | Hidden Crr default | 0.005 | Reasonable paved-road educational default; gravel/MTB presets may later use different values. |
| REV-003 | Drivetrain efficiency | 0.97 | Educational default; could later vary by chainline/condition. |
| REV-004 | Near-overlap threshold | 3% ratio difference | Teaching/visualization threshold, not an industry standard. |
| REV-005 | Cross-chain threshold | Outer two rear sprockets opposite each front ring | Generic rule only; manufacturer-specific logic deferred. |
| REV-006 | Primary wording | “lower/easier” and “higher/harder” with context | Review for tone and beginner comprehension. |
| REV-007 | Preset cassette progressions | Representative values in Section 2.1 | Can be replaced by exact common commercial examples later. |

| **No blocking owner decisions  **The current defaults are sufficient to begin calculation-engine development and wireframing. Changes to the tuning parameters above should not require architectural rework if they are kept configurable. |
| --- |

# 19. Technical references

**Martin, J. C., Milliken, D. L., Cobb, J. E., McFadden, K. L., ****&**** Coggan, A. R. (1998). **Validation of a Mathematical Model for Road Cycling Power. Journal of Applied Biomechanics, 14(3), 276-291. DOI: 10.1123/jab.14.3.276. [PubMed record](https://pubmed.ncbi.nlm.nih.gov/28121252/)

**Scope of use: **Supports the decomposition of cycling power into aerodynamic, rolling, gravitational, drivetrain, and other mechanical terms. Phase 1 uses a simplified steady-state subset of that model.

**ISO/ETRTO tire sizing convention: **Phase 1 stores tire width and bead-seat diameter using the standard width-BSD form where possible. ISO 5775-1:2023 specifies bicycle tyre designations and dimensions. The circumference formula in this specification is a product approximation, not an ISO-mandated circumference calculation. [ISO 5775-1:2023](https://www.iso.org/standard/80740.html)

**Bicycle chain pitch: **Standard derailleur bicycle chains use 1/2-inch pitch; Phase 1 uses 0.0127 m only to make chain animation speed proportional to cadence and chainring tooth count.

| **Source-of-truth rule  **If a later UX mockup or animation prototype conflicts with a numerical rule in this document, the calculation/validation rules here govern until this specification is intentionally revised and versioned. |
| --- |

Version 0.1 | September 17, 2026 | Draft for owner review