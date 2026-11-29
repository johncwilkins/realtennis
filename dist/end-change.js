import {GALLERY_BAYS} from './court-geometry.js';
export const ACCESS_DOOR_Z=GALLERY_BAYS[1].z;
// Presentation-only movement: scoring has already changed ends, while the camera is held.
export class EndChange{
 constructor(players,oldSide){this.phase='exit';this.routes=players.map((p,i)=>this.route(p.g.position,i===0?oldSide:-oldSide,true));this.arrived=[false,false];}
 route(from,side,exit,destination=null){const inside={x:-4.05,z:side*ACCESS_DOOR_Z},outside={x:-5.45,z:inside.z};return {points:exit?[inside,outside]:[inside,{x:destination.x,z:destination.z}],index:0,start:{x:from.x,z:from.z},side};}
 get exited(){return this.phase==='exit'&&this.arrived.every(Boolean);}
 beginEntry(players,newSide){this.phase='flip';this.wait=.55;this.arrived=[false,false];this.routes=players.map((p,i)=>{const side=i===0?newSide:-newSide,destination={x:p.g.position.x,z:p.g.position.z};p.g.position.set(-5.45,0,side*ACCESS_DOOR_Z);p.g.visible=false;return this.route(p.g.position,side,false,destination);});}
 tick(dt){if(this.phase==='flip'){this.wait-=dt;if(this.wait<=0)this.phase='enter';}}
 move(i,p,dt){if(this.phase==='flip'||this.arrived[i]){p.velocity.vx=p.velocity.vz=0;return;}const route=this.routes[i];let remaining=Math.max(0,dt)*3.7;while(remaining>1e-8&&route.index<route.points.length){const to=route.points[route.index],dx=to.x-p.g.position.x,dz=to.z-p.g.position.z,d=Math.hypot(dx,dz);if(d<1e-6){route.index++;continue;}const step=Math.min(d,remaining);p.g.position.x+=dx/d*step;p.g.position.z+=dz/d*step;p.g.rotation.y=Math.atan2(dx,dz);remaining-=step;if(step===d)route.index++;}p.target.copy(p.g.position);p.g.visible=p.g.position.x> -5.1;p.velocity.vx=p.velocity.vz=0;p.plant=0;p.swing=0;p.celebrate=0;if(route.index===route.points.length){this.arrived[i]=true;if(this.phase==='enter')p.g.rotation.y=route.side===1?Math.PI:0;}}
 get done(){return this.phase==='enter'&&this.arrived.every(Boolean);}
}
