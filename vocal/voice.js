import {outcome,listenPad} from '../assets/ghost/deck.js';
import {hz,note,cents,detector,summarize} from './pitch.js';
import {createCoach} from '../assets/ghost/coach.js';
import {lines} from '../assets/ghost/lines.js';
const $=id=>document.getElementById(id);
const still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const coach=createCoach(document.querySelector('.tutor'),$('listen'),'singer',still);
const canvas=$('graph'),pen=canvas.getContext('2d');
let key=57,ctx,oscillator,session,interval,series=[],stream,source,analyser;
const caption=id=>{$('line').textContent=lines[id];coach.cue(id)};
const fmt=x=>(Math.round(x)>0?'+':'')+Math.round(x)+'¢';
function graph(){
  const w=canvas.clientWidth,h=canvas.clientHeight,pix=Math.min(2,devicePixelRatio);
  if(!w||!h)return;
  if(canvas.width!==Math.round(w*pix)||canvas.height!==Math.round(h*pix)){
    canvas.width=Math.round(w*pix);canvas.height=Math.round(h*pix);
  }
  pen.setTransform(pix,0,0,pix,0,0);
  pen.clearRect(0,0,w,h);pen.font='12px system-ui';pen.textBaseline='middle';
  const y=d=>h*.5-Math.max(-120,Math.min(120,d))*h/250;
  pen.fillStyle='#57ffc319';pen.fillRect(0,y(25),w,y(-25)-y(25));
  for(let n=0;n<8;n++){
    pen.fillStyle='#adfff011';pen.fillRect(w*n/8,0,1,h);
  }
  for(const d of [-100,-50,0,50,100]){
    pen.fillStyle=d?'#97bdb6':'#aaffdd';pen.fillText(d?fmt(d):'목표',10,y(d));
    pen.fillStyle=d?'#aaffdd21':'#aaffdd70';pen.fillRect(53,y(d),w-53,1);
  }
  pen.lineWidth=3;pen.lineCap='round';pen.lineJoin='round';pen.beginPath();
  let moved=false,last;
  for(const [t,d] of series){
    if(d==null){moved=false;continue}
    last=[54+(w-64)*t/8,y(d)];
    if(!moved)pen.moveTo(...last);else pen.lineTo(...last);
    moved=true;
  }
  pen.shadowBlur=13;pen.shadowColor='#7bebcd';pen.strokeStyle='#90fbdc';pen.stroke();
  if(last){pen.fillStyle='#ffe39b';pen.beginPath();pen.arc(...last,5,0,2*Math.PI);pen.fill()}
  pen.shadowBlur=0;
}
function stopTone(){
  if(oscillator){oscillator.onended=null;oscillator.stop();oscillator.disconnect();oscillator=null}
}
function stop(){
  stopTone();clearInterval(interval);
  session=null;
  stream?.getTracks().forEach(t=>t.stop());source?.disconnect();analyser?.disconnect();stream=source=analyser=null;
  $('mic').ariaPressed='false';$('mic').innerHTML='마이크로 연습 <span>●</span>';
  $('listen').disabled=false;
}
function setKey(n){
  stop();coach.stop();key=n;
  $('name').textContent=note(key)+' · '+hz(key).toFixed(1)+' Hz';
  $('minus').disabled=key<=38;$('plus').disabled=key>=79;
  $('tip').textContent='한 음씩 8초 동안 측정합니다.';
  for(const id of ['hz','diff','spread','hold'])$(id).textContent='—';
  series=[];graph();
}
function end(message){
  const result=summarize(series),demo=session?.demo;
  stop();
  if(!result){$('tip').textContent=message||'한 음이 잘 들리지 않았어요. 다시 시도해 보세요.';return}
  $('tip').textContent=(demo?'합성음 체험':'연습')+' 종료 · 목표 '+note(key);
  $('diff').textContent=fmt(result.center);
  if(!demo)outcome("singer",Math.round(result.best*10));
  caption(result.clip);
  const row=document.createElement('p');
  row.textContent=(demo?'체험 · ':'')+note(key)+'　'+fmt(result.center)+'　최장 '+result.best.toFixed(1)+'초';
  $('takes').prepend(row);if($('takes').childElementCount>3)$('takes').lastChild.remove();
}
async function start(demo){
  if(session&&!demo){end();return}
  setKey(key);const id=session={demo};
  $('listen').disabled=true;
  $('mic').ariaPressed='true';$('mic').textContent='측정 끝내기';
  $('tip').textContent=demo?'합성음 분석 중':'마이크 사용 허용을 기다립니다.';
  const raw=new Float32Array(4096);
  let rate=48000;
  if(!demo){
    try{
      ctx??=new AudioContext();
      await ctx.resume();
      if(id!==session)return;
      const track=await navigator.mediaDevices.getUserMedia({video:false,audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
      if(id!==session||document.hidden){track.getTracks().forEach(t=>t.stop());return}
      stream=track;track.getAudioTracks()[0].onended=()=>{if(id===session)end()};
      source=ctx.createMediaStreamSource(stream);analyser=ctx.createAnalyser();analyser.fftSize=raw.length;
      source.connect(analyser);rate=ctx.sampleRate;
    }catch{
      if(id!==session)return;
      stop();$('tip').textContent='마이크를 열 수 없습니다. 체험 버튼으로 분석기를 확인하세요.';return;
    }
  }
  const analyze=detector(rate),begin=performance.now(),goal=hz(key);
  interval=setInterval(()=>{
    if(id!==session)return;
    const elapsed=(performance.now()-begin)/1000;
    if(elapsed>8&&!demo){end();return}
    const t=Math.min(8,elapsed);
    let sample,d;
    if(demo){
      // Synthetic input has a known sample clock even when the screen refreshes slowly.
      while(series.length<160&&(series.length+1)*.05<=t){
      const t=(series.length+1)*.05;
      const f=goal*2**((Math.sin(t*7)*4+92*Math.exp(-t*1.22))/1200);
      for(let i=0;i<raw.length;i++)raw[i]=.19*Math.sin(2*Math.PI*f*i/rate);
      sample=analyze(raw);d=sample?cents(sample.pitch,goal):null;series.push([t,d]);
      }
      if(!sample&&t<8)return;
      if(!sample){end();return}
    }else{
      analyser.getFloatTimeDomainData(raw);
      sample=analyze(raw);d=sample?cents(sample.pitch,goal):null;
      series.push([t,d]);
    }
    const result=summarize(series);
    $('hz').textContent=sample?sample.pitch.toFixed(1):'—';
    $('diff').textContent=sample?fmt(d):'—';
    $('spread').textContent=result?Math.round(result.wobble)+'¢':'—';
    $('hold').textContent=result?result.best.toFixed(1)+'초':'—';
    const prompt=d==null?'한 음을 내 보세요':d>25?'조금 내려요':d< -25?'조금 올려요':'그대로 유지해요';
    const tip=(demo?'체험 · ':'')+prompt+' · '+Math.ceil(8-t)+'초';
    if($('tip').textContent!==tip)$('tip').textContent=tip;
    graph();if(t>=8)end();
  },50);
}
$('reference').onclick=async()=>{
  stop();coach.stop();
  try{
    ctx??=new AudioContext();await ctx.resume();
    if(document.hidden||session)return;
    stopTone();
    const tone=oscillator=ctx.createOscillator(),volume=ctx.createGain(),t=ctx.currentTime;
    tone.frequency.value=hz(key);volume.gain.value=0;volume.gain.setValueAtTime(0,t);
    volume.gain.linearRampToValueAtTime(.085,t+.065);volume.gain.setValueAtTime(.085,t+1.04);
    volume.gain.linearRampToValueAtTime(0,t+1.2);
    tone.connect(volume).connect(ctx.destination);tone.start();tone.stop(t+1.21);
    $('tip').textContent='기준음 · '+note(key);
    tone.onended=()=>{if(oscillator===tone){oscillator=null;$('tip').textContent='이제 마이크로 연습해 보세요.'}};
  }catch{$('tip').textContent='오디오를 재생할 수 없어요.'}
};
$('minus').onclick=()=>setKey(key-1);$('plus').onclick=()=>setKey(key+1);
$('mic').onclick=()=>start(false);$('demo').onclick=()=>start(true);
$('how').onclick=()=>{if(session)end();stopTone();$('help').showModal()};
$('reset').onclick=()=>{setKey(57);$('takes').replaceChildren();caption('singer')};
function leave(){if(session)$('tip').textContent='화면을 벗어나 측정을 멈췄습니다.';stop();coach.stop();ctx?.suspend()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)leave()});addEventListener('pagehide',leave);
new ResizeObserver(graph).observe(canvas);setKey(57);caption('singer');
import('../assets/ghost/mark.js').then(m=>m.start($('seal'),still)).catch(()=>{});

listenPad(key=>{
  if($('help').open){if(key==='back')$('help').close();return}
  const target={left:'minus',right:'plus',ok:'reference',aux:'demo',top:'listen'}[key];
  if(target)$(target).click();
  if(key==='back'){if(session)end();else location.href='../#singer'}
});
