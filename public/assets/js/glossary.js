/* Glossary: one list for the hover, focus and tap definitions on every page (site.js reads
   window.BE_GLOSSARY) and for the Glossary page (/resources/glossary/), which Eleventy builds
   from this same file through content/_data/glossary.js. Edit a term here and both change.
   Markup for a pop-up: <span class="term" data-term="cassette">cassette</span> (data-term = key).
   Keep the list alphabetical by term; it is the Glossary page's row order. */
(function (global) {
  var TERMS = [
    { key: '1x', term: '1× (one-by)', def: 'A drivetrain with one chainring in front. Simple, with one shifter.' },
    { key: '2x', term: '2× (two-by)', def: 'A drivetrain with two chainrings in front. More range and smaller steps between gears.' },
    { key: 'bottom-bracket', term: 'Bottom bracket', def: 'The bearing inside the frame that the pedal cranks spin on. The serial number is often stamped underneath it.' },
    { key: 'cadence', term: 'Cadence', def: 'How fast you pedal, in pedal turns per minute (RPM). Most riders are comfortable somewhere around 70 to 90.' },
    { key: 'cassette', term: 'Cassette', def: 'The stack of cogs on the rear wheel.' },
    { key: 'chainring', term: 'Chainring', def: 'A toothed ring attached to the pedal cranks. The chain wraps around it.' },
    { key: 'clipless-pedals', term: 'Clipless pedals', def: 'Pedals that lock onto a cleat on your shoe. Yes, you clip in. The name comes from the old toe clips they replaced.' },
    { key: 'cog', term: 'Cog', def: 'One toothed ring on the cassette. Bigger cogs make pedaling easier.' },
    { key: 'cross-chained', term: 'Cross-chained', def: 'Riding with the chain at an extreme angle, like the big chainring with the biggest cog. It\'s noisy and wears parts faster.' },
    { key: 'derailleur', term: 'Derailleur', def: 'The part that moves the chain from one cog or chainring to another when you shift.' },
    { key: 'disc-brakes', term: 'Disc brakes', def: 'Brakes that grip a metal disc (rotor) at the wheel hub. They work better in the wet than rim brakes. Hydraulic versions need less hand strength.' },
    { key: 'drivetrain', term: 'Drivetrain', def: 'Everything that turns your pedaling into motion: pedals, cranks, chainrings, chain, cassette and derailleurs.' },
    { key: 'drop-bar', term: 'Drop-bar', def: 'A curved handlebar found on road and gravel bikes. The lower part, the drops, gives you a lower, faster position and more places to put your hands.' },
    { key: 'full-suspension', term: 'Full-suspension', def: 'A mountain bike with suspension at both wheels. It soaks up rough trails, but weighs more and needs more upkeep than a hardtail.' },
    { key: 'gear-range', term: 'Gear range', def: 'The spread between your easiest and hardest gear.' },
    { key: 'gear-ratio', term: 'Gear ratio', def: 'Chainring teeth divided by cog teeth. A 34-tooth chainring with a 34-tooth cog is 1.0: one pedal turn, one wheel turn.' },
    { key: 'hardtail', term: 'Hardtail', def: 'A mountain bike with front suspension only.' },
    { key: 'no-drop-ride', term: 'No-drop ride', def: 'A group ride where nobody gets left behind.' },
    { key: 'pedal-assist', term: 'Pedal assist', def: 'An e-bike motor that adds power only while you pedal, and stops helping when you stop pedaling.' },
    { key: 'quick-release', term: 'Quick-release', def: 'A lever that holds a wheel in the frame and opens without tools.' },
    { key: 'reach-and-stack', term: 'Reach and stack', def: 'Two frame measurements that tell you how long and how tall a bike is. Better than the size label for comparing brands.' },
    { key: 'rim-brakes', term: 'Rim brakes', def: 'Brakes that squeeze the wheel\'s rim. Simple and light, but weaker in the wet.' },
    { key: 'step-through', term: 'Step-through', def: 'A frame with a low or no top tube, so you can step through it to get on instead of swinging a leg over the seat.' },
    { key: 'steps', term: 'Steps', def: 'The jumps between neighboring gears. Small steps let you fine-tune your effort.' },
    { key: 'throttle', term: 'Throttle', def: 'An e-bike control, often a thumb lever or twist grip, that moves the bike on motor power without pedaling.' },
    { key: 'thru-axle', term: 'Thru-axle', def: 'A sturdy axle that threads through the frame and wheel hub. Common on bikes with disc brakes.' },
    { key: 'tubeless', term: 'Tubeless', def: 'Tires that run without an inner tube. Sealant inside plugs small punctures.' },
    { key: 'watts-per-kilogram', term: 'Watts per kilogram (W/kg)', def: 'Your pedaling power divided by your body weight. It\'s the best single measure of how well you climb.' }
  ];
  var map = {};
  TERMS.forEach(function (t) { map[t.key] = t.def; });
  if (typeof module !== 'undefined' && module.exports) module.exports = { TERMS: TERMS, map: map };
  else global.BE_GLOSSARY = map;
})(typeof window !== 'undefined' ? window : this);
