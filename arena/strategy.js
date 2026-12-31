import {stats, styles} from './rink.js';
export function strategyRequest(g,turn){
  return ['에어하키에서 너는 위쪽 팀이다. score는 아래, 위 순서. hits는 사람의 슛 수, left와 right는 출발 방향, rush는 전진, bank는 벽 사용 횟수다.',
    JSON.stringify(stats(g)),
    '내 다음 전술 하나를 골라. attack은 전진, guard는 수비, bank는 벽치기, adaptive는 맞대응. say에는 선택한 이유를 한국어로 넣어. 아래 형식의 JSON 한 줄로만 답해.',
    JSON.stringify({turn,style:'attack',say:'선택 이유'})].join('\n');
}
export function readStrategy(token,raw){
  if(!token||typeof raw!=='string'||raw.length>900)throw Error('현재 경기의 답 한 줄을 넣어 주세요.');
  let plan;
  try{plan=JSON.parse(raw.trim().replace(/^```(?:json)?\s*|\s*```$/gi,''))}catch{throw Error('JSON 형식을 확인해 주세요.')}
  if(plan?.turn!==token)throw Error('경기가 달라졌습니다. 현재 요청을 다시 복사하세요.');
  if(typeof plan.style!=='string'||!Object.hasOwn(styles,plan.style)||plan.style==='echo'||typeof plan.say!=='string'||plan.say.length>120)throw Error('한 가지 전술과 120자 이내의 설명이 필요합니다.');
  return plan;
}
export function respond(g,query){
  const m=g.stats,question=query.replace(/\s+/g,'');
  if(/몇점|점수|스코어/.test(question))return {say:'아래쪽 '+g.score[0]+'점, 위쪽 '+g.score[1]+'점입니다. 먼저 5점을 내면 이깁니다.'};
  if(/왼|오른|패턴|방향|습관/.test(question))return {say:'직접 친 '+m.hits+'회 중 왼쪽 '+m.left+'회, 오른쪽 '+m.right+'회, 정면 '+(m.hits-m.left-m.right)+'회예요.'};
  if(/조언|힌트|분석|어떻|약점|도와/.test(question)){
    if(!m.hits)return {say:'퍽 바로 뒤에서 대각선으로 밀어 보세요. 부딪힌 위치에 따라 각도가 달라져요.'};
    if(m.rush>m.hits*.66)return {say:'앞에서 많이 치셨어요. 한 번 치고 골대 앞으로 돌아와 반격에 대비하세요.'};
    if(Math.abs(m.left-m.right)>m.hits*.35)return {say:(m.left>m.right?'오른쪽':'왼쪽')+'으로도 쳐 보세요. 한쪽으로 치는 습관을 상대가 읽을 수 있어요.'};
    return {say:'이번 판에 벽을 이용한 슛이 '+m.bank+'번 나왔어요. 상대가 가운데를 지키면 벽으로 돌아가세요.'};
  }
  for(const [pattern,style,say] of [[/벽|쿠션/,'bank','벽을 맞혀 골대를 노려 볼게요.'],[/수비|방어/,'guard','골문 근처에서 기다릴게요.'],[/공격|전진/,'attack','중앙으로 나와 일찍 받아칠게요.'],[/적응|맞대응/,'adaptive','자주 치는 방향을 보고 자리를 잡을게요.']]){
    if(pattern.test(question))return {style,say};
  }
  return {say:'점수, 슛 방향, 조언을 물어보거나 공격, 수비, 벽치기, 맞대응 중 하나를 말해 주세요.'};
}
