import * as THREE from './three.module.js';
import {COURT as C,GALLERIES} from './court-geometry.js';
export const POSE_SIZE=11;
export function poseNodes(roots){const nodes=[];for(const root of roots)root.traverse(o=>nodes.push(o));return nodes;}
export function readPose(nodes){const data=new Float32Array(nodes.length*POSE_SIZE);nodes.forEach((o,i)=>{data.set([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),o.visible?1:0],i*POSE_SIZE);});return data;}
export function packPose(nodes,base){const ids=[],values=[];nodes.forEach((o,i)=>{const at=i*POSE_SIZE,v=[...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray(),o.visible?1:0];if(v.some((n,k)=>Math.abs(n-base[at+k])>1e-6)){ids.push(i);values.push(...v);}});return {ids:new Uint16Array(ids),values:new Float32Array(values)};}
export function unpackPose(base,pose,into=new Float32Array(base.length)){into.set(base);pose.ids.forEach((id,i)=>into.set(pose.values.subarray(i*POSE_SIZE,(i+1)*POSE_SIZE),id*POSE_SIZE));return into;}
const qa=new THREE.Quaternion(),qb=new THREE.Quaternion();
export function applyPose(nodes,a,b,blend){nodes.forEach((o,i)=>{const at=i*POSE_SIZE;for(let k=0;k<3;k++){o.position.setComponent(k,a[at+k]+(b[at+k]-a[at+k])*blend);o.scale.setComponent(k,a[at+7+k]+(b[at+7+k]-a[at+7+k])*blend);}qa.fromArray(a,at+3);qb.fromArray(b,at+3);o.quaternion.copy(qa).slerp(qb,blend).normalize();o.visible=(blend<.5?a[at+10]:b[at+10])>.5;});}
export class PointRecorder{
 constructor({maxSeconds=180,fps=30}={}){this.maxSeconds=maxSeconds;this.interval=1/fps;this.clear();}
 clear(){this.current=null;this.last=null;this.pending=null;}
 begin(base,meta={}){if(this.current)return;this.current={base,meta:{...meta},frames:[],clock:0,next:0};}
 end(label){if(this.current)this.pending=label;}
 capture(dt,pose,extra={}){const c=this.current;if(!c)return false;c.clock+=Math.max(0,dt);if(c.clock<c.next&&!this.pending)return false;c.frames.push({t:c.clock,pose:typeof pose==='function'?pose():pose,...extra});c.next=(Math.floor(c.clock/this.interval)+1)*this.interval;while(c.frames.length>2&&c.clock-c.frames[0].t>this.maxSeconds)c.frames.shift();if(!this.pending)return false;const offset=c.frames[0].t;this.last={base:c.base,meta:c.meta,frames:c.frames.map(f=>({...f,t:f.t-offset})),duration:c.clock-offset,label:this.pending,trimmed:offset>this.interval*2};this.current=null;this.pending=null;return true;}
}
export function replaySample(clip,time){const frames=clip.frames,t=Math.max(0,Math.min(clip.duration,time));let lo=0,hi=frames.length-1;while(lo<hi){const mid=Math.ceil((lo+hi)/2);if(frames[mid].t<=t)lo=mid;else hi=mid-1;}const a=frames[lo],b=frames[Math.min(lo+1,frames.length-1)],blend=b.t>a.t?(t-a.t)/(b.t-a.t):0;return {a,b,blend:Math.max(0,Math.min(1,blend))};}
export function replayCamera(view,ball={x:0,y:1,z:0}){
 const aim=[ball.x*.35,Math.max(.9,Math.min(2.7,ball.y*.4+.7)),Math.max(-4,Math.min(4,ball.z*.3))];
 if(view==='overhead')return {position:[(C.roofOuterX+5)/2,34,(C.halfLength-C.endRoofInner)/2],target:[(C.roofOuterX+5)/2,0,(C.halfLength-C.endRoofInner)/2],up:[0,0,-1],fov:50,end:0,overview:true};
 if(view==='gallery')return {anchor:'gallery',position:[C.roofInnerX+.45,2.55,GALLERIES.find(g=>g.z>0).z],target:[Math.max(-4,ball.x),Math.max(.7,Math.min(3,ball.y)),ball.z],up:[0,1,0],fov:96,end:0,overview:false};
 if(view==='grille')return {position:[C.grille.x,2.55,-C.endRoofInner+.18],target:aim,up:[0,1,0],fov:88,end:0,overview:false};
 return {position:[C.dedans.x,2.45,C.halfLength-.18],target:aim,up:[0,1,0],fov:88,end:0,overview:false};
}
