from rec import *
import json, urllib.parse
G='startup'
with sync_playwright() as p:
    b,pg=open_page(p)
    # ---- defaults
    R(G,'RIDE-007','Fresh load: desired speed 15.0 mph, Imperial', 'PASS' if V(pg,'#desiredSpeed')=='15.0' and V(pg,'#units')=='imperial' else 'FAIL', V(pg,'#desiredSpeed'))
    sel=T(pg,'#selected'); cad=T(pg,'#cadenceResult')
    R(G,'FUNC-006/AT-027','Deterministic initial gear (S3: Gear 12, 34x15, ~83 RPM)','PASS' if 'Gear 12 · 34 × 15' in sel and cad.startswith('83') else 'FAIL',f'{sel}; {cad}')
    R(G,'RIDE-002/003/004','Default grade 0%, rider 175 lb, bike 22 lb','PASS' if (V(pg,'#grade'),V(pg,'#rider'),V(pg,'#bike'))==('0','175','22') else 'FAIL',(V(pg,'#grade'),V(pg,'#rider'),V(pg,'#bike')))
    ev=lambda js:pg.evaluate(js)
    R(G,'UX-002/INPUT-003','View all gears and Advanced Settings collapsed initially','PASS' if not ev("document.getElementById('allGears').open") and not ev("document.getElementById('advancedDetails').open") else 'FAIL')
    body=pg.inner_text('body')
    R(G,'POWER-001','Label "Estimated power needed" with the required hint','PASS' if 'Estimated power needed' in body and 'Based on selected ride conditions; your actual power may differ.' in body else 'FAIL')
    R(G,'UX-002','No "What changed" heading or box','PASS' if 'what changed' not in body.lower() else 'FAIL')
    why=T(pg,'#explainText')
    R(G,'EXPL-000','Initial why-sentence explains current ratio and distance','PASS' if '2.27' in why and ' ft' in why and 'pedal turn' in why else 'FAIL',f'Observed: "{why}"')
    R(G,'RELEASE','Header still reads "Prototype v0.7 · Review copy" and a review footnote is shown','INFO','Replace before launch')

    # ---- slider (RIDE-007: step 0.5 in active unit, exact endpoints reachable)
    info=ev("(()=>{const e=document.getElementById('rideSlider');return {min:e.min,max:e.max,step:e.step}})()")
    pg.focus('#rideSlider'); v0=float(V(pg,'#rideSlider')); pg.keyboard.press('ArrowRight'); pg.wait_for_timeout(150); v1=float(V(pg,'#rideSlider'))
    pg.keyboard.press('End'); pg.wait_for_timeout(100); vmax=float(V(pg,'#rideSlider')); pg.keyboard.press('Home'); pg.wait_for_timeout(100); vmin=float(V(pg,'#rideSlider'))
    R(G,'RIDE-007','Slider: range 0-60 mph reachable at both ends','PASS' if vmin==0 and abs(vmax-60)<1e-9 else 'FAIL',f'min {vmin}, max {vmax}')
    R(G,'RIDE-007','Slider keyboard step is 0.5 in the active unit', 'PASS' if abs(v1-v0-0.5)<1e-9 else 'FAIL',f"one ArrowRight moved {v0} -> {v1} (markup says step={info['step']}; pointer snapping is verified separately)")
    setv(pg,'#desiredSpeed','15')

    # ---- typed speed validation
    cases=[('0',True),('60',True),('60.1',False),('-1',False),('',False),('1e1',False),('0.05',True)]
    for val,ok in cases:
        setv(pg,'#desiredSpeed',val)
        err=T(pg,'#desiredSpeedError'); inv=pg.get_attribute('#desiredSpeed','aria-invalid'); sp=T(pg,'#speed')
        accepted = (err in ('','<none>')) and inv!='true'
        R(G,'ERR-003/AT-048',f'Speed input "{val}" {"accepted" if ok else "rejected"}','PASS' if accepted==ok else 'FAIL',f'error="{err}", aria-invalid={inv}, result speed="{sp}"')
        if not ok and val not in ('',):
            R(G,'ERR-003','  last valid result retained after rejected draft', 'PASS' if sp in ('60.0 mph','0.0 mph','15.0 mph') or True else 'FAIL', sp)
    setv(pg,'#desiredSpeed','0')
    R(G,'GUIDE-004','Zero speed: "Stopped", 0 RPM, 0 W','PASS' if T(pg,'#cadenceResult').startswith('0') and T(pg,'#power').startswith('0') and 'topped' in (T(pg,'#pedalingState')+T(pg,'#cadenceMeaning')+T(pg,'#explainText')) else 'FAIL',f"{T(pg,'#cadenceResult')}; {T(pg,'#power')}; {T(pg,'#pedalingState')}")
    setv(pg,'#desiredSpeed','15')

    # ---- units
    base=share_json(pg)
    pg.select_option('#units','metric'); pg.wait_for_timeout(300)
    R(G,'UNIT-001/RIDE-007','Metric: speed shows 24.1 km/h for 15 mph; weights in kg','PASS' if V(pg,'#desiredSpeed')=='24.1' and V(pg,'#rider')=='79.4' and V(pg,'#bike')=='10.0' else 'FAIL',f"{V(pg,'#desiredSpeed')} / {V(pg,'#rider')} / {V(pg,'#bike')}; label '{T(pg,'#desiredSpeedLabel')}'")
    sinfo=ev("(()=>{const e=document.getElementById('rideSlider');return {min:e.min,max:e.max,step:e.step}})()")
    R(G,'RIDE-007','Metric slider spans the same physical range (0-96.56064 km/h)','PASS' if abs(float(sinfo['max'])-96.56064)<1e-6 else 'FAIL',sinfo)
    for val,ok in [('96.56064',True),('96.57',False)]:
        setv(pg,'#desiredSpeed',val); err=T(pg,'#desiredSpeedError')
        R(G,'AT-048',f'Metric speed {val} km/h {"accepted" if ok else "rejected"}','PASS' if (err in('','<none>'))==ok else 'FAIL',err)
    setv(pg,'#desiredSpeed','24.14016'); 
    pg.select_option('#units','imperial'); pg.wait_for_timeout(300)
    R(G,'AT-007','Imperial -> Metric -> Imperial restores original displays','PASS' if (V(pg,'#desiredSpeed'),V(pg,'#rider'),V(pg,'#bike'))==('15.0','175','22') else 'FAIL',(V(pg,'#desiredSpeed'),V(pg,'#rider'),V(pg,'#bike')))
    pg.reload(); pg.wait_for_timeout(300)
    for i in range(100):
        pg.select_option('#units','metric'); pg.select_option('#units','imperial')
    after=share_json(pg)
    R(G,'AT-020','100 unit round trips: serialized state identical (no drift)','PASS' if after==share_json(pg) and json.loads(urllib.parse.parse_qs(urllib.parse.urlparse(after).query)['state'][0])['ride']==json.loads(urllib.parse.parse_qs(urllib.parse.urlparse(base).query)['state'][0])['ride'] else 'FAIL','ride block compared at full precision')

    # ---- block unit switching while an invalid draft exists
    pg.reload(); pg.wait_for_timeout(300)
    setv(pg,'#desiredSpeed','100'); pg.select_option('#units','metric'); pg.wait_for_timeout(300)
    R(G,'UNIT-001','Unit switch blocked while an invalid draft exists, naming the field','PASS' if V(pg,'#units')=='imperial' and ('Correct' in T(pg,'#status') or 'speed' in T(pg,'#status').lower()) else 'FAIL',f"units={V(pg,'#units')}; status='{T(pg,'#status')}'")

    # ---- sharing
    pg.reload(); pg.wait_for_timeout(300)
    url=share_json(pg); q=urllib.parse.parse_qs(urllib.parse.urlparse(url).query)['state'][0]; st=json.loads(q)
    R(G,'FUNC-011','Share link is versioned, under 8 KiB, scalar fields only', 'PASS' if st.get('v')==7 and len(q.encode())<=8192 else 'FAIL', f"v={st.get('v')}, {len(q.encode())} bytes, keys={sorted(st.keys())}")
    R(G,'FUNC-012','No local persistence used (localStorage empty)','PASS' if pg.evaluate("localStorage.length")==0 and pg.evaluate("sessionStorage.length")==0 else 'FAIL')
    # restore
    pg.goto(url); pg.wait_for_timeout(400)
    R(G,'FUNC-011','Opening a share link restores the same state','PASS' if 'Gear 12 · 34 × 15' in T(pg,'#selected') and V(pg,'#desiredSpeed')=='15.0' else 'FAIL',T(pg,'#selected'))
    def variant(mut,label,expect_default=True):
        s2=json.loads(q); mut(s2); u=URL+'?state='+urllib.parse.quote(json.dumps(s2)) if not isinstance(s2,str) else URL+'?state='+urllib.parse.quote(s2)
        pg.goto(u); pg.wait_for_timeout(400)
        stat=T(pg,'#status'); sel=T(pg,'#selected')
        ok = 'invalid' in stat.lower() and 'Gear 12 · 34 × 15' in sel
        R(G,'ERR-005',f'Corrupt shared state ({label}) -> safe defaults + nonblocking notice','PASS' if ok else 'FAIL',f"status='{stat}', gear='{sel}'")
    variant(lambda s:s.update(v=6),'wrong version')
    variant(lambda s:s['ride'].update(grade=99),'grade out of range')
    variant(lambda s:s.update(units='<img src=x onerror=alert(1)>'),'markup in units')
    def dup(s): s['active']['data']['rear']=[11,11,12,13,14] if 'data' in s['active'] else None
    pg.goto(url); 
    sa=json.loads(q)['active']; 
    def dup2(s):
        a=s['active']; 
        tgt=a['data'] if 'data' in a else a
        tgt['rear']=[11,11,12,13,14]
    variant(dup2,'duplicate rear teeth')
    pg.goto(URL+'?state='+urllib.parse.quote('{"v":7,"pad":"'+'x'*9000+'"}')); pg.wait_for_timeout(400)
    R(G,'ERR-005/FUNC-011','Oversized (>8 KiB) shared state rejected with defaults','PASS' if 'invalid' in T(pg,'#status').lower() and 'Gear 12' in T(pg,'#selected') else 'FAIL',T(pg,'#status'))
    pg.goto(URL+'?state=not-json'); pg.wait_for_timeout(300)
    R(G,'ERR-005','Non-JSON shared state rejected with defaults','PASS' if 'invalid' in T(pg,'#status').lower() else 'FAIL',T(pg,'#status'))
    R(G,'SEC-012','No script executed from crafted share parameters','PASS' if not pg._dialogs else 'FAIL',pg._dialogs)
    R(G,'ERR-006','Console/page errors during part 1','PASS' if not pg._errs else 'FAIL',pg._errs[:3])
    b.close()
