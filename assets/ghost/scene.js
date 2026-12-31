import * as T from 'three';
import {Fn, instancedArray, instanceIndex, uniform, float, vec3, vec4, uv, smoothstep, mix, hash, sin, cos} from 'three/tsl';
import {group, pi, star, lightPool, board, maths, cafe, arcade} from './objects.js';

import {enamel} from '../../arena/ice.js';
// WebGPU updates the orbital field in storage and renders from that same buffer.
// WebGL2 uses the CPU equivalent without a GPU readback.
function fireflies(scene,gpu) {
  const n=gpu?1792:420;
  const array=new Float32Array(4*n);
  const p=instancedArray(array,'vec4');
  const elapsed=uniform(0),burst=uniform(0);
  const update=Fn(()=>{
    const id=instanceIndex;
    const a=hash(id).mul(6.2832).add(elapsed.mul(hash(id.add(7)).mul(.12).add(.09)));
    const b=hash(id.add(1861)),d=hash(id.add(4711));
    const radius=b.mul(b).mul(2.25).add(1.38).add(burst.mul(.75));
    const y=sin(a).mul(radius).mul(.62).add(d.sub(.5).mul(b.mul(2.45).add(.21))).add(.40);
    const x=cos(a).mul(radius);
    const z=sin(a).mul(.73).add(d).sub(1.21);
    const pulse=sin(elapsed.mul(1.31).add(id.toFloat())).mul(.32).add(.68);
    p.element(id).assign(vec4(x.sub(y.mul(.34)),y.add(x.mul(.29)),z,pulse.mul(d).mul(d)));
  })().compute(n);
  const mat=new T.SpriteNodeMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false});
  const point=p.toAttribute();
  mat.positionNode=point.xyz;
  mat.scaleNode=point.w.mul(.055).add(.013);
  mat.colorNode=mix(vec3(.14,.85,.7),vec3(1,.69,.3),point.w);
  mat.opacityNode=float(1).sub(smoothstep(.03,.50,uv().sub(.5).length())).mul(point.w.mul(.93).add(.06));
  const dust=new T.Sprite(mat);dust.count=n;dust.frustumCulled=false;scene.add(dust);
  return (renderer,time,kick)=>{
    if(gpu){
      elapsed.value=time;burst.value=kick;
      renderer.compute(update);
    } else {
      for(let i=0;i<n;i++){
        const a=i*2.39996+time*(.09+i%8*.014),b=i%61/61,d=i%47/47;
        const r=1.38+b*b*2.25+kick*.75,x=Math.cos(a)*r;
        const y=Math.sin(a)*r*.62+.4+(d-.5)*(b*2.45+.21);
        array[i*4]=x-y*.34;array[i*4+1]=y+x*.29;
        array[i*4+2]=Math.sin(a)*.73+d-1.21;
        array[i*4+3]=d*d*(.68+.32*Math.sin(time*1.31+i));
      }
      p.value.needsUpdate=true;
    }
  };
}
export async function makeScene(host, key, paused) {
  const gl=new URLSearchParams(location.search).get('gl')==='1';
  const renderer=new T.WebGPURenderer({alpha:true,antialias:true,forceWebGL:gl});
  await renderer.init();
  const webgpu=!!renderer.backend.isWebGPUBackend;
  renderer.setClearColor(0x000000,0);
  renderer.domElement.setAttribute("aria-hidden","true");
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(33,1,.1,45);
  const canvas=renderer.domElement;
  camera.position.set(0,0,9.7);
  const glow=lightPool();
  const keyLight = new T.DirectionalLight(0xffefce,2.0);
  keyLight.position.set(-3,6,4);
  const rim = new T.DirectionalLight(0x83fff3,3.75);
  rim.position.set(4,2,-3);
  const fill = new T.DirectionalLight(0xc6dfff,1.16);
  fill.position.set(-3,1,-2);
  scene.add(keyLight,rim,fill,new T.HemisphereLight(0xfff6ea,0x52a6ae,1.38));
  glow(scene,0,.46,-2,6,5.2,0x23988a,.37);

  const props=group(scene);
  const {table,last,hint}=board(props,glow);
  const math=maths(props),english=cafe(props);
  const extra=arcade(props,enamel(),glow);
  const sets={go:table,math,lingoa:english,arena:extra.rink,singer:extra.mic,sketch:extra.sketch};
  const stars=[[-1.53,1.47,-.12,.19],[1.72,.89,.18,.165],[1.42,1.27,.15,.067],[-1.87,-.23,-.1,.091],[1.59,-.5,0,.078],[-1.13,1.81,0,.074]].map(([x,y,z,s])=>{
    glow(scene,x,y,z-.1,s*5,s*5,0xffc474,.28);
    return star(scene,x,y,z,s);
  });
  const orbit = group(scene);
  orbit.position.set(0,.28,-.12);
  orbit.rotation.set(1.17,0,.32,'ZXY');
  for (const [r,opacity] of [[2.13,.45],[2.22,.18]]) {
    const loop=new T.Mesh(new T.TorusGeometry(r,.004,5,180),new T.MeshBasicMaterial({color:0xefe4a7,transparent:true,opacity,depthWrite:false}));
    orbit.add(loop);
  }
  const mote = glow(orbit,2.13,0,0,.24,.24,0xffdda6,1);
  const step=fireflies(scene,webgpu);
  let anim=0,time=.32,then=0,kick=0,visible=true,rotation=0,yaw=0;

  const resize = () => {
    const w=host.clientWidth,h=host.clientHeight;
    if(!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,2,Math.sqrt(1540000/w/h)));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.fov=2*Math.atan(Math.max(5.56,5.78/camera.aspect)/19.4)*180/pi;
    camera.updateProjectionMatrix();
    request();
  };
  function draw(now) {
    anim=0;
    if (!visible || document.hidden) return;
    const dt=Math.min(.06,Math.max(0,(now-then)/1000));
    if (!paused && dt<.021) return request();
    then=now;
    if(!paused) {
      time+=dt;
      kick=Math.max(0,kick-dt*.82);
    }
    yaw+=(rotation-yaw)*(paused?1:1-Math.exp(-dt*11));
    const pop=Math.sin(kick*pi);
    stars.forEach((star,i)=>star.rotation.y=.66*Math.sin(time*(.73+i*.18)+i)+pop*3);
    orbit.rotation.z=.33+.05*Math.sin(time*.43);
    mote.position.set(Math.cos(time*.46)*2.13,Math.sin(time*.46)*2.13,0);
    extra.animate(time,yaw);
    table.position.y=-1.33;
    table.rotation.set(.36,-.33+.078*Math.sin(time*.64)+yaw*.22,0,'XYZ');
    last.position.y=.044+pop*.48;
    hint.scale.setScalar(.82+Math.sin(time*4)*.14);
    math.position.set(0,-1.42+.055*Math.sin(time*2),.4);
    math.rotation.y=.15*Math.sin(time)+yaw*.26;
    english.rotation.set(.32,-.08+.22*Math.sin(time)+yaw*.34,0);
    english.position.set(0,-1.5+.05*Math.sin(time*1.62),.4);
    props.scale.setScalar(1-.07*pop);
    step(renderer,time,pop);
    renderer.render(scene,camera);
    canvas.dataset.frames=String(renderer.info.frame);
    if(!paused) request();
  }
  function request(){
    if (!anim && visible && !document.hidden) anim=requestAnimationFrame(draw);
  }
  function select(next) {
    if(key!==next)kick=paused?0:1;
    key=next;
    for (const [k,model] of Object.entries(sets)) model.visible=k===key;
    rotation=0;
    request();
  }
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;request()}).observe(host);
  document.addEventListener('visibilitychange',request);
  resize(); select(key);
  await renderer.compileAsync(scene,camera);
  host.prepend(canvas);
  host.dataset.backend=webgpu?'WebGPU':'WebGL2';
  canvas.dataset.compute=webgpu?'gpu':'cpu';
  return {select,rotate:value=>{rotation=value;request()},wave:()=>{if(!paused)kick=1;request()},pause:value=>{paused=value;request()}};
}
