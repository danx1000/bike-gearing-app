// Eleventy (v3) configuration for BikesExplained.
// content/ templates for content pages (shared header and footer)
// public/  static files copied as-is: the calculator, assets, _headers, _redirects, favicon, legal pages
// _site/   build output that Cloudflare Pages deploys (not committed)
export default function (eleventyConfig) {
  // Copy everything in public/ to the site root unchanged.
  eleventyConfig.addPassthroughCopy({ public: "/" });

  // "October 23, 2026" style dates for "Last reviewed".
  eleventyConfig.addFilter("longDate", (value) => {
    const d = value instanceof Date ? value : new Date(value + "T12:00:00Z");
    return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  });

  return {
    dir: { input: "content", includes: "_includes", data: "_data", output: "_site" },
    templateFormats: ["njk", "md", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
