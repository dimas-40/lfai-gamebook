import {defensiveCoach} from './defense.js';
import {outcome} from '../assets/ghost/deck.js';
import {match,serve,tick,move,profile,snapshot,stats,styles,advice,STEP} from './rink.js';
import {strategyRequest,readStrategy,respond} from './strategy.js';
import {tracking} from './motion.js';
import {flat} from './ice.js';
import {createCoach} from '../assets/ghost/coach.js';
import {lines} from '../assets/ghost/lines.js';

const $=id=>document.getElementById(id),rink=$('rink'),popup=$('popup');
const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
let pauseSeal,paused=false,history=profile(),g,level=1,style='adaptive',view;
const defense=defensiveCoach(()=>g,kind=>{
  rink.dataset.defense=kind;$('defense').textContent=kind==='GPU'?'WebGPU · 32 × 32':'CPU · 32 × 32';
});
let last=0,carry=0,log=[],highlight=[],replay=0,clipTime=0,frame=0;
let pending,token,recognition,request,automatic;
let effects=true,audio;
const saveKey='lfai-ghost.rink.v1';
try{history=profile(JSON.parse(localStorage.getItem(saveKey)))}catch{}
const coach=createCoach(document.querySelector('.tutor'),$('listen'),'arena',true);
function cue(id,message=lines[id]){
  $('line').textContent=message;coach.cue(id,message);
}
function status(text){$('system').textContent=text}
function save(){
  if(g.mode==='watch')return;
  history=profile(g.personal);
  try{localStorage.setItem(saveKey,JSON.stringify(history))}catch{status('습관 기록은 이 탭을 닫기 전까지 유지됩니다.')}
}
function sfx(event){
  if(!audio||audio.state!=='running'||!effects)return;
  const t=audio.currentTime,osc=audio.createOscillator(),volume=audio.createGain();
  const goal=event.type==='goal',from=goal?235:event.type==='hit'?780:510;
  osc.frequency.setValueAtTime(from,t);
  osc.frequency.exponentialRampToValueAtTime(goal?880:110,t+(goal?.23:.05));
  volume.gain.setValueAtTime(.0001,t);volume.gain.exponentialRampToValueAtTime(goal?.095:.055,t+.004);
  volume.gain.exponentialRampToValueAtTime(.0001,t+(goal?.4:.09));
  osc.connect(volume).connect(audio.destination);osc.start(t);osc.stop(t+.43);
}
function hud(){
  $('mine').textContent=g.score[0];$('theirs').textContent=g.score[1];
  $('rally').textContent=g.hits?g.hits+'회 랠리':'5점 선승';
  $('best').textContent=g.longest+'회';
  $('tactic').textContent=styles[g.style];
  const s=g.stats;$('lean').textContent=s.hits?'좌 '+s.left+' · 중 '+(s.hits-s.left-s.right)+' · 우 '+s.right:'기록 전';
  $('replay').disabled=!highlight.length||!!replay;
  $('play').innerHTML=(replay?'다시 보기 종료':g.phase==='ready'?'경기 시작':g.phase==='over'?'다시 한 판':paused?'경기 계속':'일시 정지')+' <span>'+(!paused&&['serve','point','running'].includes(g.phase)?'Ⅱ':'▶')+'</span>';
  $('aim').hidden=g.phase!=='ready'||g.mode==='watch';
  $('north').textContent=({duel:'AI',echo:'분신',team:'상대 팀',watch:'AI B'})[g.mode];
  $('south').textContent=g.mode==='watch'?'AI A':g.mode==='team'?'우리 팀':'나';
  $('strategy').disabled=$('autoPlan').disabled=g.mode==='echo';
  $('strategy').value=style;
  $('model').disabled=g.mode==='echo'||!!request;
  if(!request)$('modelStatus').textContent=g.mode==='echo'?'분신은 저장한 습관을 사용합니다.':location.hostname==='127.0.0.1'?'로컬 전용 서버에서 통계만 보냅니다.':'공개판에서는 아래 복사 기능을 사용하세요.';
  pauseSeal?.(reduced||(!paused&&g.phase!=='ready'&&g.phase!=='over'));
  frame=0;
}
function idle(){
  automatic?.abort();automatic=null;
  replay=0;paused=!['over','ready'].includes(g.phase);carry=0;
  hud();
}
function reset(mode){
  automatic?.abort();automatic=null;
  saveIfNeeded();
  g=match({mode,history,level,seed:crypto.getRandomValues(new Uint32Array(1))[0]});
  if(mode!=='echo')g.style=style;
  paused=false;replay=0;last=0;log=[];highlight=[];
  $('mode').value=mode;status(mode==='echo'?'지난 슛 '+history.hits+'회의 경향을 반영합니다.':'');
  cue(advice(g));hud();
}
function saveIfNeeded(){if(g?.stats.hits)save()}
function play(){
  if(popup.open)return;
  if(effects)try{audio??=new AudioContext();audio.resume().catch(()=>{})}catch{}
  if(replay)return idle();
  if(g.phase==='over')reset(g.mode);
  if(g.phase==='ready'){serve(g);paused=false;autoPlan()}
  else {paused=!paused;if(paused){automatic?.abort();automatic=null}}
  carry=0;last=0;hud();
}
$('play').onclick=play;
$('sound').onclick=()=>{effects=!effects;$('sound').ariaPressed=String(effects);$('sound').textContent=effects?'효과음 켬':'효과음 끔'};
$('replay').onclick=()=>{
  if(!highlight.length)return;
  coach.cue('again');paused=true;replay=1;clipTime=0;last=0;hud();
};
// Language models choose between rally policies. The simulation never waits.
async function autoPlan(){
  automatic?.abort();automatic=null;
  if(!$('autoPlan').checked||location.hostname!=='127.0.0.1'||g.mode==='echo'||g.phase==='over')return;
  const nonce=crypto.randomUUID(),task=automatic=new AbortController();
  status('기기 LLM이 다음 전술을 고르고 있습니다.');
  try{
    const response=await fetch('/tactics',{method:'POST',headers:{'Content-Type':'application/json','X-Ghost':'arena'},body:JSON.stringify({turn:nonce,...stats(g)}),signal:task.signal});
    if(!response.ok)throw Error();
    const result=readStrategy(nonce,await response.text());
    if(automatic!==task||paused||popup.open)return;
    style=g.style=result.style;hud();status('기기 LLM · '+styles[style]+' 전술로 전환');
  }catch{if(automatic===task)status('모델이 응답하지 않아 현재 전술을 유지합니다.')}
  finally{if(automatic===task)automatic=null}
}
$('autoOpt').hidden=location.hostname!=='127.0.0.1';
function announce(e){
  if(e.type!=='serve'){view?.hit(e);sfx(e)}
  if(e.type==='hit'&&e.hits===9&&!coach.busy())cue('rally');
  if(e.type==='serve')log=[];
  if(e.type==='goal'){
    if(e.over&&g.mode!=="watch")outcome("arena",g.longest);
    save();highlight=[...log,snapshot(g)];autoPlan();
    if(g.mode==='watch')cue('review',(e.winner?'위':'아래')+'쪽 팀이 '+(e.over?'승리했습니다.':'한 점을 얻었습니다.'));
    else if(e.over)cue(g.mode==='team'?'review':e.winner?'lost':'won',g.mode==='team'?(e.winner?'아쉽지만 상대 팀이 이겼어요.':'우리가 이겼어요!'):undefined);
    else if(!e.winner&&e.bank)cue('wallShot');
    else if(g.mode==='duel'&&advice(g)!=='arena'&&g.style==='adaptive')cue(advice(g));
    else if(g.mode==='team')cue('',e.winner?'다음에는 제가 앞에서 막아 볼게요.':'좋아요. 우리 팀이 한 골 넣었어요.');
    else cue(e.winner?'losePoint':'getPoint');
  }
  if(e.type!=='wall')hud();
}
const keys=new Set();
let pressed=true,backHeld=true,controller=false,drag=null;
function pad(dt){
  const p=g.pads[0];
  const gp=navigator.getGamepads?.()?.find?.(v=>v?.connected);
  if(controller!==!!gp){controller=!!gp;$('controller').textContent=controller?'패드 연결 · A 시작 / 정지':'터치 · 방향키 · 게임패드'}
  const button=n=>!!gp?.buttons[n]?.pressed;
  if(gp){
    if(!pressed&&button(0)&&!popup.open)play();pressed=button(0);
    if(button(1)&&!backHeld){
      if(popup.open)popup.close();
      else if(!paused&&!['ready','over'].includes(g.phase))idle();
      else location.href='../#arena';
    }
    backHeld=button(1);
  }
  if(g.mode==='watch'||paused||g.phase==='ready')return;
  const axis=i=>Math.abs(gp?.axes[i]||0)>.13?gp.axes[i]:0;
  const dir=(key,i)=>Number(keys.has('Arrow'+key)||button(i));
  const x=dir('Right',15)-dir('Left',14)+axis(0),z=dir('Down',13)-dir('Up',12)+axis(1);
  if(x||z)move(p,p.tx+x*9*dt,p.tz+z*9*dt);
}
function cursor(e){
  if(drag!==e.pointerId||g.mode==='watch'||paused||!view||g.phase==='over')return;
  const r=rink.getBoundingClientRect(),x=(e.clientX-r.x)/r.width,y=(e.clientY-r.y)/r.height;
  const [px,pz]=view.point(x,y);
  move(g.pads[0],px,pz-(e.pointerType==='touch'?.35:0));
}
rink.onpointerdown=e=>{
  if(g.mode==='watch'||drag!==null||paused||g.phase==='over')return;
  drag=e.pointerId;rink.setPointerCapture(drag);
  if(g.phase==='ready')play();cursor(e);
};
rink.onpointermove=cursor;rink.onlostpointercapture=()=>{drag=null};
addEventListener('keydown',e=>{
  if(popup.open||['SELECT','INPUT','TEXTAREA'].includes(e.target.tagName))return;
  if(e.code==='Space'&&!e.repeat&&(!e.target.closest('button')||e.target===$('play'))){e.preventDefault();play()}
  if(e.key.startsWith('Arrow')){keys.add(e.key);e.preventDefault()}
});
addEventListener('keyup',e=>keys.delete(e.key));
function draw(now){
  const dt=last?Math.min((now-last)/1000,.062):0;last=now;
  pad(dt);
  if(!paused&&!popup.open&&g.phase!=='ready'&&g.phase!=='over'){
    defense.update(now);
    carry+=dt;
    while(carry>=STEP){
      tick(g);carry-=STEP;
      for(const e of g.events)announce(e);
      g.events.length=0;
    }
  }
  if(g.phase==='running'&&!paused&&now-clipTime>=33){
    clipTime=now;log.push(snapshot(g));if(log.length>105)log.shift();
  }
  const final=g.score[0]>g.score[1]?$('south').textContent:$('north').textContent;
  const msg=replay?'다시 보기　½×':g.phase==='over'?final+' 승리':paused?'일시 정지':g.phase==='serve'?'준비':g.phase==='point'?'골!':'';
  if(msg!==$('notice').textContent){$('notice').textContent=msg;$('notice').hidden=!msg}
  const clock=String(Math.floor(g.t/60)).padStart(2,'0')+':'+String(Math.floor(g.t%60)).padStart(2,'0');
  if(clock!==$('clock').textContent)$('clock').textContent=clock;
  if(replay){
    view?.draw(highlight[Math.min(highlight.length-1,Math.floor(replay)-1)],now);
    replay+=dt*15;
    if(replay>highlight.length+1)idle();
  }else if(!frame||(!paused&&g.phase!=='ready'&&g.phase!=='over')||now-frame<580||now-frame>2000){
    if(!frame||now-frame>2000)frame=now;
    view?.draw(snapshot(g),now);
  }
  requestAnimationFrame(draw);
}
function show(id){
  idle();keys.clear();pending=null;
  for(const s of popup.querySelectorAll('section'))s.hidden=s.id!==id;
  $('memory').textContent='이 브라우저에 내 슛 '+history.hits+'회의 방향과 전진, 벽 사용 횟수가 저장되어 있습니다. 분신은 이 통계를 모방합니다.';
  if(id==='bench'){
    token=crypto.randomUUID();$('brief').value=strategyRequest(g,token);$('plan').value='';
    $('answer').textContent=respond(g,'조언').say;
    $('copy').textContent='요청 복사';
  }
  popup.showModal();popup.scrollTop=0;
}
function change(mode){
  if(g.phase==='ready'||g.phase==='over'){popup.close();reset(mode);return}
  if(popup.open)popup.close();show('change');pending=mode;
}
$('return').onclick=()=>popup.close();
$('mode').onchange=()=>{const mode=$('mode').value;$('mode').value=g.mode;change(mode)};
$('restart').onclick=()=>change(g.mode);
$('confirm').onclick=()=>{const mode=pending;popup.close();if(mode)reset(mode)};
$('how').onclick=()=>show('guide');$('settings').onclick=()=>show('options');$('ask').onclick=()=>show('bench');
$('forget').onclick=()=>{
  history=profile();g.history=profile();g.personal=profile();try{localStorage.removeItem(saveKey)}catch{}
  $('memory').textContent='습관 기록을 지웠습니다. 이후의 슛부터 다시 기록합니다.';
};
$('levels').onclick=e=>{
  if(e.target.dataset.level===undefined)return;
  level=g.level=Number(e.target.dataset.level);
  for(const b of $('levels').children)b.ariaPressed=String(Number(b.dataset.level)===level);
};
function answer(plan){
  if(plan.style&&g.mode==='echo')plan={say:'분신 모드에서는 내 습관을 따라 합니다. 전술은 다른 모드에서 바꿀 수 있어요.'};
  if(plan.style){if(request)abort();style=g.style=plan.style;hud()}
  $('answer').textContent=plan.say;
  if(plan.say)cue(plan.style||'review',plan.say);
}
$('strategy').onchange=()=>answer({style:$('strategy').value,say:styles[$('strategy').value]+' 전술을 선택했습니다.'});
$('bench').onclick=e=>{if(e.target.dataset.order)answer(respond(g,e.target.dataset.order))};
async function speakToRival(text){
  const quick=respond(g,text);
  if((quick.style&&!/어떻|어떡|방법|할까/.test(text))||!$('language').checked||g.mode==='echo'||request)return answer(quick);
  const active=request=new AbortController();
  $('model').disabled=true;$('answer').textContent='기기에서 질문을 읽는 중…';
  try{
    const r=await fetch('/talk',{method:'POST',headers:{'Content-Type':'application/json','X-Ghost':'arena'},body:JSON.stringify({question:text.slice(0,80),state:{turn:crypto.randomUUID(),...stats(g)}}),signal:active.signal});
    if(!r.ok)throw Error();
    const out=await r.json();
    if(typeof out.say!=='string'||out.say.length>220)throw Error();
    if(request===active)answer({say:out.say});
  }catch{if(request===active){answer(quick);$('modelStatus').textContent='기기 LLM에 연결되지 않아 기본 해설로 답했습니다.'}}
  finally{if(request===active){request=null;$('model').disabled=false}}
}
$('localOpt').hidden=location.hostname!=='127.0.0.1';
$('talk').onsubmit=e=>{e.preventDefault();speakToRival($('command').value);$('command').value=''};
$('copy').onclick=async()=>{
  try{await navigator.clipboard.writeText($('brief').value);$('copy').textContent='복사 완료'}
  catch{$('brief').select();$('answer').textContent='선택된 요청을 복사하세요.'}
};
$('accept').onclick=()=>{
  try{answer(readStrategy(token,$('plan').value));token=null;$('plan').value=''}
  catch(error){$('answer').textContent=error.message}
};
$('model').onclick=async()=>{
  if(location.hostname!=='127.0.0.1'){
    $('modelStatus').replaceChildren('공개판은 개인 모델에 접근하지 않습니다. ');
    const a=document.createElement('a');a.href='https://github.com/dimas-40/lfai-gamebook/blob/main/docs/ARCADE.md';a.textContent='기기에서 실행하는 방법 ↗';$('modelStatus').append(a);return;
  }
  const active=request=new AbortController(),nonce=crypto.randomUUID();
  $('model').disabled=true;$('modelStatus').textContent='현재 경기 통계로 기기 LLM이 전술 선택 중…';
  try{
    const r=await fetch('/tactics',{method:'POST',headers:{'Content-Type':'application/json','X-Ghost':'arena'},body:JSON.stringify({turn:nonce,...stats(g)}),signal:active.signal});
    if(!r.ok)throw Error();
    const plan=readStrategy(nonce,await r.text());
    if(request===active){request=null;$('model').disabled=false;answer(plan);$('modelStatus').textContent='기기 LLM · '+styles[plan.style]+' 적용'}
  }catch{if(request===active)$('modelStatus').textContent='기기 모델 연결을 확인하세요. 기존 전술을 유지합니다.'}
  finally{if(request===active){request=null;$('model').disabled=false}}
};
$('speech').onclick=async()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  try{
    if(!SR?.available||!('processLocally' in SR.prototype))throw Error();
    const r=recognition=new SR();r.lang='ko-KR';r.processLocally=true;
    if(await SR.available({langs:['ko-KR'],processLocally:true})!=='available')throw Error();
    if(r!==recognition||!popup.open)return;
    coach.stop();$('answer').textContent='듣고 있어요. 한 문장만 말하세요.';
    r.onresult=e=>{if(recognition===r)speakToRival(e.results[0][0].transcript)};
    r.onerror=()=>{if(recognition===r)$('answer').textContent='듣지 못했습니다. 버튼이나 글로 주문하세요.'};
    r.start();
  }catch{$('answer').textContent='기기 내 한국어 음성 인식이 준비되지 않았습니다. 버튼이나 글로 주문하세요.'}
};
function abort(){
  const rec=recognition;recognition=null;rec?.abort();
  token=null;request?.abort();request=null;$('model').disabled=g.mode==='echo';
}
popup.onclose=()=>{if(!popup.open)abort()};
const cam=tracking($('sensor').querySelector('video'),(x,y)=>{
  if(!paused&&g.mode!=='watch'&&drag===null){
    move(g.pads[0],(x-.5)*7.7,.64+3.75*y);
    $('motion').textContent=x<.4?'왼쪽':x>.6?'오른쪽':'가운데';
  }
},(on,error)=>{
  $('sensor').hidden=!on;$('camera').ariaPressed=String(on);
  $('camera').textContent=on?'카메라 끄기':'손동작';
  status(error||(on?'카메라는 배경과 손의 움직임을 봅니다.':''));
});
$('camera').onclick=()=>{if(!$('sensor').hidden)cam.stop();else{status('카메라 허용 시 움직임을 기기에서만 처리합니다.');cam.start()}};
$('stopCam').onclick=cam.stop;
$('full').hidden=!document.fullscreenEnabled;
$('full').onclick=()=>{(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>status('전체 화면을 사용할 수 없어요.'))};
document.onfullscreenchange=()=>{$('full').textContent=document.fullscreenElement?'작게 보기':'전체 화면 ↗'};
function leave(){keys.clear();idle();saveIfNeeded();cam.stop();coach.stop();abort()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});
addEventListener('pagehide',leave);
addEventListener('blur',()=>keys.clear());
new ResizeObserver(()=>frame=0).observe(rink);
function fallback(){
  view=flat(rink);defense.connect(null);frame=0;$('renderer').textContent='Canvas';
}
reset('duel');fallback();
requestAnimationFrame(draw);
if(!new URLSearchParams(location.search).has('flat')){
  import('./glacier.js').then(m=>m.glacier(rink,fallback)).then(gpu=>{
    view=gpu;defense.connect(gpu.device);frame=0;$('renderer').textContent=rink.dataset.backend;
  }).catch(e=>console.warn('링크 기본 화면',e.message));
}
import('../assets/ghost/mark.js').then(m=>m.start($('seal'),reduced)).then(p=>{pauseSeal=p;hud()}).catch(()=>{});
