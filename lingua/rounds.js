import {scenes} from './scenes.js';

// The scene, not the model, owns the order and the outcome. The model can
// consider paraphrases. Clear contradictions are never advanced on a guess.
const checks={
  cafe:[
    [/\b(?:iced|ice|cold)\b.*\blatte\b|\blatte\b.*\b(?:iced|ice|cold)\b/,/\bhot\b/],
    [/\bsmall(?:est)?\b/,/\b(?:large|medium)\b/],
    [/\b(?:to go|take ?away|take ?out)\b/,/\bfor here\b/],
    [/\b(?:two|2|a pair of)\b.*\bchocolate\b.*\bcookies?\b/,/\b(?:one|three|1|3)\b/],
    [/\b(?:yes|sure|yeah|receipt|i do)\b/,/\bno\b/]
  ],
  rail:[
    [/\blondon\b/,/\b(?:oxford|paris)\b/],
    [/\b(?:one|1|a ticket)\b/,/\b(?:two|three|2|3)\b/],
    [/\bbefore (?:noon|12|twelve|midday)\b/,/\b(?:after|evening)\b/],
    [/\b(?:yes|window|sure|yeah)\b/,/\b(?:no|aisle)\b/],
    [/\b(?:which|what|where|platform)\b.*\bplatform\b|\bplatform please\b/,/\bno\b/]
  ],
  hotel:[
    [/\bkim\b/,/\bno\b/],
    [/\b(?:two|2|a couple of)\s+nights?\b/,/\b(?:one|three|1|3)\b/],
    [/\b(?:yes|sure|quiet)\b/,/\bno\b/],
    [/\b(?:no|fine|okay|ok)\b.*\b(?:one|1|single)\b|\bonly (?:one|1)\b/,/\byes\b/],
    [/\b(?:7|seven)\b/,/\b(?:no|evening|pm|p m)\b/]
  ],
  office:[
    [/\b(?:friday|fri)\b.*\bafternoon\b/,/\b(?:no|morning)\b/],
    [/\b(?:3|three)\b/,/\b(?:no|four|4)\b/],
    [/\blobby\b/,/\bno\b/],
    [/\b(?:two|2)\s+copies\b/,/\bno\b/],
    [/\b(?:sent|emailed|mailed|email)\b.*\bmorning\b/,/\bno\b/]
  ]
};
export function verdict(id,index,heard,llm){
  const phrase=heard.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9]+/g,' ').trim();
  const [expected,no]=checks[id][index];
  if(!phrase||/\b(?:again|repeat|slower|pardon)\b/.test(phrase))return 'clarify';
  if(no.test(phrase)||/\b(?:not|dont|cant|never|wont|wasnt|isnt|didnt)\b/.test(phrase))return 'different';
  if(expected.test(phrase))return 'yes';
  return llm==='yes'?'yes':llm==='different'?'different':'clarify';
}
export const storageKey=place=>'lfai.lingua.live.1.'+place;
export function localDay(now=new Date()){
  return Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000);
}
export function restore(state){
  const valid=i=>Number.isInteger(i)&&i>=0&&i<5;
  return {
    cursor:valid(state?.cursor)?state.cursor:0,
    due:Object.fromEntries(Object.entries(state?.due||{}).filter(([k,d])=>/^[0-4]$/.test(k)&&Number.isSafeInteger(d)&&d>=0)),
    rounds:Number.isSafeInteger(state?.rounds)&&state.rounds>=0?state.rounds:0
  };
}
export function queue(state,day=localDay()){
  return Object.keys(state.due).map(Number).filter(i=>state.due[i]<=day);
}
export function step(state,index,retry,review=false,day=localDay()){
  const due={...state.due};
  if(retry)due[index]=day+1;
  else if(due[index]<=day)delete due[index];
  return {due,cursor:review?state.cursor:(index+1)%5,rounds:state.rounds+Number(!review&&index===4)};
}
export function label(place,state){
  const count=queue(state).length;
  return count?'오늘 다시 말할 '+count+'문장':state.cursor?'이어서 '+(state.cursor+1)+'번째 답하기':scenes[place].title+'에서 다섯 마디';
}
export function saved(place){
  try{return restore(JSON.parse(localStorage.getItem(storageKey(place))))}catch{return restore()}
}
