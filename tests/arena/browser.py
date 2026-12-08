"""Exercise the Arena with native Chromium modules, cookies and the preview API."""
from pathlib import Path
import os
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / os.environ.get('FORJA_ARENA_EVIDENCE', 'evidence/etapa06/arena')
OUT.mkdir(parents=True, exist_ok=True)
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:8787'


def load(page):
    def expose_state(route):
        response = route.fetch()
        route.fulfill(response=response, body=response.text() + """
window.inspectArena = () => ({game, mode, training, touch, settings, preview});
""")

    page.route(f'{BASE}/arena/app.js', expose_state)
    page.goto(f'{BASE}/arena/index.html', wait_until='domcontentloaded')
    page.wait_for_function("typeof window.inspectArena === 'function'")


def check(q,label):assert q,label;print('PASS | '+label,flush=True)
def shot(page,name):page.screenshot(path=str(OUT/name),timeout=20000,animations='disabled');print('CAPTURE | '+name,flush=True)
def active(page):page.wait_for_function("window.inspectArena().game?.phase==='active' && !document.querySelector('#announcement').textContent",timeout=25000)
def hold_until(page, keys, condition, timeout=15000):
    for key in keys:
        page.keyboard.down(key)
    try:
        page.wait_for_function(condition, timeout=timeout)
    finally:
        for key in reversed(keys):
            page.keyboard.up(key)

# Test instrumentation evaluates game state. The preview still serves its normal CSP.
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle='+os.environ.get('FORJA_BROWSER_ANGLE','swiftshader'),'--enable-unsafe-swiftshader']);errors=[]
 page=browser.new_page(viewport={'width':1440,'height':1000},bypass_csp=True);page.on('pageerror',lambda e:errors.append(str(e)))
 login=page.request.post(BASE+'/api/auth/login',headers={'Origin':BASE,'X-Forja-Client':'1'},data={'identifier':'volt_demo','password':'Forja-Volt-26!'})
 assert login.status==200
 load(page)
 check(page.locator('#robots button').count()==10,'ten interactive robot selections');check(page.locator('#preview').get_attribute('data-renderer') in ['webgl','cpu-depth'],'real 3D renderer initialized');shot(page,'01-hangar.png')
 page.locator('[data-robot="2"]').click();page.wait_for_timeout(550);check(page.locator('#robot-name').inner_text()=='VOLT','robot selection updates title and model');shot(page,'02-volt.png');page.locator('#arena-select').select_option('1');page.locator('#difficulty').select_option('hard');page.locator('#favorite-save').click();page.wait_for_function("document.querySelector('#favorite-state').textContent==='Guardado en SQL'");check(page.request.get(BASE+'/api/pilot/loadout').json()=={'chassis':'volt','arena':'neon','difficulty':'hard'},'favorite UI writes real SQL API');shot(page,'12-favoritos.png');page.locator('[data-robot=\"0\"]').click();page.locator('#favorite-load').click();check(page.locator('#robot-name').inner_text()=='VOLT' and page.locator('#difficulty').input_value()=='hard','favorite UI restores saved configuration');page.locator('#arena-select').select_option('0')
 page.locator('#help').click();check(page.locator('.guide tbody tr').count()==7,'control guide opens');shot(page,'03-controles.png');page.locator('#close').click()
 page.locator('#settings').click();page.locator('[data-setting=quality]').select_option('low');page.locator('[data-setting=frameLimit]').select_option('30');check(page.evaluate("inspectArena().settings.quality==='low' && inspectArena().settings.frameLimit===30"),'performance settings applied');check(page.locator('[data-setting=volume]').count()==1 and page.locator('[data-setting=music]').count()==1,'volume and music controls exposed');page.locator('[data-setting=volume]').select_option('0.5');check(page.evaluate('inspectArena().settings.volume===0.5'),'volume change saved');shot(page,'04-ajustes.png');page.locator('[data-setting=quality]').select_option('high');page.locator('[data-command=resume]').click()
 page.locator('#quick-practice').click()
 page.locator('#cinema').wait_for(state='visible')
 check(page.locator('#cinema-a').inner_text()=='VOLT','cinematic intro reflects selected chassis')
 shot(page,'16-cinematic-intro.png')
 active(page)
 check(not page.locator('#cinema').is_visible(),'intro clears before driving')
 check(page.locator('#coach').is_visible(),'training step visible')
 check(page.locator('.power-chip').count()==6,'six independent powerups in HUD')
 shot(page,'05-entrenamiento.png')
 page.locator('#game').focus()
 hold_until(page, ['KeyW'], 'inspectArena().training >= 1')
 check(page.evaluate('inspectArena().training >= 1'), 'movement advances tutorial')
 hold_until(page, ['KeyF'], 'inspectArena().training >= 2')
 check(page.evaluate('inspectArena().training >= 2'), 'charging advances tutorial')
 shot(page,'06-carga.png')
 hold_until(page, ['KeyF', 'KeyW'], 'inspectArena().game.stats[0].hits > 0')
 check(page.locator('#reaction').is_visible(),'real contact triggers damage and reaction')
 shot(page,'13-impacto.png')
 page.keyboard.press('Escape');check(page.locator('#modal').is_visible() and page.evaluate('inspectArena().game.pause'),'keyboard pause');check(page.evaluate('inspectArena().game.raf===0'),'paused game schedules no animation frame');before=page.evaluate('JSON.stringify({bots:inspectArena().game.bots,stats:inspectArena().game.stats,score:inspectArena().game.score,t:inspectArena().game.simTime})');page.locator('[data-command=highlight]').click();check(page.locator('#replay-canvas').is_visible(),'recorded highlight opens isolated 3D viewer');check(page.locator('#replay-canvas').get_attribute('data-renderer') in ['webgl','cpu-depth'],'replay uses actual 3D renderer');page.locator('#replay-range').evaluate("el=>{el.value=String(inspectArena().game.replayBuffer.clip().impactAt);el.dispatchEvent(new Event('input'))}");page.wait_for_timeout(250);shot(page,'17-repeticion.png');check(page.locator('#replay-toggle').inner_text()=='Reproducir','seek pauses playback');check(page.evaluate('JSON.stringify({bots:inspectArena().game.bots,stats:inspectArena().game.stats,score:inspectArena().game.score,t:inspectArena().game.simTime})')==before,'replay cannot mutate live match or scores');page.locator('[data-command=back-highlight]').click();check(page.locator('#modal-title').inner_text()=='Partida en pausa' and page.evaluate('inspectArena().game.raf===0'),'return to paused game without extra loop');page.locator('[data-command=resume]').click();check(not page.evaluate('inspectArena().game.pause'),'resume');page.locator('#fullscreen').click();page.wait_for_timeout(250);check(page.evaluate("!!document.fullscreenElement||document.querySelector('#app').classList.contains('expanded')"),'native fullscreen or expansion');page.locator('#pause').click();check(page.locator('#modal').is_visible(),'modal inside fullscreen');shot(page,'07-pantalla-completa.png');page.locator('[data-command=hangar]').click();page.wait_for_timeout(300)
 page.locator('[data-mode=local]').click();page.locator('[data-pilot="1"]').click();page.locator('[data-robot="3"]').click();page.locator('#start').click();active(page);page.locator('#camera').click();check(page.locator('#split').is_visible(),'two independent camera views');page.locator('#touch-toggle').click();check(page.locator('.touch-player').count()==2,'two touch decks available');shot(page,'08-multijugador.png');page.keyboard.down('w');page.keyboard.down('ArrowUp');page.wait_for_timeout(400);check(page.evaluate("inspectArena().game.keys.has('KeyW') && inspectArena().game.keys.has('ArrowUp')"),'simultaneous keyboard input');page.keyboard.up('w');page.keyboard.up('ArrowUp');page.locator('#pause').click();check(page.evaluate('inspectArena().touch.owners.size===0'),'pause clears touch');page.locator('[data-command=hangar]').click();page.close()
 mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1,bypass_csp=True);mobile.on('pageerror',lambda e:errors.append(str(e)));load(mobile);check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'mobile hangar fits viewport');shot(mobile,'09-mobile-hangar.png');mobile.locator('[data-mode=training]').click();mobile.locator('#start').click();active(mobile);check(mobile.locator('#touch-deck').is_visible(),'touch enabled on mobile');check(mobile.locator('#favorite-state').inner_text()=='Inicia sesión en el centro','guest remains usable without session');check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'mobile battle fits viewport width');shot(mobile,'10-mobile-combate.png')
 # Real browser pointer events with independent pointer IDs; state is observed, not injected into simulation.
 stick=mobile.locator('.stick');button=mobile.locator('[data-touch=action]');box=stick.bounding_box();ab=button.bounding_box();session=mobile.context.new_cdp_session(mobile);x=box['x']+box['width']/2;y=box['y']+box['height']*.16;ax=ab['x']+ab['width']/2;ay=ab['y']+ab['height']/2
 session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1},{'x':ax,'y':ay,'id':2}]});mobile.wait_for_timeout(600);check(mobile.evaluate('inspectArena().touch.get(0).throttle>.5 && inspectArena().touch.get(0).action'),'multitouch joystick and action simultaneously');shot(mobile,'11-mobile-tactil.png');session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]});mobile.wait_for_timeout(100);check(mobile.evaluate('inspectArena().touch.owners.size===0 && inspectArena().touch.get(0).throttle===0 && !inspectArena().touch.get(0).action'),'touch release prevents stuck controls');mobile.set_viewport_size({'width':844,'height':390});mobile.wait_for_timeout(350);check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'landscape battle fits viewport');check(mobile.locator('#coach').is_visible(),'landscape retains training instruction');shot(mobile,'14-mobile-horizontal.png');mobile.locator('#pause').click();mobile.locator('[data-command=hangar]').click();mobile.close();check(not errors,'no uncaught page errors: '+str(errors));browser.close()
