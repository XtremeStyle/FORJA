"""Capture real CSS animation frames in Chromium, with deterministic animation time for preview GIF.
No external images or video. The modal is not changed except pausing its real animation timeline.
"""
from pathlib import Path
from io import BytesIO
import re,base64
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];SITE=ROOT/'preview/site';OUT=ROOT/'evidence/etapa07'
markup=(SITE/'index.html').read_text();markup=re.sub(r'<link rel="stylesheet" href="/([^" ]+)">',lambda m:'<style>'+(SITE/m.group(1)).read_text()+'</style>',markup);markup=re.sub(r'<script type="module"[^>]*></script>','',markup)
markup=re.sub(r'src="/assets/([^" ]+\.svg)"',lambda m:'src="data:image/svg+xml;base64,'+base64.b64encode((SITE/'assets'/m.group(1)).read_bytes()).decode()+'"',markup)
markup=markup.replace('/assets/sprite.svg#','#');markup=markup.replace('<body>','<body>'+(SITE/'assets/sprite.svg').read_text().replace('<svg ','<svg style="position:absolute;width:0;height:0" ',1),1)
script=(SITE/'intro.js').read_text().replace('export ','')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':1440,'height':900});page.set_content(markup,wait_until='load')
    # Set a stable review-only clock for the close timer, and pause actual CSS animations.
    page.add_script_tag(content='(()=>{'+script+'\nconst original=window.setTimeout;window.setTimeout=(fn,ms)=>original(fn,ms===INTRO_DURATION_MS?60000:ms);window.stopOpening=mountIntro(document);window.setTimeout=original;window.openingAnimations=document.getElementById("forja-opening").getAnimations({subtree:true});window.openingAnimations.forEach(a=>{a.pause();a.currentTime=0});})();')
    page.evaluate('t=>window.openingAnimations.forEach(a=>a.currentTime=t)',2180)
    page.screenshot(path=str(OUT/'02-opening-reveal.png'),animations='allow')
    page.set_viewport_size({'width':960,'height':600});frames=[]
    for t in range(0,2700,150):
        page.evaluate('t=>window.openingAnimations.forEach(a=>a.currentTime=t)',t)
        frames.append(Image.open(BytesIO(page.screenshot(animations='allow'))).convert('RGB').resize((768,480),Image.Resampling.LANCZOS))
    page.evaluate('window.stopOpening()');frames.append(Image.open(BytesIO(page.screenshot())).convert('RGB').resize((768,480),Image.Resampling.LANCZOS))
    frames[0].save(OUT/'FORJA_Opening_Preview.gif',save_all=True,append_images=frames[1:],duration=[150]*(len(frames)-1)+[1400],loop=0,optimize=True)
    browser.close()
