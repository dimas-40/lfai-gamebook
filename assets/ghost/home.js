import {listenPad,recordText,recent,clearScores,titles} from './deck.js';
import { createCoach } from './coach.js';
import { lines } from './lines.js';
import { subjects as courses } from '../../src/subjects.js';
const subjects={arena:{title:'에어하키 · 5점 선승',action:'에어하키 시작',href:'arena/'},go:courses.go,singer:{title:'한 음 길게 내기',action:'보컬 연습',href:'vocal/'},sketch:{title:'한 줄로 그리기',action:'그림 시작',href:'sketch/'},math:courses.math,english:courses.english};
const subjectKey=k=>Object.hasOwn(subjects,k)?k:'arena';
const $ = id => document.getElementById(id);
const world = $('world');
const tabs = [...document.querySelectorAll('[data-key]')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motion.matches, scene, pauseSeal;
let current = subjectKey(location.hash.slice(1));
const coach=createCoach($('artist'),$('listen'),current,paused);
function choose(key) {
  const subject = subjects[key];
  current = key;
  $('headline').textContent=key==='arena'?'한판 붙자.':key==='singer'?'한 음씩.':key==='sketch'?'한 획씩.':key==='math'?'한 줄씩.':key==='english'?'한마디씩.':'한 수씩.';
  tabs.forEach(tab => tab.ariaPressed = String(tab.dataset.key === key));
  $('quote').textContent = lines[key==='go'?'intro':key];
  coach.cue(key==='go'?'intro':key);
  $('lesson').textContent = recordText(key)||subject.title;
  $('number').textContent = '0' + (Object.keys(subjects).indexOf(key)+1);
  $('start').href = subject.href || (key==='go'?'lesson/pair.html?auto=1':'lesson/#'+key);
  $('start').firstElementChild.textContent = subject.action;
  scene?.select(key);
}
function pause(value) {
  paused = value;
  $('pause').classList.toggle('stopped', value);
  $('pause').ariaLabel = value ? '움직임 재생' : '움직임 멈추기';
  pauseSeal?.(paused);coach.pause(paused);
  scene?.pause(paused);
}
tabs.forEach(tab => tab.onclick = () => {
  history.replaceState(null,'','#' + tab.dataset.key);
  choose(tab.dataset.key);
});
addEventListener('hashchange', () => choose(subjectKey(location.hash.slice(1))));
$('pause').onclick = () => pause(!paused);
motion.onchange = e => pause(e.matches);
$('about').onclick = () => $('info').showModal();
$('info').onclick = e => {
  if (e.target === $("info")) {
    const r = $('info').getBoundingClientRect();
    if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) $('info').close();
  }
};
const fingers=new Map();
let moved=false,lastTap=0,angle=-.17,zoom=1;
const span=()=>{
  const [a,b]=fingers.values();
  return b?Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY):0;
};
world.onpointerdown=e=>{
  world.setPointerCapture(e.pointerId);
  fingers.set(e.pointerId,e);moved=fingers.size>1;
};
world.onpointermove=e=>{
  const prev=fingers.get(e.pointerId);
  if(!prev)return;
  const before=span();
  if(!moved&&Math.hypot(e.clientX-prev.clientX,e.clientY-prev.clientY)<4)return;
  moved=true;fingers.set(e.pointerId,e);
  if(before)zoom=Math.min(2.8,Math.max(1,zoom*span()/before));
  else angle+=(e.clientX-prev.clientX)*.017;
  coach.rotate(angle,zoom);
  scene?.rotate(angle+.17);
};
world.onlostpointercapture=e=>fingers.delete(e.pointerId);
world.onclick=e=>{
  if(moved&&e.detail)return;
  const now=performance.now();
  if(lastTap&&now-lastTap<360) {
    angle=-.17;zoom=1;coach.rotate(angle,zoom);scene?.rotate(0);
  }else{scene?.wave();coach.replay()}
  lastTap=now;
};
choose(current);
pause(paused);
async function boot() {
  try {
    const { makeScene } = await import('./scene.js');
    scene = await makeScene(world, current, paused);
    scene.select(current);
    scene.pause(paused);
    $('engine').textContent = world.dataset.backend;
  } catch (error) {
    console.warn('3D scene unavailable',error.message);
    document.querySelector('.tip').textContent = '배우를 누르면 설명을 들을 수 있어요';
    $('pause').hidden = true;
    return;
  }
  try {
    const { start } = await import('./mark.js');
    pauseSeal = await start($('seal'),paused);
    pauseSeal?.(paused);coach.pause(paused);
  } catch (error) { console.warn('Logo fallback',error.message); }
}
boot();

const library=()=>{
 const last=recent();
 $('recent').textContent=last?'최근 플레이 · '+recordText(last):'이 브라우저에 게임별 최고 기록을 남깁니다.';
 $('erase').hidden=!last;
};
$('erase').onclick=()=>{clearScores();library();choose(current)};
library();
function navigate(key){
 if($('info').open){if(key==='back')$('info').close();return}
 if(key==='ok')$('start').click();
 if(key==='aux')$('listen').click();
 if(key==='top')$('about').click();
 const delta=key==='left'?-1:key==='right'?1:0;
 if(delta)tabs[(tabs.findIndex(t=>t.dataset.key===current)+tabs.length+delta)%tabs.length].click();
}
listenPad(navigate);
addEventListener('keydown',e=>{
 if(e.key==='ArrowLeft'||e.key==='ArrowRight')navigate(e.key.slice(5).toLowerCase());
});
addEventListener('pageshow',e=>{if(e.persisted){library();choose(current)}});

let turn;
$('partner').onclick=()=>{
  turn=crypto.randomUUID();
  const overview=Object.keys(titles).map(k=>k+' '+titles[k]+' · '+(recordText(k)||'첫 도전')).join('\n');
  $('report').value='LFAI Game. 나와 나눈 대화에서 아는 내 선호와 아래 플레이 기록을 참고해서 오늘 할 종목과 목표 하나를 제안해 줘. game에는 영문 키만 넣고 JSON 한 줄로 답해 줘.\n'+overview+'\n'+JSON.stringify({turn,game:'arena',goal:'오늘의 목표 한 문장'});
  $('result').textContent='';$('suggest').value='';$('personal').showModal();
};
$('sendRecord').onclick=async()=>{
  try{await navigator.clipboard.writeText($('report').value);$('result').textContent='복사했습니다. 본인 에이전트의 대화창에 붙여 넣으세요.'}
  catch{$('report').select();$('result').textContent='선택된 내용을 복사하세요.'}
};
$('chooseGame').onclick=()=>{
  try{
    const pick=JSON.parse($('suggest').value.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));
    if(!turn||pick.turn!==turn||typeof pick.game!=='string'||!Object.hasOwn(titles,pick.game)||typeof pick.goal!=='string'||!pick.goal.trim()||pick.goal.length>90)throw Error();
    turn=null;$('personal').close();history.replaceState(null,'','#'+pick.game);
    choose(pick.game);$('quote').textContent='오늘의 목표 · '+pick.goal;
  }catch{$('result').textContent='이번 요청의 종목 키, 차례와 90자 이내의 목표를 확인하세요.'}
};
