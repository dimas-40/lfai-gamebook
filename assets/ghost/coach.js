import { ensemble } from './ensemble.js';
import { articulation } from './diction.js';
import { lines } from './lines.js';

const channels=['jawOpen','mouthFunnel','mouthStretch_L','mouthStretch_R','mouthPress_L','mouthPress_R','mouthSmile_L','mouthSmile_R','browInnerUp_L','browInnerUp_R'];
const actions={go:'present', math:'offer', english:'welcome', save:'agree', retry:'wonder', fixed:'agree', pair:'welcome', arena:'welcome', won:'bow', lost:'agree',wallShot:'wonder',getPoint:'agree',vs:'offer',doubles:'offer',rally:'wonder'};
export function createCoach(node,button,first,paused=false) {
  let spoken, fallbackText;
  let ctx, audio, current=first, pose, playing, lip, enabled=false, generation=0;
  let angle=-.17,zoom=1,frame,stillTimer;
  const bank = new Map();
  const actor=ensemble(node,backend=>{
    node.dataset.backend=backend;
    node.dataset.rig='HEAD03 CUT-12R 001';
    if(node.classList.contains("tutor"))actor.camera("upper");
    actor.yaw(angle);actor.zoom(zoom,'full');
    refresh();
    if(playing)actor.lips(playing.track);
    if(!paused||playing)gesture();
  },()=>{node.dataset.fallback='portrait'});
  function refresh() {
    clearTimeout(stillTimer);
    actor.suspend(document.hidden);
    if (paused && !playing) stillTimer=setTimeout(()=>actor.suspend(true),400);
  }
  function gesture(){
    if(!actor.ready || document.hidden)return;
    clearTimeout(pose);
    const id=actions[current] || 'present';
    actor.act(id).then(seconds=>{
      if(seconds)pose=setTimeout(()=>actor.act('UAL_Idle_Loop').catch(()=>{}),Math.max(600,seconds*1000-70));
    }).catch(()=>{});
  }
  function stop() {
    generation++;
    if (spoken) {
      spoken=null;
      window.speechSynthesis?.cancel();
    }
    cancelAnimationFrame(lip);
    if(audio){audio.onended=null;audio.stop();audio.disconnect();audio=null;}
    playing=null;
    actor.lips(null);
    delete node.dataset.speaking;
    refresh();
  }
  function sync(){
    if(!playing)return;
    actor.clock(Math.max(0,ctx.currentTime-playing.start));
    lip=requestAnimationFrame(sync);
  }
  async function decode(id) {
    const response=await fetch(new URL('voice/'+id+'.mp3',import.meta.url));
    if(!response.ok)throw Error('missing narration');
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
    const frames=articulation(buffer,lines[id]).map(([j,r,w,p,s,b])=>[j,r,w,w,p,p,s,s,b,b]);
    return {buffer,track:{frames,fps:30,channels}};
  }
  function label() {
    button.ariaPressed=String(enabled);
    button.textContent=enabled?'안내 끄기':'안내 듣기';
  }
  async function speak(id) {
    stop();
    if(id)current=id;
    if(!enabled||document.hidden)return;
    if(!lines[current]){
      if(fallbackText && window.speechSynthesis) {
        const u=new SpeechSynthesisUtterance(fallbackText);
        u.lang='ko-KR';
        u.rate=1.07;
        u.onend=u.onerror=()=>{if(spoken===u)spoken=null};
        spoken=u;
        window.speechSynthesis.speak(u);
        setTimeout(()=>{if(spoken===u)stop()},6000);
      }
      return;
    }
    const order=generation;
    try {
      ctx??=new AudioContext();
      if(!bank.has(current))bank.set(current,decode(current));
      const [,take]=await Promise.all([ctx.resume(),bank.get(current)]);
      if(generation!==order||document.hidden)return;
      audio=ctx.createBufferSource();
      audio.buffer=take.buffer;
      audio.connect(ctx.destination);
      playing={track:take.track,start:ctx.currentTime+.04};
      audio.onended=()=>{if(order===generation)stop()};
      node.dataset.speaking=current;
      refresh();actor.lips(playing.track);sync();gesture();audio.start(playing.start);
    }catch{
      if(order!==generation)return;
      bank.delete(current);enabled=false;stop();label();button.textContent='다시 듣기';
    }
  }
  button.onclick=()=>{enabled=!enabled;label();if(enabled)speak();else stop()};
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else refresh()});
  new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(refresh)}).observe(node);
  actor.start();
  return {
    cue(id,text) {current=id;fallbackText=text; if(enabled)speak();else if(!paused)gesture()},
    replay(){if(!enabled)button.click();else speak()},
    busy:()=>!!playing||!!spoken,
    stop,
    pause(p){paused=p;refresh()},
    rotate(y,z=zoom) {angle=y;zoom=z;actor.yaw(angle);actor.zoom(zoom,'full');refresh()}
  };
}
