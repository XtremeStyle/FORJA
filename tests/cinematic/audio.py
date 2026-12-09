"""Render the actual score in Chromium and check rhythm, ducking and pause."""
import argparse
import base64
import json
from pathlib import Path
import wave

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
parser = argparse.ArgumentParser()
parser.add_argument('--output', type=Path, default=ROOT / 'evidence/fundicion-audio')
output = parser.parse_args().output
source = (ROOT / 'frontend/public/legacy/audio.js').read_text().replace('export ', '')

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(executable_path='/usr/bin/chromium', headless=True)
    try:
        page = browser.new_page()
        page.add_script_tag(content=source + '\nwindow.AudioFX = AudioFX;')
        rendered = page.evaluate('''async () => {
            const rate = 24000;
            const context = new OfflineAudioContext(2, rate * 15, rate);
            const audio = new AudioFX({ contextFactory: () => context });
            audio.start();
            audio.setScene('active', .7);
            const arrangements = new Set();
            const slices = Array.from({ length: 142 }, (_, index) => {
                const time = (index + 1) / 10;
                return context.suspend(time).then(() => {
                    if (time === 3) audio.setNarrating(true);
                    if (time === 5) audio.setNarrating(false);
                    if (time === 12) audio.setPaused(true);
                    const pressure = time < 3.4 ? 0 : time < 6.1 ? .54 : .93;
                    audio.setScene(time < 9 ? 'active' : 'between', time < 7 ? .7 : .9, pressure);
                    if (audio.arrangement) arrangements.add(audio.arrangement);
                    return context.resume();
                });
            });
            const buffer = await context.startRendering();
            await Promise.all(slices);
            const left = buffer.getChannelData(0);
            const right = buffer.getChannelData(1);
            const rms = (from, to) => {
                const data = left.subarray(Math.round(from * rate), Math.round(to * rate));
                return Math.sqrt(data.reduce((sum, value) => sum + value ** 2, 0) / data.length);
            };
            const record = new Uint8Array(left.length * 4);
            const pcm = new DataView(record.buffer);
            let peak = 0;
            for (let index = 0; index < left.length; index++) {
                peak = Math.max(peak, Math.abs(left[index]), Math.abs(right[index]));
                for (const [channel, value] of [left[index], right[index]].entries()) {
                    pcm.setInt16(index * 4 + channel * 2, Math.round(Math.max(-1, Math.min(1, value)) * 32767), true);
                }
            }
            let encoded = '';
            for (let index = 0; index < record.length; index += 8192) {
                encoded += String.fromCharCode(...record.subarray(index, index + 8192));
            }
            const windows = Array.from({ length: 36 }, (_, i) => rms(i / 20 + 1, (i + 1) / 20 + 1));
            return {
                normal: rms(1, 2.8), duck: rms(3.4, 4.9), restored: rms(5.6, 7.5),
                intermission: rms(9.3, 11.9), paused: rms(14, 15),
                rhythm: Math.max(...windows) / Math.min(...windows),
                peak, arrangements: [...arrangements], voices: audio.score.voices.length, pcm: btoa(encoded),
            };
        }''')
    finally:
        browser.close()

pcm = base64.b64decode(rendered.pop('pcm'))
assert 0 < rendered['duck'] < rendered['normal'] * .5, rendered
assert rendered['restored'] > rendered['duck'] * 2, rendered
assert 0 < rendered['intermission'] < rendered['normal'], rendered
assert rendered['paused'] < .0001 and rendered['voices'] == 3, rendered
assert set(rendered['arrangements']) == {'Ronda', 'Presión', 'Sobrecarga'}, rendered
assert rendered['rhythm'] > 1.6 and rendered['peak'] < .98, rendered

output.mkdir(parents=True, exist_ok=True)
with wave.open(str(output / 'FORJA-turno-de-colada.wav'), 'wb') as wav:
    wav.setnchannels(2)
    wav.setsampwidth(2)
    wav.setframerate(24000)
    wav.writeframes(pcm)
(output / 'metrics.json').write_text(json.dumps(rendered, indent=2), encoding='utf-8')
print('PASS | Chromium stereo render, rhythmic contrast, voice ducking, intermission and silent pause')
print(rendered)
