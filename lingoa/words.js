// Each entry is an unambiguous cue for the target word in its topic.
export const topics={
  cafe:['카페','cup 컵','milk 우유','bread 빵','coffee 커피','sugar 설탕','receipt 영수증'],
  trip:['여행','train 기차','ticket 표·승차권','hotel 호텔','street 거리·도로','airport 공항','luggage 여행 짐'],
  voice:['음악','song 노래','voice 목소리','note 음표','pitch 음높이','rhythm 리듬','melody 선율'],
  art:['미술','line 선','shape 모양','pencil 연필','brush 붓','shadow 그림자','canvas 캔버스'],
  go:['바둑','stone 돌','board 판','black 검은색','white 흰색','corner 모서리','capture 잡다'],
  work:['업무','file 파일','report 보고서','meeting 회의','invoice 청구서','schedule 일정','address 주소']
};
export const cards=Object.entries(topics).flatMap(([topic,[, ...rows]])=>rows.map(row=>{
  const i=row.indexOf(' ');
  return {topic,word:row.slice(0,i),meaning:row.slice(i+1)};
}));
export function normalize(text){
  return text.trim().normalize('NFKC').toLowerCase();
}
// Align before highlighting so one omitted letter doesn't mark every following letter.
export function difference(word,answer){
  const a=Array.from(normalize(answer)),b=Array.from(word);
  const d=Array.from({length:a.length+1},(_,i)=>Array.from({length:b.length+1},(_,j)=>i&&j?0:i+j));
  for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)
    d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+Number(a[i-1]!==b[j-1]));
  let i=a.length,j=b.length;
  const edits=[];
  while(i||j){
    if(i&&j&&d[i][j]===d[i-1][j-1]+Number(a[i-1]!==b[j-1])){
      const expected=b[--j],input=a[--i];
      edits.push({expected,input,type:expected===input?'match':'change'});
    }else if(j&&d[i][j]===d[i][j-1]+1)edits.push({expected:b[--j],input:'',type:'missing'});
    else edits.push({expected:'',input:a[--i],type:'extra'});
  }
  return edits.reverse();
}
export function round(topic,missed=[]){
  const pool=cards.filter(c=>topic==='review'?missed.includes(c.word):c.topic===topic);
  return {queue:pool,missed:new Set(cards.filter(c=>missed.includes(c.word)).map(c=>c.word)),total:pool.length,correct:0,attempts:0,wrong:new Set(),retry:new Set()};
}
export function judge(state,input,reveal=false){
  const card=state.queue[0],answer=normalize(input);
  if(!card||(!reveal&&!/^[a-z]{1,24}$/.test(answer)))return null;
  const ok=!reveal&&answer===card.word;
  state.queue.shift();state.attempts++;
  if(ok){
    state.missed.delete(card.word);
    if(!state.wrong.has(card.word))state.correct++;
  }else{
    state.wrong.add(card.word);state.missed.add(card.word);
    // One delayed retest per word, with any remaining errors kept for the next round.
    if(!state.retry.has(card.word)){
      state.retry.add(card.word);
      state.queue.splice(Math.min(2,state.queue.length),0,card);
    }
  }
  return {ok,card,edits:difference(card.word,answer)};
}
