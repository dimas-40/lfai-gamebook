// A fixed-step simulation. All distances are in rink units, +z faces the player.
export const WIDTH=3, END=4.6, GOAL=1.37, R=.47, P=.235, STEP=1/180;
export const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));
export const styles={adaptive:'맞대응', attack:'전진', guard:'수비', bank:'벽치기',echo:'내 습관'};
export const modes={duel:'나 vs AI',echo:'나 vs 분신',watch:'AI vs AI',team:'복식 2 vs 2'};
export const sample=()=>({left:0,right:0,bank:0,hits:0,rush:0,goals:0});
export function profile(raw){
  const data=sample();
  for(const k in data)if(Number.isSafeInteger(raw?.[k]))data[k]=clamp(raw[k],0,1e6);
  for(const k of ['left','right','rush','bank'])data[k]=Math.min(data.hits,data[k]);
  return data;
}
export function features(data){
  const n=data.hits;
  return {count:n,bias:(data.right-data.left)/(n+2),rush:(data.rush+1)/(n+2),bank:(data.bank+1)/(n+3)};
}
// Mirror across the cushions to predict a puck with any number of bounces.
export function reflect(x){
  const d=WIDTH-P;
  return d-Math.abs(((x+d)%(4*d)+4*d)%(4*d)-2*d);
}
export function match({mode='duel',level=1,history={},target=5,seed=87}={}){
  if(!Object.hasOwn(modes,mode))throw Error('mode');
  const pair=mode==='team';
  const pads=Array.from({length:pair?4:2},(_,i)=>{
    const side=i%2?-1:1,front=i>1;
    const lo=pair?(front?R:2.43):R,hi=pair&&front?2.25:END-R;
    return {x:0,z:side*(front?1.65:3.54),side,lo,hi,front,u:0,v:0,tx:0,tz:0,think:0};
  });
  return {pads,puck:{x:0,z:0,u:0,v:0},score:[0,0],t:0,elapsed:0,timer:0,seed,level:clamp(level,0,2),
    mode,style:mode==='echo'?'echo':'adaptive',stats:sample(),history:profile(history),personal:profile(history),
    serve:-1,phase:'ready',target,hits:0,longest:0,touches:[0,0],wall:false,last:-1,bounce:0,idle:0,events:[]};
}
function random(g){
  g.seed=(Math.imul(1664525,g.seed)+1013904223)>>>0;
  return g.seed/4294967296;
}
export function move(p,x,z){
  if(!Number.isFinite(x+z))return;
  p.tx=clamp(x,-WIDTH+R,WIDTH-R);p.tz=p.side*clamp(z*p.side,p.lo,p.hi);
}
export function serve(g){
  if(g.phase==='over')return;
  for(const p of g.pads){
    p.x=p.tx=p.u=p.v=p.think=0;
    p.z=p.tz=p.side*(p.front?1.65:3.54);
  }
  Object.assign(g.puck,{x:0,z:0,u:0,v:0});
  g.idle=g.hits=0;g.bounce=-g.elapsed-1;g.last=-1;g.phase='serve';g.timer=1.15;g.wall=false;
}
function decide(g,p){
  const b=g.puck,s=p.side,d=g.level;
  const human=p.side>0,style=human?(p.front?'attack':'guard'):g.style;
  const f=features(style==='echo'?g.history:g.personal);
  const t=style==='attack'?.94:style==='guard'?.12:style==='echo'?f.rush:.55;
  const margin=[.7,.41,.19][d]+Math.min(.72,g.hits*.065);
  p.think=([.18,.115,.07][d])*(.82+random(g)*.44);
  const line=clamp(3.96-t*1.32,p.lo+.12,p.hi-.1);
  const dist=line-b.z*s;
  const incoming=b.v*s>.06;
  const eta=incoming?clamp(dist/(s*b.v),0,.95):0;
  const aim=reflect(b.x+b.u*eta);
  const hazard=clamp(b.z*s+.55,p.lo,p.hi);
  const active=(b.z*s>p.lo-.85&&b.z*s<p.hi+.4);
  const chase=active&&(Math.abs(b.v)<1.8||g.idle>.47||b.z*s>line||eta<.17&&incoming);
  const dir=style==='echo'&&f.count?clamp((1+f.bias)*.5,.1,.9):.5;
  let goalX=random(g)<dir?.86:-.86;
  if(style==='bank'||(style==='echo'&&random(g)<f.bank))goalX*=5.9;
  const anticipate=style==='adaptive'?f.bias*.88:0;
  const tilt=clamp((goalX-b.x)/Math.max(1,END+b.z*s),-.72,.72);
  // Keep one aiming error per approaching shot. White noise at every step averages out.
  if(p.aimAt!==g.bounce){
    p.aimAt=g.bounce;
    p.miss=(random(g)*2-1)*margin;
  }
  const error=p.miss+(style==='adaptive'&&incoming&&eta>.17?anticipate*.43:0);
  let x,z;
  if(chase){
    x=reflect(b.x+b.u*.048)-tilt*.64;
    z=hazard-.66;
    // Move behind a puck that slipped past the keeper before pushing it back.
    if(b.z*s>p.z*s+.14){z=p.hi;x=b.x+Math.sign(-b.x||1)*.83}
  }else if(incoming&&dist>=0){
    const prediction=style==='adaptive'&&g.guard?.at===g.bounce&&g.elapsed-g.guard.elapsed<.23?g.guard.x:aim;
    x=prediction*.65+aim*.35-.39*tilt;z=line;
  }else{
    x=b.x*.33+anticipate;z=line+.35;
  }
  move(p,x+error,s*z);
}
function advance(g){
  for(const [i,p] of g.pads.entries()){
    const ai=i!==0||g.mode==='watch';
    if(ai&&(p.think-=STEP)<=0)decide(g,p);
    const max=ai?[5.1,7.15,9.1][g.level]:13;
    const dx=p.tx-p.x,dz=p.tz-p.z;
    const f=Math.min(24,max/(Math.hypot(dx,dz)||1));
    p.u=dx*f;p.v=dz*f;p.x+=p.u*STEP;p.z+=p.v*STEP;
  }
  // In doubles one mallet stays forward and the other in goal.
  for(let i=2;i<g.pads.length;i++){
    const a=g.pads[i-2],b=g.pads[i],dx=a.x-b.x;
    if(Math.abs(dx)<2*R){
      const gap=Math.sqrt(4*R*R-dx*dx);
      if((a.z-b.z)*a.side<gap)b.z=a.z-gap*a.side;
    }
  }
}
function contact(g,p,i){
  const b=g.puck,dx=b.x-p.x,dz=b.z-p.z,l=Math.hypot(dx,dz);
  if(l>=R+P)return;
  const x=l?dx/l:0,z=l?dz/l:-p.side;
  b.x=p.x+x*(P+R+.001);b.z=p.z+z*(P+R+.001);
  // A disk wedged between the striker and rail slides along that rail.
  if(Math.abs(b.z)>END-P&&Math.abs(b.x)>GOAL-P*.6){
    b.u=-Math.sign(b.x)*Math.max(3.5,Math.abs(b.u));b.x-=Math.sign(b.x)*.032;
  }
  if(Math.abs(b.x)>WIDTH-P){b.v=-p.side*Math.max(3.5,Math.abs(b.v));b.z-=p.side*.032}
  const toward=(b.u-p.u)*x+(b.v-p.v)*z;
  if(toward>=-.03)return;
  const impulse=-1.84*toward+.48;
  b.u+=impulse*x;b.v+=impulse*z;
  const speed=Math.hypot(b.u,b.v)||1;
  const f=clamp(speed,3.65,13.4)/speed;
  b.u*=f;b.v*=f;
  if(g.last===i&&g.elapsed-g.bounce<.18)return;
  g.bounce=g.elapsed;g.last=i;g.wall=false;g.hits++;g.touches[i%2]++;
  g.longest=Math.max(g.hits,g.longest);
  if(i===0&&g.mode!=='watch'){
    for(const m of [g.stats,g.personal]){
      m.hits++;if(b.u>.3)m.right++;else if(b.u<-.3)m.left++;
      if(p.z<2.9)m.rush++;
    }
  }
  g.events.push({type:'hit',i,x:b.x,z:b.z,hits:g.hits});
}
function bounds(g){
  const b=g.puck;
  if(Math.abs(b.x)>WIDTH-P){
    b.x=Math.sign(b.x)*(WIDTH-P);
    if(b.u*b.x>0){
      b.u*=-.977;
      if(!g.wall&&g.last===0&&g.mode!=='watch'){g.stats.bank++;g.personal.bank++}
      g.wall=true;
      g.events.push({type:'wall',x:b.x,z:b.z});
    }
  }
  if(Math.abs(b.z)>END-P){
    if(Math.abs(b.x)<=GOAL-P*.6){
      if(Math.abs(b.z)<END+.03)return;
      const winner=b.z<0?0:1;g.score[winner]++;
      const bank=g.wall&&g.last>=0&&g.last%2===winner;
      if(!winner&&g.last===0&&g.mode!=='watch'){g.stats.goals++;g.personal.goals++}
      g.phase=g.score[winner]>=g.target?'over':'point';
      g.timer=1.8;g.serve=winner?1:-1;
      g.events.push({type:'goal',winner,bank,over:g.phase==='over',x:b.x,z:b.z});
    }else{
      b.z=Math.sign(b.z)*(END-P);b.v=-Math.sign(b.z)*Math.abs(b.v)*.96;
    }
  }
}
export function tick(g){
  if(g.phase==='ready'||g.phase==='over')return;
  if(g.phase==='point'){if((g.timer-=STEP)<=0)serve(g);return}
  g.elapsed+=STEP;
  if(g.phase==='serve'){
    if((g.timer-=STEP)>0){advance(g);return}
    g.phase='running';g.puck.v=4.45*g.serve;g.puck.u=(random(g)-.5)*3.9;
    g.events.push({type:'serve'});
  }
  g.t+=STEP;
  advance(g);
  const b=g.puck;
  b.x+=b.u*STEP;b.z+=b.v*STEP;
  b.u*=.99955;b.v*=.99955;
  for(const [i,p] of g.pads.entries())contact(g,p,i);
  bounds(g);
  // Resolve flat cross-rink loops and pucks resting under the side walls.
  if(Math.abs(b.v)<.75||Math.hypot(b.u,b.v)<2.2)g.idle+=STEP;
  else g.idle=0;
  if(g.idle>1){b.v=b.z>=0?-3:3;b.u=clamp(b.u,-5,5)-b.x*.6;g.idle=0}
}
export const snapshot=g=>[g.puck.x,g.puck.z,...g.pads.flatMap(p=>[p.x,p.z])];
export function stats(g){
  const {hits,left,right,rush,bank}=g.stats;
  return {score:[...g.score],mode:g.mode,hits,left,right,rush,bank,longest:g.longest};
}
export function advice(g){
  const f=features(g.personal);
  if(g.mode==='team')return 'doubles';
  if(g.mode==='watch')return 'vs';
  if(g.mode==='echo'&&g.history.hits)return 'echoMatch';
  if(f.count>=4&&Math.abs(f.bias)>.28)return f.bias>0?'rightWing':'leftWing';
  return 'arena';
}
