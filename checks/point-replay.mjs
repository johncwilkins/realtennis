import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from '../dist/three.module.js';
import {PointRecorder,poseNodes,readPose,packPose,unpackPose,applyPose,replaySample,replayCamera} from '../dist/point-replay.js';
import {setupPointReplay} from '../dist/replay-ui.js';
import {COURT as C} from '../dist/court-geometry.js';
const root=new THREE.Group(),hand=new THREE.Group();root.add(hand);root.position.set(1,0,7);const nodes=poseNodes([root]),base=readPose(nodes);
hand.position.x=.8;hand.rotation.y=Math.PI/2;const changed=packPose(nodes,base);assert.equal(changed.ids.length,1);const full=unpackPose(base,changed);const copy=root.clone(true),copyNodes=poseNodes([copy]);applyPose(copyNodes,base,full,.5);assert.ok(Math.abs(copy.children[0].position.x-.4)<1e-6);assert.ok(Math.abs(copy.children[0].rotation.y-Math.PI/4)<1e-6);assert.equal(hand.position.x,.8);
hand.position.x=0;hand.rotation.y=0;assert.equal(packPose(nodes,base).ids.length,0,'static geometry does not fill replay memory');
const rec=new PointRecorder({maxSeconds:2,fps:30});rec.begin(base,{court:'9'});for(let i=0;i<90;i++)rec.capture(1/60,changed,{ball:[0,1,i],shadowOpacity:.1});assert.equal(rec.last,null);rec.end('Chase laid');assert.equal(rec.last,null,'finish is saved after capturing the final collision pose');rec.capture(1/60,changed,{ball:[1,.095,90],shadowOpacity:.2});const last=rec.last;assert.equal(last.label,'Chase laid');assert.deepEqual(last.frames.at(-1).ball,[1,.095,90]);assert.ok(last.duration>1.4&&last.duration<1.6);assert.equal(last.trimmed,false);assert.equal(replaySample(last,999).a,last.frames.at(-1));assert.equal(replaySample(last,-5).a,last.frames[0]);rec.begin(base,{court:'9'});const current=rec.current;rec.begin(base,{court:'1'});assert.equal(rec.current,current,'second serve stays in the same point');assert.equal(rec.last,last,'next serve does not erase the last completed point');for(let i=0;i<300;i++)rec.capture(1/60,changed,{ball:[0,1,i]});rec.end('Last point');rec.capture(.01,changed,{ball:[0,0,0]});assert.ok(rec.last.trimmed);assert.ok(rec.last.duration<=2.02);assert.ok(rec.last.frames.length<65);rec.clear();assert.equal(rec.last,null);assert.equal(rec.current,null);
const cameras=['dedans','gallery','overhead','grille'].map(v=>replayCamera(v,{x:2,y:1,z:4}));assert.ok(cameras[0].position[2]<C.halfLength);assert.ok(cameras[3].position[2]>-C.endRoofInner);assert.ok(cameras[1].position[0]<-4);assert.ok(cameras[2].position[1]>30);assert.deepEqual(cameras[2].up,[0,0,-1]);assert.equal(new Set(cameras.map(c=>JSON.stringify(c.position))).size,4);
// Run the real replay UI against a small scene. Recorded clones can move and
// change camera while the live players, ball and point-in-progress stay intact.
class Element{
 constructor(){this.disabled=false;this.hidden=true;this.value='1';this.dataset={};this.attrs={};this.classList={add(){},remove(){}};this.isConnected=true;}
 setAttribute(k,v){this.attrs[k]=v;}focus(){document.activeElement=this;}matches(){return false;}
}
const elements=new Map(),$=id=>{if(!elements.has(id))elements.set(id,new Element());return elements.get(id);},views=['dedans','gallery','overhead','grille'].map(v=>{const e=new Element();e.dataset.replayView=v;return e;});let keyHandler;
globalThis.document={querySelector:$,querySelectorAll:()=>views,activeElement:new Element()};globalThis.window={addEventListener(_name,handler){keyHandler=handler;}};globalThis.innerWidth=1200;globalThis.innerHeight=800;
const scene=new THREE.Scene(),players=[{g:new THREE.Group()},{g:new THREE.Group()}],ballMesh=new THREE.Mesh(new THREE.SphereGeometry(.1),new THREE.MeshBasicMaterial()),shadow=new THREE.Mesh(new THREE.CircleGeometry(.2),new THREE.MeshBasicMaterial({opacity:.18,transparent:true})),trail=new THREE.Group();for(const o of [...players.map(p=>p.g),ballMesh,shadow,trail])scene.add(o);
let venueTime=0,replayedVenue=null;let paused=false,restored=0,view='play',end=1,opening=0,lastViewport=null;const ui=setupPointReplay({scene,players,ballMesh,shadow,hideObjects:[trail],court:{captureReplay(){return {time:venueTime++};},renderReplay(a,b,blend,ball){replayedVenue={a,b,blend,ball};},setView(v){view=v;},setEndView(v){end=v;},beginReplay(){opening++;return ()=>opening--;}},onResize(size){lastViewport=size;},onOpen(){const state=paused;paused=true;return state;},onClose(state){paused=state;restored++;}});
assert.equal($('#replayLastPoint').disabled,true);assert.equal(ui.open(),false);ui.begin({court:'9'});for(let i=0;i<50;i++){players[0].g.position.x=i*.1;ballMesh.position.set(i*.1,1,2);ui.capture(.04);}ui.finish('Your point');ui.capture(.04);assert.equal($('#replayLastPoint').disabled,false);assert.equal($('#victoryPointReplay').disabled,false);
ui.begin({court:'9'});ui.capture(.04);const livePosition=players[0].g.position.clone(),liveBall=ballMesh.position.clone(),children=scene.children.length;assert.equal(ui.open(),true);assert.deepEqual(lastViewport,{width:940,height:800});assert.equal(ui.camera.aspect,940/800);assert.equal(replayedVenue.a.time,0,'recorded venue state reaches wall renderer');assert.ok(paused);assert.equal(players[0].g.visible,false);assert.equal(opening,1);assert.equal(scene.children.length,children+4);assert.ok(players[0].g.position.equals(livePosition));
for(const b of views){b.onclick();assert.equal(b.attrs['aria-pressed'],'true');assert.ok(players[0].g.position.equals(livePosition));assert.ok(ballMesh.position.equals(liveBall));}assert.equal(end,0);
$('#replayTime').value='0';$('#replayTime').oninput();$('#replaySpeed').value='.5';$('#replaySpeed').onchange();$('#replayPlay').onclick();ui.tick(.5);assert.ok(Math.abs(+$('#replayTime').value-.25)<1e-6);const venueSample=replaySample(ui.last,.25);assert.equal(replayedVenue.a,venueSample.a.venue);assert.equal(replayedVenue.blend,venueSample.blend);assert.ok(players[0].g.position.equals(livePosition));assert.equal(shadow.material.opacity,.18);ui.capture(5);assert.equal(ui.recording,true);
let stopped=false;keyHandler({code:'Escape',target:new Element(),preventDefault(){},stopImmediatePropagation(){stopped=true;}});assert.ok(stopped);assert.equal(ui.isOpen,false);assert.equal(paused,false);assert.equal(restored,1);assert.equal(opening,0);assert.equal(scene.children.length,children);assert.equal(players[0].g.visible,true);assert.equal(ballMesh.visible,true);assert.equal(trail.visible,true);assert.ok(players[0].g.position.equals(livePosition));ui.clear();assert.equal($('#replayLastPoint').disabled,true);
// Execute the actual animation entry: replay exits before match simulation,
// point transitions, energy, analytics, AI and all live player animation.
const source=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8'),prefix=source.slice(source.indexOf('function animate('),source.indexOf(' playAnalytics.tick('));let rendered=0,ticked=0;const context={requestAnimationFrame(){},lastTime:0,paused:false,pauseModal:false,pace:1,pointReplay:{isOpen:true,tick(){ticked++;},camera:{}},renderer:{render(){rendered++;}},scene};const animate=Function('ctx','with(ctx){'+prefix+'throw Error("live simulation reached");};return animate;}')(context);animate(100);assert.equal(ticked,1);assert.equal(rendered,1);
const html=fs.readFileSync(new URL('../dist/index.html',import.meta.url),'utf8');for(const id of ['replayLastPoint','victoryPointReplay','pointReplay','replayTime','replaySpeed'])assert.ok(html.includes(`id="${id}"`));
// End cameras must remain completely still throughout an entire point.
ui.begin({court:'9'});
for(let i=0;i<90;i++){
 const side=Math.floor(i/10)%2?1:-1;
 players[0].g.position.set(3,0,C.halfLength-.55);players[1].g.position.set(-2,0,-C.endRoofInner+.55);
 ballMesh.position.set(side*3,i%10===0?5:1,side*(C.halfLength-.25));ui.capture(.04);
}
ui.finish('Spectator cameras');ui.capture(.04);ui.open();
for(const button of views){
 $('#replayTime').value='0';$('#replayTime').oninput();button.onclick();$('#replayPlay').onclick();
 const rotation=ui.camera.quaternion.clone(),position=ui.camera.position.clone(),fov=ui.camera.fov;let moved=false;
 for(let i=0;i<180;i++){
  const previous=ui.camera.quaternion.clone();ui.tick(1/60);
  assert.ok(ui.camera.position.equals(position),'spectators stay in their seats');assert.equal(ui.camera.fov,fov,'no automatic zoom');
  if(button.dataset.replayView!=='gallery')assert.ok(ui.camera.quaternion.equals(rotation),'end/overhead view is stationary');
  else{assert.ok(previous.angleTo(ui.camera.quaternion)<.3,'gallery pan eases towards the ball');if(rotation.angleTo(ui.camera.quaternion)>.01)moved=true;}
 }
 if(button.dataset.replayView==='gallery')assert.ok(moved,'side gallery follows play');
}
ui.close();ui.clear();
delete globalThis.window;delete globalThis.document;
console.log('Passed: exact recorded/interpolated poses, bounded last-point history, final collision frame, four spectator cameras, timeline/half speed, live-state isolation, resume and pre-simulation replay guard.');

// The side rail leaves the full court height clear in overhead replay.
for(const [width,height] of [[1363,936],[1200,768],[1920,1080]]){
 const shot=replayCamera('overhead'),camera=new THREE.PerspectiveCamera(shot.fov,width/height,.04,150);camera.position.set(...shot.position);camera.up.set(...shot.up);camera.lookAt(...shot.target);camera.updateMatrixWorld();
 for(const z of [-C.endRoofInner,C.halfLength]){const point=new THREE.Vector3(0,0,z).project(camera),screenY=(1-point.y)*height/2;assert.ok(screenY>0&&screenY<height,`end wall visible in the unobstructed court viewport at ${width}×${height}`);}
}
assert.ok(replayCamera('gallery').position[0]>-4.5,'gallery camera is in front of the posts');assert.equal(replayCamera('gallery').end,0,'both end walls stay visible from the side gallery');
