import {frameReplayCamera} from './replay-framing.js?v=smooth-replay-20261222';
import * as THREE from './three.module.js';
import {PointRecorder,poseNodes,readPose,packPose,unpackPose,applyPose,replaySample,replayCamera} from './point-replay.js?v=solid-replay-20261222';
const $=s=>document.querySelector(s),clock=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`;
export function setupPointReplay({scene,players,ballMesh,shadow,hideObjects=[],court,onOpen,onClose,onResize=()=>{}}){
 const recorder=new PointRecorder(),roots=[...players.map(p=>p.g),ballMesh,shadow],nodes=poseNodes(roots),camera=new THREE.PerspectiveCamera(88,1,.04,150);
 const panel=$('#pointReplay'),buttons=[$('#replayLastPoint'),$('#victoryPointReplay')],viewButtons=[...document.querySelectorAll('[data-replay-view]')],slider=$('#replayTime');
 let opened=false,time=0,playing=true,speed=1,view='dedans',clones=[],cloneNodes=[],saved=[],aPose=null,bPose=null,focus=null,context=null,visibilityRestore=null,viewport={width:innerWidth,height:innerHeight};
 let cameraView=null,cameraAspect=null,cameraShot=null,fitElapsed=0;
 const desiredCamera=new THREE.PerspectiveCamera();
 const trace=new THREE.Line(new THREE.BufferGeometry().setFromPoints(Array.from({length:32},()=>new THREE.Vector3())),new THREE.LineBasicMaterial({color:'#ffdb55',transparent:true,opacity:.55}));trace.visible=false;trace.frustumCulled=false;scene.add(trace);
 function resize(force=true){if(!opened)return;const rail=panel.getBoundingClientRect?.().width??Math.min(260,innerWidth*.4),width=Math.max(1,innerWidth-rail),height=innerHeight;if(force||width!==viewport.width||height!==viewport.height){viewport={width,height};onResize(viewport);}}
 function available(){for(const b of buttons){b.disabled=!recorder.last;b.title=recorder.last?'Watch the last completed point':'Available after a completed point';}}
 function capture(dt){if(opened||!recorder.current)return;const completed=recorder.capture(dt,()=>packPose(nodes,recorder.current.base),{ball:[ballMesh.position.x,ballMesh.position.y,ballMesh.position.z],shadowOpacity:shadow.material.opacity});if(completed)available();}
 function begin(meta){if(!opened&&!recorder.current)recorder.begin(readPose(nodes),meta);}
 function clear(){if(opened)close();recorder.clear();available();}
 function open(){if(opened||!recorder.last)return false;focus=document.activeElement;context=onOpen();opened=true;cameraView=null;cameraShot=null;time=0;playing=true;speed=+$('#replaySpeed').value;clones=roots.map(root=>{const copy=root.clone(true);scene.add(copy);return copy;});clones.at(-1).material=shadow.material.clone();cloneNodes=poseNodes(clones);aPose=new Float32Array(recorder.last.base.length);bPose=new Float32Array(aPose.length);saved=[...roots,...hideObjects].map(o=>[o,o.visible]);for(const [o]of saved)o.visible=false;visibilityRestore=court.beginReplay?.();panel.hidden=false;document.querySelector('#game').classList.add('replaying');slider.max=String(recorder.last.duration);$('#replayDescription').textContent=`${recorder.last.label} · ${recorder.last.trimmed?'Last three minutes · ':''}${clock(recorder.last.duration)}`;$('#replayClose').focus();resize();draw();return true;}
 function close(){if(!opened)return;opened=false;for(const clone of clones)scene.remove(clone);clones.at(-1).material.dispose();clones=[];cloneNodes=[];aPose=bPose=null;for(const [o,visible]of saved)o.visible=visible;saved=[];visibilityRestore?.();visibilityRestore=null;trace.visible=false;panel.hidden=true;document.querySelector('#game').classList.remove('replaying');onClose(context);if(focus?.isConnected)focus.focus();}
 function draw(dt=0){if(!opened)return;resize(false);const clip=recorder.last,{a,b,blend}=replaySample(clip,time);unpackPose(clip.base,a.pose,aPose);unpackPose(clip.base,b.pose,bPose);applyPose(cloneNodes,aPose,bPose,blend);const ball=a.ball.map((n,i)=>n+(b.ball[i]-n)*blend),at={x:ball[0],y:ball[1],z:ball[2]};
 const aspect=viewport.width/viewport.height,changedView=cameraView!==view||cameraAspect!==aspect;
 fitElapsed+=dt;
 // The fit search can choose a different solution at a wall bounce. Never apply
 // that discontinuity directly to the spectator camera or run the search per frame.
 if(changedView||!cameraShot||fitElapsed>=.15){
  cameraShot=frameReplayCamera(replayCamera(view,at),at,clones.slice(0,2).map(p=>({x:p.position.x,z:p.position.z,height:1.95*p.scale.y})),aspect);fitElapsed=0;
 }
 const shot=cameraShot;
 if(shot.overview)shot.position[1]=Math.max(34,6.9/aspect/Math.tan(25*Math.PI/180));
 desiredCamera.up.set(...shot.up);desiredCamera.position.set(...shot.position);desiredCamera.lookAt(...shot.target);
 camera.aspect=aspect;camera.up.copy(desiredCamera.up);camera.position.copy(desiredCamera.position);
 if(changedView){camera.quaternion.copy(desiredCamera.quaternion);camera.fov=shot.fov;}
 else if(dt>0){camera.quaternion.rotateTowards(desiredCamera.quaternion,Math.min(dt,.1)*.9);const step=Math.min(dt,.1)*24;camera.fov+=Math.max(-step,Math.min(step,shot.fov-camera.fov));}
 camera.updateProjectionMatrix();
 if(cameraView!==view){if(court.setReplayView)court.setReplayView(shot.overview);else{court.setView(shot.overview?'overview':'play');court.setEndView(shot.end);}}
 cameraView=view;cameraAspect=aspect;
 clones.at(-1).material.opacity=a.shadowOpacity+(b.shadowOpacity-a.shadowOpacity)*blend;slider.value=String(time);slider.setAttribute('aria-valuetext',`${clock(time)} of ${clock(clip.duration)}`);$('#replayClock').textContent=`${clock(time)} / ${clock(clip.duration)}`;$('#replayPlay').textContent=playing?'Pause':'Play';viewButtons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.replayView===view)));const points=clip.frames.filter(f=>f.t<=time&&f.t>=time-.22).map(f=>new THREE.Vector3(...f.ball));points.push(new THREE.Vector3(...ball));const positions=trace.geometry.getAttribute('position');points.forEach((p,i)=>positions.setXYZ(i,p.x,p.y,p.z));positions.needsUpdate=true;trace.geometry.setDrawRange(0,points.length);trace.visible=points.length>1;}
 function tick(dt){if(!opened)return;if(playing){time=Math.min(recorder.last.duration,time+Math.max(0,dt)*speed);if(time>=recorder.last.duration)playing=false;}draw(dt);}
 function toggle(){if(time>=recorder.last.duration)time=0;playing=!playing;draw();}
 for(const b of buttons)b.onclick=open;
 $('#replayClose').onclick=close;$('#replayPlay').onclick=toggle;$('#replayRestart').onclick=()=>{time=0;playing=true;draw();};
 slider.oninput=()=>{cameraShot=null;time=Math.max(0,Math.min(recorder.last.duration,+slider.value));playing=false;draw();};
 $('#replaySpeed').onchange=()=>{speed=+$('#replaySpeed').value;};
 for(const b of viewButtons)b.onclick=()=>{view=b.dataset.replayView;draw();};
 window.addEventListener('keydown',e=>{if(!opened)return;e.stopImmediatePropagation();if(e.code==='Escape'){e.preventDefault();close();}else if(!e.target.matches('input,select')&&e.code==='Space'){e.preventDefault();toggle();}else if(!e.target.matches('input,select')&&['ArrowLeft','ArrowRight'].includes(e.code)){e.preventDefault();cameraShot=null;time=Math.max(0,Math.min(recorder.last.duration,time+(e.code==='ArrowLeft'?-1:1)));playing=false;draw();}},{capture:true});
 available();return {begin,capture,finish:label=>recorder.end(label),clear,open,close,tick,resize,camera,get isOpen(){return opened;},get recording(){return !!recorder.current;},get pending(){return !!recorder.pending;},get last(){return recorder.last;}};
}
