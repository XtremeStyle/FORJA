"""Capture actual CSS/DOM animation timeline; soundtrack from the actual synth function.
The MP4 is evidence only. No video or audio downloads are used by the website.
"""
from pathlib import Path
import base64,re,subprocess,tempfile
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];SITE=ROOT/'preview/site';OUT=ROOT/'evidence/etapa10'
markup=(SITE/'index.html').read_text();markup=re.sub(r'<link rel="stylesheet" href="/([^" ]+)">',lambda m:'<style>'+(SITE/m.group(1)).read_text()+'</style>',markup);markup=re.sub(r'<script type="module"[^>]*></script>','',markup)
markup=re.sub(r'src="/assets/([^" ]+\.svg)"',lambda m:'src="data:image/svg+xml;base64,'+base64.b64encode((SITE/'assets'/m.group(1)).read_bytes()).decode()+'"',markup)
markup=markup.replace('/assets/sprite.svg#','#');markup=markup.replace('<body>','<body>'+(SITE/'assets/sprite.svg').read_text().replace('<svg ','<svg style="position:absolute;width:0;height:0" ',1),1)
script=(SITE/'intro.js').read_text().replace('export ','')
with tempfile.TemporaryDirectory() as tmp:
 tmp=Path(tmp)
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page(viewport={'width':960,'height':600});page.set_content(markup,wait_until='load')
  page.add_script_tag(content='(()=>{'+script+'\nconst original=window.setTimeout;window.setTimeout=(fn,ms)=>original(fn,ms===INTRO_DURATION_MS?60000:ms);window.stopOpening=mountIntro(document);window.setTimeout=original;window.openingAnimations=document.getElementById("forja-opening").getAnimations({subtree:true});window.openingAnimations.forEach(a=>{a.pause();a.currentTime=0});})();')
  for i in range(65):
   page.evaluate('t=>window.openingAnimations.forEach(a=>a.currentTime=t)',i*1000/24)
   page.screenshot(path=str(tmp/f'{i:04}.png'),animations='allow')
   if i in (26,47,51):page.screenshot(path=str(OUT/f'intro-frame-{i}.png'),animations='allow')
  page.evaluate('window.stopOpening()');page.screenshot(path=str(tmp/'0065.png'));page.screenshot(path=str(OUT/'portal-hero.png'))
  for i in range(66,90):(tmp/f'{i:04}.png').write_bytes((tmp/'0065.png').read_bytes())
  b.close()
 subprocess.run(['node','--input-type=module','-e',"import {synthesizeOpening} from './frontend/src/app/shared/intro.js';import {writeFileSync} from 'node:fs';const x=synthesizeOpening();let b=Buffer.alloc(x.length*2);for(let i=0;i<x.length;i++)b.writeInt16LE(Math.round(x[i]*32767),i*2);writeFileSync(process.argv[1],b);",str(tmp/'intro.pcm')],cwd=ROOT,check=True)
 subprocess.run(['ffmpeg','-y','-loglevel','error','-framerate','24','-i',str(tmp/'%04d.png'),'-f','s16le','-ar','24000','-ac','1','-i',str(tmp/'intro.pcm'),'-af','apad','-t','3.75','-c:v','libx264','-pix_fmt','yuv420p','-crf','21','-c:a','aac','-b:a','96k','-movflags','+faststart',str(OUT/'FORJA_Intro_Stage10.mp4')],check=True)
 print('PASS | actual DOM frames and original synthesized audio exported as MP4')
