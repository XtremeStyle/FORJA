"""HTTP Career checks against a fresh disposable preview DB."""
import json,urllib.request,urllib.error,http.cookiejar,sys,concurrent.futures
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
assert base.startswith('http://127.0.0.1:')
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def call(c,path,method='GET',data=None,csrf=True):
 h={'Accept':'application/json'}
 if method=='POST':
  h['Content-Type']='application/json'
  if csrf:h.update({'Origin':base,'X-Forja-Client':'1'})
 try:r=c.open(urllib.request.Request(base+path,method=method,headers=h,data=json.dumps(data).encode() if method=='POST' else None),timeout=20)
 except urllib.error.HTTPError as e:r=e
 with r:
  raw=r.read();return r.status,json.loads(raw) if raw else None
n=0
def check(q,msg):
 global n
 assert q,msg;n+=1;print(f'PASS {n} | {msg}',flush=True)
a,b,guest=client(),client(),client()
for c,u,p in [(a,'atlas_demo','Forja-Atlas-26!'),(b,'lynx_demo','Forja-Lynx-26!')]:check(call(c,'/api/auth/login','POST',{'identifier':u,'password':p})[0]==200,'login '+u)
claim={'mission':'first_signal'}
check(call(guest,'/api/career')[0]==401,'guest read rejected');check(call(guest,'/api/career/claim','POST',claim)[0]==401,'guest claim rejected')
check(call(a,'/api/career/claim','POST',claim,False)[0]==403,'CSRF protected');check(call(a,'/api/career/claim','POST',claim)[0]==409,'unearned mission rejected')
check(call(a,'/api/career/claim','POST',{'mission':'unknown'})[0]==400,'unknown mission rejected')
for field in ['xp','owner','reward']:
 check(call(a,'/api/career/claim','POST',{**claim,field:'fake'})[0]==400,'client '+field+' rejected')
check(call(a,'/api/career')[1]['xp']==0,'initial zero XP')
check(call(a,'/api/academy/complete','POST',{'challenge':'first','program':'R,F,F,L,F,F,F'})[0]==200,'complete actual circuit')
check(call(a,'/api/career')[1]['missions'][0]['eligible'],'verified mission available')
code,first=call(a,'/api/career/claim','POST',claim);check(code==200 and first['newlyClaimed'] and first['career']['missions'][0]['claimed'],'award stored')
code,retry=call(a,'/api/career/claim','POST',claim);check(code==200 and not retry['newlyClaimed'] and retry['career']['xp']==100,'duplicate claim idempotent, no XP inflation')
check(not call(b,'/api/career')[1]['missions'][0]['claimed'],'isolation')
check(call(a,'/api/career/claim','POST',{'mission':'graduate'})[0]==409,'graduation still locked')
check(call(a,'/api/auth/logout','POST',{})[0]==204,'logout');check(call(a,'/api/career')[0]==401,'revoked token rejected')
print(f'TOTAL: {n} Career HTTP checks passed')
