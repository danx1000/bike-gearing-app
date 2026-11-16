/** Runs both built-site checks and fails if either fails, so one failure doesn't hide the other. */
const path = require("path");
const { spawnSync } = require("child_process");
let failed = false;
for (const t of ["links.test.js", "routes.test.js"]) {
  console.log(`\n=== ${t} ===`);
  const r = spawnSync(process.execPath, [path.join(__dirname, t)], { stdio: "inherit" });
  if (r.status !== 0) failed = true;
}
process.exit(failed ? 1 : 0);
