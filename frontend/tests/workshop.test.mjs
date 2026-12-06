import test from 'node:test';import assert from 'node:assert/strict';import {PAINTS,validBlueprint,cosmeticColor,readCosmetic,workshopLink} from '../public/workshop/catalog.js';import {MECHS} from '../public/legacy/data.js';
const valid={slot:'1',name:'Águila Azul',chassis:'atlas',paint:'aurora'};
test('six unique preset finishes',()=>{assert.equal(PAINTS.length,6);assert.equal(new Set(PAINTS.map(p=>p.id)).size,6)});
test('valid design including accented characters',()=>assert.equal(validBlueprint(valid),true));
test('slot limited to five',()=>assert.equal(validBlueprint({...valid,slot:'6'}),false));
test('unsafe name rejected',()=>assert.equal(validBlueprint({...valid,name:'<script>'}),false));
test('unknown options rejected',()=>{assert.equal(validBlueprint({...valid,chassis:'unknown'}),false);assert.equal(validBlueprint({...valid,paint:'red'}),false)});
test('paint preserves original attributes',()=>{const m=MECHS[0];const color=cosmeticColor(m,'aurora');assert.equal(color,'#37d9b2');assert.equal(m.color,'#ff9d51');assert.equal(cosmeticColor(m,'factory'),m.color);assert.equal(cosmeticColor(m,'invalid'),m.color)});
test('guest arena handoff uses only whitelisted cosmetic parameters',()=>{assert.equal(workshopLink(valid),'/arena/index.html?chassis=atlas&paint=aurora');assert.deepEqual(readCosmetic('?chassis=atlas&paint=aurora'),{chassis:'atlas',paint:'aurora'});assert.equal(readCosmetic('?chassis=atlas&paint=<script>'),null);assert.equal(readCosmetic('?chassis=unknown&paint=aurora'),null)});
