import { BLACK, WHITE, coordIndex, coordName } from './go-engine.js';
import { KIFU_DB } from './kifu-db.js';
import { lines } from '../assets/ghost/lines.js';

const templates=KIFU_DB.filter(x=>['joseki-33-invasion','joseki-34-knight','joseki-one-space'].includes(x.id));
const corners=['D4','D16','Q4','Q16'].map(p=>coordIndex(p,19));
const sides=['D4 K4 Q4','D16 K16 Q16','D4 D10 D16','Q4 Q10 Q16'].map(line=>line.split(' ').map(p=>coordIndex(p,19)));

function point(x,y,mask) {
  if(mask&1)[x,y]=[y,x];
  return (mask&2?18-x:x)+19*(mask&4?18-y:y);
}
// Only match a played sequence in a clear 7 × 7 corner. Never infer a
// continuation from a partially captured shape or another corner's history.
export function matchCorner(e) {
  if(e.size!==19 || e.lastMove==null || e.moveNumber>100)return;
  const moves=e.history.map(s=>s.move).filter(m=>m?.idx!=null);
  for(const rec of templates){
    for(let mask=0;mask<8;mask++){
      const coords=rec.moves.map(m=>{
        const i=coordIndex(m.coord,19);
        const x=i%19,y=Math.floor(i/19);
        return point(Math.min(x,18-x),Math.min(y,18-y),mask);
      });
      if(!coords.includes(e.lastMove))continue;
      const area=new Set();
      for(let a=0;a<7;a++)for(let b=0;b<7;b++) area.add(point(a,b,mask));
      const local=moves.filter(m=>area.has(m.idx));
      if(local.length<2||local.length>coords.length||local.at(-1).idx!==e.lastMove)continue;
      const first=local[0].color;
      if(!local.every((m,i)=>m.idx===coords[i] && m.color===(rec.moves[i].color===BLACK?first:3-first) && e.board[m.idx]===m.color))continue;
      let count=0;
      for(const pos of area) if(e.board[pos])count++;
      if(count!==local.length)continue;
      const i=local.length;
      const next=coords[i];
      const expected=i<coords.length && (rec.moves[i].color===BLACK?first:3-first);
      const follow=expected===e.turn && e.isLegal(next)?' · 예시 다음 수 '+coordName(next,19):'';
      return rec.title+' · '+i+'수 일치'+follow;
    }
  }
}
export function explain(e) {
  if (!e.moveNumber)return null;
  const i=e.lastMove, side=e.turn===WHITE?'흑':'백';
  if(i==null)return {title:side+' 패스',text:e.gameOver?'두 번 연속 패스해 대국이 끝났습니다.':'상대도 패스하면 대국이 끝납니다.',marks:[]};
  const own=e.groupAt(i),n=own.liberties.length;
  const other=e.nbr[i].filter(j=>e.board[j]===e.turn).map(j=>e.groupAt(j)).find(g=>g.liberties.length===1);
  const snap=e.history.at(-1);
  const captured=snap?e.captures[e.lastMoveColor]-snap.captures[e.lastMoveColor]:0;
  const x=i%e.size,y=Math.floor(i/e.size);
  const a=Math.min(x+1,e.size-x),b=Math.min(y+1,e.size-y);
  let clip='',where='';
  if(e.size===19) {
    if(corners.includes(i)&&corners.every(p=>e.board[p])) clip='four';
    if(sides.some(s=>s.includes(i)&&s.every(p=>e.board[p]===e.lastMoveColor)))clip='line';
    if(!clip&&a===4&&b===4)clip='hoshi';
    if(a===3&&b===3)clip='san';
    if(a*b===12&&a+b===7)clip='komoku';
    if(a===10&&b===10)clip='center';
    if(a*b===40&&a+b===14)clip='side';
    if(a<=5&&b<=5)where=(y<9?'위':'아래')+(x<9?' 왼쪽':' 오른쪽')+' 귀';
  }
  let marks=[];
  if(captured)clip='capture';
  else if(n===1){clip='danger';marks=own.liberties}
  else if(other){clip='atari';marks=other.liberties}
  const title=e.moveNumber+'수 · '+side+' '+coordName(i,e.size)+(where?' · '+where:'');
  const facts=['활로 '+n+'곳',captured&&captured+'점 따냄', marks.length&&'마지막 활로 '+coordName(marks[0],e.size)].filter(Boolean).join(' · ');
  const text=lines[clip] || (own.stones.length>1?'지금 둔 돌까지 '+own.stones.length+'점이 이어졌어요.':'가장 가까운 가장자리에서 '+Math.min(a,b)+'번째 줄입니다.');
  return {title,text,clip,marks,facts,reference:matchCorner(e)};
}
