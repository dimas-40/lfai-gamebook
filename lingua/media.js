// One short take, scoped to the currently visible question.
export function practiceAudio(presenter,notice){
  let audio,lit,objectURL,take,pending,version=0,blob,onSample=()=>{};
  function mute(){
    if(audio){
      audio.onended=null;audio.pause();audio=null;
    }
    lit?.classList.remove('playing');lit=null;
    presenter.stop();
  }
  function forget(){
    if(objectURL)URL.revokeObjectURL(objectURL);
    objectURL=null;blob=null;onSample(null);
  }
  function release(device){
    device.getTracks().forEach(track=>track.stop());
  }
  function stop(){
    if(!take)return;
    const {timer,recorder,stream}=take;
    take=null;clearInterval(timer);
    try{if(recorder.state!=='inactive')recorder.stop()}finally{release(stream)}
  }
  function clear(){
    version++;pending=false;stop();forget();mute();notice.textContent='';
  }
  async function play(button,id,slow=false){
    if(pending||take){notice.textContent='녹음을 마친 다음 들어 보세요.';return}
    const repeated=button===lit;
    mute();notice.textContent='';
    if(repeated)return;
    lit=button;button.classList.add('playing');
    const current=new Audio(id?new URL('english/'+id+'.mp3',import.meta.url):objectURL);
    current.playbackRate=slow ? .77 : 1;
    audio=current;
    current.onended=()=>{if(audio===current)mute()};
    try{await current.play()}catch{
      if(audio!==current)return;
      mute();notice.textContent=id?'음원을 열지 못했습니다. 연결을 확인하고 다시 눌러 주세요.':'녹음을 재생할 수 없습니다. 다시 녹음해 주세요.';
    }
  }
  function setup(button,playback,discard,changed=()=>{}){
    onSample=changed;
    button.onclick=async()=>{
      if(take){stop();return}
      if(pending)return;
      if(!navigator.mediaDevices?.getUserMedia||!window.MediaRecorder){
        notice.textContent='여기서는 녹음을 지원하지 않습니다. 직접 말하고 예시와 비교하세요.';return;
      }
      clear();const ticket=version;
      playback.hidden=discard.hidden=true;pending=true;
      button.disabled=true;button.textContent='마이크 확인 중';
      let stream;
      try{
        stream=await navigator.mediaDevices.getUserMedia({audio:true});
        if(ticket!==version||document.hidden){release(stream);return}
        const recorder=new MediaRecorder(stream);
        const pieces=[];
        recorder.ondataavailable=e=>{if(ticket===version&&e.data.size)pieces.push(e.data)};
        recorder.onstop=()=>{
          release(stream);
          if(ticket!==version)return;
          if(take?.recorder===recorder){clearInterval(take.timer);take=null}
          button.classList.remove('recording');
          button.textContent='다시 녹음';
          if(pieces.length){
            blob=new Blob(pieces,{type:recorder.mimeType});
            objectURL=URL.createObjectURL(blob);onSample(blob);
            playback.hidden=discard.hidden=false;
          }else notice.textContent='소리가 담기지 않았습니다. 다시 녹음해 보세요.';
        };
        recorder.onerror=()=>{if(ticket===version)stop()};
        const start=Date.now();
        recorder.start();
        button.classList.add('recording');button.textContent='■ 마침 · 15초';
        const timer=setInterval(()=>{
          const left=15-Math.floor((Date.now()-start)/1000);
          if(left<=0)stop();else button.textContent='■ 마침 · '+left+'초';
        },200);
        take={recorder,stream,timer};
      }catch{
        if(stream)release(stream);
        if(ticket===version){
          notice.textContent='마이크를 사용할 수 없습니다. 녹음 없이도 예시를 듣고 연습할 수 있어요.';
          button.textContent='녹음 재시도';
        }
      }finally{
        if(ticket===version){pending=false;button.disabled=false}
      }
    };
    playback.onclick=()=>play(playback);
    discard.onclick=()=>{mute();forget();playback.hidden=discard.hidden=true;button.textContent='내 답 녹음';notice.textContent='녹음을 지웠습니다.'};
  }
  return {play,setup,clear,mute,stop,sample:()=>blob,busy:()=>!!(take||pending)};
}
