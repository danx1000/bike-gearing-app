/**
 * Loads the built calculator page in jsdom with its real scripts, for calculator.test.js and compare.test.js.
 * Builds the site once into a temporary folder, removed when the test process exits.
 */
const fs = require("fs");
const path = require("path");
const { JSDOM, ResourceLoader, VirtualConsole } = require("jsdom");
const { buildSite } = require("./site-lib");

function openCalcSite() {
  const site = buildSite();
  process.on("exit", () => site.cleanup());

  class Loader extends ResourceLoader {
    fetch(url) { return Promise.resolve(fs.readFileSync(path.join(site.dir, decodeURIComponent(new URL(url).pathname)))); }
  }

  async function load(address) {
    const errors = [];
    const vc = new VirtualConsole();
    vc.on("jsdomError", (e) => errors.push(e.message));
    const dom = new JSDOM(fs.readFileSync(path.join(site.dir, "calculator/index.html"), "utf8"), {
      url: "https://site.test" + address, runScripts: "dangerously", resources: new Loader(),
      pretendToBeVisual: true, virtualConsole: vc,
      beforeParse(w) {
        w.matchMedia = () => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} });
        w.HTMLCanvasElement.prototype.getContext = () => null;
        // Browser features jsdom lacks. The calculator uses TextEncoder to size share links.
        w.TextEncoder = TextEncoder;
        w.scrollTo = () => {};
        w.HTMLDialogElement.prototype.showModal = function () { this.open = true; };
        w.HTMLDialogElement.prototype.close = function () { this.open = false; };
      },
    });
    await new Promise((r) => dom.window.addEventListener("load", r));
    await new Promise((r) => setTimeout(r, 100));
    return { dom, errors };
  }

  return { site, load };
}

module.exports = { openCalcSite };
