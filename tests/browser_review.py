"""Render the actual generated templates in Chromium. The sandbox blocks URL navigation.
The fetch bridge forwards every API request to the running Java server, including cookies.
No fake server response is used. Native browser cookie/navigation tests require an unrestricted host.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json,http.cookiejar,urllib.request,urllib.error,uuid,sys,os
from mimetypes import guess_type
ROOT=Path(__file__).resolve().parents[1];SITE=ROOT/'preview/site';OUT=ROOT/os.environ.get('FORJA_PORTAL_EVIDENCE','evidence/etapa07');OUT.mkdir(parents=True,exist_ok=True);BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
jar=http.cookiejar.CookieJar();opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar));calls=[];navigation=[]

def bridge(source,path,opts):
    headers=dict(opts.get('headers',{}));method=opts.get('method','GET');headers['Origin']=BASE
    req=urllib.request.Request(BASE+path,method=method,headers=headers,data=opts.get('body','').encode() if method=='POST' else None)
    try:r=opener.open(req,timeout=20)
    except urllib.error.HTTPError as e:r=e
    body=r.read().decode();calls.append((method,path,r.status));return {'status':r.status,'ok':200<=r.status<300,'body':body}

def data_url(path):
    kind = guess_type(path.name)[0] or 'application/octet-stream'
    return 'data:' + kind + ';base64,' + base64.b64encode(path.read_bytes()).decode()

def inline_css(path):
    css = path.read_text()
    css = re.sub(r"@import ['\"]\./([^'\"]+)['\"];",
                 lambda match: inline_css(path.parent / match.group(1)), css)
    return re.sub(r"url\(['\"]?/assets/([^'\")]+)['\"]?\)",
                  lambda match: 'url(' + data_url(SITE / 'assets' / match.group(1)) + ')', css)

def render(page,file,unavailable=False):
    markup=(SITE/file).read_text();markup=re.sub(r'<link rel="stylesheet" href="/([^" ]+)">',lambda m:'<style>'+inline_css(SITE/m.group(1))+'</style>',markup)
    markup=re.sub(r'<script type="module"[^>]*></script>','',markup)
    markup=re.sub(r'src="/assets/([^" ]+\.(?:svg|webp))"',lambda m:'src="'+data_url(SITE/'assets'/m.group(1))+'"',markup)
    markup=markup.replace('/assets/sprite.svg#','#');sprite=(SITE/'assets/sprite.svg').read_text().replace('<svg ','<svg style="position:absolute;width:0;height:0" ',1);markup=markup.replace('<body>','<body>'+sprite,1)
    # Test-only bridge replaces navigation with a record; the real application retains native navigation.
    page.set_content(markup,wait_until='load');page.evaluate('window.scrollTo(0,0)');page.evaluate('''() => { window.fetch=async (path,options={})=>{const r=await window.__api(path,options);return {status:r.status,ok:r.ok,json:async()=>JSON.parse(r.body)}};window.__navigate=path=>window.__nav(path); }''')
    if unavailable: page.evaluate('()=>{window.realFetch=window.fetch;window.fetch=async()=>({status:503,ok:false,json:async()=>({message:"internal"})});}')
    def source(name):
        return re.sub(r'^import .*?;\n', '', (SITE/name).read_text(), flags=re.M).replace('export ', '')
    shared = 'const loadPortalAudio = () => Promise.resolve(null);\n'
    shared += '\n'.join(source(name) for name in ['validation.js', 'intro.js', 'auth-feedback.js',
                                              'assets/scroll-motion.js', 'assets/chapter-motion.js'])
    shared += '\nconst mountMenuMusic = (() => {' + source('menu-music.js') + '; return mountMenuMusic; })();'
    script = source('portal.js').replace('location.assign(', 'window.__navigate(')
    page.add_script_tag(content='(()=>{'+shared+'\n'+script+'})();');page.wait_for_timeout(250)

def no_overflow(page):return page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')

def check(value,name):assert value,name;print('PASS | '+name,flush=True)

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle='+os.environ.get('FORJA_BROWSER_ANGLE','swiftshader'),'--enable-unsafe-swiftshader']);page=browser.new_page(viewport={'width':1440,'height':900});errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.expose_binding('__api',bridge);page.expose_binding('__nav',lambda source,path:navigation.append(path))
    render(page,'index.html');page.wait_for_timeout(2900);page.screenshot(path=str(OUT/'01-bienvenida.png'));check(no_overflow(page),'desktop landing no horizontal overflow');render(page,'hub.html');page.locator('#league').scroll_into_view_if_needed();page.wait_for_timeout(800);check(page.locator('.robot-grid').evaluate('e=>e.classList.contains("revealed")'),'scroll motion reveals robot cards');page.screenshot(path=str(OUT/'02-scroll-motion.png'));page.evaluate('window.scrollTo(0,document.body.scrollHeight)');page.wait_for_timeout(800);page.screenshot(path=str(OUT/'03-universo.png'))
    render(page,'login.html');page.screenshot(path=str(OUT/'04-login.png'));page.locator('#show-pass').click();check(page.locator('#password').get_attribute('type')=='text','show password');page.locator('#show-pass').click();check(page.locator('#password').get_attribute('type')=='password','hide password')
    render(page,'register.html');page.screenshot(path=str(OUT/'05-registro.png'),full_page=True);page.locator('#handle').fill('Review_'+uuid.uuid4().hex[:8]);handle=page.locator('#handle').input_value();email=handle.lower()+'@example.invalid';password='Review-pass-2026!';page.locator('#email').fill(email);page.locator('#password').fill(password);page.locator('#confirm').fill('mismatch');page.locator('#auth-submit').click();check('no coinciden' in page.locator('#form-message').inner_text(),'registration password confirmation validation');page.locator('#confirm').fill(password);page.locator('#auth-submit').click();page.wait_for_function('document.querySelector("#form-message").textContent.includes("Cuenta creada")',timeout=20000);check(('POST','/api/auth/register',201) in calls,'register UI calls real Java/SQL API');check('/login?created=1' in navigation,'register redirects to login with success notice')
    render(page,'login.html');page.locator('#identifier').fill(handle);page.locator('#password').fill('Wrong-pass-2026!');page.locator('#auth-submit').click();page.wait_for_function('document.querySelector("#form-message").textContent.includes("incorrectos")',timeout=20000);check(('POST','/api/auth/login',401) in calls,'wrong password renders API error');page.locator('#password').fill(password);page.locator('#auth-submit').click();page.wait_for_timeout(1000);check(('POST','/api/auth/login',200) in calls and '/hub' in navigation,'login UI starts server session')
    render(page,'hub.html');page.wait_for_function('document.querySelector("#pilot-status").textContent.includes("sincronizado")',timeout=10000);check(page.locator('#pilot-name').inner_text()==handle,'hub loads identity from database');page.screenshot(path=str(OUT/'06-hub.png'));page.locator('#session-logout').click();page.wait_for_timeout(350);check(('POST','/api/auth/logout',204) in calls,'logout UI revokes server session');render(page,'hub.html');page.wait_for_function('document.querySelector("#pilot-status").textContent.includes("Modo invitado")',timeout=10000);check(page.locator('#pilot-name').inner_text()=='invitado','guest hub remains available');page.screenshot(path=str(OUT/'07-invitado.png'))
    page.set_viewport_size({'width':390,'height':844});render(page,'hub.html');check(no_overflow(page),'mobile game hub fits');page.screenshot(path=str(OUT/'12-mobile-hub.png'),full_page=True);render(page,'index.html');page.wait_for_timeout(2900);check(no_overflow(page),'mobile landing no overflow');page.screenshot(path=str(OUT/'08-mobile-bienvenida.png'));render(page,'login.html');check(no_overflow(page),'mobile login no overflow');page.screenshot(path=str(OUT/'09-mobile-login.png'),full_page=True);render(page,'register.html');check(no_overflow(page),'mobile registration no overflow');page.screenshot(path=str(OUT/'10-mobile-registro.png'),full_page=True)
    page.set_viewport_size({'width':768,'height':1024});render(page,'login.html');check(no_overflow(page),'tablet login no overflow');page.screenshot(path=str(OUT/'11-tablet-login.png'))
    # Deliberate network-failure fixture: real server is restored before retry.
    page.set_viewport_size({'width':1440,'height':900});render(page,'login.html');page.evaluate('window.realFetch=window.fetch;window.fetch=async()=>({status:503,ok:false,json:async()=>{throw Error("proxy HTML")}})');page.locator('#identifier').fill(handle);page.locator('#password').fill(password);page.locator('#auth-submit').click();page.wait_for_function('document.querySelector("#form-message").textContent.includes("No se pudo conectar")');check(page.locator('#auth-submit').is_enabled(),'service failure permits retry');check(page.locator('#auth-form').get_attribute('aria-busy')=='false','busy state released after failure');page.screenshot(path=str(OUT/'14-login-unavailable.png'));page.evaluate('()=>{window.fetch=window.realFetch;}');page.locator('#auth-submit').click();page.wait_for_function('document.querySelector("#auth-submit").disabled===false');check(calls[-1]==('POST','/api/auth/login',200),'retry uses real API successfully')
    # Mount the hub with one synthetic outage, followed by its real profile request.
    render(page,'hub.html',unavailable=True);page.wait_for_function('document.querySelector("#pilot-status").textContent.includes("Servidor no disponible")');check(page.locator('#session-retry').is_visible(),'hub exposes retry on unavailable session API');check(page.get_by_role('link',name='Entrenar').is_visible(),'guest play remains available during outage');page.screenshot(path=str(OUT/'15-hub-unavailable.png'));page.evaluate('()=>{window.fetch=window.realFetch;}');page.locator('#session-retry').click();page.wait_for_function('document.querySelector("#pilot-status").textContent.includes("sincronizado")');check(page.locator('#pilot-name').inner_text()==handle,'retry restores real SQL identity');check(page.locator('#session-retry').is_hidden(),'retry disappears after successful session lookup')
    check(not errors,'no browser page errors: '+str(errors));print('PASS | UI/API bridge review completed. Native browser navigation blocked by environment.',flush=True);browser.close()
