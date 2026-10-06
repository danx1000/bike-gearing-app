Bike Gearing Interactive Tool

**Table of Contents**

	1. Product objective	3

	2. Target users	3

	3. Core Phase 1 experience	3

	4. Recommended Phase 1 screen layout	4

	5. Drivetrain configuration and presets	4

	6. User-configurable inputs	5

	7. Calculation requirements	6

	8. Estimated power model	6

	9. Cadence and gradient controls	7

	10. Drivetrain animation requirements	7

	11. Shift visualization and explanation	8

	12. Gear comparison and range visualization	8

	13. Cross-chaining guidance	9

	14. Educational terminology	9

	15. Responsive design and accessibility	9

	16. Accounts, storage, and sharing	10

	17. Phase 1 scope	10

	18. Phase 1 success criteria	11

	19. Initial acceptance tests	11

	20. Recommended technical architecture	12

	21. Future product architecture	12

	22. Remaining owner decisions	13

	23. Recommended next development sequence	13

**Phase 1 Product Specification**

Version 0.1  |  September 17, 2026

| **Product** | Interactive bicycle gearing education and comparison tool |
| --- | --- |
| **Phase** | Phase 1: small interactive gearing tool |
| **Primary goal** | Show what physically, mathematically, and practically changes when a cyclist shifts gears |
| **Status** | Draft for owner review; open decisions are highlighted throughout this document |

**Guiding principle: **When the user changes something on the bicycle, they should immediately see what physically changed, what mathematically changed, and what that means when riding.

# 1. Product objective

Create an intuitive, interactive web tool that teaches cyclists what actually happens when they change gears. The product should combine a clear drivetrain animation with accurate calculations and short plain-English explanations.

Show which chainring and rear sprocket are engaged.

Show how the chain and rear derailleur respond to a shift.

Calculate gear ratio, distance traveled per pedal revolution, and speed at a selected cadence.

Estimate power required for the resulting speed under selected riding conditions.

Explain the practical meaning of each change in language that a non-expert can understand.

Provide a foundation that can later expand into a broader bicycle-selection and education website or app.

# 2. Target users

## Primary user

A recreational cyclist who knows how to shift but does not fully understand the mechanical or mathematical effects of gearing. Typical questions include:

Why is one gear easier than another?

What do 50/34 chainrings and an 11-34 cassette mean?

How much easier is 34×34 than 34×28?

What gear is appropriate for climbing?

How fast will I travel at a given cadence?

How will a different cassette or chainring change the usable gear range?

Why does the derailleur move when I shift?

Why are some chainring/sprocket combinations undesirable?

## Secondary users

Cyclists comparing prospective bikes or drivetrain configurations.

New road, gravel, mountain, hybrid, or e-bike riders.

Bicycle shop customers and cycling instructors.

Experienced cyclists who want a quick comparison tool.

| **OWNER DECISION 1: How broad should the initial audience be?** Beginner through intermediate cyclists and cyclists looking to upgrade their bike |
| --- |

# 3. Core Phase 1 experience

The main screen should center on an interactive bicycle drivetrain. The user selects a front chainring and rear sprocket and immediately sees the mechanical motion, updated calculations, and a short interpretation of the shift.

1.  The chain visibly moves to the selected sprocket or chainring.

2.  The rear derailleur moves laterally.

3.  The derailleur cage changes position to take up or release chain.

4.  The selected gears are visually highlighted.

5.  Numerical results update immediately.

6.  A short plain-English explanation describes what changed and why it matters.

# 4. Recommended Phase 1 screen layout

## A. Interactive drivetrain

Front chainring(s)

Crank

Chain

Cassette

Rear derailleur

Rear wheel

## B. Gear controls

Click/tap a chainring or sprocket directly

Front Gear – / + controls

Rear Gear – / + controls

Large touch-friendly controls on phones

## C. Current gear display

Selected gear, for example 34 × 28

Gear ratio

One-sentence interpretation of the ratio

## D. Performance panel

Front chainring teeth

Rear sprocket teeth

Gear ratio

Gear inches

Distance per pedal revolution

Cadence

Speed

Road gradient

Estimated power required

# 5. Drivetrain configuration and presets

Phase 1 should provide useful presets while allowing the user to customize tooth counts and tire/wheel size.

| **Preset** | **Front** | **Cassette** | **Illustrative tire** |
| --- | --- | --- | --- |
| Road | 50/34 | 11-34 | 700×28c |
| Gravel 2× | 46/30 | 11-36 | 700×40c |
| Gravel 1× | 40 | 10-44 | 700×40c |
| Mountain | 32 | 10-51 | 29×2.4 |

| **OWNER DECISION 2: Should the first public version support 1× only or both 1× and 2×?** . Both 1× and 2× |
| --- |

# 6. User-configurable inputs

## Essential inputs

Number of front chainrings and their tooth counts

Cassette sprocket tooth counts

Wheel/tire size

Cadence

Road gradient

Rider weight

Bicycle weight

Units: Imperial or Metric

## Suggested defaults

| **Setting** | **Default** |
| --- | --- |
| Cadence | 80 RPM |
| Road gradient | 0% |
| Rider weight | 175 lb |
| Bike weight | 22 lb |
| Units | Imperial (with Metric toggle) |

# 7. Calculation requirements

## 7.1 Gear ratio

Gear Ratio = Front Chainring Teeth ÷ Rear Sprocket Teeth

Example: 34 ÷ 28 = 1.214. For a conventional derailleur drivetrain, the rear wheel turns approximately 1.214 revolutions for each crank revolution, ignoring small effects such as tire deformation.

## 7.2 Distance traveled per crank revolution

Distance per crank revolution = effective wheel circumference × gear ratio. Display feet/revolution for Imperial users and meters/revolution for Metric users.

## 7.3 Speed

Speed is calculated from distance per crank revolution and cadence, with appropriate unit conversion. At a fixed cadence, a higher gear ratio produces a higher road speed.

## 7.4 Gear inches

Gear inches = effective wheel diameter × (front teeth ÷ rear teeth). Use the selected tire/wheel size rather than a single generic diameter when practical.

# 8. Estimated power model

The product must not imply that gear selection alone determines power. At a fixed cadence, a gear change changes road speed; the power required to maintain that speed then depends on grade, total mass, rolling resistance, aerodynamic drag, and drivetrain losses.

Base model: P = P_gravity + P_rolling + P_aero, adjusted for drivetrain efficiency.

Gravity: P_gravity = m g v sin(θ)

Rolling resistance: P_rolling = C_rr m g v cos(θ)

Aerodynamic resistance: P_aero = ½ ρ C_dA v³

The interface should label this output “Estimated power required,” not simply “Power.”

| **OWNER DECISION 3: How much of the power model should be exposed by default?** A. Beginner-first: rider weight, bike weight, cadence, and gradient; use reasonable hidden defaults for the rest **R****ecommended: A, with an Advanced Settings section for technical variables.** |
| --- |

# 9. Cadence and gradient controls

## Cadence

Provide a slider and numeric input. Suggested range: 30–130 RPM; default: 80 RPM. Changing cadence should change crank, chain, and wheel animation speeds as well as calculated road speed and estimated power.

## Road gradient

Provide a slider and numeric input. Suggested initial range: -10% to +20%. Consider labeled reference points such as -5% descent, 0% flat, 3% gentle climb, 6% moderate climb, 10% steep, and 15% very steep.

# 10. Drivetrain animation requirements

| **Element** | **Required behavior** |
| --- | --- |
| Crank | Rotate at a rate proportional to selected cadence. |
| Chain | Move around the chainring, cassette, and derailleur pulleys; visual chain speed should respond to cadence and selected chainring. |
| Rear wheel | Rotate at the road speed implied by gearing and cadence. |
| Rear derailleur | Move laterally so the upper pulley aligns with the selected sprocket; cage rotates to take up or release chain. |
| Front shift (2×) | Show chain transition between chainrings; front derailleur movement may be simplified; rear derailleur cage should respond to the change in chain requirement. |

Exact chain deformation does not need to be mechanically simulated in Phase 1. A visually convincing approximation is acceptable if the selected gear and derailleur relationship remain correct.

| **OWNER DECISION 4: What visual style should the drivetrain use?** Start with semi-realistic bicycle components Later evaluate if a more realistic style is advised |
| --- |

| **OWNER DECISION 5: Should the primary visual show the whole bicycle or concentrate on the drivetrain?** Large drivetrain view, optionally with a faint bicycle silhouette for context. We may later want to start with a full bike view and then zoom in on the drivetrain. **Recommended: B. Concentrate on the crank, chain, cassette, derailleur, and rear wheel so the mechanics are easy to see.** |
| --- |

# 11. Shift visualization and explanation

After each shift, briefly display the previous and new gear and the metrics that changed. The product should emphasize direction and magnitude without overwhelming the user.

| **Metric** | **Before** | **After** | **Change** |
| --- | --- | --- | --- |
| Selected gear | 34×28 | 34×34 | Easier rear gear |
| Gear ratio | 1.21 | 1.00 | Lower |
| Speed at same cadence | Higher | Lower | Decreases |
| Distance per pedal rev | Higher | Lower | Decreases |

Example interpretation: “This is an easier gear. The wheel travels less distance with each pedal revolution, so maintaining the same cadence produces a lower speed. On a climb, the lower ratio makes it easier to produce the required wheel torque at a comfortable cadence.”

# 12. Gear comparison and range visualization

## Direct comparison

Allow the user to compare two gear combinations and display gear ratio, speed at the current cadence, distance per revolution, and percentage difference. This is recommended for Phase 1 because it makes gearing choices easier to understand.

## Gear range

Display all available combinations on an easiest-to-hardest scale. For 2× drivetrains, this should make overlapping ratios visible and provide a natural teaching opportunity about effective rather than nominal gear count.

# 13. Cross-chaining guidance

For 2× systems, identify extreme chain-angle combinations rather than preventing selection. Explain that manufacturer guidance varies and that modern drivetrains may tolerate some combinations that were traditionally discouraged. The tool should avoid universal claims unless supported for the selected drivetrain.

# 14. Educational terminology

| **Term** | **Plain-English definition** |
| --- | --- |
| Cadence | Complete pedal revolutions per minute. |
| Chainring | A front gear attached to the crank. |
| Cassette | The group of sprockets attached to the rear wheel. |
| Gear ratio | Front chainring teeth divided by rear sprocket teeth. |
| Derailleur | The mechanism that guides the chain between gears and maintains chain tension. |
| Gradient | Road rise divided by horizontal run, expressed as a percentage. |

# 15. Responsive design and accessibility

## Desktop

Recommended arrangement: large drivetrain animation beside the metrics and controls.

## Mobile

Recommended order: animation → shift controls → current gear/main metrics → secondary/advanced controls. Core actions must not depend on hover.

## Accessibility requirements

Keyboard-operable controls

Screen-reader labels

High contrast

Do not rely on color alone

Large touch targets

Text equivalents for visual explanations

Respect browser reduced-motion preferences

# 16. Accounts, storage, and sharing

## User accounts

Not required for Phase 1. The tool should work immediately without registration.

## Data storage

No server-side user database is required initially. Configuration may remain in browser state and, optionally, local browser storage.

## Shareable setup

If implementation cost is low, encode the current configuration in a shareable URL so one user can send another cyclist a direct link to a specific gearing example.

# 17. Phase 1 scope

## Must have

Responsive web application

Animated drivetrain

Gear changing

1× drivetrain support

2× drivetrain support unless owner defers it

Gear-ratio calculation

Gear-inch calculation

Distance-per-revolution calculation

Cadence control

Speed calculation

Gradient control

Rider and bicycle weight inputs

Estimated power requirement

Preset bicycle configurations

Custom gearing

Plain-English explanations

Basic gear comparison

## Should have

Gear-range visualization

Cross-chaining explanation

Metric/Imperial toggle

URL sharing

Educational tooltips

Advanced power-model settings

## Later release

Bike-selection recommendations

Full bicycle comparison

Tire-performance analysis beyond effective circumference

Crank-length analysis

E-bike motor modeling

Internal-gear hubs and gearboxes

Electronic/automatic shifting behavior

Belt drives

3× systems

Rider-specific gearing recommendations

Route/course simulation

GPS and ride data

Training recommendations

Native mobile app

# 18. Phase 1 success criteria

A first-time user should be able to use the application without instructions and correctly answer:

1.  Which gear is easier?

2.  Why is it easier?

3.  How does changing the rear sprocket affect speed at a fixed cadence?

4.  How does changing the front chainring affect speed at a fixed cadence?

5.  What does cadence mean?

6.  How does cadence affect speed?

7.  Why would a larger rear sprocket help on a climb?

8.  Approximately how fast would I travel in a selected gear at a selected cadence?

9.  What happens to the derailleur when I shift?

10.  How does one gearing configuration compare with another?

# 19. Initial acceptance tests

| **Test** | **Acceptance condition** |
| --- | --- |
| Gear-ratio calculation | With a 34T chainring and 34T rear sprocket, show a gear ratio of 1.00. |
| Rear shift | Changing from 34×28 to 34×34 must lower the gear ratio, lower speed at equal cadence, lower development, and move the derailleur toward the larger sprocket. |
| Cadence | Increasing cadence with gearing unchanged must increase crank/chain/wheel animation speed and calculated road speed. |
| Gradient | At the same road speed and other assumptions, increasing positive gradient must increase estimated power required. |
| Responsive UI | All core functions must work on current desktop and mobile browsers. |
| Accessibility | Core gear controls and key readouts must be usable without a mouse and must expose meaningful accessible names. |

# 20. Recommended technical architecture

| **Area** | **Recommendation** |
| --- | --- |
| Delivery | Web application first; native mobile app deferred. |
| Frontend | React / Next.js. |
| Language | TypeScript. |
| Drivetrain visualization | SVG, so individual components remain scalable, interactive, and animatable. |
| Calculation engine | Separate TypeScript module with gearing and physics calculations independent from UI. |
| State/storage | Client-side state; optional local storage for saved configuration. |
| Backend | None required for the initial educational tool unless future requirements change. |
| Hosting | Static/serverless-friendly web hosting appropriate to the selected framework. |

# 21. Future product architecture

The Phase 1 tool should be implemented as a module that can later live inside a broader bicycle education and selection site. Potential sections include:

Bike Gearing: interactive tool, calculator, understanding gears, choosing gearing, climbing gears

Choosing a Bike: road vs gravel, mountain, hybrid, e-bikes, frame sizing

Bike Components: tires, wheels, brakes, drivetrains, suspension

Performance: cadence, power, weight, aerodynamics, climbing

# 22. Remaining owner decisions

The decisions below should be resolved before visual design and implementation are finalized. They do not all need to block early calculation-engine work.

| **#** | **Decision** | **Choices** | **Recommended** |
| --- | --- | --- | --- |
| 1 | Primary audience | A complete beginners; B beginner–intermediate; C beginner–experienced | B |
| 2 | 1× vs 2× in first public release | A 1× only; B both 1× and 2× | B |
| 3 | Power-model complexity | A beginner-first with Advanced Settings; B technical-first | A |
| 4 | Drivetrain visual style | A schematic; B semi-realistic; C highly realistic | B |
| 5 | Primary visual framing | A whole bicycle; B large drivetrain view | B |
| 6 | Primary interaction emphasis | A learning how gears work; B calculating/comparing gearing | A |
| 7 | Initial bike presets | Road; Gravel; Mountain; Hybrid; Commuter; E-bike | Road + Gravel + Mountain |
| 8 | Branding at Phase 1 | A working name; B permanent brand from the start | A |

# 23. Recommended next development sequence

1.  Finalize calculation requirements and equations.

2.  Create low-fidelity screen wireframes.

3.  Create the SVG drivetrain model.

4.  Build and unit-test the calculation engine separately from the interface.

5.  Connect gear controls to calculations.

6.  Animate the drivetrain.

7.  Add educational explanations and comparison views.

8.  Test with several people who are not bicycle experts.

9.  Refine based on observed confusion and usability issues.

10.  Publish the Phase 1 prototype.

2