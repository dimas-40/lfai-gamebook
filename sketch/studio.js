import {template,templates,compare} from './geometry.js';
import {createCoach} from '../assets/ghost/coach.js';
import {lines} from '../assets/ghost/lines.js';
import {outcome,listenPad} from '../assets/ghost/deck.js';
const $=id=>document.getElementById(id),paper=$('paper'),pen=paper.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
const actor=createCoach(document.querySelector('.tutor'),$('listen'),'sketch',reduced);
const golden='#ffd48b',mint='#88ffda';
let key,target,points=[],drag=null,showGuide=true,echo=false,best,previous,result,animation;
pen.scale(2,2);pen.lineJoin=pen.lineCap='round';
const storage=()=> 'lfai.ghost.trace.1.'+key;
function line(path,color,width,dashed=false){
  if(!path.length)return;
  pen.strokeStyle=color;pen.lineWidth=width;pen.setLineDash(dashed?[4,7]:[]);
  pen.beginPath();for(const p of path)pen.lineTo(...p);pen.stroke();pen.setLineDash([]);
}
function ring(point,r,color,filled=false){
  pen.beginPath();pen.arc(...point,r,0,Math.PI*2);
  pen.fillStyle=pen.strokeStyle=color;pen.lineWidth=2;
  if(filled)pen.fill();else pen.stroke();
}
function cue(id){$('line').textContent=lines[id];actor.cue(id)}
function render(count=0,region=false){
  pen.clearRect(0,0,440,440);
  for(let i=20;i<440;i+=20)for(let j=20;j<440;j+=20){
    pen.fillStyle=i===220||j===220?'#f8da977a':'#a6ead738';pen.fillRect(i-1,j-1,2,2);
  }
  if(showGuide||result)line(target,'#c7f3e484',2,true);
  const replay=previous||best;
  if(echo&&replay)line(replay.trace,'#8fb4ff',3,true);
  ring(target[0],10,golden);ring(target[0],4,golden,true);
  pen.font='bold 14px system-ui';pen.fillStyle=golden;
  pen.fillText('시작',target[0][0]-14,target[0][1]+30);
  if(!count||region)line(points,mint,4.5);
  if(result&&(!count||region)){
    let i=result.worst;
    if(result.errors[i]>9){
      const mark=target[i];line([result.trace[i],mark],'#ff946b',2);
      ring(result.trace[i],12,'#ff946b');ring(mark,4,golden,true);
    }
  }
  if(count){
    const path=target.slice(region?Math.max(0,result.worst-14):0,count);
    if(path.length){pen.shadowColor=golden;pen.shadowBlur=16;line(path,golden,4);ring(path.at(-1),6,'white',true);pen.shadowBlur=0}
  }
}
function demonstrate(region=false){
  if(region&&!result)return;
  cancelAnimationFrame(animation);
  if(!region)clear();
  cue(region?'redraw':'sketch');
  const start=performance.now(),from=region?Math.max(0,result.worst-14):0,to=region?Math.min(target.length,result.worst+15):target.length;
  function step(now){
    const t=reduced?1:Math.min(1,(now-start)/(region?1850:2750));
    render(from+Math.ceil(t*(to-from)),region);
    if(t<1)animation=requestAnimationFrame(step);
    else $('summary').textContent=region?'금색이 시범 선입니다. 원이 표시된 지점 주변을 비교하세요.':'금색 점에서 시작하세요. 한 획을 그리고 손을 떼세요.';
  }
  animation=requestAnimationFrame(step);
}
function clear(){
  cancelAnimationFrame(animation);drag=null;result=null;points=[];previous=null;
  $('score').textContent=$('miss').textContent='—';$('detail').disabled=true;
  $('best').textContent=best?best.score+'점':'—';$('ghost').disabled=!best;
  $('summary').textContent='금색 점이 시작입니다. 한 획을 그리고 손을 떼세요.';
  render();
}
function select(k){
  key=k;target=template(key);best=null;echo=false;$('ghost').textContent='최고 기록 보기';
  try{
    const item=JSON.parse(localStorage.getItem(storage()));
    if(item?.trace?.length===96&&item.trace.every(p=>p.length===2&&p.every(v=>Number.isFinite(v)&&v>=0&&v<=440))&&Number.isInteger(item.score)&&item.score>=0&&item.score<=100)best=item;
  }catch{}
  for(const b of $('shapes').children)b.ariaPressed=String(b.dataset.shape===key);
  clear();demonstrate();
}
function add(e){
  const r=paper.getBoundingClientRect(),limit=x=>Math.min(440,Math.max(0,x));
  const p=[limit((e.clientX-r.left)*440/r.width),limit((e.clientY-r.top)*440/r.height)],q=points.at(-1);
  if(!q||Math.hypot(p[0]-q[0],p[1]-q[1])>=1.3)points.push(p);
}
paper.onpointerdown=e=>{
  if(drag!=null)return;
  clear();actor.stop();drag=e.pointerId;paper.setPointerCapture(drag);add(e);render();
};
paper.onpointermove=e=>{
  if(drag!==e.pointerId||points.length>=2300)return;
  for(const ev of e.getCoalescedEvents?.()||[])add(ev);
  add(e);render();
};
paper.onpointerup=e=>{
  if(e.pointerId!==drag)return;
  drag=null;add(e);result=compare(target,points);
  if(!result||points.length<4){clear();$('summary').textContent='조금 더 긴 선을 그려 보세요.';return}
  const {worst,score,errors,trace}=result;
  previous=best;
  if(!best||score>best.score){
    best={score,trace};try{localStorage.setItem(storage(),JSON.stringify(best))}catch{}
  }
  outcome('sketch',score);$('score').textContent=score+'점';$('best').textContent=best.score+'점';
  $('miss').textContent=errors[worst]>9?Math.round(worst/95*100)+'% 지점':'고른 선';
  $('ghost').disabled=false;$('detail').disabled=errors[worst]<=9;
  const delta=score-previous?.score;
  $('summary').textContent=(previous?'이전 최고와 비교해 '+(delta>0?'+'+delta:delta)+'점. ':'첫 기록입니다. ')+
    (errors[worst]>9?'표시된 원에서 시범 선과 가장 멀어졌어요.':'시범 선에 아주 가깝게 그렸어요.');
  render();cue(errors[worst]>20?'redraw':'closeLine');
};
paper.onlostpointercapture=e=>{if(e.pointerId===drag)clear()};
$('show').onclick=()=>demonstrate();$('detail').onclick=()=>demonstrate(true);
$('clear').onclick=()=>{clear();cue('trace')};
$('guide').onclick=()=>{showGuide=!showGuide;$('guide').textContent=showGuide?'밑그림 끄기':'밑그림 켜기';clear()};
$('ghost').onclick=()=>{echo=!echo;$('ghost').textContent=echo?'최고 기록 숨기기':'최고 기록 보기';render()};
$('forget').onclick=()=>{try{localStorage.removeItem(storage())}catch{}select(key)};
$('shapes').onclick=e=>{if(e.target.dataset.shape)select(e.target.dataset.shape)};
listenPad(cmd=>{
  if(cmd==='ok')demonstrate();
  if(cmd==='aux')$('guide').click();
  if(cmd==='back')location.href='../#sketch';
  const items=Object.keys(templates);
  if(cmd==='left'||cmd==='right')select(items[(items.indexOf(key)+items.length+(cmd==='left'?-1:1))%items.length]);
});
select('arch');
import('../assets/ghost/mark.js').then(m=>m.start($('seal'),reduced)).catch(()=>{});
