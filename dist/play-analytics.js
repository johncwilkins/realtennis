const MODES=new Set(['match','practice','tournament','tutorial']);
// Coarse milestones only. Shot counts and active seconds stay in this page's memory.
export class PlayAnalytics{
 constructor(getCounter=()=>globalThis.goatcounter){this.getCounter=getCounter;this.pending=new Map();this.retryIn=0;this.begin(null);}
 begin(kind){this.kind=kind;this.returns=0;this.seconds=0;this.sent=new Set();}
 emit(path,title){if(this.sent.has(path))return;this.sent.add(path);this.pending.set(path,{path,title,event:true});this.flush();}
 flush(){let counter;try{counter=this.getCounter();}catch{return;}if(typeof counter?.count!=='function')return;for(const [path,event]of this.pending){this.pending.delete(path);try{counter.count(event);}catch{/* Analytics cannot interrupt the game. */}}}
 humanReturn(kind){if(!MODES.has(kind))return;if(this.kind!==kind)this.begin(kind);this.returns++;this.emit('play-'+kind,'Playing '+kind);this.engaged();}
 engaged(){if(this.returns>=5&&this.seconds>=60)this.emit('play-engaged','Played for at least one active minute');}
 tick(dt,active){const elapsed=Math.max(0,Math.min(Number.isFinite(dt)?dt:0,1));if(active&&this.returns>0)this.seconds+=elapsed;this.engaged();this.retryIn-=elapsed;if(this.pending.size&&this.retryIn<=0){this.retryIn=1;this.flush();}}
 complete(){if(this.returns>0&&['match','tournament'].includes(this.kind))this.emit('play-match-complete','Completed a played match');}
}
