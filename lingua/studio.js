import {label,saved} from './rounds.js';
import {createCoach} from '../assets/ghost/coach.js';
import {lines} from '../assets/ghost/lines.js';
import {outcome} from '../assets/ghost/deck.js';
import {courses,english,link,places,route,lesson,previous,finish,promptFor} from './activities.js';
import {scenes} from './scenes.js';
import {pronouncer} from './voice-check.js';
import {practiceAudio} from './media.js';

const $=id=>document.getElementById(id);
const icons={
  phonics:'M2 11v2M7 5v14M12 2v20M17 7v10M22 10v4',
  listening:'M3 15v-3a9 9 0 0 1 18 0v3M3 13q0-2 4-2v9q-4 0-4-2zM21 13q0-2-4-2v9q4 0 4-2z',
  speaking:'M8 6a4 4 0 0 1 8 0v5a4 4 0 0 1-8 0zM4 10a8 8 0 0 0 16 0M12 18v4M8 22h8',
  vocabulary:'M3 7h14v14H3zM7 3h14v14M6 17l4-7 4 7M8 15h4',
  reading:'M12 6q-4-3-10-2v14q6-1 10 2 4-3 10-2V4q-6-1-10 2v14',
  grammar:'M4 5h11M4 11h7M4 17h4M13 21h-3l1-4 9-9 3 3zM18 10l3 3'
};
function el(tag,txt,cls){
  const node=document.createElement(tag);
  if(txt)node.textContent=txt;
  if(cls)node.className=cls;
  return node;
}
function button(name,action,cls){
  const b=el('button',name,cls);b.onclick=action;return b;
}
function anchor(name,href,cls){
  const a=el('a',name,cls);a.href=href;return a;
}
function icon(id){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
  svg.setAttribute('viewBox','0 0 25 25');svg.setAttribute('aria-hidden','true');p.setAttribute('d',icons[id]);svg.append(p);return svg;
}
const prefix='lfai.lingua.play.v1.';
const memory=new Map();
function temporary(){$('storage').textContent='기록 저장 불가 · 이 화면에서만 유지'}
function load(key){
  try{return JSON.parse(localStorage.getItem(prefix+key))??memory.get(key)}
  catch{temporary();return memory.get(key)}
}
function save(key,value){
  memory.set(key,value);
  try{localStorage.setItem(prefix+key,JSON.stringify(value))}catch{temporary()}
}
function stats(key,id){return previous(load(key),id==='reading'?3:5)}
const presenter=createCoach(document.querySelector('.tutor'),$('listen'),'lingua',true);
const media=practiceAudio(presenter,$('audio-message'));
const audioToggle=$('listen').onclick;
$('listen').onclick=()=>{
  if(media.busy())return;
  media.mute();audioToggle();
};
const problem=$('problem'),answers=$('choices'),feedback=$('feedback'),advance=$('advance');
let course,place,key,series,review,ids,pos,missed,answered,record;
function cue(name){$('line').textContent=lines[name];presenter.cue(name)}
function menu(){
  $('title').replaceChildren(el('em','Lingua'));
  $('subtitle').textContent='소리부터 한 문장까지';
  document.title='링구아 · LFAI Gamebook';
  $('play-live').href='live.html#'+place;
  $('play-live').querySelector('span').textContent=label(place,saved(place))+'　→';
  const scenesDone=english.filter(c=>stats(c.id+'.'+place,c.id).rounds).length;
  $('count').textContent='영어 입문　'+scenesDone+' / 5';
  $('places').replaceChildren(...places.map(p=>{
    const b=button(scenes[p].title,()=>{
      place=p;save('place',place);menu();
      $('places').children[places.indexOf(p)].focus({preventScroll:true});
    });
    b.ariaPressed=String(place===p);return b;
  }));
  $('tracks').replaceChildren(...courses.map(({id,title,name,goal})=>{
    const a=anchor('',link(id,place),'tile');
    a.dataset.course=id;
    const top=el('div'),label=el('strong',title),detail=el('span',goal);
    top.append(icon(id),el('small',name),el('i','↗'));
    if(id==='phonics'){
      label.append(el('small','5종 문자'));
    }else{
      const rec=stats(id+'.'+place,id);
      if(rec.rounds){
        label.append(el('small',rec.missed.length?'복습 '+rec.missed.length:'✓ 완료'));
      }
    }
    a.append(top,label,detail);return a;
  }));
}
function showRoute(){
  media.clear();
  if($('assistant').open)$('assistant').close();
  if(/^#(hira|kata|ru|la|el|phonics)$/.test(location.hash)){
    location.replace('phonics.html'+location.hash);return;
  }
  ({course,place}=route(location.hash,load('place')));
  document.body.classList.toggle('lesson',!!course);
  $('school').hidden=!!course;$('work').hidden=$('hub').hidden=!course;
  if(course){
    save('place',place);
    key=course.id+'.'+place;
    $('title').textContent=course.title;
    document.title='링구아 '+course.title+' · '+scenes[place].title;
    $('subtitle').textContent=course.name+'　·　'+course.goal;
    $('place').value=place;
    start(false);
  }else{menu();cue('lingua')}
  window.scrollTo(0,0);
}
function start(repeat){
  series=lesson(course.id,place);record=stats(key,course.id);
  review=repeat&&record.missed.length>0;
  ids=review?record.missed.slice():series.map(c=>c.i);
  pos=0;missed=[];
  $('quiz').hidden=$('ask').hidden=false;$('summary').hidden=true;
  $('meter').replaceChildren(...ids.map(()=>el('span')));
  updateReview();draw();cue(course.id);window.scrollTo(0,0);
}
function updateReview(){
  $('again').hidden=!(record.missed.length||review);
  $('again').textContent=review?'전체 연습':'복습 '+record.missed.length;
}
function clip(id,name,slow=false){
  const b=button(name,()=>media.play(b,id,slow),'clip'+(slow?' slow':''));
  b.setAttribute('aria-label',name);
  return b;
}
function audioRow(id,name){
  const row=el('div',null,'sounds');
  row.append(clip(id,name),clip(id,'천천히',true));return row;
}
function foreign(tag,txt,cls){const node=el(tag,txt,cls);node.lang='en';return node}
function draw(){
  media.clear();answered=false;advance.hidden=true;
  answers.replaceChildren();feedback.replaceChildren();problem.replaceChildren();
  $('counter').textContent=(review?'복습　':'')+(pos+1)+' / '+ids.length;
  $('meter').children[pos].className='current';
  const item=series[ids[pos]],scene=scenes[place],id=course.id;
  problem.append(el('p',scene.place,'eyebrow'));
  if(id==='speaking'){
    problem.append(foreign('h2',item.question),audioRow(item.audio,'상대 듣기'));
    const translated=el('details');translated.append(el('summary','질문 뜻 보기'),el('p',item.meaning));problem.append(translated);
    problem.append(el('p','내 차례　'+item.goal,'turn'));
    const tools=el('div',null,'sounds'),rec=button('내 답 녹음'),play=button('내 답 듣기'),discard=button('지우기');
    rec.id='record';play.id='playback';discard.id='discard';
    play.hidden=discard.hidden=true;
    let check;
    media.setup(rec,play,discard,sample=>sample?check?.recorded():check?.reset());
    tools.append(rec,play,discard);
    problem.append(tools,el('small','선택 녹음 · 최대 15초 · 자기 평가 후 삭제'));
    const reveal=button('답변 예시 보기',()=>{
      if(rec.disabled)return;
      if(media.busy())media.stop();
      reveal.remove();
      problem.append(foreign('p',item.answer,'example'),audioRow(item.example,'예시 듣기'));
      const compare=button('예시 따라 읽기 채점',null,'grade'),report=el('div',null,'report');
      report.setAttribute('role','status');
      check=pronouncer(report,compare,item.example,media.sample);
      const scoring=el('section',null,'scores');
      scoring.append(compare,el('small','예시와 똑같이 읽을 때만 사용 · 처음 약 58 MB · 기기 안에서 추정'),report);
      problem.append(scoring);
      answers.className='self';
      answers.append(button('다시 연습',()=>decide(false)),button('말해 봤어요',()=>decide(true)));
      feedback.textContent='스스로 말해 보고, 더 연습할 표현을 골라 주세요.';
    },'main');
    reveal.id='reveal';problem.append(reveal,anchor('이 장면으로 실전 대화 ↗','live.html#'+place,'roomLink'));
    return;
  }
  answers.className='';
  if(id==='reading'){
    const passage=el('div',null,'paper');
    passage.append(el('strong',scene.document));
    const paragraph=foreign('p');
    scene.text.forEach(sentence=>paragraph.append(foreign('span',sentence+' ')));
    passage.append(paragraph,clip(item.audio,'글 듣기'));problem.append(passage);
  }
  if(id==='vocabulary'||id==='grammar'){
    problem.append(el('p',id==='grammar'?'빈칸에 알맞은 말을 고르세요.':'뜻에 맞는 표현을 고르세요.','task'));
  }
  const question=el('h2',item.question);
  if(id==='grammar')question.lang='en';
  problem.append(question);
  if(id==='listening')problem.append(audioRow(item.audio,'문장 듣기'));
  for(const [i,text] of item.options.entries()){
    const b=button('',()=>decide(text===item.answer,b));
    const label=el('span',text);if(['grammar','vocabulary'].includes(id))label.lang='en';
    b.append(el('small','ABC'[i]),label);
    answers.append(b);
  }
}
function decide(ok,picked){
  if(answered)return;
  answered=true;media.clear();
  const item=series[ids[pos]],speaking=course.id==='speaking';
  if(!ok)missed.push(item.i);
  $('meter').children[pos].className=ok?'done':'miss';
  for(const b of answers.children){
    b.disabled=true;
    if(b.querySelector('span')?.textContent===item.answer){
      b.classList.add('right');b.firstElementChild.textContent='✓';
    }else if(picked===b){b.classList.add('wrong');b.firstElementChild.textContent='×'}
  }
  if(speaking){
    answers.replaceChildren();
    feedback.textContent=ok?'연습한 표현으로 기록했어요.':'이번 판을 마치면 다시 연습할 수 있어요.';
    // Show the model answer until the learner moves on.
    $('record').parentElement.remove();
    problem.querySelector('small')?.remove();
    problem.querySelector('.scores')?.remove();
  }else{
    const result=el('b',ok?'정답입니다.':'정답　'+item.answer);
    feedback.append(result);
    if(course.id==='reading'){
      problem.querySelectorAll('.paper span')[item.evidence].classList.add('evidence');
      feedback.append(el('p','본문에서 근거 문장에 밑줄을 그었어요.'));
    }else{
      feedback.append(foreign('p',item.explain));
    }
    if(item.hint)feedback.append(el('p',item.hint));
    if(item.example)feedback.append(clip(item.example,course.id==='grammar'?'완성 문장 듣기':'표현 듣기'));
  }
  advance.hidden=false;advance.textContent=pos+1===ids.length?'결과 보기 →':'다음 →';
  if(advance.getBoundingClientRect().bottom>innerHeight)advance.scrollIntoView({block:'end'});
}
function complete(){
  media.clear();
  const id=course.id,speaking=id==='speaking',n=ids.length-missed.length;
  record=finish(record,ids,missed,review);save(key,record);
  if(!review)outcome(id,speaking?1:Math.round(100*n/ids.length));
  $('quiz').hidden=$('ask').hidden=$('again').hidden=true;
  $('counter').textContent=(review?'복습':'한 판')+' 완료';
  const panel=$('summary');panel.hidden=false;
  panel.replaceChildren(el('p',scenes[place].title+'　/　'+course.title,'eyebrow'),
    el('h2',speaking?ids.length+'문장 연습':n+' / '+ids.length+' 정답'),
    el('p',missed.length?'다시 연습할 표현 '+missed.length+'개':'이번 판을 마쳤습니다.'));
  if(missed.length){
    const list=el('ul');
    for(const index of missed){
      const item=series[index];
      list.append(el('li',(id==='listening'?item.explain:item.question)+' → '+item.answer));
    }
    panel.append(list,button('어려웠던 것만 다시',()=>start(true),'main'));
  }
  const next=english[(english.indexOf(course)+1)%english.length];
  panel.append(anchor('같은 장면에서 '+next.title+' →',link(next.id,place),'main'),button('한 판 더',()=>start(false),'redo'));
  cue(missed.length?'recap':next.id);window.scrollTo(0,0);
}
advance.onclick=()=>{
  if(!answered)return;
  if(++pos===ids.length){complete();return}
  draw();window.scrollTo(0,0);
};
$('again').onclick=()=>start(!review);
$('place').replaceChildren(...places.map(k=>new Option(scenes[k].title,k)));
$('place').onchange=()=>{location.hash=link(course.id,$('place').value)};
$('ask').onclick=()=>{
  if(media.busy()){
    $('audio-message').textContent='녹음을 마친 뒤 내 AI와 연습할 수 있어요.';
    return;
  }
  media.mute();$('copied').textContent='';
  $('prompt').value=promptFor(course.id,place,series[ids[pos]]);
  $('assistant').showModal();
};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('prompt').value);$('copied').textContent='복사했습니다.'}
  catch{$('prompt').select();$('copied').textContent='선택한 내용을 복사해 주세요.'}
};
addEventListener('hashchange',showRoute);
addEventListener('pagehide',()=>media.clear());
addEventListener('pageshow',event=>{if(event.persisted)showRoute()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){
    media.mute();
    if(media.busy()&&!answered&&course)draw();
  }
});
showRoute();
import('../assets/ghost/mark.js').then(m=>m.start($('seal'),matchMedia('(prefers-reduced-motion: reduce)').matches)).catch(()=>{});
