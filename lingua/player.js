// Start the context on a physical button press. This lets the model voice
// wait while the learner reads and lets the stop button cancel pending work.
export function createSequence(){
  let context,source,timer,serial=0;
  const cache=new Map();
  function cancel(){
    serial++;
    clearTimeout(timer);
    if(source){source.onended=null;source.stop();source.disconnect();source=null}
  }
  function start(){
    cancel();
    const current=serial;
    context??=new AudioContext();
    const active=()=>current===serial&&!document.hidden;
    const wake=context.resume();
    function later(ms,callback){
      timer=setTimeout(()=>{if(active())callback()},ms);
    }
    async function play(id,delay,onstart,onend,error){
      try{
        if(!cache.has(id))cache.set(id,fetch(new URL('./sound/'+id+'.mp3',import.meta.url))
          .then(r=>{if(!r.ok)throw Error('audio');return r.arrayBuffer()}).then(buf=>context.decodeAudioData(buf)));
        const [,buffer]=await Promise.all([wake,cache.get(id)]);
        if(!active())return;
        later(delay,()=>{
          source=context.createBufferSource();source.buffer=buffer;
          source.connect(context.destination);
          source.onended=()=>{
            if(!active())return;
            source.disconnect();source=null;onend();
          };
          onstart();source.start();
        });
      }catch{
        cache.delete(id);
        if(active())error();
      }
    }
    return {play,later};
  }
  return {start,cancel};
}
