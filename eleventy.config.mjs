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

/**
 * "On this page" sidebar. On a page with 3 or more section headings (h2) in <main>, this:
 * - gives each h2 without an id one made from its text (existing ids are kept);
 * - wraps the page's content in <div class="page-main"> and adds
 *   <nav class="toc" aria-label="On this page"> beside it, in a <div class="wrap has-toc">.
 * site.css shows the nav as a sticky right-hand column at 1200px and wider, and hides it
 * below that and in print. Headings that don't count: visually hidden ones and those inside
 * aside, nav or template. A page opts out with toc: false in its front matter (Home).
 */
export function addPageToc(html) {
  const open = html.match(/<main id="main" class="page"( data-toc="off")?>\s*<div class="wrap">/);
  if (!open || open[1]) return html;
  const start = open.index + open[0].length;
  const end = html.lastIndexOf("</div>", html.indexOf("</main>", start));
  let body = html.slice(start, end);

  const SKIP = new Set(["aside", "nav", "template"]);
  const VOID = new Set(["area", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"]);
  const stack = [], heads = [];
  const re = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)\b([^>]*?)(\/?)>/g;
  for (let m; (m = re.exec(body)); ) {
    const [tag, close, name0, attrs, selfClose] = m, name = name0.toLowerCase();
    if (close) { const i = stack.lastIndexOf(name); if (i >= 0) stack.length = i; continue; }
    if (name === "h2" && !stack.some((n) => SKIP.has(n)) && !/class="[^"]*visually-hidden/.test(attrs)) {
      const inner = body.slice(m.index + tag.length, body.indexOf("</h2>", m.index));
      heads.push({ at: m.index, tag, attrs, text: inner.replace(/<small[\s\S]*?<\/small>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim() });
    }
    if (!VOID.has(name) && !selfClose) stack.push(name);
  }
  if (heads.length < 3) return html;

  const used = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const slug = (t) => t.toLowerCase().replace(/&[a-z]+;|&#\d+;/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "section";
  for (const h of heads) {
    const has = h.attrs.match(/\sid="([^"]+)"/);
    if (has) { h.id = has[1]; continue; }
    let id = slug(h.text), n = 2;
    while (used.has(id)) id = slug(h.text) + "-" + n++;
    used.add(id);
    h.id = id;
    h.newTag = h.tag.replace(/^<h2/i, `<h2 id="${id}"`);
  }
  for (const h of [...heads].reverse()) if (h.newTag) body = body.slice(0, h.at) + h.newTag + body.slice(h.at + h.tag.length);

  const nav = `<nav class="toc" aria-label="On this page"><p class="toc-title">On this page</p><ul>` +
    heads.map((h) => `<li><a href="#${h.id}">${h.text}</a></li>`).join("") + `</ul></nav>`;
  return html.slice(0, start).replace(/<div class="wrap">\s*$/, '<div class="wrap has-toc">\n') +
    `<div class="page-main">${body}</div>\n${nav}\n` + html.slice(end);
}

/**
 * Links to other sites open in a new tab, so readers keep their place here. Adds target="_blank",
 * makes sure rel includes noopener (keeping any rel already there, such as sponsored), and adds a
 * visually hidden " (opens in a new tab)" for screen reader users. Links to this site, mailto links
 * and links that already set a target are left alone.
 */
export function openExternalInNewTab(html) {
  return html.replace(/<a\b([^>]*?)>([\s\S]*?)<\/a>/gi, (whole, attrs, inner) => {
    const href = (attrs.match(/\shref="([^"]*)"/i) || [])[1] || "";
    if (!/^https?:\/\//i.test(href) || /^https?:\/\/(www\.)?bikesexplained\.com(\/|$)/i.test(href) || /\starget=/i.test(attrs)) return whole;
    let a = attrs;
    const rel = a.match(/\srel="([^"]*)"/i);
    if (rel) {
      const parts = rel[1].split(/\s+/).filter(Boolean);
      if (!parts.includes("noopener")) parts.push("noopener");
      a = a.replace(rel[0], ` rel="${parts.join(" ")}"`);
    } else {
      a += ' rel="noopener"';
    }
    return `<a${a} target="_blank">${inner}<span class="visually-hidden"> (opens in a new tab)</span></a>`;
  });
}

export default function (eleventyConfig) {
  eleventyConfig.addTransform("placeQuoteBand", function (content) {
    return (this.page.outputPath || "").endsWith(".html") ? placeQuoteBand(content) : content;
  });
  // After the quote band is in place, so the band sits inside the main column.
  eleventyConfig.addTransform("addPageToc", function (content) {
    return (this.page.outputPath || "").endsWith(".html") ? addPageToc(content) : content;
  });

  // Links to other sites open in a new tab (openExternalInNewTab above).
  eleventyConfig.addTransform("openExternalInNewTab", function (content) {
    return (this.page.outputPath || "").endsWith(".html") ? openExternalInNewTab(content) : content;
  });

  // Copy everything in public/ to the site root unchanged.
  eleventyConfig.addPassthroughCopy({ public: "/" });

  // "October 23, 2026" style dates for "Last updated".
  eleventyConfig.addFilter("longDate", (value) => {
    const d = value instanceof Date ? value : new Date(value + "T12:00:00Z");
    return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  });

  // "2026-11-17" style dates for structured data and the sitemap (front matter dates load as Date).
  eleventyConfig.addFilter("isoDate", (value) => {
    if (!value) return "";
    const d = value instanceof Date ? value : new Date(value + "T12:00:00Z");
    return isNaN(d) ? "" : d.toISOString().slice(0, 10);
  });

  // {{ data | jsonLd }}: JSON for a <script type="application/ld+json"> block. "<" is escaped so
  // page text can never close the script element.
  eleventyConfig.addFilter("jsonLd", (value) => JSON.stringify(value).replace(/</g, "\\u003c"));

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
