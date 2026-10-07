import json, os
HERE=os.path.dirname(os.path.abspath(__file__))
REPO=os.path.abspath(os.path.join(HERE,'..','..'))
from playwright.sync_api import sync_playwright
F=HERE+'/results.json'
BASE=os.environ.get("BASE","http://127.0.0.1:8123")
URL=BASE+"/app/gearing/"
def R(group,id,title,status,detail=''):
    d=json.load(open(F)) if os.path.exists(F) else []
    d.append(dict(group=group,id=id,title=title,status=status,detail=str(detail)))
    json.dump(d,open(F,'w'),indent=1,ensure_ascii=False)
    print(f"[{status}] {id}: {title}"+(f"  -- {detail}" if detail else ''))
def open_page(p,w=1280,h=900,url=URL,**kw):
    b=p.chromium.launch(); ctx=b.new_context(viewport={"width":w,"height":h},**kw); pg=ctx.new_page(); pg._errs=[]; pg._dialogs=[]
    pg.on("pageerror",lambda e:pg._errs.append("pageerror: "+str(e)))
    pg.on("console",lambda m:pg._errs.append("console."+m.type+": "+m.text) if m.type in("error","warning") else None)
    pg.on("dialog",lambda d:(pg._dialogs.append(d.message),d.dismiss()))
    pg.goto(url); pg.wait_for_timeout(400); return b,pg
def T(pg,sel): 
    l=pg.locator(sel); return (l.first.inner_text().strip().replace("\n"," | ") if l.count() else "<none>")
def V(pg,sel): return pg.locator(sel).first.input_value()
def setv(pg,sel,val):
    pg.fill(sel,val); pg.press(sel,"Tab"); pg.wait_for_timeout(250)
def share_json(pg):
    pg.click('#shareButton'); pg.wait_for_timeout(200)
    v=pg.locator('#shareValue').input_value(); pg.keyboard.press('Escape'); pg.wait_for_timeout(150)
    return v
def choose(pg,sel,key):
    pg.select_option(sel,key); pg.wait_for_timeout(300)
    if pg.locator('#applyChooser').is_visible():
        pg.check('#confirmWheel'); pg.click('#applyChooser'); pg.wait_for_timeout(350)
