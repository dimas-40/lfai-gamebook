import {scenes} from './scenes.js';
import {createCoach} from '../assets/ghost/coach.js';
import {practiceAudio} from './media.js';
import {decode} from './voice-check.js';
import {queue,restore,saved,step,storageKey,verdict} from './rounds.js';

const $=id=>document.getElementById(id);
const coach=createCoach(document.querySelector('.tutor'),$('listen'),'speaking',true);
const mic=practiceAudio(coach,$('audio-message'));
const toggle=$('listen').onclick;
$('listen').onclick=()=>{if(!mic.busy()){mic.mute();toggle()}};
const privateHost=location.origin==='http://127.0.0.1:17862';
const rooms=Object.keys(scenes);
let place,state,scene,current,review=[],point=0,stamp=0,locked=false,accepted=false,attempts=0;
let job,recognizer,available,canHear=false,canRead=false,onDevice=false;
function stop(){
  stamp++;job?.abort();job=null;
  if(recognizer){recognizer.abort();recognizer=null}
  mic.clear();lock(false);
}
function lock(value){
  locked=value;
  for(const id of ['send','answerText','model','sound','slow','mine','discard','listen'])$(id).disabled=value;
  $('record').disabled=value;
}
async function api(path,data,signal){
  if(!privateHost)throw Error('private only');
  const speech=data instanceof Int16Array;
  const result=await fetch('/lingua/'+path,{method:'POST',signal,credentials:'omit',
    headers:{'Content-Type':speech?'application/octet-stream':'application/json','X-Ghost':'lingua'},
    body:speech?data:JSON.stringify(data)});
  if(!result.ok)throw Error('offline');
  return result.json();
}
async function init(){
  if(privateHost){
    try{
      const ready=await api('ready',{},AbortSignal.timeout(2500));
      canHear=ready.speech===true;canRead=ready.tutor===true;
    }catch{}
  }else{
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition;
    if(Recognition?.available&&'processLocally' in Recognition.prototype){
      // Some browsers expose the API but cannot start the language service.
      // Probe only on explicit demand, never while navigating to the lesson.
      available=Recognition;
    }
  }
  $('engine').textContent=canRead?'기기 LLM + 규칙':'장면 규칙';
  $('record').hidden=!(canHear||available);
  if(available)$('record').textContent='기기 음성 확인';
  $('privacy').textContent=canHear?'영어 음성은 이 기기의 Whisper로만 인식합니다. 최대 15초.':
    onDevice?'브라우저의 기기 내 영어 인식만 사용합니다.':
    '영어로 입력하거나 키보드의 받아쓰기를 쓰세요. 받아쓰기는 키보드 설정을 따릅니다.';
  if(canHear)$('record').textContent='눌러서 말하기';
}
function commit(){
  try{localStorage.setItem(storageKey(place),JSON.stringify(state))}
  catch{$('storage').textContent='저장할 수 없어 이 화면에만 기록이 남습니다.'}
}
function choose(){
  stop();
  const requested=location.hash.slice(1);
  place=rooms.includes(requested)?requested:rooms[0];
  state=saved(place);scene=scenes[place];
  $('place').value=place;$('practice').href='./#speaking/'+place;
  review=queue(state);point=0;draw();
}
function draw(){
  stop();attempts=0;accepted=false;
  current=review.length?review[point]:state.cursor;
  const t=scene.turns[current],n=review.length?point:current,size=review.length||5;
  $('quiz').hidden=false;$('summary').hidden=true;
  $('counter').textContent=(review.length?'복습　':'')+(n+1)+' / '+size;
  $('again').hidden=!review.length;$('again').textContent='일반 대화';
  $('meter').replaceChildren(...Array.from({length:size},(_,i)=>{
    const bar=document.createElement('span');
    bar.className=i<n?'done':i===n?'current':'';
    return bar;
  }));
  $('role').textContent=scene.role;
  $('question').textContent=t.call;$('goal').textContent='내 차례　'+t.goal;
  $('answerText').value='';$('reaction').textContent='';
  $('meaning').textContent=t.meaning;$('sample').textContent=t.reply;
  $('hint').open=false;$('next').hidden=true;$('later').hidden=false;
  $('next').textContent=n+1===size?'결과 보기 →':'다음 질문 →';
  $('mine').hidden=$('discard').hidden=true;
  $('record').textContent=available&&!onDevice?'기기 음성 확인':'눌러서 말하기';
  $('record').classList.remove('recording');
  $('record').disabled=false;
  window.scrollTo(0,0);
}
function say(button,part,slow=false){
  if(locked||recognizer)return;
  mic.play($(button),place+'-'+part+'-'+current,slow);
}
function react(text){
  $('reaction').textContent=text;
}
function showReply(value){
  if(!value?.trim()){react('잘 들리지 않았어요. 조금 더 가까이에서 다시 말해 보세요.');return}
  $('answerText').value=value.slice(0,240);
  submit();
}
async function submit(){
  const text=$('answerText').value.trim();
  if(locked||mic.busy()||recognizer)return;
  if(!/[a-z]/i.test(text)){react('영어 한마디로 답해 보세요. 힌트도 열 수 있어요.');return}
  mic.mute();
  const version=++stamp;
  let result;
  lock(true);accepted=false;$('next').hidden=true;
  if(canRead){
    react('기기에서 대답을 확인하고 있어요.');
    const req=job=new AbortController();
    const timer=setTimeout(()=>req.abort(),19000);
    try{
      const r=await api('turn',{text,step:current,scene:place},req.signal);
      if(r.step===current&&r.scene===place)result=r.verdict;
    }catch{}finally{clearTimeout(timer)}
    if(stamp!==version)return;
    $('engine').textContent=result?'기기 LLM + 규칙':'장면 규칙 · 모델 대기';
  }
  lock(false);
  const intent=verdict(place,current,text,result);
  accepted=intent==='yes';
  $('next').hidden=!accepted;
  $('meter').children[review.length?point:current].className=accepted?'done':'current';
  if(accepted){
    const replies={
      cafe:['An iced latte.','A small cup.','To go.','Two cookies.','Here’s your receipt.'],
      rail:['London, got it.','One ticket.','Before noon.','A window seat.','Platform six.'],
      hotel:['I found your booking.','Two nights.','A quiet room.','Of course.','Seven in the morning.'],
      office:['Friday afternoon works.','See you at three.','In the lobby, then.','Thanks for bringing both copies.','I’ll check my inbox.']
    };
    react('✓ '+replies[place][current]+'　목표를 전달했어요.');
  }else{
    attempts++;
    react(intent==='different'?'요청이 이번 목표와 달라 보여요. 위의 조건을 다시 확인해 보세요.':
      '뜻을 확실히 확인하지 못했어요. '+scene.turns[current].goal);
    if(attempts>=2)$('hint').open=true;
  }
}
mic.setup($('record'),$('mine'),$('discard'),async blob=>{
  if(!blob)return;
  const version=++stamp,req=job=new AbortController();
  const timer=setTimeout(()=>req.abort(),35000);
  lock(true);react('기기 안에서 음성을 읽고 있어요.');
  let text='';
  try{
    const pcm=await decode(blob);
    if(version!==stamp)return;
    const samples=Int16Array.from(pcm,v=>Math.round(Math.max(-1,Math.min(1,v))*32767));
    text=(await api('hear',samples,req.signal)).text;
  }catch{}finally{clearTimeout(timer)}
  if(version!==stamp)return;
  lock(false);showReply(text);
});
const record=$('record').onclick;
$('record').onclick=async()=>{
  if(locked)return;
  if(available&&!onDevice){
    const version=++stamp;
    $('record').disabled=true;
    $('privacy').textContent='기기 내 영어 인식 지원을 확인합니다.';
    let supported=false;
    try{
      const ready=available.available({langs:['en-US'],processLocally:true});
      supported=await Promise.race([ready,new Promise(done=>setTimeout(done,3000))])==='available';
    }catch{}
    if(stamp!==version){if(!locked)$('record').disabled=false;return}
    $('record').disabled=false;
    onDevice=supported;
    $('record').hidden=!supported;
    $('record').textContent='눌러서 말하기';
    $('privacy').textContent=supported?'기기 내 영어 인식으로 준비됐어요. 눌러서 말해 보세요.':
      '기기 내 영어 인식을 사용할 수 없어요. 아래 키보드로 답할 수 있어요.';
    return;
  }
  if(canHear){
    if(!mic.busy()){
      $('next').hidden=true;accepted=false;react('');$('answerText').value='';
    }
    record();return;
  }
  if(!onDevice)return;
  if(recognizer){recognizer.stop();return}
  mic.mute();$('next').hidden=true;accepted=false;
  const version=++stamp;
  let r;
  try{
    r=new available();
    r.lang='en-US';r.processLocally=true;r.continuous=false;
    if(r.processLocally!==true)throw Error();
    recognizer=r;
  }catch{react('영어 음성 인식을 시작할 수 없습니다. 직접 입력하세요.');return}
  let text='';
  r.onresult=e=>{text=e.results[0][0].transcript};
  r.onend=()=>{
    if(stamp!==version)return;
    recognizer=null;$('record').textContent='눌러서 말하기';$('record').classList.remove('recording');
    showReply(text);
  };
  try{
    $('record').textContent='■ 마치기';$('record').classList.add('recording');r.start();
  }catch{r.onend()}
};
// The same five exchanges are handed to the Galaxy storyboard tools.
function scriptBook(){
  const list=$('book');
  list.replaceChildren();
  scene.turns.forEach((t,i)=>{
    const item=document.createElement('li');
    const number=document.createElement('div');
    number.textContent='0'+(i+1)+'　'+t.goal;
    item.append(number);
    for(const [side,line] of [['call',t.call],['reply',t.reply]]){
      const button=document.createElement('button');
      button.lang='en';button.textContent=line;
      button.onclick=()=>mic.play(button,place+'-'+side+'-'+i);
      item.append(button);
    }
    list.append(item);
  });
}
function advance(later){
  if(!later&&!accepted)return;
  const done=review.length?point+1===review.length:current===4;
  state=step(state,current,later,!!review.length);commit();stop();
  if(done){
    $('quiz').hidden=$('again').hidden=true;$('summary').hidden=false;
    $('counter').textContent='완료';
    $('more').textContent=review.length&&state.cursor?'이어서 '+(state.cursor+1)+'번째 답하기':'다시 시작';
    scriptBook();
    $('result').textContent=scene.title+(review.length?' 복습 완료':' 대화 완료');
    const count=Object.keys(state.due).length;
    $('review').textContent=count?'다시 말할 표현 '+count+'개를 남겼어요. 이 기기에서 내일 다시 만나요.':(review.length&&state.cursor?'복습을 마쳤어요.':'다음 장면에서 대화를 이어 가세요.');
    if(review.length&&state.cursor)$('review').textContent+=' '+(state.cursor+1)+'번째 질문부터 계속할 수 있어요.';
    const other=rooms[(rooms.indexOf(place)+1)%rooms.length];
    $('other').href='#'+other;$('other').textContent=scenes[other].title+' 대화 →';
    window.scrollTo(0,0);return;
  }
  point++;draw();say('sound','call');
}
$('answerForm').onsubmit=e=>{e.preventDefault();submit()};
$('answerText').oninput=()=>{accepted=false;$('next').hidden=true;react('')};
$('sound').onclick=()=>say('sound','call');
$('slow').onclick=()=>say('slow','call',true);
$('model').onclick=()=>say('model','reply');
$('later').onclick=()=>advance(true);
$('next').onclick=()=>advance(false);
$('place').replaceChildren(...rooms.map(k=>new Option(scenes[k].title,k)));
$('place').onchange=()=>{location.hash=$('place').value};
$('restart').onclick=()=>{state.cursor=0;review=[];commit();draw()};
$('more').onclick=()=>{review=[];draw()};
$('again').onclick=()=>{review=[];draw()};
$('erase').onclick=()=>{
  if(!confirm('이 장면의 실전 대화 순서와 복습 목록을 지울까요?'))return;
  state=restore();review=[];commit();draw();
};
addEventListener('hashchange',choose);
addEventListener('pagehide',stop);
addEventListener('pageshow',e=>{if(e.persisted)choose()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&& !$('quiz').hidden)draw()});
choose();init();
import('../assets/ghost/mark.js').then(m=>m.start($('seal'),matchMedia('(prefers-reduced-motion: reduce)').matches)).catch(()=>{});
