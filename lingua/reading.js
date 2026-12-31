import {charts} from './chart.js';
import {createSequence} from './player.js';
import {contrasts,lessonCards,restore,readingOf,forAgent} from './lesson.js';
import {createCoach} from '../assets/ghost/coach.js';
import {lines} from '../assets/ghost/lines.js';
import {outcome} from '../assets/ghost/deck.js';

const $=id=>document.getElementById(id);
const presenter=createCoach(document.querySelector('.tutor'),$('listen'),'phonics',true);
const sound=new Audio();
sound.preservesPitch=true;
const sequence=createSequence();
let running=false;
function resetRun(){
  running=false;$('run').ariaPressed='false';
  $('run').textContent='▶ '+Math.min(5,cards.length)+'장 연속 읽기';
}
const modes=[...document.querySelectorAll('[data-mode]')];
const key=script=>'lfai.lingua.v1.'+script;
let script,mode,record,cards,index,revision=0,announced=false;
let persistent=true;
function load(id){
  try{return restore(id,JSON.parse(localStorage.getItem(key(id))))}
  catch{persistent=false;return restore(id)}
}
function save(){
  try{localStorage.setItem(key(script),JSON.stringify({seen:[...record.seen],stars:[...record.stars]}))}
  catch{persistent=false}
}
function stop(){
  sequence.cancel();resetRun();$('status').textContent='';
  revision++;sound.pause();$('hear').classList.remove('playing');
}
function explain(id){
  $('line').textContent=lines[id];presenter.cue(id);
}
function info(){
  const marked=record.stars.has(cards[index].key);
  $('mark').ariaPressed=String(marked);
  $('mark').textContent=marked?'★ 복습에서 빼기':'☆ 복습에 담기';
  modes[2].textContent='복습 '+record.stars.size;
  modes[2].disabled=record.stars.size===0;
  const course=charts[script];
  $('history').textContent=course.title+'　발음 확인 '+record.seen.size+' / '+(course.basic.length+course.blend.length)+(persistent?'':' · 저장 불가');
}
function show(auto=false){
  if(!auto)stop();presenter.stop();
  const card=cards[index],course=charts[script];
  $('context').textContent=course.system+' · '+(card.mode==='basic'?'한 글자':'이어 읽기');
  $('counter').textContent=(index+1)+' / '+cards.length;
  $('progress').max=cards.length;$('progress').value=index+1;
  $('glyph').textContent=card.shown;$('glyph').lang=course.lang;
  $('face').classList.toggle('long',card.shown.replaceAll(' ','').length>=4);
  $('example').textContent=course.lang!=='ja'&&card.contrast?'예시　'+card.contrast:'';
  $('reading').textContent='먼저 소리 내어 읽어 보세요.';
  $('note').textContent=$('example').textContent?'아래 예시에서 이 글자가 내는 소리를 들어 보세요.':'';
  $('answer').classList.remove('open');
  $('playLabel').textContent='발음 확인';
  $('status').textContent='';
  $('next').textContent=index===cards.length-1&&mode==='basic'?'이어 읽기 →':index===cards.length-1?'처음으로 ↻':'다음 →';
  $('back').disabled=index===0;
  $('shuffle').disabled=cards.length<=1;
  info();
}
function begin(next){
  mode=next;cards=lessonCards(script,mode,record.stars);
  if(!cards.length)return begin('basic');
  index=0;announced=false;
  for(const b of modes)b.ariaPressed=String(mode===b.dataset.mode);
  show();
  explain(mode==='basic'?'phonics':mode==='blend'?'blend':'repeatRead');
}
function choose(id){
  script=id;record=load(id);$('script').value=id;
  history.replaceState(null,'','#'+id);begin('basic');
}
function reveal(card){
  const course=charts[script];
  $('status').textContent='';
  $('reading').textContent=readingOf(script,card).display;
  $('note').textContent=card.note||(course.lang==='ja'&&card.contrast?'같은 소리　'+card.contrast:'한글은 가까운 소리를 나타냅니다.');
  $('answer').classList.add('open');
  $('playLabel').textContent='다시 듣기';
}
function heard(card){
  if(!record.seen.has(card.key)){
    record.seen.add(card.key);save();outcome('lingua');info();
  }
  if(!announced&&mode==='basic'&&cards.every(c=>record.seen.has(c.key))){
    announced=true;$('line').textContent=lines.readDone;
  }
}
async function hear(slow=false){
  stop();presenter.stop();
  const card=cards[index],ticket=revision;
  reveal(card);
  sound.src='sound/'+card.voice+'.mp3';sound.playbackRate=slow ? .74 : 1;
  $('hear').classList.add('playing');
  try{
    await sound.play();
    if(ticket!==revision)return;
    heard(card);
  }catch{
    if(ticket===revision){
      $('hear').classList.remove('playing');
      $('status').textContent='발음을 불러오지 못했습니다. 다시 듣기를 눌러 주세요.';
    }
  }
}
sound.onended=()=>$('hear').classList.remove('playing');
for(const [id,course] of Object.entries(charts))$('script').add(new Option(course.title,id));
$('script').onchange=()=>choose($('script').value);
for(const b of modes)b.onclick=()=>begin(b.dataset.mode);
$('face').onclick=$('hear').onclick=()=>hear();
$('slow').onclick=()=>hear(true);
$('listen').addEventListener('click',stop,true);
$('back').onclick=()=>{if(index>0){index--;show()}};
$('next').onclick=()=>{
  if(index===cards.length-1&&mode==='basic')return begin('blend');
  index=(index+1)%cards.length;show();
};
$('mark').onclick=()=>{
  if(running)stop();
  const id=cards[index].key;
  if(record.stars.has(id))record.stars.delete(id);else record.stars.add(id);
  save();
  if(mode==='review'){
    cards.splice(index,1);
    if(!cards.length)return begin('basic');
    index%=cards.length;show();
  }else info();
};
$('shuffle').onclick=()=>{
  const old=cards[index];
  for(let n=cards.length-1;n>0;n--){
    const j=Math.floor(Math.random()*(n+1));
    [cards[n],cards[j]]=[cards[j],cards[n]];
  }
  if(cards[0]===old&&cards.length>1)cards.push(cards.shift());
  index=0;show();
};
$('map').onclick=()=>{
  stop();presenter.stop();
  $('tableTitle').textContent=charts[script].title+' · '+(mode==='review'?'복습':mode==='basic'?'한 글자':'이어 읽기');
  $('letters').classList.toggle('words',mode!=='basic'||script!=='hira'&&script!=='kata');
  $('letters').replaceChildren(...cards.map((c,i)=>{
    const b=document.createElement('button');b.textContent=c.label;b.lang=charts[script].lang;
    b.ariaPressed=String(i===index);
    b.onclick=()=>{$('sheet').close();index=i;show()};
    return b;
  }));
  $('sheet').showModal();
};
$('ask').onclick=()=>{
  stop();presenter.stop();
  $('instruction').textContent=forAgent(script,cards[index]);
  $('copyResult').textContent='';$('prompt').showModal();
};
$('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('instruction').textContent);
    $('copyResult').textContent='복사했습니다. 음성 대화에서 사용하세요.';
  }catch{
    const r=document.createRange();r.selectNodeContents($('instruction'));
    const s=getSelection();s.removeAllRanges();s.addRange(r);
    $('copyResult').textContent='선택한 문장을 복사하세요.';
  }
};
$('reset').onclick=()=>{
  stop();
  if(!confirm(charts[script].title+'의 발음 확인 목록과 복습 목록을 지울까요?'))return;
  record=restore(script);save();begin('basic');
};
addEventListener('pagehide',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function fromHash(){const k=location.hash.slice(1);choose(Object.hasOwn(charts,k)?k:'hira')}
addEventListener('hashchange',fromHash);
fromHash();
import('../assets/ghost/mark.js').then(m=>m.start($('seal'),matchMedia('(prefers-reduced-motion: reduce)').matches)).catch(()=>{});

$('run').onclick=()=>{
  if(running){stop();return}
  stop();presenter.stop();
  const total=Math.min(5,cards.length);
  const run=sequence.start();
  running=true;$('run').ariaPressed='true';
  function step(n){
    if(n)index=(index+1)%cards.length;
    show(true);
    $('run').textContent='■ 멈춤　'+(n+1)+' / '+total;
    const card=cards[index];
    run.play(card.voice,card.mode==='basic'?2100:3200,()=>{
      reveal(card);$('hear').classList.add('playing');
    },()=>{
      heard(card);$('hear').classList.remove('playing');
      if(n+1===total){
        resetRun();
        $('status').textContent=total+'장 완료 · 어려운 글자를 복습에 담아 보세요.';
      }else run.later(1350,()=>step(n+1));
    },()=>{stop();$('status').textContent='소리를 불러오지 못했습니다. 발음 확인을 다시 눌러 주세요.'});
  }
  step(0);
};
function sideButtons(){return Array.from($('sides').children)}
function highlight(index){sideButtons().forEach((b,i)=>b.classList.toggle('active',index===i))}
function playPair(order){
  const pair=contrasts(script)[Number($('contrast').value)];
  const run=sequence.start();
  highlight(-1);
  function play(index){
    const i=order[index];
    run.play(pair[i].voice,index?490:0,()=>highlight(i),()=>{
      highlight(-1);
      if(index+1<order.length)play(index+1);
    },()=>{$('compareStatus').textContent='다시 한 번 눌러 주세요.'});
  }
  play(0);
}
function showPair(){
  sequence.cancel();
  const pair=contrasts(script)[Number($('contrast').value)];
  $('sides').replaceChildren(...pair.map((card,i)=>{
    const b=document.createElement('button'),title=document.createElement('b'),hint=document.createElement('small');
    title.lang=charts[script].lang;title.textContent=card.label;b.append(title);
    const reading=readingOf(script,card);
    if(reading.target!==card.shown){
      const example=document.createElement('span');
      example.lang=charts[script].lang;example.textContent=reading.target;b.append(example);
    }
    hint.textContent=reading.display;b.append(hint);b.onclick=()=>playPair([i]);return b;
  }));
  const same=pair[0].reading===pair[1].reading;
  $('compareStatus').textContent=same?'모양은 달라도 이 예시에서는 같은 소리가 납니다.':'각 글자를 눌러 따로 듣거나 두 발음을 이어 들어 보세요.';
}
$('pair').onclick=()=>{
  stop();presenter.stop();
  const pairs=contrasts(script);
  $('contrast').replaceChildren(...pairs.map((pair,i)=>new Option(pair.map(c=>c.label).join('　·　'),i)));
  $('contrast').selectedIndex=Math.max(0,pairs.findIndex(pair=>pair.some(c=>c.label===cards[index].label)));
  showPair();$('match').showModal();
};
$('contrast').onchange=showPair;
$('compare').onclick=()=>playPair([0,1]);
// Dialog close fires asynchronously, sometimes after the next drill has started.
$('match').onclose=()=>{
  if(!running&&!$('match').open)sequence.cancel();
};
