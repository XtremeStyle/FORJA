"""Run the native Web Audio integration checks on a running FORJA instance."""
import argparse
import os
from pathlib import Path
import subprocess
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('base', nargs='?', default='http://127.0.0.1:8081')
args = parser.parse_args()
env = dict(os.environ, FORJA_BROWSER_URL=args.base)
if urlsplit(args.base).scheme == 'https':
    env['FORJA_TEST_TLS'] = '1'
subprocess.run(['node', 'frontend/tests/engine/audio-browser.mjs'], cwd=ROOT, env=env, check=True)
