"""Regression of the guest arena using its actual scripts and assets, in the restricted browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,re,json
root=Path(__file__).resolve().parents[1];web=root/'frontend/public/legacy'
with sync_playwright() as p:
    b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);page=b.new_page(viewport={'width':1360,'height':850});errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
    assets={f'assets/{f.name}':'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (web/'assets').glob('*.svg')}
    shell=(web/'shell.html').read_text().replace('assets/sprite.svg#','#icon-')
    for k,v in assets.items():shell=shell.replace(f'src="{k}"',f'src="{v}"')
    sprite=(web/'assets/sprite.svg').read_text().replace('<svg ','<svg style="position:absolute;width:0;height:0" ',1);sprite=re.sub(r'(<symbol id=")',r'\1icon-',sprite)
    code=[]
    for name in ['../workshop/catalog.js','data.js','telemetry.js','auth.js','render3d.js','audio.js','replay.js','engine.js','app.js']:
        source=(web/name).read_text();source=re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',source);source=re.sub(r'\bexport\s+','',source);code.append(source)
    js='\n'.join(code).replace('assets/sprite.svg#','#icon-').replace('src="assets/${m.id}.svg"','src="${testAssets[\'assets/\'+m.id+\'.svg\']}"')
    page.set_content('<style>'+(web/'tailwind.css').read_text()+(web/'styles.css').read_text()+'</style>'+sprite+'<div id="app-root">'+shell+'</div>')
    page.evaluate("""() => { let m=new Map(); Object.defineProperty(window,'localStorage',{value:{getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}); }""")
    page.evaluate('window.testAssets='+json.dumps(assets));page.add_script_tag(content='(()=>{'+js+';const originalReset=Game.prototype.resetRound;Game.prototype.resetRound=function(){window.testGame=this;return originalReset.call(this)};createApp(document.querySelector("#app-root"));})();')
    page.locator('#lobby-view').wait_for();assert page.locator('#profile-name').inner_text()=='Invitado';assert not page.locator('#auth-view').is_visible();assert page.locator('.portal-return').get_attribute('href')=='/hub';print('PASS | V5 opens directly in guest hangar, with return link',flush=True)
    page.screenshot(path=str(root/'evidence/12-arena-legacy-hangar.png'),full_page=True)
    page.locator('[data-action=practice]').click();page.wait_for_function("document.querySelector('#battle-announcement').textContent === ''",timeout=20000);assert page.locator('#game-canvas').is_visible();assert page.locator('#training-hint').is_visible();assert page.locator('#power-slots .power-slot').count()==4;page.screenshot(path=str(root/'evidence/13-arena-legacy-practice.png'));print('PASS | V5 practice starts, 3D canvas and four modules visible',flush=True)
    page.keyboard.down('w');page.wait_for_timeout(350);assert page.evaluate("window.testGame.keys.has('KeyW')");page.keyboard.up('w');page.keyboard.press('Escape');assert page.locator('#modal-layer').is_visible();assert not errors,errors;print('PASS | V5 keyboard and pause; no page errors',flush=True);b.close()
