import { GoEngine, coordIndex, coordName, BLACK, WHITE } from '../src/go-engine.js';

const at = name => coordIndex(name, 19);
const name = i => coordName(i, 19);
const target = at('D4');

export function startBoard() {
  const game = new GoEngine(19);
  for (const p of ['D4', 'C4', 'G7', 'D3', 'C7', 'E4']) game.play(at(p));
  return { game, result: '', hint: 0 };
}

export function respond(state, i) {
  const {game} = state;
  if (state.result || game.turn !== BLACK) return;
  if (!game.play(i).ok) return '그곳에는 둘 수 없어. 빈 교차점을 골라 봐.';
  const free = game.groupAt(target).liberties;
  if (free.length > 1) {
    state.result = 'saved';
    return '흑돌 둘이 이어졌어. 표시한 세 곳이 새 활로야. 이제 한 수로는 잡히지 않아.';
  }
  const reply = game.play(free[0]);
  if (reply.ok && reply.captured.includes(target)) {
    state.result = 'caught';
    return '네가 ' + name(i) + '에 두는 사이 내가 ' + name(free[0]) + '를 막았어. D4 흑돌이 잡혔네. 한 수 전부터 다시 해 볼까?';
  }
}

export function showBoard(stage, state, choose) {
  const {game, result, hint, practice = true} = state;
  const free = !practice || result === 'caught' ? [] : game.groupAt(target).liberties;
  const board = document.createElement('div');
  board.className = 'board';
  stage.replaceChildren(board);
  for (let i = 0; i < 19; i++) {
    const offset = 4 + (i + .5) * 92 / 19;
    for (const [value, x, y] of [[name(i)[0],offset,2.5],[19-i,2.1,offset]]) {
      const axis = document.createElement('span');
      axis.className = 'axis';
      axis.style.left = x + '%';
      axis.style.top = y + '%';
      axis.textContent = value;
      axis.ariaHidden = 'true';
      stage.append(axis);
    }
  }
  game.board.forEach((stone,i) => {
    const cell = document.createElement('button');
    const point = name(i);
    const cue = practice && !result && i === target;
    const mark = (hint === 2 || result === 'saved') && free.includes(i);
    const last = game.lastMove === i;
    cell.className = 'cell';
    cell.dataset.coord = point;
    if (stone) cell.classList.add(stone === BLACK ? 'black' : 'white');
    if (cue) cell.classList.add('cue');
    if (mark) cell.classList.add('hint');
    if (last) cell.classList.add('last');
    if (/[DKQ](4|10|16)$/.test(point)) cell.classList.add('star');
    cell.ariaLabel = [point, ['빈 곳','흑돌','백돌'][stone], cue && '살릴 돌', mark && '활로', last && '마지막 수'].filter(Boolean).join(' ');
    cell.disabled = !!result || game.gameOver || game.turn !== BLACK || stone === WHITE || stone === BLACK;
    if (state.pending === i) cell.classList.add('pending');
    if (state.marks?.includes(i)) cell.classList.add('aid');
    cell.onclick = () => choose(i);
    board.append(cell);
  });
}
