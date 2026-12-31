import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,readdirSync} from 'node:fs';
import {courses,english,places,link,lesson,route,previous,finish,promptFor} from '../lingua/activities.js';
import {scenes} from '../lingua/scenes.js';
import {practiceAudio} from '../lingua/media.js';
import {courses as catalog} from '../assets/ghost/catalog.js';
import {lines} from '../assets/ghost/lines.js';

test('Lingua routes preserve phonics and offer five English subjects',()=>{
  assert.deepEqual(courses.map(c=>c.title),['발음','듣기','회화','어휘','독해','문법']);
  assert.equal(catalog.lingua.href,'lingua/');
  assert.equal(link('phonics','hotel'),'phonics.html');
  for(const course of courses)assert.ok(lines[course.id]);
  for(const {id} of english){
    assert.equal(catalog[id].href,'lingua/#'+id);
    for(const place of places)assert.deepEqual(route(link(id,place)),{course:english.find(c=>c.id===id),place});
  }
  assert.equal(route('#reading/__proto__','office').place,'office');
  assert.equal(route('#toString','constructor').course,undefined);
  assert.equal(route('#toString','constructor').place,'cafe');
});

test('92 English turns have distinct options, explanations and linked speaking references',()=>{
  let total=0;const used=new Set();
  for(const place of places){
    for(const {id} of english){
      const set=lesson(id,place,()=>0);
      assert.equal(set.length,id==='reading'?3:5);
      for(const c of set){
        total++;
        if(id!=='speaking'){
          assert.equal(new Set(c.options).size,3);
          assert.ok(c.options.includes(c.answer));
          assert.ok(c.explain);
        }
        if(id==='reading')assert.equal(c.explain,scenes[place].text[c.evidence]);
        if(id==='grammar')assert.equal(c.question.replace('_____',c.answer),c.explain);
        if(id==='speaking'){
          assert.ok(c.goal&&c.meaning);
          assert.equal(c.answer,lesson('grammar',place)[c.i].explain);
          assert.equal(c.question,lesson('listening',place)[c.i].explain);
        }
        const ai=promptFor(id,place,c);
        assert.ok(ai.includes(scenes[place].place)&&!ai.includes('undefined'));
        for(const file of [c.audio,c.example].filter(Boolean))used.add(file+'.mp3');
      }
    }
  }
  assert.equal(total,92);
  const dir=new URL('../lingua/english/',import.meta.url);
  assert.equal(used.size,64);
  assert.deepEqual([...used].sort(),readdirSync(dir).sort());
  for(const name of used)assert.ok(readFileSync(new URL(name,dir)).length>3000);
});

test('variable answer order does not affect grading or lost item lookup',()=>{
  for(const place of places)for(const {id} of english){
    const one=lesson(id,place,()=>0),two=lesson(id,place,()=>.9999);
    for(const c of one){
      assert.equal(c.answer,two[c.i].answer);
      if(c.options)assert.notEqual(c.options.indexOf(c.answer),two[c.i].options.indexOf(c.answer));
    }
  }
});

test('review clears recovered items and cannot inflate first-pass results',()=>{
  const first=finish(previous(null,5),[0,1,2,3,4],[1,4]);
  assert.deepEqual(first,{rounds:1,best:3,missed:[1,4]});
  assert.deepEqual(finish(first,[1,4],[4],true),{rounds:1,best:3,missed:[4]});
  assert.deepEqual(finish(first,[1,4],[],true),{rounds:1,best:3,missed:[]});
  assert.deepEqual(previous({rounds:1,best:20,missed:[-1,0,0,2,4,'x']},3),{rounds:1,best:3,missed:[0,2]});
  assert.deepEqual(previous('old',5),{rounds:0,best:0,missed:[]});
});

test('late mic permission after leaving a speaking turn closes the track',async t=>{
  let grant,closed=0;
  const before=Object.getOwnPropertyDescriptor(globalThis,'window');
  const nav=Object.getOwnPropertyDescriptor(globalThis,'navigator');
  if(!nav)Object.defineProperty(globalThis,'navigator',{value:{},configurable:true});
  const media=Object.getOwnPropertyDescriptor(navigator,'mediaDevices');
  Object.defineProperty(navigator,'mediaDevices',{value:{getUserMedia:()=>new Promise(r=>grant=r)},configurable:true});
  Object.defineProperty(globalThis,'window',{value:{MediaRecorder:class {}},configurable:true});
  t.after(()=>{
    if(before)Object.defineProperty(globalThis,'window',before);else delete globalThis.window;
    if(media)Object.defineProperty(navigator,'mediaDevices',media);else delete navigator.mediaDevices;
    if(!nav)delete globalThis.navigator;
  });
  const audio=practiceAudio({stop(){}},{}),rec={};
  audio.setup(rec,{},{});
  const pending=rec.onclick();
  audio.clear();
  grant({getTracks:()=>[{stop:()=>closed++}]});
  await pending;
  assert.equal(closed,1);assert.equal(audio.busy(),false);
});
