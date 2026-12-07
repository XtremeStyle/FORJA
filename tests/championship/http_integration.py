"""Run against a disposable preview database with --demo; never production."""
import json,urllib.request,urllib.error,http.cookiejar,sys
base=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8811'
assert base.startswith('http://127.0.0.1:')
def client():return urllib.request.build_opener(urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))
def call(c,path,data=None,csrf=True):
 h={'Accept':'application/json'}
 if data is not None:
  h.update({'Content-Type':'application/json','Origin':base})
  if csrf:h['X-Forja-Client']='1'
 try:r=c.open(urllib.request.Request(base+path,method='POST' if data is not None else 'GET',headers=h,data=json.dumps(data).encode() if data is not None else None),timeout=20)
 except urllib.error.HTTPError as e:r=e
 with r:return r.status,json.loads(r.read() or b'null')
n=0
def check(q,msg):
 global n
 assert q,msg;n+=1;print(f'PASS {n} | {msg}',flush=True)
def sub(c,ch,p):return call(c,'/api/championship/submit',{'challenge':ch,'program':p})
def visible(c,value):return call(c,'/api/championship/visibility',{'visible':value})
def me(c):return call(c,'/api/championship/me')[1]
def board():return call(guest,'/api/championship/leaderboard')[1]['rows']
a,b,guest=client(),client(),client();p='R,F,F,L,F,F,F';long=p+',L,R'
check(call(guest,'/api/championship/leaderboard')==(200,{'limit':20,'rows':[]}),'guest sees empty public ranking')
check(call(guest,'/api/championship/me')[0]==401,'guest private profile denied');check(sub(guest,'first',p)[0]==401,'guest submission denied');check(visible(guest,'yes')[0]==401,'guest visibility denied')
for c,name in [(a,'Atlas'),(b,'Volt')]:check(call(c,'/api/auth/login',{'identifier':name.lower()+'_demo','password':'Forja-'+name+'-26!'})[0]==200,'login '+name)
check(me(a)=={'visible':False,'solved':0,'totalSteps':0,'bests':[]},'private default')
check(call(a,'/api/championship/submit',{'challenge':'first','program':p,'steps':'1'})[0]==400,'no client score injection')
check(call(a,'/api/championship/visibility',{'visible':'yes','pilot_id':'other'})[0]==400,'no owner injection')
check(call(a,'/api/championship/visibility',{'visible':'yes'},False)[0]==403,'CSRF guard')
check(sub(a,'first','F,eval')[0]==400,'invalid DSL');check(sub(a,'first','F,F,F')[0]==422,'collision denied');check(me(a)['solved']==0,'invalid submissions leave state untouched')
status,result=sub(a,'first',long);check(status==200 and result['steps']==9 and result['improved'],'server counts longer solution')
check(board()==[],'no public exposure without consent');check(sub(a,'first',p)[1]['improved'],'shorter solution improves');check(not sub(a,'first',long)[1]['improved'] and me(a)['totalSteps']==7,'worse solution cannot overwrite')
check(call(a,'/api/academy')[1]['xp']==0,'league does not award XP');check(me(b)['solved']==0,'account isolation');check(visible(a,'yes')[0]==200,'explicit opt-in')
check(board()==[{'rank':1,'handle':'atlas_demo','solved':1,'totalSteps':7}],'minimal public fields; no email or ID')
sub(b,'first',p);visible(b,'yes');check([r['rank'] for r in board()]==[1,1],'tie shares rank')
sub(b,'sensor','B3,C,E,B3,C,E');check(board()[0]['handle']=='volt_demo' and board()[0]['solved']==2,'more circuits outrank one')
relay='B2,F,E,R,B3,F,E,L,B3,F,E,F';status,result=sub(b,'relay',relay);check(status==200 and result['profile']['solved']==3 and result['steps']==11,'ordered beacon challenge accepted by championship')
check(board()[0]['handle']=='volt_demo' and board()[0]['solved']==3,'six-circuit ranking accepts third verified circuit')
check(visible(a,'no')[0]==200 and all(r['handle']!='atlas_demo' for r in board()) and me(a)['totalSteps']==7,'opt-out removes alias immediately but keeps private best')
check(call(a,'/api/auth/logout',{})[0]==204 and call(a,'/api/championship/me')[0]==401,'logout revokes championship access')
print('TOTAL:',n,'checks passed')
