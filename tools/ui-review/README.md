# UI conformance suite

Real-browser checks for the Bike Gearing Lab, named by the spec IDs they verify. It is a reference and regression tool; the everyday `npm test` suite does not need it.

## Setup (once)
```
pip install playwright
playwright install chromium
cd tools/ui-review
npm install
```

## Run
```
bash run-all.sh            # clean run of every probe file, prints a summary
bash run.sh conf3.py       # one probe file
```
`run.sh` starts `serve_headers.py`, a static server that applies `public/_headers`, so tests run under the real Content Security Policy. Results are written to `results.json`. On Windows use Git Bash (installed with Git).

| File | Covers |
| --- | --- |
| conf1.py | defaults, input validation, slider, units, sharing |
| conf2.py | gear selection, animation geometry, mode switching, explanations, guidance |
| conf3.py | power context and flags, physics and units, setup editor |
| conf4.py | Compare, Reset, Plan a Climb, setup identification |
| conf5.py | responsive layout, touch targets, axe-core, keyboard, live region, motion, headers |
| conf6.py | numeric bounds in both unit systems |
