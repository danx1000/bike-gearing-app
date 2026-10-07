from rec import *
import re
def nav(pg,mode): pg.click(f'nav button[data-mode="{mode}"]'); pg.wait_for_timeout(300)
with sync_playwright() as p:
    b,pg=open_page(p)
    pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    results=[]
    def sweep(fid,err_id=None,label=None):
        err_id=err_id or fid+'Error'
        setv(pg,'#'+fid,'-9999'); err=T(pg,'#'+err_id); nums=re.findall(r'-?\d+(?:\.\d+)?(?:e-?\d+)?',err)
        if len(nums)<2: results.append((label or fid,'no bounds quoted',err)); return
        lo,hi=nums[0],nums[1]; out=[]
        for tag,val in (('min',lo),('max',hi)):
            setv(pg,'#'+fid,val); e=T(pg,'#'+err_id)
            if e not in ('','<none>'): out.append(f'{tag} {val} rejected')
        results.append((label or fid,'bounds '+lo+' to '+hi,'; '.join(out) or 'ok'))
    for unit in ('imperial','metric'):
        pg.select_option('#units',unit); pg.wait_for_timeout(250)
        for fid in ('desiredSpeed','grade','rider','bike','crr','eff','cda','rho'):
            sweep(fid,label=f'{fid} [{unit}]')
        pg.click('#toggleDrive'); pg.wait_for_timeout(200); sweep('cadence',label=f'cadence [{unit}]'); pg.click('#toggleDrive'); pg.wait_for_timeout(200)
        pg.click('#reset'); pg.wait_for_timeout(300); pg.evaluate("document.querySelectorAll('details').forEach(d=>d.open=true)")
    bad=[r for r in results if r[2] not in('ok',)]
    for r in results: print(('  OK   ' if r[2]=='ok' else '  FAIL ')+f'{r[0]:24} {r[1]:42} {r[2]}')
    R('startup','UNIT-002/ERR-003','Typing each quoted bound is accepted: speed, cadence, grade, weights, Crr, efficiency, CdA, density in both unit systems','PASS' if not bad else 'FAIL','; '.join(f'{r[0]}: {r[2]}' for r in bad))

    # exact decimal Metric equivalents of the spec's Imperial bounds
    pg.reload(); pg.wait_for_timeout(300); pg.select_option('#units','metric'); pg.wait_for_timeout(250)
    cases=[('desiredSpeed','96.56064','60 mph maximum'),('rider','36.2873896','80 lb minimum'),('rider','158.7573295','350 lb maximum'),('bike','4.5359237','10 lb minimum'),('bike','36.2873896','80 lb maximum')]
    rej=[]
    for fid,val,note in cases:
        setv(pg,'#'+fid,val)
        if T(pg,'#'+fid+'Error') not in ('','<none>'): rej.append(f'{note} ({val})')
    R('startup','AT-048/UNIT-002','Exact decimal Metric endpoints are accepted (60 mph = 96.56064 km/h, 80 lb = 36.2873896 kg, 10 lb = 4.5359237 kg, ...)','PASS' if not rej else 'FAIL',f'{len(rej)} of {len(cases)} rejected: '+'; '.join(rej)+'. Cause: bounds are computed as floating-point products (e.g. 96.56063999999999) and compared strictly.')
    b.close()
