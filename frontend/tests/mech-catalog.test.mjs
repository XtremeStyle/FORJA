import test from 'node:test';import assert from 'node:assert/strict';
import {MECHS} from '../public/legacy/data.js';

test('arsenal keeps the original four chassis with stable identities',()=>{
 assert.deepEqual(MECHS.slice(0,4).map(m=>m.id),['atlas','lynx','volt','specter']);
 assert.deepEqual(MECHS.slice(0,4).map(m=>m.kind),['flipper','drum','vertical','horizontal']);
});

test('expanded arsenal adds weapon mechs within balance bounds',()=>{
 assert.equal(MECHS.length,10);
 const expected=[
  ['kestrel','cannon','Cañón / K-07'],
  ['gavilan','brawler','Patada cinética / G-02'],
  ['harrier','missile','Misil / H-10'],
  ['bulldozer','rammer','Ferro / B-06'],
  ['brasa','brawler','Pinza orbital / BR-08'],
  ['cefiro','flipper','Doble pala / CF-11'],
 ];
 for(const [index,[id,kind,role]] of expected.entries()){
  const m=MECHS[4+index];
  assert.equal(m.id,id);assert.equal(m.kind,kind);assert.equal(m.role,role);
  assert.ok(m.hp>0&&m.speed>0&&m.damage>0&&m.charge>0&&m.weight>0);
 }
 for(const m of MECHS){
  assert.ok(m.hp>=105&&m.hp<=160,'blindaje fuera de rango: '+m.id);
  assert.ok(m.speed>=3.9&&m.speed<=6.6,'velocidad fuera de rango: '+m.id);
  assert.ok(m.damage>=14&&m.damage<=22,'impacto fuera de rango: '+m.id);
  assert.ok(m.charge>=1&&m.charge<=1.6,'carga fuera de rango: '+m.id);
  assert.ok(m.weight>0&&m.weight<=1.35,'peso fuera de rango: '+m.id);
 }
});
