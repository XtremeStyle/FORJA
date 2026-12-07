const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));

export function resolveBoostState(bot,controls){
 const boost=!!controls.boost&&bot.energy>8&&bot.flipTimer<=0;
 const started=boost&&!bot.boostHeld;
 bot.boostHeld=boost;
 return {boost,started};
}

export function advancePilotResources(bot,controls,dt,boost,energyRegenMultiplier=1){
 bot.energy=clamp(bot.energy+dt*(boost?-23:12*energyRegenMultiplier),0,100);
 bot.charge=clamp(bot.charge+dt*(controls.action&&bot.flipTimer<=0&&bot.hp>0?(bot.buffs.charge>0?1.55:1)/bot.m.charge:-1.1),0,1);
 bot.spinAngle+=dt*(bot.charge*22*(1-bot.damageStage*.11)+1);
 const actionStarted=!!controls.action&&!bot.actionHeld;
 bot.actionHeld=!!controls.action;
 if(bot.m.kind==='flipper'&&controls.action&&bot.charge>.95&&bot.cd===0)bot.active=Math.max(bot.active,.45);
 return {actionStarted};
}
