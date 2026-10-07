from rec import *
import json, math, re
def pick(pg,which,teeth): pg.locator(f'#{which}Gears button',has_text=re.compile(rf'^{teeth}T$')).first.click(); pg.wait_for_timeout(200)
def nav(pg,mode): pg.click(f'nav button[data-mode="{mode}"]'); pg.wait_for_timeout(350)
def sec(name,fn):
    try: fn()
    except Exception as e: R(name,'PROBE-ERROR',f'probe aborted: {type(e).__name__}','ERROR',str(e).splitlines()[0][:220])
def rows(pg,tb): return pg.evaluate(f"[...document.querySelectorAll('{tb} tr')].map(r=>[...r.children].map(c=>c.textContent.trim()))")
def mm(txt): m=re.search(r'circumference (\d+) mm',txt); return int(m.group(1))/1000
def teeth(txt): m=re.search(r'(\d+)\s*×\s*(\d+)',txt); return int(m.group(1)),int(m.group(2))
with sync_playwright() as p:
    b,pg=open_page(p)
    def compare():
        G='compare'
        nav(pg,'compare'); body=pg.inner_text('#compare')
        R(G,'FUNC-014/AT-034','Cards labeled "Current Setup" and "Comparison Setup"; no Swap or Open A/B','PASS' if 'Current Setup' in body and 'Comparison Setup' in body and not re.search(r'\bSwap\b|Open A/B',pg.inner_text('body')) else 'FAIL')
        sel=pg.evaluate("[...document.querySelectorAll('#compare select')].filter(s=>/compareGear/.test(s.id))")
        n=pg.locator('#compare select[id^=compareGear]').count()
        R(G,'FUNC-001/AT-037','One "Selected gear" dropdown per card (two total), no separate duplicate selectors','PASS' if n==2 and pg.evaluate("[...document.querySelectorAll('#compare label')].filter(l=>l.textContent.trim()==='Selected gear').length")==2 else 'FAIL',f'{n} selects')
        R(G,'FUNC-014','Edit buttons identify which setup is edited','PASS' if pg.get_attribute('#editA','aria-label')=='Edit Current Setup' and pg.get_attribute('#editB','aria-label')=='Edit Comparison Setup' else 'FAIL')
        r1=[r[0] for r in rows(pg,'#scenarioBody')]
        R(G,'CMP-S01','Selected Gears Compared rows: ratio, distance, speed, cadence, estimated power','PASS' if len(r1)==5 and re.search('ratio',r1[0],re.I) and re.search('distance',r1[1],re.I) and re.search('speed',r1[2],re.I) and re.search('cadence',r1[3],re.I) and re.search('power',r1[4],re.I) else 'FAIL',r1)
        r2=[r[0] for r in rows(pg,'#compareBody')]
        R(G,'CMP-D01..04','Full Setups Compared has the four required rows','PASS' if len(r2)==4 and 'owest distance' in r2[0] and 'ighest distance' in r2[1] and 'ange' in r2[2] and 'owest gear ratio' in r2[3] else 'FAIL',r2)
        R(G,'CMP-S02','"View all gears compared" collapsed initially; table region keyboard-focusable','PASS' if not pg.evaluate("document.getElementById('allCompared').open") and pg.get_attribute('.combined-scroll','tabindex')=='0' else 'FAIL')
        pg.evaluate("document.getElementById('allCompared').open=true"); pg.wait_for_timeout(150)
        crow=rows(pg,'#combinedBody'); dash=sum(1 for r in crow for c in r if c in('—','–','-'))
        R(G,'CMP-S02/AT-035','2x12 vs 1x12: all combinations listed, dashes where counts differ','PASS' if len(crow)==24 and dash>0 else 'FAIL',f'{len(crow)} rows, {dash} dash cells')
        sel_html=pg.evaluate("(()=>{const r=[...document.querySelectorAll('#combinedBody tr')].find(r=>/select|current|✓|●|aria-current/i.test(r.innerHTML)); return r?r.innerHTML.slice(0,400):null})()")
        R(G,'CMP-S02/A11Y-004','Selected combination marked with text, not color alone','PASS' if sel_html and re.search(r'Selected|✓|●',sel_html) else 'FAIL',(sel_html or 'no selected-row marker found')[:240])
        # MATCH-001 independent check
        pg.evaluate("document.getElementById('allCompared').open=false")
        nav(pg,'understanding'); A=teeth(T(pg,'#selected')); nav(pg,'compare')
        CA=mm(T(pg,'#setupADetail')); CB=mm(T(pg,'#setupBDetail'))
        devA=CA*A[0]/A[1]
        opts=pg.evaluate("[...document.querySelectorAll('#compareGearB option')].map(o=>o.textContent)")
        best=min(abs(CB*teeth(o)[0]/teeth(o)[1]-devA) for o in opts)
        chosen=teeth(pg.evaluate("document.querySelector('#compareGearB option:checked').textContent"))
        gotd=abs(CB*chosen[0]/chosen[1]-devA)
        R(G,'MATCH-001/AT-038','Default comparison gear is the closest development (independent brute force)','PASS' if abs(gotd-best)<1e-6 else 'FAIL',f'current {A} -> comparison {chosen}; |dev diff| {gotd:.6f} vs best {best:.6f}')
        badge=pg.is_visible('#matchBadge')
        R(G,'MATCH-002','Auto-match shows "Closest match to your current gear"','PASS' if badge and 'Closest match to your current gear' in T(pg,'#matchBadge') else 'FAIL',T(pg,'#matchBadge'))
        # manual choice clears badge, selection retained; rematch restores
        vals=pg.evaluate("[...document.querySelectorAll('#compareGearB option')].map(o=>o.value)")
        cur=pg.input_value('#compareGearB'); other=[v for v in vals if v!=cur][3]
        pg.select_option('#compareGearB',other); pg.wait_for_timeout(250)
        R(G,'MATCH-002','Manual comparison choice clears the automatic annotation, keeps the manual selection','PASS' if not pg.is_visible('#matchBadge') and pg.input_value('#compareGearB')==other else 'FAIL')
        nav(pg,'understanding'); setv(pg,'#grade','5'); nav(pg,'compare')
        R(G,'AT-039/STATE-012','Changing ride conditions preserves a manual comparison selection (no stale badge)','PASS' if pg.input_value('#compareGearB')==other and not pg.is_visible('#matchBadge') else 'FAIL')
        pg.click('#matchCurrent'); pg.wait_for_timeout(250)
        chosen2=teeth(pg.evaluate("document.querySelector('#compareGearB option:checked').textContent"))
        R(G,'MATCH-002','"Match current gear" rematches explicitly and restores the badge','PASS' if pg.is_visible('#matchBadge') and chosen2==chosen else 'FAIL',f'{chosen2}')
        # shift current gear: stale badge removed or selection unchanged
        nav(pg,'understanding'); pick(pg,'rear',34); pick(pg,'front',34); nav(pg,'compare')
        sameB=teeth(pg.evaluate("document.querySelector('#compareGearB option:checked').textContent"))==chosen2
        R(G,'AT-039/MATCH-002','Changing the current gear never moves the comparison gear automatically','PASS' if sameB else 'FAIL')
        # STATE-012: Current Setup shared across screens
        choose(pg,'#setupA','gravel_2x'); nav(pg,'understanding')
        R(G,'STATE-012/AT-033','Changing Current Setup in Compare updates Understanding Gears','PASS' if 'Gravel · 2×' in pg.locator('#preset option:checked').inner_text() else 'FAIL',pg.locator('#preset option:checked').inner_text())
        nav(pg,'compare'); Bsel=pg.locator('#setupB option:checked').inner_text()
        R(G,'STATE-012','Comparison Setup stays independent when Current Setup changes','PASS' if 'Mountain' in Bsel else 'FAIL',Bsel)
        # MATCH-003 copy once
        pg.click('#copyCurrent'); pg.wait_for_timeout(300)
        copied=T(pg,'#setupBDetail')==T(pg,'#setupADetail')
        choose(pg,'#setupA','road_current_5034'); 
        R(G,'MATCH-003','"Start from Current Setup" copies once into an independent Comparison Setup','PASS' if copied and T(pg,'#setupBDetail')!=T(pg,'#setupADetail') else 'FAIL')
        # shared independent value across both setups (AT-050)
        nav(pg,'understanding'); 
        sp=[r for r in rows(pg,'#scenarioBody')]
        nav(pg,'compare'); rr=rows(pg,'#scenarioBody'); speedrow=[r for r in rr if re.search('speed',r[0],re.I)][0]
        R(G,'AT-050/FUNC-015','SPEED mode: both setups share the same speed in the comparison table','PASS' if speedrow[1]==speedrow[2] else 'FAIL',speedrow)
        nav(pg,'understanding'); pg.click('#toggleDrive'); pg.wait_for_timeout(250); gearB0=pg.evaluate("document.querySelector('#compareGearB option:checked').textContent")
        nav(pg,'compare'); rr=rows(pg,'#scenarioBody'); cadrow=[r for r in rr if re.search('cadence',r[0],re.I)][0]; gearB1=pg.evaluate("document.querySelector('#compareGearB option:checked').textContent")
        R(G,'AT-050','CADENCE mode: both setups share the entered cadence; comparison gear not rematched','PASS' if cadrow[1]==cadrow[2] and gearB0==gearB1 else 'FAIL',f'{cadrow}; gear {gearB0!r} -> {gearB1!r}')
    sec('compare',compare)

    # ---------- Reset keeps comparison ----------
    def reset():
        G='reset'
        pg.goto(URL); pg.wait_for_timeout(300); nav(pg,'compare'); choose(pg,'#setupB','gravel_2x'); 
        vals=pg.evaluate("[...document.querySelectorAll('#compareGearB option')].map(o=>o.value)"); pg.select_option('#compareGearB',vals[5]); pg.wait_for_timeout(200)
        before=(pg.locator('#setupB option:checked').inner_text(),pg.evaluate("document.querySelector('#compareGearB option:checked').textContent"))
        nav(pg,'understanding'); choose(pg,'#preset','mtb_51'); setv(pg,'#desiredSpeed','22'); setv(pg,'#grade','5'); setv(pg,'#rider','200'); pg.select_option('#units','metric'); pg.wait_for_timeout(200)
        pg.click('#reset'); pg.wait_for_timeout(400)
        ok=('Road · 2×12' in pg.locator('#preset option:checked').inner_text() and V(pg,'#desiredSpeed')=='24.1' and V(pg,'#grade')=='0' and V(pg,'#rider')=='79.4' and 'Gear 12 · 34 × 15' in T(pg,'#selected') and pg.input_value('#units')=='metric')
        R(G,'FUNC-010','Reset restores default setup, SPEED 15 mph, grade, weights; keeps units','PASS' if ok else 'FAIL',f"{pg.locator('#preset option:checked').inner_text()}; speed {V(pg,'#desiredSpeed')}; {T(pg,'#selected')}; units {pg.input_value('#units')}")
        nav(pg,'compare'); after=(pg.locator('#setupB option:checked').inner_text(),pg.evaluate("document.querySelector('#compareGearB option:checked').textContent"))
        R(G,'FUNC-010','Reset preserves the independent Comparison Setup and its selected tooth pair','PASS' if before==after else 'FAIL',f'{before} -> {after}')
    sec('reset',reset)

    # ---------- Climb ----------
    def climb():
        G='climb'
        pg.goto(URL); pg.wait_for_timeout(300); nav(pg,'understanding'); setv(pg,'#rider','190'); nav(pg,'climb')
        R(G,'RIDE-005/006','Defaults: 180 W and 75 RPM','PASS' if V(pg,'#climbPower')=='180' and V(pg,'#climbCadence')=='75' else 'FAIL',(V(pg,'#climbPower'),V(pg,'#climbCadence'),V(pg,'#climbGrade')))
        R(G,'INPUT-002','Power label wording and "example, not an estimate of capability" hint','PASS' if 'Power you want to use on a sustained climb' in T(pg,'label[for=climbPower]') and '180 W is an example' in pg.inner_text('#climb') else 'FAIL')
        def grade_run(g):
            setv(pg,'#climbGrade',str(g)); sp=T(pg,'#climbSpeed'); dv=T(pg,'#climbDevelopment'); tb=rows(pg,'#climbBody'); return sp,dv,tb
        sp,dv,tb=grade_run(8)
        mrow=[r for r in tb if 'Front 32' in r[0] and 'Rear 10–51' in r[0]]
        R(G,'I1/AT-015','8%: 4.8 mph; Mountain 1x12 meets target','PASS' if sp.startswith('4.8') and mrow and 'Meets' in mrow[0][-1] else 'FAIL',f'{sp}; {dv}; mountain row {mrow[0] if mrow else None}')
        base=[r for r in tb if re.match(r'(Road · 2×12 · Front 50/34 · Rear 11–34|Gravel · 2×10|Gravel · 1×11 · Front 40)',r[0])]
        R(G,'I1','8%: Road 2x12, Gravel 2x10 and Gravel 1x11 baselines do not match','PASS' if base and all('Meets' not in r[-1] for r in base) else 'FAIL',[ (r[0][:30],r[-1]) for r in base])
        sp,dv,tb=grade_run(10)
        mrow=[r for r in tb if 'Front 32' in r[0] and 'Rear 10–51' in r[0]][0]
        cad=re.search(r'(\d+)',mrow[3]); 
        R(G,'I2/AT-015','10%: 3.9 mph; Mountain does not match; implied lowest-gear cadence about 72 RPM','PASS' if sp.startswith('3.9') and 'Meets' not in mrow[-1] and cad and abs(int(cad.group(1))-72)<=1 else 'FAIL',f'{sp}; {dv}; {mrow}')
        R(G,'AT-018/SOLVER-002','Nonmatch wording does not say the climb is impossible','PASS' if re.search(r'Lower cadence needed',mrow[-1]) and 'impossible' not in pg.inner_text('#climb').lower().replace('does not mean the climb is impossible','') else 'FAIL',mrow[-1])
        for g,exp in ((12,'3.3'),(15,'2.7')):
            sp,dv,tb=grade_run(g); R(G,f'I{3 if g==12 else 4}','%d%%: solved speed %s mph'%(g,exp),'PASS' if sp.startswith(exp) else 'FAIL',f'{sp}; {dv}')
        # validation
        for fid,bad in (('climbGrade','21'),('climbPower','49'),('climbPower','501'),('climbCadence','59'),('climbCadence','91')):
            setv(pg,'#'+fid,bad); e=T(pg,'#climbError'); 
            R(G,'FUNC-013/RIDE-005/006',f'{fid}={bad} rejected with a message','PASS' if e not in('','<none>') else 'FAIL',e)
            setv(pg,'#climbGrade','8'); setv(pg,'#climbPower','180'); setv(pg,'#climbCadence','75')
        # shared grade / state preservation
        setv(pg,'#climbGrade','8'); nav(pg,'understanding')
        R(G,'STATE-004','Climb grade is the shared road grade (Understanding shows 8)','PASS' if V(pg,'#grade')=='8' else 'FAIL',V(pg,'#grade'))
        R(G,'AT-031/FUNC-013','Visiting Climb preserves ordinary speed state','PASS' if V(pg,'#desiredSpeed')=='15.0' else 'FAIL',V(pg,'#desiredSpeed'))
        setv(pg,'#grade','-3'); nav(pg,'climb')
        vis=pg.is_visible('#climbResult'); err=T(pg,'#climbError')
        R(G,'AT-031/FUNC-013','Negative shared grade: no inverse result, prompt for 0-20%','PASS' if not vis and re.search(r'0.*20',err) else 'FAIL',f'result visible={vis}; "{err}"')
        nav(pg,'understanding')
        R(G,'FUNC-013','Negative grade is not silently reset','PASS' if V(pg,'#grade') in('-3','-3.0') else 'FAIL',V(pg,'#grade'))
    sec('climb',climb)

    # ---------- chooser / identification ----------
    def chooser():
        G='setup-id'
        pg.goto(URL); pg.wait_for_timeout(300); pg.click('#findSetup'); pg.wait_for_timeout(300)
        t=pg.locator('#setupChooser').inner_text()
        R(G,'SETUP-002','Chooser offers "I know my gearing" and "I\'m exploring options"','PASS' if 'I know my gearing' in t and 'exploring options' in t else 'FAIL')
        pg.click('#knowGearing'); pg.wait_for_timeout(250); pg.evaluate("document.querySelectorAll('#setupChooser details').forEach(d=>d.open=true)"); t2=pg.locator('#setupChooser').inner_text()
        R(G,'SETUP-002/AT-042','"I know my gearing" filters by front chainrings, rear count, cassette endpoints, with manufacturer-field help (Crank/Crankset/Chainrings; Cassette/Rear Cogs)','PASS' if all(k in t2 for k in ('Crank','Chainrings','Cassette','Rear Cogs')) else 'FAIL',re.sub(r'\s+',' ',t2)[:350])
        pg.fill('#filterFront','46,30'); pg.wait_for_timeout(250)
        opts=pg.evaluate("[...document.querySelectorAll('#chooserResults option')].map(o=>o.textContent)")
        R(G,'SETUP-002','Typing front chainrings 46,30 filters the example list','PASS' if opts and all(('46/30' in o or '30' in o) for o in opts) else 'FAIL',opts[:4])
        pg.keyboard.press('Escape'); pg.wait_for_timeout(250)
        pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
        txt=T(pg,'#setupDetails')+' '+pg.inner_text('.advanced')
        R(G,'SETUP-001/003','Details show Front/Rear teeth, tire (ISO), estimated circumference, and "Representative sequence; confirm your components."','PASS' if all(k in txt for k in ('Front:','Rear:','ISO','estimated circumference','Representative sequence')) else 'FAIL',T(pg,'#setupDetails')[:240])
        R(G,'SETUP-001','Explains "2×10" and "T" notation','PASS' if '2×10 means two front chainrings and ten rear sprockets' in txt and 'T abbreviates teeth' in txt else 'FAIL')
        labels=pg.evaluate("[...document.querySelectorAll('#preset option')].map(o=>o.textContent).filter(t=>!/Custom/.test(t))")
        R(G,'SETUP-001','Every preset label follows "Category · NxM · Front ... · Rear ..."','PASS' if all(re.match(r'^[A-Za-z]+ · \d×\d+ · Front [\d/]+ · Rear \d+–\d+$',l) for l in labels) else 'FAIL',f'{len(labels)} labels; sample {labels[:2]}')
    sec('setup-id',chooser)
    R('console','ERR-006','Console/page errors during part 3b','PASS' if not pg._errs else 'FAIL',pg._errs[:3])
    b.close()
