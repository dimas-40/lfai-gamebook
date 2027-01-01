import {acts,endings} from './script.js';
const bit=v=>v===0||v===1;
export const key='lfai.gamebook.lingua.last-train.1';
export const budget=12;
export function restore(data={}){
 const steps=[];
 if(Array.isArray(data?.steps))for(const s of data.steps){
   if(!bit(s?.choice)||steps.length===acts.length)break;
   steps.push({choice:s.choice,practice:s.practice===true});
 }
 const found=Object.keys(endings).filter(k=>Array.isArray(data?.found)&&data.found.includes(k));
 return {steps,found};
}
export function clock(elapsed){
 const minutes=48+elapsed;
 return (20+Math.floor(minutes/60))+':'+String(minutes%60).padStart(2,'0');
}
export function elapsed({steps}){
 return steps.reduce((m,s,i)=>m+acts[i].answers[s.choice].time,0);
}
export function result(state){
 if(state.steps.length!==acts.length)return null;
 if(elapsed(state)>=budget)return 'rain';
 return state.steps[2].choice===0?'dance':'letter';
}
export function reply(state,index){
 const a=acts[index];
 const call=a.calls.length===1?0:state.steps[index-1].choice;
 return {...a.calls[call],audio:'q'+index+call};
}
export function advance(state,choice,practice){
 if(!bit(choice)||state.steps.length>=acts.length)throw Error('Invalid turn');
 const next=restore({...state,steps:[...state.steps,{choice,practice}]});
 const end=result(next);
 if(end&&!next.found.includes(end))next.found.push(end);
 return next;
}
export function scramble(length,random=Math.random){
 const items=Array.from({length},(_,i)=>i);
 for(let i=length-1;i>0;i--){
   const j=Math.floor(random()*(i+1));
   [items[i],items[j]]=[items[j],items[i]];
 }
 if(items.every((item,i)=>i===item))items.push(items.shift());
 return items;
}
export function revisit(state,i,practice=false){
 const next=restore(state);
 if(next.steps[i])next.steps[i].practice=practice===true;
 return next;
}
export function notes(state){
 return state.steps.map(({choice,practice},i)=>({i,choice,practice,call:reply(state,i),answer:acts[i].answers[choice]}));
}
export function summary(state){
 const id=result(state);
 if(!id)return '';
 const extra=elapsed(state)-budget;
 return (extra>=0?extra===0?'문이 닫히는 시각에 도착했어요.':'출발보다 '+extra+'분 늦었어요.':'출발까지 '+(-extra)+'분을 남겼어요.')+
   (state.steps[3].choice===0?' 6번을 확인하고 9번으로 가느라 2분이 더 걸렸어요.':' 방송을 듣고 바로 9번으로 향했어요.');
}

// No microphone data or identifiers cross this boundary.
export function tutoring(state){
 const end=result(state);
 if(!end)return '';
 const rows=notes(state),review=rows.filter(r=>r.practice);
 return [
  '영어 회화를 연습하고 싶어요. 런던행 막차를 배경으로 역무원과 카페 직원 역할을 맡아 주세요.',
  '아래는 제가 고른 대사예요. 다음 장면에서는 한 번에 영어 한 문장으로 먼저 말을 걸고 제 대답을 기다려 주세요.',
  '제가 대답하면 더 자연스러운 표현 하나와 짧은 한국어 설명을 주고 다음 질문으로 이어 주세요.',
  '이번 결말은 《'+endings[end].title+'》입니다. 도착 시각은 '+clock(elapsed(state))+'입니다.',
  ...rows.map(({call,answer},i)=>(i+1)+'. '+call.line+' → '+answer.line),
  review.length?'다시 연습하고 싶은 말은 다음과 같아요.':'이번에는 같은 표현을 다른 상황에서 연습하고 싶어요.',
  ...review.map(({answer})=>'• '+answer.line),
  '상황을 하나만 바꿔서 시작해 주세요. 제가 말할 정답은 미리 보여 주지 마세요.'
 ].join('\n');
}
