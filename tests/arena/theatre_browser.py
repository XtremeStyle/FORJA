"""Restricted-browser review: same HTML, CSS and JS, imports inlined solely for inspection.
The sandbox blocks page.goto even for intercepted URLs. No production source is modified by the test.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json,sys,os,http.cookiejar,urllib.request,urllib.error
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/os.environ.get('FORJA_ARENA_EVIDENCE','evidence/etapa08/arena');OUT.mkdir(parents=True,exist_ok=True)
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
js+='\nwindow.inspectArena=()=>({game,mode,training,touch,settings,preview});'

BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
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
 page=browser.new_page(viewport={'width':1280,'height':900});page.on('pageerror',lambda e:errors.append(str(e)));load(page,http_client())
 page.wait_for_function('inspectArena().preview?.frames>0');check(page.evaluate('inspectArena().preview.running'),'visible preview animates')
 page.locator('#preview').evaluate("el=>el.style.visibility='hidden'") # visibility alone does not change intersection; display none does.
 page.locator('#preview').evaluate("el=>el.style.display='none'")
 page.wait_for_function('!inspectArena().preview.running');frames=page.evaluate('inspectArena().preview.frames');page.wait_for_timeout(250);check(page.evaluate('inspectArena().preview.frames')==frames,'hidden preview submits no frames')
 page.locator('#preview').evaluate("el=>{el.style.display='';el.style.visibility=''}");page.wait_for_function('inspectArena().preview.running');check(True,'visible preview resumes')
 page.evaluate("document.documentElement.classList.add('reduce-motion')");page.wait_for_function('!inspectArena().preview.running');frames=page.evaluate('inspectArena().preview.frames');page.wait_for_timeout(250);check(page.evaluate('inspectArena().preview.frames')==frames,'reduced-motion preview renders once and idles')
 page.evaluate("document.documentElement.classList.remove('reduce-motion')");page.wait_for_function('inspectArena().preview.running');check(True,'motion setting restores preview')
 page.locator('[data-mode=local]').click();page.locator('#start').click();active(page)
 # Accelerate simulation time in the test only, using real update steps and ordinary P1 inputs.
 page.keyboard.down('w');page.keyboard.down('f');out=page.evaluate("""()=>{const g=inspectArena().game;g.config.sound=false;g.audio.enabled=false;g.config.effects=false;for(let i=0;i<18000&&!g.end;i++)g.update(1/60);return {end:g.end,score:g.score,stats:g.stats,round:g.round}}""");page.keyboard.up('w');page.keyboard.up('f');check(out['end'] and out['round']>=2,'real fixed-step match reaches final result (accelerated test)');check(page.locator('.result-stats [role=row]').count()==4,'symmetric result metrics');check(page.locator('.result-pilot').count()==2,'both pilots displayed');shot(page,'18-resultado.png');check(page.evaluate('inspectArena().game.raf===0'),'result stops main renderer');page.locator('[data-command=highlight]').click();check(page.locator('#replay-canvas').is_visible(),'final result opens recorded replay');page.locator('#replay-range').evaluate("el=>{el.value=String(inspectArena().game.replayBuffer.clip().impactAt||0);el.dispatchEvent(new Event('input'))}");page.wait_for_timeout(200);shot(page,'19-repeticion-cinematica.png');page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(350);check(page.locator('#replay-canvas').bounding_box()['width']<=390,'replay fits mobile viewport');shot(page,'20-mobile-repeticion.png');page.set_viewport_size({'width':1280,'height':900});page.locator('[data-command=back-highlight]').click();check(page.locator('.result-match').is_visible() and page.evaluate('inspectArena().game.end'),'return from replay preserves completed result');page.locator('[data-command=replay]').click();check(page.locator('#battle').is_visible() and page.evaluate('!inspectArena().game.end'),'rematch creates fresh simulation');check(not errors,'no page errors: '+str(errors));browser.close()
