#!/usr/bin/env python3
"""Cross-stack acceptance checks, using unique accounts on a disposable loopback DB.
Default expects the real Spring/PostgreSQL adapter, not the review server. No demo accounts required.
This does not replace native browser, HTTPS, concurrency, migration or security testing.
"""
import argparse
import http.cookiejar
import ipaddress
import json
import ssl
import urllib.error
import urllib.request
from urllib.parse import urlsplit
from uuid import uuid4


def loopback_origin(value):
    parsed = urlsplit(value)
    if parsed.scheme not in ('http', 'https') or parsed.hostname not in ('127.0.0.1', 'localhost', '::1') or not parsed.port or parsed.path or parsed.query or parsed.fragment or parsed.username or parsed.password:
        raise argparse.ArgumentTypeError('Use an explicit HTTP or HTTPS loopback origin with port, without path.')
    return value


def review_origin(value):
    parsed = urlsplit(value)
    if parsed.scheme not in ('http', 'https') or not parsed.port or parsed.path or parsed.query or parsed.fragment or parsed.username or parsed.password:
        raise argparse.ArgumentTypeError('Use an explicit HTTP origin with port, without path.')
    if parsed.hostname in ('127.0.0.1', 'localhost', '::1'):
        return value
    if parsed.scheme == 'https':
        raise argparse.ArgumentTypeError('HTTPS test origins must be loopback.')
    try:
        address = ipaddress.ip_address(parsed.hostname)
    except ValueError as error:
        raise argparse.ArgumentTypeError('Review origins must be loopback or a private IPv4 address.') from error
    if address.version != 4 or not any(address in network for network in (ipaddress.ip_network('10.0.0.0/8'), ipaddress.ip_network('172.16.0.0/12'), ipaddress.ip_network('192.168.0.0/16'))):
        raise argparse.ArgumentTypeError('Review origins must be loopback or a private IPv4 address.')
    return value


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', type=loopback_origin, default='http://127.0.0.1:8080')
    parser.add_argument('--origin', type=review_origin, default='http://localhost:4200')
    parser.add_argument('--ca-cert', help='CA for a disposable HTTPS test certificate.')
    parser.add_argument('--adapter', choices=['spring-postgresql', 'java-jdbc-local'], default='spring-postgresql')
    parser.add_argument('--disposable', action='store_true', required=True, help='Confirm the DB is isolated and can be discarded.')
    args = parser.parse_args()
    count = 0
    tls = ssl.create_default_context(cafile=args.ca_cert)

    def check(condition, name):
        nonlocal count
        if not condition:
            raise AssertionError(name)
        count += 1
        print(f'PASS {count} | {name}', flush=True)

    def client():
        return urllib.request.build_opener(urllib.request.ProxyHandler({}), urllib.request.HTTPSHandler(context=tls),
                                         urllib.request.HTTPCookieProcessor(http.cookiejar.CookieJar()))

    def call(c, path, method='GET', data=None, raw=None, csrf=True, origin=None, extra=None):
        headers = {'Accept': 'application/json', **(extra or {})}
        if method == 'POST':
            headers.update({'Content-Type': 'application/json', 'Origin': args.origin if origin is None else origin})
            if csrf:
                headers['X-Forja-Client'] = '1'
        payload = None if method != 'POST' else raw if raw is not None else json.dumps(data or {}).encode()
        try:
            r = c.open(urllib.request.Request(args.base + path, data=payload, headers=headers, method=method), timeout=30)
        except urllib.error.HTTPError as error:
            r = error
        with r:
            body = r.read(1024 * 1024 + 1)
            if len(body) > 1024 * 1024:
                raise AssertionError('Unexpectedly large response')
            try:
                result = json.loads(body) if body else None
            except ValueError:
                result = None
            return r.status, result, r.headers

    a, b, guest = client(), client(), client()
    status, health, headers = call(guest, '/api/health')
    check(status == 200 and isinstance(health, dict) and health.get('adapter') == args.adapter, 'expected adapter (not silently substituted)')
    check('no-store' in headers.get('Cache-Control', ''), 'API responses not cached')
    check(call(guest, '/api/auth/me')[0] == 401, 'anonymous profile denied')
    password = 'Test-' + uuid4().hex
    user_a, user_b = ['qa_' + uuid4().hex[:16] for _ in range(2)]
    registration = lambda name: {'handle': name, 'email': name + '@example.invalid', 'password': password}
    reg = registration(user_a)
    check(call(guest, '/api/auth/register', 'POST', reg, csrf=False)[0] == 403, 'missing CSRF header rejected')
    check(call(guest, '/api/auth/register', 'POST', reg, origin='https://foreign.invalid')[0] == 403, 'foreign origin rejected')
    check(call(guest, '/api/auth/register', 'POST', raw=b'{bad json}')[0] == 400, 'malformed JSON rejected')
    check(call(guest, '/api/auth/register', 'POST', raw=b'{"handle":"' + b'a' * 9000 + b'"}')[0] == 413, 'oversized JSON rejected before domain validation')
    check(call(guest, '/api/auth/register', 'POST', {**reg, 'role': 'ADMIN'})[0] == 400, 'extra privileged fields rejected')
    for c, name in [(a, user_a), (b, user_b)]:
        code, pilot, _ = call(c, '/api/auth/register', 'POST', registration(name))
        check(code == 201 and pilot['handle'] == name and not any('password' in k.lower() or 'token' in k.lower() for k in pilot), 'registered isolated account without exposing secrets')
    check(call(a, '/api/auth/register', 'POST', reg)[0] == 409, 'duplicate account rejected')
    if args.adapter == 'spring-postgresql':
        check(call(a, '/api/auth/login', 'POST', {'identifier': user_a, 'password': password})[0] == 400, 'login requires an email address')
    check(call(a, '/api/auth/login', 'POST', {'identifier': registration(user_a)['email'], 'password': 'incorrect'})[0] == 401, 'wrong password rejected')
    for c, name in [(a, user_a), (b, user_b)]:
        code, pilot, h = call(c, '/api/auth/login', 'POST', {'identifier': registration(name)['email'], 'password': password})
        cookie = h.get('Set-Cookie', '')
        check(code == 200 and pilot['handle'] == name and 'HttpOnly' in cookie and 'SameSite=Lax' in cookie and 'Path=/' in cookie, 'session cookie and correct identity')
    check(call(a, '/api/auth/me')[1]['handle'] == user_a and call(b, '/api/auth/me')[1]['handle'] == user_b, 'independent sessions')
    draft = {'slot': '1', 'name': 'QA Aurora', 'chassis': 'volt', 'paint': 'aurora'}
    check(call(guest, '/api/workshop/save', 'POST', draft)[0] == 401, 'guest cannot save design')
    check(call(a, '/api/workshop/save', 'POST', {**draft, 'pilotId': user_b})[0] == 400, 'client cannot choose owner')
    check(call(a, '/api/workshop/save', 'POST', draft)[:2] == (200, draft), 'save blueprint')
    check(call(a, '/api/workshop')[1] == [draft] and call(b, '/api/workshop')[1] == [], 'design persisted and isolated')
    check(call(b, '/api/workshop/delete', 'POST', {'slot': '1'})[0] == 404, 'cannot delete another account design')
    check(call(a, '/api/workshop/save', 'POST', {**draft, 'name': 'QA Updated'})[0] == 200, 'update design')
    check(call(a, '/api/workshop/delete', 'POST', {'slot': '1'})[0] == 204 and call(a, '/api/workshop')[1] == [], 'delete own design')
    for chassis in ('kestrel', 'gavilan', 'harrier', 'bulldozer', 'brasa', 'cefiro'):
        design = {**draft, 'chassis': chassis}
        favorite = {'chassis': chassis, 'arena': 'foundry', 'difficulty': 'normal'}
        check(call(a, '/api/workshop/save', 'POST', design)[:2] == (200, design), 'garage saves ' + chassis)
        check(call(a, '/api/pilot/loadout', 'POST', favorite)[:2] == (200, favorite), 'favorite saves ' + chassis)
    good = {'challenge': 'first', 'program': 'R,F,F,L,F,F,F'}
    locked, response, _ = call(a, '/api/academy/complete', 'POST', {'challenge': 'route', 'program': 'F'})
    check(locked == 409 and response['code'] == 'CHALLENGE_LOCKED', 'levels unlock in server order')
    check(call(a, '/api/academy/complete', 'POST', {**good, 'xp': '999'})[0] == 400, 'XP cannot be supplied by client')
    check(call(a, '/api/academy/complete', 'POST', {**good, 'program': 'F,F,F'})[0] == 422, 'collision cannot award XP')
    code, result, _ = call(a, '/api/academy/complete', 'POST', good)
    check(code == 200 and result['newlyCompleted'] and result['progress']['xp'] == 100, 'verified completion awards XP')
    code, result, _ = call(a, '/api/academy/complete', 'POST', good)
    check(code == 200 and not result['newlyCompleted'] and result['progress']['xp'] == 100, 'repeating completion cannot duplicate XP')
    check(call(b, '/api/academy')[1]['xp'] == 0, 'progress isolated by account')
    check(call(a, '/api/championship/submit', 'POST', good)[0] == 200, 'verified score')
    def visible():
        return any(row['handle'] == user_a for row in call(guest, '/api/championship/leaderboard')[1]['rows'])
    check(not visible(), 'alias private by default')
    check(call(a, '/api/championship/visibility', 'POST', {'visible': 'yes'})[0] == 200 and visible(), 'explicit opt-in publishes alias')
    check(call(a, '/api/championship/visibility', 'POST', {'visible': 'no'})[0] == 200 and not visible(), 'opt-out immediately removes alias')
    # Capture the old cookie in memory to test server-side revocation, never log it.
    jar = next(handler.cookiejar for handler in a.handlers if isinstance(handler, urllib.request.HTTPCookieProcessor))
    old_cookie = '; '.join(f'{cookie.name}={cookie.value}' for cookie in jar)
    check(bool(old_cookie), 'cookie exists in client')
    check(call(a, '/api/auth/logout', 'POST')[0] == 204, 'logout succeeds')
    check(call(a, '/api/auth/me')[0] == 401 and call(guest, '/api/auth/me', extra={'Cookie': old_cookie})[0] == 401, 'revoked token rejected even if replayed')
    check(call(b, '/api/auth/me')[0] == 200, 'other session unaffected')
    call(b, '/api/auth/logout', 'POST')
    print(f'TOTAL: {count} contract checks passed against {args.adapter}; dispose of the test database.', flush=True)


if __name__ == '__main__':
    main()
