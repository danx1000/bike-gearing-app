/**
 * Voice (CLAUDE.md, site spec "Voice"): the site speaks as one person. "I" for Dan's opinions,
 * promises and experience, "you" for advice, neither for facts or for what the quiz and calculator do.
 * So "we", "we're", "we've", "we'll", "we'd", "our", "ours" and "us" must not appear in what readers see.
 *
 * Builds the site into a temporary folder (npm run check runs npm test before the build) and checks,
 * as whole words in any letter case, with straight or curly apostrophes:
 *  - every built page's text, title, meta descriptions, and alt, aria-label, title and placeholder text;
 *  - every built script (quiz, calculator, glossary), with code comments removed.
 * "US" in capitals (United States) is allowed. Real exceptions go in ALLOW, by page and exact phrase;
 * each one must still be found, so the list never goes stale.
 */
const fs = require("fs");
const path = require("path");
const { buildSite, walk } = require("./site-lib");

const ALLOW = [
  { file: "about/index.html", phrase: "saved up for our first real bikes", why: "Dan and a friend, in his story" },
  { file: "about/index.html", phrase: "We both got Atalas", why: "Dan and a friend, in his story" },
];

const WORDS = /(?<![\w-])(we|we['’]re|we['’]ve|we['’]ll|we['’]d|our|ours|us)(?![\w-]|['’]\w)/gi;
let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; if (!c) console.log("✗ " + m); };

const decode = (s) => s
  .replace(/&(rsquo|lsquo|#8217|#x2019);/gi, "’").replace(/&(#39|#x27|apos);/gi, "'")
  .replace(/&(nbsp|#160);/gi, " ").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** What a reader can see or hear on a page: text plus the attributes that carry words. */
function readerText(html) {
  const attrs = [];
  html.replace(/<meta\s[^>]*(?:name|property)="(?:description|og:[a-z:]+|twitter:[a-z:]+)"[^>]*>/gi, (m) => {
    const c = m.match(/\scontent="([^"]*)"/i); if (c) attrs.push(c[1]); return m;
  });
  html.replace(/\s(?:alt|aria-label|title|placeholder|data-label)="([^"]*)"/gi, (m, v) => { attrs.push(v); return m; });
  const body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ");
  return decode(body + "\n" + attrs.join("\n")).replace(/\s+/g, " ");
}

/** A script's text with block and line comments removed (a // after a colon or a quote, as in a URL, stays). */
const scriptText = (js) => js.replace(/\/\*[\s\S]*?\*\//g, " ").replace(/(^|[^:\\'"`])\/\/.*$/gm, "$1");

function findWords(text) {
  const hits = [];
  for (const m of text.matchAll(WORDS)) {
    if (m[0] === "US") continue;
    hits.push(`"${m[0]}" in …${text.slice(Math.max(0, m.index - 45), m.index + m[0].length + 45).trim()}…`);
  }
  return hits;
}

// The pattern itself: it must catch the forms the rule names and leave look-alikes alone.
for (const s of ["We explain", "we’re here", "we've got", "We'll say", "we’d send", "our view", "it's ours", "send to us."]) check(findWords(s).length === 1, `pattern catches "${s}"`);
for (const s of ["the US rules", "use a wear gauge", "hours", "user", "Western", "a well-worn chain", "four", "status"]) check(findWords(s).length === 0, `pattern ignores "${s}"`);

const site = buildSite();
try {
  const pages = walk(site.dir, ".html");
  check(pages.length > 20, `the build has pages (${pages.length})`);
  for (const f of pages) {
    const rel = path.relative(site.dir, f).split(path.sep).join("/");
    let text = readerText(fs.readFileSync(f, "utf8"));
    for (const a of ALLOW.filter((x) => x.file === rel)) {
      check(text.includes(a.phrase), `${rel}: allowed phrase "${a.phrase}" is still on the page (else remove it from ALLOW)`);
      text = text.split(a.phrase).join(" ");
    }
    const hits = findWords(text);
    check(hits.length === 0, `${rel}: ${hits.join("; ")}`);
  }
  for (const f of walk(site.dir, ".js")) {
    const rel = path.relative(site.dir, f).split(path.sep).join("/");
    const hits = findWords(scriptText(fs.readFileSync(f, "utf8")));
    check(hits.length === 0, `${rel}: ${hits.join("; ")}`);
  }
} finally {
  site.cleanup();
}

console.log(`Voice ("I", not "we"): Passed: ${pass}  Failed: ${fail}`);
process.exit(fail ? 1 : 0);
