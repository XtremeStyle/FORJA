"""Browser QA of actual templates/modules; fetch bridge forwards to real Java HTTP.
The sandbox denies direct navigation, so this is not a deployed-origin browser test.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,re,json,sys,urllib.request,urllib.error,http.cookiejar
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/'evidence/etapa03';BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
assert BASE.startswith('http://127.0.0.1:')
assets={f'/assets/{f.name}':'data:image/svg+xml;base64,'+base64.b64encode(f.read_bytes()).decode() for f in (WEB/'assets').glob('*.svg')}
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def api(c,path,options):
 h=dict(options.get('headers',{}));h['Origin']=BASE;m=options.get('method','GET')
 try:r=c.open(urllib.request.Request(BASE+path,method=m,headers=h,data=options.get('body','').encode() if m=='POST' else None),timeout=15)
 except urllib.error.HTTPError as e:r=e
 with r:return {'status':r.status,'body':r.read().decode(),'ok':200<=r.status<300}
def markup(path,css):
 s=path.read_text();s=re.sub(r'<link rel="stylesheet"[^>]*>','',s);s=re.sub(r'<script type="module"[^>]*></script>','',s);s=re.sub(r'<link rel="icon"[^>]*>','',s)
 for k,v in assets.items():s=s.replace(f'src="{k}"',f'src="{v}"')
 return s.replace('</head>','<style>'+css+'</style></head>')
def bundle(names):
 code=[]
 for name in names:
  s=(WEB/name).read_text();s=re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',s);s=re.sub(r'\bexport\s+','',s);code.append(s)
 return '\n'.join(code)
js=bundle(['workshop/catalog.js','legacy/data.js','legacy/render3d.js','workshop/app.js']).replace('`/assets/${m.id}.svg`','testAssets[\'/assets/\'+m.id+\'.svg\']').replace('`/assets/${original.id}.svg`','testAssets[\'/assets/\'+original.id+\'.svg\']')
def mount(page,c):
 page.expose_binding('__workshop_api',lambda source,path,options:api(c,path,options));page.set_content(markup(WEB/'workshop/index.html',(WEB/'workshop/workshop.css').read_text()));page.evaluate('window.testAssets='+json.dumps(assets));page.evaluate("() => {window.fetch=async(path,options={})=>{const r=await window.__workshop_api(path,{method:options.method,headers:options.headers,body:options.body});return {ok:r.ok,status:r.status,json:async()=>JSON.parse(r.body)}}}");page.add_script_tag(content='(()=>{'+js+'})();');page.wait_for_function("document.querySelector('#session-title').textContent!=='Verificando sesión…'");page.wait_for_timeout(400)
count=0
def check(q,label):
 global count
 assert q,label;count+=1;print(f'PASS {count} | '+label,flush=True)
def shot(page,name):page.screenshot(path=str(OUT/name),full_page=False,timeout=25000);print('CAPTURE | '+name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);errors=[]
 c=client();assert api(c,'/api/auth/login',{'method':'POST','headers':{'Content-Type':'application/json','X-Forja-Client':'1'},'body':json.dumps({'identifier':'volt_demo','password':'Forja-Volt-26!'})})['status']==200
 page=b.new_page(viewport={'width':1440,'height':1020});page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept());mount(page,c)
 check(page.locator('#session-title').inner_text()=='Garaje conectado','real SQL session detected');check(page.locator('#chassis button').count()==4 and page.locator('#paints button').count()==6,'four models and six finishes');check(page.locator('#model').get_attribute('data-renderer') in ['webgl','cpu-depth'],'real 3D preview active');shot(page,'01-workshop.png')
 page.locator('[data-chassis=volt]').click();page.locator('[data-paint=aurora]').click();page.locator('#name').fill('Aurora Prime');check(page.locator('#preview-name').inner_text()=='Aurora Prime','live name update');check(page.locator('#finish-tag').inner_text()=='AURORA','live finish selection');check(page.locator('#try').get_attribute('href')=='/arena/index.html?chassis=volt&paint=aurora','arena transfer link');page.locator('#save').click();page.wait_for_function("document.querySelector('#message').textContent==='Diseño guardado en SQL.'");check(json.loads(api(c,'/api/workshop',{})['body'])[0]['paint']=='aurora','actual API persisted color');shot(page,'02-aurora.png')
 page.locator('[data-slot="2"]').click();page.locator('[data-chassis=specter]').click();page.locator('[data-paint=violet]').click();page.locator('#name').fill('Nebulosa');page.locator('#save').click();page.wait_for_function("document.querySelector('#count').textContent==='2 / 5'");check(page.locator('#count').inner_text()=='2 / 5','second saved slot');page.locator('[data-slot="1"]').click();check(page.locator('#name').input_value()=='Aurora Prime','restored previous slot');page.locator('[data-paint=ocean]').click();page.locator('#save').click();page.wait_for_function("document.querySelector('#message').textContent==='Diseño guardado en SQL.'");check(json.loads(api(c,'/api/workshop',{})['body'])[0]['paint']=='ocean','update saved slot');page.locator('.hangar').scroll_into_view_if_needed();shot(page,'03-coleccion.png');page.get_by_role('button',name='Eliminar diseño del espacio 2').click();page.wait_for_function("document.querySelector('#count').textContent==='1 / 5'");check(len(json.loads(api(c,'/api/workshop',{})['body']))==1,'delete confirmed and persisted');page.close()
 # New browser document restores from actual API, not in-memory state.
 page=b.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));mount(page,c);check(page.locator('#name').input_value()=='Aurora Prime' and page.locator('#finish-tag').inner_text()=='ABISAL','new page restores SQL blueprint');page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1);mobile.on('pageerror',lambda e:errors.append(str(e)));mount(mobile,client());check(mobile.locator('#save').is_disabled(),'guest cannot persist');check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'mobile no horizontal overflow');shot(mobile,'04-mobile.png');mobile.locator('[data-paint=violet]').click();mobile.locator('#design').scroll_into_view_if_needed();check(mobile.locator('#try').get_attribute('href')=='/arena/index.html?chassis=atlas&paint=violet','guest can test finish');shot(mobile,'05-mobile-editor.png');mobile.close()
 about=b.new_page(viewport={'width':1440,'height':1000});about.set_content(markup(ROOT/'preview/site/about.html',(ROOT/'preview/site/styles.css').read_text()+(ROOT/'preview/site/tailwind.css').read_text()));shot(about,'06-desarrollador.png');check(about.get_by_role('heading',name='Aulas de Ciudad').is_visible(),'developer profile visible');about.close();check(not errors,'no uncaught page errors: '+str(errors));b.close()
print(f'TOTAL: {count} browser checks passed')
