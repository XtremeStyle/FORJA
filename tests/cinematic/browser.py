"""Restricted-browser review: same HTML, CSS and JS, imports inlined solely for inspection.
The sandbox blocks page.goto even for intercepted URLs. No production source is modified by the test.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json,sys,os,http.cookiejar,urllib.request,urllib.error
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/os.environ.get('FORJA_ARENA_EVIDENCE','evidence/etapa12');OUT.mkdir(parents=True,exist_ok=True)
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
js+='\nwindow.inspectArena=()=>({game,mode,training,touch,settings,preview,broadcast,narrator});'

BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
def http_client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def api(client,path,options):
 headers=dict(options.get('headers',{}));method=options.get('method','GET');headers['Origin']=BASE
 try:r=client.open(urllib.request.Request(BASE+path,method=method,headers=headers,data=options.get('body','').encode() if method=='POST' else None),timeout=15)
 except urllib.error.HTTPError as e:r=e
 return {'status':r.status,'body':r.read().decode(),'ok':200<=r.status<300}
def load(page,client):
 page.expose_binding('__arena_api',lambda source,path,options:api(client,path,options))
 page.set_content(markup,wait_until='load');page.evaluate('window.testAssets='+json.dumps(assets));page.evaluate("""() => { let m=new Map(); Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}); }""");page.evaluate("() => {window.fetch=async(path,options={})=>{const r=await window.__arena_api(path,options);return {ok:r.ok,status:r.status,json:async()=>JSON.parse(r.body)}}}");page.evaluate("""()=>{window.voiceEvents=[];let current=null;Object.defineProperty(window,'speechSynthesis',{value:{speaking:false,pending:false,cancel(){if(current){current.onend?.();current=null}this.speaking=false;voiceEvents.push('cancel')},speak(u){current=u;this.speaking=true;voiceEvents.push(u.text);u.onstart?.()},finish(){if(current){current.onend?.();current=null}this.speaking=false}}});Object.defineProperty(window,'SpeechSynthesisUtterance',{value:class{constructor(text){this.text=text}}});}""");page.add_script_tag(content='(()=>{'+js+'})();');page.wait_for_timeout(650)
def check(q,label):assert q,label;print('PASS | '+label,flush=True)
def shot(page,name):page.screenshot(path=str(OUT/name),timeout=20000,animations='disabled');print('CAPTURE | '+name,flush=True)
def active(page):page.wait_for_function("window.inspectArena().game?.phase==='active' && !document.querySelector('#announcement').textContent",timeout=25000)
def key(page,key,ms=600):page.keyboard.down(key);page.wait_for_timeout(ms);page.keyboard.up(key)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);errors=[]
 page=browser.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));load(page,http_client())
 check(page.evaluate("typeof document.startViewTransition==='function'"),'browser supports native View Transition API');check(page.evaluate("Array.from(document.styleSheets).some(s=>Array.from(s.cssRules).some(r=>r.cssText.includes('navigation: auto')))"),'shared page transition CSS installed')
 page.locator('#settings').click();check(page.locator('[data-setting=captions]').is_checked(),'subtitles enabled by default');check(page.locator('[data-setting=humor]').is_checked(),'humor can be configured');page.locator('[data-setting=voice]').check();shot(page,'01-ajustes.png');page.locator('[data-command=resume]').click()
 page.locator('#quick-practice').click();check('ATLAS' in page.locator('#broadcast-line').inner_text(),'actual round event creates contextual subtitles');shot(page,'02-presentacion.png');active(page);check('Práctica en marcha' in page.locator('#broadcast-line').inner_text(),'real countdown releases gameplay and subtitles change');check(page.evaluate('inspectArena().game.audio.narrating'),'speech start ducks music');page.evaluate('speechSynthesis.finish()');check(not page.evaluate('inspectArena().game.audio.narrating'),'speech end restores music');shot(page,'03-cabina.png')
 key(page,'w',900);key(page,'f',1900);page.keyboard.down('f');page.keyboard.down('w');page.wait_for_function('inspectArena().game.stats[0].hits>0',timeout=16000);page.keyboard.up('w');page.keyboard.up('f');check(page.locator('#reaction').is_visible(),'real collision feedback still shown');shot(page,'04-impacto.png');page.locator('#pause').click();check(page.evaluate('inspectArena().game.raf===0 && !inspectArena().game.audio.narrating'),'pause clears voice and stops render loop');page.locator('[data-command=hangar]').click();page.locator('#settings').click();page.locator('[data-setting=captions]').uncheck();page.locator('[data-setting=humor]').uncheck();page.locator('[data-setting=voice]').uncheck();page.locator('[data-setting=motion]').uncheck();page.locator('[data-command=resume]').click();page.locator('#quick-practice').click();check(not page.locator('#broadcast').is_visible(),'captions disabled without affecting gameplay');check(page.evaluate("!inspectArena().settings.motion && document.documentElement.classList.contains('reduce-motion')"),'reduced motion setting applies');active(page);page.locator('#pause').click();page.locator('[data-command=hangar]').click();page.close()
 mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,reduced_motion='reduce');mobile.on('pageerror',lambda e:errors.append(str(e)));load(mobile,http_client());mobile.locator('[data-mode=training]').click();mobile.locator('#start').click();active(mobile);check(mobile.locator('#broadcast').is_visible() and mobile.locator('#touch-deck').is_visible(),'mobile subtitles and touch controls coexist');check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'mobile fits viewport');shot(mobile,'05-mobile.png');mobile.set_viewport_size({'width':844,'height':390});check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'landscape fits viewport');shot(mobile,'06-horizontal.png');mobile.locator('#pause').click();mobile.locator('[data-command=hangar]').click();mobile.close();check(not errors,'no uncaught page errors: '+str(errors));browser.close()
