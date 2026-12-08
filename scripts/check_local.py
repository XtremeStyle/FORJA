#!/usr/bin/env python3
"""Run local checks using disposable databases and fresh evidence directories."""
import argparse
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
import urllib.request

ROOT = Path(__file__).resolve().parents[1]
HTTP = [
    ('identity', 'tests/http_integration.py'),
    ('loadout', 'tests/arena/loadout_http.py'),
    ('workshop', 'tests/workshop/http_integration.py'),
    ('academy', 'tests/academy/http_integration.py'),
    ('career', 'tests/career/http_integration.py'),
    ('equipment', 'tests/equipment/http_integration.py'),
    ('modules', 'tests/modules/http_integration.py'),
    ('intelligence', 'tests/intelligence/http_integration.py'),
    ('championship', 'tests/championship/http_integration.py'),
    ('contract', 'tests/stack_contract.py'),
    ('story', 'tests/story/http_integration.py'),
]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--browser', action='store_true', help='Also run portal/arena bridge checks (Chromium + Playwright required).')
    parser.add_argument('--browser-only', choices=['portal','arena'], help='Rerun one browser bridge suite after rebuilding.')
    parser.add_argument('--http-only', nargs='+', choices=[name for name,_ in HTTP], help='Rerun selected HTTP suites with the already rebuilt 0.13.0 preview JAR.')
    parser.add_argument('--output', type=Path, help='New output directory; must not exist.')
    args = parser.parse_args()
    output = (args.output or ROOT / 'evidence' / ('local-check-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ'))).resolve()
    output.mkdir(parents=True, exist_ok=False)
    results = []

    def record(name, command, env=None):
        begin = time.monotonic()
        with (output / f'{name}.txt').open('w', encoding='utf-8') as log:
            try:
                code = subprocess.run(command, cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT, timeout=360).returncode
                status = 'pass' if code == 0 else 'fail'
            except subprocess.TimeoutExpired:
                code, status = None, 'timeout'
            except OSError as exc:
                log.write(str(exc)); code, status = None, 'error'
        results.append({'suite': name, 'status': status, 'exit': code, 'seconds': round(time.monotonic()-begin, 2)})
        print(f'{status.upper():7} {name}', flush=True)
        return status == 'pass'

    def with_server(name, script, env=None):
        # Select a free loopback port; a competing bind results in a failed check.
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0)); port = sock.getsockname()[1]
        base = f'http://127.0.0.1:{port}'
        with tempfile.TemporaryDirectory(prefix='forja-qa-') as directory, (output / f'{name}-server.txt').open('w', encoding='utf-8') as log:
            command = ['java', '-jar', 'preview/forja-preview.jar', str(ROOT), str(port), str(Path(directory)/'db')]
            if script != 'tests/stack_contract.py':
                command.append('--demo')
            process = subprocess.Popen(command, cwd=ROOT, stdout=log, stderr=subprocess.STDOUT)
            try:
                until = time.monotonic()+45
                while time.monotonic() < until and process.poll() is None:
                    try:
                        with urllib.request.urlopen(base+'/api/health', timeout=1) as response:
                            body = json.load(response)
                        if body.get('adapter') == 'java-jdbc-local' and body.get('version') == '0.13.0' and process.poll() is None:
                            break
                    except (OSError, ValueError): pass
                    time.sleep(.2)
                else:
                    results.append({'suite': name, 'status':'server_error','exit':process.poll()})
                    print(f'FAIL    {name}: review server not ready', flush=True); return
                command = [sys.executable, script]
                if script == 'tests/stack_contract.py':
                    command += ['--base', base, '--origin', base, '--adapter', 'java-jdbc-local', '--disposable']
                else:
                    command.append(base)
                record(name, command, env)
            finally:
                if process.poll() is None:
                    process.terminate()
                    try: process.wait(timeout=8)
                    except subprocess.TimeoutExpired: process.kill(); process.wait()
    try:
        if args.browser_only:
            name = args.browser_only
            env = os.environ.copy()
            env['FORJA_PORTAL_EVIDENCE' if name == 'portal' else 'FORJA_ARENA_EVIDENCE'] = str(output/name)
            with_server('browser-'+name, 'tests/browser_review.py' if name == 'portal' else 'tests/arena/browser.py', env)
        elif args.http_only:
            for name, script in HTTP:
                if name in args.http_only: with_server('http-'+name, script)
        else:
            build_ok = record('java-sql-parity', ['sh','RECONSTRUIR_PREVIEW.sh'])
            record('frontend-unit', ['node','frontend/scripts/strict-tests.mjs'])
            record('quality-gate-unit', [sys.executable,'-m','unittest','discover','-s','tests','-p','test_*.py'])
            record('arena-unit', ['node','frontend/scripts/strict-tests.mjs','tests/arena/units.mjs','tests/arena/replay.test.mjs','tests/cinematic/units.mjs'])
            record('legacy-regression', ['node','tests/legacy/powerups.mjs'])
            record('public-budget', ['node','frontend/scripts/audit-publish.mjs'])
            if build_ok:
                for name,script in HTTP: with_server('http-'+name, script)
                if args.browser:
                    env = os.environ.copy(); env['FORJA_PORTAL_EVIDENCE'] = str(output/'portal'); with_server('browser-portal', 'tests/browser_review.py', env)
                    env = os.environ.copy(); env['FORJA_ARENA_EVIDENCE'] = str(output/'arena'); with_server('browser-arena', 'tests/arena/browser.py', env)
            else:
                results.append({'suite':'http','status':'blocked','exit':None,'reason':'preview build failed'})
    except OSError as exc:
        results.append({'suite':'runner','status':'error','exit':None,'reason':str(exc)})
    finally:
        report = {'scope':'loopback preview; not Angular/Spring/PostgreSQL or physical devices','browserRequested':args.browser, 'httpOnly':args.http_only, 'browserOnly':args.browser_only,'suites':results}
        (output/'summary.json').write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
        print('Report:',output,flush=True)
    return 0 if results and all(r['status']=='pass' for r in results) else 1

if __name__ == '__main__':
    sys.exit(main())
