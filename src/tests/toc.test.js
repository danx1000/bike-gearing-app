/**
 * "On this page" sidebar (addPageToc in eleventy.config.mjs).
 * Built pages: a page with 3 or more h2s gets <nav class="toc" aria-label="On this page"> whose
 * links match its h2 ids, in order; pages with fewer, and pages with toc: false (Home, About), get none; existing
 * h2 ids are kept; ids are unique. Plus unit checks of the transform. Plain Node, no dependencies.
 */
const fs = require("fs");
const path = require("path");
const { pathToFileURL } = require("url");
const { REPO, buildSite, walk, urlOf } = require("./site-lib");

let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; console.log((c ? "✓ " : "✗ ") + m); };

(async () => {
  const { addPageToc } = await import(pathToFileURL(path.join(REPO, "eleventy.config.mjs")).href);

  // Unit checks
  const page = (inner, off = "") => `<html><body><main id="main" class="page"${off}>\n<div class="wrap">${inner}</div>\n</main></body></html>`;
  const three = "<h2>One</h2><p>a</p><h2 id=\"keep\">Two &amp; more</h2><h2>One</h2>";
  const out = addPageToc(page(three));
  check(/<div class="wrap has-toc">/.test(out) && /<div class="page-main">/.test(out), "unit: 3 h2s wrap the content and mark the container");
  check(/<h2 id="one">One<\/h2>/.test(out) && /<h2 id="keep">/.test(out) && /<h2 id="one-2">One<\/h2>/.test(out), "unit: new ids from text, existing id kept, duplicates numbered");
  check(/href="#one">One<\/a><\/li><li><a href="#keep">Two &amp; more<\/a><\/li><li><a href="#one-2">/.test(out), "unit: nav links in heading order");
  check(addPageToc(page("<h2>A</h2><h2>B</h2>")) === page("<h2>A</h2><h2>B</h2>"), "unit: 2 h2s leave the page unchanged");
  check(addPageToc(page(three, ' data-toc="off"')) === page(three, ' data-toc="off"'), "unit: toc: false (data-toc=\"off\") leaves the page unchanged");
  check(!/has-toc/.test(addPageToc(page('<h2 class="visually-hidden">x</h2><aside><h2>y</h2></aside><h2>A</h2><h2>B</h2>'))), "unit: hidden h2s and h2s in aside don't count");

  // Built pages
  const site = buildSite();
  try {
    let withToc = 0;
    for (const f of walk(site.dir, ".html")) {
      const html = fs.readFileSync(f, "utf8"), url = urlOf(site.dir, f).replace(/index\.html$/, "");
      if (!/<main id="main" class="page"/.test(html)) continue; // the calculator has its own layout
      const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
      const navs = main.match(/<nav class="toc" aria-label="On this page">[\s\S]*?<\/nav>/g) || [];
      const body = main.replace(/<nav class="toc"[\s\S]*?<\/nav>/, "").replace(/<(aside|nav|template)\b[\s\S]*?<\/\1>/g, "");
      const h2s = [...body.matchAll(/<h2\b([^>]*)>/g)].filter((m) => !/visually-hidden/.test(m[1]));
      const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
      const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
      if (dup.length) check(false, `${url}: duplicate ids ${[...new Set(dup)].join(", ")}`);
      const off = /<main id="main" class="page" data-toc="off">/.test(html);
      if (h2s.length >= 3 && !off) {
        withToc++;
        const links = navs.length ? [...navs[0].matchAll(/href="#([^"]+)"/g)].map((m) => m[1]) : [];
        const want = h2s.map((m) => (m[1].match(/\sid="([^"]+)"/) || [])[1]);
        if (navs.length !== 1 || JSON.stringify(links) !== JSON.stringify(want)) check(false, `${url}: sidebar links match its ${h2s.length} h2s`);
      } else if (navs.length) check(false, `${url}: has a sidebar but should not`);
    }
    check(withToc > 10, `sidebar on every page with 3 or more h2s, links in heading order (${withToc} pages)`);
    const read = (p) => fs.readFileSync(path.join(site.dir, p), "utf8");
    check(!/class="toc"/.test(read("index.html")), "Home has no sidebar (toc: false)");
    check(!/class="toc"/.test(read("about/index.html")), "About has no sidebar (toc: false)");
    check(/<h2 id="etiquette">/.test(read("safety/index.html")) && /href="#etiquette"/.test(read("safety/index.html")), "Safety keeps its existing #etiquette id and links to it");
    check(/class="toc"/.test(read("gears/index.html")) && /class="toc"/.test(read("design/index.html")), "Gears and Design have the sidebar");
  } finally {
    site.cleanup();
  }
  console.log(`\nPassed: ${pass}  Failed: ${fail}`);
  process.exit(fail ? 1 : 0);
})();
