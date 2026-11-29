# Calculator redesign list

Open items to handle in the calculator redesign. Not a specification: the calculator spec
(Bike_Gearing_Phase_1_Calculation_and_Functional_Specification_v0.9.md) still decides behavior.

## Accessibility

- [ ] **Check contrast of text over the calculator's diagrams, by hand, in light and dark.**
  The axe scan (npm run test:site) can't measure it, because the text sits on mixed
  backgrounds (drawing strokes, fills and images), so axe lists it as "needs review", not a
  failure. Check the side-view labels (Cassette, Hanger, Derailleur, Cable, Chainring) and
  the "From the side" caption on /calculator/, at 390 and 1920px. WCAG 1.4.3 needs 4.5:1 for
  normal text against whatever is directly behind each letter. Found 2026-11-29.
