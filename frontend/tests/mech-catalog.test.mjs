import test from 'node:test';import assert from 'node:assert/strict';
import {MECHS} from '../public/legacy/data.js';

test('arsenal keeps the original four chassis with stable identities',()=>{
 assert.deepEqual(MECHS.slice(0,4).map(m=>m.id),['atlas','lynx','volt','specter']);
 assert.deepEqual(MECHS.slice(0,4).map(m=>m.kind),['flipper','drum','vertical','horizontal']);
});

test('expanded arsenal adds two distinct weapon mechs within balance bounds',()=>{
 assert.equal(MECHS.length,6);
 const kestrel=MECHS[4],gavilan=MECHS[5];
 assert.equal(kestrel.id,'kestrel');assert.equal(kestrel.kind,'cannon');assert.equal(kestrel.role,'Cañón / K-07');
 assert.ok(kestrel.hp>0&&kestrel.speed>0&&kestrel.damage>0&&kestrel.charge>0&&kestrel.weight>0);
 assert.equal(gavilan.id,'gavilan');assert.equal(gavilan.kind,'brawler');assert.equal(gavilan.role,'Patada cinética / G-02');
 assert.ok(gavilan.hp>0&&gavilan.speed>0&&gavilan.damage>0&&gavilan.charge>0&&gavilan.weight>0);
 for(const m of MECHS){
  assert.ok(m.hp>=105&&m.hp<=150,'blindaje fuera de rango: '+m.id);
  assert.ok(m.speed>=4.5&&m.speed<=6.6,'velocidad fuera de rango: '+m.id);
  assert.ok(m.damage>=14&&m.damage<=22,'impacto fuera de rango: '+m.id);
  assert.ok(m.charge>=1&&m.charge<=1.5,'carga fuera de rango: '+m.id);
  assert.ok(m.weight>0&&m.weight<=1.3,'peso fuera de rango: '+m.id);
 }
});
