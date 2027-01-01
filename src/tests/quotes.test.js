/**
 * Quote tests (site spec section 9; QUOTE-01 to QUOTE-07).
 * File: valid JSON, unique ids, allowed tags, no repeated quotes, the content rule.
 * Built pages: the band appears where it should, draws from the right tags, and is left out
 * where QUOTE-04 says. Plain Node plus the site build; no dependencies.
 */
const fs = require("fs");
const path = require("path");
const { buildSite } = require("./site-lib");

const DATA = path.join(__dirname, "../../content/_data");
const TAGS = ["buying", "gears", "riding", "safety", "maintenance", "mindset"];
let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; console.log((c ? "✓ " : "✗ ") + m); };

// ---------- quotes.json ----------
let file = null;
try { file = JSON.parse(fs.readFileSync(path.join(DATA, "quotes.json"), "utf8")); } catch (e) { /* reported below */ }
check(file && Array.isArray(file.quotes) && file.quotes.length > 0, "quotes.json is valid JSON with a non-empty quotes list");
const quotes = (file && file.quotes) || [];
const ids = quotes.map((q) => q.id);
const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
check(quotes.every((q) => typeof q.id === "string" && q.id) && dupIds.length === 0, "every quote has a unique id" + (dupIds.length ? ": " + dupIds.join(", ") : ""));
const badTags = quotes.filter((q) => !Array.isArray(q.tags) || !q.tags.length || q.tags.some((t) => !TAGS.includes(t)));
check(badTags.length === 0, "every quote has at least one tag, all from the allowed six" + (badTags.length ? ": " + badTags.map((q) => q.id).join(", ") : ""));
const norm = (t) => t.toLowerCase().replace(/[^a-z0-9 ]/g, "").replace(/\s+/g, " ").trim();
const texts = quotes.map((q) => norm(q.text || ""));
const repeats = quotes.filter((q, i) => texts.indexOf(texts[i]) !== i).map((q) => q.id);
check(repeats.length === 0, "no quote repeats another" + (repeats.length ? ": " + repeats.join(", ") : ""));
const long = quotes.filter((q) => q.text.trim().split(/\s+/).length >= 20).map((q) => q.id);
check(long.length === 0, "every quote is under 20 words (QUOTE-07)" + (long.length ? ": " + long.join(", ") : ""));
const marks = quotes.filter((q) => /[—"“”]/.test(q.text)).map((q) => q.id);
check(marks.length === 0, "no em dashes or quotation marks (QUOTE-01, QUOTE-07)" + (marks.length ? ": " + marks.join(", ") : ""));

// ---------- the band on built pages ----------
const band = JSON.parse(fs.readFileSync(path.join(DATA, "quoteBand.json"), "utf8"));
const site = buildSite();
try {
  const read = (p) => fs.readFileSync(path.join(site.dir, p), "utf8");
  const poolOf = (html) => {
    const m = html.match(/<template id="quote-pool">([\s\S]*?)<\/template>/);
    return m ? [...m[1].matchAll(/<p>([\s\S]*?)<\/p>/g)].map((x) => x[1]) : null;
  };
  const decode = (s) => s.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
  const expectFor = (tags) => quotes.filter((q) => q.tags.some((t) => tags.includes(t))).map((q) => q.text);
  const pages = [
    ["index.html", band.allTags, "Home"],
    ["404.html", band.allTags, "404"],
    ["bikes/index.html", band.bySection["/bikes/"], "Types of Bikes"],
    ["choose/fit/index.html", band.bySection["/choose/"], "Sizing and Fit"],
    ["safety/index.html", band.bySection["/safety/"], "Safety"],
    ["accessories/helmets/index.html", band.bySection["/accessories/"], "Helmets"],
    ["ride-prep/index.html", band.bySection["/ride-prep/"], "Ride Prep"],
    ["calculator/index.html", band.bySection["/calculator/"], "Calculator"],
  ];
  for (const [p, tags, name] of pages) {
    const html = read(p), pool = poolOf(html);
    const first = (html.match(/<p class="quote-text" id="quote-text">([\s\S]*?)<\/p>/) || [])[1];
    const want = expectFor(tags);
    check(pool && JSON.stringify(pool.map(decode)) === JSON.stringify(want) && decode(first || "") === want[0],
      `${name}: band shows the first ${tags.join("/")} quote and a pool of all ${want.length}`);
  }
  // Placement: inside <main>, after the second section (before the third h2 or its wrapper),
  // or after the intro on pages with fewer than three sections. Home: below the entry boxes.
  const after = (html) => {
    const i = html.indexOf('<aside class="quote-band"'), end = html.indexOf("</script>", i) + 9;
    return { inMain: i > html.indexOf("<main") && i < html.indexOf("</main>"), before: html.slice(0, i).trimEnd(), next: html.slice(end).trimStart() };
  };
  const placed = [
    ["index.html", "Home (below the three entry boxes)", (x) => /href="\/bikes\/">Compare bike types<\/a>\s*<\/div><\/article>\s*<\/div>$/.test(x.before) && x.next.startsWith("<h2>Explore the site</h2>")],
    ["404.html", "404 (no sections)", (x) => x.before.endsWith("</header>")],
    ["choose/index.html", "Choose a Bike (one section)", (x) => x.before.endsWith("</header>")],
    ["bikes/index.html", "Types of Bikes", (x) => /^<h2( id="[^"]+")?>Other types<\/h2>/.test(x.next)],
    ["bikes/mountain/index.html", "Mountain (third h2 opens a section)", (x) => /^<section id="full-suspension"[^>]*>\s*<h2/.test(x.next)],
    ["accessories/index.html", "Accessories (tier sections)", (x) => /^<section class="tier" aria-labelledby="tier-3">\s*<h2/.test(x.next)],
    ["accessories/helmets/index.html", "Helmets", (x) => /^<h2( id="[^"]+")?>How to fit a helmet<\/h2>/.test(x.next)],
    ["choose/fit/index.html", "Sizing and Fit", (x) => /^<h2( id="[^"]+")?>Signs a bike doesn't fit<\/h2>/.test(x.next)],
    ["choose/used/index.html", "Buying used", (x) => /^<h2( id="[^"]+")?>3\. Ride it before you pay<\/h2>/.test(x.next)],
    ["safety/index.html", "Safety", (x) => x.next.startsWith('<h2 id="etiquette">')],
    ["ride-prep/index.html", "Ride Prep (checklist section)", (x) => /^<section class="prose print-target" id="checklist"[^>]*>\s*<h2/.test(x.next)],
  ];
  for (const [p, name, ok] of placed) {
    const x = after(read(p));
    check(x.inMain && ok(x), `${name}: band placed after the second section or the intro (next: ${x.next.slice(0, 45).replace(/\s+/g, " ")})`);
  }
  check(!/<!--\/?quote-(band|here)-->/.test(read("index.html") + read("safety/index.html")), "placement markers are removed from the output");
  const card = (read("index.html").match(/<aside class="quote-band"[\s\S]*?<\/aside>/) || [""])[0];
  check(/<svg class="quote-mark"[^>]*aria-hidden="true"/.test(card) && /id="quote-text">[^"“”<]+</.test(card),
    "decorative quotation mark is hidden from screen readers; the quote text has no quotation marks");
  for (const p of ["design", "privacy", "terms", "accessibility", "independence"]) check(!/class="quote-band"/.test(read(p + "/index.html")), `/${p}/ has no quote band (QUOTE-04)`);
  check(/<aside class="quote-band"[^>]*\shidden>/.test(read("choose/quiz/index.html")), "quiz page renders the band hidden; it shows on results only (QUOTE-04)");
  const calc = read("calculator/index.html");
  check(calc.indexOf('class="quote-band"') > calc.indexOf('id="climb"') && calc.indexOf('class="quote-band"') > calc.lastIndexOf("</main>"),
    "calculator band is below every screen, outside the tool (SITE-004)");
  // quotes.js picks once from the pool and never writes storage
  const { JSDOM } = require("jsdom");
  const dom = new JSDOM(read("safety/index.html"), { runScripts: "outside-only", url: "https://site.test/safety/" });
  const w = dom.window, safetyPool = poolOf(read("safety/index.html")).map(decode);
  let stored = false;
  w.Storage.prototype.setItem = () => { stored = true; };
  w.Math.random = () => 0.999;
  w.eval(fs.readFileSync(path.join(__dirname, "../../public/assets/js/quotes.js"), "utf8"));
  check(w.document.getElementById("quote-text").textContent === safetyPool[safetyPool.length - 1] && !stored,
    "quotes.js swaps in a quote from the page's pool and stores nothing");
  dom.window.close();
  // JSON-LD blocks (type="application/ld+json") are data, never run, so CSP script-src doesn't apply to them.
  check(!/<script(?![^>]*\b(?:src=|type="application\/ld\+json"))[^>]*>\s*\S/.test(read("index.html").replace(/<template[\s\S]*?<\/template>/g, "")), "no inline scripts on Home (CSP script-src 'self')");
} finally {
  site.cleanup();
}

console.log(`\nPassed: ${pass}  Failed: ${fail}`);
process.exit(fail ? 1 : 0);
