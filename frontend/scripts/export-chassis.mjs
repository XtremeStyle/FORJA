import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { MECHS } from '../public/legacy/data.js';
import { meshData, robot } from '../public/legacy/render3d.js';

const destination = fileURLToPath(new URL('../public/assets/chassis/', import.meta.url));
mkdirSync(destination, { recursive: true });

function exportModel(model) {
  const gltf = {
    asset: { version: '2.0', generator: 'FORJA' },
    scene: 0, scenes: [{ name: model.name, nodes: [] }],
    nodes: [], meshes: [], materials: [], bufferViews: [], accessors: [], buffers: [],
  };
  const geometry = new Map();
  const materials = new Map();
  const meshes = new Map();
  const chunks = [];
  let size = 0;

  function attributesFor(shape) {
    if (geometry.has(shape)) return geometry.get(shape);
    const data = meshData[shape];
    const bytes = Buffer.alloc(data.length * 4);
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];
    data.forEach((value, index) => {
      bytes.writeFloatLE(value, index * 4);
      const axis = index % 6;
      if (axis < 3) {
        min[axis] = Math.min(min[axis], value);
        max[axis] = Math.max(max[axis], value);
      }
    });
    const bufferView = gltf.bufferViews.length;
    gltf.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: bytes.length, byteStride: 24, target: 34962 });
    chunks.push(bytes);
    size += bytes.length;
    const accessor = { bufferView, componentType: 5126, count: data.length / 6, type: 'VEC3' };
    const ids = {
      POSITION: gltf.accessors.push({ ...accessor, byteOffset: 0, min, max }) - 1,
      NORMAL: gltf.accessors.push({ ...accessor, byteOffset: 12 }) - 1,
    };
    geometry.set(shape, ids);
    return ids;
  }

  robot({ draw(shape, matrix, color, glow, opacity = 1) {
    if (opacity < 1) return; // Ground shadow is an Arena effect, outside the model.
    const key = color.join(',') + ':' + glow;
    if (!materials.has(key)) {
      const index = gltf.materials.push({
        pbrMetallicRoughness: { baseColorFactor: [...color, 1], metallicFactor: .25, roughnessFactor: .55 },
        emissiveFactor: color.map(channel => channel * Math.max(0, Math.min(.6, glow))),
        doubleSided: true,
      }) - 1;
      materials.set(key, index);
    }
    const meshKey = shape + key;
    if (!meshes.has(meshKey)) {
      meshes.set(meshKey, gltf.meshes.push({
        primitives: [{ attributes: attributesFor(shape), material: materials.get(key) }],
      }) - 1);
    }
    const node = gltf.nodes.push({ mesh: meshes.get(meshKey), matrix: Array.from(matrix) }) - 1;
    gltf.scenes[0].nodes.push(node);
  } }, { m: model, x: 0, y: 0, z: 0, face: 0, active: 0, spinAngle: 0 }, 0, true);

  gltf.buffers.push({ byteLength: size });
  const json = Buffer.from(JSON.stringify(gltf));
  const padding = Buffer.alloc((4 - json.length % 4) % 4, 32);
  const file = Buffer.alloc(12);
  const meta = Buffer.alloc(8);
  const binary = Buffer.alloc(8);
  file.write('glTF');
  file.writeUInt32LE(2, 4);
  file.writeUInt32LE(28 + json.length + padding.length + size, 8);
  meta.writeUInt32LE(json.length + padding.length);
  meta.write('JSON', 4);
  binary.writeUInt32LE(size);
  binary.write('BIN\0', 4);
  return Buffer.concat([file, meta, json, padding, binary, ...chunks]);
}

for (const model of MECHS) {
  writeFileSync(join(destination, model.id + '.glb'), exportModel(model));
}
