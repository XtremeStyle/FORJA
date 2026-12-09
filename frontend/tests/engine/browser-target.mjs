import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

export const origin = process.env.FORJA_BROWSER_URL || 'http://localhost:4200';
const target = new URL(origin);
const testTls = process.env.FORJA_TEST_TLS === '1';
if (testTls && (target.protocol !== 'https:' || !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname))) {
  throw new Error('A self-signed certificate is allowed only for disposable loopback HTTPS tests.');
}

export const contextOptions = { ignoreHTTPSErrors: testTls };
export function launchBrowser() {
  const systemChromium = '/usr/bin/chromium';
  return chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || process.env.FORJA_CHROMIUM_PATH || (existsSync(systemChromium) ? systemChromium : undefined),
    args: ['--use-gl=angle', '--use-angle=' + (process.env.FORJA_BROWSER_ANGLE || 'swiftshader'),
      '--enable-unsafe-swiftshader'],
  });
}
