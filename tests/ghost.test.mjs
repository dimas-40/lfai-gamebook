import test from 'node:test';
import assert from 'node:assert/strict';
import { GoEngine, coordIndex,coordName } from '../src/go-engine.js';
import { KIFU_DB } from '../src/kifu-db.js';
import { explain,matchCorner } from '../src/position-notes.js';
import { requestTurn,acceptTurn } from '../lesson/turn.js';
import { startBoard,respond } from '../lesson/baduk.js';
const idx=p=>coordIndex(p,19);
function sequence(...coords){
  const e=new GoEngine(19);
  for(const p of coords)assert.ok(e.play(idx(p)).ok,p);
  return e;
}
test('361 distinct points and 19 rows without I',()=>{
  const g=sequence('T19');
  assert.equal(g.board.length,361);
  for(let i=0;i<361;i++)assert.equal(idx(coordName(i,19)),i);
  assert.equal(idx('I9'),-1);
  const prompt=requestTurn(g,'now');
  assert.equal(prompt.split('\n').filter(line=>/^ *\d+ [OX. ]+$/.test(line)).length,19);
});
test('manual agent can play once, only at a legal empty coordinate on this turn',()=>{
  const g=sequence('T19');
  const send=move=>acceptTurn(g,'one',JSON.stringify({turn:'one',move,say:'예제'}));
  for(const move of ['T19','I2','T20','F0','2E','#','D3 extra','A00'])assert.throws(()=>send(move));
  assert.throws(()=>acceptTurn(g,'one','{"turn":"old","move":"A1","say":""}'));
  assert.equal(g.moveNumber,1);
  send('D10');
  assert.equal(g.lastMove,idx('D10'));
  assert.throws(()=>send('C1'));
  assert.equal(g.moveNumber,2);
  g.pass();send('PASS');assert.ok(g.gameOver);
});
test('all reference sequences alternate legally on 19 lines',()=>{
  for (const r of KIFU_DB){
    const g=new GoEngine(19);
    for(const m of r.moves){
      assert.equal(m.color,g.turn,r.id);
      assert.ok(g.play(idx(m.coord)).ok,r.id);
    }
    if (r.id==='life-two-eyes') for(const p of ['A1','C1'])assert.equal(g.isLegal(idx(p)),false);
    if (r.category==='joseki')assert.match(matchCorner(g),new RegExp(r.title));
  }
});
test('corner reference respects rotations, reflection, color, tenuki, extra stones',()=>{
  assert.match(matchCorner(sequence('D16','C17')),/삼삼/);
  assert.match(matchCorner(sequence('D4','Q16','R17')),/삼삼/);
  assert.match(matchCorner(sequence('D4','C6')),/한 칸/);
  assert.equal(matchCorner(sequence('D4','D5','C3')),undefined);
  assert.equal(matchCorner(sequence('D4','C4')),undefined);
});
test('hoshi, komoku, 3-3, tengen, sanrensei, atari, escape and capture are detected',()=>{
  for(const [coord,tag] of [['D4','hoshi'],['D3','komoku'],['R3','san'],['K10','center']])assert.equal(explain(sequence(coord)).clip,tag);
  assert.equal(explain(sequence('D4','Q4','D10','Q16','D16')).clip,'line');
  const s=startBoard();
  assert.equal(explain(s.game).clip,'atari');
  assert.deepEqual(explain(s.game).marks,[idx('D5')]);
  respond(s,idx('D5'));
  assert.equal(s.result,'saved');
  assert.equal(s.game.groupAt(idx('D4')).liberties.length,3);
  const fail=startBoard();
  respond(fail,idx('A1'));
  assert.equal(fail.result,'caught');
  assert.equal(explain(fail.game).clip,'capture');
});
