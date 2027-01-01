import {acts,endings} from './script.js';
import {key,restore,elapsed,result,clock,budget,reply,advance,scramble,revisit,notes,summary,tutoring} from './route.js';
import {createCoach} from '../../assets/ghost/coach.js';
import {practiceAudio} from '../media.js';
import {pronouncer} from '../voice-check.js';
import {night} from './set.js';

const $=id=>document.getElementById(id);
const text=(id,s)=>$(id).textContent=s;
const show=(id,visible)=>$(id).hidden=!visible;
const make=(tag,content)=>{const e=document.createElement(tag);e.textContent=content;return e};
const button=(label,action)=>{const b=make('button',label);b.onclick=action;return b};
const actor=createCoach(document.querySelector('.tutor'),$('listen'),'english',true);
const audio=practiceAudio(actor,$('audioNote'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const view=night($('night'));
let guide=false;
text('listen','안내 듣기');$('listen').ariaPressed='false';
let prop,seal,paused=reduced.matches;
let state=restore(),index,answer,chosen,marked=false,order=[],done=false,drill=null,score,clip,source;
try{state=restore(JSON.parse(localStorage.getItem(key)))}catch{}
function save(){
  try{localStorage.setItem(key,JSON.stringify(state))}
  catch{text('storage','이 창을 닫을 때까지 기록이 유지됩니다.')}
}
function silence(){
  if(clip){clip.pause();clip.onended=null;clip=null}
  source?.classList.remove('playing');source=null;
  audio.mute();
}
function say(id,btn,slow=false){
  if(audio.busy())return;
  const repeated=source===btn&&clip;
  silence();text('status','');
  if(repeated)return;
  const take=clip=new Audio(new URL('./train-voice/'+id+'.mp3',import.meta.url));
  source=btn;btn.classList.add('playing');
  take.playbackRate=slow ? .76 : 1;
  take.onended=()=>{if(clip===take)silence()};
  take.play().catch(()=>{if(clip===take){silence();text('status','음성을 열 수 없습니다. 화면의 대사를 읽고 진행하세요.')}});
}
function clear(){
  silence();audio.clear();score?.reset();score=null;
  $('mic').classList.remove('recording');
  $('practice').open=false;text('status','');
  show('mine',false);show('discard',false);
}
function dress(){
  const moment=drill?{steps:state.steps.slice(0,index)}:state;
  const m=elapsed(moment),remaining=budget-m,ending=result(moment);
  text('time',clock(m));
  text('left',remaining>0?'출발 '+remaining+'분 전':remaining===0?'문이 닫혔어요':'출발 '+(-remaining)+'분 후');
  text('platform','LONDON　·　21:00'+(index>3?'　/　09':''));
  const info={step:index,time:m,latte:moment.steps[0]?.choice===1,ending};
  view.change(info);prop?.change(info);
  $('progress').replaceChildren(...acts.map((a,i)=>{
    const dot=make('i','');dot.className=i<index?'passed':i===index?'current':'';
    return dot;
  }));
  $('progress').ariaLabel=ending&&!drill?'여정 완료':'5장 중 '+(index+1)+'장';
}
function position(){
  if(matchMedia('(max-width:880px)').matches){
    if($('set').getBoundingClientRect().top<0)$('set').scrollIntoView({block:'start'});
  }else if($('desk').getBoundingClientRect().top<16)$('desk').scrollIntoView({block:'start'});
}
function draw(focus=false){
  clear();
  done=false;answer=null;chosen=-1;marked=false;
  index=drill?drill[0]:state.steps.length;
  const final=!drill&&!!result(state);
  show('work',false);show('exchange',!final);show('options',true);show('final',final);
  show('restart',!final&&(index>0||!!drill));
  dress();
  if(focus&&guide&&actor.enabled)actor.cue(final?'recap':acts[index].cue);
  if(final){finish();if(focus)position();return}
  const act=acts[index],line=reply(state,index);
  text('chapter',drill?'다시 말하기　·　남은 표현 '+drill.length+'개':'장면 0'+(index+1)+'　/　05');
  text('name',act.title);text('goal',act.goal);
  text('who',act.speaker);text('call',line.line);text('subtitle',line.ko);
  $('hear').onclick=()=>say(line.audio,$('hear'));
  $('slow').onclick=()=>say(line.audio,$('slow'),true);
  $('translate').ariaExpanded='false';text('translate','뜻 보기');show('subtitle',false);
  $('translate').onclick=()=>{
    const turn=$('subtitle').hidden;
    show('subtitle',turn);text('translate',turn?'뜻 감추기':'뜻 보기');
    $('translate').ariaExpanded=String(turn);
  };
  text('restart',drill?'결과로 돌아가기':'처음부터');
  $('options').replaceChildren(...act.answers.map((o,i)=>{
    const b=button('',()=>select(i));
    b.dataset.choice=i;
    b.append(make('span',i?'B':'A'),make('b',o.label),make('small',o.time?'+'+o.time+'분':'바로 이동'));
    return b;
  }));
  if(index===0&&!drill)$('options').append(make('small','선택할 때만 시간이 흘러요. 천천히 읽어도 됩니다.'));
  if(drill)select(state.steps[index].choice);
  if(focus){position();$('name').focus({preventScroll:true})}
}
function select(i){
  clear();chosen=i;answer=acts[index].answers[i];
  order=[];done=false;marked=false;
  text('aim',answer.label);text('mic','내 답 녹음');$('mic').disabled=false;
  text('task','영어 조각을 순서대로 눌러 대답하세요.');
  text('answer','');text('note','');
  show('options',false);show('work',true);show('parts',true);
  show('change',!drill);show('aid',true);show('finish',false);show('save',!drill);
  $('parts').replaceChildren(...scramble(answer.parts.length).map(n=>{
    const item=button(answer.parts[n],()=>pick(n,item));
    item.lang='en';item.dataset.part=n;return item;
  }));
  if(!drill)$('task').scrollIntoView({block:'nearest'});
}
function pick(n,btn){
  if(done||btn.disabled)return;
  if(n!==order.length){
    marked=true;text('note',order.length?'앞에 놓인 표현과 이어지는 조각을 다시 찾아보세요.':'첫마디를 다시 골라 보세요. 힌트로 들을 수도 있어요.');
    btn.classList.add('try');return;
  }
  btn.disabled=true;order.push(answer.parts[n]);
  text('answer',order.join(' '));text('note','');
  if(order.length===answer.parts.length)complete();
}
function marker(){
  $('save').ariaPressed=String(marked);text('save',marked?'✓ 복습 예정':'복습에 담기');
}
function complete(){
  done=true;silence();show('parts',false);show('aid',false);show('finish',true);
  text('task',answer.meaning);
  text('answer',answer.line);text('note',answer.tip);
  text('advance',drill?(drill.length>1?'다음 복습 →':'결과로 돌아가기 →'):
    (index===4?'결말 보기':'다음 장면')+(answer.time?'　+'+answer.time+'분':'')+'　→');
  marker();
  const ref='r'+index+chosen;
  $('example').onclick=()=>say(ref,$('example'));
  score=pronouncer($('report'),$('grade'),'train-'+ref,audio.sample);
  audio.setup($('mic'),$('mine'),$('discard'),sample=>{
    if(sample)score?.recorded();else score?.reset();
  });
  const record=$('mic').onclick;
  $('mic').onclick=()=>{silence();record()};
  const mine=$('mine').onclick;
  $('mine').onclick=()=>{if(clip||actor.busy())silence();mine()};
  $('practice').ontoggle=()=>{if(!$('practice').open&&audio.busy())$('mic').click()};
  $('advance').scrollIntoView({block:'nearest'});
}
function finish(){
  const id=result(state),ending=endings[id],list=notes(state);
  text('chapter','결말　·　'+state.found.length+' / 3 발견');
  text('name',ending.title);text('goal',summary(state));text('epilogue',ending.story);
  const speech=make('b','▶ '+ending.line);speech.lang='en';
  $('farewell').replaceChildren(speech,make('small',ending.ko));
  $('farewell').onclick=()=>say(id,$('farewell'));
  $('album').replaceChildren(...Object.entries(endings).map(([k,e])=>{
    const unlocked=state.found.includes(k);
    const item=make('span',unlocked?'✓ '+e.title:'미발견');if(unlocked)item.className='won';return item;
  }));
  const pending=list.filter(step=>step.practice);
  text('advice',pending.length?'다시 말할 표현 '+pending.length+'개가 남았어요.':'이번 여정의 다섯 대사를 다시 말해 볼까요?');
  text('retry',pending.length?'복습 '+pending.length+'개 시작 →':'다섯 문장 복습 →');
  $('personal').open=false;$('prompt').value=tutoring(state);text('copied','');
  $('recap').open=false;
  $('log').replaceChildren(...list.map(({i,call,choice,answer})=>{
    const row=make('div','');
    const question=button('▶ '+call.line,()=>say(call.audio,question));
    const response=button('▶ '+answer.line,()=>say('r'+i+choice,response));
    question.lang=response.lang='en';
    row.append(make('small',acts[i].title+'　·　'+answer.label+'　+'+answer.time+'분'),question,response);
    return row;
  }));
}
$('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('prompt').value);
    text('copied','복사했습니다. 이용 중인 AI 대화창에 붙여 넣으세요.');
  }catch{
    $('prompt').focus();$('prompt').select();text('copied','선택한 글을 길게 눌러 복사하세요.');
  }
};
$('change').onclick=()=>{if(!audio.busy())draw()};
$('hint').onclick=()=>{marked=true;say('r'+index+chosen,$('hint'),true)};
$('reveal').onclick=()=>{marked=true;complete()};
$('save').onclick=()=>{marked=!marked;marker()};
$('advance').onclick=()=>{
  if(!done)return;
  if(drill){
    state=revisit(state,index,marked);
    drill.shift();if(!drill.length)drill=null;
  }else state=advance(state,chosen,marked);
  save();draw(true);
};
function reset(){
  drill=null;state=restore({found:state.found});save();draw(true);
}
$('restart').onclick=()=>{
  if(drill){drill=null;draw(true);return}
  if(confirm('이번 여정을 처음부터 시작할까요? 발견한 결말은 남습니다.'))reset();
};
$('alternate').onclick=reset;
$('retry').onclick=()=>{
  drill=notes(state).filter(n=>n.practice).map(n=>n.i);
  if(!drill.length)drill=acts.map((_,i)=>i);
  draw(true);
};
const narrate=$('listen').onclick;
$('listen').onclick=()=>{
  if(audio.busy())return;
  silence();
  const cue=!drill&&result(state)?'recap':acts[index].cue;
  guide=!(guide&&actor.enabled);
  if(!guide)actor.setEnabled(false);
  else{
    actor.cue(cue);
    if(!actor.enabled)narrate();
    $('listen').ariaPressed='true';text('listen','안내 끄기');
  }
};
function motion(value){
  paused=value;view.pause(value);prop?.pause(value);seal?.(value);
  $('pause').ariaPressed=String(value);
  $('pause').ariaLabel=value?'배경 재생':'배경 일시 정지';text('pause',value?'▷':'Ⅱ');
}
$('pause').onclick=()=>motion(!paused);
reduced.onchange=e=>motion(e.matches);
addEventListener('pagehide',clear);
addEventListener('pageshow',e=>{if(e.persisted)draw()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){silence();if(audio.busy()){audio.clear();$('mic').classList.remove('recording');text('mic','내 답 녹음');$('mic').disabled=false}}
});
draw();motion(paused);
import('../../assets/ghost/mark.js').then(m=>m.start($('seal'),paused)).then(fn=>seal=fn).catch(()=>{});
import('./prop.js').then(m=>m.mount($('model'),paused)).then(obj=>{
  prop=obj;dress();prop.pause(paused);view.ready();
}).catch(()=>{});
