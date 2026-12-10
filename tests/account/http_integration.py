"""Use a disposable PostgreSQL database and capture account links on loopback."""
from http.cookiejar import CookieJar
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
from queue import Queue
import socket
import subprocess
import tempfile
from threading import Thread
from time import monotonic, sleep
from urllib.error import HTTPError, URLError
from urllib.parse import parse_qs, urlsplit
from urllib.request import HTTPCookieProcessor, Request, build_opener
from uuid import uuid4

mail = Queue()


class Capture(BaseHTTPRequestHandler):
    def do_POST(self):
        if self.headers.get('Authorization') != 'Bearer disposable-test-key':
            self.send_error(401)
            return
        mail.put(json.loads(self.rfile.read(int(self.headers['Content-Length']))))
        self.send_response(202)
        self.end_headers()

    def log_message(self, *args):
        pass


def client():
    return build_opener(HTTPCookieProcessor(CookieJar()))


def call(browser, base, path, body=None, origin=None):
    headers = {'Accept': 'application/json'}
    data = None
    if body is not None:
        headers.update({'Content-Type': 'application/json', 'Origin': origin or base, 'X-Forja-Client': '1'})
        data = json.dumps(body).encode()
    try:
        response = browser.open(Request(base + path, data, headers), timeout=12)
    except HTTPError as error:
        response = error
    with response:
        payload = response.read()
        return response.status, json.loads(payload) if payload else None


def check(base):
    account = client()
    guest = client()
    name = 'Mail' + uuid4().hex[:12]
    email = name.lower() + '@example.invalid'
    password = 'Account-' + uuid4().hex
    new_password = 'Updated-' + uuid4().hex
    credentials = {'identifier': email, 'password': password}
    assert call(account, base, '/api/auth/register', {'handle': name, 'email': email, 'password': password})[0] == 201
    assert call(account, base, '/api/auth/login', credentials)[0] == 200
    assert call(guest, base, '/api/account/request-verification', {})[0] == 401
    assert call(guest, base, '/api/account/request-reset', {'email': email}, origin='https://foreign.invalid')[0] == 403
    assert call(guest, base, '/api/account/request-reset', {'email': 'missing@example.invalid'}) == (202, None)
    assert call(account, base, '/api/account/request-verification', {}) == (202, None)
    confirmation = mail.get(timeout=8)
    assert confirmation['to'] == email and confirmation['template'] == 'verify'
    confirm_token = parse_qs(urlsplit(confirmation['url']).fragment)['token'][0]
    assert call(guest, base, '/api/account/verify', {'token': confirm_token})[0] == 204
    assert call(guest, base, '/api/account/verify', {'token': confirm_token})[0] == 400
    assert call(guest, base, '/api/account/request-reset', {'email': email}) == (202, None)
    recovery = mail.get(timeout=8)
    assert recovery['to'] == email and recovery['template'] == 'reset'
    recover_token = parse_qs(urlsplit(recovery['url']).fragment)['token'][0]
    assert call(guest, base, '/api/account/verify', {'token': recover_token})[0] == 400
    assert call(guest, base, '/api/account/reset', {'token': recover_token, 'password': 'short'})[0] == 400
    assert call(guest, base, '/api/account/reset', {'token': recover_token, 'password': new_password})[0] == 204
    assert call(guest, base, '/api/account/reset', {'token': recover_token, 'password': new_password})[0] == 400
    assert call(account, base, '/api/auth/me')[0] == 401
    assert call(account, base, '/api/auth/login', credentials)[0] == 401
    assert call(account, base, '/api/auth/login', {**credentials, 'password': new_password})[0] == 200
    print('PASS | private delivery, active session required for verification, single-use links, credential replacement and session revocation')


if __name__ == '__main__':
    with ThreadingHTTPServer(('127.0.0.1', 0), Capture) as webhook, socket.socket() as unused:
        unused.bind(('127.0.0.1', 0))
        port = unused.getsockname()[1]
        unused.close()
        Thread(target=webhook.serve_forever, daemon=True).start()
        base = f'http://127.0.0.1:{port}'
        environment = dict(os.environ, PORT=str(port), SERVER_ADDRESS='127.0.0.1',
                           FORJA_COOKIE_SECURE='false', FORJA_PUBLIC_ORIGIN=base,
                           FORJA_MAIL_API_KEY='disposable-test-key',
                           FORJA_MAIL_WEBHOOK=f'http://127.0.0.1:{webhook.server_port}/capture')
        with tempfile.TemporaryFile(mode='w+t') as log:
            spring = subprocess.Popen(['java', '-jar', str(Path('backend/target/forja-api.jar'))], env=environment,
                                      stdout=log, stderr=subprocess.STDOUT)
            try:
                deadline = monotonic() + 60
                while monotonic() < deadline and spring.poll() is None:
                    try:
                        if call(client(), base, '/api/health')[0] == 200:
                            break
                    except (URLError, TimeoutError):
                        sleep(.25)
                else:
                    log.seek(0)
                    raise RuntimeError(log.read())
                check(base)
            finally:
                spring.terminate()
                spring.wait(timeout=15)
                webhook.shutdown()
