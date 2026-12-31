import { ensemble } from './ensemble.js';
import { articulation } from './diction.js';
import { lines } from './lines.js';

const channels=['jawOpen','mouthFunnel','mouthStretch_L','mouthStretch_R','mouthPress_L','mouthPress_R','mouthSmile_L','mouthSmile_R','browInnerUp_L','browInnerUp_R'];
const actions={go:'present', math:'offer', english:'welcome', save:'agree', retry:'wonder', fixed:'agree', pair:'welcome', arena:'welcome', won:'bow', lost:'agree',wallShot:'wonder',getPoint:'agree',vs:'offer',doubles:'offer',rally:'wonder'};
export function createCoach(node,button,first,paused=false) {
  const setting='lfai.ghost.narrator';
  let remembered=false,unconfigured=true;
  try{const value=localStorage.getItem(setting);remembered=value==='on';unconfigured=value==null}catch{}
  let ctx, audio, current=first, pose, playing, lip, enabled=false, generation=0;
  let angle=-.17,zoom=1,frame,stillTimer;
  const bank = new Map(),takes = new Map();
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
    const response=await fetch(takes.get(id)?.url||new URL('voice/'+id+'.mp3',import.meta.url));
    if(!response.ok)throw Error('missing narration');
    const buffer=await ctx.decodeAudioData(await response.arrayBuffer());
    const frames=articulation(buffer,takes.get(id)?.text||lines[id]).map(([j,r,w,p,s,b])=>[j,r,w,w,p,p,s,s,b,b]);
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
    // Dynamic stats stay in the caption. Only use the author's validated takes.
    if(!lines[current]&&!takes.has(current))current=location.pathname.includes('lesson/')?'baduk':'review';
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
  function toggle(value){
    unconfigured=false;enabled=value;label();
    try{localStorage.setItem(setting,value?'on':'off')}catch{}
    if(enabled)speak();else stop();
  }
  button.onclick=()=>toggle(!enabled);
  enabled=remembered;label();
  const allowAudio=e=>{
    if(e.target===button||button.disabled||document.hidden||e.target.closest?.('#mic,#reference,#demo,#camera,#speech,#paper,#voiceToggleBtn,#sound,#answer,[data-study]'))return;
    if(unconfigured&&e.isTrusted){toggle(true);return}
    if(enabled&&ctx?.state==='suspended')ctx.resume().catch(()=>{});
    if(enabled&&!ctx)speak();
  };
  document.addEventListener('pointerdown',allowAudio,{capture:true});
  document.addEventListener('keydown',allowAudio,{capture:true});
  window.addEventListener('pageshow',e=>{
    if(!e.persisted)return;
    try{enabled=localStorage.getItem(setting)==='on'}catch{}
    label();if(enabled)speak();
  });
  window.addEventListener('pagehide',stop);
  if(node.classList.contains('tutor')){
    // Leave a slot in the layout. Moving the iframe itself would reboot the actor.
    let queued=false;
    function syncPosition(){
      queued=false;
      const r=node.getBoundingClientRect(),child=node.querySelector('iframe');
      if(!child||!node.dataset.rig)return;
      if(r.height===0||r.top+Math.min(52,r.height)<innerHeight&&r.bottom>46){
        for(const k of ['position','inset','top','left','height','width','z-index','filter','border-radius','background-color'])child.style.removeProperty(k);
        delete node.dataset.floating;return;
      }
      const width=62,height=88;
      const obstacles=Array.from(document.querySelectorAll('button:not(.cell),select,input,textarea,a,#rink,#stage,#paper,#graph')).map(n=>n.getBoundingClientRect());
      const options=[[innerWidth-width-7,innerHeight-height-6],[6,innerHeight-height-6],[innerWidth-width-7,7],[6,7],[innerWidth-width-7,innerHeight*.36],[6,innerHeight*.36]];
      const occupied=([x,y])=>obstacles.reduce((a,b)=>a+Math.max(0,Math.min(b.right,x+width)-Math.max(b.left,x))*Math.max(0,Math.min(b.bottom,y+height)-Math.max(b.top,y)),0);
      const [x,y]=options.sort((a,b)=>occupied(a)-occupied(b))[0];
      Object.assign(child.style,{position:'fixed',inset:'auto',top:y+'px',left:x+'px',width:width+'px',height:height+'px',zIndex:9,pointerEvents:'none',filter:'drop-shadow(0 0 6px #79f4cd5c)'});
      node.dataset.floating='yes';
    }
    const follow=()=>{if(!queued){queued=true;requestAnimationFrame(syncPosition)}};
    addEventListener('scroll',follow,{passive:true});addEventListener('resize',follow);
    new MutationObserver(follow).observe(node,{attributes:true,attributeFilter:['data-rig']});
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else refresh()});
  new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(refresh)}).observe(node);
  actor.start();
  return {
    cue(id,text) {current=id; if(enabled)speak();else if(!paused)gesture()},
    replay(){if(!enabled)button.click();else speak()},
    busy:()=>!!playing,
    get enabled(){return enabled},
    setEnabled:toggle,
    take(path,text){
      if(!/^\.\/assets\/voice\/[0-9a-f]{8}\.mp3$/.test(path))return;
      takes.set(path,{url:new URL(path,location.href),text});
      current=path;if(enabled)speak();
    },
    stop,
    pause(p){paused=p;refresh()},
    rotate(y,z=zoom) {angle=y;zoom=z;actor.yaw(angle);actor.zoom(zoom,'full');refresh()}
  };
}
