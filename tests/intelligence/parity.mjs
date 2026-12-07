import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {CHALLENGES,simulate} from '../../frontend/public/academy/challenges.js';
const root=fileURLToPath(new URL('../../',import.meta.url));
const catalog=CHALLENGES.map(c=>['C',c.id,c.size,c.start.join(','),c.goal.join(','),[...c.blocked].sort().join(';'),c.checkpoints.map(p=>p.join(',')).join(';'),c.limit,c.xp,!!c.advanced,!!c.requiresLoop].join('\t'));
const fixtures=[];
const add=(c,p)=>fixtures.push([c,p]);
const tokens=['F','L','R','B2','B3','E','C','invalid'];
let seed=202610;const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n;};
for (const c of CHALLENGES) {
 for(const p of [[],['F'],['F','F','F'],['B2','F','E'],['B2','E'],['B3','F'],['C'],['E'],['B2','B2','B2','F','E','E','E'],['B3','B3',...Array(8).fill('F'),'E','E']])add(c,p);
 for(let i=0;i<40;i++) add(c,Array.from({length:1+random(c.limit+2)},()=>tokens[random(tokens.length)]));
}
add(CHALLENGES[0],['R','F','F','L','F','F','F']);
add(CHALLENGES[3],'B3,F,E,B3,F,E,R,B3,F,E'.split(','));
add(CHALLENGES[4],'B3,C,E,B3,C,E'.split(','));
add(CHALLENGES[4],'F,F,R,F,F,F'.split(','));
add(CHALLENGES[5],'B2,F,E,R,B3,F,E,L,B3,F,E,F'.split(','));
add(CHALLENGES[5],'F,F,R,F,F,F,L,F,F,F,F'.split(','));
const result=spawnSync('java',['-cp','preview/classes','dev.forja.preview.AcademyParity'],{cwd:root,encoding:'utf8',input:fixtures.map(([c,p])=>`${c.id}\t${p.join(',')}`).join('\n')+'\n'});
assert.equal(result.status,0,result.stderr);const lines=result.stdout.trimEnd().split(/\r?\n/);
assert.deepEqual(lines.slice(0,catalog.length),catalog,'catalog mismatch');
assert.equal(lines.length,catalog.length+fixtures.length);
for(let i=0;i<fixtures.length;i++){
 const [c,p]=fixtures[i],r=simulate(c,p);
 assert.equal(lines[i+catalog.length],r.ok?'GOAL':r.reason==='invalid'?'INVALID':'FAILED',`${c.id}: ${p}`);
}
console.log(`PASS | ${catalog.length} challenge catalogs, ${fixtures.length} bounded program results agree between Java and JS`);
