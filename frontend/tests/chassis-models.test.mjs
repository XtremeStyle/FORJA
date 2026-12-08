import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { MECHS } from '../public/legacy/data.js';

for (const model of MECHS) {
  test(model.name + ' has a self-contained glTF model', () => {
    const file = readFileSync(new URL('../public/assets/chassis/' + model.id + '.glb', import.meta.url));
    assert.equal(file.toString('utf8', 0, 4), 'glTF');
    assert.equal(file.readUInt32LE(4), 2);
    assert.equal(file.readUInt32LE(8), file.length);
    const jsonLength = file.readUInt32LE(12);
    const modelData = JSON.parse(file.toString('utf8', 20, 20 + jsonLength));
    assert.equal(modelData.scenes[0].name, model.name);
    assert.equal(modelData.buffers[0].byteLength, file.length - 28 - jsonLength);
    assert.ok(modelData.nodes.length > 20);
    assert.ok(modelData.nodes.every(node => node.matrix.every(Number.isFinite)));
    assert.ok(modelData.meshes.every(mesh => mesh.primitives[0].attributes.POSITION < modelData.accessors.length));
    assert.equal(modelData.buffers[0].uri, undefined);
  });
}
