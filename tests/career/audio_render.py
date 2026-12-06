"""Render actual Web Audio graph offline in Chromium; export an audition montage.
This verifies samples and lifecycle, not speaker acoustics or subjective sound quality.
"""
from pathlib import Path
from playwright.sync_api import sync_playwright
import re,base64,struct,wave,math,hashlib,json,os
ROOT=Path(__file__).resolve().parents[2];OUT=ROOT/os.environ.get('FORJA_AUDIO_EVIDENCE','evidence/etapa05');OUT.mkdir(parents=True,exist_ok=True);source=(ROOT/'frontend/public/legacy/audio.js').read_text().replace('export ','')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page();page.set_content('<html><body>FORJA audio offline QA</body></html>');page.add_script_tag(content=source+'\nwindow.AudioFX=AudioFX;window.SOUND_CUES=SOUND_CUES;')
 results=page.evaluate('''async () => { const rate=24000; const output=[]; for(const id of Object.keys(SOUND_CUES)) {const ctx=new OfflineAudioContext(2,rate,rate);const fx=new AudioFX({contextFactory:()=>ctx,volume:.65});if(!fx.start())throw Error('context unavailable');if(!fx.play(id,{pan:id==='heavy'?.45:0}))throw Error(id);const suppressed=!fx.play(id);const buffer=await ctx.startRendering();const l=buffer.getChannelData(0),r=buffer.getChannelData(1);let peak=0,sum=0,peakL=0,peakR=0;const pcm=new Uint8Array(l.length*4);const view=new DataView(pcm.buffer);for(let i=0;i<l.length;i++){if(!Number.isFinite(l[i])||!Number.isFinite(r[i]))throw Error('nonfinite '+id);peakL=Math.max(peakL,Math.abs(l[i]));peakR=Math.max(peakR,Math.abs(r[i]));peak=Math.max(peak,peakL,peakR);sum+=l[i]*l[i]+r[i]*r[i];view.setInt16(i*4,Math.round(Math.max(-1,Math.min(1,l[i]))*32767),true);view.setInt16(i*4+2,Math.round(Math.max(-1,Math.min(1,r[i]))*32767),true)}let str='';for(let i=0;i<pcm.length;i+=8192)str+=String.fromCharCode(...pcm.subarray(i,i+8192));output.push({id,peak,rms:Math.sqrt(sum/(2*l.length)),peakL,peakR,suppressed,pcm:btoa(str)})}return output;}''')
 lifecycle=page.evaluate('''async()=>{const c=new OfflineAudioContext(2,24000,24000);const f=new AudioFX({contextFactory:()=>c});f.start();f.setPaused(true);const paused=!f.play('hit');f.setPaused(false);f.enabled=false;const muted=!f.play('hit');f.enabled=true;f.volume=5;const clamped=f.volume===1;for(const id of Object.keys(SOUND_CUES))f.play(id);const cap=f.active.size===8;await c.startRendering();return {paused,muted,clamped,cap}}''')
 drive=page.evaluate('''async()=>{const c=new OfflineAudioContext(2,24000,24000);const f=new AudioFX({contextFactory:()=>c});f.start();f.setDrive(.7,.8);const buffer=await c.startRendering();const d=buffer.getChannelData(0);return Math.max(...d.map(Math.abs))}''')
 music=page.evaluate('''async()=>{const c=new OfflineAudioContext(2,48000,24000);const f=new AudioFX({contextFactory:()=>c});f.start();f.setScene('active',.7);const buffer=await c.startRendering();return Math.max(...buffer.getChannelData(0).map(Math.abs))}''');b.close()
assert .001<music<1,music
assert all(lifecycle.values()),lifecycle
assert .001<drive<1,drive
seen=set()
with wave.open(str(OUT/'FORJA_Audio_Preview.wav'),'wb') as wav:
 wav.setnchannels(2);wav.setsampwidth(2);wav.setframerate(24000)
 for r in results:
  pcm=base64.b64decode(r.pop('pcm'));digest=hashlib.sha256(pcm).hexdigest();assert digest not in seen;seen.add(digest);assert .002<r['peak']<.99 and r['rms']>.0005 and r['suppressed'],r;print('PASS |',r['id'],'peak %.3f rms %.4f'%(r['peak'],r['rms']));wav.writeframes(pcm);wav.writeframes(bytes(24000*4//5))
assert next(r for r in results if r['id']=='heavy')['peakR']>next(r for r in results if r['id']=='heavy')['peakL']
print('PASS | stereo pan, pause, mute, volume clamp, 8 simultaneous-cue limit, dynamic motor')
print('TOTAL:',len(results),'distinct rendered cues; 1 dynamic motor, 1 adaptive score, 6 lifecycle/mix checks')
(OUT/'audio-metrics.json').write_text(json.dumps({'sampleRate':24000,'results':results,'lifecycle':lifecycle,'motorPeak':drive,'musicPeak':music},indent=2))
