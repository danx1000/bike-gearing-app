/**
 * Calculator layout on a phone (calculator spec v0.10 BIKE-004, AT-079, NAV-001): at 390 × 844 CSS px, with the
 * Your bike bar in its default state, each task's first input sits inside the first screenful. At 375 × 667
 * (a smaller phone; Daniel's addition) all three must too. Compare has no bar (v0.12 CMP-V02); its Your bike card comes
 * first at every width and its table rows are cards below 600 px (AT-091).
 * The calculator row (v0.11 AT-059, AT-070) is one row at 320 to 1440 px with short labels below 1024 px and a More menu.
 * From 1024 px each task is two columns, 40% inputs and 60% results (v0.11 LAYOUT-001, AT-086).
 * Also reports, without failing, how tall the bar is when expanded with its full control group
 * (and with the wheel/tire choice open), since a user who expands it chooses to push the screen down.
 * Builds the site fresh and serves it like preview:cf, in the installed headless Chrome.
 */
const { buildSite, createSiteServer } = require("./site-lib");
const { browserProblem, startChrome } = require("./chrome-lib");

const W = 390, H = 844;
// Viewports, and the tasks whose first input must fit there (the rest are reported).
const VIEWPORTS = [[390, 844, ["Explore Gears", "Compare Bikes", "Plan a Climb"]], [375, 667, ["Explore Gears", "Compare Bikes", "Plan a Climb"]]];
// Task route and the first input that task asks for (TASK-003).
const TASKS = [["#/explore", "desiredSpeed", "Explore Gears"], ["#/compare", "setupA", "Compare Bikes"], ["#/climb", "climbGrade", "Plan a Climb"]];

(async () => {
  const problem = browserProblem();
  if (problem) { console.log("✗ " + problem + "\n\nPassed: 0  Failed: 1"); process.exit(1); }
  const site = buildSite();
  let pass = 0, fail = 0, chrome, server;
  const check = (ok, msg) => { ok ? pass++ : fail++; console.log((ok ? "✓ " : "✗ ") + msg); };
  try {
    server = createSiteServer(site.dir).listen(0, "127.0.0.1");
    await new Promise((r) => server.on("listening", r));
    const base = `http://127.0.0.1:${server.address().port}/calculator/`;
    chrome = await startChrome();
    for (const [vw, vh, required] of VIEWPORTS) {
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: vw, height: vh, deviceScaleFactor: 1, mobile: true });
      for (const [hash, input, name] of TASKS) {
        await chrome.open(base + hash);
        const r = await chrome.evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(input)}),b=e.getBoundingClientRect(),h=s=>Math.round(document.querySelector(s).getBoundingClientRect().height),bar=document.getElementById('yourBike'),cs=getComputedStyle(bar);
          const h1=document.querySelector('main > section:not([hidden]) h1');
          return {bottom:Math.round(b.bottom+scrollY),bar:h('#yourBike'),adds:Math.round(bar.getBoundingClientRect().height+parseFloat(cs.marginTop)+parseFloat(cs.marginBottom)),site:h('header.site-header'),row:h('.calc-row'),
            h1:Math.round(h1.getBoundingClientRect().top+scrollY),collapsed:document.getElementById('bikeBody').hidden,oneLine:new Set([...bar.querySelectorAll('.bike-line > *')].filter(x=>x.getClientRects().length).map(x=>Math.round(x.getBoundingClientRect().top+x.getBoundingClientRect().height/2))).size===1}})()`);
        const msg = `${name} at ${vw} × ${vh}: site header ${r.site} px, calculator row ${r.row} px, ${hash === "#/compare" ? "no bike bar" : `bar collapsed to one line (${r.bar} px; ${r.adds} px with its margins)`}, H1 at ${r.h1} px, first input #${input} ends at ${r.bottom} px`;
        const chip = (hash === "#/compare" ? r.bar === 0 : r.collapsed && r.oneLine && r.bar <= 56 && r.adds <= 72) && (vw !== 390 || r.h1 <= 260);
        if (required.includes(name)) check(chip && r.bottom <= vh, `BIKE-003/BIKE-004: ${msg}; chip at most 56 px, at most 72 px with margins${vw === 390 ? ", H1 within 260 px" : ""}, first input inside the first ${vh} px`);
        else console.log(`  (info) ${msg}; ${r.bottom <= vh ? "inside" : "outside"} the first ${vh} px (reported, not required)`);
      }
    }
    // BIKE-003 (v0.11 review): the chip stays one line at 320, 375 and 390 px with the longest example labels. Below 420 px
    // the button reads "Set up"; the label takes an ellipsis before the compact form, which is never cut.
    for (const w of [320, 375, 390]) {
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: w, height: H, deviceScaleFactor: 1, mobile: true });
      for (const preset of ["road-2x12-5034-hg710", "mtb-1x12-32-1051"]) {
        await chrome.open(base + "#/explore");
        const r = await chrome.evaluate(`(()=>{installActive(makePreset(${JSON.stringify(preset)}));renderLabels();
          const q=s=>document.querySelector(s),R=e=>e.getBoundingClientRect(),line=q('.bike-line'),lab=q('#setupTitle'),set=q('.bike-setup'),btn=q('#bikeToggle');
          const vis=[...line.querySelectorAll('#setupTitle, .bike-setup, .bike-tire, #bikeToggle')].filter(e=>e.getClientRects().length);
          return {label:lab.textContent,setup:set.textContent,whole:set.scrollWidth<=set.clientWidth+0.5&&R(set).right<=R(btn).left,btn:btn.textContent,
            oneLine:new Set(vis.map(e=>Math.round(R(e).top+R(e).height/2))).size===1,fits:line.scrollWidth<=line.clientWidth&&R(btn).right<=R(q('#yourBike')).right,h:Math.round(R(q('#yourBike')).height)}})()`);
        check(r.oneLine && r.fits && r.whole && r.btn === "Set up" && r.h <= 56,
          `BIKE-003: at ${w} px "${r.label}" stays one line (${r.h} px) with "${r.setup}" whole and the button reading "${r.btn}"`);
      }
    }
    // AT-086, LAYOUT-001 (v0.11): from 1024 px each task is an input column of 40% (at least 360 px) beside a 60% results
    // column, in a container no wider than 1440 px; full tables, the Next row and the rest follow both columns. The results
    // column is sticky exactly when it fits in the viewport with its 16 px offset. Below 1024 px the columns stack.
    for (const [w, h] of [[1440, 900], [1280, 720], [1023, 768]]) {
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
      for (const [hash, id, name] of [["#/explore", "understanding", "Explore Gears"], ["#/compare", "compare", "Compare Bikes"], ["#/climb", "climb", "Plan a Climb"]]) {
        await chrome.open(base + hash);
        const r = await chrome.evaluate(`(()=>{const sec=document.getElementById(${JSON.stringify(id)}),R=e=>e.getBoundingClientRect(),cols=sec.querySelector('.task-cols'),i=sec.querySelector('.task-inputs'),res=sec.querySelector('.task-results'),main=R(document.querySelector('main'));
          const after=[...sec.querySelector('.task').children].filter(e=>e!==cols&&R(e).height>0&&R(e).top>R(cols).top);
          return {container:Math.round(main.width),pad:Math.round(R(i).left-main.left),inW:R(i).width,resW:R(res).width,side:Math.round(R(i).top)===Math.round(R(res).top)&&R(res).left>R(i).right,
            below:after.length>0&&after.every(e=>R(e).top>=R(cols).bottom-1)&&!!sec.querySelector('.task-end')&&after.includes(sec.querySelector('.task-end')),
            sticky:res.classList.contains('is-sticky')===(res.offsetHeight+16<=innerHeight)&&(getComputedStyle(res).position==='sticky')===res.classList.contains('is-sticky'),resH:Math.round(R(res).height),over:document.documentElement.scrollWidth>innerWidth,
            hl:(()=>{const b=R(sec.querySelector('.hl-num').closest('[id]'));return b.top>=0&&b.bottom<=innerHeight})(),
            big:[...sec.querySelectorAll('*')].filter(e=>e.getClientRects().length&&parseFloat(getComputedStyle(e).fontSize)>=parseFloat(getComputedStyle(sec.querySelector('.hl-num')).fontSize)-0.5&&[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())).map(e=>e.textContent.trim()),
            second:parseFloat(getComputedStyle(sec.querySelector('.hl-num')).fontSize)}})()`);
        const share = r.inW / (r.inW + r.resW);
        if (w >= 1024) check(r.side && r.container <= 1440 && r.pad >= 24 && r.inW >= 360 && Math.abs(share - 0.4) < 0.02 && r.below && r.sticky && !r.over && r.hl && r.big.length === 1,
          `AT-086/LAYOUT-001/THEME-006: ${name} at ${w} × ${h}: columns ${Math.round(r.inW)} / ${Math.round(r.resW)} px (${(share * 100).toFixed(0)}% inputs) in a ${r.container} px container with ${r.pad} px side padding; spanning content below both; results column ${r.resH} px, ${r.resH + 16 <= h ? "sticky" : "scrolls with the page"}; headline "${r.big.join(" | ")}" (${r.second} px, the only text that size) in view on load`);
        else check(!r.side && r.below && !r.over, `LAYOUT-001: ${name} at ${w} px is one column, inputs then results, with the spanning content after`);
      }
    }
    // AT-087, LAYOUT-001, LAYOUT-002, A11Y-010 (v0.11): scroll each task at 390 × 844 and 768 × 1024. Wherever an input shows
    // (below the strip), the whole headline number or the strip shows; the strip is off while the whole number is in view.
    // The strip reads the LAYOUT-002 defaults, is 44 to 56 px tall, aria-hidden and never focused, and no focused control
    // sits beneath it when tabbing. None at 1024 px; no fade under reduced motion.
    const settle = "new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>setTimeout(r,30))))";
    const STRIP = [["#/explore", "understanding", "headlineValue", "Gear ratio 1.21", "Explore Gears"], ["#/compare", "compare", "compareNum", "Mountain 1×12: 27% easier in the easiest gear", "Compare Bikes"],
      ["#/climb", "climb", "climbHeadlineNum", "Workable · 5% climb, steady effort", "Plan a Climb"]];
    for (const [w, h] of [[390, 844], [768, 1024]]) {
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: true });
      for (const [hash, id, num, want, name] of STRIP) {
        await chrome.open(base + hash);
        const info = await chrome.evaluate(`(()=>{const s=document.querySelector('#${id} .result-strip');return {text:[...s.querySelector('.strip-text').childNodes].filter(n=>n.nodeType===3||getComputedStyle(n).display!=='none').map(n=>n.textContent).join(''),h:Math.round(s.getBoundingClientRect().height),hidden:s.getAttribute('aria-hidden')==='true'&&s.tabIndex<0&&!s.querySelector('a,button,input,select,[tabindex]'),
          end:Math.min(document.documentElement.scrollHeight-innerHeight,Math.round(document.querySelector('#${id} .task-end').getBoundingClientRect().bottom+scrollY))}})()`);
        const gaps = [];
        for (let y = 0; y <= info.end; y += 60) {
          const r = await chrome.evaluate(`(scrollTo(0,${y}),${settle}).then(()=>{const sec=document.getElementById('${id}'),s=sec.querySelector('.result-strip'),on=s.classList.contains('is-on'),sb=on?s.getBoundingClientRect().bottom:0,n=document.getElementById('${num}').getBoundingClientRect();
            const input=[...sec.querySelectorAll('input,select,textarea,button')].some(e=>{const b=e.getBoundingClientRect();return e.getClientRects().length&&b.width>0&&b.bottom>sb&&b.top<innerHeight});
            const whole=n.height>0&&n.top>=0&&n.bottom<=innerHeight;return {y:scrollY,ok:(!input||whole||on)&&!(on&&whole)}})`);
          if (!r.ok) gaps.push(r.y);
        }
        await chrome.evaluate(`(()=>{scrollTo(0,0);const h1=document.querySelector('#${id} h1');h1.tabIndex=-1;h1.focus();h1.removeAttribute('tabindex')})()`);
        const under = []; let tabs = 0;
        for (let i = 0; i < 60; i++) {
          for (const type of ["keyDown", "keyUp"]) await chrome.cmd("Input.dispatchKeyEvent", { type, key: "Tab", code: "Tab", windowsVirtualKeyCode: 9 });
          const f = await chrome.evaluate(`${settle}.then(()=>{const a=document.activeElement,s=document.querySelector('#${id} .result-strip');if(!document.getElementById('${id}').contains(a))return null;
            const b=a.getBoundingClientRect(),sb=s.getBoundingClientRect();return {id:a.id||a.tagName,under:s.contains(a)||(s.classList.contains('is-on')&&b.top<sb.bottom-0.5&&b.bottom>sb.top)}})`);
          if (!f) { if (tabs) break; continue; }
          tabs++; if (f.under) under.push(f.id);
        }
        check(info.text === want && info.h >= 44 && info.h <= 56 && info.hidden && !gaps.length && !under.length && tabs > 5,
          `AT-087/LAYOUT-002/A11Y-010: ${name} at ${w} × ${h}: strip "${info.text}" (${info.h} px, aria-hidden, not focusable); headline number or strip in view wherever an input shows${gaps.length ? " (not at " + gaps.join(", ") + ")" : ""}; ${tabs} controls tabbed, none beneath the strip${under.length ? " (except " + under.join(", ") + ")" : ""}`);
      }
    }
    {
      // AT-088: tap each rear gear on Explore Gears at 390 × 844; the current gear ratio shows in the headline or the strip.
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await chrome.open(base + "#/explore");
      const taps = await chrome.evaluate(`(async()=>{const out=[];for(const b of [...document.querySelectorAll('#rearGears button')]){b.scrollIntoView({block:'center'});b.click();await ${settle};
        const v=document.getElementById('headlineValue'),n=v.getBoundingClientRect(),s=document.querySelector('#understanding .result-strip'),ratio=activeCalculation().ratio.toFixed(2);
        out.push({ratio,ok:(n.top>=0&&n.bottom<=innerHeight&&v.textContent===ratio)||(s.classList.contains('is-on')&&s.textContent==='Gear ratio '+ratio)});}return out})()`);
      check(taps.length > 5 && taps.every((t) => t.ok), `AT-088: after each of ${taps.length} rear-gear taps the gear ratio (${taps.map((t) => t.ratio).join(", ")}) shows in the headline or the strip`);
      await chrome.cmd("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
      await chrome.open(base + "#/climb");
      const still = await chrome.evaluate("getComputedStyle(document.querySelector('#climb .result-strip')).transitionDuration");
      await chrome.cmd("Emulation.setEmulatedMedia", { features: [] });
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
      await chrome.open(base + "#/climb");
      const wide = await chrome.evaluate("[...document.querySelectorAll('.result-strip')].every(s=>getComputedStyle(s).display==='none')");
      check(still === "0s" && wide, `LAYOUT-002: no strip at 1024 px; under reduced motion it appears without a fade (${still})`);
    }
    // AT-091, AT-107, CMP-V01, CMP-V07, CMP-V08: Compare with every section open, at each width. No page-level sideways scroll;
    // Your bike comes first on screen, in the page and in focus order; both dropdowns come early; ticks stay inside their track;
    // table rows are cards below 600 px and a table above; every control is at least 44 px tall.
    for (const [w, h] of [[320, 667], [375, 667], [390, 844], [768, 1024], [1280, 720], [1440, 900]]) {
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: w < 1024 });
      await chrome.open(base + "#/compare");
      const r = await chrome.evaluate(`(()=>{const q=s=>document.querySelector(s),R=e=>e.getBoundingClientRect(),vis=e=>e.getClientRects().length>0,own=q('#setupAHead').closest('section'),other=q('#setupBHead').closest('section');
        const end=id=>Math.round(R(q(id)).bottom+scrollY),a=end('#setupA'),b=end('#setupB');for(const d of document.querySelectorAll('#compare details'))d.open=true;
        const controls=[...document.querySelectorAll('#compare input,#compare select,#compare button,#compare summary')].filter(vis),small=controls.filter(e=>R(e).height<43.5||R(e).width<43.5).map(e=>e.id||e.textContent);
        const inside=['A','B'].every(x=>{const t=R(q('#chart'+x));return [...document.querySelectorAll('#chart'+x+' .gear-tick')].every(k=>R(k).left>=t.left&&R(k).right<=t.right)});
        const row=q('#bikeTableBody tr'),who=row.querySelector('.cell-who');
        return {a,b,first:!!(own.compareDocumentPosition(other)&4)&&R(own).bottom<=R(other).top+1||R(own).left<R(other).left,focus:controls[0]===q('#setupA'),small,inside,noBar:!vis(q('#yourBike')),
          cards:vis(who)&&!vis(q('.bike-table thead'))&&[...document.querySelectorAll('#bikeTableBody tr')].every(t=>{const [h,a,b,is]=[...t.children].map(R);return Math.abs(a.top-b.top)<1&&a.right<=b.left&&h.bottom<=a.top+1&&is.top>=Math.max(a.bottom,b.bottom)-1&&is.width>a.width+b.width}),table:getComputedStyle(row).display==='table-row'&&!vis(who)&&vis(q('.bike-table thead')),over:document.documentElement.scrollWidth-innerWidth}})()`);
      check(r.first && r.focus && r.noBar && r.a <= h && r.b <= 2 * h && r.inside && r.small.length === 0 && r.over <= 0 && (w < 600 ? r.cards : r.table),
        `AT-091/AT-107: Compare at ${w} px, all sections open: Your bike first, its dropdown ends at ${r.a} px and the other at ${r.b} px, ${w < 600 ? "rows are cards with the two ratios side by side" : "a table"}, no sideways scroll${r.small.length ? "; too small: " + r.small.join(", ") : ""}${r.over > 0 ? `; ${r.over} px too wide` : ""}`);
    }
    // LAYOUT-002: below 375 px the Compare strip ends in "uphill". Every pair of listed bikes is tried, so the longest name is
    // too: one line below 375 px, never cut off at any width, and the screen reader message keeps the full wording.
    for (const [w, end] of [[320, " uphill"], [374, " uphill"], [375, " in the easiest gear"], [390, " in the easiest gear"]]) {
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: w, height: 667, deviceScaleFactor: 1, mobile: true });
      await chrome.open(base + "?strip" + w + "#/compare");
      const s = await chrome.evaluate(`(()=>{const q=document.querySelector('#compare .result-strip'),t=q.querySelector('.strip-text'),first=t.innerText,keys=Object.keys(presets),all=[];
        for(const a of keys)for(const b of keys){state.active=makePreset(a);state.comparison.B=makePreset(b);renderCompare();const g=document.createRange();g.selectNodeContents(t);const r=[...g.getClientRects()].filter(x=>x.width>1);
          all.push({text:t.innerText,w:r.reduce((n,x)=>n+x.width,0),lines:new Set(r.map(x=>Math.round(x.top))).size,h:q.offsetHeight,cut:t.scrollWidth>t.clientWidth||t.scrollHeight>t.clientHeight+1,live:document.getElementById('compareLive').textContent})}
        const same=x=>x.text.endsWith(': same easiest gear');
        return {first,n:all.length,longest:all.reduce((m,x)=>x.w>m.w?x:m).text,harder:all.some(x=>/harder/.test(x.text)),same:all.some(same),wording:all.every(x=>same(x)||(/^.+: [\\d.]+% (easier|harder)/.test(x.text)&&x.text.endsWith(${JSON.stringify(end)}))),
          live:all.every(x=>/ in the easiest gear\\. /.test(x.live)&&!/uphill/.test(x.live)),cut:all.filter(x=>x.cut).length,wrapped:all.filter(x=>x.lines>1).length,tall:all.some(x=>x.h<44||x.h>56)}})()`);
      check(s.first === "Mountain 1×12: 27% easier" + end && s.wording && s.harder && s.same && s.live && !s.cut && !s.tall && (w >= 375 || !s.wrapped),
        `LAYOUT-002: the Compare strip at ${w} px reads "${s.first}"; over ${s.n} bike pairs the longest is "${s.longest}", ${s.wrapped} wrap, ${s.cut} cut off; the screen reader message keeps the full wording`);
    }
    // CMP-V07, FUNC-002, A11Y-004, A11Y-007: chart marks and unavailable shift buttons, measured in both themes.
    for (const theme of ["light", "dark"]) {
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
      await chrome.open(base + "?marks" + theme + "#/compare");
      const m = await chrome.evaluate(`(()=>{document.documentElement.dataset.theme='${theme}';for(const a of document.getAnimations())a.finish();const q=s=>document.querySelector(s),cs=s=>getComputedStyle(q(s)),H=s=>q(s).getBoundingClientRect().height;
        const lum=c=>{const [r,g,b]=c.match(/[\\d.]+/g).slice(0,3).map(v=>{v/=255;return v<=.03928?v/12.92:((v+.055)/1.055)**2.4});return .2126*r+.7152*g+.0722*b},C=(a,b)=>{const [x,y]=[lum(a),lum(b)].sort((m,n)=>n-m);return Math.round(100*(x+.05)/(y+.05))/100};
        const band=cs('#chartB .gear-band'),card=getComputedStyle(q('#chartB').closest('.card')).backgroundColor,orange=cs('#chartB .beyond').backgroundColor,grey=cs('#chartB .gear-tick:not(.beyond)').backgroundColor;
        const r={orange:C(orange,band.backgroundColor),orangeCard:C(orange,card),key:C(cs('#chartKey').backgroundColor,card),grey:C(grey,band.backgroundColor),fill:C(band.backgroundColor,card),line:C(band.borderTopColor,card),tall:H('#chartB .beyond'),short:H('#chartB .gear-tick:not(.beyond)')};
        navigate('understanding');const off=q('#frontSmaller'),o=getComputedStyle(off),on=cs('#frontLarger');r.offText=off.disabled&&o.opacity==='1'?C(getComputedStyle(off.querySelector('small')).color,o.backgroundColor):0;r.differs=o.borderTopStyle!==on.borderTopStyle&&o.backgroundColor!==on.backgroundColor;return r})()`);
      check(m.orange >= 3 && m.orangeCard >= 3 && m.key >= 3 && m.grey >= 3 && m.tall >= m.short + 8 && (theme === "dark" || (m.line >= 3 && m.offText >= 4.5 && m.differs)),
        `CMP-V07/FUNC-002 ${theme}: orange marks ${m.orange}:1 on the band and ${m.orangeCard}:1 on the card, ${m.tall} px tall against ${m.short} px; grey marks ${m.grey}:1; band fill ${m.fill}:1 and outline ${m.line}:1 on the card${theme === "light" ? `; unavailable shift button text ${m.offText}:1` : ""}`);
    }
    // AT-107: Compare by keyboard alone: open "Compare one gear at a time" and pick a gear.
    {
      const press = async (key, code, vk, text) => { for (const type of ["keyDown", "keyUp"]) await chrome.cmd("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode: vk, ...(text && type === "keyDown" ? { text } : {}) }); };
      const tabTo = async (test) => { for (let i = 0; i < 80; i++) { await press("Tab", "Tab", 9); if (await chrome.evaluate(`(()=>{const e=document.activeElement;return ${test}})()`)) return true; } return false; };
      await chrome.open(base + "?keyboard#/compare"); // a new address, so the sections opened above are closed again
      const summary = await tabTo("e.tagName==='SUMMARY'&&e.parentElement.id==='oneGear'"); await press("Enter", "Enter", 13, "\r");
      const chip = await tabTo("e.textContent==='24T'&&e.closest('#oneRear')!==null"), ring = await chrome.evaluate("(()=>{const c=getComputedStyle(document.activeElement);return c.outlineStyle!=='none'&&parseFloat(c.outlineWidth)>=2})()"); await press(" ", "Space", 32, " ");
      const r = await chrome.evaluate("({ratio:document.getElementById('oneRatioA').textContent,open:document.getElementById('oneGear').open,kept:document.activeElement.textContent})");
      check(summary && chip && ring && r.open && r.ratio === "1.42" && r.kept === "24T", `AT-107: by keyboard alone, "Compare one gear at a time" opens and 24T is picked (ratio ${r.ratio}), with visible focus kept on the chip`);
    }
    // AT-059, NAV-001, NAV-004, TASK-002 (v0.11): at each width the calculator row is one row that neither wraps nor scrolls;
    // short task labels below 1024 px and full ones from 1024; How gears work inline from 600 px and in More below 600;
    // 44 px targets; the selected task has the THEME-004 3 px border. AT-070: More lists its items in order.
    for (const w of [320, 390, 768, 1024, 1440]) {
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: w, height: H, deviceScaleFactor: 1, mobile: true });
      await chrome.open(base + "#/explore");
      const s = await chrome.evaluate(`(()=>{const row=document.querySelector('.calc-row .bar'),vis=x=>x.getClientRects().length>0,r=x=>x.getBoundingClientRect(),
        items=[...row.querySelectorAll('nav a, .bar > a, #moreButton')].filter(vis),nav=row.querySelector('nav'),cur=nav.querySelector('a[aria-current="page"]');
        const mids=new Set(items.map(x=>Math.round((r(x).top+r(x).bottom)/2))),inside=items.every(x=>r(x).left>=0&&r(x).right<=innerWidth+0.5);
        const labels=[...nav.querySelectorAll('a')].map(a=>a.innerText.trim());
        document.getElementById('moreButton').click();const panel=[...document.querySelectorAll('#morePanel > a, #morePanel > select, #morePanel > button')].filter(vis).map(x=>x.id||x.textContent.trim());
        document.getElementById('moreButton').click();
        return {rows:mids.size,inside,noScroll:nav.scrollWidth<=nav.clientWidth&&row.scrollWidth<=row.clientWidth&&document.documentElement.scrollWidth<=innerWidth,
          minW:Math.min(...items.map(x=>r(x).width)),minH:Math.min(...items.map(x=>r(x).height)),labels,howInline:items.some(x=>x.classList.contains('how-wide')),panel,
          border:parseFloat(getComputedStyle(cur).borderTopWidth),current:cur.innerText.trim()}})()`);
      const labels = w >= 1024 ? ["Make climbing easier", "Compare two setups", "Explore my gears"] : ["Climb", "Compare", "Explore"];
      const panel = [...(w < 600 ? ["How gears work"] : []), "All tasks", "units", "themeToggle", "reset"];
      check(s.rows === 1 && s.inside && s.noScroll && s.minW >= 44 && s.minH >= 44 && JSON.stringify(s.labels) === JSON.stringify(labels) && s.howInline === (w >= 600)
        && JSON.stringify(s.panel) === JSON.stringify(panel) && s.border >= 3 && s.current === labels[2],
        `AT-059/AT-070: at ${w} px the calculator row is one row (${s.rows}) with no wrapping or sideways scroll, targets at least 44 × 44 (${Math.round(s.minW)} × ${Math.round(s.minH)}), labels ${s.labels.join(" / ")}, How gears work ${s.howInline ? "inline" : "in More"}, More holds ${s.panel.join(", ")}, selected "${s.current}" with a ${s.border} px border`);
    }
    // BIKE-003, INPUT-003: below 600 px the bike dialog and Advanced Settings fill the viewport; from 600 px the bar expands in place.
    for (const w of [390, 1024]) {
      await chrome.cmd("Emulation.setDeviceMetricsOverride", { width: w, height: H, deviceScaleFactor: 1, mobile: true });
      await chrome.open(base + "#/explore");
      const f = await chrome.evaluate(`(()=>{const fills=d=>{const r=d.getBoundingClientRect();return d.open&&Math.round(r.left)<=0&&Math.round(r.top)<=0&&Math.round(r.width)>=innerWidth&&Math.round(r.height)>=innerHeight;};
        document.getElementById('bikeToggle').click();const bike=document.getElementById('bikeDialog'),inPlace=!bike.open&&!document.getElementById('bikeBody').hidden,bikeFill=fills(bike),barH=Math.round(document.getElementById('yourBike').getBoundingClientRect().height);
        if(bike.open)document.getElementById('bikeDone').click();else document.getElementById('bikeToggle').click();
        document.querySelector('#understanding .open-advanced').click();const adv=fills(document.getElementById('advancedDialog'));document.getElementById('closeAdvanced').click();
        return {inPlace,bikeFill,adv,barH}})()`);
      if (w < 600) check(f.bikeFill && f.adv, `BIKE-003/INPUT-003: at ${w} px the "Your bike" dialog and Advanced Settings fill the viewport`);
      else check(f.inPlace && !f.bikeFill && !f.adv, `BIKE-003/INPUT-003: at ${w} px the bar expands in place (${f.barH} px) and Advanced Settings is a centered dialog`);
    }
  } catch (e) {
    check(false, "layout check could not run: " + e.message);
  } finally {
    if (chrome) await chrome.close();
    if (server) server.close();
    site.cleanup();
  }
  console.log(`\nPassed: ${pass}  Failed: ${fail}`);
  process.exit(fail ? 1 : 0);
})();
