// Eleventy (v3) configuration for BikesExplained.
// content/ templates for content pages (shared header and footer)
// public/  static files copied as-is: assets (calculator scripts included), _headers, _redirects, favicon, legal pages
//          (the calculator page itself is content/calculator/index.njk)
// _site/   build output that Cloudflare Pages deploys (not committed)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const ROOT = path.dirname(fileURLToPath(import.meta.url));
// The quiz engine also builds the calculator preset links, so the quiz and content pages share one format.
const Quiz = createRequire(import.meta.url)("./public/assets/js/quiz-engine.js");

/**
 * ARCH-S04, no dead ends: true when an internal link's page exists.
 * A page exists when its path is a "required" route in content/_data/routes.json
 * or a file in public/. The #anchor and ?query are ignored here; the link checker
 * (npm run test:site) verifies anchors. External and same-page links count as existing.
 * Promote a route to "required" when its page is built, and links to it appear.
 */
export function linkExists(url) {
  if (!url) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(url) || url.startsWith("//") || url.startsWith("#")) return true;
  const p = url.split(/[?#]/)[0];
  const routes = JSON.parse(fs.readFileSync(path.join(ROOT, "content/_data/routes.json"), "utf8")).routes;
  if (routes.some((r) => r.status === "required" && r.path === p)) return true;
  const file = path.join(ROOT, "public", ...p.split("/").filter(Boolean), p.endsWith("/") ? "index.html" : "");
  return fs.existsSync(file) && fs.statSync(file).isFile();
}

/**
 * Quote band placement. base.njk renders the band between <!--quote-band--> markers at the end
 * of the page; this moves it into <main>:
 * - a <!--quote-here--> marker in the page wins (Home: below the three entry-point boxes);
 * - else before the third section heading (h2), so it follows the second section. If that h2
 *   opens a wrapper (a <section> or <div>), the band goes before the wrapper, never between a
 *   heading and its content. Visually hidden h2s and h2s inside aside, nav or template don't count;
 * - else, with fewer than three sections, right after the page intro (the first </header>).
 * Pages without markers (the quiz, the calculator) are left alone.
 */
export function placeQuoteBand(html) {
  const OPEN = "<!--quote-band-->", CLOSE = "<!--/quote-band-->";
  const a = html.indexOf(OPEN), b = html.indexOf(CLOSE);
  if (a < 0 || b < 0) return html;
  const band = html.slice(a + OPEN.length, b).trim();
  html = html.slice(0, a) + html.slice(b + CLOSE.length);
  const put = (i) => html.slice(0, i) + "\n" + band + "\n" + html.slice(i);
  if (html.includes("<!--quote-here-->")) return html.replace("<!--quote-here-->", band);

  const mainStart = html.indexOf("<main"), mainEnd = html.indexOf("</main>");
  const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
  const SKIP = new Set(["aside", "nav", "template"]);
  const tags = [];
  const stack = [];
  let h2s = 0;
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*?(\/?)>/g;
  re.lastIndex = mainStart;
  for (let m; (m = re.exec(html)) && m.index < mainEnd; ) {
    const [tag, close, name0, selfClose] = m, name = name0.toLowerCase();
    const tok = { start: m.index, end: m.index + tag.length, name, open: !close };
    if (close) { const i = stack.lastIndexOf(name); if (i >= 0) stack.length = i; }
    else if (!VOID.has(name) && !selfClose) {
      if (name === "h2" && !stack.some((n) => SKIP.has(n)) && !/class="[^"]*visually-hidden/.test(tag) && ++h2s === 3) {
        let at = tok.start;
        for (let k = tags.length - 1; k >= 0; k--) {
          const t = tags[k];
          if (!(t.open && (t.name === "section" || t.name === "div") && /^\s*$/.test(html.slice(t.end, at)))) break;
          at = t.start;
        }
        return put(at);
      }
      stack.push(name);
    }
    tags.push(tok);
  }
  const header = html.indexOf("</header>", html.indexOf(">", mainStart));
  if (header > 0 && header < mainEnd) return put(header + "</header>".length);
  return put(mainEnd);
}

export default function (eleventyConfig) {
  eleventyConfig.addTransform("placeQuoteBand", function (content) {
    return (this.page.outputPath || "").endsWith(".html") ? placeQuoteBand(content) : content;
  });

  // Copy everything in public/ to the site root unchanged.
  eleventyConfig.addPassthroughCopy({ public: "/" });

  // "October 23, 2026" style dates for "Last reviewed".
  eleventyConfig.addFilter("longDate", (value) => {
    const d = value instanceof Date ? value : new Date(value + "T12:00:00Z");
    return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  });

  // {% if url | linkExists %}: hide or unlink links to pages that aren't built yet.
  eleventyConfig.addFilter("linkExists", linkExists);
  eleventyConfig.addWatchTarget("content/_data/routes.json");
  eleventyConfig.addWatchTarget("public/assets/js/glossary.js");

  // {{ "road-explore" | calcPreset }}: a calculator share link with a preset (CALC-S04).
  eleventyConfig.addFilter("calcPreset", (name) => Quiz.presetLink(name));
  eleventyConfig.addWatchTarget("public/assets/js/quiz-engine.js");

  // Quote band: the quotes that carry any of the page's tags, in file order (QUOTE-03).
  eleventyConfig.addFilter("quotesFor", (list, tags) => (list || []).filter((q) => q.tags.some((t) => tags.includes(t))));

  return {
    dir: { input: "content", includes: "_includes", data: "_data", output: "_site" },
    templateFormats: ["njk", "md", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
