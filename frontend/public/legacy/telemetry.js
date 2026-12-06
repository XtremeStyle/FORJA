/** Match records contain gameplay telemetry only; never credentials. */
const nonnegative = value => Math.max(0, Math.round(Number(value) || 0));
export function makeMatchRecord(result, config, date = new Date()) {
  return {
    at: date.toISOString(), mode: config.mode,
    arena: nonnegative(config.arena), robots: config.mechs.map(nonnegative),
    winner: [-1, 0, 1].includes(result.winner) ? result.winner : -1,
    score: result.score.map(nonnegative), rounds: nonnegative(result.rounds),
    stats: result.stats.map(s => ({damage: nonnegative(s.damage), hits: nonnegative(s.hits),
      actions: nonnegative(s.actions), control: nonnegative(s.control), pickups: nonnegative(s.pickups), bestCombo: nonnegative(s.bestCombo)}))
  };
}
export function addRecord(history, record) {
  return [record, ...(Array.isArray(history) ? history : [])].slice(0, 60);
}
export function readHistory(career) {
  if (!Array.isArray(career?.history)) return [];
  return career.history.filter(r => r && typeof r.at === 'string' && ['solo','local','training'].includes(r.mode)
    && [-1,0,1].includes(r.winner) && Array.isArray(r.score) && r.score.length === 2
    && r.score.every(Number.isFinite) && Array.isArray(r.robots) && r.robots.length === 2
    && r.robots.every(Number.isInteger) && Number.isInteger(r.arena)
    && Array.isArray(r.stats) && r.stats.length === 2 && r.stats.every(s => s && Number.isFinite(s.damage) && Number.isFinite(s.hits) && Number.isFinite(s.actions) && Number.isFinite(s.control))).slice(0,60);
}
export function historyCSV(career) {
  const quote = value => '"' + String(value).replace(/^[=+\-@\t\r]/, "'$&").replaceAll('"','""') + '"';
  const head = ['fecha','modo','arena_id','robot_p1_id','robot_p2_id','resultado_p1','rondas_p1','rondas_p2','dano_p1','dano_p2','impactos_p1','impactos_p2','activaciones_p1','activaciones_p2','modulos_p1','modulos_p2','racha_max_p1','racha_max_p2'];
  return [head, ...readHistory(career).map(r => [r.at,r.mode,r.arena,r.robots[0],r.robots[1],r.winner===0?'victoria':r.winner===1?'derrota':'empate',...r.score,r.stats[0].damage,r.stats[1].damage,r.stats[0].hits,r.stats[1].hits,r.stats[0].actions,r.stats[1].actions,nonnegative(r.stats[0].pickups),nonnegative(r.stats[1].pickups),nonnegative(r.stats[0].bestCombo),nonnegative(r.stats[1].bestCombo)])].map(row => row.map(quote).join(',')).join('\r\n');
}

/** Cosmetic milestones only: no payment, competitive advantage or remote service. */
export const ACHIEVEMENTS = Object.freeze([
  {id:'first-match',name:'Primer encendido',description:'Completa un combate puntuable.'},
  {id:'first-win',name:'Acero invicto',description:'Gana tu primer combate.'},
  {id:'rivalry',name:'Duelo de taller',description:'Termina un combate de dos jugadores.'},
  {id:'clean-sweep',name:'Dominio total',description:'Gana un combate sin perder rondas.'},
  {id:'veteran',name:'Forjador',description:'Alcanza cinco victorias.'},
  {id:'workshop',name:'Núcleo Frankenstein',description:'Descubre una señal oculta del taller.',secret:true}
]);
export function unlockedIds(career) {
  const valid = new Set(ACHIEVEMENTS.map(a => a.id));
  return Array.isArray(career?.achievements) ? [...new Set(career.achievements.filter(id => valid.has(id)))] : [];
}
export function unlockCareer(career,id) {
  const ids = unlockedIds(career);
  if (!ACHIEVEMENTS.some(a => a.id === id) || ids.includes(id)) return {...career,achievements:ids};
  return {...career,achievements:[...ids,id]};
}
export function advanceCareer(career,won,record=null) {
  let next = {matches:nonnegative(career?.matches)+1,wins:nonnegative(career?.wins)+Number(Boolean(won)),history:record?addRecord(readHistory(career),record):readHistory(career),achievements:unlockedIds(career)};
  next = unlockCareer(next,'first-match');
  if(won) next = unlockCareer(next,'first-win');
  if(record?.mode==='local') next = unlockCareer(next,'rivalry');
  if(won&&record?.score[0]===2&&record?.score[1]===0) next = unlockCareer(next,'clean-sweep');
  if(next.wins>=5) next = unlockCareer(next,'veteran');
  return next;
}
