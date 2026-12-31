import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {scenes} from '../lingua/scenes.js';
import {queue,restore,step,verdict,localDay} from '../lingua/rounds.js';
import {evidence,coaching} from '../lingua/voice-check.js';

test('classroom, phone tutor, webtoon and speech targets share all 20 lines',()=>{
  const data=f=>JSON.parse(readFileSync(new URL('../lingua/'+f,import.meta.url)));
  const dialogue=data('dialogue.json'),targets=data('targets.json');
  assert.equal(Object.keys(targets).length,20);
  assert.deepEqual(Object.keys(dialogue),Object.keys(scenes));
  for(const [id,scene] of Object.entries(scenes)){
    assert.equal(scene.turns.length,5);
    scene.turns.forEach(({call,reply},i)=>{
      assert.deepEqual(dialogue[id][i],{question:call,target:reply});
      assert.equal(targets[id+'-reply-'+i].text,reply);
      assert.equal(verdict(id,i,reply),'yes');
      assert.equal(verdict(id,i,'Can you repeat that?','yes'),'clarify');
      assert.equal(verdict(id,i,''),'clarify');
    });
  }
});

test('clear contradictions take precedence over the small model',()=>{
  assert.equal(verdict('rail',0,'I want Oxford.', 'yes'),'different');
  assert.equal(verdict('cafe',0,'A hot latte.', 'yes'),'different');
  assert.equal(verdict('cafe',1,'I would like the smallest cup.'),'yes');
  assert.equal(verdict('hotel',3,'No thanks, just one bag.'),'yes');
  assert.equal(verdict('office',1,'Not at three.', 'yes'),'different');
  assert.equal(verdict('cafe',3,'A pair of chocolate cookies.'),'yes');
});

test('next local day review preserves the unfinished scene and excludes free text',()=>{
  const day=localDay(new Date(2026,11,31,23,58));
  assert.equal(day+1,localDay(new Date(2027,0,1,0,1)));
  let s=step(restore(),0,false,false,day);
  s=step(s,1,true,false,day);
  s=restore({...s,reply:'private',audio:'sample'});
  assert.deepEqual(s,{cursor:2,rounds:0,due:{1:day+1}});
  assert.deepEqual(queue(s,day),[]);
  assert.deepEqual(queue(s,day+1),[1]);
  const after=step(s,1,false,true,day+1);
  assert.deepEqual(after,{cursor:2,rounds:0,due:{}});
  assert.deepEqual(restore({cursor:88,due:{99:0,1:'invalid'}}),restore());
  assert.equal(step(after,4,false,false,day+1).rounds,1);
});

test('pronunciation requires sufficient evidence and provides a specific cue',()=>{
  const data={prob:.99,completeness:1,words:[{text:'latte',prob:.5,phones:[{ipa:'l',prob:.29}]}],
    scores:{total:.78,accuracy:.89,fluency:.8}};
  assert.equal(evidence(data).score,78);
  assert.match(coaching(evidence(data)),/latte.*\/l\//);
  for(const bad of [{prob:.0015},{completeness:.54},{words:[]},{scores:{}},{warnings:['noise']}]){
    assert.deepEqual(evidence({...data,...bad}),{retry:true});
  }
});
