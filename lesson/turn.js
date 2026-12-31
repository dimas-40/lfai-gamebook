import { WHITE, LETTERS, coordIndex, coordName } from '../src/go-engine.js';

export function requestTurn(game, token) {
  if(game.gameOver || game.turn!==WHITE) return '';
  const label = i => i===null ? 'PASS' : coordName(i,19);
  const rows = Array.from({length:19},(_,y)=>String(19-y).padStart(2)+' '+Array.from(game.board.slice(19*y,19*y+19),v=>'.XO'[v]).join(' '));
  return [
    'LFAI Ghost 19줄 바둑. 너는 백(O), 나는 흑(X), 빈 곳은 점. 백 덤 '+game.komi+'집, 면적 계산.',
    '   '+LETTERS.split('').join(' '),...rows,
    '마지막 흑 수 '+label(game.lastMove)+'. 다음 중 백의 한 수를 골라 줘.',
    game.legalMoves().map(label).join(' ')+' PASS',
    '다음 형식의 JSON 한 줄만 보내 줘. move에는 좌표 또는 PASS, say에는 한국어로 한 문장만 넣어 줘.',
    JSON.stringify({turn: token,move:'좌표',say:'이 수의 목적'})
  ].join('\n');
}

export function acceptTurn(game, token, source) {
  if(!token || game.gameOver || game.turn!==WHITE) throw Error('지금은 백 차례가 아닙니다.');
  if(typeof source!=='string'||source.length>1200) throw Error('답을 한 줄만 넣어 주세요.');
  let reply;
  try { reply=JSON.parse(source.trim().replace(/^```(?:json)?\s*|\s*```$/gi,'')); }
  catch { throw Error('JSON 형식의 답을 확인하세요.'); }
  if (reply?.turn!==token) throw Error('이 판과 차례에 맞는 새 답을 넣어 주세요.');
  if(typeof reply.move!=='string'||typeof reply.say!=='string'||reply.say.length>220)
    throw Error('좌표와 짧은 설명을 확인하세요.');
  const move=reply.move.trim().toUpperCase();
  if(!/^(?:[A-HJ-T](?:[1-9]|1[0-9])|PASS)$/.test(move)) throw Error('19줄 좌표 또는 PASS를 사용하세요.');
  const result = game.play(move==='PASS'?null:coordIndex(move,19));
  if(!result.ok) throw Error('규칙상 둘 수 없는 자리입니다. 다시 요청하세요.');
  return {move, say:reply.say.trim()};
}
