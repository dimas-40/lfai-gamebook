// Shared local audio conversion. A fixed reading is assessed separately from
// a free reply. Never pretend a transcript is a pronunciation score.
export async function decode(blob){
  const ctx=new OfflineAudioContext(1,1,16000);
  const audio=await ctx.decodeAudioData(await blob.arrayBuffer());
  const samples=audio.getChannelData(0).slice(0,16*16000);
  let active=0,clipped=0;
  for(const sample of samples){
    if(Math.abs(sample)>.008)active++;
    if(Math.abs(sample)>.99)clipped++;
  }
  if(active<400||samples.length<4000)throw Error('silent');
  if(clipped>samples.length*.09)throw Error('clipped');
  return samples;
}
export function evidence(result){
  const words=result.words||[];
  const percent=value=>Math.round(Math.max(0,Math.min(1,value))*100);
  if(!words.length||result.warnings?.length||!(result.prob>=.075)||!(result.completeness>=.75)||
     !['total','accuracy','fluency'].every(k=>Number.isFinite(result.scores?.[k])))return {retry:true};
  const weak=words.filter(w=>w.omitted||w.prob<.67).sort((a,b)=>a.prob-b.prob)[0];
  const phoneme=weak?.phones?.filter(p=>p.prob<.5).sort((a,b)=>a.prob-b.prob)[0];
  return {score:percent(result.scores.total),accuracy:percent(result.scores.accuracy),
    flow:percent(result.scores.fluency),word:weak?.text,sound:phoneme?.ipa};
}
export function coaching(result){
  if(result.retry)return '예시와 녹음을 맞추기 어려워요. 소음이 적은 곳에서 예시와 같은 문장을 읽어 주세요.';
  if(!result.word)return '예시와 내 목소리를 번갈아 듣고 한 번 더 읽어 보세요.';
  const cue=result.sound?' /'+result.sound+'/ 소리':'';
  return '“'+result.word+'”'+cue+'를 천천히 듣고, 문장에 넣어 다시 말해 보세요.';
}
export function pronouncer(holder,button,reference,read){
  let worker,timer,pass=0,subscribed=false;
  function reset(){
    pass++;clearTimeout(timer);worker?.terminate();worker=undefined;
    holder.replaceChildren();button.disabled=false;
  }
  async function score(){
    reset();
    const sample=read();
    if(!sample){holder.textContent='위 문장을 내 목소리로 먼저 녹음하세요.';return}
    const version=pass;
    button.disabled=true;
    holder.textContent='발음 분석 준비 중 · 첫 사용 시 약 58 MB';
    try{
      const pcm=await decode(sample);
      if(version!==pass)return;
      worker=new Worker(new URL('./evaluate.js',import.meta.url),{type:'module'});
      function fail(){
        if(pass!==version)return;
        reset();holder.textContent='분석을 끝내지 못했습니다. 음원 비교는 계속 사용할 수 있어요.';
      }
      worker.onerror=fail;timer=setTimeout(fail,90000);
      worker.onmessage=({data})=>{
        if(pass!==version)return;
        if(data.status){holder.textContent=data.status;return}
        if(!data.result){fail();return}
        reset();
        const result=data.result;
        if(!result.retry){
          const b=document.createElement('b');
          b.textContent='따라 읽기 '+result.score+'점';
          holder.append(b,document.createTextNode('　발음 '+result.accuracy+' · 유창성 '+result.flow));
        }
        const p=document.createElement('p');p.textContent=coaching(result);
        holder.append(p);
      };
      worker.postMessage({reference,pcm},[pcm.buffer]);
    }catch(e){
      if(version!==pass)return;
      reset();holder.textContent=e.message==='clipped'?'마이크에서 조금 떨어져 다시 녹음하세요.':'짧거나 소리가 작은 녹음입니다. 문장 전체를 다시 읽어 보세요.';
    }
  }
  button.onclick=()=>{subscribed=true;score()};
  return {reset,recorded(){if(subscribed)score()}};
}
