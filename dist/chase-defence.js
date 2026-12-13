import {playDepth} from './court-geometry.js';
const YARD=.9144;
// A conservative margin: close calls are played, even with perfect placement.
export function chaseLeaveMargin(profile={}){
 const intelligence=Number.isFinite(profile.intelligence)?profile.intelligence:50;
 const iq=Math.max(0,Math.min(1,intelligence/100));
 return (4-2*iq)*YARD;
}
// Trace the live collision step without changing the rally or awarding a point.
// An opening, net, out ball or uncertain trajectory is not a safe second bounce.
export function predictSecondBounce(ball,physics){
 if((ball.bounces||0)>=2)return null;
 const b={...ball};
 for(let i=0;i<720;i++){
  const stopped=physics(b,1/120,false);
  if(stopped){
   if(!(b.bounces>=2)||!b.crossed||b.serve||b.caughtOpening)return null;
   const side=Math.sign(b.z);if(!side)return null;
   return {end:side===1?'service':'hazard',distance:playDepth(side)-Math.abs(b.z),x:b.x,z:b.z,time:(i+1)/120};
  }
 }
 return null;
}
export function chaseLeaveDecision(ball,chase,profile,physics){
 // Only leave when the computer owns the chase; a challenger must beat it.
 if(!chase||chase.owner!==1||ball.last!==0)return null;
 const landing=predictSecondBounce(ball,physics);
 if(!landing||landing.end!==chase.end)return null;
 const margin=landing.distance-chase.distance;
 return margin>chaseLeaveMargin(profile)+1e-6?{...landing,margin}:null;
}
