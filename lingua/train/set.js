// A painted station beyond the counter. Keep the architecture cached between drops.
export function night(canvas){
 const ctx=canvas.getContext('2d'),back=document.createElement('canvas'),c=back.getContext('2d');
 let w=0,h=0,step=0,minutes=0,latte=false,end=null,visible=true,paused=true,solid=false,t=0,last=0,raf;
 let seed=42;
 const rand=()=>((seed=(seed*16807)%2147483647)/2147483647);
 const rain=Array.from({length:115},()=>[rand(),rand(),rand()]);
 function light(x,y,size,color){
   const g=c.createRadialGradient(x,y,0,x,y,size);
   g.addColorStop(0,color);g.addColorStop(1,'#f8943000');
   c.fillStyle=g;c.fillRect(x-size,y-size,size*2,size*2);
 }
 function rect(x,y,width,height,color){c.fillStyle=color;c.fillRect(x,y,width,height)}
 function line(x,y,u,v,color,size=1){
   c.lineWidth=size;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
 }
 function disk(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function paint(){
   seed=215;
   const sky=c.createLinearGradient(0,0,0,h);
   const rail=step>=3;
   sky.addColorStop(0,'#061b21');sky.addColorStop(.55,rail?'#5e929c':'#41656b');sky.addColorStop(.7,'#183b40');sky.addColorStop(1,'#062222');
   rect(0,0,w,h,sky);
   const horizon=h*.57,unit=Math.min(w,h);
   light(w*.55,h*.54,unit*.51,'#fce7be90');
   for(let i=0;i<30;i++){
     const height=(.01+rand()*.13)*h,x=i*w/30;
     rect(x,horizon-height,w*.04,height,'#173941a6');
     for(let j=0;j<4;j++)rect(x+rand()*w*.035,horizon-height*rand(),w*.005,h*.009,'#ffdf9191');
   }
   for(let i=0;i<8;i++){
     const x=w*(.55-.32*Math.pow(1.43,i-3)),r=w*(.1+.05*i);
     c.beginPath();c.moveTo(x-r,horizon);c.bezierCurveTo(x-r,horizon-r*1.52,x+r,horizon-r*1.52,x+r,horizon);
     c.lineWidth=1+i*1.4;c.strokeStyle='#09272c86';c.stroke();
   }
   const floor=c.createLinearGradient(0,horizon,0,h);floor.addColorStop(0,'#19454e');floor.addColorStop(1,'#07191a');
   rect(0,horizon,w,h,floor);
   for(let i=-9;i<12;i++)line(w*.56,horizon,i*w*.19,h,'#afc7b63d',1.4);
   for(let i=0;i<10;i++)line(0,horizon+i*i*h*.006,w,horizon+i*i*h*.006,'#01191d55');
   if(end!=='rain'){
     c.save();
     c.translate(w*.45,horizon);c.transform(1,-.09,0,1,0,0);
     const length=w*.62,height=unit*.22;
     c.beginPath();c.roundRect(0,-height,length,height,[height*.45,0,0,height*.25]);c.fillStyle='#103235';c.fill();
     rect(height*.09,-height*.69,length,height*.45,'#061f22');
     for(let i=0;i<14;i++){
       const x=height*.28+i*height*.49;
       rect(x,-height*.61,height*.39,height*.3,'#f1af58');
       rect(x,-height*.61,height*.39,height*.07,'#fbd598');
       light(x,-height*.45,height*.65,'#ffae4b4e');
       rect(x,height*.16,height*.26,height*(.1+rand()*.62),'#f5b37933');
     }
     rect(height*.045,-height*.15,length,height*.022,'#e7c287');
     c.restore();
   }
   for(let i=0;i<8;i++){
     const f=Math.pow(.68,i),x=w*(.52-.49*f),y=horizon+.08*h*f;
     const b=y-unit*.5*f;
     line(x,y,x,b,'#082025',10*f);line(x+3*f,y,x+3*f,b,'#647975',1);
     const beam=x+unit*.09*f;
     line(x,b,beam,b,'#062124',6*f);
     line(x,b+unit*.07*f,beam,b,'#062124',3*f);
     line(beam,b,beam,b+unit*.05*f,'#122724',2*f);
     for(let j=0;j<8;j++)rect(beam+rand()*15*f-8*f,y+rand()*h*.28*f,rand()*14*f+1,rand()*14,'#ffc07e39');
     light(beam,b+unit*.05*f,unit*.19*f,'#ffa33dab');
     disk(beam,b+unit*.05*f,unit*.013*f,'#fff0c9');
   }
   for(let i=0;i<80;i++){
     const x=rand()*w,y=h*(.41+rand()*.15);
     if(i%3===0)light(x,y,unit*.04,'#ffb66545');
     disk(x,y,rand()*unit*.005,'#fff5ad88');
   }
   if(!rail){
     for(const x of [w*.28,w*.78]){
       rect(x,0,unit*.022,h,'#091a19');rect(x+unit*.022,0,unit*.003,h,'#b0814e');
     }
     for(let i=0;i<3;i++){
       const x=w*(.22+.31*i),y=h*(.22+(i%2)*.091);
       line(x,0,x,y,'#281e10',2.5);light(x,y,unit*.3,'#feb440ab');
       disk(x,y,unit*.039,'#ffecac');disk(x,y,unit*.021,'#fff9cf');
       c.beginPath();c.arc(x,y,unit*.083,Math.PI,2*Math.PI);c.fillStyle='#152022';c.fill();
       rect(x-unit*.085,y,unit*.17,unit*.006,'#e8a650');
     }
     const wood=c.createLinearGradient(0,.69*h,0,h);
     wood.addColorStop(0,'#99562c');wood.addColorStop(.14,'#613d26');wood.addColorStop(.9,'#331d11');wood.addColorStop(1,'#1e2017');
     rect(0,h*.69,w,h*.31,wood);
     for(let i=0;i<440;i++){
       const y=h*(.69+rand()*.31),x=rand()*w;
       line(x,y,x+rand()*180,y+rand()*2,rand()<.5?'#e49c5329':'#0b090926',rand()*3);
     }
     light(w*.49,h*.78,w*.34,'#ffcd773f');
   }
   const grad=c.createLinearGradient(0,0,w,0);grad.addColorStop(0,'#0111169c');grad.addColorStop(.4,'#06151800');grad.addColorStop(1,'#010d1594');rect(0,0,w,h,grad);
 }
 function fallback(){
   const u=Math.min(h,w);
   ctx.save();ctx.translate(w*.48,h*.675);ctx.scale(u/500,u/500);
   ctx.fillStyle='#030e10aa';ctx.beginPath();ctx.ellipse(0,54,119,24,0,0,Math.PI*2);ctx.fill();
   if(step<2){
     ctx.strokeStyle='#ecdcb5';ctx.lineWidth=14;ctx.beginPath();ctx.arc(67,-12,31,0,Math.PI*2);ctx.stroke();
     ctx.fillStyle='#fff4d1';ctx.beginPath();ctx.ellipse(0,38,104,23,0,0,Math.PI*2);ctx.fill();
     const g=ctx.createLinearGradient(-72,0,72,0);
     g.addColorStop(0,'#829991');g.addColorStop(.27,'#fffdea');g.addColorStop(1,'#bf986e');ctx.fillStyle=g;
     ctx.beginPath();ctx.roundRect(-70,-50,140,94,[3,3,53,53]);ctx.fill();
     ctx.fillStyle=latte?'#9c5426':'#623414';ctx.beginPath();ctx.ellipse(0,-47,66,15,0,0,Math.PI*2);ctx.fill();ctx.lineWidth=5;ctx.stroke();
   }else{
     ctx.rotate(-.14);ctx.fillStyle=step===2?'#6f2b27':'#ffe6bb';ctx.fillRect(-104,-63,208,121);
     ctx.fillStyle=step===2?'#ffe8bf':'#123733';ctx.textAlign='center';ctx.font='bold 22px Georgia';
     ctx.fillText(step===2?'TANGO':'LONDON',0,-10);ctx.font='17px Georgia';ctx.fillText(step===2?'DTSLIB   /   02':'21:00    ·    '+(step>3?'09':'06'),0,28);
   }
   ctx.restore();
 }
 function draw(){
   ctx.drawImage(back,0,0);
   ctx.strokeStyle='#c6e7ea47';ctx.lineWidth=1.25;
   if(!end||end==='rain')for(const [x,y,s] of rain){
      const v=((y+t*(.09+s*.16))%1)*h;
      if(v>h*(step<3?.68:1))continue;
      ctx.beginPath();ctx.moveTo(x*w,v);ctx.lineTo(x*w-1-s*3,v+s*14);ctx.stroke();
   }
   if(!solid)fallback();
 }
 function tick(now){
   if(now-last>41){t+=Math.min(80,now-last)/1000;last=now;draw()}
   raf=requestAnimationFrame(tick);
 }
 function run(){
   cancelAnimationFrame(raf);draw();
   if(visible&&!document.hidden&&!paused)raf=requestAnimationFrame(tick);
 }
 function fit(){
   w=canvas.width=back.width=Math.max(1,Math.round(canvas.clientWidth*1.5));
   h=canvas.height=back.height=Math.max(1,Math.round(canvas.clientHeight*1.5));
   paint();run();
 }
 fit();new ResizeObserver(fit).observe(canvas);
 new IntersectionObserver(([e])=>{visible=e.isIntersecting;run()}).observe(canvas);
 document.addEventListener('visibilitychange',run);
 return {ready(){solid=true;run()},pause(p){paused=p;run()},change(s){
   step=s.step;minutes=s.time;latte=s.latte;end=s.ending;paint();run();
 }};
}
