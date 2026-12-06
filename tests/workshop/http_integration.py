"""Run only against a disposable local preview DB seeded with demo accounts."""
import urllib.request,urllib.error,http.cookiejar,json,sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
if not base.startswith('http://127.0.0.1:'):raise SystemExit('Loopback only; use a disposable database.')
passed=0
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

def check(value,desc):
 global passed
 assert value,desc;passed+=1;print(f'PASS {passed} | {desc}',flush=True)
a,b,guest=client(),client(),client()
for c,user,pwd in [(a,'atlas_demo','Forja-Atlas-26!'),(b,'lynx_demo','Forja-Lynx-26!')]:check(call(c,'/api/auth/login','POST',{'identifier':user,'password':pwd})[0]==200,'authenticated '+user)
v={'slot':'1','name':'Aurora Uno','chassis':'volt','paint':'aurora'}
check(call(guest,'/api/workshop')[0]==401,'anonymous list rejected')
check(call(guest,'/api/workshop/save','POST',v)[0]==401,'anonymous save rejected')
check(call(a,'/api/workshop/save','POST',v,csrf=False)[0]==403,'CSRF header/origin required')
check(call(a,'/api/workshop')[1]==[],'new pilot list empty')
check(call(a,'/api/workshop/save','POST',v)==(200,v),'create valid blueprint')
check(call(a,'/api/workshop')[1]==[v],'list returns saved configuration')
check(call(b,'/api/workshop')[1]==[],'other pilot isolated')
check(call(b,'/api/workshop/delete','POST',{'slot':'1'})[0]==404,'other pilot cannot delete owner design')
for changes,desc in [({'slot':'6'},'sixth slot'),({'chassis':'invalid'},'unknown chassis'),({'paint':'#ffffff'},'arbitrary color'),({'name':'<svg>'},'markup'),({'pilot_id':'other'},'unexpected owner field'),({'damage':'999'},'unexpected combat stat')]:check(call(a,'/api/workshop/save','POST',{**v,**changes})[0]==400,desc+' rejected')
v2={**v,'name':'Titán Azul','paint':'ocean'}
check(call(a,'/api/workshop/save','POST',v2)==(200,v2),'update chosen slot')
check(call(a,'/api/workshop')[1]==[v2],'no duplicate after update')
check(call(b,'/api/workshop/save','POST',v)==(200,v),'same slot for other account')
check(call(a,'/api/workshop/delete','POST',{'slot':'1'})[0]==204,'delete succeeds')
check(call(a,'/api/workshop')[1]==[] and call(b,'/api/workshop')[1]==[v],'delete scoped to owner')
check(call(b,'/api/workshop/delete','POST',{'slot':'1'})[0]==204,'cleanup test data')
check(call(a,'/api/auth/logout','POST',{})[0]==204,'logout')
check(call(a,'/api/workshop')[0]==401,'revoked session rejected')
print(f'TOTAL: {passed} HTTP checks passed')
