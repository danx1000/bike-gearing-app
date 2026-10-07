from rec import *
import json, math, re, urllib.parse, traceback
def pick(pg,which,teeth): pg.locator(f'#{which}Gears button',has_text=re.compile(rf'^{teeth}T$')).first.click(); pg.wait_for_timeout(200)
def nav(pg,mode): pg.click(f'nav button[data-mode="{mode}"]'); pg.wait_for_timeout(300)
def openall(pg): pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)"); pg.wait_for_timeout(100)
def sec(name,fn,pg):
    try: fn()
    except Exception as e:
        R(name,'PROBE-ERROR',f'probe aborted: {type(e).__name__}','ERROR',str(e).splitlines()[0][:200])
with sync_playwright() as p:
    b,pg=open_page(p)
    # ================= power context + flags =================
    def power():
        G='power'
        openall(pg)
        pg.check('#targetContext'); pg.wait_for_timeout(250)
        band=T(pg,'#powerBand'); w=T(pg,'#power')
        R(G,'POWER-002/BAND-001','Target enabled: 106 W vs 180 W target shows the "Well below" band, watts still shown','PASS' if 'Well below selected climbing target' in band and w.startswith('106') else 'FAIL',f'{band}; {w}')
        pg.uncheck('#targetContext'); pg.wait_for_timeout(250)
        R(G,'AT-013','Target disabled: band hidden, numeric watts remain','PASS' if T(pg,'#powerBand') in('','<none>') and T(pg,'#power').startswith('106') else 'FAIL',T(pg,'#powerBand'))
        # FLAG-001 (CADENCE only)
        pick(pg,'front',34); pick(pg,'rear',34)
        setv(pg,'#desiredSpeed','6.4'); f_speed=T(pg,'#powerFlag')
        pg.click('#toggleDrive'); pg.wait_for_timeout(200); setv(pg,'#cadence','80'); f_cad=T(pg,'#powerFlag')
        want='At your entered cadence, this gear produces a low road speed. Select a higher gear or increase cadence if you want to go faster.'
        R(G,'AT-014/FLAG-001','V1: low-speed copy appears in CADENCE mode, exact wording','PASS' if f_cad==want else 'FAIL',f_cad)
        R(G,'AT-014/FLAG-001','V1: FLAG-001 absent in SPEED mode','PASS' if f_speed in('','<none>') else 'FAIL',f_speed)
        # FLAG-002 both modes (V4)
        pg.reload(); pg.wait_for_timeout(300); openall(pg); pg.check('#targetContext'); pick(pg,'front',50); pick(pg,'rear',11)
        setv(pg,'#desiredSpeed','32.5'); f2s=T(pg,'#powerFlag'); b2=T(pg,'#powerBand')
        pg.click('#toggleDrive'); pg.wait_for_timeout(200); setv(pg,'#cadence','90'); f2c=T(pg,'#powerFlag')
        R(G,'AT-014/FLAG-002','V4 SPEED: exact target-context copy; BAND-005 text omitted','PASS' if f2s.startswith('Your selected speed requires substantially more estimated power') and b2 in('','<none>') else 'FAIL',f'{f2s[:90]} | band="{b2}"')
        R(G,'AT-014/FLAG-002','V4 CADENCE: mode-specific copy','PASS' if f2c.startswith('The speed produced by this gear at your entered cadence') else 'FAIL',f2c[:100])
        R(G,'AT-014/FLAG-002','V4 power shown numerically (839 W)','PASS' if T(pg,'#power').startswith('839') else 'FAIL',T(pg,'#power'))
        # FLAG-003
        pg.reload(); pg.wait_for_timeout(300); setv(pg,'#grade','4'); setv(pg,'#desiredSpeed','1'); f3s=T(pg,'#powerFlag')
        pg.click('#toggleDrive'); pg.wait_for_timeout(200)
        R(G,'AT-014/FLAG-003','Uphill low power (SPEED): copy addresses the speed input','PASS' if 'Your selected speed gives a low estimated climbing power' in f3s else 'FAIL',f3s[:100])
        # descent / coasting
        pg.reload(); pg.wait_for_timeout(300); pick(pg,'front',50); pick(pg,'rear',11); pg.click('#toggleDrive'); pg.wait_for_timeout(200); setv(pg,'#grade','-10'); setv(pg,'#cadence','90')
        txt=(T(pg,'#pedalingState')+' '+T(pg,'#explainText')+' '+T(pg,'#cadenceMeaning'))
        R(G,'AT-009/V5','V5 (50x11, 90 RPM, -10%): 0 W','PASS' if T(pg,'#power').startswith('0 W') else 'FAIL',T(pg,'#power'))
        R(G,'EXPL-006/GUIDE-004','Moving descent shows the coast/brake explanation','PASS' if re.search(r'coast|brak',txt,re.I) else 'FAIL',txt[:220])
        setv(pg,'#cadence','105')
        R(G,'GUIDE-004','Coasting at 105 RPM: pedaling-cadence warning suppressed','PASS' if pg.evaluate("document.getElementById('cadenceGuidance').hidden") and T(pg,'#power').startswith('0 W') else 'FAIL',f"power {T(pg,'#power')}; guidance hidden={pg.evaluate('document.getElementById(\'cadenceGuidance\').hidden')}")
    sec('power',power,pg)

    # ================= physics / units / density =================
    def physics():
        G='physics'
        pg.goto(URL); pg.wait_for_timeout(300); openall(pg)
        R(G,'AT-019','Expert defaults in Imperial: 0.0765 lb/ft³, 4.31 ft²','PASS' if V(pg,'#rho')=='0.0765' and V(pg,'#cda')=='4.31' else 'FAIL',f"rho={V(pg,'#rho')} cda={V(pg,'#cda')}; labels '{T(pg,'#rhoLabel')}' / '{T(pg,'#cdaLabel')}'")
        pg.select_option('#units','metric'); pg.wait_for_timeout(250)
        R(G,'AT-019','Expert defaults in Metric: 1.225 kg/m³, 0.40 m²','PASS' if V(pg,'#rho')=='1.225' and V(pg,'#cda')=='0.40' else 'FAIL',f"rho={V(pg,'#rho')} cda={V(pg,'#cda')}")
        pg.select_option('#units','imperial'); pg.wait_for_timeout(250)
        base=(T(pg,'#speed'),T(pg,'#cadenceResult'),T(pg,'#ratio'),T(pg,'#power'))
        pg.select_option('#elevation','ft3000'); pg.wait_for_timeout(250)
        after=(T(pg,'#speed'),T(pg,'#cadenceResult'),T(pg,'#ratio'),T(pg,'#power'))
        R(G,'AT-022','3,000 ft preset sets density 0.0700 lb/ft³','PASS' if V(pg,'#rho')=='0.0700' else 'FAIL',V(pg,'#rho'))
        R(G,'AT-023','Density change alters power only (speed, cadence, ratio unchanged)','PASS' if base[:3]==after[:3] and base[3]!=after[3] else 'FAIL',f'{base} -> {after}')
        pg.select_option('#units','metric'); pg.wait_for_timeout(250)
        labels=pg.evaluate("[...document.querySelectorAll('#elevation option')].map(o=>o.textContent)")
        R(G,'INPUT-004','Metric elevation labels preserve physical elevation (914 m) and density 1.121','PASS' if '914 m' in labels and V(pg,'#rho')=='1.121' and pg.input_value('#elevation')=='ft3000' else 'FAIL',f"{labels}; rho={V(pg,'#rho')}; preset={pg.input_value('#elevation')}")
        pg.select_option('#units','imperial'); pg.wait_for_timeout(250)
        setv(pg,'#rho','0.07'); 
        R(G,'INPUT-004','Direct density edit selects Custom density','PASS' if pg.input_value('#elevation')=='custom' else 'FAIL',pg.input_value('#elevation'))
        nav(pg,'compare'); nav(pg,'understanding'); pg.select_option('#units','metric'); pg.wait_for_timeout(250)
        R(G,'AT-024','Custom density persists across screens and units','PASS' if pg.input_value('#elevation')=='custom' else 'FAIL',f"preset={pg.input_value('#elevation')} rho={V(pg,'#rho')}")
        pg.select_option('#units','imperial'); pg.wait_for_timeout(250)
        # expert bound entry (UNIT-002: valid endpoint entry must be possible)
        for fid,lo_bad,unit in (('cda','0.2','ft²'),('rho','0.01','lb/ft³')):
            setv(pg,f'#{fid}',lo_bad); err=T(pg,f'#{fid}Error')
            nums=re.findall(r'-?\d+(?:\.\d+)?',err)
            if len(nums)>=2:
                lo,hi=nums[0],nums[1]
                setv(pg,f'#{fid}',lo); e1=T(pg,f'#{fid}Error'); setv(pg,f'#{fid}',hi); e2=T(pg,f'#{fid}Error')
                ok=(e1 in('','<none>')) and (e2 in('','<none>'))
                R(G,'UNIT-002/AT-026',f'{fid}: both bounds quoted in the error ({lo}, {hi} {unit}) are themselves accepted','PASS' if ok else 'FAIL',f'error="{err}"; typing lower -> "{e1}"; typing upper -> "{e2}"')
            else: R(G,'UNIT-002','bounds not quoted in error','FAIL',err)
        # Reset restores defaults, keeps units
        pg.select_option('#units','metric'); pg.wait_for_timeout(250); pg.click('#reset'); pg.wait_for_timeout(400)
        R(G,'FUNC-010','Reset: sea level + default expert values, units retained (Metric)','PASS' if pg.input_value('#elevation')=='sea' and V(pg,'#rho')=='1.225' and V(pg,'#cda')=='0.40' and pg.input_value('#units')=='metric' else 'FAIL',f"elev={pg.input_value('#elevation')} rho={V(pg,'#rho')} units={pg.input_value('#units')}")
    sec('physics',physics,pg)

    # ================= setup editor =================
    def editor():
        G='editor'
        pg.goto(URL); pg.wait_for_timeout(300)
        pg.click('#editCustom'); pg.wait_for_timeout(300)
        before=T(pg,'#selected')
        pg.fill('#customRear','11,12,13,14,14'); pg.click('#applyCustom'); pg.wait_for_timeout(250)
        e=T(pg,'#customRearError')
        R(G,'AT-010/ERR-002','Duplicate rear teeth rejected, duplicate identified, dialog stays open','PASS' if 'uplicate' in e and pg.evaluate("document.getElementById('customEditor').open") else 'FAIL',e)
        pg.fill('#customRear','11,12,13,14.5,15'); pg.click('#applyCustom'); pg.wait_for_timeout(250)
        R(G,'AT-010/ERR-001','Fractional teeth rejected','PASS' if T(pg,'#customRearError') not in('','<none>') else 'FAIL',T(pg,'#customRearError'))
        pg.fill('#customFront','19,50'); pg.click('#applyCustom'); pg.wait_for_timeout(250)
        R(G,'ERR-001','Front tooth count out of range rejected (field identified)','PASS' if T(pg,'#customFrontError') not in('','<none>') else 'FAIL',T(pg,'#customFrontError'))
        pg.click('#closeCustom'); pg.wait_for_timeout(250)
        R(G,'FUNC-007','Cancel/invalid apply leaves the setup unchanged','PASS' if T(pg,'#selected')==before else 'FAIL',f'{before} -> {T(pg,"#selected")}')
        # valid edit preserves tooth pair when it still exists
        pg.click('#editCustom'); pg.wait_for_timeout(300); pg.fill('#customRear','11,12,13,15,17,19,21'); pg.click('#applyCustom'); pg.wait_for_timeout(350)
        R(G,'FUNC-007','Valid edit keeps the selected tooth pair when it still exists (34x15)','PASS' if '34 × 15' in T(pg,'#selected') else 'FAIL',T(pg,'#selected'))
        # measured circumference then tire change clears it unless confirmed
        pg.click('#editCustom'); pg.wait_for_timeout(300); pg.fill('#measured','2100'); pg.click('#applyCustom'); pg.wait_for_timeout(350); openall(pg)
        det=T(pg,'#setupDetails'); 
        R(G,'SETUP-004/CFG-004','Measured circumference accepted and labeled "measured"','PASS' if 'measured circumference 2100 mm' in det else 'FAIL',det[:200])
        pg.click('#editCustom'); pg.wait_for_timeout(300)
        pg.select_option('#commonTire','40,622'); pg.wait_for_timeout(200)
        pg.click('#applyCustom'); pg.wait_for_timeout(350)
        closed=not pg.evaluate("document.getElementById('customEditor').open"); st=T(pg,'#status'); openall(pg); d1=T(pg,'#setupDetails')
        cleared=('estimated circumference' in d1) and ('measured circumference' not in d1) and '40-622' in d1
        pg.click('#editCustom'); pg.wait_for_timeout(300); pg.fill('#measured','2100'); pg.click('#applyCustom'); pg.wait_for_timeout(350)
        pg.click('#editCustom'); pg.wait_for_timeout(300); pg.select_option('#commonTire','25,622'); pg.check('#confirmMeasured'); pg.click('#applyCustom'); pg.wait_for_timeout(350); openall(pg); d2=T(pg,'#setupDetails')
        kept='measured circumference 2100 mm' in d2 and '25-622' in d2
        R(G,'SETUP-004','Tire change clears a measured override automatically, tells the user, and keeps it only when explicitly confirmed','PASS' if closed and cleared and 'cleared' in st and kept else 'FAIL',f'Apply not blocked={closed}; cleared={cleared}; notice="{st[-100:]}"; confirmed keeps={kept}')
        # missing wheel info (ERR-004)
        pg.click('#editCustom'); pg.wait_for_timeout(300); pg.select_option('#commonTire','custom'); pg.wait_for_timeout(200); pg.fill('#customWidth',''); pg.click('#applyCustom'); pg.wait_for_timeout(300)
        errs=pg.evaluate("[...document.querySelectorAll('#customEditor .error')].map(e=>e.textContent).filter(Boolean)")
        R(G,'ERR-004/ERR-001','Missing wheel width rejected with a field-specific message','PASS' if errs else 'FAIL',errs)
        pg.click('#closeCustom'); pg.wait_for_timeout(250)
        # >60 mph inherited via editor (AT-049)
        pg.reload(); pg.wait_for_timeout(300); pg.click('#editCustom'); pg.wait_for_timeout(300)
        pg.select_option('#frontCount','1'); pg.fill('#customFront','60'); pg.fill('#customRear','9,10,11,12,13'); pg.click('#applyCustom'); pg.wait_for_timeout(350)
        pg.click('#toggleDrive'); pg.wait_for_timeout(200); setv(pg,'#cadence','130'); pick(pg,'rear',9)
        spd=T(pg,'#speed'); pg.click('#toggleDrive'); pg.wait_for_timeout(250)
        R(G,'FUNC-017/AT-049','Speed above 60 mph inherited from CADENCE: shown with notice, not clamped','PASS' if float(spd.split()[0])>60 and 'outside' in T(pg,'#desiredSpeedError').lower() else 'FAIL',f"speed {spd}; input '{V(pg,'#desiredSpeed')}'; {T(pg,'#desiredSpeedError')[:90]}")
        R(G,'DISPLAY-001','Inherited out-of-range speed is displayed at 0.1 mph precision in the input','PASS' if re.fullmatch(r'\d+\.\d',V(pg,'#desiredSpeed')) else 'FAIL',f"input shows '{V(pg,'#desiredSpeed')}'")
    sec('editor',editor,pg)
    R('console','ERR-006','Console/page errors during part 3a','PASS' if not pg._errs else 'FAIL',pg._errs[:3])
    b.close()
