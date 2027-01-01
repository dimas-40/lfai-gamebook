import * as T from 'three/webgpu';
import {studio} from '../../assets/ghost/mark.js';

function surface(color,roughness=.35,metalness=0,map=null){
  return new T.MeshStandardMaterial({color,roughness,metalness,map});
}
function ink(w,h,paint){
  const c=document.createElement('canvas');
  c.width=w;c.height=h;
  paint(c.getContext('2d'),w,h);
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}
function put(parent,geometry,mat,x=0,y=0,z=0){
  const item=new T.Mesh(geometry,mat);
  parent.add(item);item.position.set(x,y,z);
  return item;
}
const box=(p,m,x,y,z,w,h,d)=>put(p,new T.BoxGeometry(w,h,d),m,x,y,z);
function turned(p,m,profile){
  return put(p,new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),96),m);
}
function ring(p,m,r,y,t=.012){
  put(p,new T.TorusGeometry(r,t,10,96),m,0,y).rotation.x=Math.PI/2;
}
function drink(latte,gold){
  const p=new T.Group();
  const china=surface(0xffefd5,.19),glaze=surface(0x094e47,.17);
  turned(p,glaze,[[0,0],[.62,0],[1,.09],[1.15,.17],[1.15,.21],[1.06,.19],[.7,.105],[0,.105]]);
  ring(p,gold,1.145,.205);
  ring(p,gold,.705,.112,.008);
  if(latte){
    const glass=surface(0xe0ffff,.13,.18);
    glass.transparent=true;glass.opacity=.18;glass.side=T.DoubleSide;
    turned(p,glass,[[.375,.11],[.405,.14],[.5,1.64],[.49,1.66],[.471,1.64],[.378,.19]]);
    const layers=[[.15,.49,0xeed0a1],[.49,.85,0xe0b17f],[.85,1.15,0xcc905d],[1.15,1.38,0x93522f],[1.38,1.47,0x6e3218]];
    for(const [lo,hi,c] of layers)put(p,new T.CylinderGeometry(.365+hi*.063,.365+lo*.063,hi-lo,64),surface(c,.27),0,(lo+hi)/2);
    const ice=surface(0xffedcb,.19);
    ice.transparent=true;ice.opacity=.68;
    for(let i=0;i<5;i++){
      const theta=2*Math.PI*i/5;
      box(p,ice,Math.cos(theta)*.255,1.46,Math.sin(theta)*.255,.226,.21,.236).rotation.set(.35,theta,.26);
    }
    ring(p,china,.399,.135,.02);ring(p,china,.486,1.646,.012);
    put(p,new T.CylinderGeometry(.031,.031,.83,24),glaze,-.19,1.71,0).rotation.z=.32;
    p.scale.setScalar(.86);
  }else{
    turned(p,china,[[0,.11],[.43,.11],[.455,.18],[.51,.215],[.625,.325],[.694,.51],[.723,.7],[.75,1.16],[.765,1.205],[.75,1.225],[.713,1.216],[.69,1.125],[.663,.72],[.61,.48],[.46,.32],[0,.32]]);
    ring(p,gold,.756,1.208,.014);ring(p,gold,.745,1.106,.008);
    ring(p,gold,.455,.184,.013);
    const handle=new T.CatmullRomCurve3([[.68,1.015],[.975,1.09],[1.135,.95],[1.11,.669],[.91,.476],[.627,.409]].map(v=>new T.Vector3(...v)));
    put(p,new T.TubeGeometry(handle,48,.074,14,false),china);
    put(p,new T.CylinderGeometry(.698,.675,.245,96),surface(0x662507,.115,.11),0,.973);
    ring(p,surface(0xbd702c,.22),.692,1.09,.014);
    // Small gilt lozenges fired into the body.
    for(let i=0;i<32;i++){
      const t=2*Math.PI*i/32;
      const loz=put(p,new T.OctahedronGeometry(.026),gold,.728*Math.sin(t),.978,.728*Math.cos(t));
      loz.scale.y=1.75;
    }
  }
  return p;
}
function volume(gold){
  const p=new T.Group(),leather=surface(0x6d1424,.55);
  const cover=ink(640,880,c=>{
    const g=c.createLinearGradient(0,0,640,680);
    g.addColorStop(0,'#3d0c15');g.addColorStop(.45,'#ac2835');g.addColorStop(1,'#3a0a15');
    c.fillStyle=g;c.fillRect(0,0,640,880);
    c.strokeStyle=c.fillStyle='#ffdc96';c.lineWidth=4;
    c.strokeRect(28,28,584,824);c.strokeRect(39,39,562,802);
    c.textAlign='center';c.font='30px Georgia';c.fillText('D T S L I B    /    02',320,118);
    c.font='108px Georgia';c.fillText('TANGO',320,264);
    c.font='italic 39px Georgia';c.fillText('The First Step',320,780);
    c.translate(320,495);c.lineWidth=3;
    for(let i=0;i<36;i++){
      c.rotate(Math.PI/18);c.beginPath();c.ellipse(0,63,72,146,0,0,Math.PI*2);c.stroke();
    }
  });
  box(p,surface(0xe7c89e,.9),.01,0,0,1.36,1.88,.205);
  for(const z of [-.12,.12])box(p,leather,0,0,z,1.44,1.98,.044);
  put(p,new T.PlaneGeometry(1.34,1.954),surface(0xffffff,.57,0,cover),.04,0,.144);
  put(p,new T.CylinderGeometry(.143,.143,1.984,32),leather,-.68);
  for(const y of [-.84,-.768,.768,.84])put(p,new T.CylinderGeometry(.147,.147,.025,32),gold,-.68,y);
  box(p,gold,.33,.938,0,.31,.415,.018).rotation.z=-.09;
  p.rotation.set(-.04,.29,-.16);
  return p;
}
function pass(platform,missed){
  const p=new T.Group();
  const ticket=ink(1080,510,(c,w,h)=>{
    const color=missed?'#8f3421':'#0d4645';
    c.fillStyle='#ffedc9';c.fillRect(0,0,w,h);
    c.fillStyle=color;c.fillRect(0,0,w,82);
    c.fillStyle='#fff3d0';c.font='bold 34px sans-serif';
    c.fillText('NIGHT EXPRESS     /     SINGLE',40,54);
    c.fillText(missed?'MISSED':'RAIL',846,54);
    c.fillStyle=color;c.font='bold 126px Georgia';c.fillText('London',36,236);
    c.font='bold 32px sans-serif';c.fillText('DEPARTURE',42,306);c.fillText('PLATFORM',430,306);
    c.font='bold 105px monospace';c.fillText('21:00',28,420);c.fillText(platform,422,420);
    c.setLineDash([12,12]);c.strokeStyle=color;c.lineWidth=4;
    c.beginPath();c.moveTo(760,84);c.lineTo(760,h);c.stroke();
    for(let i=0;i<30;i++)c.fillRect(810+7.2*i,130,1+i*11%5,261);
    c.font='29px monospace';c.fillText('GBK-01-2148',820,446);
    c.fillRect(0,h-18,w,18);
  });
  const card=surface(0xffe0aa,.9);
  box(p,card,0,0,0,2.75,1.3,.045);
  put(p,new T.PlaneGeometry(2.75,1.3),surface(0xffffff,.84,0,ticket),0,0,.024);
  p.rotation.set(-.185,-.255,.103);
  return p;
}

export async function mount(host,paused){
  const renderer=new T.WebGPURenderer({antialias:true,alpha:true});
  await renderer.init();
  renderer.setClearColor(0,0);
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.025;
  renderer.setPixelRatio(Math.min(2,devicePixelRatio));
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-2,2,2,-2,.1,30);
  scene.environment=studio();scene.environmentIntensity=.59;
  const gold=surface(0xefbb61,.24,.91);
  const key=new T.DirectionalLight(0xffdeab,2.35);
  key.position.set(-1,3,3);scene.add(key);
  const rim=new T.DirectionalLight(0x97ebff,1.7);
  rim.position.set(2,2,-2);scene.add(rim);
  camera.position.set(0,2.3,6);camera.lookAt(0,0,0);
  const shade=ink(256,256,c=>{
    const g=c.createRadialGradient(128,128,29,128,128,125);
    g.addColorStop(0,'rgba(10,2,1,.96)');g.addColorStop(.57,'rgba(12,6,2,.68)');g.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  const shadow=put(scene,new T.PlaneGeometry(3.25,3),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,-.8);
  shadow.rotation.x=-Math.PI/2;
  const pivot=new T.Group();scene.add(pivot);
  const cache=new Map();
  let visible=true,last=0,frame,angle=0,offset=0,target=0,current='';
  function render(){
    const cup=current==='tea'||current==='latte';
    pivot.rotation.y=(cup?-.22:0)+Math.sin(angle)*.14+offset;
    pivot.position.y=cup?-.775:(current==='book' ? .02 : -.03)+Math.sin(angle*1.5)*.052;
    shadow.scale.setScalar(cup?1:.79);
    renderer.render(scene,camera);
  }
  function tick(t){
    if(t-last>40){
      angle+=Math.min(100,t-last)*.0007;last=t;
      offset+=(target-offset)*.1;render();
    }
    frame=requestAnimationFrame(tick);
  }
  function run(){
    cancelAnimationFrame(frame);
    if(document.hidden||!visible)return;
    render();if(!paused)frame=requestAnimationFrame(tick);
  }
  function fit(){
    const w=Math.max(host.clientWidth,1),h=Math.max(host.clientHeight,1);
    renderer.setSize(w,h,false);
    const ratio=w/h,span=Math.max(1.63,1.88/ratio);
    camera.left=-span*ratio;camera.right=span*ratio;camera.top=span;camera.bottom=-span;
    camera.updateProjectionMatrix();run();
  }
  function change({step,latte,ending}){
    const id=step<2?(latte?'latte':'tea'):step===2?'book':step===3?'06':ending==='rain'?'missed':'09';
    if(id===current)return;
    current=id;
    if(!cache.has(id))cache.set(id,step<2?drink(latte,gold):step===2?volume(gold):pass(step===3?'06':'09',id==='missed'));
    pivot.clear();pivot.add(cache.get(id));
    host.dataset.prop=id;run();
  }
  host.dataset.engine=renderer.backend.isWebGPUBackend?'WebGPU':'WebGL2';
  host.replaceChildren(renderer.domElement);fit();
  new ResizeObserver(fit).observe(host);
  new IntersectionObserver(([e])=>{visible=e.isIntersecting;run()}).observe(host);
  document.addEventListener('visibilitychange',run);
  const set=host.closest('#set');
  set.addEventListener('pointermove',e=>{
    const b=set.getBoundingClientRect();target=((e.clientX-b.left)/b.width-.5)*.6;
  },{passive:true});
  set.addEventListener('pointerleave',()=>target=0);
  return {change,pause(value){paused=value;run()}};
}
