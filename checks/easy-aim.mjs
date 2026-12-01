import assert from 'node:assert/strict';
import {contactShot} from '../dist/controls.js';
for(const side of [-1,1])for(const hand of [-1,1])for(const kind of ['regular','drive','power-drive','lob'])for(const accuracy of [25,50,100]){const player={x:0,z:7*side},shot=ahead=>contactShot({x:side*hand*.75,y:1.1,z:player.z-side*ahead},player,side,.6,hand,kind,accuracy);
 for(const ahead of [0,.1,.25,.4,.5])assert.equal(Math.abs(shot(ahead).angle),0,'comfortable contact stays straight');
 const late=shot(-.25),early=shot(.75);assert.ok(late.vx*side*hand>0,'slightly late forehand right / backhand left at either end');assert.ok(early.vx*side*hand<0,'slightly early forehand left / backhand right');assert.ok(Math.abs(late.angle)>.06&&Math.abs(late.angle)<.19,'clear useful placement without an extreme behind-body contact');assert.ok(Math.abs(early.angle)>.06&&Math.abs(early.angle)<.19);
 let previous=shot(-.8);for(let ahead=-.79;ahead<1.1;ahead+=.01){const next=shot(ahead);assert.ok(next.angle*hand<=previous.angle*hand+1e-10,'aim responds monotonically');assert.ok(Math.abs(next.angle-previous.angle)<.009,'no sudden angle jump at straight-window edge');assert.ok(Math.abs(next.angle)<=.481);previous=next;}
}
console.log('Passed broad straight aiming, easy early/late placement, mirrored hands/ends, smooth bounded steering and all shot types/accuracy levels.');

// Gallery is always the negative-X wall, whichever end the player occupies.
for(const side of [-1,1])for(const hand of [-1,1]){const p={x:0,z:side*7},shot=ahead=>contactShot({x:side*hand*.75,y:1.1,z:p.z-side*ahead},p,side,.6,hand,'drive');const shots=[shot(-1),shot(1.2)],gallery=shots.find(v=>v.vx<0),main=shots.find(v=>v.vx>0);assert.ok(gallery&&main);assert.ok(Math.abs(gallery.angle)<=.32+1e-10,'deliberate gallery aim remains available but less severe');assert.ok(Math.abs(main.angle)>.4,'main-wall aiming range remains intact');assert.equal(shot(.25).vx,0);}
console.log('Passed reduced gallery-side steering on both hands and both service ends, with straight and main-wall aiming preserved.');
