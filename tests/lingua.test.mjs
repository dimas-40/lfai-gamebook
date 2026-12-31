import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync, readdirSync} from 'node:fs';
import {charts} from '../lingua/chart.js';
import {lessons,lessonCards,restore,readingOf,contrasts,forAgent} from '../lingua/lesson.js';
import {featured,list} from '../assets/ghost/catalog.js';

test('the reading lesson is separate from dictation and has no text entry or recorder',()=>{
  const item=featured.find(c=>c.group==='어학');
  assert.equal(item.name,'링구아');
  assert.equal(item.href,'lingua/');
  assert.equal(list('어학','발음')[0].href,'lingua/phonics.html');
  const page=readFileSync(new URL('../lingua/phonics.html',import.meta.url),'utf8');
  assert.doesNotMatch(page,/<(input|textarea)\b|contenteditable/);
  for(const file of ['reading','player','lesson']){
    const js=readFileSync(new URL('../lingua/'+file+'.js',import.meta.url),'utf8');
    assert.doesNotMatch(js,/getUserMedia|MediaRecorder|SpeechRecognition/);
  }
  assert.equal(list('어학','철자')[0].href,'lingoa/spelling.html');
});
test('all 248 cards have a real sound example and unique keys within their script',()=>{
  assert.deepEqual(Object.values(charts).map(c=>c.basic.length),[46,46,33,24,24]);
  const files=new Set();
  let total=0;
  for(const key of Object.keys(charts)){
    const entries=lessons(key);
    total+=entries.length;
    assert.equal(entries.length,new Set(entries.map(c=>c.key)).size);
    for(const c of entries){
      assert.ok(c.reading&&c.hint&&c.label);
      assert.match(c.voice,/^(ja|ru|el|la)-\d{3}$/);
      const name=c.voice+'.mp3';
      files.add(name);
      assert.ok(readFileSync(new URL('../lingua/sound/'+name,import.meta.url)).length>1500);
    }
  }
  assert.equal(total,248);assert.equal(files.size,180);
  assert.deepEqual([...files].sort(),readdirSync(new URL('../lingua/sound/',import.meta.url)).sort());
});
test('kana share matching audio, with separate contextual readings for particles',()=>{
  const {hira,kata}=charts;
  for(const [i,item] of hira.basic.entries()){
    assert.equal(item.voice,kata.basic[i].voice);
    assert.equal(item.contrast,kata.basic[i].label);
  }
  for(const [k,reading,example,end] of [['は','ha','わたしは','wa'],['へ','he','うみへ','e'],['を','o','ほんを','o']]){
    assert.equal(hira.basic.find(c=>c.label===k).reading,reading);
    assert.ok(hira.blend.find(c=>c.label===example).reading.endsWith(end));
  }
});
test('teaching cues cover non-phonetic signs, consonants and vowels by example',()=>{
  for(const [id,glyph,example] of [['ru','Ь','семь'],['ru','Ъ','объём'],['el','Ρ','ρα'],['la','Q','qua']]){
    const card=charts[id].basic.find(c=>c.label.startsWith(glyph));
    assert.equal(readingOf(id,card).target,example);
    assert.ok(forAgent(id,card).includes(example));
  }
  assert.deepEqual(charts.el.basic.filter(c=>c.reading==='i').map(c=>c.label),['Η η','Ι ι','Υ υ']);
  assert.equal(charts.el.basic[0].reading,'a');
});
test('64 pairs have two distinct graphemes, including lookalikes',()=>{
  let count=0;
  for(const id of Object.keys(charts))for(const [first,second] of contrasts(id)){
    assert.notEqual(first.label,second.label);count++;
  }
  assert.equal(count,64);
  assert.ok(contrasts('kata').some(pair=>pair.map(c=>c.label).join('')==='シツ'));
});
test('review restores only selected cards within the current script',()=>{
  const valid=lessons('hira')[0].key;
  const record=restore('hira',{seen:[valid,'noise'],stars:[valid,valid,'basic/Р р']});
  assert.equal(record.seen.size,1);
  assert.equal(lessonCards('hira','review',record.stars).length,1);
  assert.equal(lessonCards('ru','review',record.stars).length,0);
  assert.equal(restore('hira',{stars:'invalid'}).stars.size,0);
});
