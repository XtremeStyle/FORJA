"""Real HTTP contract test against a running Java preview; uses isolated temporary credentials."""
import json, http.cookiejar, urllib.request, urllib.error, uuid, sys
BASE=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8787'
jar=http.cookiejar.CookieJar(); opener=urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar));count=0

def request(path, method='GET',data=None,csrf=True,origin=BASE,headers=None,raw=None,client=opener):
    h=dict(headers or {})
    if method=='POST':
        h.update({'Content-Type':'application/json','Origin':origin})
        if csrf:h['X-Forja-Client']='1'
    req=urllib.request.Request(BASE+path,method=method,headers=h,data=raw if raw is not None else json.dumps(data or {}).encode() if method=='POST' else None)
    try:r=client.open(req,timeout=20)
    except urllib.error.HTTPError as e:r=e
    body=r.read(); return r.status, json.loads(body) if body else None, r.headers

def check(value,name):
    global count
    assert value,name;count+=1;print('PASS',count,'|',name,flush=True)

handle='test_'+uuid.uuid4().hex[:10];email=handle+'@example.invalid';password='Test-pass-2026!'
check(request('/api/health')[0]==200,'health')
check(request('/api/auth/me')[0]==401,'anonymous profile denied')
check(request('/api/auth/register','POST',{'handle':handle,'email':email,'password':password},csrf=False)[0]==403,'missing CSRF header')
check(request('/api/auth/register','POST',{'handle':handle,'email':email,'password':password},origin='https://evil.invalid')[0]==403,'foreign origin rejected')
check(request('/api/auth/register','POST',raw=b'{bad json}')[0]==400,'malformed JSON rejected')
check(request('/api/auth/register','POST',raw=b'{"handle":"'+b'a'*9000+b'"}')[0]==413,'oversized request rejected')
status,p,headers=request('/api/auth/register','POST',{'handle':handle,'email':email.upper(),'password':password});check(status==201 and p['email']==email and 'password' not in p,'registration persisted and response excludes secrets')
check(request('/api/auth/register','POST',{'handle':handle.upper(),'email':'other'+email,'password':password})[0]==409,'duplicate handle rejected')
check(request('/api/auth/login','POST',{'identifier':handle,'password':'incorrect'})[0]==401,'wrong password rejected')
status,p,h=request('/api/auth/login','POST',{'identifier':email,'password':password});cookie=h.get('Set-Cookie','');check(status==200 and p['handle']==handle and 'HttpOnly' in cookie and 'SameSite=Lax' in cookie and 'password' not in p,'login sets HttpOnly session cookie')
check(request('/api/auth/me')[1]['handle']==handle,'authenticated profile')
check(request('/api/auth/me',client=urllib.request.build_opener())[0]==401,'other browser has no identity')
check(request('/api/auth/logout','POST')[0]==204,'logout')
check(request('/api/auth/me')[0]==401,'session revoked')
for name in ['Atlas','Lynx','Volt','Specter']:
    s,p,_=request('/api/auth/login','POST',{'identifier':name.lower()+'_demo','password':'Forja-'+name+'-26!'})
    check(s==200 and p['handle']==name.lower()+'_demo',f'{name} demo identity')
    request('/api/auth/logout','POST')
print('TOTAL:',count,'HTTP checks passed')
