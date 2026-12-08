import test from 'node:test';
import assert from 'node:assert/strict';
import {validLeaderboard} from '../public/championship/model.js';
import {validLeagueProfile} from '../public/academy/challenges.js';
import {LocalCup,CUP_STAGES,LocalCampaign,CAMPAIGN_STAGES} from '../public/arena/experience.js';
const row=(rank,handle,solved,totalSteps)=>({rank,handle,solved,totalSteps});
test('rankings allow correct ties and count before efficiency across six circuits',()=>{assert(validLeaderboard({limit:20,rows:[row(1,'A',6,54),row(2,'B',2,15),row(2,'C',2,15),row(4,'D',1,4)]}));assert(!validLeaderboard({limit:20,rows:[row(1,'A',1,4),row(2,'B',2,15)]}));assert(!validLeaderboard({limit:20,rows:[row(1,'A',7,56)]}));});
test('invalid ranks, duplicate aliases, impossible scores rejected',()=>{assert(!validLeaderboard({limit:20,rows:[row(1,'A',1,7),row(2,'B',1,7)]}));assert(!validLeaderboard({limit:20,rows:[row(1,'A',1,7),row(1,'a',1,7)]}));assert(!validLeaderboard({limit:20,rows:[row(1,'A',7,56)]}));assert(!validLeaderboard({limit:20,rows:[row(1,'A',1,65)]}));});
test('empty public board is valid and row cap enforced',()=>{assert(validLeaderboard({limit:20,rows:[]}));assert(!validLeaderboard({limit:20,rows:Array.from({length:21},(_,i)=>row(1,'P'+i,1,7))}));});
test('private profile totals match stored bests',()=>{assert(validLeagueProfile({visible:false,bests:[{challenge:'first',steps:7}],solved:1,totalSteps:7}));assert(!validLeagueProfile({visible:false,bests:[{challenge:'first',steps:7}],solved:1,totalSteps:8}));assert(!validLeagueProfile({visible:false,bests:[{challenge:'first',steps:7},{challenge:'first',steps:7}],solved:2,totalSteps:14}));assert(!validLeagueProfile({visible:true,bests:[null],solved:1,totalSteps:7}));});
test('three different local stages, progressive difficulty',()=>{assert.deepEqual(CUP_STAGES.map(s=>s.difficulty),['easy','normal','hard']);assert.equal(new Set(CUP_STAGES.map(s=>s.arena)).size,3);});
test('cannot advance without completed win; duplicate finish ignored',()=>{const cup=new LocalCup();assert(!cup.next());assert(!cup.record(0));assert(cup.begin());assert(!cup.begin());assert(cup.record(0));assert(!cup.record(0));assert.equal(cup.wins,1);assert(cup.next());assert.equal(cup.stage.difficulty,'normal');});
test('draw retries same stage, loss resets all wins',()=>{const cup=new LocalCup();cup.begin();cup.record(0);cup.next();cup.begin();cup.record(-1);cup.next();assert.equal(cup.index,1);assert.equal(cup.wins,1);cup.begin();cup.record(1);assert.equal(cup.status,'lost');cup.next();assert.equal(cup.index,0);assert.equal(cup.wins,0);});
test('only three wins produce championship, then restart',()=>{const cup=new LocalCup();for(let i=0;i<3;i++){assert(cup.begin());assert(cup.record(0));if(i<2)assert(cup.next());}assert.equal(cup.status,'champion');assert.equal(cup.wins,3);assert(cup.next());assert.equal(cup.status,'ready');assert.equal(cup.wins,0);});
test('campaign stages tell an original story across three arenas and six rivals',()=>{assert.equal(CAMPAIGN_STAGES.length,6);assert.equal(new Set(CAMPAIGN_STAGES.map(s=>s.arena)).size,3);assert.equal(new Set(CAMPAIGN_STAGES.map(s=>s.opponent)).size,6);assert.deepEqual(CAMPAIGN_STAGES.map(s=>s.difficulty),['easy','normal','hard','normal','hard','hard']);assert(CAMPAIGN_STAGES.every(s=>s.briefing.length>40&&s.victory.length>20));});
test('campaign advances after wins, retries a loss in place and preserves chapter progress',()=>{const story=new LocalCampaign();assert.equal(story.kind,'campaign');assert(!story.next());assert(story.begin());assert(!story.begin());assert(story.record(0));assert.equal(story.status,'won');assert.equal(story.action,'Siguiente capítulo');assert(story.next());assert.equal(story.index,1);assert.equal(story.wins,1);assert(story.begin());assert(story.record(1));assert.equal(story.status,'lost');assert.equal(story.action,'Reintentar capítulo');assert(story.next());assert.equal(story.index,1);assert.equal(story.wins,1);assert(story.begin());assert(story.record(0));assert(story.next());assert.equal(story.index,2);assert.equal(story.wins,2);});
test('only the final campaign victory completes the story and allows a fresh run',()=>{const story=new LocalCampaign();for(let i=0;i<CAMPAIGN_STAGES.length;i++){assert(story.begin());assert(story.record(0));if(i<CAMPAIGN_STAGES.length-1)assert(story.next());}assert.equal(story.status,'complete');assert.equal(story.wins,6);assert.equal(story.action,'Jugar campaña otra vez');assert(story.next());assert.equal(story.index,0);assert.equal(story.wins,0);assert.equal(story.status,'ready');});

test('a saved checkpoint restores the next chapter and opens a distinct pact route at the finale', () => {
  const resumed = new LocalCampaign(5);
  assert.equal(resumed.wins, 5);
  assert.equal(resumed.index, 5);
  assert.equal(resumed.needsPact, true);
  const officialFinale = resumed.stage;
  assert.equal(resumed.choosePact(true), true);
  assert.equal(resumed.choosePact(false), false);
  assert.notEqual(resumed.stage.opponent, officialFinale.opponent);
  assert.equal(resumed.needsPact, false);

  const declined = new LocalCampaign(5);
  assert.equal(declined.choosePact(false), true);
  assert.equal(declined.stage, officialFinale);
  assert.equal(new LocalCampaign(6).index, 0);
  assert.equal(new LocalCampaign(-1).index, 0);
});
