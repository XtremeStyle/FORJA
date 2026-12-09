"""Exercise local real HTTP API against a disposable DB (not production)."""
import http.cookiejar,json,sys,urllib.request,urllib.error
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
if not BASE.startswith('http://127.0.0.1:'):raise SystemExit('Use a disposable loopback server')
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def call(c,path,method='GET',data=None,csrf=True):
 h={'Accept':'application/json'}
 if method=='POST':
  h['Content-Type']='application/json'
  if csrf:h.update({'Origin':BASE,'X-Forja-Client':'1'})
 try:r=c.open(urllib.request.Request(BASE+path,method=method,headers=h,data=json.dumps(data).encode() if method=='POST' else None),timeout=20)
 except urllib.error.HTTPError as e:r=e
 with r:
  raw=r.read();return r.status,json.loads(raw) if raw else None
count=0
def check(ok,msg):
 global count
 assert ok,msg;count+=1;print(f'PASS {count} | {msg}',flush=True)
a,b,g=client(),client(),client();p='/api/workshop/modules'
for c,user,pwd in [(a,'atlas_demo','Forja-Atlas-26!'),(b,'lynx_demo','Forja-Lynx-26!')]:check(call(c,'/api/auth/login','POST',{'identifier':user,'password':pwd})[0]==200,'login '+user)
base={'slot':'1','mobility':'agile','endurance':'standard'}
check(call(g,p)[0]==401,'anonymous get blocked');check(call(g,p,'POST',base)[0]==401,'anonymous write blocked');check(call(a,p,'POST',base,False)[0]==403,'CSRF blocked')
check(call(a,p,'POST',base)[0]==404,'must save blueprint first')
check(call(a,'/api/workshop/save','POST',{'slot':'1','name':'Atlas Test','chassis':'atlas','paint':'factory'})[0]==200,'saved blueprint')
check(call(b,p,'POST',base)[0]==404,'other account cannot use owner slot')
code,profile=call(a,p);check(code==200 and profile['budget']==3 and len(profile['catalog'])==6,'catalog and point cap')
check(sum(m['unlocked'] for m in profile['catalog'])==4,'initial unlocks')
check(call(a,p,'POST',{**base,'mobility':'sprint'})[0]==409,'locked module rejected')
check(call(a,p,'POST',{**base,'mobility':'sprint','endurance':'fortress'})[0]==400,'over budget rejected')
check(call(a,p,'POST',{**base,'mobility':'reserve'})[0]==400,'wrong category rejected')
check(call(a,p,'POST',{**base,'hpDelta':'500'})[0]==400,'client stats rejected')
check(call(a,p,'POST',{**base,'pilotId':'other'})[0]==400,'owner override rejected')
code,profile=call(a,p,'POST',base);check(code==200 and profile['configurations']==[base],'save module')
check(call(a,p)[1]['configurations']==[base],'read back saved module')
check(call(b,p)[1]['configurations']==[],'owner isolation')
check(call(a,'/api/academy/complete','POST',{'challenge':'first','program':'R,F,F,L,F,F,F'})[0]==200,'first academy circuit unlocks Route')
check(call(a,'/api/academy/complete','POST',{'challenge':'route','program':'R,F,F,F,F,F,L,F,F,F,F,F'})[0]==200,'verified academy circuit')
check(call(a,'/api/career/claim','POST',{'mission':'navigator'})[0]==200,'claim unlock')
advanced={**base,'mobility':'sprint','endurance':'reserve'}
check(call(a,p,'POST',advanced)[1]['configurations']==[advanced],'unlocked module persists')
check(call(a,'/api/workshop/delete','POST',{'slot':'1'})[0]==204 and call(a,p)[1]['configurations']==[],'delete cascades')
check(call(a,'/api/auth/logout','POST',{})[0]==204 and call(a,p)[0]==401,'session revocation')
print(f'TOTAL: {count} HTTP checks passed')
