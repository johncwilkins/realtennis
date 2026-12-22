import assert from 'node:assert/strict';
import {buildSphereHall} from '../dist/sphere-hall.js';
import {sphereReplayFrame} from '../dist/sphere-replay.js';
// Exercise the real wall painter with a tracing canvas, including all seven shows.
let calls=[];
const gradient={addColorStop(...args){calls.push(['stop',...args]);}};
const ctx=new Proxy({createLinearGradient:()=>gradient,createRadialGradient:()=>gradient},{get:(o,k)=>k in o?o[k]:(...args)=>calls.push([k,...args]),set:(o,k,v)=>{calls.push([k,v]);o[k]=v;return true;}});
const originalDocument=globalThis.document;
globalThis.document={createElement(){return {width:0,height:0,getContext:()=>ctx};}};
const hall=buildSphereHall();hall.setVisible(true);hall.startSession();
const left={x:1,y:1,z:-8},right={x:2,y:2,z:8};
for(let show=0;show<7;show++){
 if(show){hall.gameFinished({kind:'game'});hall.update(2,left);}
 hall.update(.1,left);const a=hall.captureReplay();
 hall.racketContact();hall.update(.12,right);const b=hall.captureReplay();
 calls=[];hall.update(.25,left);const live=hall.captureReplay(),liveDrawing=JSON.stringify(calls),restore=hall.beginReplay();
 calls=[];hall.renderReplay(a,b,0,left);const first=JSON.stringify(calls);assert.ok(calls.length>10,'replay paints real walls');
 calls=[];hall.renderReplay(a,b,0,left);assert.equal(calls.length,0,'paused replay does not advance walls');
 calls=[];hall.renderReplay(a,b,1,right);assert.notEqual(JSON.stringify(calls),first,'every motif moves on the recorded clock');
 assert.deepEqual(hall.captureReplay(),live,'watching replay leaves live motif and contact state unchanged');
 calls=[];hall.renderReplay(a,b,0,left);assert.equal(JSON.stringify(calls),first,'backward seek reproduces the same graphics and ball gaze');
 calls=[];restore();assert.equal(JSON.stringify(calls),liveDrawing,'closing restores the exact live wall picture');
 assert.deepEqual(hall.captureReplay(),live);
}
// Interpolate time at replay speed; a contact must not blink before its sample.
const a={time:10,motif:{index:1,previous:0,blend:.4},age:Infinity},b={time:10.1,motif:{index:1,previous:0,blend:.45},age:.02};
assert.equal(sphereReplayFrame(a,b,.5).age,Infinity);
assert.ok(Math.abs(sphereReplayFrame(a,b,.5).time-10.05)<1e-8);
const c={...b,time:10.2,age:.12};assert.ok(Math.abs(sphereReplayFrame(b,c,.5).age-.07)<1e-8);
const transition={...c,motif:{index:2,previous:1,blend:0}};
assert.equal(sphereReplayFrame(b,transition,.9).motif.index,1,'motif changes only at its recorded boundary');
globalThis.document=originalDocument;
console.log('Passed: all seven Sphere replay animations, recorded clock/contacts/gaze, pause, rewind, motif boundaries and exact live-state restoration.');
