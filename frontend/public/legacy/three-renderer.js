import * as THREE from 'three';
import { meshData } from './render3d.js';

const materialKey = (color, glow, alpha) => `${color.map(v => Math.round(v * 255)).join('.')}/${Math.round(glow * 100)}/${Math.round(alpha * 100)}`;

/** Three.js adapter for the existing Arena draw contract. Game rules stay in Game. */
export class ThreeRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.kind = 'Three.js';
    canvas.dataset.renderer = 'three';
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#09111a');
    this.scene.fog = new THREE.Fog('#09111a', 27, 74);
    this.camera = new THREE.PerspectiveCamera(61.9, 1, .08, 120);
    this.webgl = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: false });
    this.webgl.outputColorSpace = THREE.SRGBColorSpace;
    this.webgl.info.autoReset = false;
    this.webgl.toneMapping = THREE.ACESFilmicToneMapping;
    this.webgl.toneMappingExposure = 1.05;
    this.webgl.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    this.webgl.shadowMap.enabled = false;
    this.scene.add(new THREE.HemisphereLight('#d9e5ee', '#252d35', 1.65));
    const key = new THREE.DirectionalLight('#fff1db', 2.25); key.position.set(-12, 24, 13); this.scene.add(key);
    const rim = new THREE.DirectionalLight('#89b7d2', 1.15); rim.position.set(16, 13, -17); this.scene.add(rim);
    this.geometry = Object.fromEntries(Object.entries(meshData).map(([id, data]) => {
      const geometry = new THREE.BufferGeometry();
      const floats = new Float32Array(data);
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(floats.filter((_, i) => i % 6 < 3), 3));
      geometry.setAttribute('normal', new THREE.Float32BufferAttribute(floats.filter((_, i) => i % 6 >= 3), 3));
      geometry.computeBoundingSphere();
      return [id, geometry];
    }));
    this.materials = new Map();
    this.batches = new Map();
    this.staticBatches = new Map();
    this.tempMatrix = new THREE.Matrix4(); this.tempPosition = new THREE.Vector3();
    this.tempAxis = new THREE.Vector3(0, 1, 0);
    this.tempQuaternion = new THREE.Quaternion(); this.tempScale = new THREE.Vector3(); this.tempColor = new THREE.Color();
    this.reset();
  }

  reset() { this.opaque = {}; this.transparent = []; }
  draw(shape, matrix, color, glow = 0, alpha = 1) {
    const item = { shape: this.geometry[shape] ? shape : 'cube', matrix, color, glow, alpha };
    if (alpha < 1) this.transparent.push(item);
    else (this.opaque[item.shape] ??= []).push(item);
  }
  box(x, y, z, w, h, d, color, glow = 0, ry = 0, alpha = 1, shape = 'cube') {
    this.tempPosition.set(x, y, z); this.tempQuaternion.setFromAxisAngle(this.tempAxis, ry); this.tempScale.set(w, h, d);
    this.tempMatrix.compose(this.tempPosition, this.tempQuaternion, this.tempScale);
    this.draw(shape, new Float32Array(this.tempMatrix.elements), color, glow, alpha);
  }
  getMaterial(color, glow, alpha) {
    const key = materialKey(color, glow, alpha);
    let material = this.materials.get(key);
    if (!material) {
      const c = new THREE.Color().setRGB(color[0], color[1], color[2], THREE.LinearSRGBColorSpace);
      material = new THREE.MeshStandardMaterial({ color: c, metalness: .68, roughness: .3, emissive: c, emissiveIntensity: Math.min(.7, glow * .12), transparent: alpha < 1, opacity: alpha, depthWrite: alpha >= 1, side: THREE.DoubleSide });
      if (alpha >= 1) {
        material.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= vColor.rgb;');
        };
        material.customProgramCacheKey = () => 'forja-instance-emissive-v1';
      }
      this.materials.set(key, material);
    }
    return material;
  }
  getBatch(shape, color, glow, alpha, isStatic = false) {
    const key = `${shape}/${materialKey(color, glow, alpha)}`;
    const batches = isStatic ? this.staticBatches : this.batches;
    let batch = batches.get(key);
    if (!batch) {
      const mesh = new THREE.InstancedMesh(this.geometry[shape], this.getMaterial(color, glow, alpha), 1);
      mesh.frustumCulled = false; mesh.castShadow = false; mesh.receiveShadow = false;
      this.scene.add(mesh); batch = { mesh, alpha, isStatic }; batches.set(key, batch);
    }
    return batch;
  }
  resize(scale = 1) {
    const width = Math.max(2, Math.round(this.canvas.clientWidth * Math.min(devicePixelRatio || 1, 1.5) * scale));
    const height = Math.max(2, Math.round(this.canvas.clientHeight * Math.min(devicePixelRatio || 1, 1.5) * scale));
    if (this.webgl.domElement.width !== width || this.webgl.domElement.height !== height) this.webgl.setSize(width, height, false);
    return [width, height];
  }
  renderBatch(list, shape, alpha, isStatic = false) {
    const groups = new Map();
    for (const item of list) {
      const key = alpha >= 1 ? `glow/${Math.round(item.glow * 100)}` : materialKey(item.color, item.glow, item.alpha);
      let group = groups.get(key); if (!group) groups.set(key, group = []); group.push(item);
    }
    for (const group of groups.values()) {
      const first = group[0], color = alpha >= 1 ? [1, 1, 1] : first.color, batch = this.getBatch(shape, color, first.glow, alpha, isStatic);
      if (batch.mesh.count < group.length) {
        const replacement = new THREE.InstancedMesh(this.geometry[shape], batch.mesh.material, group.length);
        replacement.frustumCulled = false; this.scene.remove(batch.mesh); batch.mesh.dispose(); this.scene.add(replacement); batch.mesh = replacement;
      }
      batch.mesh.count = group.length; batch.mesh.visible = true; batch.mesh.renderOrder = alpha < 1 ? 2 : 0;
      for (let i = 0; i < group.length; i++) {
        this.tempMatrix.fromArray(group[i].matrix); batch.mesh.setMatrixAt(i, this.tempMatrix);
        if (alpha >= 1) {
          const [r, g, b] = group[i].color;
          this.tempColor.setRGB(r, g, b, THREE.LinearSRGBColorSpace);
          batch.mesh.setColorAt(i, this.tempColor);
        }
      }
      batch.mesh.instanceMatrix.needsUpdate = true;
      if (alpha >= 1) batch.mesh.instanceColor.needsUpdate = true;
    }
  }
  cacheStatic(scene) {
    for (const [shape, list] of Object.entries(scene.opaque)) this.renderBatch(list, shape, 1, true);
    for (const item of scene.transparent) this.renderBatch([item], item.shape, item.alpha, true);
    for (const batch of this.staticBatches.values()) batch.mesh.visible = true;
    return true;
  }
  frame(cameras, fog = [.045, .072, .108], accent = [.16, .77, 1], quality = 1) {
    this.webgl.info.reset();
    const [width, height] = this.resize(quality);
    for (const batch of this.batches.values()) batch.mesh.visible = false;
    for (const batch of this.staticBatches.values()) batch.mesh.visible = true;
    for (let i = 0; i < cameras.length; i++) {
      const cam = cameras[i], x = Math.floor(i * width / cameras.length), viewportWidth = Math.floor((i + 1) * width / cameras.length) - x;
      this.camera.aspect = viewportWidth / height; this.camera.fov = (cam.fov || 1.08) * 180 / Math.PI; this.camera.updateProjectionMatrix();
      this.camera.position.fromArray(cam.eye); this.camera.lookAt(...cam.at);
      this.webgl.setViewport(x, 0, viewportWidth, height); this.webgl.setScissor(x, 0, viewportWidth, height); this.webgl.setScissorTest(true);
      for (const batch of this.staticBatches.values()) batch.mesh.renderOrder = batch.alpha < 1 ? 2 : 0;
      for (const [shape, list] of Object.entries(this.opaque)) this.renderBatch(list, shape, 1);
      const sorted = this.transparent.slice().sort((a, b) => {
        const da = (a.matrix[12]-cam.eye[0])**2+(a.matrix[13]-cam.eye[1])**2+(a.matrix[14]-cam.eye[2])**2;
        const db = (b.matrix[12]-cam.eye[0])**2+(b.matrix[13]-cam.eye[1])**2+(b.matrix[14]-cam.eye[2])**2; return db-da;
      });
      for (const item of sorted) this.renderBatch([item], item.shape, item.alpha);
      this.webgl.render(this.scene, this.camera);
    }
  }
  metrics() { return { drawCalls: this.webgl.info.render.calls, triangles: this.webgl.info.render.triangles }; }
  dispose() {
    this.scene.traverse(object => { if (object.geometry) object.geometry.dispose(); if (object.material) object.material.dispose(); });
    for (const geometry of Object.values(this.geometry)) geometry.dispose();
    this.webgl.dispose(); this.materials.clear(); this.batches.clear(); this.staticBatches.clear();
  }
}
