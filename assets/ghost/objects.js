import * as T from 'three';

export const pi = Math.PI;
export const group = parent => { const g = new T.Group(); parent.add(g); return g; };
function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geo,mat);
  obj.position.set(x,y,z);
  parent.add(obj);
  return obj;
}
const sphere = new T.SphereGeometry(1,40,24);
function orb(parent, mat, x,y,z, w,h=w,d=w) {
  const obj=mesh(parent,sphere,mat,x,y,z);
  obj.scale.set(w,h,d);
  return obj;
}
const surface = (color,roughness=.4,metalness=0) => new T.MeshStandardMaterial({color,roughness,metalness});
const basic = color => new T.MeshBasicMaterial({color});
const brass = surface(0xf6bf68,.24,.58), onyx = surface(0x091924,.2,.25), cream=surface(0xfff7df,.29);

brass.emissive.setRGB(.12,.04,.005);
function ring(parent,mat,r,tube,x=0,y=0,z=0) {
  return mesh(parent,new T.TorusGeometry(r,tube,10,110),mat,x,y,z);
}
export function lightPool(parent) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=128;
  const ink=canvas.getContext('2d'), g=ink.createRadialGradient(64,64,0,64,64,64);
  for(const [i,a] of [[0,1],[.22,.78],[.62,.15],[1,0]])g.addColorStop(i,'rgba(255,255,255,'+a+')');
  ink.fillStyle=g;ink.fillRect(0,0,128,128);
  const tex=new T.CanvasTexture(canvas);
  return (host,x,y,z,w,h,color,opacity,shadow=false)=>{
    const mat = {map:tex,color,opacity,transparent:true,depthWrite:false,blending:shadow?T.NormalBlending:T.AdditiveBlending};
    const o = shadow?mesh(host,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial(mat)):new T.Sprite(new T.SpriteMaterial(mat));
    if (shadow) o.rotation.x=-pi/2;
    else {host.add(o);o.scale.set(w,h,1);}
    o.position.set(x,y,z);
    return o;
  };
}

export function star(parent,x,y,z,size) {
  const path = new T.Shape();
  path.moveTo(0,1);
  path.quadraticCurveTo(.08,.1,.74,0);path.quadraticCurveTo(.08,-.1,0,-1);
  path.quadraticCurveTo(-.08,-.1,-.74,0);path.quadraticCurveTo(-.08,.1,0,1);
  const geo=new T.ExtrudeGeometry(path,{depth:.075,bevelSize:.04,bevelThickness:.08,bevelSegments:3});
  const o=mesh(parent,geo,brass,x,y,z);
  o.scale.setScalar(size);
  return o;
}
function plinth(group, size, depth, y, mat) {
  const r=.066, a=size/2;
  const shape=new T.Shape();
  shape.moveTo(-a+r,-a);
  for(let i=0;i<4;i++){
    const b=i*pi/2, x=i===0||i===3?a-r:r-a, z=i<2?r-a:a-r;
    shape.absarc(x,z,r,b-pi/2,b,false);
  }
  const geo=new T.ExtrudeGeometry(shape,{bevelEnabled:true,bevelSize:.025,bevelThickness:.02,bevelSegments:3,depth});
  mesh(group,geo,mat,0,y,0).rotation.x=-pi/2;
}
export function board(parent,glow) {
  const table=group(parent);
  plinth(table,3.3,.16,-.245,surface(0x193533,.24,.2));
  plinth(table,3.31,.022,-.1,brass);
  const c=document.createElement('canvas'); c.width=c.height=768;
  const ctx=c.getContext('2d');
  const g=ctx.createRadialGradient(360,380,10,384,384,506);
  g.addColorStop(0,'#4d9986');g.addColorStop(.55,'#21645c');g.addColorStop(1,'#092d2c');
  ctx.fillStyle=g;ctx.fillRect(0,0,768,768);
  ctx.strokeStyle='#ecc982';ctx.lineWidth=2.1;
  for(let j=0;j<19;j++){
    const v=42+38*j;
    ctx.beginPath();ctx.moveTo(42,v);ctx.lineTo(726,v);ctx.moveTo(v,42);ctx.lineTo(v,726);ctx.stroke();
  }
  ctx.lineWidth=3;ctx.strokeRect(19,19,730,730);
  for(const [x,y] of [3,9,15].flatMap(x=>[3,9,15].map(y=>[x,y]))){
    ctx.beginPath();ctx.arc(42+38*x,42+38*y,5,0,2*pi);ctx.fillStyle='#efd599';ctx.fill();
  }
  const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  const top=surface(0xffffff,.38,.12);top.map=tex;
  plinth(table,3.28,.03,-.055,surface(0x17443e));
  mesh(table,new T.PlaneGeometry(3.25,3.25),top).rotation.x=-pi/2;
  const step=3.25*38/768;
  let last;
  for(const [col,row,b] of [[15,3,1],[3,15,0],[15,15,1],[3,3,0],[15,9,1],[5,14,0],[16,13,1],[4,14,0]]){
    const x=(col-9)*step,z=(row-9)*step;
    glow(table,x,.006,z,.26,.26,0x000607,.92,true);
    last=orb(table,b?onyx:cream,x,.044,z,.079,.046,.079);
  }
  const hint=ring(table,basic(0x9dffda),.067,.009,-step*4,.016,step*6);
  hint.rotation.x=-pi/2;
  return {table,last,hint};
}

export function maths(parent) {
  const model=group(parent);
  const piece = (x,sign,mat) => {
    const p=group(model);p.position.x=x;
    const bar = new T.BoxGeometry(.72,.135,.18);
    mesh(p,bar,mat,0,sign==='='?.15:0);
    if(sign==='=')mesh(p,bar,mat,0,-.15);
    if(sign==='+')mesh(p,bar,mat).rotation.z=pi/2;
    if(sign==='÷')for(const y of [-.27,.27])orb(p,mat,0,y,0,.087);
    p.rotation.set(.09,x*-.19,x*.18);
  };
  piece(-1,'+',cream);piece(0,'=',brass);piece(1,'÷',cream);
  return model;
}
export function cafe(parent) {
  const model=group(parent);
  const ceramic=surface(0xedfbec,.21);
  mesh(model,new T.CylinderGeometry(.51,.39,.82,64),ceramic);
  ring(model,ceramic,.254,.066,.50,.05,0);
  ring(model,brass,.505,.024,0,.414,0).rotation.x=-pi/2;
  mesh(model,new T.CylinderGeometry(.475,.475,.01,64),surface(0x7d4528,.27),0,.422,0);
  orb(model,ceramic,0,-.41,0,.94,.09,.94);
  ring(model,brass,.87,.016,0,-.383,0).rotation.x=-pi/2;
  star(model,0,.02,.486,.168);
  return model;
}
