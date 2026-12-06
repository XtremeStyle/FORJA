import {test} from 'node:test';import assert from 'node:assert/strict';
import {CATALOG,DEFAULT_SELECTION,validProfile,choose,changed} from '../public/equipment/model.js';
const base=()=>({equipped:{...DEFAULT_SELECTION},catalog:CATALOG.map(x=>({...x}))});
test('valid default profile',()=>assert.ok(validProfile(base())));
test('reject locked equipped item',()=>{let p=base();p.equipped.plate='elite';assert.ok(!validProfile(p))});
test('reject duplicate catalog',()=>{let p=base();p.catalog[6]=p.catalog[0];assert.ok(!validProfile(p))});
test('reject malformed server colors',()=>{let p=base();p.catalog[0].color='invalid';assert.ok(!validProfile(p))});
test('choose only unlocked items of correct slot',()=>{let p=base();assert.deepEqual(choose(p,p.equipped,'plate','elite'),p.equipped);assert.deepEqual(choose(p,p.equipped,'plate','none'),p.equipped);p.catalog[1].unlocked=true;assert.deepEqual(choose(p,p.equipped,'plate','cadet'),{plate:'cadet',signature:'none'})});
test('detect selection change',()=>{assert.ok(!changed(DEFAULT_SELECTION,{...DEFAULT_SELECTION}));assert.ok(changed(DEFAULT_SELECTION,{plate:'cadet',signature:'none'}))});
