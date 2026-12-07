import {CHALLENGES} from '../academy/challenges.js';
// The catalog is public presentation fallback only; authenticated status is always server-derived.
export const MISSIONS=Object.freeze([
{id:'first_signal',title:'Primera señal',description:'Supera Primer circuito en Academy',reward:'Cadete de la Forja',tone:'#f1a163'},
{id:'navigator',title:'Navegante',description:'Supera Ruta de servicio en Academy',reward:'Navegante de Neón',tone:'#6ddbc5'},
{id:'precision',title:'Precisión',description:'Supera Precisión en Academy',reward:'Maestro de Circuitos',tone:'#b2a2ef'},
{id:'graduate',title:'Ingeniería de élite',description:'Completa los tres circuitos iniciales verificados',reward:'Ingeniero de Élite',tone:'#efcc76'}].map(Object.freeze));
export function validCareer(c){return !!c&&Number.isInteger(c.xp)&&c.xp>=0&&Number.isInteger(c.level)&&c.level>=1&&Number.isInteger(c.completed)&&c.completed>=0&&c.total===CHALLENGES.length&&c.completed<=c.total&&Array.isArray(c.missions)&&c.missions.length===MISSIONS.length&&MISSIONS.every(m=>c.missions.filter(v=>v.id===m.id&&typeof v.eligible==='boolean'&&typeof v.claimed==='boolean'&&(!v.claimed||v.eligible)).length===1);}
export function missionState(m,authenticated){if(!authenticated)return 'guest';return m.claimed?'claimed':m.eligible?'ready':'locked';}
export function publicMissions(){return MISSIONS.map(m=>({...m,eligible:false,claimed:false}));}
