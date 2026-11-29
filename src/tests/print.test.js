/**
 * Print buttons (site.js). data-print="" prints the whole page; data-print="<id>" marks <html>
 * with data-print-only while printing, so the print styles show only that .print-target.
 * The mark goes away after printing, so Ctrl+P still prints the whole page.
 * Page counts on paper are checked by hand with headless Chrome (see the commit messages).
 */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { buildSite } = require("./site-lib");

let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; console.log((c ? "✓ " : "✗ ") + m); };

const site = buildSite();
try {
  const read = (p) => fs.readFileSync(path.join(site.dir, p), "utf8");
  const siteJs = fs.readFileSync(path.join(__dirname, "../../public/assets/js/site.js"), "utf8");
  const open = (p) => {
    const dom = new JSDOM(read(p), { runScripts: "outside-only", url: "https://site.test/" + p, pretendToBeVisual: true });
    const w = dom.window;
    w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
    const seen = [];
    w.print = () => seen.push(w.document.documentElement.getAttribute("data-print-only"));
    w.eval(siteJs);
    return { w, seen };
  };

  // Ride Prep: the button prints only the checklist
  const rp = open("ride-prep/index.html");
  const doc = rp.w.document;
  const btn = doc.querySelector("[data-print]");
  const target = doc.getElementById("checklist");
  check(btn && btn.textContent.trim() === "Print the checklist" && btn.getAttribute("data-print") === "checklist" && target && target.contains(btn),
    "Ride Prep: Print the checklist button sits in #checklist and targets it");
  check(target && target.classList.contains("print-target") && doc.querySelectorAll(".print-target").length === 1, "Ride Prep: #checklist is the only print target");
  btn.click();
  check(rp.seen.length === 1 && rp.seen[0] === "checklist", "Ride Prep: the button prints with data-print-only=checklist");
  rp.w.dispatchEvent(new rp.w.Event("afterprint"));
  check(!doc.documentElement.hasAttribute("data-print-only"), "Ride Prep: after printing the mark is gone, so Ctrl+P prints the whole page");
  check(["routes", "tire-pressure", "checklist", "flats"].every((id) => doc.getElementById(id)), "Ride Prep: sections have ids routes, tire-pressure, checklist, flats");
  rp.w.close();

  // Accessories: the button still prints the whole page
  const acc = open("accessories/index.html");
  acc.w.document.querySelector("[data-print]").click();
  check(acc.seen.length === 1 && acc.seen[0] === null, "Accessories: the print button prints the whole checklist page, with no data-print-only");
  acc.w.close();

  // The print styles hide everything but the target only while the mark is set
  const css = fs.readFileSync(path.join(__dirname, "../../public/assets/css/site.css"), "utf8");
  check(/:root\[data-print-only\] \.page :is\(\.wrap:not\(\.has-toc\), \.page-main\) > :not\(\.print-target\) \{ display: none !important; \}/.test(css),
    "print CSS hides all but .print-target under data-print-only (in the main column on sidebar pages)");
} finally {
  site.cleanup();
}

console.log(`\nPassed: ${pass}  Failed: ${fail}`);
process.exit(fail ? 1 : 0);
