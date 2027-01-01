import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync,statSync} from 'node:fs';
import {library,featured,groups,list} from '../assets/ghost/catalog.js';
import {lines} from '../assets/ghost/lines.js';
import {cards,topics,round,judge,difference} from '../lingoa/words.js';

test('the five featured subjects agree with navigation, narration and real pages',()=>{
  const markup=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  const keys=Array.from(markup.matchAll(/data-key="(\w+)"/g),m=>m[1]);
  assert.deepEqual(keys,featured.map(c=>c.id));
  assert.equal(groups.length,5);
  assert.equal(new Set(library.map(c=>c.id)).size,library.length);
  for(const c of library){
    const path=c.href.split(/[?#]/)[0].replace(/\/$/,'/index.html');
    assert.ok(statSync(new URL('../'+path,import.meta.url)).size>100,c.id);
    if(c.action)assert.ok(lines[c.cue]);
  }
  assert.equal(list('어학').length,10);
  assert.deepEqual(list('어학','막차').map(c=>c.id),['train']);
  assert.deepEqual(list('어학','철자').map(c=>c.id),['lingoa']);
  assert.deepEqual(list('보컬','철자'),[]);
});
test('every English word has a pronunciation and a Korean meaning',()=>{
  assert.equal(cards.length,36);
  assert.equal(new Set(cards.map(c=>c.word)).size,36);
  for(const key of Object.keys(topics))assert.equal(round(key).total,6);
  for(const {word,meaning} of cards){
    assert.match(meaning,/[가-힣]/);
    const mp3=readFileSync(new URL('../lingoa/us/'+word+'.mp3',import.meta.url));
    assert.ok(mp3.length>2000,word);
  }
});
test('missing or extra letters stay local',()=>{
  const types=(a,b)=>difference(a,b).filter(e=>e.type!=='match').map(e=>e.type);
  assert.deepEqual(types('coffee','cofee'),['missing']);
  assert.deepEqual(types('train','trrain'),['extra']);
  assert.deepEqual(types('cup','cap'),['change']);
  assert.deepEqual(types('milk','  MILK '),[]);
});
test('a delayed correction never changes the first score',()=>{
  const g=round('cafe');
  assert.equal(judge(g,'컵'),null);
  assert.equal(judge(g,''),null);
  assert.equal(g.attempts,0);
  assert.equal(judge(g,'cap').ok,false);
  assert.equal(g.queue[2].word,'cup');
  while(g.queue.length)assert.ok(judge(g,g.queue[0].word).ok);
  assert.equal(g.correct,5);
  assert.equal(g.attempts,7);
  assert.equal(g.missed.size,0);
});
test('a reveal counts as missed, review has a finite end and keeps unrelated mistakes',()=>{
  const g=round('art',['cup']);
  while(g.queue.length)assert.ok(!judge(g,'',true).ok);
  assert.equal(g.attempts,12);
  assert.equal(g.missed.size,7);
  const r=round('review',[...g.missed,'unrecognized']);
  assert.equal(r.total,7);
  while(r.queue.length)assert.ok(judge(r,r.queue[0].word).ok);
  assert.equal(r.missed.size,0);
});
