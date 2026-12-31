// One directory of launchable activities, shared by the library and home screen.
export const library=[
  {id:'singer',group:'보컬',name:'한 음 오래 내기',goal:'기준음과의 차이, 음을 유지한 시간',href:'vocal/',action:'보컬 연습',headline:'한 음씩.',cue:'singer'},
  {id:'go',group:'바둑',name:'19줄 해설 대국',goal:'내가 둔 자리와 돌의 활로 해설',href:'lesson/pair.html?auto=1',action:'19줄 대국',headline:'한 수씩.',cue:'intro'},
  {id:'sketch',group:'그림',name:'한 줄로 그리기',goal:'시범 선과의 차이, 가장 어긋난 위치',href:'sketch/',action:'그림 시작',headline:'한 획씩.',cue:'sketch'},
  {id:'lingua',group:'어학',name:'링구아 발음',goal:'히라가나·가타카나·키릴 문자·라틴 문자·그리스 문자 읽기',href:'lingua/',action:'링구아 발음',headline:'소리 내어 읽기.',cue:'phonics'},
  {id:'math',group:'수학',name:'등식의 균형 맞추기',goal:'일차방정식을 풀고 답을 대입해 검산',href:'lesson/#math',action:'함께 풀기',headline:'한 줄씩.',cue:'math'},
  {id:'lingoa',group:'어학',name:'영어 철자 연습',goal:'36단어 받아쓰기와 오답 복습',href:'lingoa/spelling.html',cue:'lingoa'},
  {id:'english',group:'어학',name:'카페 영어',goal:'음료를 주문하고 잘못 나온 메뉴 정정하기',href:'lesson/#english',cue:'english'},
  {id:'liberty',group:'바둑',name:'단수에서 벗어나기',goal:'남은 활로를 세고 돌을 살리는 수 찾기',href:'lesson/#go'},
  {id:'partner',group:'바둑',name:'내 에이전트와 두기',goal:'국면을 건네고 상대의 한 수와 이유 확인',href:'lesson/pair.html'},
  {id:'board',group:'바둑',name:'3D 바둑 본편',goal:'9줄부터 19줄까지 대국하고 기보 복기',href:'go.html'}
];
export const featured=library.filter(item=>item.action);
export const courses=Object.fromEntries(library.map(item=>[item.id,item]));
export const groups=[...new Set(library.map(item=>item.group))];
export function list(group='전체',query=''){
  const q=query.trim().toLowerCase();
  return library.filter(c=>(group==='전체'||c.group===group)&&
    [c.name,c.group,c.id,c.goal].join(' ').toLowerCase().includes(q));
}
