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

  function addBufferView(bytes, target, byteStride) {
    const bufferView = gltf.bufferViews.length;
    gltf.bufferViews.push({ buffer: 0, byteOffset: size, byteLength: bytes.length, target, byteStride });
    const padding = Buffer.alloc((4 - bytes.length % 4) % 4);
    chunks.push(bytes, padding);
    size += bytes.length + padding.length;
    return bufferView;
  }

  function geometryFor(shape) {
    if (geometry.has(shape)) return geometry.get(shape);
    const data = meshData[shape];
    const vertices = [];
    const indices = Buffer.alloc(data.length / 3);
    const lookup = new Map();
    const min = [Infinity, Infinity, Infinity];
    const max = [-Infinity, -Infinity, -Infinity];

    for (let offset = 0; offset < data.length; offset += 6) {
      const vertex = data.slice(offset, offset + 6).map(Math.fround);
      const key = vertex.join(',');
      if (!lookup.has(key)) {
        lookup.set(key, vertices.length / 6);
        vertices.push(...vertex);
        for (let axis = 0; axis < 3; axis++) {
          min[axis] = Math.min(min[axis], vertex[axis]);
          max[axis] = Math.max(max[axis], vertex[axis]);
        }
      }
      indices.writeUInt16LE(lookup.get(key), offset / 3);
    }

    const bytes = Buffer.alloc(vertices.length * 4);
    vertices.forEach((value, index) => bytes.writeFloatLE(value, index * 4));
    const accessor = {
      bufferView: addBufferView(bytes, 34962, 24), componentType: 5126,
      count: vertices.length / 6, type: 'VEC3',
    };
    const reference = {
      attributes: {
        POSITION: gltf.accessors.push({ ...accessor, byteOffset: 0, min, max }) - 1,
        NORMAL: gltf.accessors.push({ ...accessor, byteOffset: 12 }) - 1,
      },
      indices: gltf.accessors.push({
        bufferView: addBufferView(indices, 34963), componentType: 5123, count: data.length / 6, type: 'SCALAR',
      }) - 1,
    };
    geometry.set(shape, reference);
    return reference;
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
        primitives: [{ ...geometryFor(shape), material: materials.get(key) }],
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
