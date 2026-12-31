import {topics,cards,round,judge} from './words.js';
import {createCoach} from '../assets/ghost/coach.js';
import {lines} from '../assets/ghost/lines.js';
import {outcome,recordText} from '../assets/ghost/deck.js';

const $=id=>document.getElementById(id);
// Let the renderer sleep between spoken prompts while the player types.
const coach=createCoach(document.querySelector('.tutor'),$('listen'),'lingoa',true);
const storage='lfai.lingoa.missed.1';
const audio=new Audio();
let missed=[],state,topic='cafe',card,phase='answer',retrying=false,persistent=true;
try{
  const saved=JSON.parse(localStorage.getItem(storage)||'[]');
  if(Array.isArray(saved))missed=cards.map(c=>c.word).filter(w=>saved.includes(w));
}catch{persistent=false}
for(const [key,[label]] of Object.entries(topics))$('topic').add(new Option(label+' · 6단어',key));
function cue(key){
  $('line').textContent=lines[key];
  coach.cue(key);
}
function update(){
  $('review').disabled=!missed.length;
  $('review').textContent='오답 복습 · '+missed.length;
  $('forget').disabled=!missed.length;
  $('summary').textContent=(recordText('lingoa')||'여섯 가지 주제, 서른여섯 단어')+(persistent?'':' · 기록은 이 창에만 유지됩니다.');
}
function save(){
  missed=[...state.missed];
  try{localStorage.setItem(storage,JSON.stringify(missed))}catch{persistent=false}
  update();
}
function counter(){
  const completed=state.correct+state.wrong.size;
  $('total').textContent='첫 시도 '+state.correct+' / '+state.total;
  $('progress').max=state.total;
  $('progress').value=completed;
  $('counter').textContent=phase==='done'?'연습 완료':(retrying?'다시 도전':(topic==='review'?'오답 복습':topics[topic][0])+'　'+Math.min(completed+(phase==='answer'?1:0),state.total)+' / '+state.total);
}
function listen(slow){
  if(phase==='done')return;
  coach.stop();
  audio.pause();audio.src='./us/'+card.word+'.mp3';audio.playbackRate=slow ? .72 : 1;
  audio.play().catch(err=>{
    if(err.name!=='AbortError')$('note').textContent='재생을 확인해 주세요. 뜻을 보고 풀 수도 있어요.';
  });
}
function meaning(){
  $('meaning').textContent=phase==='answer'&&$('blind').checked?'어떤 단어일까요?':card.meaning;
}
function question(auto=false){
  phase='answer';card=state.queue[0];retrying=state.retry.has(card.word);
  $('answer').value='';$('answer').hidden=false;$('answer').readOnly=false;
  $('verify').hidden=$('reveal').hidden=$('sound').hidden=false;
  $('blind').disabled=false;
  $('next').hidden=true;$('correction').replaceChildren();
  $('note').textContent='알파벳 '+card.word.length+'글자';
  meaning();counter();update();
  if(auto){$('answer').focus({preventScroll:true});listen(false)}
}
function begin(key){
  audio.pause();coach.stop();
  topic=key==='review'&&!missed.length?$('topic').value:key;
  state=round(topic,missed);question();
  cue('lingoa');
}
function correction(result){
  const box=$('correction');
  box.replaceChildren();
  const show=document.createElement('div');
  show.className='letters';show.lang='en';show.ariaLabel=card.word;
  for(const {expected,input,type} of result.edits){
    const letter=document.createElement(type==='extra'?'del':'span');
    letter.textContent=expected||input;letter.className=type;
    show.append(letter);
  }
  box.append(show);
  const change=result.edits.find(e=>e.type!=='match');
  if(!change)return;
  const info=document.createElement('p');
  const position=result.edits.indexOf(change)+1;
  info.textContent=change.type==='missing'?position+'번째에 '+change.expected+'가 빠졌어요.':
    change.type==='extra'?position+'번째 '+change.input+'를 빼세요.':
    position+'번째는 '+change.input+' 대신 '+change.expected+'를 쓰세요.';
  box.append(info);
}
function submit(reveal=false){
  if(phase!=='answer')return;
  const result=judge(state,reveal?'':$('answer').value,reveal);
  if(!result){$('note').textContent='영문 자판으로 한 단어를 입력하세요.';$('answer').focus();return}
  phase='correction';audio.pause();coach.stop();
  $('answer').readOnly=true;$('answer').hidden=reveal;
  $('verify').hidden=$('reveal').hidden=true;
  $('note').textContent=result.ok?'맞았습니다.':reveal?'정답을 기억해 보세요.':'철자를 비교해 보세요.';
  if(reveal){$('answer').value='';$('correction').textContent=card.word}
  else correction(result);
  meaning();counter();save();
  $('next').textContent=state.queue.length?'다음 단어　→':'결과 보기　→';
  $('next').hidden=false;
  $('next').focus({preventScroll:true});
  if(!result.ok)cue(state.queue.some(c=>c.word===card.word)?'repeatWord':'checkWord');
  else $('line').textContent='정확하게 썼어요. 발음을 다시 들어 볼까요?';
}
function finish(){
  phase='done';audio.pause();counter();
  $('answer').hidden=$('sound').hidden=true;$('blind').disabled=true;
  const pending=[...state.wrong].filter(w=>state.missed.has(w));
  const fixed=state.wrong.size-pending.length;
  $('meaning').textContent='첫 시도 '+state.correct+' / '+state.total;
  $('note').textContent='다시 맞힌 단어 '+fixed+'개 · 남은 오답 '+pending.length+'개';
  $('correction').textContent=pending.join(' · ');
  $('next').textContent=pending.length?'오답만 다시 풀기':'다음 주제 시작';
  outcome('lingoa',Math.round(100*state.correct/state.total));update();
  cue(pending.length?'checkWord':'wellDone');
}
$('answer').addEventListener('input',()=>{if(coach.busy())coach.stop()});
$('entry').onsubmit=e=>{e.preventDefault();submit()};
$('play').onclick=()=>listen(false);$('slow').onclick=()=>listen(true);
$('blind').onchange=()=>{meaning();if($('blind').checked)listen(false)};
$('reveal').onclick=()=>submit(true);
$('topic').onchange=()=>begin($('topic').value);
$('review').onclick=()=>begin('review');
$('restart').onclick=()=>begin(topic);
$('forget').onclick=()=>{
  if(!confirm('복습할 단어를 모두 지울까요?'))return;
  state.missed.clear();save();begin($('topic').value);
};
$('next').onclick=()=>{
  if(phase==='done'){
    if([...state.wrong].some(w=>state.missed.has(w)))return begin('review');
    const keys=Object.keys(topics);
    $('topic').value=keys[(keys.indexOf($('topic').value)+1)%keys.length];begin($('topic').value);
  }else if(state.queue.length)question(true);
  else finish();
};
$('listen').addEventListener('click',()=>audio.pause(),true);
document.addEventListener('visibilitychange',()=>{if(document.hidden)audio.pause()});
window.addEventListener('pagehide',()=>audio.pause());
begin('cafe');
import('../assets/ghost/mark.js').then(m=>m.start($('seal'),matchMedia('(prefers-reduced-motion: reduce)').matches)).catch(()=>{});
