import {COURT as C} from './court-geometry.js';
const radians=Math.PI/180;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Keep players (head and feet) in the court viewport beside the replay panel.
// The camera stays in its spectator opening; only its aim and lens adapt.
export function frameReplayCamera(shot,ball,actors,aspect=1.5){
 if(shot.overview||!actors?.length)return shot;
 const origin=shot.position,points=[];
 for(const p of actors){const h=p.height??1.9;points.push([p.x,.04,p.z],[p.x,h,p.z]);}
 const ballPoint=[ball.x,ball.y,ball.z],baseYaw=shot.anchor==='gallery'?Math.PI/2:Math.atan2(shot.target[0]-origin[0],shot.target[2]-origin[2]);
 function fit(list){
  const deltas=list.map(p=>p.map((n,i)=>n-origin[i]));let best=null;
  function candidate(yaw,pitch){const sy=Math.sin(yaw),cy=Math.cos(yaw),sp=Math.sin(pitch),cp=Math.cos(pitch);let need=0;
   for(const [x,y,z]of deltas){const depth=x*sy*cp-y*sp+z*cy*cp;if(depth<=.025)return;const rx=(-x*cy+z*sy)/depth,ry=(x*sy*sp+y*cp+z*cy*sp)/depth;need=Math.max(need,Math.abs(rx)/(.90*Math.max(.35,aspect)),Math.abs(ry)/.88);}
   const cost=need+.018*Math.abs(wrap(yaw-baseYaw));if(!best||cost<best.cost)best={yaw,pitch,need,cost};
  }
  for(let yaw=-75;yaw<=75;yaw+=5)for(let pitch=-10;pitch<=80;pitch+=5)candidate(baseYaw+yaw*radians,pitch*radians);
  if(!best)return null;const centre={...best};for(let yaw=-5;yaw<=5;yaw++)for(let pitch=-5;pitch<=5;pitch++)candidate(centre.yaw+yaw*radians,centre.pitch+pitch*radians);
  return best;
 }
 let fitted=fit([...points,ballPoint]),trackedActor=null;
 const limit=Math.tan(75*radians),outsideEnd=ball.z< -C.endRoofInner-.15||ball.z>C.halfLength+.15;
 if(!fitted||fitted.need*1.06>limit){
  if(outsideEnd)fitted=fit(points);
  else{trackedActor=actors.reduce((best,p,i)=>Math.hypot(p.x-ball.x,p.z-ball.z)<Math.hypot(actors[best].x-ball.x,actors[best].z-ball.z)?i:best,0);const p=actors[trackedActor],local=[[p.x,.04,p.z],[p.x,p.height??1.9,p.z]];fitted=fit([...local,ballPoint]);if(!fitted||fitted.need*1.06>limit)fitted=fit(local);}
 }
 if(!fitted)return shot;
 const {yaw,pitch}=fitted,forward=[Math.sin(yaw)*Math.cos(pitch),-Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];
 return {...shot,trackedActor,target:origin.map((n,i)=>n+forward[i]*10),fov:Math.max(shot.fov,Math.min(150,2*Math.atan(fitted.need*1.06)/radians))};
}
