"""Rendered application source and real HTTP API; browser navigation blocked in sandbox.
The bridge inlines unchanged modules (except injection of the selected URL query and static assets).
Use disposable database; screenshots contain only seeded demo aliases and test results.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,json,sys,urllib.request,urllib.error,http.cookiejar
ROOT=Path(__file__).resolve().parents[2];WEB=ROOT/'frontend/public';OUT=ROOT/'evidence/etapa11';BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8811'
assert BASE.startswith('http://127.0.0.1:')
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def api(c,path,options={}):
 h=dict(options.get('headers',{}));h['Origin']=BASE;m=options.get('method','GET')
 try:r=c.open(urllib.request.Request(BASE+path,method=m,headers=h,data=options.get('body','').encode() if m=='POST' else None),timeout=15)
 except urllib.error.HTTPError as e:r=e
 with r:return {'status':r.status,'body':r.read().decode(),'ok':200<=r.status<300}
def login(c,name):return api(c,'/api/auth/login',{'method':'POST','headers':{'Content-Type':'application/json','X-Forja-Client':'1'},'body':json.dumps({'identifier':name.lower()+'_demo','password':f'Forja-{name}-26!'})})['status']==200
def script(files):return '\n'.join(re.sub(r'\bexport\s+','',re.sub(r'import\s+\{[^}]+\}\s+from\s+[\'\"][^\'\"]+[\'\"];?','',(WEB/name).read_text())) for name in files)
def mount(page,c,kind,query=''):
 html=(WEB/f'{kind}/index.html').read_text();html=re.sub(r'<link rel="stylesheet"[^>]*>','',html);html=re.sub(r'<script type="module"[^>]*></script>','',html);html=html.replace('/assets/logo.svg','data:image/svg+xml;base64,'+base64.b64encode((WEB/'assets/logo.svg').read_bytes()).decode());html=html.replace('</head>','<style>'+(WEB/'workshop/workshop.css').read_text()+(WEB/f'{kind}/{kind}.css').read_text()+'</style></head>')
 files=['academy/challenges.js']+(['championship/model.js'] if kind=='championship' else [])+[f'{kind}/app.js'];js=script(files).replace('new URLSearchParams(location.search)','new URLSearchParams('+json.dumps(query)+')')
 page.expose_binding('__league_api',lambda source,path,options:api(c,path,options));page.set_content(html);page.evaluate("() => {window.fetch=async(path,options={})=>{const r=await window.__league_api(path,{method:options.method,headers:options.headers,body:options.body});return {ok:r.ok,status:r.status,json:async()=>JSON.parse(r.body)}}}");page.add_script_tag(content='(()=>{'+js+'})();');page.wait_for_function("!document.querySelector('#account').textContent.includes('Consultando')&&!document.querySelector('#account').textContent.includes('Comprobando')")
n=0
def check(q,s):
 global n
 assert q,s;n+=1;print(f'PASS {n} | {s}',flush=True)
def shot(page,name,full=False):page.screenshot(path=str(OUT/name),full_page=full,animations='disabled',timeout=25000);print('CAPTURE | '+name,flush=True)
def add(page,commands):
 for cmd in commands.split(','):page.locator(f'[data-command="{cmd}"]').click()
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);errors=[]
 def page(c,kind,query='',mobile=False):
  v=b.new_page(viewport={'width':390,'height':844} if mobile else {'width':1440,'height':1080},is_mobile=mobile,has_touch=mobile);v.on('pageerror',lambda e:errors.append(str(e)));v.emulate_media(reduced_motion='reduce');v.on('dialog',lambda d:d.accept());mount(v,c,kind,query);return v
 a=client();assert login(a,'Specter');v=page(a,'championship');check(v.locator('#solved').inner_text()=='0 / 6' and not v.locator('#visibility').is_checked(),'private league profile loaded');check(v.locator('.trial').count()==6,'six trial links');check('league=1&challenge=sensor' in v.locator('.trial').filter(has_text='Decisión autónoma').get_attribute('href'),'links specify league mode and challenge');v.close()
 v=page(a,'academy','?league=1&challenge=sensor');check(v.locator('#league-banner').is_visible() and v.locator('#challenge-name').inner_text()=='Decisión autónoma','league entry preserves selected trial');add(v,'B3,C,E,B3,C,E');v.locator('#run').click();v.wait_for_function("document.querySelector('#message').textContent.includes('Nueva marca verificada')");check(v.locator('#done').inner_text()=='1 / 6' and v.locator('#xp').inner_text()=='6','server verified six executed steps');check(v.locator('.cell.goal .robot-marker').count()==1,'robot reaches actual grid goal');v.evaluate('window.scrollTo(0,0)');shot(v,'02-prueba-verificada.png');v.locator('#run').click();v.wait_for_function("document.querySelector('#message').textContent.includes('mejor marca se conserva')");check(v.locator('#xp').inner_text()=='6','repeat cannot inflate score');check(json.loads(api(a,'/api/academy')['body'])['xp']==0,'no additional XP in championship');v.close()
 v=page(a,'championship');check(v.locator('#solved').inner_text()=='1 / 6' and v.locator('#steps').inner_text()=='6','personal best persisted after navigation');check('specter_demo' not in v.locator('#rows').inner_text(),'private result excluded from ranking');v.locator('#visibility').check();check(v.locator('#save-visibility').is_enabled(),'explicit save required');v.locator('#save-visibility').click();v.wait_for_function("document.querySelector('#message').textContent.includes('alias público')");check('specter_demo' in v.locator('#rows').inner_text(),'opted-in alias appears from real API');check('demo.invalid' not in v.locator('#rows').inner_text(),'no email on public board');v.evaluate('window.scrollTo(0,0)');shot(v,'01-championship.png',True);v.locator('.board-section').scroll_into_view_if_needed();shot(v,'03-clasificacion.png');v.close()
 m=page(a,'championship',mobile=True);check(m.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'mobile no horizontal overflow');shot(m,'04-mobile.png');m.locator('.board-section').scroll_into_view_if_needed();shot(m,'05-mobile-ranking.png');m.locator('#visibility').uncheck();m.locator('#save-visibility').click();m.wait_for_function("document.querySelector('#message').textContent.includes('Alias retirado')");check('specter_demo' not in m.locator('#rows').inner_text() and m.locator('#solved').inner_text()=='1 / 6','opt-out hides alias but keeps record');m.close()
 v=page(client(),'championship');check(v.locator('#visibility').is_disabled() and v.locator('#login').is_visible(),'guests cannot publish alias');check('volt_demo' in v.locator('#rows').inner_text(),'guest can view explicitly public ranking');v.close()
 m=page(client(),'academy','?league=1&challenge=first',True);check(m.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),'academy competition fits mobile');add(m,'R,F,F,L,F,F,F');m.locator('#run').click();m.wait_for_function("document.querySelector('#message').dataset.kind==='ok'");check('Inicia sesión' in m.locator('#message').inner_text() and m.locator('#xp').inner_text()=='—','guest can practice locally without persistent score');m.close();check(not errors,'no browser errors '+str(errors));b.close()
print('TOTAL:',n,'checks passed')
