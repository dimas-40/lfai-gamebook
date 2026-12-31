import test from 'node:test';
import assert from 'node:assert/strict';
import {match, move, profile, serve, snapshot, tick, END, R, WIDTH} from '../arena/rink.js';
import {readStrategy} from '../arena/strategy.js';
import {best, defensiveScores} from '../arena/defense.js';
import {centroid} from '../arena/motion.js';
import {detector, cents, summarize} from '../vocal/pitch.js';
import {compare, template, templates} from '../sketch/geometry.js';
import {gamepadCommand} from '../assets/ghost/deck.js';
import {lines} from '../assets/ghost/lines.js';
import {statSync} from 'node:fs';

test('AI spectators can reproduce a point without changing the personal profile',()=>{
  const run=()=>{
    const g=match({mode:'watch',seed:3354,level:0,target:1});
    serve(g);
    for(let i=0;i<180*180&&g.phase!=='over';i++)tick(g);
    assert.equal(g.phase,'over');
    assert.equal(g.personal.hits,0);
    return [g.score,g.elapsed,snapshot(g)];
  };
  assert.deepEqual(run(),run());
});

test('a puck crosses the goal once and the simulation ends at the target',()=>{
  const g=match({target:1});g.phase='running';
  g.puck.z=-END-.02;g.puck.v=-5;
  for(let i=0;i<400;i++)tick(g);
  assert.deepEqual(g.score,[1,0]);
  assert.equal(g.events.filter(e=>e.type==='goal').length,1);
});

test('each doubles player stays on the correct half and in the permitted lane',()=>{
  const g=match({mode:'team'});
  assert.equal(g.pads.length,4);
  for(const p of g.pads){
    move(p,400,400*p.side);
    assert.equal(p.tx,WIDTH-R);assert.equal(p.tz,p.side*p.hi);
    move(p,0,-p.side);assert.equal(p.tz,p.side*p.lo);
  }
});

test('invalid personal history cannot inflate hit counts',()=>{
  const p=profile({left:20,hits:3,rush:-1,bank:'2'});
  assert.deepEqual([p.left,p.rush,p.bank],[3,0,0]);
});

test('a strategy only applies to its own turn and known actions',()=>{
  const reply=JSON.stringify({turn:'a',style:'guard',say:'골문을 지킬게요.'});
  assert.equal(readStrategy('a',reply).style,'guard');
  assert.throws(()=>readStrategy('b',reply));
  assert.throws(()=>readStrategy('a',reply.replace('guard','__proto__')));
  assert.throws(()=>readStrategy('a',reply.replace('guard','echo')));
});

test('the 32-position reference defender mirrors left and right shots',()=>{
  const scores=defensiveScores([1,0,.4,-4,0,3,0]);
  assert.equal(scores.length,32);
  assert.ok(best(scores)>0);
  assert.equal(best(scores),-best(defensiveScores([-1,0,-.4,-4,0,3,0])));
});

test('front camera motion is mirrored and static or flashing frames are ignored',()=>{
  const w=80,h=60,prev=new Uint8Array(w*h),frame=new Uint8Array(w*h*4);
  for(let y=10;y<20;y++)frame.fill(255,(y*w+15)*4,(y*w+25)*4);
  assert.deepEqual(centroid(prev,frame,w,h),[.75,.25]);
  assert.equal(centroid(prev,frame,w,h),null);
  assert.equal(centroid(prev,frame.fill(255),w,h),null);
});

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
