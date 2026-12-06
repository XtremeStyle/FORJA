"""HTTP regression against a disposable loopback database with demo accounts."""
import json,urllib.request,urllib.error,http.cookiejar,sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
assert base.startswith('http://127.0.0.1:')
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def call(c,path,method='GET',data=None,csrf=True):
 headers={'Accept':'application/json'}
 if method=='POST':
  headers['Content-Type']='application/json'
  if csrf:headers.update({'Origin':base,'X-Forja-Client':'1'})
 try:r=c.open(urllib.request.Request(base+path,method=method,headers=headers,data=json.dumps(data).encode() if method=='POST' else None),timeout=20)
 except urllib.error.HTTPError as e:r=e
 with r:
  raw=r.read();return r.status,json.loads(raw) if raw else None
n=0
def check(q,msg):
 global n
 assert q,msg;n+=1;print(f'PASS {n} | {msg}',flush=True)
a,b,guest=client(),client(),client()
for c,user,pwd in [(a,'atlas_demo','Forja-Atlas-26!'),(b,'lynx_demo','Forja-Lynx-26!')]:check(call(c,'/api/auth/login','POST',{'identifier':user,'password':pwd})[0]==200,'authenticated '+user)
valid={'challenge':'first','program':'R,F,F,L,F,F,F'}
check(call(guest,'/api/academy')[0]==401,'guest progress read rejected')
check(call(guest,'/api/academy/complete','POST',valid)[0]==401,'guest completion rejected')
check(call(a,'/api/academy/complete','POST',valid,csrf=False)[0]==403,'CSRF protected')
check(call(a,'/api/academy')[1]=={'completed':[],'xp':0,'level':1},'zero initial progress')
for d,status,label in [({'challenge':'first','program':'F,F,F'},422,'collision'),({'challenge':'first','program':'R'},422,'unfinished'),({'challenge':'first','program':'eval'},400,'unknown command'),({'challenge':'first','program':','.join(['F']*13)},400,'instruction limit'),({'challenge':'unknown','program':'F'},400,'unknown challenge'),({**valid,'xp':'999'},400,'client-provided XP'),({**valid,'owner':'other'},400,'client-provided owner')]:check(call(a,'/api/academy/complete','POST',d)[0]==status,label+' rejected')
check(call(a,'/api/academy')[1]['xp']==0,'failed submissions award no XP')
code,result=call(a,'/api/academy/complete','POST',valid);check(code==200 and result['newlyCompleted'] and result['progress']['xp']==100,'first completion verified')
code,result=call(a,'/api/academy/complete','POST',valid);check(code==200 and not result['newlyCompleted'] and result['progress']['xp']==100,'idempotent repeat')
check(call(b,'/api/academy')[1]['xp']==0,'isolated pilot progress')
for d in [{'challenge':'route','program':'R,F,F,F,F,F,L,F,F,F,F,F'},{'challenge':'precision','program':'L,F,F,F,R,F,L,F,F,R,F,F'}]:check(call(a,'/api/academy/complete','POST',d)[0]==200,'verified '+d['challenge'])
check(call(a,'/api/academy')[1]=={'completed':['first','precision','route'],'xp':450,'level':4},'server-derived total and level')
check(call(a,'/api/auth/logout','POST',{})[0]==204,'logout')
check(call(a,'/api/academy/complete','POST',valid)[0]==401,'revoked token cannot submit')
print(f'TOTAL: {n} HTTP checks passed')
