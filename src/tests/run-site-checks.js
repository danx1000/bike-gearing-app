/** Runs the built-site checks and fails if any fails, so one failure doesn't hide another. */
const path = require("path");
const { spawnSync } = require("child_process");
let failed = false;
for (const t of ["links.test.js", "routes.test.js", "csp.test.js", "a11y.test.js", "layout.test.js", "calc-links.test.js"]) {
  console.log(`\n=== ${t} ===`);
  const r = spawnSync(process.execPath, [path.join(__dirname, t)], { stdio: "inherit" });
  if (r.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
