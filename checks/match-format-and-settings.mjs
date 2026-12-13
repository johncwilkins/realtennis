import assert from 'node:assert/strict';
import {Match} from '../dist/rules.js';
import {readSettings,saveSettings,DEFAULT_SETTINGS} from '../dist/preferences.js';
import {contactShot} from '../dist/controls.js';
import {fistPump,victorySummary} from '../dist/celebration.js';
const winGame=(m,w)=>{let r;for(let n=0;n<4;n++)r=m.finishPoint(w);return r;};
for(const games of [6])for(const bestOf of [1,3,5]){const m=new Match({gamesToSet:games,bestOf,decidingSetAtTwoAll:false,noAd:false});const required=Math.floor(bestOf/2)+1;for(let set=0;set<required;set++){for(let g=0;g<games;g++){const r=winGame(m,0);assert.equal(r.kind,g===games-1?(set===required-1?'match':'set'):'game');if(g<games-1||set<required-1)assert.equal(m.winner,null);}assert.equal(m.sets[0],set+1);if(set<required-1)assert.deepEqual(m.games,[0,0]);}assert.equal(m.winner,0);assert.equal(m.completedSets.length,required);const snapshot=JSON.stringify(m);m.finishPoint(1);assert.equal(JSON.stringify(m),snapshot,'terminal result cannot award another point');assert.ok(victorySummary(m).title.includes('yours'));}
const comeback=new Match({bestOf:3,decidingSetAtTwoAll:false,noAd:false});for(const winner of [1,0,0])for(let g=0;g<6;g++)winGame(comeback,winner);assert.equal(comeback.winner,0);assert.deepEqual(comeback.sets,[2,1]);assert.equal(victorySummary(comeback).detail,'Set 1: 0–6 · Set 2: 6–0 · Set 3: 6–0');
const deuce=new Match({decidingSetAtTwoAll:false,noAd:false});for(let n=0;n<3;n++){deuce.finishPoint(0);deuce.finishPoint(1);}deuce.finishPoint(0);deuce.finishPoint(1);assert.deepEqual(deuce.games,[0,0]);deuce.finishPoint(1);deuce.finishPoint(1);assert.deepEqual(deuce.games,[0,1]);
const store=new Map(),storage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};const options={human:'whitney',computer:'henri',court:'4',mode:'match',pace:'1.1',view:'overview',sensitivity:1.7,invert:true,guides:false,sound:true,serve:'short',serveStyle:'giraffe',games:'6',sets:'5',decidingSetAtTwoAll:false,noAd:false};assert.ok(saveSettings(storage,options));assert.deepEqual(readSettings(storage),options);for(const mode of ['straight','footwork','match','calibrate']){saveSettings(storage,{...options,mode});assert.equal(readSettings(storage).mode,mode);}const blocked={getItem(){throw Error();},setItem(){throw Error();}};assert.deepEqual(readSettings(blocked),DEFAULT_SETTINGS);assert.equal(saveSettings(blocked,options),false);store.set('royal-court-settings-v1','{oops');assert.deepEqual(readSettings(storage),DEFAULT_SETTINGS);
for(const side of [-1,1]){const v=contactShot({x:.5*side,y:1,z:7*side},{x:0,z:7*side},side,.5,1,'drive');assert.ok(Math.abs(v.vz)>18&&Math.abs(v.vz)<24.1);}
assert.equal(fistPump(0),0);assert.ok(fistPump(1.5)>.6);assert.equal(fistPump(2.2),0);
console.log('Passed: all match formats, set transitions, comeback, terminal scoring, deuce, all settings/game modes across reload, blocked/corrupt storage, stronger capped drives and timed fist pump.');
// The live game's transition reveals victory once, after the settling delay.
const {readFileSync}=await import('node:fs');const {beginPointEnd,advancePointEnd}=await import('../dist/point-end.js');const source=readFileSync(new URL('../dist/game.js',import.meta.url),'utf8'),tick=source.slice(source.indexOf("if(mode==='pointEnd'&&"),source.indexOf("if(mode==='pickup'){serveWait"));let shown=0;const context={endChange:null,mode:'pointEnd',ball:{x:0,y:.095,z:7,vx:0,vy:0,vz:0},players:[{character:{name:'Whitney'}},{character:{name:'Henri'}}],match:comeback,beginPointEnd,advancePointEnd,updateUI(){},resetPlayers(){throw Error('unexpected flip');},call(){},showVictory(){shown++;},opponentName:()=> 'Champ',difficulty:2,beep(){},setTimeout(){}};context.pointEnd=beginPointEnd(context.ball,1,false);const run=Function('ctx',`with(ctx){return dt=>{const realDt=dt;${tick};};}`)(context);run(2);assert.equal(shown,0);run(1.3);assert.equal(shown,1);assert.equal(context.mode,'ended');run(1);assert.equal(shown,1);
console.log('Passed: match victory is revealed once, only after the final-ball settling interval.');

const {recoverEnergy}=await import('../dist/athlete.js');
let rests=0,flips=0;const resting={...context,mode:'pointEnd',match:new Match(),ball:{x:0,y:.095,z:7,vx:0,vy:0,vz:0},players:[{energy:70},{energy:60}],resetPlayers(){flips++;},restPlayers(event){rests++;for(const p of this.players)p.energy=recoverEnergy(p.energy,event);}};
resting.pointEnd=beginPointEnd(resting.ball,1,true);resting.pointEnd.restEvent={kind:'chase',changed:true};
const restTick=Function('ctx',`with(ctx){return dt=>{const realDt=dt;${tick};};}`)(resting);
restTick(2);assert.equal(rests,0);assert.equal(flips,0);restTick(1.3);assert.equal(rests,1);assert.equal(flips,1);assert.equal(resting.players[0].energy,70.18);assert.equal(resting.players[1].energy,60.18);restTick(1);assert.equal(rests,1);
console.log('Passed: chase breather applies once after ball settling, immediately before changing ends.');


