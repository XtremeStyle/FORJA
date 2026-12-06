export function damageLevel(bot){return bot.hp<=0||bot.hp/bot.m.hp<.30?3:bot.hp/bot.m.hp<.60?2:bot.hp/bot.m.hp<.82?1:0}

export function selectMeleeContacts(a,b){
 return [[a,b,1],[b,a,-1]].filter(([attacker,target])=>{
  const angle=Math.atan2(target.x-attacker.x,target.z-attacker.z)-attacker.face;
  const facing=Math.atan2(Math.sin(angle),Math.cos(angle));
  return attacker.hp>0&&target.hp>0&&attacker.flipTimer<=0&&attacker.cd<=0&&attacker.charge>=.75&&attacker.actionHeld&&Math.abs(facing)<=1.3;
 });
}

/** Resolve the deterministic rules for one eligible melee contact. */
export function resolveMeleeImpact(attacker,defender,previousHits=0){
 const damage=Math.min(defender.hp,Math.max(1,Math.round(attacker.m.damage*(defender.buffs.shield>0?.6:1))));
 const hp=Math.max(0,defender.hp-damage),stage=damageLevel({...defender,hp}),oldStage=defender.damageStage;
 const flipDuration=attacker.m.kind==='flipper'?2.4:hp<defender.m.hp*.4&&previousHits%3===2?1.9:0;
 return {damage,hp,stage,stageChanged:stage>oldStage,flipDuration,verticalImpulse:attacker.m.kind==='flipper'?4.1:flipDuration?2.5:0,heavy:damage>=17||attacker.m.kind==='flipper'||stage>oldStage};
}
