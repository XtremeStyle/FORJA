"""Disposable Java/JDBC backend integration: verified advanced Academy and Career."""
import json,urllib.request,urllib.error,http.cookiejar,sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8790'
assert base.startswith('http://127.0.0.1:')
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def call(c,path,method='GET',data=None):
 headers={'Accept':'application/json'}
 if method=='POST':headers.update({'Content-Type':'application/json','Origin':base,'X-Forja-Client':'1'})
 try:r=c.open(urllib.request.Request(base+path,method=method,headers=headers,data=json.dumps(data).encode() if method=='POST' else None),timeout=20)
 except urllib.error.HTTPError as e:r=e
 with r:return r.status,json.loads(r.read() or b'null')
n=0
def check(q,msg):
 global n
 assert q,msg;n+=1;print(f'PASS {n} | {msg}',flush=True)
def submit(c,id,program):return call(c,'/api/academy/complete','POST',{'challenge':id,'program':program})
a,b,guest=client(),client(),client()
for c,robot in [(a,'Volt'),(b,'Lynx')]:check(call(c,'/api/auth/login','POST',{'identifier':robot.lower()+'_demo','password':'Forja-'+robot+'-26!'})[0]==200,'authenticated '+robot)
orbital='B3,F,E,B3,F,E,R,B3,F,E';smart='B3,C,E,B3,C,E'
check(submit(guest,'cycles',orbital)[0]==401,'guest cannot submit')
check(call(a,'/api/academy')[1]['xp']==0,'initial progress')
check(submit(a,'cycles',orbital)[0]==409,'advanced circuit stays locked')
check(call(a,'/api/career/claim','POST',{'mission':'graduate'})[0]==409,'graduation requires verified prior circuits')
for level, solution in [('first','R,F,F,L,F,F,F'),('route','R,F,F,F,F,F,L,F,F,F,F,F'),('precision','L,F,F,F,R,F,L,F,F,R,F,F')]:
 check(submit(a,level,solution)[0]==200,'unlocked '+level)
status,r=submit(a,'cycles',orbital);check(status==200 and r['newlyCompleted'] and r['progress']['xp']==650,'loop reward')
for prog in ['B2,E','B2,B2,B2,F,E,E,E','B3,F','E,F','B3,B3,'+'F,'*8+'E,E','F,eval']:
 check(submit(a,'sensor',prog)[0]==400,'rejects '+prog)
check(submit(a,'sensor','F,F,R,F,F,F')[0]==422,'sensor objective enforced')
check(submit(a,'sensor','F,F,F')[0]==422,'collision rejected')
check(call(a,'/api/academy')[1]['xp']==650,'sensor errors grant no XP')
status,r=submit(a,'sensor',smart);check(status==200 and r['newlyCompleted'] and r['progress']['xp']==900,'sensor reward')
relay='B2,F,E,R,B3,F,E,L,B3,F,E,F';relay_without_cycle='F,F,R,F,F,F,L,F,F,F,F'
check(submit(a,'relay',relay_without_cycle)[0]==422,'relay checkpoint and cycle objective enforced')
status,r=submit(a,'relay',relay);check(status==200 and r['newlyCompleted'] and r['progress']['xp']==1200,'ordered beacon relay reward')
status,r=submit(a,'sensor',smart);check(status==200 and not r['newlyCompleted'] and r['progress']['xp']==1200,'repeat idempotent')
check(call(b,'/api/academy')[1]['xp']==0,'separate accounts')
status,r=call(a,'/api/career');check(status==200 and r['completed']==6 and r['total']==6 and r['xp']==1200,'career integrates six circuits')
check(call(a,'/api/auth/logout','POST',{})[0]==204,'logout')
check(submit(a,'cycles',orbital)[0]==401,'revoked session')
print('TOTAL:',n,'checks passed')
