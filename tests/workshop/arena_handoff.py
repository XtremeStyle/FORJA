"""Verify a cosmetic selection is rendered and carried to the real game simulation.
The browser has blocked navigation; only the URL query is represented by a test fixture.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,json,re
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/'evidence/etapa03'
assets={f'/assets/{f.name}':'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (WEB/'assets').glob('*.svg')}
markup=(WEB/'arena/index.html').read_text();markup=markup.replace('<link rel="stylesheet" href="/assets/scenes.css">','<style>'+(WEB/'assets/scenes.css').read_text()+'</style>');markup=re.sub(r'<link rel="stylesheet"[^>]*>','<style>'+(WEB/'arena/arena.css').read_text()+'</style>',markup);markup=re.sub(r'<script type="module"[^>]*></script>','',markup);markup=re.sub(r'<link rel="icon"[^>]*>','',markup)
for path,url in assets.items():markup=markup.replace(f'src="{path}"',f'src="{url}"')
code=[]
for name in ['workshop/catalog.js','legacy/data.js','legacy/render3d.js','legacy/audio.js','legacy/replay.js','legacy/engine.js','arena/input.js','arena/experience.js','arena/replay-view.js','arena/app.js']:
 s=(WEB/name).read_text();s=re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',s);s=re.sub(r'\bexport\s+','',s)
 if name=='arena/input.js':s=re.sub(r'\bclamp\b','touchClamp',s)
 code.append(s)
js='\n'.join(code).replace('src="/assets/${r.id}.svg"','src="${testAssets[\'/assets/\'+r.id+\'.svg\']}"').replace('`/assets/${m.id}.svg`','testAssets[\'/assets/\'+m.id+\'.svg\']').replace('readCosmetic(location.search)','readCosmetic("?chassis=volt&paint=aurora")')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page(viewport={'width':1440,'height':1000});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(markup);page.evaluate('window.testAssets='+json.dumps(assets));page.evaluate("() => {let m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}});window.fetch=async()=>({ok:false,status:401});}");page.add_script_tag(content='(()=>{'+js+';window.inspect=()=>({game,paint,chosen});})();');page.wait_for_timeout(700)
 assert page.locator('#robot-name').inner_text()=='VOLT';assert page.evaluate('inspect().paint')=='aurora';assert page.locator('.showcase').evaluate("n=>n.style.getPropertyValue('--robot')")=='#37d9b2';print('PASS | cosmetic query selects VOLT and Aurora in real hangar');page.screenshot(path=str(OUT/'07-arena-personalizada.png'))
 page.locator('#quick-practice').click();page.wait_for_function("inspect().game?.phase==='active' && !document.querySelector('#announcement').textContent",timeout=25000)
 values=page.evaluate('()=>{const [a,b]=inspect().game.bots;return {color:a.color,hp:a.hp,name:a.m.name,p2:b.m.name}}');assert values['name']=='VOLT' and values['hp']==125 and all(abs(a-b)<1e-6 for a,b in zip(values['color'],[0x37/255,0xd9/255,0xb2/255]));print('PASS | exact cosmetic color reaches P1 in active practice, original HP unchanged');page.screenshot(path=str(OUT/'08-combate-personalizado.png'));assert not errors,errors;print('PASS | no page errors');b.close()
