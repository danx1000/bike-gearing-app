// Eleventy (v3) configuration for BikesExplained.
// content/ templates for content pages (shared header and footer)
// public/  static files copied as-is: assets (calculator scripts included), _headers, _redirects, favicon, legal pages
//          (the calculator page itself is content/calculator/index.njk)
// _site/   build output that Cloudflare Pages deploys (not committed)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.dirname(fileURLToPath(import.meta.url));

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

export default function (eleventyConfig) {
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

  // Quote band: the quotes that carry any of the page's tags, in file order (QUOTE-03).
  eleventyConfig.addFilter("quotesFor", (list, tags) => (list || []).filter((q) => q.tags.some((t) => tags.includes(t))));

  return {
    dir: { input: "content", includes: "_includes", data: "_data", output: "_site" },
    templateFormats: ["njk", "md", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
