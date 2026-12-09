"""Record the served opening and hub scroll for local review."""
import argparse
from pathlib import Path
import subprocess
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('base', nargs='?', default='http://127.0.0.1:8081')
parser.add_argument('--output', type=Path, default=ROOT / 'evidence/opening')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)

with TemporaryDirectory() as scratch, sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium')
    context = browser.new_context(viewport={'width': 1200, 'height': 800}, record_video_dir=scratch,
                                  record_video_size={'width': 1200, 'height': 800})
    page = context.new_page()
    page.goto(args.base)
    page.locator('#forja-opening[open]').wait_for()
    page.locator('#forja-opening').wait_for(state='hidden')
    page.get_by_role('link', name='Jugar como invitado').click()
    page.wait_for_url('**/hub')
    page.locator('.chapter-workshop img').wait_for()
    page.evaluate("document.querySelector('.chapter-workshop').scrollIntoView({behavior: 'smooth'})")
    page.wait_for_function("parseFloat(document.querySelector('.chapter-workshop').style.getPropertyValue('--art-wipe')) > .5")
    page.screenshot(path=args.output / 'scroll-taller.png')
    video = page.video
    context.close()
    browser.close()
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', video.path(), '-c:v', 'libx264',
                    '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
                    str(args.output / 'FORJA-Apertura-y-scroll.mp4')], check=True)

print('PASS | opening and hub captured in Chromium')
