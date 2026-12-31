// Procedural enamel and etched markings, shared with the low power canvas renderer.
import {WIDTH,END,GOAL,P,R} from './rink.js';
export const colors=['#60ffda','#ff835d','#94dfff','#ffcc84'];
export function enamel(){
  const w=1050,h=1610,c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');
  const sheen=g.createLinearGradient(0,0,0,h);
  ['#341c26','#102533','#0c2932','#0c3639','#075151'].forEach((c,i)=>sheen.addColorStop(i/4,c));
  g.fillStyle=sheen;g.fillRect(0,0,w,h);
  function light(x,y,r,color){
    let q=g.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,color);q.addColorStop(1,'transparent');
    g.fillStyle=q;g.fillRect(x-r,y-r,r*2,r*2);
  }
  light(530,0,590,'#ff552b62');light(530,h,660,'#00ffc46e');
  light(50,640,870,'#77e2ff34');light(w,800,790,'#bcfdff26');
  for(let i=-1;i<2;i++){
    const a=g.createLinearGradient(0,500*i,780,500*i+380);
    for(const [n,color] of [[0,'#4afffd00'],[.45,'#aff6ff09'],[.46,'#aff6ff03'],[.9,'#4afffd00']])a.addColorStop(n,color);
    g.fillStyle=a;g.fillRect(0,0,w,h);
  }
  g.fillStyle='#001a2377';
  for(let i=5;i<w;i+=14)for(let j=3;j<h;j+=14)g.fillRect(i,j,2,2);
  g.translate(w/2,h/2);
  const circle=(x,y,r,color,t=2,a=0,b=2*Math.PI)=>{
    g.strokeStyle=color;g.lineWidth=t;g.beginPath();g.arc(x,y,r,a,b);g.stroke();
  };
  for(let end of [-1,1]){
    g.save();g.scale(1,end);let c=end==1?colors[0]:colors[1];
    g.strokeStyle=c+'50';g.lineWidth=3;g.strokeRect(-509,5,1018,784);
    for(let i=-24;i<=24;i++){
      g.fillStyle=c+'97';g.fillRect(i*19-1,779,2,i%6===0?-22:-8);
    }
    circle(0,805,280,c+'bb',4);circle(0,805,261,c+'66');
    g.setLineDash([11,14]);circle(0,805,337,c+'77');g.setLineDash([]);
    for(let side of [-1,1]){
      circle(294*side,410,88,c+'45');circle(294*side,410,7,c+'99',6);
      g.fillStyle=c+'90';g.fillRect(494*side-2,370,4,80);
      for(let j=0;j<10;j++)g.fillRect(500*side-2,45+j*24,4,9);
    }
    g.restore();
  }
  g.strokeStyle='#bdede39d';g.lineWidth=3;g.beginPath();g.moveTo(-522,0);g.lineTo(-184,0);g.moveTo(184,0);g.lineTo(522,0);g.stroke();
  const gold='#edcf91';
  circle(0,0,186,gold+'bd',3);circle(0,0,174,gold+'50');
  for(let i=0;i<72;i++){
    g.rotate(Math.PI/36);g.fillStyle=gold+'aa';g.fillRect(-1,150,2,i%9===0?21:7);
  }
  g.fillStyle=gold+'88';g.beginPath();
  for(let i=0;i<16;i++){
    let a=i*Math.PI/8,r=i%2?33:i%4?75:128;g.lineTo(r*Math.cos(a),r*Math.sin(a));
  }g.closePath();g.fill();
  g.fillStyle='#e2ebe872';g.textAlign='center';g.font='bold 23px sans-serif';
  g.fillText('G  H  O  S  T',0,257);
  return c;
}
export function flat(node){
  const surface=enamel(),canvas=document.createElement('canvas');
  canvas.width=816;canvas.height=1240;const pen=canvas.getContext('2d');
  node.replaceChildren(canvas);node.dataset.backend='Canvas';
  return {point:(x,y)=>[(x-.5)*6.8,(y-.5)*1240/120],hit(){},
    draw(points){
      pen.setTransform(120,0,0,120,408,620);pen.clearRect(-4,-6,8,12);
      pen.drawImage(surface,-WIDTH,-END,WIDTH*2,END*2);
      pen.lineWidth=.07;pen.strokeStyle='#b9cabb';pen.strokeRect(-WIDTH,-END,WIDTH*2,END*2);
      for(let i=0;i<2;i++){pen.fillStyle=colors[i];pen.fillRect(-GOAL,(i?-1:1)*END-.075,GOAL*2,.15)}
      for(let j=points.length-2;j>=0;j-=2){
        const r=j?R:P;
        pen.fillStyle=j?colors[j/2-1]:'#fff2ae';pen.strokeStyle='#041a27';
        for(let k=0;k<(j?2:1);k++){
          pen.beginPath();pen.arc(points[j],points[j+1],r*(1-.5*k),0,Math.PI*2);pen.fill();pen.stroke();
        }
      }
    }};
}
