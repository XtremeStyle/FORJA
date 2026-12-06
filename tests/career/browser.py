"""Actual Career HTML/CSS/JS in Chromium, with a real API bridge (sandbox navigation restriction)."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,re,json,sys,urllib.request,urllib.error,http.cookiejar
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/'evidence/etapa05';BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
assert BASE.startswith('http://127.0.0.1:')
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def api(c,path,options={}):
 h=dict(options.get('headers',{}));h['Origin']=BASE;m=options.get('method') or 'GET'
 try:r=c.open(urllib.request.Request(BASE+path,method=m,headers=h,data=(options.get('body') or '').encode() if m=='POST' else None),timeout=15)
 except urllib.error.HTTPError as e:r=e
 with r:return {'status':r.status,'body':r.read().decode(),'ok':200<=r.status<300}
def post(c,path,data):return api(c,path,{'method':'POST','headers':{'Content-Type':'application/json','X-Forja-Client':'1'},'body':json.dumps(data)})
markup=(WEB/'career/index.html').read_text();markup=markup.replace('<link rel="stylesheet" href="/assets/scenes.css">','<style>'+(WEB/'assets/scenes.css').read_text()+'</style>');markup=re.sub(r'<link rel="stylesheet"[^>]*>','',markup);markup=re.sub(r'<script type="module"[^>]*></script>','',markup);markup=markup.replace('/assets/logo.svg','data:image/svg+xml;base64,'+base64.b64encode((WEB/'assets/logo.svg').read_bytes()).decode());markup=markup.replace('</head>','<style>'+(WEB/'workshop/workshop.css').read_text()+(WEB/'career/career.css').read_text()+'</style></head>')
js='\n'.join(re.sub(r'\bexport\s+','',re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',(WEB/f'career/{name}').read_text())) for name in ['model.js','app.js'])
def mount(page,c):
 page.expose_binding('__career_api',lambda source,path,options:api(c,path,options));page.set_content(markup);page.evaluate("() => {window.fetch=async(path,options={})=>{const r=await window.__career_api(path,{method:options.method,headers:options.headers,body:options.body});return {ok:r.ok,status:r.status,json:async()=>JSON.parse(r.body)}}}");page.add_script_tag(content='(()=>{'+js+'})();');page.wait_for_function("document.querySelector('#account').textContent!=='Comprobando sesión…'")
n=0
def check(q,label):
 global n
 assert q,label;n+=1;print(f'PASS {n} | {label}',flush=True)
def shot(page,name):page.screenshot(path=str(OUT/name),timeout=20000);print('CAPTURE | '+name,flush=True)
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);errors=[];c=client();assert post(c,'/api/auth/login',{'identifier':'specter_demo','password':'Forja-Specter-26!'})['status']==200
 page=b.new_page(viewport={'width':1440,'height':1020});page.on('pageerror',lambda e:errors.append(str(e)));mount(page,c)
 check(page.locator('#xp').inner_text()=='0' and page.locator('.mission.locked').count()==4,'locked missions from SQL');shot(page,'01-career.png');page.close()
 assert post(c,'/api/academy/complete',{'challenge':'first','program':'R,F,F,L,F,F,F'})['status']==200
 page=b.new_page(viewport={'width':1440,'height':1020});page.on('pageerror',lambda e:errors.append(str(e)));mount(page,c);check(page.locator('.mission.ready').count()==1 and page.locator('#xp').inner_text()=='100','first verified mission appears');shot(page,'02-mision-disponible.png');page.locator('[data-claim=first_signal]').click();page.wait_for_function("document.querySelector('#message').dataset.kind==='ok'");check(page.locator('#owned').inner_text()=='1' and page.locator('.inventory:not(.locked)').count()==1,'claim updates inventory');check(json.loads(api(c,'/api/career')['body'])['missions'][0]['claimed'],'actual SQL-backed reward');page.locator('.collection').scroll_into_view_if_needed();shot(page,'03-insignia.png');page.close()
 for ch,program in [('route','R,F,F,F,F,F,L,F,F,F,F,F'),('precision','L,F,F,F,R,F,L,F,F,R,F,F')]:assert post(c,'/api/academy/complete',{'challenge':ch,'program':program})['status']==200
 page=b.new_page(viewport={'width':1440,'height':1020});page.on('pageerror',lambda e:errors.append(str(e)));mount(page,c);check(page.locator('#level').inner_text()=='4' and page.locator('#xp').inner_text()=='450','graduation is server derived');check(page.locator('#owned').inner_text()=='1','previous reward restored');page.locator('[data-claim=graduate]').click();page.wait_for_function("document.querySelector('#owned').textContent==='2'");shot(page,'04-graduacion.png');page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1);mobile.on('pageerror',lambda e:errors.append(str(e)));mount(mobile,c);check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'mobile fits width');shot(mobile,'05-mobile-career.png');mobile.locator('.mission-section').scroll_into_view_if_needed();shot(mobile,'06-mobile-misiones.png');mobile.close()
 guest=b.new_page(viewport={'width':1440,'height':1020});guest.on('pageerror',lambda e:errors.append(str(e)));mount(guest,client());check(guest.locator('#xp').inner_text()=='—' and guest.locator('.mission.guest').count()==4,'guest preview without fake progress');shot(guest,'07-invitado.png');guest.close();check(not errors,'no uncaught browser errors: '+str(errors));b.close()
print(f'TOTAL: {n} Career browser checks passed')
