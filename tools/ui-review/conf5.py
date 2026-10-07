from rec import *
import json, re
AXE=open(HERE+'/node_modules/axe-core/axe.min.js').read()
def nav(pg,mode): pg.click(f'nav button[data-mode="{mode}"]'); pg.wait_for_timeout(350)
def sec(name,fn):
    try: fn()
    except Exception as e: R(name,'PROBE-ERROR',f'probe aborted: {type(e).__name__}','ERROR',str(e).splitlines()[0][:220])
def openall(pg): pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(100)

with sync_playwright() as p:
    # ---------------- responsive overflow ----------------
    def responsive():
        G='responsive'
        bad=[]
        for w in (320,375,414,768,1024,1280):
            b,pg=open_page(p,w=w,h=900)
            for mode in ('understanding','compare','climb'):
                nav(pg,mode); openall(pg)
                over=pg.evaluate("document.documentElement.scrollWidth-document.documentElement.clientWidth")
                if over>0:
                    off=pg.evaluate("(()=>{const W=document.documentElement.clientWidth;return [...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>W+1&&e.offsetParent!==null&&!e.closest('.combined-scroll')).slice(0,4).map(e=>e.tagName+'#'+e.id+'.'+e.className+' right='+Math.round(e.getBoundingClientRect().right))})()")
                    bad.append((w,mode,over,off))
            b.close()
        R(G,'RESP-002/AT-011','No page-level horizontal overflow at 320/375/414/768/1024/1280 px in all three views (details expanded)','PASS' if not bad else 'FAIL',bad[:4])
        b,pg=open_page(p,w=375,h=812); nav(pg,'compare'); openall(pg)
        sc=pg.evaluate("(()=>{const e=document.querySelector('.combined-scroll');const s=getComputedStyle(e);return {ox:s.overflowX,sw:e.scrollWidth,cw:e.clientWidth}})()")
        R(G,'RESP-002/CMP-S02','Detailed comparison table scrolls horizontally inside its own focusable region at 375 px','PASS' if sc['ox'] in('auto','scroll') and sc['sw']>sc['cw'] else 'FAIL',sc)
        nav(pg,'climb'); sc2=pg.evaluate("(()=>{const e=document.querySelector('#climb .combined-scroll');const s=getComputedStyle(e);return {ox:s.overflowX,sw:e.scrollWidth,cw:e.clientWidth}})()")
        R(G,'RESP-002','Climb results table scrolls inside its own region at 375 px','PASS' if sc2['ox'] in('auto','scroll') else 'FAIL',sc2)
        # diagram label readability
        nav(pg,'understanding')
        fs=pg.evaluate("(()=>{const svg=document.querySelector('#diagram svg');const t=svg.querySelector('text');const k=svg.getBoundingClientRect().width/svg.viewBox.baseVal.width;return {scale:k,px:parseFloat(getComputedStyle(t).fontSize)*k,all:[...svg.querySelectorAll('text')].map(x=>+(parseFloat(getComputedStyle(x).fontSize)*k).toFixed(1))}})()")
        R(G,'A11Y/RESP-002','Diagram labels remain legible on a 375 px phone (>= 11 px rendered)','PASS' if min(fs['all'])>=11 else 'FAIL',f"rendered label sizes {sorted(set(fs['all']))} px at scale {fs['scale']:.2f}")
        b.close()
    sec('responsive',responsive)

    # ---------------- touch targets ----------------
    def touch():
        G='touch'
        b,pg=open_page(p,w=375,h=812)
        JS="""(()=>{const out=[],notes=[];const sel='button,select,input:not([type=hidden]),summary,textarea,a[href]';
          const root=document.querySelector('dialog[open]')||document;
          for(const e of root.querySelectorAll(sel)){ if(!e.offsetParent&&e.tagName!=='SUMMARY')continue; const r=e.getBoundingClientRect(); if(r.width===0||r.height===0)continue; if(!root.querySelector&&0)continue; if(e.closest('dialog:not([open])'))continue; if(e.classList.contains('sr-only')||e.closest('.sr-only'))continue;
            if(r.width<43.5||r.height<43.5){ const lab=e.type==='checkbox'?e.closest('label'):null; const lr=lab?lab.getBoundingClientRect():null;
              const d=(e.id?('#'+e.id):(e.tagName.toLowerCase()+(e.className?('.'+String(e.className).split(' ')[0]):'')))+' '+Math.round(r.width)+'x'+Math.round(r.height);
              if(lr&&lr.width>=44&&lr.height>=44) notes.push(d+' (label row '+Math.round(lr.width)+'x'+Math.round(lr.height)+' is the target)'); else out.push(d+' "'+(e.textContent||e.getAttribute('aria-label')||e.type||'').trim().slice(0,22)+'"'); } }
          return {out,notes}})()"""
        small={}; notes=set()
        for mode in ('understanding','compare','climb'):
            nav(pg,mode); res=pg.evaluate(JS)
            for r in res['out']: small.setdefault(r,mode)
            notes.update(res['notes'])
        for opener,dlg in (('#editCustom','customEditor'),('#findSetup','setupChooser'),('#shareButton','shareDialog'),('#zoomDiagram','zoomModal')):
            nav(pg,'understanding'); pg.click(opener); pg.wait_for_timeout(300); res=pg.evaluate(JS)
            for r in res['out']: small.setdefault(r+' [dialog '+dlg+']',dlg)
            pg.keyboard.press('Escape'); pg.wait_for_timeout(200)
        R(G,'A11Y-005','Core touch targets are at least 44 x 44 CSS px at 375 px (three views and four dialogs)','PASS' if not small else 'FAIL',(f"{len(small)} undersized: "+'; '.join(list(small)[:14])) if small else 'all controls measured >= 44 px; notes: '+'; '.join(notes))
        b.close()
    sec('touch',touch)

    # ---------------- axe-core ----------------
    def axe():
        G='axe'
        for w,label in ((1280,'desktop'),(375,'phone')):
            b,pg=open_page(p,w=w,h=900)
            for mode in ('understanding','compare','climb'):
                nav(pg,mode); openall(pg)
                pg.evaluate(AXE)
                r=pg.evaluate("axe.run(document,{resultTypes:['violations']}).then(r=>r.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,n:v.nodes.length,sel:v.nodes.slice(0,3).map(n=>n.target.join(' ')),msg:(v.nodes[0].any[0]||v.nodes[0].all[0]||v.nodes[0].none[0]||{}).message})))")
                if not r: R(G,'A11Y-001..004',f'axe-core: {label} {mode} (details expanded): no violations','PASS')
                for v in r: R(G,'A11Y/'+v['id'],f"axe-core ({v['impact']}): {v['help']} [{label} {mode}]",'FAIL',f"{v['n']} node(s): {v['sel']} | {v['msg']}")
            b.close()
    sec('axe',axe)

    # ---------------- keyboard ----------------
    def keyboard():
        G='keyboard'
        b,pg=open_page(p,w=1280,h=900)
        nofocus=[]
        tot=pg.evaluate("""(()=>{const sel='a[href],button,input:not([type=hidden]),select,textarea,summary,[tabindex]:not([tabindex="-1"])';
          const els=[...document.querySelectorAll(sel)].filter(e=>!e.disabled&&e.offsetParent!==null&&!e.closest('[hidden]')&&!e.closest('dialog:not([open])')&&!(()=>{let n=e.tagName==='SUMMARY'?e.parentElement.parentElement:e.parentElement;while(n){if(n.tagName==='DETAILS'&&!n.open)return true;n=n.parentElement}return false})()&&getComputedStyle(e).visibility!=='hidden'&&e.tabIndex>=0);
          els.forEach((e,i)=>e.dataset.ti=i);return els.length})()""")
        visited=set(); order=[]; pg.evaluate("document.activeElement&&document.activeElement.blur()")
        for i in range(tot+8):
            pg.keyboard.press('Tab'); pg.wait_for_timeout(20)
            info=pg.evaluate("""(()=>{const e=document.activeElement; if(!e||!e.dataset||e.dataset.ti===undefined)return null; const s=getComputedStyle(e); return {ti:+e.dataset.ti,key:(e.id||e.tagName)+':'+(e.textContent||'').trim().slice(0,18),ow:parseFloat(s.outlineWidth),os:s.outlineStyle,sh:s.boxShadow!=='none'}})()""")
            if not info: continue
            if info['ti'] not in visited:
                visited.add(info['ti']); order.append(info['key'])
                if (info['os']=='none' or info['ow']<2) and not info['sh']: nofocus.append(info['key'])
        R(G,'A11Y-001/AT-012',f'Tab reaches all {tot} visible controls without trapping (visited {len(visited)})','PASS' if len(visited)==tot else 'FAIL',order[:5])
        pg.goto(URL); pg.wait_for_timeout(300); pg.keyboard.press('Tab')
        sk=pg.evaluate("(()=>{const e=document.activeElement;const r=e.getBoundingClientRect();return {cls:e.className,text:e.textContent.trim(),onscreen:r.top>=0&&r.left>=0&&r.width>0}})()")
        pg.keyboard.press('Enter'); pg.wait_for_timeout(250)
        land=pg.evaluate("location.hash")
        R(G,'A11Y-001','Skip link is the first Tab stop, becomes visible on focus, and jumps to the tool','PASS' if sk['cls']=='skip' and sk['onscreen'] and land=='#main' else 'FAIL',f'{sk}; hash after Enter: {land}')
        R(G,'A11Y-001','Every focusable control shows a visible focus indicator (outline >= 2 px or shadow)','PASS' if not nofocus else 'FAIL',nofocus[:6])
        # dialogs: focus moves in, Escape closes, focus returns
        for opener,dlg in (('#editCustom','customEditor'),('#findSetup','setupChooser'),('#shareButton','shareDialog'),('#zoomDiagram','zoomModal')):
            pg.focus(opener); pg.keyboard.press('Enter'); pg.wait_for_timeout(300)
            opened=pg.evaluate(f"document.getElementById('{dlg}').open"); inside=pg.evaluate(f"document.getElementById('{dlg}').contains(document.activeElement)")
            pg.keyboard.press('Escape'); pg.wait_for_timeout(300)
            closed=not pg.evaluate(f"document.getElementById('{dlg}').open"); back=pg.evaluate(f"document.activeElement&&document.activeElement.id==='{opener[1:]}'")
            R(G,'A11Y-001/AT-012',f'Dialog {dlg}: opens by keyboard, focus moves inside, Escape closes, focus returns to {opener}','PASS' if opened and inside and closed and back else 'FAIL',f'opened={opened} focusInside={inside} closed={closed} focusReturned={back}')
        # gear buttons by Enter and Space
        pg.focus('#rearGears button:nth-child(3)'); pg.keyboard.press('Enter'); pg.wait_for_timeout(200); a=T(pg,'#selected')
        pg.focus('#rearGears button:nth-child(5)'); pg.keyboard.press('Space'); pg.wait_for_timeout(200); c=T(pg,'#selected')
        R(G,'A11Y-001','Gear buttons operate with Enter and Space','PASS' if '13' in a and '15' in c else 'FAIL',f'{a} / {c}')
        f=pg.evaluate("document.activeElement.getAttribute('aria-label')||document.activeElement.textContent")
        R(G,'A11Y-003/FUNC-001','Focus stays on the activated gear control after the update','PASS' if '15' in f else 'FAIL',f)
        b.close()
    sec('keyboard',keyboard)

    # ---------------- live region ----------------
    def live():
        G='live'
        b,pg=open_page(p,w=1280,h=900)
        pg.evaluate("window.__m=0;new MutationObserver(m=>{window.__m+=m.length}).observe(document.getElementById('liveResults'),{childList:true,characterData:true,subtree:true})")
        pg.wait_for_timeout(2000); idle=pg.evaluate("window.__m")
        R(G,'A11Y-003','Live region is silent while the animation runs idle (not per frame)','PASS' if idle==0 else 'FAIL',f'{idle} updates in 2 s')
        pg.evaluate("window.__m=0"); pg.locator('#rearGears button',has_text=re.compile(r'^17T$')).first.click(); pg.wait_for_timeout(900); n=pg.evaluate("window.__m"); txt=T(pg,'#liveResults')
        R(G,'A11Y-003','One gear change produces a single polite announcement with the key results','PASS' if 0<n<=3 and all(k in txt for k in ('Gear ratio','Speed','cadence','Power')) else 'FAIL',f'{n} mutation(s): {txt[:170]}')
        R(G,'A11Y-003','Live region is polite and atomic','PASS' if pg.get_attribute('#liveResults','aria-live')=='polite' and pg.get_attribute('#liveResults','aria-atomic')=='true' else 'FAIL')
        b.close()
    sec('live',live)

    # ---------------- reduced motion + animation scaling ----------------
    def motion():
        G='motion'
        b,pg=open_page(p,w=1280,h=900,reduced_motion='reduce')
        an=pg.evaluate("['.crank-spin','.wheel-spin','.chain-flow'].map(s=>{const e=document.querySelector('#diagram '+s);return s+'='+getComputedStyle(e).animationName})")
        R(G,'ANIM-008/AT-008','Reduced motion: no continuous animation; numbers remain; status note shown','PASS' if all(a.endswith('=none') for a in an) and T(pg,'#cadenceResult')!='' and 'Reduced motion' in T(pg,'#motionNote') else 'FAIL',f"{an}; note: {T(pg,'#motionNote')}")
        b.close()
        b,pg=open_page(p,w=1280,h=900)
        an=pg.evaluate("['.crank-spin','.wheel-spin','.chain-flow'].map(s=>{const e=document.querySelector('#diagram '+s);const c=getComputedStyle(e);return s+'='+c.animationName+' '+c.animationDuration})")
        R(G,'ANIM-001..003','Default motion: crank, wheel and chain animate continuously','PASS' if all(not a.split('=')[1].startswith('none') for a in an) else 'FAIL',an)
        dur=lambda sel:float(pg.evaluate(f"getComputedStyle(document.querySelector('#diagram {sel}')).animationDuration").replace('s',''))
        pg.click('#toggleDrive'); pg.wait_for_timeout(200)
        setv(pg,'#cadence','30'); d60=(dur('.crank-spin'),dur('.chain-flow'),dur('.wheel-spin'))
        setv(pg,'#cadence','60'); d120=(dur('.crank-spin'),dur('.chain-flow'),dur('.wheel-spin'))
        setv(pg,'#cadence','110'); c110=dur('.chain-flow'); setv(pg,'#cadence','120'); c120=dur('.chain-flow')
        R(G,'ANIM-001/AT-003','Crank period is proportional to cadence (30 -> 60 RPM halves it)','PASS' if abs(d60[0]/d120[0]-2)<0.01 else 'FAIL',f'{d60[0]}s -> {d120[0]}s')
        R(G,'ANIM-002','Chain period is proportional to chain speed below its cap (30 -> 60 RPM halves it)','PASS' if abs(d60[1]/d120[1]-2)<0.05 else 'FAIL',f'{d60[1]:.3f}s -> {d120[1]:.3f}s')
        R(G,'ANIM-003','Wheel period follows wheel RPM (30 -> 60 RPM halves it, below the cap)','PASS' if abs(d60[2]/d120[2]-2)<0.05 else 'FAIL',f'{d60[2]:.3f}s -> {d120[2]:.3f}s')
        R(G,'ANIM-002','Chain animation proportionality holds at all cadences (no cap)','PARTIAL' if abs(c110-c120)<1e-9 else 'PASS',f'period floors at 0.05 s: cadence 110 -> {c110}s, 120 -> {c120}s. At 34T the cap starts near 106 RPM, at 50T near 72 RPM. Spec ANIM-003 allows a visual cap for the wheel only.')
        # coasting / stopped static (ANIM-009)
        pg.click('#toggleDrive'); pg.wait_for_timeout(200); setv(pg,'#desiredSpeed','0')
        st=pg.evaluate("['.crank-spin','.chain-flow','.wheel-spin'].map(s=>getComputedStyle(document.querySelector('#diagram '+s)).animationName)")
        R(G,'ANIM-001/GUIDE-004','Stopped: crank, chain and wheel are static','PASS' if all(x=='none' for x in st) else 'FAIL',st)
        pg.goto(URL); pg.wait_for_timeout(300); pg.locator('#frontGears button',has_text='50T').first.click(); pg.locator('#rearGears button',has_text=re.compile(r'^11T$')).first.click(); pg.click('#toggleDrive'); pg.wait_for_timeout(200); setv(pg,'#grade','-10'); setv(pg,'#cadence','105'); pg.wait_for_timeout(200)
        co=pg.evaluate("['.crank-spin','.chain-flow','.wheel-spin'].map(s=>getComputedStyle(document.querySelector('#diagram '+s)).animationName)")
        R(G,'ANIM-009','Coasting: crank and chain static, wheel motion allowed','PASS' if co[0]=='none' and co[1]=='none' else 'FAIL',co)
        # selection non-color (ANIM-007)
        sel=pg.evaluate("(()=>{const s=document.querySelector('#rearGears button[aria-pressed=true]'),u=document.querySelector('#rearGears button[aria-pressed=false]');const a=getComputedStyle(s),b=getComputedStyle(u);return {sel:[a.borderTopWidth,a.fontWeight],unsel:[b.borderTopWidth,b.fontWeight]}})()")
        R(G,'ANIM-007/A11Y-004','Selected gear differs by border width and weight, not color alone','PASS' if sel['sel']!=sel['unsel'] else 'FAIL',sel)
        b.close()
    sec('motion',motion)

    # ---------------- slider pointer step ----------------
    def slider():
        G='startup'
        b,pg=open_page(p,w=1280,h=900)
        box=pg.locator('#rideSlider').bounding_box(); vals=[]
        for f in (0.137,0.311,0.529,0.763,0.911):
            pg.mouse.click(box['x']+box['width']*f,box['y']+box['height']/2); pg.wait_for_timeout(120); vals.append(float(V(pg,'#rideSlider')))
        off=[v for v in vals if abs(v*2-round(v*2))>1e-9]
        R(G,'RIDE-007','Slider pointer input snaps to 0.5 mph steps','PASS' if not off else 'FAIL',f'values after clicking at 5 positions: {vals}')
        b.close()
    sec('slider',slider)

    # ---------------- static: markup safety, hover, headers ----------------
    import subprocess
    app=open(REPO+'/public/app/gearing/app.js',encoding='utf-8').read()
    i0=app.index('function diagramSVG'); j0=app.index('\n}\n',i0); exprs=sorted(set(re.findall(r'\$\{([^}]+)\}',app[i0:j0])))
    uses=[m.start() for m in re.finditer(r'\.innerHTML\s*=',app)]
    only_diagram=all('diagramSVG(' in app[u:u+120] for u in uses)
    R('security','SEC-012','Only two innerHTML writes, both of diagramSVG() output built from validated integers and constants (no user text)','PASS' if only_diagram and len(uses)==2 else 'FAIL',f'{len(uses)} writes; interpolated expressions: {exprs}')
    css=open(REPO+'/public/app/gearing/app.css',encoding='utf-8').read()
    hov=re.findall(r'[^{}]*:hover[^{}]*\{[^}]*\}',css)
    R('responsive','RESP-003','Hover rules affect styling only (no content or recovery depends on hover)','PASS' if all(not re.search(r'display\s*:|visibility\s*:|opacity\s*:\s*0',h) for h in hov) else 'FAIL',f'{len(hov)} :hover rules')
    html=open(REPO+'/public/app/gearing/index.html',encoding='utf-8').read()
    R('security','SEC-013/SEC-001','No third-party scripts, no network access, no storage in the app page (meta CSP: connect-src none)','PASS' if "connect-src 'none'" in html and not re.search(r'<script[^>]+src="https?:',html) else 'FAIL')
    b,pg=open_page(p); resp=pg.goto(URL); H={k.lower():v for k,v in resp.headers.items()}
    need=['content-security-policy','x-content-type-options','x-frame-options','referrer-policy','strict-transport-security','permissions-policy']
    missing=[n for n in need if n not in H]
    R('security','SEC-015','Response carries CSP (frame-ancestors none), nosniff, X-Frame-Options, Referrer-Policy, HSTS, Permissions-Policy (local server applying public/_headers)','PASS' if not missing and "frame-ancestors 'none'" in H.get('content-security-policy','') else 'FAIL',f'missing: {missing}. Confirm on the deployed site with curl -I.')
    pg.wait_for_timeout(300); pg.reload(); pg.wait_for_timeout(500)
    R('security','SEC-015','App runs with no CSP violations or console errors under the real headers','PASS' if not pg._errs else 'FAIL',pg._errs[:3])
    for path in ('/','/privacy.html','/terms.html'):
        b2,pg2=open_page(p,url=BASE+path); title=pg2.title()
        R('security','SEC-015',f'{path} loads under the real headers with no console errors (title: {title})','PASS' if not pg2._errs and title else 'FAIL',pg2._errs[:3]); b2.close()
    b.close()
