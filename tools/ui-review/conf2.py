from rec import *
import json, urllib.parse, re
G='gears'
def pick(pg,which,teeth):
    pg.locator(f'#{which}Gears button',has_text=re.compile(rf'^{teeth}T$')).first.click(); pg.wait_for_timeout(200)
def state(pg):
    q=urllib.parse.parse_qs(urllib.parse.urlparse(share_json(pg)).query)['state'][0]; return json.loads(q)
with sync_playwright() as p:
    b,pg=open_page(p)
    print('front aria:',pg.locator('#frontGears button').first.get_attribute('aria-label'))
    # ---- AT-001 / selection semantics
    pick(pg,'rear',34); pick(pg,'front',34)
    R(G,'AT-001','Select 34x34: Gear 1, ratio 1.00, both buttons pressed','PASS' if 'Gear 1 ·' in T(pg,'#selected') and T(pg,'#ratio')=='1.00' and pg.locator('#rearGears button[aria-pressed="true"]').inner_text()=='34T' and pg.locator('#frontGears button[aria-pressed="true"]').inner_text()=='34T' else 'FAIL',f"{T(pg,'#selected')}; ratio {T(pg,'#ratio')}")
    # ---- ANIM-004/005/006 geometry across every combination
    pick(pg,'front',34)
    bad4=[];bad5=[];n=12
    exp_cx=lambda ri:417+ri/(n-1)*24
    combos=0
    for ft in (34,50):
        pick(pg,'front',ft)
        for ri,rt in enumerate([11,12,13,14,15,17,19,21,24,28,32,34]):
            pick(pg,'rear',rt); combos+=1
            cx=float(pg.evaluate("document.querySelector('#diagram .derailleur circle:first-of-type').getAttribute('cx')"))
            cy=float(pg.evaluate("document.querySelector('#diagram .derailleur circle:last-of-type').getAttribute('cy')"))
            if abs(cx-exp_cx(ri))>1e-6: bad4.append((ft,rt,cx))
            u=(ft+rt-45)/(84-45); exp=225 if u<1/3 else 242 if u<2/3 else 256
            if cy!=exp: bad5.append((ft,rt,cy,exp))
    R(G,'ANIM-004','Upper derailleur pulley aligns laterally with the selected sprocket (all 24 combos)','PASS' if not bad4 else 'FAIL',f'{combos} combos checked; mismatches {bad4[:3]}')
    R(G,'ANIM-005','Cage take-up follows the three-state u rule (all 24 combos)','PASS' if not bad5 else 'FAIL',f'mismatches {bad5[:3]}')
    has2=pg.evaluate("!!document.querySelector('#diagram svg path[stroke=\"#76869a\"]')")
    choose(pg,'#preset','mtb_51')
    has1=pg.evaluate("!!document.querySelector('#diagram svg path[stroke=\"#76869a\"]')")
    R(G,'ANIM-006','Front derailleur drawn for 2x only','PASS' if has2 and not has1 else 'FAIL',f'2x:{has2} 1x:{has1}')
    fr_hidden = (not pg.locator('#frontSmaller').is_visible()) and (not pg.locator('#frontLarger').is_visible())
    R(G,'AT-005','1x preset: front shift controls hidden; rear shifting works','PASS' if fr_hidden else 'FAIL',f"front group visible={pg.locator('#frontGears').is_visible()}")
    r0=T(pg,'#ratio'); pg.click('#rearLarger'); pg.wait_for_timeout(200)
    R(G,'AT-005','1x preset: rear shift changes results','PASS' if T(pg,'#ratio')!=r0 else 'FAIL',f'{r0} -> {T(pg,"#ratio")}')
    choose(pg,'#preset','road_current_5034')

    # ---- FUNC-002 shifting semantics + endpoints
    pg.reload(); pg.wait_for_timeout(300)
    r0=float(T(pg,'#ratio')); pg.click('#rearLarger'); pg.wait_for_timeout(200); r1=float(T(pg,'#ratio'))
    R(G,'FUNC-002','Larger rear sprocket lowers the ratio','PASS' if r1<r0 else 'FAIL',f'{r0} -> {r1}')
    pg.click('#frontLarger'); pg.wait_for_timeout(200); r2=float(T(pg,'#ratio'))
    R(G,'FUNC-002','Larger front ring raises the ratio','PASS' if r2>r1 else 'FAIL',f'{r1} -> {r2}')
    pick(pg,'front',50); pick(pg,'rear',11)
    R(G,'FUNC-002','Endpoints disabled without wrapping (largest front, smallest rear)','PASS' if pg.locator('#frontLarger').is_disabled() and pg.locator('#rearSmaller').is_disabled() else 'FAIL')
    pick(pg,'front',34); pick(pg,'rear',34)
    R(G,'FUNC-002','Endpoints disabled without wrapping (smallest front, largest rear)','PASS' if pg.locator('#frontSmaller').is_disabled() and pg.locator('#rearLarger').is_disabled() else 'FAIL')

    # ---- GEAR-003 cross-chain advisory, non-blocking
    pick(pg,'front',50); pick(pg,'rear',34)
    adv=T(pg,'#advisory'); dlg=pg.evaluate("[...document.querySelectorAll('dialog')].some(d=>d.open)")
    R(G,'AT-006/GEAR-003','Extreme chainline shows advisory, no modal, selection not blocked','PASS' if adv and not dlg and 'Gear' in T(pg,'#selected') and '50 × 34' in T(pg,'#selected') else 'FAIL',f'advisory="{adv[:140]}"')

    # ---- explanations
    pg.reload(); pg.wait_for_timeout(300)
    pg.click('#rearLarger'); pg.wait_for_timeout(250); why1=T(pg,'#explainText')
    R(G,'EXPL-001','SPEED mode: lower-ratio shift explained (shorter distance, faster pedaling)','PASS' if re.search(r'shorter|less',why1,re.I) and re.search(r'faster|more',why1,re.I) else 'FAIL',why1)
    pg.click('#rearSmaller'); pg.wait_for_timeout(250); pg.click('#rearSmaller'); pg.wait_for_timeout(250); why2=T(pg,'#explainText')
    R(G,'EXPL-002','SPEED mode: higher-ratio shift explained (longer distance, slower pedaling)','PASS' if re.search(r'longer|farther|more',why2,re.I) and re.search(r'slower|lower|less',why2,re.I) else 'FAIL',why2)
    R(G,'EXPL-001/002','Explanation never claims lower gearing reduces total power at fixed speed','PASS' if not re.search(r'less power|lower power|reduc\w+ (the )?power',why1+why2,re.I) else 'FAIL')
    setv(pg,'#desiredSpeed','18'); why3=T(pg,'#explainText')
    R(G,'EXPL-010/AT-043','Exact sentence after a valid desired-speed edit','PASS' if why3=='Cadence and Power changed to reflect the new speed.' else 'FAIL',f'"{why3}"')
    setv(pg,'#grade','6'); why4=T(pg,'#explainText')
    R(G,'EXPL-005','Grade change explained: operating speed unchanged, estimate reflects slope','PASS' if re.search(r'speed.*(same|unchanged)|(same|unchanged).*speed',why4,re.I) and re.search(r'slope|grade',why4,re.I) else 'FAIL',why4)
    setv(pg,'#grade','0')

    # ---- AT-045 / AT-046
    pg.reload(); pg.wait_for_timeout(300)
    pick(pg,'front',34); pick(pg,'rear',28); s28=(T(pg,'#cadenceResult'),T(pg,'#speed'),T(pg,'#power'))
    pick(pg,'rear',34); s34=(T(pg,'#cadenceResult'),T(pg,'#speed'),T(pg,'#power'))
    ratio=int(s34[0].split()[0])/int(s28[0].split()[0])
    R(G,'AT-045','34x28 -> 34x34 at 15 mph: speed and power unchanged, cadence x 34/28','PASS' if s28[1]==s34[1] and s28[2]==s34[2] and abs(ratio-34/28)<0.01 else 'FAIL',f'{s28} -> {s34}; cadence ratio {ratio:.3f}')
    R(G,'AT-045','  why-sentence describes faster pedaling','PASS' if re.search(r'faster|higher|more',T(pg,'#explainText'),re.I) else 'FAIL',T(pg,'#explainText'))
    pg.reload(); pg.wait_for_timeout(300)
    c15=int(T(pg,'#cadenceResult').split()[0]); p15=int(T(pg,'#power').split()[0]); setv(pg,'#desiredSpeed','18'); c18=int(T(pg,'#cadenceResult').split()[0]); p18=int(T(pg,'#power').split()[0])
    R(G,'AT-046','15 -> 18 mph: cadence +20%, power rises','PASS' if abs(c18/c15-1.2)<0.02 and p18>p15 else 'FAIL',f'cadence {c15}->{c18}; power {p15}->{p18}')

    # ---- mode switching
    pg.reload(); pg.wait_for_timeout(300)
    s0=state(pg); sp0=s0['value']; pw0=T(pg,'#power'); spd0=T(pg,'#speed')
    pg.click('#toggleDrive'); pg.wait_for_timeout(250)
    s1=state(pg)
    R(G,'FUNC-015','Switch to cadence: speed and power preserved, cadence carried at full precision','PASS' if T(pg,'#speed')==spd0 and T(pg,'#power')==pw0 and s1['mode']=='cadence' and abs(s1['value']-83.3333)<0.01 and s1['value']!=round(s1['value']) else 'FAIL',f"mode={s1['mode']} value={s1['value']}")
    pg.click('#toggleDrive'); pg.wait_for_timeout(250); s2=state(pg)
    R(G,'FUNC-015/AT-028','Round trip speed -> cadence -> speed: no rounding jump','PASS' if abs(s2['value']-sp0)<1e-12 else 'FAIL',f"{sp0} -> {s2['value']}")
    # inherited out of range: zero speed
    setv(pg,'#desiredSpeed','0'); pg.click('#toggleDrive'); pg.wait_for_timeout(250)
    err=T(pg,'#cadenceError'); sld=pg.evaluate("(()=>{const e=document.getElementById('rideSlider');return [e.min,e.max,e.value]})()")
    R(G,'FUNC-017/AT-049','Zero RPM inherited: shown with inline notice, not clamped','PASS' if 'outside' in err.lower() and V(pg,'#cadence') in ('0','0.0') else 'FAIL',f'cadence input="{V(pg,"#cadence")}", notice="{err}", slider={sld}')
    R(G,'FUNC-017','  slider parked at nearest endpoint with explanatory text','PASS' if float(sld[2])==float(sld[0]) and T(pg,'#sliderNote') not in ('','<none>') else 'FAIL',f"slider value {sld[2]}, note='{T(pg,'#sliderNote')}'")
    setv(pg,'#cadence','80'); 
    R(G,'FUNC-017','  a valid edit clears the notice','PASS' if T(pg,'#cadenceError') in ('','<none>') else 'FAIL',T(pg,'#cadenceError'))
    # cadence > 130 inherited from speed mode
    pg.reload(); pg.wait_for_timeout(300); pick(pg,'front',34); pick(pg,'rear',34)
    pg.click('#toggleDrive'); pg.wait_for_timeout(250)
    R(G,'FUNC-017/AT-049','Cadence above 130 RPM inherited and retained (not clamped)','PASS' if float(V(pg,'#cadence'))>130 and 'outside' in T(pg,'#cadenceError').lower() and not T(pg,'#cadenceResult').startswith('130') else 'FAIL',f"input={V(pg,'#cadence')}; {T(pg,'#cadenceError')[:90]}")
    R(G,'FUNC-015','Returning to the previous direction is allowed','PASS' if (pg.click('#toggleDrive'),pg.wait_for_timeout(250),V(pg,'#desiredSpeed'))[2]=='15.0' else 'FAIL',V(pg,'#desiredSpeed'))

    # ---- cadence guidance at boundaries (CADENCE mode)
    pg.reload(); pg.wait_for_timeout(300); pg.click('#toggleDrive'); pg.wait_for_timeout(200)
    exp={49:'Very slow pedaling.',50:None,100:None,101:'Fast pedaling.',120:'Fast pedaling.',121:'Very high cadence.'}
    for cadv,head in exp.items():
        setv(pg,'#cadence',str(cadv)); hid=pg.evaluate("document.getElementById('cadenceGuidance').hidden"); txt=T(pg,'#cadenceGuidance')
        ok=(hid and head is None) or (not hid and head and txt.startswith(head))
        R(G,'AT-030/CAD-001..004',f'CADENCE mode at {cadv} RPM: '+('no warning' if head is None else head),'PASS' if ok else 'FAIL',txt[:110] if not hid else 'hidden')
    setv(pg,'#cadence','49'); R(G,'GUIDE-003','CADENCE-mode low advice changes the entered cadence','PASS' if 'Increase the entered cadence' in T(pg,'#cadenceGuidance') else 'FAIL',T(pg,'#cadenceGuidance'))
    # SPEED mode endpoints
    pg.reload(); pg.wait_for_timeout(300); pick(pg,'front',34); pick(pg,'rear',34); setv(pg,'#desiredSpeed','1')
    R(G,'GUIDE-002/AT-041','SPEED mode, lowest gear, low cadence: "already in its lowest gear"','PASS' if 'already in its lowest gear' in T(pg,'#cadenceGuidance') else 'FAIL',T(pg,'#cadenceGuidance')[:140])
    pg.reload(); pg.wait_for_timeout(300); pick(pg,'front',50); pick(pg,'rear',11); setv(pg,'#desiredSpeed','60')
    R(G,'GUIDE-002/AT-041','SPEED mode, highest gear, high cadence: "already in its highest gear"','PASS' if 'already in its highest gear' in T(pg,'#cadenceGuidance') else 'FAIL',T(pg,'#cadenceGuidance')[:140])
    pg.reload(); pg.wait_for_timeout(300); pick(pg,'front',50); pick(pg,'rear',11); setv(pg,'#desiredSpeed','6.4')
    R(G,'AT-047/S4','S4 in SPEED mode: low-cadence warning, no FLAG-001 climbing claim','PASS' if 'Very slow pedaling' in T(pg,'#cadenceGuidance') and T(pg,'#powerFlag') in ('','<none>') else 'FAIL',f"{T(pg,'#cadenceResult')}; flag='{T(pg,'#powerFlag')}'")
    R(G,'ERR-006','Console/page errors during part 2','PASS' if not pg._errs else 'FAIL',pg._errs[:3])
    b.close()
