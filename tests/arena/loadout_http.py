"""Real SQL-backed API, no fabricated HTTP responses."""
import sys, json, http.cookiejar, urllib.request, urllib.error
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def req(c,path,method='GET',data=None,csrf=True,origin=BASE):
 headers={'Accept':'application/json'}
 if method=='POST':headers.update({'Content-Type':'application/json','Origin':origin,**({'X-Forja-Client':'1'} if csrf else {})})
 try:r=c.open(urllib.request.Request(BASE+path,method=method,headers=headers,data=json.dumps(data or {}).encode() if method=='POST' else None),timeout=20)
 except urllib.error.HTTPError as e:r=e
 raw=r.read();return r.status,json.loads(raw) if raw else None
count=0
def check(ok,msg):
 global count
 assert ok,msg;count+=1;print(f'PASS {count} | {msg}',flush=True)
a,b=client(),client();url='/api/pilot/loadout';v={'chassis':'volt','arena':'neon','difficulty':'hard'};w={'chassis':'specter','arena':'hangar','difficulty':'easy'};default={'chassis':'atlas','arena':'foundry','difficulty':'normal'}
check(req(a,url)[0]==401,'anonymous GET denied');check(req(a,url,'POST',v)[0]==401,'anonymous POST denied')
for c,n in [(a,'Atlas'),(b,'Lynx')]:check(req(c,'/api/auth/login','POST',{'identifier':n.lower()+'_demo','password':f'Forja-{n}-26!'})[0]==200,f'{n} login')
check(req(a,url)==(200,default),'default loadout');check(req(a,url,'POST',v,csrf=False)[0]==403,'CSRF header required');check(req(a,url,'POST',v,origin='https://foreign.invalid')[0]==403,'foreign origin denied');check(req(a,url,'POST',{**v,'pilotId':'b'})[0]==400,'request cannot choose owner');check(req(a,url,'POST',{**v,'arena':'<script>'})[0]==400,'invalid arena denied');check(req(a,url,'POST',v)==(200,v),'save valid favorite');check(req(b,url)==(200,default),'second pilot unaffected');check(req(b,url,'POST',w)==(200,w),'second pilot saves independently');check(req(a,url)==(200,v),'first favorite unchanged');check(req(a,url,'POST',default)==(200,default),'update existing favorite');check(req(b,url)==(200,w),'second favorite unchanged');check(req(a,'/api/auth/logout','POST')[0]==204,'logout');check(req(a,url)[0]==401,'session revoked');print(f'TOTAL: {count} loadout HTTP checks passed')
