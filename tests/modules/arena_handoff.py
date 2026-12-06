"""Review real legacy 3D game with a bounded fictional lab URL fixture. No external network."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,json,re
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/'evidence/etapa09'
assets={f'/assets/{f.name}':'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (WEB/'assets').glob('*.svg')}
markup=(WEB/'arena/index.html').read_text();markup=markup.replace('<link rel="stylesheet" href="/assets/scenes.css">','<style>'+(WEB/'assets/scenes.css').read_text()+'</style>');markup=re.sub(r'<link rel="stylesheet"[^>]*>','<style>'+(WEB/'arena/arena.css').read_text()+'</style>',markup);markup=re.sub(r'<script type="module"[^>]*></script>','',markup);markup=re.sub(r'<link rel="icon"[^>]*>','',markup)
for path,url in assets.items():markup=markup.replace(f'src="{path}"',f'src="{url}"')
code=[]
for name in ['workshop/catalog.js','legacy/data.js','legacy/render3d.js','legacy/audio.js','legacy/replay.js','legacy/engine.js','arena/input.js','arena/experience.js','arena/replay-view.js','arena/app.js']:
 s=(WEB/name).read_text();s=re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',s);s=re.sub(r'\bexport\s+','',s)
 if name=='arena/input.js':s=re.sub(r'\bclamp\b','touchClamp',s)
 code.append(s)
q='?chassis=atlas&paint=aurora&lab=1&mobility=agile&endurance=standard'
js='\n'.join(code).replace('src="/assets/${r.id}.svg"','src="${testAssets[\'/assets/\'+r.id+\'.svg\']}"').replace('`/assets/${m.id}.svg`','testAssets[\'/assets/\'+m.id+\'.svg\']').replace('readCosmetic(location.search)',f'readCosmetic("{q}")').replace('readTrainingModules(location.search)',f'readTrainingModules("{q}")')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page(viewport={'width':1280,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.set_content(markup);page.evaluate('window.testAssets='+json.dumps(assets));page.evaluate("() => {let m=new Map();Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v)}});window.fetch=async()=>({ok:false,status:401});}");page.add_script_tag(content='(()=>{'+js+';window.inspect=()=>({game,mode,paint,chosen,importedModules});window.reviewHangar=returnHangar;})();');page.wait_for_timeout(500)
 assert page.evaluate('inspect().mode')=='training' and page.locator('#lab-note').is_visible();assert '138' in page.locator('#stats').inner_text();print('PASS | training configuration visible with adjusted attributes',flush=True);page.screenshot(path=str(OUT/'06-arena-laboratorio.png'))
 page.locator('#start').click();page.wait_for_function("inspect().game?.phase==='active' && !document.querySelector('#announcement').textContent",timeout=25000)
 values=page.evaluate('()=>{const [a,b]=inspect().game.bots;return {hp:a.hp,speed:a.m.speed,p2:b.hp,p2name:b.m.name,damage:a.m.damage}}');assert values=={'hp':138,'speed':5.08,'p2':115,'p2name':'LYNX','damage':17},values;print('PASS | selected module modifies P1 training simulation only; opponent and impact unchanged',flush=True);page.screenshot(path=str(OUT/'07-practica-modular.png'))
 page.keyboard.down('w');page.wait_for_timeout(450);page.keyboard.up('w');assert page.evaluate('inspect().game.trainingMoved');print('PASS | keyboard still drives actual training simulation',flush=True)
 page.evaluate('reviewHangar()');page.locator('[data-mode=local]').click();assert not page.locator('#lab-note').is_visible();assert '150' in page.locator('#stats').inner_text();page.locator('#start').click();page.wait_for_function('inspect().game?.bots.length===2');assert page.evaluate('inspect().game.bots[0].hp')==150 and page.evaluate('inspect().game.bots[0].m.speed')==4.7;print('PASS | local duel ignores experimental modules and restores factory values',flush=True)
 page.evaluate('reviewHangar()');page.locator('[data-mode=solo]').click();page.locator('#start').click();page.wait_for_function('inspect().game?.bots.length===2');assert page.evaluate('inspect().game.bots[0].hp')==150;print('PASS | solo competitive mode uses factory values',flush=True);assert not errors,errors;print('PASS | no page errors',flush=True);b.close()
