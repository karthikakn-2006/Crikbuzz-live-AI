// pure scoring rules, shared by the server and the unit tests
export const BUCKETS=['0-5','6-10','11+'];
export const bucketOf=runs=>runs<6?0:runs<11?1:2;
export const points=(bucket,runs)=>{const d=Math.abs(BUCKETS.indexOf(bucket)-bucketOf(runs));return d===0?10:d===1?3:0};
export const oversText=legal=>`${Math.floor(legal/6)}.${legal%6}`;

export const canPredict=(next,innings,over)=>innings===next.innings&&over===next.over&&over<=20;

export const REFUSAL="I can only answer about this match: score, overs, run rate, target, wickets, fours, sixes, wides, top scorer, top wicket-taker, partnership, powerplay, any over, last wicket, dot balls, extras, and a player's runs, balls, strike rate, wickets or economy.";
export const INTENTS=['scorer','bowler','rate','score','fallen','overs','target','fours','sixes','wides','partnership','dots','lastwicket','lastover','over','powerplay','extras','none'];

// balls: this match; card: current innings. Returns null when keywords are not enough.
export function intentOf(question,balls){
  const s=question.toLowerCase().trim();
  if(/\bwill\b|predict|who.*\bwin|yesterday|last match/.test(s))return {intent:'none'};
  const names=[...new Set(balls.flatMap(b=>[b.batter,b.bowler]))];
  const player=names.find(n=>new RegExp(`\\b${n.toLowerCase()}\\b`).test(s));
  if(player){
    const stat=/strike ?rate/.test(s)?'sr':/economy/.test(s)?'economy':/balls/.test(s)?'faced':/six/.test(s)?'sixes':/four/.test(s)?'fours':/wicket/.test(s)?'wickets':/\bruns?\b|score/.test(s)?'runs':null;
    return stat?{intent:'player',player,stat}:{intent:'none'};
  }
  // a question about one particular person we don't know must not get a match total
  if(/\b(did|has|does) (?!the (team|side))\w+.*\b(score[d]?|hit|take[n]?|got)\b/.test(s))return {intent:'none'};
  const n=s.match(/\bover (\d+)\b|\b(\d+)(?:st|nd|rd|th) over\b/);
  if(n)return {intent:'over',n:+(n[1]||n[2])};
  const rules=[
    ['partnership',/partnership/],['powerplay',/power ?play/],['dots',/dot balls?/],['extras',/extras/],
    ['lastwicket',/(last|latest) wicket|who (got|was) out/],['lastover',/(last|previous) over/],
    ['scorer',/top (run[- ]?)?scorer|most runs|highest scorer/],
    ['bowler',/wicket.?taker|most wickets|best bowler/],
    ['fallen',/how many wickets|wickets (have )?(fallen|down|lost)/],
    ['fours',/how many (fours|boundaries of four)|number of fours/],
    ['sixes',/how many sixes|number of sixes/],
    ['wides',/how many wides|number of wides/],
    ['rate',/^(what('s| is) the )?(current )?run ?rate\??$/],
    ['target',/target|runs (needed|required)|need to win/],
    ['overs',/how many overs|overs (bowled|completed|done)/],
    ['score',/^(what('s| is) the )?(current )?score( now)?\??$/]];
  const hit=rules.find(([,re])=>re.test(s));
  return hit?{intent:hit[0]}:null;
}

// every number comes from here, never from the model
export function answer({intent,player,stat,n},balls,card){
  if(!balls.length)return 'No balls yet in this match.';
  const runsOf=b=>b.kind==='run'?b.runs:0;
  const count=(list,f)=>list.filter(f).length;
  const top=(key,val)=>{const t={};for(const b of balls)t[b[key]]=(t[b[key]]||0)+val(b);return Object.entries(t).sort((a,b)=>b[1]-a[1])[0]};
  const now=balls.filter(b=>b.innings===card.innings),sum=l=>l.reduce((a,b)=>a+b.runs,0),legal=l=>l.filter(b=>b.kind!=='wide').length;
  if(intent==='partnership'){const i=now.findLastIndex(b=>b.kind==='wicket'),p=now.slice(i+1);return `The current partnership is ${sum(p)} runs from ${legal(p)} balls.`}
  if(intent==='powerplay'){const p=now.filter(b=>b.over<=6);return `Powerplay (overs 1-6) so far: ${sum(p)} runs, ${count(p,b=>b.kind==='wicket')} wicket(s).`}
  if(intent==='over'){const p=now.filter(b=>b.over===n);return p.length?`Over ${n} of this innings: ${sum(p)} runs.`:`Over ${n} has not been bowled in this innings.`}
  if(intent==='lastover'){const done=Math.floor(legal(now)/6);return done?`Over ${done} went for ${sum(now.filter(b=>b.over===done))} runs.`:'No over is complete yet.'}
  if(intent==='lastwicket'){const w=now.findLast(b=>b.kind==='wicket');return w?`${w.batter} was the last one out, bowled by ${w.bowler}.`:'No wickets in this innings yet.'}
  if(intent==='dots')return `${count(balls,b=>b.kind==='run'&&!b.runs)} dot balls in this match.`;
  if(intent==='extras')return `${sum(balls.filter(b=>b.kind==='wide'))} extras (all wides) in this match.`;
  if(intent==='player'){
    const bat=balls.filter(b=>b.batter===player), bowl=balls.filter(b=>b.bowler===player);
    if(stat==='faced')return `${player} has faced ${legal(bat)} balls.`;
    if(stat==='sr')return legal(bat)?`${player}'s strike rate is ${(bat.reduce((a,b)=>a+runsOf(b),0)*100/legal(bat)).toFixed(1)}.`:`${player} has not batted yet.`;
    if(stat==='economy')return legal(bowl)?`${player}'s economy is ${(sum(bowl)*6/legal(bowl)).toFixed(2)}.`:`${player} has not bowled yet.`;
    if(stat==='wickets')return `${player} has taken ${count(bowl,b=>b.kind==='wicket')} wicket(s).`;
    if(stat==='fours')return `${player} has hit ${count(bat,b=>runsOf(b)===4)} four(s).`;
    if(stat==='sixes')return `${player} has hit ${count(bat,b=>runsOf(b)===6)} six(es).`;
    return `${player} has ${bat.reduce((a,b)=>a+runsOf(b),0)} runs.`;
  }
  if(intent==='scorer'){const [n,v]=top('batter',runsOf);return `${n} is the top scorer with ${v} runs.`}
  if(intent==='bowler'){const [n,v]=top('bowler',b=>+(b.kind==='wicket'));return v?`${n} leads with ${v} wicket(s).`:'No wickets yet.'}
  if(intent==='rate')return `The run rate is ${card.runRate}.`;
  if(intent==='score')return `${card.batting}: ${card.runs}/${card.wickets} in ${card.overs} overs.`;
  if(intent==='fallen')return `${card.batting} have lost ${card.wickets} wicket(s).`;
  if(intent==='overs')return `${card.overs} overs bowled in this innings.`;
  if(intent==='target')return card.target?`Target ${card.target}. ${card.batting} need ${Math.max(card.target-card.runs,0)} more.`:'No target yet: this is the first innings.';
  if(intent==='fours')return `${count(balls,b=>runsOf(b)===4)} fours in this match.`;
  if(intent==='sixes')return `${count(balls,b=>runsOf(b)===6)} sixes in this match.`;
  if(intent==='wides')return `${count(balls,b=>b.kind==='wide')} wides in this match.`;
  return REFUSAL;
}

// AI text may not introduce numbers or events that the data does not hold
export const grounded=(text,facts)=>(text.match(/\d+(\.\d+)?/g)||[]).every(n=>(facts.match(/\d+(\.\d+)?/g)||[]).includes(n));
export function saysOnly(text,{kind,runs}){
  const t=text.toLowerCase();
  if((t.match(/\d+/g)||[]).some(n=>+n!==runs))return false;
  if(/\bsix(es)?\b|maximum/.test(t)&&runs!==6)return false;
  if(/\bfour\b|boundary/.test(t)&&runs!==4)return false;
  if(/\bout\b|wicket|bowled|caught/.test(t)&&kind!=='wicket')return false;
  return !/century|fifty|hat.?trick/.test(t);
}
