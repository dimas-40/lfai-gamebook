import * as T from 'three';
import {Fn,instancedArray,instanceIndex,uniform,float,vec3,vec4,uv,smoothstep,mix,hash,sin,cos} from 'three/tsl';
import {studio} from '../assets/ghost/mark.js';
import {lightPool,group} from '../assets/ghost/objects.js';
import {enamel,colors} from './ice.js';
import {GOAL,WIDTH,END} from './rink.js';

// One dispatch emits the sparks into the same storage buffer used for drawing.
function spray(scene){
  const n=576,buffer=instancedArray(new Float32Array(4*n),'vec4'),at=uniform(new T.Vector3()),age=uniform(1),power=uniform(0);
  const kernel=Fn(()=>{
    const i=instanceIndex,a=hash(i).mul(6.28318),j=hash(i.add(9921)),k=hash(i.add(716));
    const r=age.mul(j.add(.18)).mul(power).mul(4.3);
    const y=age.mul(float(1).sub(age)).mul(k).mul(3.4).add(.07);
    buffer.element(i).assign(vec4(at.add(vec3(cos(a).mul(r),y,sin(a).mul(r))),float(1).sub(age).mul(k)));
  })().compute(n);
  const f=buffer.toAttribute(),m=new T.SpriteNodeMaterial({blending:T.AdditiveBlending,transparent:true,depthWrite:false});
  m.positionNode=f.xyz;m.scaleNode=f.w.mul(.064).add(.012);
  m.colorNode=mix(vec3(.13,.78,.73),vec3(1,.75,.38),f.w);
  m.opacityNode=float(1).sub(smoothstep(.04,.49,uv().sub(.5).length())).mul(f.w);
  const dust=new T.Sprite(m);dust.count=n;dust.frustumCulled=false;scene.add(dust);
  return {burst(x,z,s){at.value.set(x,0,z);power.value=s;age.value=0},
    update(renderer,dt){age.value=Math.min(1,age.value+dt*1.7);dust.visible=age.value<1;if(dust.visible)renderer.compute(kernel)}};
}
export async function glacier(node,fallback){
  const renderer=new T.WebGPURenderer({alpha:true,antialias:true,forceWebGL:new URLSearchParams(location.search).has('gl')});
  await renderer.init();
  const gpu=!!renderer.backend.isWebGPUBackend;
  renderer.setClearColor(0x000000,0);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.5,50);
  const motion=!matchMedia('(prefers-reduced-motion:reduce)').matches;
  const spark=gpu&&motion?spray(scene):null;
  const glow=lightPool();
  scene.environment=studio();scene.environmentIntensity=.82;
  scene.add(new T.HemisphereLight(0xd4faff,0x586686,1.1));
  for(const [x,z,c] of [[-3,4,0xffedc5],[3,-4,0xebf6ff]]){
    const l=new T.DirectionalLight(c,2.15);l.position.set(x,4,z);scene.add(l);
  }
  const metal=(color,roughness=.25,metalness=.73)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const plain=color=>new T.MeshBasicMaterial({color});
  const black=metal(0x192129,.3),gold=metal(0xe0b072),silver=metal(0xaabac3);
  const unit=new T.BoxGeometry();
  function put(parent,geo,mat,x=0,y=0,z=0){
    const mesh=new T.Mesh(geo,mat);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function box(m,x,y,z,w,h,d){const obj=put(scene,unit,m,x,y,z);obj.scale.set(w,h,d);return obj}
  const ink=new T.CanvasTexture(enamel());ink.colorSpace=T.SRGBColorSpace;ink.anisotropy=4;
  put(scene,new T.PlaneGeometry(6,9.2),new T.MeshBasicMaterial({map:ink})).rotation.x=-Math.PI/2;
  box(black,0,-.225,0,6.38,.42,9.68);
  box(gold,0,-.31,0,6.42,.028,9.7);
  // Polished rails, illuminated goal slots and independent side markers.
  for(const side of [-1,1]){
    const tone=colors[side>0?0:1],lamp=plain(tone);
    const z=side*END;
    box(black,side*3.116,.03,0,.235,.28,9.6);
    box(silver,side*3.18,.165,0,.027,.04,9.4);
    box(gold,side*3.065,.165,0,.036,.04,9.48);
    box(black,0,-.03,z*1.047,GOAL*2,.08,.4);
    box(lamp,0,.011,z*1.014,GOAL*2,.03,.084);
    glow(scene,0,.01,z,4.8,1.05,tone,.53);
    for(const half of [-1,1]){
      const center=half*(WIDTH+GOAL)/2;
      box(black,center,.045,z*1.026,WIDTH-GOAL,.28,.24);
      box(gold,center,.18,z*1.026,WIDTH-GOAL,.035,.08);
      box(lamp,half*GOAL,.13,z,.066,.25,.26);
      box(lamp,half*3.01,.146,z*.52,.041,.05,4.29);
      glow(scene,half*3,.16,z*.5,.51,6,tone,.28);
      glow(scene,half*GOAL,.21,z,.61,.68,tone,.8);
    }
  }
  const objects=[];
  for(let i=-1;i<4;i++){
    const root=group(scene),tone=i<0?'#ffed98':colors[i];
    const rim=plain(tone),coat=metal(tone,.19,.39);
    const lathe=(shape,mat)=>put(root,new T.LatheGeometry(shape.map(([x,y])=>new T.Vector2(x,y)),56),mat);
    glow(root,.025,.009,.03,i<0?.85:1.41,i<0?.85:1.42,0x000000,.93,true);
    if(i<0){
      lathe([[.21,.014],[.235,.041],[.235,.132],[.21,.16],[0,.16]],black);
      lathe([[.236,.051],[.236,.097]],rim);
      lathe([[.207,.16],[.181,.17],[0,.17]],gold);
      lathe([[.133,.17],[0,.18]],rim);
      glow(root,0,.2,0,.77,.78,tone,.48);
    }else{
      lathe([[.426,.015],[.47,.053],[.47,.14],[.435,.188],[.31,.209],[0,.209]],black);
      lathe([[.472,.066],[.472,.116]],rim);
      lathe([[.441,.186],[.408,.207],[.35,.217],[.311,.218]],coat);
      lathe([[.384,.217],[.359,.22]],rim);
      lathe([[.292,.215],[.264,.237],[.185,.274],[.161,.373],[.184,.425],[.24,.469],[.23,.538],[.18,.572],[0,.581]],coat);
      lathe([[.24,.47],[.245,.487],[.243,.499]],silver);
      lathe([[.167,.575],[.13,.584],[0,.587]],black);
      lathe([[.091,.586],[0,.592]],rim);
      glow(root,0,.14,0,1.5,1.45,tone,.24);
    }
    objects.push(root);
  }
  const trail=Array.from({length:11},(_,i)=>glow(scene,0,.12,0,.38-i*.025,.38-i*.025,0xffdb72,.42-i*.036));
  const pulse=glow(scene,0,.32,0,1,1,0xffdb72,0);
  let last=0,energy=0,disposed=false;
  const resize=()=>{
    const w=node.clientWidth,h=node.clientHeight;if(!w||!h||disposed)return;
    renderer.setPixelRatio(Math.min(devicePixelRatio,2,Math.sqrt(900000/w/h)));
    renderer.setSize(w,h,false);
    camera.aspect=w/h;
    camera.position.set(0,18,5.7);camera.lookAt(0,0,.26);
    camera.fov=2*Math.atan(Math.max(5.14,3.56/camera.aspect)/camera.position.length())*180/Math.PI;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
  };
  resize();
  const obs=new ResizeObserver(resize);obs.observe(node);
  const cast=new T.Raycaster(),plane=new T.Plane(new T.Vector3(0,1,0),0),v=new T.Vector3();
  function lost(){if(disposed)return;disposed=true;obs.disconnect();fallback()}
  renderer.onDeviceLost=lost;
  renderer.domElement.addEventListener('webglcontextlost',lost,{once:true});
  await renderer.compileAsync(scene,camera);
  if(disposed)throw Error('device lost');
  node.dataset.backend=gpu?'WebGPU':'WebGL2';
  node.replaceChildren(renderer.domElement);
  return {
    device:gpu?renderer.backend.device:null,
    point(x,y){
      cast.setFromCamera({x:x*2-1,y:1-y*2},camera);cast.ray.intersectPlane(plane,v);
      return [v.x,v.z];
    },
    hit(e){
      if(!motion)return;
      const n=e.type==='goal'?1:e.type==='hit'?.36:.14;
      pulse.position.set(e.x,.25,e.z);energy=n;
      spark?.burst(e.x,e.z,n);
    },
    draw(points,now){
      if(disposed)return;
      const dt=Math.min(.08,(now-last)/1000);last=now;
      for(let i=0;i<objects.length;i++){
        const o=objects[i];o.visible=i*2<points.length;
        if(o.visible)o.position.set(points[i*2],0,points[i*2+1]);
      }
      for(let i=trail.length-1;i>=0;i--){
        trail[i].visible=motion;
        const ref=i?trail[i-1].position:objects[0].position;
        trail[i].position.set(ref.x,.075,ref.z);
      }
      energy=Math.max(0,energy-2.4*dt);
      pulse.material.opacity=energy;pulse.scale.setScalar(1+4*energy);
      spark?.update(renderer,dt);
      renderer.render(scene,camera);
    }
  };
}
