export function matchConfig({bestOf=1,decidingSetAtTwoAll=true,noAd=true}={}){
 return {gamesToSet:6,bestOf:[1,3,5].includes(+bestOf)?+bestOf:1,decidingSetAtTwoAll:decidingSetAtTwoAll!==false,noAd:noAd!==false};
}
export function startingGames(config,sets=[0,0]){
 const format=matchConfig(config),level=Math.floor(format.bestOf/2);
 return format.decidingSetAtTwoAll&&sets.every(wins=>wins===level)?[2,2]:[0,0];
}
export function formatDescription(config){
 const f=matchConfig(config);
 return `First to 6 games · ${f.bestOf===1?'one set':'best of '+f.bestOf+' sets'} · ${f.decidingSetAtTwoAll?'deciding set starts 2–2':'all sets start 0–0'} · ${f.noAd?'no-ad; deuce in set-winning games':'deuce in every game'}`;
}
