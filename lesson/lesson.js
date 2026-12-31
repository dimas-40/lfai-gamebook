import {listenPad,outcome} from '../assets/ghost/deck.js';
import {createCoach} from '../assets/ghost/coach.js';
const coach=createCoach(document.querySelector('.tutor'),document.querySelector('#listen'),'go',matchMedia('(prefers-reduced-motion:reduce)').matches);
import { cafe } from './cafe.js';
import { subjects, subjectKey } from '../src/subjects.js';
import { startBoard, respond, showBoard } from './baduk.js';

const byId = id => document.getElementById(id);
const stage = byId('stage');
const actions = byId('actions');
const tabs = [...document.querySelectorAll('[data-subject]')];
const progress = new Map();
let key, state;
const starts = {
  go: () => ({...startBoard(), speech: '내가 E4에 뒀어. 테두리를 두른 D4 흑돌을 살려 볼래?'}),
  math: () => ({step: 0, speech: 'x만 남겨 보자. 등호 양쪽에서 똑같이 3을 빼도 될까?'}),
  english: () => ({step: 0, speech: 'Welcome! 내가 카페 주인이야. 마시고 싶은 음료를 영어로 주문해 봐.'})
};
function say(text) {
  state.speech = byId('speech').textContent = text;
}
function button(label, doIt, primary = false) {
  const b = document.createElement('button');
  b.textContent = label;
  b.classList.toggle('primary', primary);
  b.onclick = doIt;
  actions.append(b);
}
function reset() {
  progress.delete(key);
  openLesson();
}
function finish() {
  if(!state.counted){state.counted=true;outcome(key)}
  const next = subjects[key].next;
  button(subjects[next].name + ' 수업 →', () => { location.hash = next; }, true);
  button('다시 풀기', reset);
}
function board() {
  const {result, hint} = state;
  byId('status').textContent = result === 'saved' ? '탈출 성공 · 활로 3곳' : result ? 'D4 잡힘 · 활로 0곳' : '흑 차례 · 활로 1곳';
  showBoard(stage, state, i => {
    say(respond(state, i));
    coach.cue(state.result==='saved'?'save':'retry');
    render();
  });
  if (result === 'caught') return button('다시 두기', reset, true);
  if (result) return finish();
  button('왜 거기 뒀어?', () => {
    say('D4 바로 옆의 빈 곳을 활로라고 해. E4를 막았더니 위쪽 한 곳만 남았어. 이게 단수야.');
    coach.cue('why');
    state.hint = Math.max(1, state.hint);
  });
  button(hint === 2 ? '힌트 숨기기' : '빈 곳 짚어 줘', () => {
    state.hint = hint === 2 ? 0 : 2;
    coach.cue(state.hint?'hint':'go');
    say(state.hint ? 'D5가 마지막 활로야. 여기에 흑돌을 이어 봐.' : '표시를 지웠어. 네가 직접 두면 돼.');
    render();
  });
}
function page(line, note, status) {
  // All markup here comes from the fixed lesson templates below.
  stage.innerHTML = '<div class="notebook"><small>' + subjects[key].target + '</small>' + line + '<p>' + note + '</p></div>';
  byId('status').textContent = status;
}
function advance(message) {
  state.step++;
  coach.cue(({math:['math','math2','math3'],english:['english','order','fixed']})[key][state.step]);
  say(message);
  render();
}
function math() {
  if (state.step === 0) {
    page('2x <b>+ 3</b> = 11', '양쪽에서 3 빼기', '선생님 시범');
    button('양쪽에서 3 빼 줘', () => advance('이제 x 두 개가 8이야. x 하나는 얼마일까?'), true);
    button('왜 양쪽에서 빼?', () => say('저울을 떠올려 봐. 양쪽에서 같은 무게를 덜면 균형이 유지돼.'));
  } else if (state.step === 1) {
    page('2x = <b>8</b>', '2x + 3 − 3 = 11 − 3', '내 차례 · x 구하기');
    for (const x of [3, 4, 8]) button('x = ' + x, () => {
      const value = 2*x + 3;
      if (value !== 11) say('x에 ' + x + '을 넣으면 왼쪽 값은 ' + value + '. 8을 둘로 나눠 볼래?');
      else advance('맞았어. 처음 식의 x 자리에 4를 넣으면 양쪽 모두 11이 돼.');
    });
  } else {
    page('2 × <b>4</b> + 3 = 11', '11 = 11', '검산 완료 · x = 4');
    finish();
  }
}
function english() {
  cafe({state,button,say,advance,finish,page});
}
function render() {
  actions.replaceChildren();
  stage.className = key;
  stage.ariaLabel = subjects[key].title;
  ({go:board, math, english})[key]();
  say(state.speech);
}
function openLesson() {
  key = subjectKey(location.hash.slice(1));
  if (!progress.has(key)) progress.set(key, starts[key]());
  state = progress.get(key);
  tabs.forEach((tab,i) => {
    tab.ariaPressed = String(tab.dataset.subject === key);
    if (tab.dataset.subject === key) byId('unit').textContent = '0' + (i+1) + ' / 03';
  });
  byId('title').textContent = key==='go'?'단수에서 벗어나기':subjects[key].title;
  const clips = {math:['math','math2','math3'],english:['english','order','fixed']};
  coach.cue(key==='go' ? (state.result==='saved'?'save':state.result?'retry':'go') : clips[key][state.step]);
  byId('subtitle').textContent = subjects[key].lead;
  render();
}
tabs.forEach(tab => tab.onclick = () => { location.hash = tab.dataset.subject; });
byId('reset').onclick = reset;
addEventListener('hashchange', openLesson);
openLesson();

let padIndex=0;
listenPad(cmd=>{
  if(cmd==='back'){location.href='../#'+key;return}
  if(cmd==='aux')return byId('listen').click();
  const options=[...actions.querySelectorAll('button')];
  if(!options.length)return;
  padIndex=(padIndex+options.length+(cmd==='left'?-1:cmd==='right'?1:0))%options.length;
  const el=options[padIndex];
  if(cmd==='ok'){el.click();padIndex=0}
  else el.focus();
});
