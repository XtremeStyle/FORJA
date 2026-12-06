"""Actual Career HTML/CSS/JS in Chromium, with a real API bridge (sandbox navigation restriction)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,re,json,sys,urllib.request,urllib.error,http.cookiejar
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/'evidence/etapa06';BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
assert BASE.startswith('http://127.0.0.1:')
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def api(c,path,options={}):
 h=dict(options.get('headers',{}));h['Origin']=BASE;m=options.get('method') or 'GET'
 try:r=c.open(urllib.request.Request(BASE+path,method=m,headers=h,data=(options.get('body') or '').encode() if m=='POST' else None),timeout=15)
 except urllib.error.HTTPError as e:r=e
 with r:return {'status':r.status,'body':r.read().decode(),'ok':200<=r.status<300}
def post(c,path,data):return api(c,path,{'method':'POST','headers':{'Content-Type':'application/json','X-Forja-Client':'1'},'body':json.dumps(data)})
markup=(WEB/'equipment/index.html').read_text();markup=markup.replace('<link rel="stylesheet" href="/assets/scenes.css">','<style>'+(WEB/'assets/scenes.css').read_text()+'</style>');markup=re.sub(r'<link rel="stylesheet"[^>]*>','',markup);markup=re.sub(r'<script type="module"[^>]*></script>','',markup);markup=markup.replace('/assets/logo.svg','data:image/svg+xml;base64,'+base64.b64encode((WEB/'assets/logo.svg').read_bytes()).decode());markup=markup.replace('</head>','<style>'+(WEB/'equipment/equipment.css').read_text()+'</style></head>')
js='\n'.join(re.sub(r'\bexport\s+','',re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',(WEB/f'equipment/{name}').read_text())) for name in ['model.js','app.js'])
def mount(page,c):
 page.expose_binding('__equipment_api',lambda source,path,options:api(c,path,options));page.set_content(markup);page.evaluate("() => {window.fetch=async(path,options={})=>{const r=await window.__equipment_api(path,{method:options.method,headers:options.headers,body:options.body});return {ok:r.ok,status:r.status,json:async()=>JSON.parse(r.body)}}}");page.add_script_tag(content='(()=>{'+js+'})();');page.wait_for_function("document.querySelector('#account').textContent!=='Conectando…'")
n=0
def check(q,label):
 global n
 assert q,label;n+=1;print(f'PASS {n} | {label}',flush=True)
def shot(page,name):page.screenshot(path=str(OUT/name),timeout=20000);print('CAPTURE | '+name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);errors=[];c=client();assert post(c,'/api/auth/login',{'identifier':'specter_demo','password':'Forja-Specter-26!'})['status']==200
 page=b.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));mount(page,c)
 check(page.locator('#owned').inner_text()=='2 / 7 disponibles','starter collection from SQL');check(page.locator('[data-item=elite]').is_disabled(),'locked item disabled');shot(page,'04-identidad-inicial.png');page.close()
 assert post(c,'/api/academy/complete',{'challenge':'first','program':'R,F,F,L,F,F,F'})['status']==200;assert post(c,'/api/career/claim',{'mission':'first_signal'})['status']==200
 page=b.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));mount(page,c);check(page.locator('[data-item=cadet]').is_enabled(),'earned reward available');page.locator('[data-item=cadet]').click();check(page.locator('#plate-name').inner_text()=='Cadete' and page.locator('#save').is_enabled(),'preview changes without saving');check(json.loads(api(c,'/api/equipment')['body'])['equipped']['plate']=='standard','preview never writes');page.locator('#save').click();page.wait_for_function("document.querySelector('#message').dataset.kind==='ok'");check(json.loads(api(c,'/api/equipment')['body'])['equipped']['plate']=='cadet','save through real API');shot(page,'05-identidad-equipada.png');page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1);mobile.on('pageerror',lambda e:errors.append(str(e)));mount(mobile,c);check(mobile.locator('#plate-name').inner_text()=='Cadete','restored from SQL');check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'mobile fits width');shot(mobile,'06-mobile-identidad.png');mobile.locator('.locker').scroll_into_view_if_needed();shot(mobile,'07-mobile-coleccion.png');mobile.close()
 guest=b.new_page(viewport={'width':1440,'height':1000});guest.on('pageerror',lambda e:errors.append(str(e)));mount(guest,client());check(guest.locator('#account').inner_text()=='Modo invitado' and guest.locator('#save').is_disabled(),'guest cannot write');check(not errors,'no uncaught browser errors: '+str(errors));b.close()
print(f'TOTAL: {n} Equipment browser checks passed')
