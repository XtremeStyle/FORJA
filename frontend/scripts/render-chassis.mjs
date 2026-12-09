/** Produce lightweight stills from the same GLBs shipped with the Workshop. */
import { createServer } from 'node:http';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const frontend = new URL('../', import.meta.url);
const models = ['atlas', 'lynx', 'volt', 'specter'];
const destination = new URL('../public/assets/chassis/stills/', import.meta.url);
const markup = `<!doctype html><meta charset="utf-8">
<script type="importmap">{"imports":{"three":"/vendor/build/three.module.js","three/addons/":"/vendor/examples/jsm/"}}</script>
<script type="module">
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const width = 1050;
const height = 730;
const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1.5);
renderer.setSize(width, height);
renderer.setClearColor(0, 0);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = .94;

const scene = new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xffedd7, 0x494a4e, .92));
function lamp(color, power, position) {
  const light = new THREE.DirectionalLight(color, power);
  light.position.set(...position);
  scene.add(light);
}
lamp(0xffead2, 2.55, [-3, 6.7, 5.2]);
lamp(0xd6dce7, 2.1, [5, 2, -4]);
lamp(0xf6b49b, .48, [2, .12, 5]);

const aspect = width / height;
const camera = new THREE.OrthographicCamera(-aspect, aspect, 1, -1, .01, 32);
const loader = new GLTFLoader();
window.renderChassis = async name => {
  const { scene: model } = await loader.loadAsync('/models/' + name + '.glb');
  scene.add(model);
  const bounds = new THREE.Box3().setFromObject(model);
  const center = bounds.getCenter(new THREE.Vector3());
  const offset = name === 'volt' ? [4.8, 3.3, 5.4] : [4.3, 3.05, 5.8];
  camera.zoom = 1;
  camera.position.set(...offset).add(center);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true);

  let extent = 0;
  for (const x of [bounds.min.x, bounds.max.x]) {
    for (const y of [bounds.min.y, bounds.max.y]) {
      for (const z of [bounds.min.z, bounds.max.z]) {
        const point = new THREE.Vector3(x, y, z).project(camera);
        extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y));
      }
    }
  }
  camera.zoom = .93 / extent;
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  const still = document.createElement('canvas');
  still.width = width;
  still.height = height;
  const image = still.getContext('2d');
  image.imageSmoothingQuality = 'high';
  image.drawImage(renderer.domElement, 0, 0, width, height);
  const data = still.toDataURL('image/webp', .91);
  scene.remove(model);
  return data;
};
</script>`;

const server = createServer(async (request, response) => {
  const route = request.url;
  if (route === '/') {
    response.writeHead(200, { 'content-type': 'text/html' }).end(markup);
    return;
  }
  try {
    if (/^\/models\/(atlas|lynx|volt|specter)\.glb$/.test(route)) {
      const model = await readFile(new URL('public/assets/chassis/' + route.split('/').at(-1), frontend));
      response.writeHead(200, { 'content-type': 'model/gltf-binary' }).end(model);
      return;
    }
    if (/^\/vendor\/(?:build|examples\/jsm)\/[\w./-]+\.js$/.test(route) && !route.includes('..')) {
      const script = await readFile(new URL('node_modules/three/' + route.slice('/vendor/'.length), frontend));
      response.writeHead(200, { 'content-type': 'text/javascript' }).end(script);
      return;
    }
  } catch {
    // A missing source is reported by the browser and fails the render.
  }
  response.writeHead(404).end();
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const system = '/usr/bin/chromium';
  browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROMIUM_EXECUTABLE_PATH || (existsSync(system) ? system : undefined),
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  });
  const page = await browser.newPage();
  await page.goto('http://127.0.0.1:' + server.address().port);
  await page.waitForFunction(() => typeof window.renderChassis === 'function');
  await mkdir(destination, { recursive: true });
  for (const model of models) {
    const data = await page.evaluate(name => window.renderChassis(name), model);
    if (!data.startsWith('data:image/webp;base64,')) throw new Error('WebP encoder unavailable.');
    const output = new URL(model + '.webp', destination);
    await writeFile(output, Buffer.from(data.split(',')[1], 'base64'));
    console.log(fileURLToPath(output));
  }
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
