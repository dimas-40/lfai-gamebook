import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync,statSync,readFileSync} from 'node:fs';
import {acts,recordings} from '../lingua/train/script.js';
import {restore,advance,clock,elapsed,result,reply,notes,revisit,summary,scramble,tutoring} from '../lingua/train/route.js';
const url=path=>new URL('../lingua/train/'+path,import.meta.url);
test('All 32 London routes keep time, match the earlier choices and end correctly',()=>{
 const counts={dance:0,rain:0,letter:0};
 const cost=[[1,3],[0,4],[3,1],[2,0],[3,5]];
 for(let n=0;n<32;n++){
  let state=restore(),minutes=0;
  const bits=cost.map((_,i)=>n>>i&1);
  for(const [i,c] of bits.entries()){
   assert.equal(result(state),null);
   assert.equal(reply(state,i).audio,'q'+i+([1,2,4].includes(i)?bits[i-1]:0));
   const previous=state;
   state=advance(state,c,i===2);
   minutes+=cost[i][c];
   assert.equal(previous.steps.length,i);
   assert.equal(elapsed(state),minutes);
   assert.equal(clock(minutes),minutes<12?'20:'+(48+minutes):'21:0'+(minutes-12));
   assert.deepEqual(restore(JSON.parse(JSON.stringify(state))),state);
  }
  const id=minutes>=12?'rain':bits[2]?'letter':'dance';
  assert.equal(result(state),id);
  assert.deepEqual(state.found,[id]);
  assert.ok(summary(state).includes(bits[3]?'바로 9번':'2분이 더'));
  assert.deepEqual(notes(state).filter(x=>x.practice).map(x=>x.i),[2]);
  const script=tutoring(state);
  for(const {answer} of notes(state))assert.ok(script.includes(answer.line));
  assert.deepEqual(script.split('\n').filter(l=>l.startsWith('• ')),['• '+notes(state)[2].answer.line]);
  const review=revisit(revisit(state,2),4,true);
  assert.deepEqual(notes(review).filter(x=>x.practice).map(x=>x.i),[4]);
  assert.equal(elapsed(review),minutes);
  assert.equal(result(review),id);
  assert.throws(()=>advance(state,1));
  counts[id]++;
 }
 assert.deepEqual(counts,{dance:8,rain:12,letter:12});
});
test('Only valid, contiguous choices and known endings are restored',()=>{
 assert.deepEqual(restore(null),{steps:[],found:[]});
 assert.deepEqual(restore({steps:[{choice:1},null,{choice:0}],found:['fake','rain','rain']}),{steps:[{choice:1,practice:false}],found:['rain']});
 assert.throws(()=>advance(restore(),'1'));
});
test('Every utterance has sound, every puzzle has a matching spoken reference',()=>{
 const lines=recordings(),targets=JSON.parse(readFileSync(url('train-targets.json')));
 assert.equal(Object.keys(lines).length,21);
 assert.equal(Object.keys(targets).length,10);
 assert.deepEqual(readdirSync(url('train-voice/')).sort(),Object.keys(lines).map(k=>k+'.mp3').sort());
 for(const [id,line] of Object.entries(lines)){
  assert.ok(statSync(url('train-voice/'+id+'.mp3')).size>3000);
  if(/^r[0-4][01]$/.test(id))assert.equal(targets['train-'+id].text,line);
 }
 for(const act of acts)for(const a of act.answers){
  assert.equal(a.parts.join(' '),a.line);
  const ordered=a.parts.map((_,i)=>i);
  for(const rand of [0,.5,.999]){
   const mix=scramble(a.parts.length,()=>rand);
   assert.notDeepEqual(mix,ordered);
   assert.deepEqual(mix.sort(),ordered);
  }
 }
});
