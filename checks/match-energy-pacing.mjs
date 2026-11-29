import assert from 'node:assert/strict';
import fs from 'node:fs';
import {expendEnergy,recoverEnergy,matchEnergyScale} from '../dist/athlete.js';
import {ROSTER,SKILLS} from '../dist/roster.js';
const c={...ROSTER[0],ratings:Object.fromEntries(Object.keys(SKILLS).map(k=>[k,50]))};
// Reference rallies: six points/game, four returns/player/point, mixed strokes,
// 4.5 m of movement/return, one change of ends every twelve returns.
function play(match,games,{hard=false}={}){let energy=100;for(let i=1;i<=games*24;i++){const stroke=hard?'power-drive':i%20<5?'drive':i%20===5?'lob':'regular';energy=expendEnergy(energy,c,{match,distance:4.5,acceleration:6,stroke,power:hard?1:stroke==='drive'?.65:.5});if(i%24===0)energy=recoverEnergy(energy,{kind:i%192===0?'set':'game'});if(i%12===0)energy=recoverEnergy(energy,{changed:true});}return energy;}
const short=play({gamesToSet:3,bestOf:1},3),single=play({gamesToSet:6,bestOf:1},8),three=play({gamesToSet:6,bestOf:3},24),five=play({gamesToSet:6,bestOf:5},40);
assert.ok(short>=90&&short<100);assert.ok(single>=80&&single<90);assert.ok(three>=70&&three<80);assert.ok(five>=70&&five<80);assert.ok(Math.abs(three-five)<3);assert.ok(matchEnergyScale({bestOf:3})>matchEnergyScale({bestOf:5}));assert.ok(play({gamesToSet:3,bestOf:1},3,{hard:true})<short-15,'power drives still spend substantially more effort');
const game=fs.readFileSync(new URL('../dist/game.js',import.meta.url),'utf8');assert.ok(game.includes('{match,distance,acceleration:'));assert.ok(game.includes('{match,stroke:shotChoice.kind'));assert.ok(game.includes("{match,stroke:velocity.kind??'regular'"));console.log('Passed format-sensitive reference pacing with effort/stamina preserved.',{short,single,three,five});
