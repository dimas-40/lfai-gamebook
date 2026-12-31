import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {books} from '../store/books.js';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const guide=read('docs/GAMEBOOK-STORE.md');
test('Papyrus launch titles keep stable, distinct addresses and matching credits',()=>{
  assert.ok(books.length>=28);
  assert.equal(new Set(books.map(b=>b.id)).size,books.length);
  for(const [i,b] of books.entries()){
    assert.equal(b.id,'v'+String(i+1).padStart(2,'0'));
    assert.ok(Number.isInteger(b.edition)&&b.edition>=1);
    assert.match(b.source,/^https:\/\/dtslib\.com\/repos\/[\w.-]+\.html$/);
    assert.ok(guide.includes('['+b.title+']('+b.source+') | ['+b.game+'](https://dimas-40.github.io/lfai-gamebook/store/#'+b.id+')'));
    assert.ok(b.theme && b.scene && b.game);
    assert.equal(b.choices.length,2);
    for(const c of b.choices)assert.ok(c.length===2&&c.every(v=>v.trim()));
    assert.notEqual(b.choices[0][0],b.choices[1][0]);
    assert.notEqual(b.choices[0][1],b.choices[1][1]);
  }
});
test('the store, shortcuts and device launchers share one name and working root',()=>{
  assert.ok(read('index.html').includes('href="store/"'));
  assert.ok(read('store/index.html').includes('src="shelf.js"'));
  assert.equal(JSON.parse(read('manifest.json')).name,'LFAI Gamebook Store');
  for(const file of ['README.md','tools/phone.py','tools/lingua_device.py','lingoa/index.html']){
    assert.ok(read(file).includes('https://dimas-40.github.io/lfai-gamebook/'));
    assert.ok(!read(file).includes('https://dimas-40.github.io/lfai-game/'));
  }
});
