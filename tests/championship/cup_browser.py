"""Restricted-browser review: same HTML, CSS and JS, imports inlined solely for inspection.
The sandbox blocks page.goto even for intercepted URLs. No production source is modified by the test.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json,sys,os,http.cookiejar,urllib.request,urllib.error
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/os.environ.get('FORJA_ARENA_EVIDENCE','evidence/etapa11');OUT.mkdir(parents=True,exist_ok=True)
assets={f'/assets/{f.name}':'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (WEB/'assets').glob('*.svg')}
markup=(WEB/'arena/index.html').read_text();markup=markup.replace('<link rel="stylesheet" href="/assets/scenes.css">','<style>'+(WEB/'assets/scenes.css').read_text()+'</style>');markup=re.sub(r'<link rel="stylesheet"[^>]*>','<style>'+(WEB/'arena/arena.css').read_text()+'</style>',markup);markup=re.sub(r'<script type="module"[^>]*></script>','',markup);markup=re.sub(r'<link rel="icon"[^>]*>','',markup)
for path,url in assets.items():markup=markup.replace(f'src="{path}"',f'src="{url}"')
files=['workshop/catalog.js','legacy/data.js','legacy/render3d.js','legacy/audio.js','legacy/replay.js','legacy/engine.js','arena/input.js','arena/experience.js','arena/replay-view.js','arena/app.js'];code=[]
for name in files:
 s=(WEB/name).read_text();s=re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',s);s=re.sub(r'\bexport\s+','',s)
 # Keep module scope names separate where the two modules independently define clamp.
 if name=='arena/input.js':s=re.sub(r'\bclamp\b','touchClamp',s)
 code.append(s)
js='\n'.join(code).replace('src="/assets/${r.id}.svg"','src="${testAssets[\'/assets/\'+r.id+\'.svg\']}"').replace('`/assets/${m.id}.svg`','testAssets[\'/assets/\'+m.id+\'.svg\']')
js+='\nwindow.inspectArena=()=>({game,mode,training,touch,settings,preview,cup});'

BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8811'
def http_client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def api(client,path,options):
 headers=dict(options.get('headers',{}));method=options.get('method','GET');headers['Origin']=BASE
 try:r=client.open(urllib.request.Request(BASE+path,method=method,headers=headers,data=options.get('body','').encode() if method=='POST' else None),timeout=15)
 except urllib.error.HTTPError as e:r=e
 return {'status':r.status,'body':r.read().decode(),'ok':200<=r.status<300}
def load(page,client):
 page.expose_binding('__arena_api',lambda source,path,options:api(client,path,options))
 page.set_content(markup,wait_until='load');page.evaluate('window.testAssets='+json.dumps(assets));page.evaluate("""() => { let m=new Map(); Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}); }""");page.evaluate("() => {window.fetch=async(path,options={})=>{const r=await window.__arena_api(path,options);return {ok:r.ok,status:r.status,json:async()=>JSON.parse(r.body)}}}");page.add_script_tag(content='(()=>{'+js+'})();');page.wait_for_timeout(650)
def check(q,label):assert q,label;print('PASS | '+label,flush=True)
def shot(page,name):page.screenshot(path=str(OUT/name),timeout=20000,animations='disabled');print('CAPTURE | '+name,flush=True)
def active(page):page.wait_for_function("window.inspectArena().game?.phase==='active' && !document.querySelector('#announcement').textContent",timeout=25000)
def key(page,key,ms=600):page.keyboard.down(key);page.wait_for_timeout(ms);page.keyboard.up(key)

with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);errors=[]
 page=browser.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));load(page,http_client());page.locator('[data-mode=cup]').click()
 check(page.locator('#difficulty').is_disabled() and page.locator('#arena-select').is_disabled(),'cup fixes progressive difficulty and arena');check(page.locator('#cup-plan').is_visible(),'cup shows stage sequence');shot(page,'06-copa-hangar.png');page.locator('#start').click();active(page)
 check(page.evaluate("inspectArena().cup.status==='playing'&&inspectArena().game.config.difficulty==='easy'&&inspectArena().game.config.mode==='solo'"),'first cup stage uses ordinary AI game');shot(page,'07-copa-combate.png')
 # Deterministic round-outcome fixtures through actual Game finishRound/update callbacks.
 # This tests cup state transitions, not proof of a human winning the match.
 def outcome(winner):
  page.evaluate("""winner=>{const g=inspectArena().game;g.config.sound=false;g.audio.enabled=false;for(let i=0;i<(winner<0?3:2);i++){g.finishRound(winner);g.phaseTime=0;g.update(1/60)}}""",winner)
  page.wait_for_function("document.querySelector('#modal').dataset.kind==='result'")
 outcome(0);check(page.locator('[data-cup-status=won]').is_visible() and page.evaluate('inspectArena().cup.wins===1'),'win advances cup only once');shot(page,'08-copa-resultado.png');page.locator('[data-command=cup-next]').click();active(page);check(page.evaluate("inspectArena().cup.index===1&&inspectArena().game.config.difficulty==='normal'"),'semifinal loads normal AI')
 outcome(-1);check(page.locator('[data-cup-status=draw]').is_visible(),'draw offers retry');page.locator('[data-command=cup-next]').click();active(page);check(page.evaluate('inspectArena().cup.index===1&&inspectArena().cup.wins===1'),'draw retains stage and wins')
 outcome(0);page.locator('[data-command=cup-next]').click();active(page);check(page.evaluate("inspectArena().cup.index===2&&inspectArena().game.config.difficulty==='hard'"),'final loads hard AI');outcome(0);check(page.locator('[data-cup-status=champion]').is_visible() and page.evaluate('inspectArena().cup.wins===3'),'three wins earn local champion screen');shot(page,'09-copa-campeon.png');page.locator('[data-command=cup-next]').click();active(page);check(page.evaluate('inspectArena().cup.index===0&&inspectArena().cup.wins===0'),'new cup resets state');outcome(1);check(page.locator('[data-cup-status=lost]').is_visible(),'loss ends cup');page.locator('[data-command=hangar]').click();page.locator('[data-mode=local]').click();check(page.evaluate("inspectArena().cup===null&&inspectArena().mode==='local'"),'ordinary local mode independent');check(not errors,'no page errors: '+str(errors));browser.close()
