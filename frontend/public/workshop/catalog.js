/** Shared presentation-only options. Server independently validates persistence. */
export const PAINTS=Object.freeze([
  {id:'factory',name:'Original',color:null,desc:'Identidad de fábrica'},
  {id:'ember',name:'Ascua',color:'#f0864a',desc:'Cobre incandescente'},
  {id:'aurora',name:'Aurora',color:'#37d9b2',desc:'Verde iridiscente'},
  {id:'ocean',name:'Abisal',color:'#4196ec',desc:'Azul eléctrico'},
  {id:'violet',name:'Nebulosa',color:'#ad85ed',desc:'Violeta espectral'},
  {id:'titanium',name:'Titanio',color:'#c9d3df',desc:'Metal satinado'}
].map(Object.freeze));
const chassisIds=new Set(['atlas','lynx','volt','specter','kestrel','gavilan','harrier','bulldozer']);
export function validBlueprint(b){return !!b&&typeof b.slot==='string'&&/^[1-5]$/.test(b.slot)&&typeof b.name==='string'&&b.name.trim().normalize('NFC').length<=24&&/^[\p{L}\p{N}][\p{L}\p{N} _-]{2,23}$/u.test(b.name.trim().normalize('NFC'))&&chassisIds.has(b.chassis)&&PAINTS.some(p=>p.id===b.paint);}
export function cosmeticColor(mech,paint){return PAINTS.find(p=>p.id===paint)?.color||mech.color;}
export function workshopLink(b){if(!validBlueprint(b))throw Error('Diseño inválido');return '/arena/index.html?'+new URLSearchParams({chassis:b.chassis,paint:b.paint});}
export function readCosmetic(search){const query=new URLSearchParams(search),chassis=query.get('chassis'),paint=query.get('paint');return chassisIds.has(chassis)&&PAINTS.some(p=>p.id===paint)?{chassis,paint}:null;}

// Fictional arcade tuning, used exclusively for unranked training. No physical specifications.
export const MODULE_BUDGET=3;
export const VIRTUAL_MODULES=Object.freeze([
  {id:'standard',category:'mobility',name:'Equilibrio',cost:0,speedDelta:0,hpDelta:0,mission:'',color:'#aeb8c0'},
  {id:'agile',category:'mobility',name:'Agilidad',cost:1,speedDelta:8,hpDelta:-8,mission:'',color:'#77c9bf'},
  {id:'sprint',category:'mobility',name:'Sprint',cost:2,speedDelta:14,hpDelta:-14,mission:'navigator',color:'#70a9e8'},
  {id:'standard',category:'endurance',name:'Equilibrio',cost:0,speedDelta:0,hpDelta:0,mission:'',color:'#aeb8c0'},
  {id:'reserve',category:'endurance',name:'Reserva',cost:1,speedDelta:-8,hpDelta:8,mission:'',color:'#e8a16c'},
  {id:'fortress',category:'endurance',name:'Fortaleza',cost:2,speedDelta:-14,hpDelta:14,mission:'graduate',color:'#d8b872'}
].map(Object.freeze));
export function modulePair(selection){
  if(!selection)return null;
  const a=VIRTUAL_MODULES.find(m=>m.category==='mobility'&&m.id===selection.mobility),b=VIRTUAL_MODULES.find(m=>m.category==='endurance'&&m.id===selection.endurance);
  return a&&b&&a.cost+b.cost<=MODULE_BUDGET?[a,b]:null;
}
export function moduleTotals(selection){const pair=modulePair(selection);return pair?pair.reduce((r,m)=>({cost:r.cost+m.cost,speedDelta:r.speedDelta+m.speedDelta,hpDelta:r.hpDelta+m.hpDelta}),{cost:0,speedDelta:0,hpDelta:0}):null;}
export function tunedMech(mech,selection){const t=moduleTotals(selection);return t?{...mech,hp:Math.round(mech.hp*(1+t.hpDelta/100)),speed:Math.round(mech.speed*(1+t.speedDelta/100)*100)/100}:mech;}
export function readTrainingModules(search){const q=new URLSearchParams(search),v={mobility:q.get('mobility'),endurance:q.get('endurance')};return q.get('lab')==='1'&&modulePair(v)?v:null;}
export function moduleTrainingLink(blueprint,selection){if(!modulePair(selection))throw Error('Configuración inválida');return workshopLink(blueprint)+'&'+new URLSearchParams({lab:'1',mobility:selection.mobility,endurance:selection.endurance});}
