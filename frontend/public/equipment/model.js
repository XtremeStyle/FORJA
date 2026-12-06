export const DEFAULT_SELECTION=Object.freeze({plate:'standard',signature:'none'});
export const CATALOG=Object.freeze([
 ['standard','plate','De fábrica','','#aeb8c0'],['cadet','plate','Cadete','first_signal','#e8a16c'],['navigator','plate','Navegante','navigator','#77c9bf'],['elite','plate','Élite','graduate','#d8b872'],['none','signature','Clásica','','#aeb8c0'],['precision','signature','Precisión','precision','#b1a0df'],['forged','signature','Forjada','graduate','#e8a16c']
].map(([id,slot,label,mission,color])=>Object.freeze({id,slot,label,mission,color,unlocked:!mission})));
export const REQUIREMENTS=Object.freeze({first_signal:'Primera señal',navigator:'Navegante',precision:'Precisión',graduate:'Ingeniería de élite'});
export const SIGNATURE_PATHS=Object.freeze({none:'M83 185h94',precision:'M83 185h28l7-7 12 14 12-14 7 7h28',forged:'M83 185l20-7 27 14 27-14 20 7'});
export function validProfile(p){return !!p&&!!p.equipped&&Array.isArray(p.catalog)&&p.catalog.length===CATALOG.length&&CATALOG.every(item=>{const matches=p.catalog.filter(v=>v?.id===item.id);return matches.length===1&&matches[0].slot===item.slot&&matches[0].label===item.label&&matches[0].mission===item.mission&&matches[0].color===item.color&&typeof matches[0].unlocked==='boolean'&&(!!item.mission||matches[0].unlocked)})&&['plate','signature'].every(slot=>p.catalog.some(v=>v.id===p.equipped[slot]&&v.slot===slot&&v.unlocked));}
export function choose(profile,selection,slot,id){return profile?.catalog.some(v=>v.slot===slot&&v.id===id&&v.unlocked)?{...selection,[slot]:id}:selection;}
export function changed(a,b){return a.plate!==b.plate||a.signature!==b.signature;}
