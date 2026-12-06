"""Actual Academy source rendered in Chromium; isolated bridge to real Java API."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import base64,re,json,sys,urllib.request,urllib.error,http.cookiejar
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/'evidence/etapa04';BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
assert BASE.startswith('http://127.0.0.1:')
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def api(c,path,options):
 h=dict(options.get('headers',{}));h['Origin']=BASE;m=options.get('method','GET')
 try:r=c.open(urllib.request.Request(BASE+path,method=m,headers=h,data=options.get('body','').encode() if m=='POST' else None),timeout=15)
 except urllib.error.HTTPError as e:r=e
 with r:return {'status':r.status,'body':r.read().decode(),'ok':200<=r.status<300}
markup=(WEB/'academy/index.html').read_text();markup=markup.replace('<link rel="stylesheet" href="/assets/scenes.css">','<style>'+(WEB/'assets/scenes.css').read_text()+'</style>');markup=re.sub(r'<link rel="stylesheet"[^>]*>','',markup);markup=re.sub(r'<script type="module"[^>]*></script>','',markup);markup=markup.replace('/assets/logo.svg','data:image/svg+xml;base64,'+base64.b64encode((WEB/'assets/logo.svg').read_bytes()).decode());markup=markup.replace('</head>','<style>'+(WEB/'workshop/workshop.css').read_text()+(WEB/'academy/academy.css').read_text()+'</style></head>')
js='\n'.join(re.sub(r'\bexport\s+','',re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',(WEB/f'academy/{name}').read_text())) for name in ['challenges.js','app.js'])
def mount(page,c):
 page.expose_binding('__academy_api',lambda source,path,options:api(c,path,options));page.set_content(markup);page.evaluate("() => {window.fetch=async(path,options={})=>{const r=await window.__academy_api(path,{method:options.method,headers:options.headers,body:options.body});return {ok:r.ok,status:r.status,json:async()=>JSON.parse(r.body)}}}");page.add_script_tag(content='(()=>{'+js+'})();');page.wait_for_function("document.querySelector('#account').textContent!=='Comprobando sesión…'");
count=0
def check(q,label):
 global count
 assert q,label;count+=1;print(f'PASS {count} | '+label,flush=True)
def shot(page,name):page.screenshot(path=str(OUT/name),full_page=False,timeout=25000);print('CAPTURE | '+name,flush=True)
def add(page,commands):
 for cmd in commands.split(','):page.locator(f'[data-command="{cmd}"]').click()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);errors=[]
 c=client();assert api(c,'/api/auth/login',{'method':'POST','headers':{'Content-Type':'application/json','X-Forja-Client':'1'},'body':json.dumps({'identifier':'specter_demo','password':'Forja-Specter-26!'})})['status']==200
 page=b.new_page(viewport={'width':1440,'height':1020});page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept());mount(page,c)
 check(page.locator('#xp').inner_text()=='0' and page.locator('#level').inner_text()=='1','SQL-backed initial progress');check(page.locator('.challenge').count()==5 and page.locator('.cell').count()==25,'five puzzles and first map');shot(page,'01-academia.png');add(page,'F,F,F');page.locator('#run').click();page.wait_for_function("document.querySelector('#message').dataset.kind==='error'");check(page.locator('#xp').inner_text()=='0','collision detected; no reward');shot(page,'02-colision.png');page.locator('#clear').click();add(page,'R,F,F,L,F,F,F');check(page.locator('#sequence .block').count()==7,'seven blocks added');shot(page,'03-programa.png');page.locator('#run').click();page.wait_for_function("document.querySelector('#message').textContent.includes('Circuito verificado')");check(page.locator('#xp').inner_text()=='100','server-confirmed XP displayed');check(json.loads(api(c,'/api/academy',{})['body'])['xp']==100,'actual persisted XP');check(page.locator('.cell.goal .robot-marker').count()==1,'robot reached actual goal');shot(page,'04-verificado.png');page.locator('#run').click();page.wait_for_function("document.querySelector('#message').textContent.includes('ya verificado')");check(page.locator('#xp').inner_text()=='100','replay never doubles XP');page.locator('[data-challenge=route]').click();check(page.locator('.cell').count()==36 and page.locator('#limit').inner_text()=='0 / 22','switch to second circuit');add(page,'R,F,F,F,F,F,L,F,F,F,F,F');page.locator('#run').click();page.wait_for_function("document.querySelector('#message').textContent.includes('Circuito verificado')");check(page.locator('#xp').inner_text()=='250' and page.locator('#level').inner_text()=='2','second circuit updates level');shot(page,'05-nivel.png');page.evaluate('window.scrollTo(0,0)');shot(page,'08-progreso.png');page.close()
 page=b.new_page(viewport={'width':1440,'height':1000});page.on('pageerror',lambda e:errors.append(str(e)));mount(page,c);check(page.locator('#xp').inner_text()=='250' and page.locator('#done').inner_text()=='2 / 5','reopened page loads server progress');page.close()
 mobile=b.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True,device_scale_factor=1);mobile.on('pageerror',lambda e:errors.append(str(e)));mount(mobile,client());check(mobile.locator('#xp').inner_text()=='—','guest practice not persistent');check(mobile.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'mobile fits viewport');mobile.locator('.simulator').scroll_into_view_if_needed();shot(mobile,'06-mobile.png');add(mobile,'R,F,F,L,F,F,F');mobile.locator('#run').click();mobile.wait_for_function("document.querySelector('#message').textContent.includes('Práctica completada')");check(mobile.locator('#xp').inner_text()=='—','guest can complete without account or fake XP');shot(mobile,'07-mobile-programa.png');mobile.close();check(not errors,'no uncaught browser errors: '+str(errors));b.close()
print(f'TOTAL: {count} browser checks passed')
