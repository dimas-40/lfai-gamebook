import {scenes} from './scenes.js';

export const courses=[
  ['phonics','발음','Phonics','글자와 소리 연결하기'],
  ['listening','듣기','Listening','듣고 뜻 찾기'],
  ['speaking','회화','Speaking','한마디씩 주고받기'],
  ['vocabulary','어휘','Vocabulary','뜻에 맞는 표현 찾기'],
  ['reading','독해','Reading','안내문에서 단서 찾기'],
  ['grammar','문법','Grammar','문장 완성하기']
].map(([id,title,name,goal])=>({id,title,name,goal}));
export const english=courses.slice(1);
export const track=id=>english.find(item=>item.id===id);
export const places=Object.keys(scenes);
export function link(id,place){
  return id==='phonics'?'phonics.html':'#'+id+'/'+place;
}
export function route(hash,preferred){
  const [key,p]=hash.replace(/^#/,'').split('/');
  return {course:track(key),place:places.includes(p)?p:places.includes(preferred)?preferred:places[0]};
}

function mix(items,rng){
  const result=items.slice();
  for(let i=items.length-1;i>0;i--){
    const j=Math.floor(rng()*(i+1));
    [result[i],result[j]]=[result[j],result[i]];
  }
  return result;
}

export function lesson(id,place,rng=Math.random){
  if(!track(id)||!places.includes(place))throw Error('unknown lesson');
  const {turns,questions,text}=scenes[place];
  if(id==='reading')return questions.map(([question,evidence,answer,b,c,hint],i)=>({
    i,question,answer,options:mix([answer,b,c],rng),evidence,explain:text[evidence],hint,
    audio:place+'-note'
  }));
  return turns.map((line,i)=>{
    const {call,meaning,goal,reply,word,gloss,gap,distractors,tip}=line;
    const callId=place+'-call-'+i,replyId=place+'-reply-'+i;
    function options(field){
      const others=turns.filter(t=>t!==line).map(t=>t[field]);
      return mix([line[field],...mix(others,rng).slice(0,2)],rng);
    }
    if(id==='listening')return {
      i,question:'어떤 말이 들렸나요?',audio:callId,answer:meaning,options:options('meaning'),explain:call
    };
    if(id==='speaking')return {
      i,question:call,audio:callId,meaning,goal,answer:reply,example:replyId
    };
    if(id==='vocabulary')return {
      i,question:gloss,answer:word,options:options('word'),explain:[call,reply].find(s=>s.toLowerCase().includes(word.toLowerCase())),
      example:place+'-word-'+i
    };
    return {
      i,question:line.answer.replace('['+gap+']','_____'),answer:gap,
      options:mix([gap,...distractors],rng),explain:reply,hint:tip,example:replyId
    };
  });
}

// Keep review independent of the order of choices. Never put audio into storage.
export function previous(raw,total){
  const count=value=>Number.isSafeInteger(value)&&value>0?value:0;
  if(!raw||!count(raw.rounds))return {rounds:0,best:0,missed:[]};
  const valid=i=>Number.isInteger(i)&&i>=0&&i<total;
  return {rounds:count(raw.rounds),best:Math.min(total,count(raw.best)),
    missed:[...new Set(Array.isArray(raw.missed)?raw.missed.filter(valid):[])]};
}
export function finish(before,indices,missed,review=false){
  if(review){
    const keep=before.missed.filter(i=>!indices.includes(i));
    return {...before,missed:[...new Set([...keep,...missed])]};
  }
  return {rounds:before.rounds+1,best:Math.max(before.best,indices.length-missed.length),missed:[...missed]};
}

export function promptFor(id,place,card){
  const {place:label,role,text}=scenes[place];
  const intro='한국어를 쓰는 영어 초보입니다. '+label+' 수업입니다.';
  const task={
    listening:'영어로 비슷한 질문을 하나 들려주세요. 제가 뜻을 맞힐 때까지 대본을 보여 주지 말고, 그다음에 핵심 표현을 설명해 주세요.',
    speaking:role+' 역할로 이 상황을 연습해 주세요. 영어로 한 번에 한 문장만 말하고 제 답을 기다리세요. 자연스러운 표현 하나를 알려 준 뒤 이어 가세요.',
    vocabulary:'이 표현을 다른 짧은 문장 두 개에 넣어 읽어 주고, 한 번에 한 문제씩 뜻을 물어봐 주세요.',
    reading:'이 글을 바탕으로 새로운 질문을 해 주세요. 제가 답하면 원문의 어느 구절에서 알 수 있는지 짚어 주세요.',
    grammar:'빈칸에 맞는 표현을 한국어로 설명하고, 같은 원리를 쓰는 다른 문장을 내고 제 대답을 기다려 주세요.'
  }[id];
  const context=id==='reading'?text.join(' '):id==='listening'?card.explain:
    id==='vocabulary'?card.answer+' · '+card.explain:card.question;
  return [intro,context,task,'이 요청에는 녹음이 없습니다. 실제 음성을 들었을 때만 발음에 관해 조언해 주세요.'].join('\n');
}
