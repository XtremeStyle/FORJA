"""Exercise the current opening and its lifecycle on the served Angular app."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('base', nargs='?', default='http://127.0.0.1:8081')
parser.add_argument('--output', type=Path, default=ROOT / 'evidence/opening')
args = parser.parse_args()
args.output.mkdir(parents=True, exist_ok=True)

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium')
    page = browser.new_page(viewport={'width': 1440, 'height': 900})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(args.base)
    dialog = page.locator('#forja-opening')
    dialog.locator('[data-intro-skip]').wait_for()
    assert dialog.locator('.opening-sparks i').count() == 24
    assert page.evaluate('document.activeElement.matches("[data-intro-skip]")')
    assert page.evaluate('document.documentElement.style.overflow') == 'hidden'
    page.screenshot(path=args.output / '01-opening.png')
    dialog.wait_for(state='hidden')
    assert page.evaluate('document.documentElement.style.overflow') == ''
    assert dialog.locator('.opening-sparks').count() == 0
    assert page.get_by_role('link', name='Iniciar sesión').first.is_visible()
    page.screenshot(path=args.output / '02-portal.png')

    replay = page.locator('#replay-opening')
    replay.click()
    dialog.wait_for()
    page.keyboard.press('Escape')
    dialog.wait_for(state='hidden')
    assert replay.evaluate('node => node === document.activeElement')
    replay.click()
    dialog.locator('[data-intro-skip]').click()
    dialog.wait_for(state='hidden')
    page.reload()
    dialog.wait_for()
    page.keyboard.press('Escape')
    dialog.wait_for(state='hidden')
    assert not errors, errors

    mobile = browser.new_page(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    mobile.goto(args.base)
    mobile.locator('#forja-opening').wait_for()
    assert mobile.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
    mobile.screenshot(path=args.output / '03-mobile-opening.png')
    mobile.keyboard.press('Escape')
    mobile.locator('#forja-opening').wait_for(state='hidden')
    mobile.screenshot(path=args.output / '04-mobile-portal.png')
    mobile.emulate_media(reduced_motion='reduce')
    assert mobile.locator('#replay-opening').is_hidden()
    browser.close()

print('PASS | opening automatic, replay, keyboard focus, skip, mobile and reduced motion')
