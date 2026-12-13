import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../dist/three.module.js';
import {chaseLeaveMargin,predictSecondBounce,chaseLeaveDecision} from '../dist/chase-defence.js';
import {Match} from '../dist/rules.js';
import {OpponentStroke} from '../dist/opponent-stroke.js';
import {COURT as C,playDepth,sideRoofHeight,endRoofHeight,wallX,wallNormal,reflect,galleryCollision,GALLERIES,roofBounce} from '../dist/court-geometry.js';
import {floorBounce} from '../dist/rally.js';
import {solveShot} from '../dist/shot.js';
import {serviceBall,canReturnService} from '../dist/serves.js';
const source=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');
const code=source.slice(source.indexOf('function physics('),source.indexOf('function forecast('));
const physics=Function('C','sideRoofHeight','endRoofHeight','wallX','wallNormal','reflect','galleryCollision','roofBounce','floorBounce','galleries','beep','fault','point','fall','court',code+';return physics;')(C,sideRoofHeight,endRoofHeight,wallX,wallNormal,reflect,galleryCollision,roofBounce,floorBounce,GALLERIES,()=>{},()=>{},()=>{},()=>{},{collectBall(){}});
const YARD=.9144;
assert.equal(chaseLeaveMargin({intelligence:100}),2*YARD);
assert.equal(chaseLeaveMargin({intelligence:0}),4*YARD);
assert.equal(chaseLeaveMargin({intelligence:50}),3*YARD);
for(const side of [1,-1]){
 const ball={x:0,y:1,z:side*7,vx:0,vy:1,vz:-side*2,bounces:0,crossed:true,last:0,serve:false};
 const original={...ball},landing=predictSecondBounce(ball,physics);
 assert.ok(landing);assert.deepEqual(ball,original,'forecast never mutates the live ball');
 assert.equal(landing.end,side===1?'service':'hazard');
 for(const yards of [1,1.9,2,2.1,3,3.9,4.1])for(const intelligence of [0,25,50,75,100]){
  const chase={owner:1,end:landing.end,distance:landing.distance-yards*YARD};
  const decision=chaseLeaveDecision(ball,chase,{intelligence},physics);
  assert.equal(!!decision,yards>4-2*intelligence/100+1e-8,`margin ${yards} yd, IQ ${intelligence}`);
  if(decision){const match=new Match();match.playing=[chase];assert.equal(match.fall({end:landing.end,distance:landing.distance,striker:0}).winner,1,'letting this bounce happen really wins the chase for the computer');}
 }
 const chase={owner:1,end:landing.end,distance:landing.distance-3*YARD};
 assert.ok(chaseLeaveDecision(ball,chase,{intelligence:100},physics));
 assert.equal(chaseLeaveDecision(ball,chase,{intelligence:0},physics),null,'weak thinkers still play a three-yard margin');
 assert.equal(chaseLeaveDecision(ball,{...chase,owner:0},{intelligence:100},physics),null,'challenging a chase never suppresses a return');
 assert.equal(chaseLeaveDecision(ball,{...chase,end:side===1?'hazard':'service'},{intelligence:100},physics),null);
 assert.equal(chaseLeaveDecision({...ball,last:1},chase,{intelligence:100},physics),null);
 assert.equal(chaseLeaveDecision(ball,null,{intelligence:100},physics),null);
 // Rebounded shots use the same real second-bounce position.
 for(const rebound of [{...ball,x:4.7,vx:6},{...ball,x:3.9,z:side*(playDepth(side)-.4),vz:side*14}]){
  const projected=predictSecondBounce(rebound,physics);assert.ok(projected,'wall rebound has a legal second bounce');
  const live={...rebound};for(let n=0;n<720;n++)if(physics(live,1/120,false))break;
  assert.equal(projected.distance,playDepth(Math.sign(live.z))-Math.abs(live.z));assert.ok(live.wallContacts>0||live.backContacts>0);
 }
}
// Legal serves are traced through the roof and service bounce; openings, net
// faults and out balls must never be mistaken for a winning second bounce.
assert.ok(predictSecondBounce({...serviceBall('long'),bounces:0,crossed:false,last:0,serve:true,roof:false},physics));
for(const [from,target] of [[{x:-1,y:1.1,z:7},{x:C.grille.x,y:C.grille.y,z:-C.endRoofInner}],[{x:1,y:1.2,z:-7},{x:0,y:1.1,z:C.halfLength}]]){
 const ball={...from,...solveShot(from,target,{power:.6}),bounces:0,crossed:false,last:0,serve:false,roof:false};assert.equal(predictSecondBounce(ball,physics),null,'winning opening must be defended');
}
assert.equal(predictSecondBounce({x:0,y:.2,z:1,vx:0,vy:0,vz:-10,bounces:0,crossed:false,last:0},physics),null);
assert.equal(predictSecondBounce({x:0,y:6,z:5,vx:0,vy:20,vz:1,bounces:0,crossed:true,last:0},physics),null);
assert.equal(predictSecondBounce({x:0,y:1,z:5,bounces:0,crossed:true,last:0},()=>false),null,'unknown landing stays playable');
// Exercise the actual forecast: stand off and cancel preparation, then resume
// the normal interception when a later read is too close to call.
const ball={x:0,y:1,z:7,vx:0,vy:1,vz:-2,bounces:0,crossed:true,last:0,serve:false},landing=predictSecondBounce(ball,physics);
const match=new Match();match.playing=[{owner:1,end:'service',distance:landing.distance-3*YARD}];
const opponentStroke=new OpponentStroke();opponentStroke.phase='prepare';let intercepts=0;
const ctx={practice:false,players:[{}, {g:{position:new THREE.Vector3(1,0,7)},velocity:{vx:1,vz:0},waitBack:true}],ball,match,profileFor:()=>({intelligence:100}),physics,chaseLeaveDecision,opponentStroke,THREE,sideOf:()=>1,tambourRead:{intercept(){intercepts++;return {x:2,z:8};}}};
const forecast=Function('ctx','with(ctx){'+source.slice(source.indexOf('function forecast('),source.indexOf('function hit('))+';return forecast;}')(ctx);
assert.deepEqual(forecast().target,ctx.players[1].g.position);assert.equal(ctx.players[1].leaveChase,true);assert.equal(opponentStroke.phase,'reading');assert.equal(intercepts,0);
match.playing[0].distance=landing.distance-YARD;assert.deepEqual(forecast().target,new THREE.Vector3(2,0,8));assert.equal(ctx.players[1].leaveChase,false);assert.equal(intercepts,1);
// The live contact path must not swing or touch a ball marked to leave.
const start=source.indexOf("if(mode==='rally'){if(!practice&&ball.last===0&&aiReaction"),end=source.indexOf(" $('#serveOptions').hidden",start),rally=source.slice(start,end);
let hits=0,ticks=0;
const live={mode:'rally',practice:false,ball:{x:0,y:1,z:7,last:0,crossed:true,serve:false},aiReaction:0,dt:.016,t:100,players:[{}, {g:{position:new THREE.Vector3(0,0,7)},velocity:{},leaveChase:true}],profileFor:()=>({}),physics:()=>false,opponentStroke:{tick(){ticks++;},canHit:()=>true},tutorial:{active:false},canReturnService,sideOf:()=>1,opponentCanContact:()=>true,hit(){hits++;live.mode='pointEnd';},trailPoints:[new THREE.Vector3()],trailGeo:{setFromPoints(){}},THREE};
const tick=Function('ctx','with(ctx){return ()=>{'+rally+'};}')(live);tick();assert.equal(hits,0);assert.equal(ticks,0);live.players[1].leaveChase=false;tick();assert.equal(hits,1);assert.equal(ticks,1);
console.log('Passed: intelligence scales two-to-four-yard leave margin, both chase ends, live wall/roof predictions, winning-opening safety, defended points, cancelled preparation and resumed close-call interception.');
