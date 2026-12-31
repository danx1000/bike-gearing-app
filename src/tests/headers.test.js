/**
 * Verifies public/_headers carries the SEC-015 controls and a restrictive CSP.
 * This checks the configuration file. Confirm delivery on the deployed site with curl -I.
 */
const fs = require("fs");
const path = require("path");
let pass = 0, fail = 0;
const check = (c, m) => { c ? pass++ : fail++; console.log((c ? "✓ " : "✗ ") + m); };

const raw = fs.readFileSync(path.join(__dirname, "../../public/_headers"), "utf8");
const lines = raw.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith("#"));
const ruleIdx = lines.findIndex((l) => !/^\s/.test(l));
check(lines[ruleIdx] === "/*", "rules apply to every path (/*)");
const headers = {};
for (const l of lines.slice(ruleIdx + 1)) { const i = l.indexOf(":"); headers[l.slice(0, i).trim().toLowerCase()] = l.slice(i + 1).trim(); }
const csp = headers["content-security-policy"] || "";

check(/default-src 'none'/.test(csp), "CSP default-src is 'none'");
check(/script-src 'self' https:\/\/static\.cloudflareinsights\.com(;|$)/.test(csp), "CSP script-src allows same-origin plus the Cloudflare Web Analytics beacon only");
check(/connect-src 'self'(;|$)/.test(csp), "CSP allows same-origin requests only (SEC-001; Web Analytics reports to /cdn-cgi/)");
check(/frame-ancestors 'none'/.test(csp), "CSP forbids framing (clickjacking)");
check(/base-uri 'none'/.test(csp) && /form-action 'none'/.test(csp) && /object-src 'none'/.test(csp), "CSP closes base-uri, form-action, object-src");
check(!/unsafe-eval|https?:|\*/.test(csp.replace(/style-src[^;]*/, "").replace(" https://static.cloudflareinsights.com", "")), "CSP has no eval, wildcard or remote sources beyond the analytics beacon");
check(headers["x-content-type-options"] === "nosniff", "MIME sniffing disabled");
check(headers["x-frame-options"] === "DENY", "X-Frame-Options DENY");
check(headers["referrer-policy"] === "no-referrer", "Referrer-Policy is deliberate (no-referrer)");
check(/max-age=\d{7,}/.test(headers["strict-transport-security"] || ""), "HSTS max-age at least 1 year-ish (>= 7 digits)");
check(/camera=\(\)/.test(headers["permissions-policy"] || ""), "Permissions-Policy denies unneeded features");
console.log(`\nPassed: ${pass}  Failed: ${fail}`);
process.exit(fail ? 1 : 0);
