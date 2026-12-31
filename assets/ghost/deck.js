// The console shares only a local order and a few score counters. No event log.
export const titles={arena:'에어하키',go:'바둑',singer:'보컬',sketch:'그림',math:'수학',english:'카페 영어',lingoa:'영어 철자',lingua:'링구아 발음'};
const slot='lfai.ghost.deck.1';
function read(){
  try{return JSON.parse(localStorage.getItem(slot))||{}}catch{return {}}
}
export function outcome(key,value=1,lower=false){
  if(!Object.hasOwn(titles,key)||!Number.isFinite(value)||value<0)return;
  const data=read(),before=data[key];
  const record=before?.best??value;
  data[key]={count:(Number(before?.count)||0)+1,best:lower?Math.min(record,value):Math.max(record,value)};
  data.last=key;
  try{localStorage.setItem(slot,JSON.stringify(data))}catch{}
}
export function recordText(key){
  const entry=read()[key];
  if(!entry?.count)return '';
  const {best,count}=entry;
  if(key==='arena')return count+'경기 · 최장 랠리 '+best+'회';
  if(key==='sketch')return count+'번 · 최고 '+best+'점';
  if(key==='singer')return count+'회 · 최장 '+(best/10).toFixed(1)+'초';
  if(key==='lingua')return '발음 확인 · '+count+'회';
  if(key==='lingoa')return count+'회 · 첫 시도 최고 '+best+'%';
  if(key==='go')return count+'판 · 최장 '+best+'수';
  return count+'회 완료';
}
export function recent(){
  const key=read().last;
  return Object.hasOwn(titles,key)?key:null;
}
export function clearScores(){try{localStorage.removeItem(slot)}catch{}}
export function gamepadCommand(gp){
  if(!gp)return '';
  const on=i=>gp.buttons[i]?.pressed;
  return on(1)?'back':on(0)?'ok':on(2)?'aux':on(3)?'top':on(9)?'start':
    on(14)||gp.axes[0]<-.55?'left':on(15)||gp.axes[0]>.55?'right':
    on(12)||gp.axes[1]<-.55?'up':on(13)||gp.axes[1]>.55?'down':'';
}
export function listenPad(onAction){
  if(!navigator.getGamepads)return;
  let old='',repeat=0,armed=false;
  function loop(t){
    let gp;
    try{gp=Array.from(navigator.getGamepads()).find(p=>p?.connected)}catch{return}
    const code=gamepadCommand(gp);
    if(!code&&gp)armed=true;
    if(!document.hidden&&armed&&code&&(code!==old||t>=repeat&&['left','right','up','down'].includes(code))){
      repeat=t+(code===old?150:380);onAction(code);
    }
    old=code;
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
}
