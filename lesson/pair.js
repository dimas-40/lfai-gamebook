import {listenPad,outcome} from '../assets/ghost/deck.js';
import {GoEngine, BLACK, WHITE, coordName} from '../src/go-engine.js';
import {explain} from '../src/position-notes.js';
import {showBoard} from './baduk.js';
import {requestTurn,acceptTurn} from './turn.js';
import {createCoach} from '../assets/ghost/coach.js';
import {lines} from '../assets/ghost/lines.js';

const $=id=>document.getElementById(id);
let game=new GoEngine(19);
let auto=new URLSearchParams(location.search).get('auto')==='1';
let pending=null,token='',worker,timer;
const notes=[];
const coach=createCoach(document.querySelector('.tutor'),$('listen'),auto?'intro':'pair',matchMedia('(prefers-reduced-motion:reduce)').matches);
function cancel(){
  clearTimeout(timer);
  worker?.terminate();worker=null;
  token='';
  $('reply').value=$('prompt').value='';
  $('feedback').textContent='';
  $('exchange').hidden=true;
  $('copy').textContent='① 판 복사';
  pending=null;
}
function draw(){
  showBoard($('stage'),{game,practice:false,pending,marks:pending===null?notes.at(-1)?.marks:[]},i=>{
    if(!game.isLegal(i)){$('status').textContent='둘 수 없는 자리입니다.';return}
    pending=i;
    draw();
  });
  $('commit').disabled=pending===null;
  $('commit').textContent=pending===null?'흑돌 놓기':coordName(pending,19)+' 착수';
  $('pass').disabled=game.gameOver || game.turn!==BLACK;
  $('undo').disabled=!game.moveNumber;
  $('status').textContent=game.gameOver?'대국 종료':pending!==null?coordName(pending,19)+' 선택 · 착수로 확정':game.turn===BLACK?'흑 차례 · 교차점을 누르세요':auto?'백이 생각 중입니다':'백 차례 · 판을 복사하세요';
}
function present(speak=false) {
  const note=notes.at(-1);
  $('point').textContent=note?.title||'내가 흑 · 19 × 19';
  $('speech').textContent=note?.text||lines[auto?'intro':'pair'];
  $('ref').textContent=note?.reference?'도해 참고 · '+note.reference:'';
  $('facts').textContent=note?.facts||'';
  if (game.gameOver) {
    const {black,white}=game.score();
    $('facts').textContent='면적 계가 · 흑 '+black+' / 백 '+white;
  }
  $('notes').replaceChildren(...notes.map(note=>{
    const li=document.createElement('li');
    li.textContent=[note.title,note.text,note.facts,note.reference,note.comment].filter(Boolean).join(' · ');
    return li;
  }).reverse());
  if(note?.comment)$('feedback').textContent='에이전트의 말 · '+note.comment;
  draw();
  if(speak)coach.cue(note.clip||'',note.text);
}
function record(comment=''){
  if(game.gameOver)outcome('go',game.moveNumber);
  cancel();
  notes.push({...explain(game),comment});
  present(true); next();
}
function next(){
  if(game.gameOver||game.turn===BLACK)return;
  if(!auto){
    token=crypto.randomUUID();
    $('prompt').value=requestTurn(game,token);
    $('exchange').hidden=false;
    return;
  }
  const n=game.moveNumber;
  const fallback=()=>{
    mode(false);
    $('feedback').textContent='기기 엔진의 응답이 없어 판을 유지했습니다. 상대를 다시 선택할 수 있습니다.';
  };
  timer=setTimeout(()=>{
    if(n!==game.moveNumber || !auto || game.turn!==WHITE)return;
    if (coach.busy()){next();return}
    try{
      worker=new Worker(new URL('../src/ai-worker.js',import.meta.url),{type:'module'});
      worker.onmessage=({data})=>{
        if(data.id!==n || !auto || n!==game.moveNumber || game.turn!==WHITE)return;
        const i=data.result?.move;
        if(!data.ok || (i!==null && !Number.isInteger(i)) || !game.play(i).ok)return fallback();
        record();
      };
      worker.onerror=fallback;
      worker.postMessage({id:n,state:game.serialize(),opts:{level:'easy'}});
      timer=setTimeout(fallback,12000);
    }catch{fallback()}
  },1000);
}
function mode(local) {
  cancel();
  auto=local;
  $('local').ariaPressed=String(auto);
  $('personal').ariaPressed=String(!auto);
  $('subtitle').textContent=auto?'기기에서 백이 응수합니다. 수를 물리면 다시 둘 수 있어요.':'판을 복사해 본인의 Codex나 Claude에 건네고 답을 가져오세요.';
  coach.cue(game.moveNumber ? notes.at(-1).clip || '' : auto?'intro':'pair',notes.at(-1)?.text);
  present();next();
}
$('commit').onclick=()=>{if(game.turn===BLACK && pending!==null && game.play(pending).ok)record()};
$('pass').onclick=()=>{if(game.turn===BLACK&&game.pass().ok)record()};
$('accept').onclick=()=>{
  try {
    const reply=acceptTurn(game,token,$('reply').value);
    record(reply.say);
  } catch(error) { $('feedback').textContent=error.message; }
};
$('copy').onclick=async()=>{
  const t=token;
  try{
    await navigator.clipboard.writeText($('prompt').value);
    if(t===token)$('copy').textContent='복사 완료';
  }catch{
    $('prompt').parentElement.open=true;
    $('prompt').select();
    $('feedback').textContent='선택된 내용을 복사하세요.';
  }
};
$('local').onclick=()=>{if(!auto)mode(true)};
$('personal').onclick=()=>{if(auto)mode(false)};
$('undo').onclick=()=>{
  cancel();
  do {game.undo();notes.pop()} while(game.turn!==BLACK && game.moveNumber);
  coach.stop();present();
  coach.cue(notes.at(-1)?.clip || (game.moveNumber?'':auto?'intro':'pair'),notes.at(-1)?.text);
};
$('reset').onclick=()=>{$('confirm').returnValue='';$('confirm').showModal()};
$('confirm').onclose=()=>{
  if($('confirm').returnValue!=='yes')return;
  game=new GoEngine(19);notes.length=0;mode(auto);
};
$('export').onclick=()=>{
  const a=document.createElement('a');
  a.download='LFAI-Ghost-'+game.moveNumber+'.sgf';
  a.href=URL.createObjectURL(new Blob([game.toSGF()],{type:'application/x-go-sgf'}));
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
};
mode(auto);

let padPoint=180;
listenPad(key=>{
  if($('confirm').open){if(key==='back')$('confirm').close();return}
  if(key==='back'){if(pending!=null){pending=null;draw()}else location.href='../#go';return}
  if(key==='aux')return $('undo').click();
  if(key==='top')return $('listen').click();
  if(game.turn!==BLACK)return;
  const x=padPoint%19,y=Math.floor(padPoint/19);
  padPoint=Math.min(18,Math.max(0,x+Number(key==='right')-Number(key==='left')))+19*Math.min(18,Math.max(0,y+Number(key==='down')-Number(key==='up')));
  if(key==='ok'){
    if(pending===padPoint)$('commit').click();
    else $('stage').querySelectorAll('.cell')[padPoint].click();
  }
  $('stage').querySelector('.padFocus')?.classList.remove('padFocus');
  $('stage').querySelectorAll('.cell')[padPoint].classList.add('padFocus');
});
