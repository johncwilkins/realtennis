// Replay wall animations from recorded time, never from the live game clock.
export function sphereReplayFrame(a,b=a,blend=0){
 const k=Math.max(0,Math.min(1,blend)),time=a.time+(b.time-a.time)*k;
 if(k===1)return {time:b.time,motif:{...b.motif},age:b.age};
 const same=a.motif.index===b.motif.index&&a.motif.previous===b.motif.previous;
 const motif={...a.motif,blend:same?a.motif.blend+(b.motif.blend-a.motif.blend)*k:a.motif.blend};
 // A hit resets age. Do not interpolate backwards and blink before contact.
 let age=a.age;
 if(Number.isFinite(age))age=b.age>=age&&Number.isFinite(b.age)?age+(b.age-age)*k:age+(time-a.time);
 return {time,motif,age};
}
