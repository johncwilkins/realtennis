import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../dist/three.module.js';
import {COURT as C} from '../dist/court-geometry.js';
import {replayCamera} from '../dist/point-replay.js';
// End spectators stay still even when the ball is behind them or on a roof.
for(const view of ['dedans','grille','overhead']){
 const base=replayCamera(view);
 for(const ball of [{x:4,y:6,z:-16},{x:-5,y:.1,z:15},{x:0,y:2,z:0}])assert.deepEqual(replayCamera(view,ball),base,`${view} does not track or zoom`);
}
const near=replayCamera('gallery',{x:2,y:1,z:12}),far=replayCamera('gallery',{x:2,y:1,z:-12});
assert.deepEqual(near.position,far.position);assert.notDeepEqual(near.target,far.target);assert.equal(near.fov,96);assert.equal(far.fov,96);
assert.equal(near.position[1],1.7,'original gallery eye level');
// Run the production wall-visibility path using real materials and end objects.
const source=fs.readFileSync(new URL('../dist/court.js',import.meta.url),'utf8'),code=source.slice(source.indexOf('function setReplayView('),source.indexOf('function flashImpact('));
const endGuides=[{group:new THREE.Group()},{group:new THREE.Group()}],solids=[new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({transparent:true,opacity:.12,depthWrite:false}))];let nearSide=null,mode=null;const context={endGuides,solids,setView(view){mode=view;solids[0].material.opacity=view==='overview'?.12:1;},setEndView(side){nearSide=side;endGuides.forEach(e=>e.group.visible=true);}};
const apply=Function('ctx','with(ctx){'+code+';return setReplayView;}')(context);for(const overview of [false,true]){apply(overview);assert.equal(nearSide,0,'all real end assemblies stay visible');assert.equal(mode,overview?'overview':'play');assert.ok(endGuides.every(e=>!e.group.visible));assert.equal(solids[0].material.opacity,1);assert.equal(solids[0].material.transparent,false);assert.equal(solids[0].material.depthWrite,true);}
assert.ok(replayCamera('grille').position[2]>-C.endRoofInner+.125,'grille camera is clear of the physical wall thickness');assert.ok(replayCamera('dedans').position[2]<C.halfLength-.125);assert.ok(replayCamera('grille').position[1]>2);

console.log("Passed: stationary end views, original gallery tracking/lens, solid replay walls and opening frames.");
