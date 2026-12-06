"""Equipment API integration against a disposable SQL database."""
import json,urllib.request,urllib.error,http.cookiejar,sys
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
a,b,g=client(),client(),client()
for c,u,p in [(a,'atlas_demo','Forja-Atlas-26!'),(b,'lynx_demo','Forja-Lynx-26!')]:check(call(c,'/api/auth/login','POST',{'identifier':u,'password':p})[0]==200,'login '+u)
p='/api/equipment';defaults={'plate':'standard','signature':'none'};cadet={'plate':'cadet','signature':'none'}
check(call(g,p)[0]==401,'guest read forbidden');check(call(g,p,'POST',defaults)[0]==401,'guest write forbidden');check(call(a,p)[1]['equipped']==defaults,'starter selection')
check(call(a,p,'POST',cadet,False)[0]==403,'CSRF rejected');check(call(a,p,'POST',cadet)[0]==409,'locked item rejected');check(call(a,p,'POST',{'plate':'none','signature':'standard'})[0]==400,'wrong slot rejected');check(call(a,p,'POST',{**defaults,'owner':'other'})[0]==400,'owner injection rejected')
check(call(a,'/api/academy/complete','POST',{'challenge':'first','program':'R,F,F,L,F,F,F'})[0]==200,'complete circuit');check(call(a,p,'POST',cadet)[0]==409,'claim required');check(call(a,'/api/career/claim','POST',{'mission':'first_signal'})[0]==200,'claim mission');check(call(a,p,'POST',cadet)[1]['equipped']==cadet,'equip earned item');check(call(a,p)[1]['equipped']==cadet,'read saved identity');check(call(b,p)[1]['equipped']==defaults,'account isolation');check(call(b,p,'POST',cadet)[0]==409,'cannot equip another account reward');check(call(a,p,'POST',defaults)[1]['equipped']==defaults,'reset to defaults');check(call(a,'/api/auth/logout','POST',{})[0]==204,'logout');check(call(a,p)[0]==401,'revoked session rejected');print(f'TOTAL: {n} equipment HTTP checks passed')
