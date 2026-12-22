import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../dist/three.module.js';
import {COURT as C} from '../dist/court-geometry.js';
import {replayCamera} from '../dist/point-replay.js';
import {frameReplayCamera} from '../dist/replay-framing.js';
function projected(shot,point,aspect){const camera=new THREE.PerspectiveCamera(shot.fov,aspect,.04,150);camera.position.set(...shot.position);camera.up.set(...shot.up);camera.lookAt(...shot.target);camera.updateMatrixWorld();return new THREE.Vector3(...point).project(camera);}
let count=0;
for(const aspect of [1363/936,16/9,.75])for(const view of ['dedans','grille','gallery'])for(const x of [-4,0,3.45,4]){
 const side=view==='grille'?-1:1,depth=side>0?C.halfLength:C.endRoofInner;
 const players=[{x,z:side*(depth-.55),height:2.12},{x:0,z:-side*7,height:1.95}],ball={x:x-.25,y:1.1,z:side*(depth-.3)};
 const original=replayCamera(view,ball),shot=frameReplayCamera(original,ball,players,aspect);
 assert.deepEqual(shot.position,original.position,'camera stays inside its opening');assert.equal(shot.end,0);
 for(const p of (shot.trackedActor===null?players:[players[shot.trackedActor]]))for(const y of [.04,p.height]){const clip=projected(shot,[p.x,y,p.z],aspect);assert.ok(Math.abs(clip.x)<.98&&clip.y>-.92&&clip.y<.92,`${view}, x=${x}, aspect=${aspect}: player visible (${clip.x},${clip.y})`);}
 count++;
}
// A player tight to the gallery-side wall also stays in frame.
for(const z of [-9,2,10]){const players=[{x:-4.35,z,height:2.12},{x:1,z:-7,height:2}],ball={x:-4.1,y:.5,z:z+.3};const shot=frameReplayCamera(replayCamera('gallery',ball),ball,players,1.5);for(const p of (shot.trackedActor===null?players:[players[shot.trackedActor]]))for(const y of [.04,p.height]){const clip=projected(shot,[p.x,y,p.z],1.5);assert.ok(Math.abs(clip.x)<.98&&clip.y>-.92&&clip.y<.92,`gallery tight-wall player visible: ${clip.x},${clip.y}`);}}
// Beyond-wall balls must not swing the camera away from the deep defender.
const players=[{x:3,z:-C.endRoofInner+.55,height:2},{x:0,z:7,height:2}],roofBall={x:3,y:4,z:-C.halfLength-1},roofShot=frameReplayCamera(replayCamera('grille',roofBall),roofBall,players,1.5);for(const p of players)for(const y of [.04,p.height])assert.ok(projected(roofShot,[p.x,y,p.z],1.5).y>-.92);
// Run the production wall-visibility path using real materials and end objects.
const source=fs.readFileSync(new URL('../dist/court.js',import.meta.url),'utf8'),code=source.slice(source.indexOf('function setReplayView('),source.indexOf('function flashImpact('));
const endGuides=[{group:new THREE.Group()},{group:new THREE.Group()}],solids=[new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({transparent:true,opacity:.12,depthWrite:false}))];let nearSide=null,mode=null;const context={endGuides,solids,setView(view){mode=view;solids[0].material.opacity=view==='overview'?.12:1;},setEndView(side){nearSide=side;endGuides.forEach(e=>e.group.visible=true);}};
const apply=Function('ctx','with(ctx){'+code+';return setReplayView;}')(context);for(const overview of [false,true]){apply(overview);assert.equal(nearSide,0,'all real end assemblies stay visible');assert.equal(mode,overview?'overview':'play');assert.ok(endGuides.every(e=>!e.group.visible));assert.equal(solids[0].material.opacity,1);assert.equal(solids[0].material.transparent,false);assert.equal(solids[0].material.depthWrite,true);}
assert.ok(replayCamera('grille').position[2]>-C.endRoofInner+.125,'grille camera is clear of the physical wall thickness');assert.ok(replayCamera('dedans').position[2]<C.halfLength-.125);assert.ok(replayCamera('grille').position[1]>2);
console.log(`Passed: solid replay walls/opening frames and ${count} deep-defender camera cases, tight gallery retrievals, portrait framing and beyond-wall ball fallback.`);
