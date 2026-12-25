import test from 'node:test';import assert from 'node:assert';
import {points,oversText} from './logic.js';
test('prediction points',()=>{
 assert.equal(points('0-5',5),10);assert.equal(points('0-5',6),3);assert.equal(points('0-5',11),0);
 assert.equal(points('6-10',10),10);assert.equal(points('11+',10),3);
});
test('overs text',()=>{assert.equal(oversText(0),'0.0');assert.equal(oversText(7),'1.1');assert.equal(oversText(120),'20.0')});

import {canPredict,intentOf,answer,REFUSAL} from './logic.js';
const ball=(batter,bowler,kind,runs)=>({batter,bowler,kind,runs});
const balls=[ball('Charger Arun','Mariner Kiran','run',6),ball('Charger Arun','Mariner Kiran','run',4),
  ball('Charger Bala','Mariner Kiran','wicket',0),ball('Charger Arun','Mariner Jai','wide',1)];
const card={batting:'Chennai Chargers',runs:11,wickets:1,overs:'0.3',runRate:22,target:null};
const ask=q=>answer(intentOf(q,balls)||{intent:'none'},balls,card);

test('only the next over is open',()=>{
  const next={innings:1,over:3};
  assert.ok(canPredict(next,1,3));
  assert.ok(!canPredict(next,1,2));assert.ok(!canPredict(next,1,4));assert.ok(!canPredict(next,2,3));
});
test('ask uses stored numbers',()=>{
  assert.match(ask('who is the top scorer?'),/Charger Arun.*10/);
  assert.match(ask('most wickets?'),/Mariner Kiran.*1/);
  assert.match(ask('how many wickets have fallen?'),/lost 1/);
  assert.match(ask('how many sixes?'),/^1 sixes/);
  assert.match(ask('how many fours did Charger Arun hit?'),/hit 1 four/);
  assert.match(ask('how many wickets did Mariner Kiran take?'),/taken 1/);
  assert.match(ask('what is the target?'),/first innings/);
});
test('ask refuses what the data cannot answer',()=>{
  for(const q of ['who will win?','how many runs did Kohli score?','how many sixes did Dhoni hit?','what happened yesterday?'])
    assert.equal(ask(q),REFUSAL,q);
});

import {saysOnly,grounded} from './logic.js';
test('AI text guard',()=>{
  assert.ok(saysOnly('Cracked away for four!',{kind:'run',runs:4}));
  assert.ok(!saysOnly('A huge six!',{kind:'run',runs:1}));
  assert.ok(!saysOnly('He is out!',{kind:'run',runs:0}));
  assert.ok(!grounded('Scored 99 runs','Top scorer: 40 runs'));
});
test('partnership and player rates',()=>{
  const b=(kind,runs)=>({batter:'A B',bowler:'C D',kind,runs,innings:1,over:1});
  const l=[b('run',4),b('wicket',0),b('run',2),b('wide',1)],c={innings:1};
  assert.match(answer(intentOf('current partnership?',l),l,c),/3 runs from 1 balls/);
  assert.match(answer(intentOf('a b strike rate',l),l,c),/200\.0/);
});
