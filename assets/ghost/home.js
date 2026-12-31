import {listenPad,recordText,recent,clearScores,titles} from './deck.js';
import { createCoach } from './coach.js';
import { lines } from './lines.js';
import {courses, featured, groups, list} from './catalog.js';
const subjectKey=k=>courses[k]?.group==='어학'?'lingua':featured.some(item=>item.id===k)?k:'singer';
const $ = id => document.getElementById(id);
const world = $('world');
const tabs = [...document.querySelectorAll('[data-key]')];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motion.matches, scene, pauseSeal;
let current = subjectKey(location.hash.slice(1));
const coach=createCoach($('artist'),$('listen'),current,paused);
function choose(key) {
  const subject = courses[key];
  current = key;
  $('headline').textContent=subject.headline;
  tabs.forEach(tab => tab.ariaPressed = String(tab.dataset.key === key));
  $('quote').textContent=lines[subject.cue];
  coach.cue(subject.cue);
  $('lesson').textContent=recordText(key)||subject.name;
  $('number').textContent=String(featured.indexOf(subject)+1).padStart(2,'0');
  $('start').href=subject.href;
  $('start').firstElementChild.textContent=subject.action;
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
let filter='전체';
function showLibrary(){
  const items=list(filter,$('search').value);
  for(const button of $('filters').children)button.ariaPressed=String(button.textContent===filter);
  $('courses').replaceChildren(...items.map(item=>{
    const a=document.createElement('a'),name=document.createElement('b'),goal=document.createElement('small');
    a.href=item.href;name.textContent=item.name;goal.textContent=item.goal;
    a.append(name,goal);
    return a;
  }));
  if(!items.length)$('courses').textContent='다른 분야나 검색어를 선택해 보세요.';
}
for(const key of ['전체',...groups]){
  const b=document.createElement('button');b.textContent=key;
  b.onclick=()=>{filter=key;showLibrary()};$('filters').append(b);
}
$('search').oninput=showLibrary;
$('about').onclick=()=>{showLibrary();$('info').showModal()};
if(location.hash==='#library')$('about').click();
$('info').addEventListener('close',()=>{
  if(location.hash==='#library')history.replaceState(null,'','#'+current);
});
if(location.hash==='#arena')location.replace('arena/');
if(location.hash==='#english')location.replace('lesson/#english');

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
 const dialog=document.querySelector('dialog[open]');
 if(dialog){if(key==='back')dialog.close();return}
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
  const overview=featured.map(({id:k})=>k+' '+titles[k]+' · '+(recordText(k)||'첫 도전')).join('\n');
  $('report').value='LFAI Gamebook. 나와 나눈 대화에서 아는 내 선호와 아래 플레이 기록을 참고해서 오늘 할 종목과 목표 하나를 제안해 줘. game에는 영문 키만 넣고 JSON 한 줄로 답해 줘.\n'+overview+'\n'+JSON.stringify({turn,game:'lingua',goal:'오늘의 목표 한 문장'});
  $('result').textContent='';$('suggest').value='';$('personal').showModal();
};
$('sendRecord').onclick=async()=>{
  try{await navigator.clipboard.writeText($('report').value);$('result').textContent='복사했습니다. 본인 에이전트의 대화창에 붙여 넣으세요.'}
  catch{$('report').select();$('result').textContent='선택된 내용을 복사하세요.'}
};
$('chooseGame').onclick=()=>{
  try{
    const pick=JSON.parse($('suggest').value.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''));
    if(!turn||pick.turn!==turn||typeof pick.game!=='string'||subjectKey(pick.game)!==pick.game||typeof pick.goal!=='string'||!pick.goal.trim()||pick.goal.length>90)throw Error();
    turn=null;$('personal').close();history.replaceState(null,'','#'+pick.game);
    choose(pick.game);$('quote').textContent='오늘의 목표 · '+pick.goal;
  }catch{$('result').textContent='이번 요청의 종목 키, 차례와 90자 이내의 목표를 확인하세요.'}
};
