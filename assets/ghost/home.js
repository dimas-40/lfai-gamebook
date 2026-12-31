import { createCoach } from './coach.js';
import { lines } from './lines.js';
import { subjects, subjectKey } from '../../src/subjects.js';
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
  tabs.forEach(tab => tab.ariaPressed = String(tab.dataset.key === key));
  $('quote').textContent = lines[key==='go'?'intro':key];
  coach.cue(key==='go'?'intro':key);
  $('lesson').textContent = subject.title;
  $('number').textContent = '0' + (Object.keys(subjects).indexOf(key)+1);
  $('start').href = key==='go'?'lesson/pair.html?auto=1':'lesson/#'+key;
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
