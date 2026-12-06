"""Real module UI and HTTP/SQL via browser bridge; navigation is blocked in this review sandbox."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64, json, re, sys, urllib.request, urllib.error, http.cookiejar
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/'evidence/etapa09';BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
assets={f'/assets/{f.name}':'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (WEB/'assets').glob('*.svg')}
markup=(WEB/'workshop/modules.html').read_text();markup=markup.replace('<link rel="stylesheet" href="/assets/scenes.css">','<style>'+(WEB/'assets/scenes.css').read_text()+'</style>');markup=re.sub(r'<link rel="stylesheet"[^>]*>','',markup);markup=re.sub(r'<script type="module"[^>]*></script>','',markup);markup=re.sub(r'<link rel="icon"[^>]*>','',markup)
markup=markup.replace('</head>','<style>'+(WEB/'workshop/workshop.css').read_text()+(WEB/'workshop/modules.css').read_text()+'</style></head>')
for k,v in assets.items():markup=markup.replace(f'src="{k}"',f'src="{v}"')
code=[]
for name in ['workshop/catalog.js','legacy/data.js','legacy/render3d.js','workshop/modules.js']:
 s=(WEB/name).read_text();s=re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',s);s=re.sub(r'\bexport\s+','',s);code.append(s)
js='\n'.join(code).replace('`/assets/${base.id}.svg`',"testAssets['/assets/'+base.id+'.svg']")
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def api(c,path,options={}):
 method=options.get('method','GET');h=dict(options.get('headers') or {});h['Origin']=BASE
 try:r=c.open(urllib.request.Request(BASE+path,method=method,headers=h,data=(options.get('body') or '').encode() if method=='POST' else None),timeout=20)
 except urllib.error.HTTPError as e:r=e
 with r:return {'status':r.status,'body':r.read().decode(),'ok':200<=r.status<300}
def post(c,path,data):return api(c,path,{'method':'POST','headers':{'Content-Type':'application/json','X-Forja-Client':'1'},'body':json.dumps(data)})
def mount(page,c):
 page.expose_binding('__module_api',lambda source,path,options:api(c,path,options));page.set_content(markup);page.evaluate('window.testAssets='+json.dumps(assets));page.evaluate("() => {window.fetch=async(path,o={})=>{const r=await window.__module_api(path,{method:o.method,headers:o.headers,body:o.body});return {ok:r.ok,status:r.status,json:async()=>JSON.parse(r.body)}};}");page.add_script_tag(content='(()=>{'+js+';window.inspectLab=()=>labPreview;})();');page.wait_for_function("document.querySelector('#lab-session').textContent!=='Conectando…'")
count=0
def check(ok,msg):
 global count
 assert ok,msg;count+=1;print(f'PASS {count} | {msg}',flush=True)
def shot(page,name):page.screenshot(path=str(OUT/name),animations='disabled',timeout=20000);print('CAPTURE | '+name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);errors=[]
 c=client();assert post(c,'/api/auth/login',{'identifier':'volt_demo','password':'Forja-Volt-26!'})['status']==200
 # disposable browser fixture, reset slot and any associated module selection
 post(c,'/api/workshop/delete',{'slot':'1'})
 assert post(c,'/api/workshop/save',{'slot':'1','name':'Atlas Prime','chassis':'atlas','paint':'aurora'})['status']==200
 page=b.new_page(viewport={'width':1440,'height':1050});page.on('pageerror',lambda e:errors.append(str(e)));mount(page,c)
 check(page.locator('#lab-session').inner_text()=='Garaje conectado','authenticated actual SQL profile');check(page.locator('#lab-name').inner_text()=='Atlas Prime','saved blueprint loaded');check(page.locator('.lab-option').count()==6,'six selectable options');page.wait_for_function('inspectLab()?.frames>0');check(page.locator('#lab-canvas').get_attribute('data-renderer') in ['webgl','cpu-depth'],'3D preview actually renders');shot(page,'01-laboratorio.png')
 frames=page.evaluate('inspectLab().frames');page.locator('[data-module="mobility:agile"]').click();check(page.evaluate('inspectLab().frames')>=frames,'changing a module does not recreate preview');check(page.locator('#lab-points').inner_text()=='1' and '138' in page.locator('#lab-stats').inner_text(),'live budget and HP preview');check(page.locator('#lab-save').is_enabled(),'available module can be saved');page.locator('#lab-save').click();page.wait_for_function("document.querySelector('#lab-status').textContent==='Módulos guardados en tu garaje.'");check(json.loads(api(c,'/api/workshop/modules')['body'])['configurations'][0]['mobility']=='agile','UI persisted module to real API');shot(page,'02-modulos-guardados.png')
 page.locator('[data-module="mobility:sprint"]').click();check(page.locator('#lab-save').is_disabled() and page.locator('#lab-test').get_attribute('aria-disabled')=='false','locked module can only be previewed in practice');page.locator('[data-module="endurance:fortress"]').click();check(page.locator('#lab-points').inner_text()=='4' and page.locator('#lab-save').is_disabled() and page.locator('#lab-test').get_attribute('aria-disabled')=='true','budget prevents save and practice');shot(page,'03-limite.png');page.close()
 page=b.new_page(viewport={'width':1440,'height':1050});page.on('pageerror',lambda e:errors.append(str(e)));mount(page,c);check(page.locator('[data-module="mobility:agile"]').get_attribute('aria-pressed')=='true','reload restores module from SQL');check('lab=1&mobility=agile&endurance=standard' in page.locator('#lab-test').get_attribute('href'),'training link carries bounded IDs');page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1);mobile.on('pageerror',lambda e:errors.append(str(e)));mount(mobile,client());check(mobile.locator('#lab-session').inner_text()=='Modo invitado' and mobile.locator('#lab-save').is_disabled(),'guest practice but not persistence');check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'mobile no horizontal overflow');shot(mobile,'04-mobile.png');mobile.locator('[data-module="endurance:reserve"]').click();check(mobile.locator('#lab-points').inner_text()=='1','mobile interaction changes configuration');mobile.locator('#lab-endurance').scroll_into_view_if_needed();shot(mobile,'05-mobile-modulos.png');check(not errors,'no page errors '+str(errors));b.close()
print(f'TOTAL: {count} module browser checks passed')
