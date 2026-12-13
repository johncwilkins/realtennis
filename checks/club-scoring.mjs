import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Match} from '../dist/rules.js';
import {matchConfig,startingGames} from '../dist/match-format.js';
import {cleanSettings,readSettings,saveSettings} from '../dist/preferences.js';
import {Tournament,simulateTournamentMatch,loadTournament,saveTournament} from '../dist/tournament.js';
import {ROSTER} from '../dist/roster.js';
const game=(m,w)=>{let r;for(let i=0;i<4;i++)r=m.finishPoint(w);return r;};
const set=(m,w)=>{let r;do{r=game(m,w);}while(r.kind==='game');return r;};
assert.deepEqual(new Match().games,[2,2]);
assert.equal(new Match({gamesToSet:3}).gamesToSet,6,'obsolete three-game setting cannot shorten sets');
for(const bestOf of [1,3,5])for(const decidingSetAtTwoAll of [false,true]){
 const m=new Match({bestOf,decidingSetAtTwoAll});const level=Math.floor(bestOf/2);
 assert.deepEqual(m.games,bestOf===1&&decidingSetAtTwoAll?[2,2]:[0,0]);
 for(let i=0;i<level;i++){
  assert.equal(set(m,0).kind,'set');assert.deepEqual(m.games,[0,0]);
  assert.equal(set(m,1).kind,'set');
  assert.deepEqual(m.games,i===level-1&&decidingSetAtTwoAll?[2,2]:[0,0]);
 }
 assert.equal(set(m,1).kind,'match');assert.equal(m.winner,1);
 assert.deepEqual(m.completedSets.at(-1),decidingSetAtTwoAll?[2,6]:[0,6]);
 const before=JSON.stringify(m);m.finishPoint(0);assert.equal(JSON.stringify(m),before);
}
// A straight-sets match never starts its second (non-deciding) set at 2–2.
const straight=new Match({bestOf:3});set(straight,0);assert.deepEqual(straight.games,[0,0]);set(straight,0);assert.deepEqual(straight.completedSets,[[6,0],[6,0]]);
for(const winner of [0,1]){
 const m=new Match();for(let i=0;i<3;i++){m.finishPoint(0);m.finishPoint(1);}
 assert.equal(m.score(0),'40');assert.equal(m.score(1),'40');assert.equal(m.gamePoint(),true);
 assert.equal(m.finishPoint(winner).kind,'game');assert.equal(m.games[winner],3);assert.deepEqual(m.points,[0,0]);
}
// At 40–40, a single chase changes ends before the deciding no-ad point.
const chase=new Match();chase.points=[3,3];const server=chase.servicePlayer;
assert.equal(chase.fall({end:'service',distance:2,striker:0}).changed,true);assert.equal(chase.servicePlayer,1-server);assert.equal(chase.playing.length,1);
assert.equal(chase.fall({end:'service',distance:1,striker:1}).kind,'game');assert.deepEqual(chase.games,[2,3]);
for(const games of [[5,5]])for(const winner of [0,1]){
 const m=new Match();m.games=[...games];assert.equal(m.usesDeuce(),true);
 for(let i=0;i<3;i++){m.finishPoint(0);m.finishPoint(1);}assert.equal(m.gamePoint(),false);
 m.finishPoint(winner);assert.equal(m.score(winner),'AD');assert.deepEqual(m.games,games);
 m.finishPoint(1-winner);assert.equal(m.score(winner),'40');assert.deepEqual(m.games,games);
 const server=m.servicePlayer;assert.equal(m.fall({end:'service',distance:2,striker:0}).changed,false);assert.equal(m.servicePlayer,server);
 m.chases=[];m.finishPoint(winner);m.finishPoint(winner);assert.equal(m.games[winner],games[winner]+1);
}
const traditional=new Match({noAd:false,decidingSetAtTwoAll:false});for(let i=0;i<3;i++){traditional.finishPoint(0);traditional.finishPoint(1);}traditional.finishPoint(0);assert.deepEqual(traditional.games,[0,0]);assert.equal(traditional.score(0),'AD');traditional.finishPoint(0);assert.deepEqual(traditional.games,[1,0]);
const values=new Map(),storage={getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v)};
assert.equal(readSettings(storage).noAd,true);assert.equal(readSettings(storage).decidingSetAtTwoAll,true);
assert.equal(cleanSettings({games:'3'}).games,'6');assert.equal(cleanSettings({games:'3'}).noAd,true);
for(const noAd of [false,true])for(const decidingSetAtTwoAll of [false,true]){saveSettings(storage,{noAd,decidingSetAtTwoAll});const s=readSettings(storage);assert.equal(s.noAd,noAd);assert.equal(s.decidingSetAtTwoAll,decidingSetAtTwoAll);}
const entrants=ROSTER.slice(0,8).map(p=>p.id);
for(const noAd of [false,true])for(const decidingSetAtTwoAll of [false,true]){
 const config={gamesToSet:3,bestOf:3,noAd,decidingSetAtTwoAll},t=new Tournament({entrants,config});assert.deepEqual(t.config,matchConfig(config));
 saveTournament(storage,t);assert.deepEqual(loadTournament(storage).config,t.config);
 const gameWinners=[...Array(6).fill(0),...Array(6).fill(1),...Array(6).fill(0)];let n=0;
 const result=simulateTournamentMatch(entrants.slice(0,2),config,()=>gameWinners[n++]===0?0:.999);
 assert.equal(result.score,`6–0, 0–6, 6–${decidingSetAtTwoAll?2:0}`);
}
const legacy=new Tournament({entrants}).toJSON();legacy.config={gamesToSet:3,bestOf:1};const migrated=Tournament.fromJSON(legacy);assert.deepEqual(migrated.config,matchConfig());
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');assert.ok(!html.includes('id="gamesToSet"'));for(const id of ['noAd','decidingSetAtTwoAll'])assert.match(html,new RegExp(`id="${id}" checked`));
assert.deepEqual(startingGames({bestOf:5},[2,1]),[0,0]);assert.deepEqual(startingGames({bestOf:5},[2,2]),[2,2]);
console.log('Passed: six-game sets, all deciding-set formats, no-ad points and chase changes, mandatory deuce only at 5–5, opt-outs, saved/legacy settings and tournament simulation/persistence.');

// Before 5–5, even a potential set-winning game remains no-ad.
for(const games of [[0,0],[2,2],[4,4],[5,0],[0,5],[5,4],[4,5]])for(const winner of [0,1]){
 const m=new Match();m.games=[...games];assert.equal(m.usesDeuce(),false);
 for(let i=0;i<3;i++){m.finishPoint(0);m.finishPoint(1);}assert.equal(m.gamePoint(),true);
 const result=m.finishPoint(winner);assert.deepEqual(m.points,[0,0]);assert.equal(m.games[winner],games[winner]+1);
 assert.equal(result.kind,games[winner]===5?'match':'game');
 if(m.winner===null)assert.equal(m.usesDeuce(),m.games.every(g=>g===5));
}
const transition=new Match();transition.games=[5,4];game(transition,1);assert.deepEqual(transition.games,[5,5]);assert.equal(transition.usesDeuce(),true);
console.log('Passed: no-ad at 5–0 and 5–4 on either side; winning the fourth point can finish a set; deuce begins only at 5–5.');
