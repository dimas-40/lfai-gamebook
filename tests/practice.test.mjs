import test from 'node:test';
import assert from 'node:assert/strict';
import {detector, cents, summarize} from '../vocal/pitch.js';
import {compare, template, templates} from '../sketch/geometry.js';
import {gamepadCommand} from '../assets/ghost/deck.js';
import {lines} from '../assets/ghost/lines.js';
import {statSync} from 'node:fs';

test('voice detector estimates A3 over two sample rates and rejects silence',()=>{
  for(const rate of [44100,48000]){
    const measure=detector(rate);
    assert.equal(measure(new Float32Array(4096)),null);
    const tone=Float32Array.from({length:4096},(_,i)=>.2*Math.sin(2*Math.PI*220*i/rate));
    assert.ok(Math.abs(cents(measure(tone).pitch,220))<2);
  }
});

test('silent or missing samples break a pitch hold',()=>{
  const samples=Array.from({length:41},(_,i)=>[i/20,i===20?null:2]);
  assert.ok(summarize(samples).best<1);
  assert.ok(summarize(samples.filter(([t])=>t<.9||t>1.1)).best<1);
});

test('line rating respects shape and rejects stationary input',()=>{
  for(const name of Object.keys(templates)){
    const line=template(name);
    assert.ok(compare(line,line).score>=99);
    assert.ok(compare(line,line.map(([x,y])=>[x+45,y])).score<50);
    assert.equal(compare(line,[line[0],line[0]]),null);
  }
});

test('gamepad ignores stick drift and gives buttons priority',()=>{
  assert.equal(gamepadCommand({buttons:[],axes:[.21,-.13]}),'');
  assert.equal(gamepadCommand({buttons:[],axes:[-.8,0]}),'left');
  assert.equal(gamepadCommand({buttons:[{pressed:true}],axes:[-.8,0]}),'ok');
});

test('all presenter cues resolve to nonempty voice files',()=>{
  for(const key of Object.keys(lines)){
    const file=new URL('../assets/ghost/voice/'+key+'.mp3',import.meta.url);
    assert.ok(statSync(file).size>1000,key);
  }
});
