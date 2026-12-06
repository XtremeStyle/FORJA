from pathlib import Path
from playwright.sync_api import sync_playwright
import json,wave,base64
root=Path(__file__).resolve().parents[2];out=root/'evidence/etapa12';source=(root/'frontend/public/legacy/audio.js').read_text().replace('export ','')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--disable-dev-shm-usage']);page=b.new_page();page.set_content('<html><body>Audio test</body></html>');page.add_script_tag(content=source+'\nwindow.AudioFX=AudioFX;')
 result=page.evaluate('''async()=>{const rate=24000,c=new OfflineAudioContext(2,rate*15,rate),a=new AudioFX({contextFactory:()=>c});a.start();a.setScene('active',.65);const at=(t,f)=>c.suspend(t).then(()=>{f();return c.resume()});const actions=[at(3,()=>a.setNarrating(true)),at(5,()=>a.setNarrating(false)),at(6.2,()=>a.setScene('active',.65)),at(9,()=>a.setScene('between',.25)),at(12,()=>a.setPaused(true))];const rendered=await c.startRendering();await Promise.all(actions);const l=rendered.getChannelData(0),r=rendered.getChannelData(1);const rms=(from,to)=>Math.sqrt(l.slice(from*rate,to*rate).reduce((s,x)=>s+x*x,0)/((to-from)*rate));const pcm=new Uint8Array(l.length*4),v=new DataView(pcm.buffer);for(let i=0;i<l.length;i++){v.setInt16(i*4,Math.round(Math.max(-1,Math.min(1,l[i]))*32767),true);v.setInt16(i*4+2,Math.round(Math.max(-1,Math.min(1,r[i]))*32767),true)}let str='';for(let i=0;i<pcm.length;i+=8192)str+=String.fromCharCode(...pcm.subarray(i,i+8192));return {normal:rms(2,2.8),duck:rms(4,4.8),restored:rms(5.7,6.1),chord:rms(7,8),paused:rms(14,15),voices:a.score.voices.length,pcm:btoa(str)}}''');b.close()
assert 0<result['duck']<result['normal']*.5,result
assert result['restored']>result['duck']*2,result
assert result['chord']>0 and result['paused']<.0001 and result['voices']==3,result
pcm=base64.b64decode(result.pop('pcm'))
with wave.open(str(out/'FORJA_Score_Mix_Preview.wav'),'wb') as f:f.setnchannels(2);f.setsampwidth(2);f.setframerate(24000);f.writeframes(pcm)
(out/'score-metrics.json').write_text(json.dumps(result,indent=2));print('PASS | real stereo render: duck, recovery, chord change, pause, three voices');print(result)
