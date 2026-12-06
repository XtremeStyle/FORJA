export function resolveRoundWinner(a,b,stats,roundBase){
 if(a.hp<=0&&b.hp>0)return 1;
 if(b.hp<=0&&a.hp>0)return 0;
 const points=(bot,opponent)=>5*Math.min(1,(stats[bot.i].damage-roundBase[bot.i].damage)/opponent.m.hp)+3*Math.min(1,(stats[bot.i].hits-roundBase[bot.i].hits)/10)+3*Math.min(1,(stats[bot.i].control-roundBase[bot.i].control)/40);
 const p=points(a,b),q=points(b,a);
 return Math.abs(p-q)<.001?-1:p>q?0:1;
}

export function isChampionshipComplete(score,round){return score.some(points=>points>=2)||round>=3}
export function resolveMatchWinner(score){return score[0]===score[1]?-1:score[0]>score[1]?0:1}
