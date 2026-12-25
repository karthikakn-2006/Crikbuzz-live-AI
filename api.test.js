// Run the server first, then: npm run test:api
import test from 'node:test';import assert from 'node:assert';
const U=process.env.URL||'http://localhost:3000';
const post=(p,b,t)=>fetch(U+p,{method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+t},body:JSON.stringify(b)});
test('contract',async()=>{
 assert.equal((await (await fetch(U+'/api/health')).json()).status,'ok');
 const {token}=await (await post('/api/auth/signup',{email:`a${Date.now()}@x.in`,password:'password123',name:'A'})).json();
 assert.ok(token);
 assert.equal((await post('/api/matches/demo/simulate',{},token)).status,403);
 assert.equal((await post('/api/matches/demo/chat',{text:'you idiot'},token)).status,422);
 const {balls}=await (await fetch(U+'/api/matches/demo/balls?since=0')).json();
 balls.forEach((b,i)=>i&&assert.equal(b.seq,balls[i-1].seq+1));
});

const signup=async()=>(await (await post('/api/auth/signup',{email:`t${Date.now()}${Math.random()}@x.in`,password:'password123',name:'T'})).json()).token;
test('one prediction per over',async()=>{
 const t=await signup(),n=(await (await fetch(U+'/api/matches')).json()).matches[0].score.nextOver;
 const p={innings:n.innings,over:n.over,bucket:'6-10'};
 assert.equal((await post('/api/matches/demo/predictions',p,t)).status,201);
 assert.equal((await post('/api/matches/demo/predictions',p,t)).status,409);
});
test('sixth chat message is rate limited',async()=>{
 const t=await signup();const codes=[];
 for(let i=0;i<6;i++)codes.push((await post('/api/matches/demo/chat',{text:'go team '+i},t)).status);
 assert.deepEqual(codes,[201,201,201,201,201,429]);
});
test('reconnect replays missed balls in order',async()=>{
 await new Promise(r=>setTimeout(r,8000));
 const all=(await (await fetch(U+'/api/matches/demo/balls?since=0')).json()).balls,since=all.at(-3).seq;
 const ws=new WebSocket(U.replace('http','ws')+'/ws?matchId=demo&since='+since),got=[];
 await new Promise(done=>{ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.type==='ball'&&got.push(m.seq)===2)done()}});
 ws.close();assert.deepEqual(got,[since+1,since+2]);
});
