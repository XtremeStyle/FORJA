"""Exercise personal campaign checkpoints against a disposable FORJA server."""
from concurrent.futures import ThreadPoolExecutor
from http.cookiejar import CookieJar
import json
import sys
from urllib.error import HTTPError
from urllib.request import HTTPCookieProcessor, Request, build_opener
from uuid import uuid4

base = sys.argv[1]
origin = sys.argv[2] if len(sys.argv) > 2 else base


def client():
    return build_opener(HTTPCookieProcessor(CookieJar()))


def call(browser, path, body=None):
    headers = {'Accept': 'application/json'}
    data = None
    if body is not None:
        headers.update({'Content-Type': 'application/json', 'Origin': origin, 'X-Forja-Client': '1'})
        data = json.dumps(body).encode()
    try:
        response = browser.open(Request(base + path, data, headers), timeout=20)
    except HTTPError as error:
        response = error
    with response:
        data = response.read()
        return response.status, json.loads(data) if data else None


def login(browser, name, password):
    assert call(browser, '/api/auth/login', {'identifier': name + '@example.invalid', 'password': password})[0] == 200


def pilot():
    browser = client()
    name = 'Story' + uuid4().hex[:12]
    password = 'Story-' + uuid4().hex
    assert call(browser, '/api/auth/register', {'handle': name, 'email': name+'@example.invalid', 'password': password})[0] == 201
    login(browser, name, password)
    status, progress = call(browser, '/api/story')
    assert status == 200 and progress['completed'] == 0
    return browser, progress['pilot'], name, password


def checkpoint(browser, identity, chapter):
    return call(browser, '/api/story', {'expectedPilot': identity, 'chapter': str(chapter)})


guest = client()
assert call(guest, '/api/story')[0] == 401
assert checkpoint(guest, 'guest', 1)[0] == 401
first, first_id, name, password = pilot()
second, second_id, _, _ = pilot()
assert checkpoint(first, second_id, 1)[0] == 409
assert checkpoint(first, first_id, 2)[0] == 409
assert checkpoint(first, first_id, 7)[0] == 400
before = call(first, '/api/career')
assert before[0] == 200

with ThreadPoolExecutor(max_workers=2) as pool:
    requests = [pool.submit(checkpoint, first, first_id, 1) for _ in range(2)]
    assert [job.result() for job in requests] == [(200, {'pilot': first_id, 'completed': 1, 'fullReview': False})] * 2

for chapter in range(2, 7):
    assert checkpoint(first, first_id, chapter) == (200, {'pilot': first_id, 'completed': chapter, 'fullReview': False})
assert checkpoint(first, first_id, 2) == (200, {'pilot': first_id, 'completed': 6, 'fullReview': False})
assert call(second, '/api/story') == (200, {'pilot': second_id, 'completed': 0, 'fullReview': False})
assert call(first, '/api/career') == before
assert call(first, '/api/auth/logout', {})[0] == 204
assert call(first, '/api/story')[0] == 401
login(first, name, password)
assert call(first, '/api/story') == (200, {'pilot': first_id, 'completed': 6, 'fullReview': False})
print('PASS | guest isolation, sequential checkpoints, overlapping writes, retries, separate accounts, career unchanged and reload')
