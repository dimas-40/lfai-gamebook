// Track differences between two coarse luma frames. No upload, snapshots or recording.
export function centroid(prev,rgba,w,h){
  let sum=0,x=0,y=0;
  for(let i=0;i<w*h;i++){
    const j=i*4,luma=(rgba[j]+2*rgba[j+1]+rgba[j+2])>>>2;
    const weight=Math.min(85,Math.max(0,Math.abs(luma-prev[i])-26));
    prev[i]=luma;
    sum+=weight;x+=weight*(i%w+.5);y+=weight*(Math.floor(i/w)+.5);
  }
  return sum>w*h*.6&&sum<w*h*32?[1-x/sum/w,y/sum/h]:null;
}
export function tracking(video,onPoint,onState){
  const w=80,h=60,c=document.createElement('canvas');c.width=w;c.height=h;
  const pen=c.getContext('2d',{willReadFrequently:true}),prev=new Uint8Array(w*h);
  let track,run=0,interval;
  function stop(){
    run++;clearInterval(interval);track?.getTracks().forEach(t=>t.stop());track=null;
    video.srcObject=null;prev.fill(0);pen.clearRect(0,0,w,h);onState(false);
  }
  async function start(){
    stop();const id=run;
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'user',width:320,height:240,frameRate:18}});
      if(id!==run||document.hidden){stream.getTracks().forEach(t=>t.stop());return}
      track=stream;video.srcObject=stream;
      stream.getTracks()[0].onended=()=>{if(id===run)stop()};
      await video.play();
      if(id!==run)return;
      onState(true);let first=true;
      interval=setInterval(()=>{
        if(video.readyState<2)return;
        pen.drawImage(video,0,0,w,h);
        const pos=centroid(prev,pen.getImageData(0,0,w,h).data,w,h);
        if(!first&&pos)onPoint(...pos);
        first=false;
      },60);
    }catch{if(id===run){stop();onState(false,'카메라를 열 수 없습니다. 터치로 계속할 수 있어요.')}}
  }
  return {start,stop};
}
