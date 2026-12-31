// PARKSY GO — 기보 데이터베이스.
// 온톨로지의 언어(교점·돌·활로·집·영향도·수)로 분류한 포석·정석·수법 도해.
// 각 기록은 좌표와 개념 관계를 함께 갖고, 판 위에 '착수 형태'로 겹쳐 볼 수 있다.
const NS = "http://www.w3.org/2000/svg";
const COLS = "ABCDEFGHJKLMNOPQRST";
const BLACK = 1;
const WHITE = 2;

export const KIFU_CATEGORIES = [
  { id: "all", label: "전체" },
  { id: "fuseki", label: "포석" },
  { id: "joseki", label: "정석" },
  { id: "tesuji", label: "수법" },
  { id: "life", label: "사활" },
];

export const KIFU_DB = [
  {
    id: "fuseki-four-star",
    category: "fuseki",
    title: "사귀 화점 포석",
    subtitle: "네 귀를 나눠 갖는 가장 오래된 균형",
    level: "입문",
    moves: [
      { coord: "Q16", color: BLACK, note: "우상귀 화점" },
      { coord: "D4", color: WHITE, note: "좌하귀 화점" },
      { coord: "Q4", color: BLACK, note: "우하귀 화점" },
      { coord: "D16", color: WHITE, note: "좌상귀 화점" },
    ],
    concepts: ["귀", "변", "확장", "균형"],
    relations: [
      { from: "귀", to: "변", rel: "확장" },
      { from: "수", to: "영향도", rel: "만든다" },
    ],
    note: "네 귀를 먼저 나눠 가진 뒤 변으로 넓힌다. 초반의 기준선.",
  },
  {
    id: "fuseki-chinese",
    category: "fuseki",
    title: "화점과 소목 포석",
    subtitle: "두 귀의 높이를 비교하는 연습",
    level: "입문",
    moves: [
      { coord: "Q4", color: BLACK, note: "우하귀 화점" },
      { coord: "D16", color: WHITE, note: "좌상귀 화점" },
      { coord: "D3", color: BLACK, note: "좌하귀 소목" },
      { coord: "Q16", color: WHITE, note: "우상귀 화점" },
    ],
    concepts: ["화점", "소목", "방향"],
    relations: [
      { from: "화점", to: "소목", rel: "이어지는 수" },
      { from: "소목", to: "방향", rel: "살펴볼 개념" },
    ],
    note: "흑은 한 귀에 화점, 다른 귀에 소목을 뒀다. 각 돌에서 가장자리까지 몇 줄인지 세어 본다.",
  },
  {
    id: "fuseki-sanrensei",
    category: "fuseki",
    title: "삼연성 포석",
    subtitle: "한 변에 별 셋을 나란히",
    level: "중급",
    moves: [
      { coord: "Q4", color: BLACK, note: "우하귀 화점" },
      { coord: "D4", color: WHITE, note: "좌하귀 화점" },
      { coord: "Q10", color: BLACK, note: "우변 중앙 화점" },
      { coord: "D16", color: WHITE, note: "좌상귀 화점" },
      { coord: "Q16", color: BLACK, note: "우상귀 화점" },
    ],
    concepts: ["변", "세력", "중앙", "영향도"],
    relations: [
      { from: "변", to: "세력", rel: "쌓는다" },
      { from: "세력", to: "집", rel: "기대한다" },
    ],
    note: "한 변을 별 셋으로 받쳐 큰 세력을 만든다. 상대는 침입과 삭감으로 맞선다.",
  },
  {
    id: "fuseki-kobayashi",
    category: "fuseki",
    title: "마주 보는 화점",
    subtitle: "화점에 걸쳐 가는 예",
    level: "입문",
    moves: [
      { coord: "Q4", color: BLACK, note: "우하귀 화점" },
      { coord: "D16", color: WHITE, note: "좌상귀 화점" },
      { coord: "D4", color: BLACK, note: "좌하귀 화점" },
      { coord: "Q16", color: WHITE, note: "우상귀 화점" },
      { coord: "O17", color: BLACK, note: "낮은 걸침" },
    ],
    concepts: ["화점", "걸침", "방향"],
    relations: [
      { from: "화점", to: "걸침", rel: "이어지는 수" },
      { from: "걸침", to: "방향", rel: "살펴볼 개념" },
    ],
    note: "네 귀의 화점이 찬 뒤 흑이 우상귀에 다가갔다. 가까운 변의 여유를 살펴보자.",
  },
  {
    id: "joseki-34-knight",
    category: "joseki",
    title: "소목과 낮은 걸침",
    subtitle: "귀의 3·4에 상대가 다가오는 두 수",
    level: "입문",
    moves: [
      { coord: "C4", color: BLACK, note: "소목" },
      { coord: "E3", color: WHITE, note: "낮은 걸침" },
    ],
    concepts: ["소목", "걸침", "귀"],
    relations: [
      { from: "소목", to: "걸침", rel: "이어지는 수" },
      { from: "걸침", to: "귀", rel: "살펴볼 개념" },
    ],
    note: "한쪽 변에서 세 칸, 다른 변에서 네 칸 떨어진 곳이 소목이다. 이 예에서는 백이 아래쪽에서 접근했다.",
  },
  {
    id: "joseki-33-invasion",
    category: "joseki",
    title: "화점 아래 삼삼 침입",
    subtitle: "화점과 삼삼 사이의 두 방향",
    level: "입문",
    moves: [
      { coord: "Q4", color: BLACK, note: "화점" },
      { coord: "R3", color: WHITE, note: "삼삼 침입" },
      { coord: "Q3", color: BLACK, note: "한쪽을 막는 예" },
      { coord: "R4", color: WHITE, note: "변으로 뻗는 예" },
    ],
    concepts: ["화점", "삼삼", "방향"],
    relations: [
      { from: "화점", to: "삼삼", rel: "이어지는 수" },
      { from: "삼삼", to: "방향", rel: "살펴볼 개념" },
    ],
    note: "우하귀에서 R3은 양쪽 가장자리에서 모두 세 번째다. 막는 방향은 주위 돌을 살피고 고른다.",
  },
  {
    id: "joseki-one-space",
    category: "joseki",
    title: "화점에 걸침과 한 칸 뜀",
    subtitle: "걸침에 맞서 한 칸 뛰는 예",
    level: "입문",
    moves: [
      { coord: "D4", color: BLACK, note: "화점" },
      { coord: "F3", color: WHITE, note: "날일자 걸침" },
      { coord: "D6", color: BLACK, note: "한 칸 뜀" },
    ],
    concepts: ["화점", "걸침", "뜀"],
    relations: [
      { from: "화점", to: "걸침", rel: "이어지는 수" },
      { from: "걸침", to: "뜀", rel: "살펴볼 개념" },
    ],
    note: "D4와 D6 사이에는 D5 한 칸이 비어 있다. 두 돌은 아직 붙어 있지 않다.",
  },
  {
    id: "tesuji-shicho",
    category: "tesuji",
    title: "단수와 탈출",
    subtitle: "활로를 직접 세는 연습",
    level: "입문",
    moves: [
      { coord: "D4", color: BLACK, note: "흑 한 점" },
      { coord: "C4", color: WHITE, note: "왼쪽 막기" },
      { coord: "G7", color: BLACK, note: "다른 곳에 둠" },
      { coord: "D3", color: WHITE, note: "아래 막기" },
      { coord: "C7", color: BLACK, note: "다른 곳에 둠" },
      { coord: "E4", color: WHITE, note: "단수" },
      { coord: "D5", color: BLACK, note: "위로 뻗기" },
    ],
    concepts: ["단수", "탈출", "활로"],
    relations: [
      { from: "단수", to: "탈출", rel: "이어지는 수" },
      { from: "탈출", to: "활로", rel: "살펴볼 개념" },
    ],
    note: "19줄 판에서 D5로 뻗으면 C5, E5, D6이 새 활로가 된다.",
  },
  {
    id: "tesuji-geta",
    category: "tesuji",
    title: "한 점 따내기",
    subtitle: "활로를 모두 막는 연습",
    level: "입문",
    moves: [
      { coord: "D4", color: BLACK, note: "흑 한 점" },
      { coord: "C4", color: WHITE, note: "왼쪽 막기" },
      { coord: "G7", color: BLACK, note: "다른 곳에 둠" },
      { coord: "D3", color: WHITE, note: "아래 막기" },
      { coord: "C7", color: BLACK, note: "다른 곳에 둠" },
      { coord: "E4", color: WHITE, note: "단수" },
      { coord: "K10", color: BLACK, note: "다른 곳에 둠" },
      { coord: "D5", color: WHITE, note: "따냄" },
    ],
    concepts: ["단수", "따냄", "활로"],
    relations: [
      { from: "단수", to: "따냄", rel: "이어지는 수" },
      { from: "따냄", to: "활로", rel: "살펴볼 개념" },
    ],
    note: "마지막 활로 D5를 백이 차지하면 흑 D4가 잡힌다. 도해의 번호는 둔 순서를 표시한다.",
  },
  {
    id: "life-two-eyes",
    category: "life",
    title: "귀의 독립된 두 눈",
    subtitle: "연결된 돌 안에 빈 두 곳 만들기",
    level: "입문",
    moves: [
      { coord: "A2", color: BLACK, note: "귀의 왼쪽" },
      { coord: "Q16", color: WHITE, note: "다른 곳에 둠" },
      { coord: "B2", color: BLACK, note: "연결" },
      { coord: "Q4", color: WHITE, note: "다른 곳에 둠" },
      { coord: "B1", color: BLACK, note: "두 눈을 나누는 돌" },
      { coord: "K4", color: WHITE, note: "다른 곳에 둠" },
      { coord: "C2", color: BLACK, note: "연결" },
      { coord: "K16", color: WHITE, note: "다른 곳에 둠" },
      { coord: "D2", color: BLACK, note: "연결" },
      { coord: "K10", color: WHITE, note: "다른 곳에 둠" },
      { coord: "D1", color: BLACK, note: "둘러쌈" },
    ],
    concepts: ["연결", "눈", "활로"],
    relations: [
      { from: "연결", to: "눈", rel: "이어지는 수" },
      { from: "눈", to: "활로", rel: "살펴볼 개념" },
    ],
    note: "A1과 C1은 서로 떨어진 눈이다. 어느 쪽에 먼저 백돌을 놓아도 자충이어서 둘 수 없다.",
  },
];

export function recordById(id) {
  return KIFU_DB.find((r) => r.id === id) || null;
}

export function coordToIndex(coord, size = 19) {
  if (!coord) return -1;
  const m = /^([A-HJ-T])(\d{1,2})$/i.exec(String(coord).trim().toUpperCase());
  if (!m) return -1;
  const x = COLS.indexOf(m[1]);
  const y = size - Number(m[2]);
  if (x < 0 || y < 0 || y >= size) return -1;
  return y * size + x;
}

function el(name, attrs = {}, text = null) {
  const node = document.createElementNS(NS, name);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined) continue;
    node.setAttribute(k, String(v));
  }
  if (text !== null) node.textContent = text;
  return node;
}

/**
 * 작은 판 도해. 수순 번호를 돌 위에 새겨 '착수'로 읽히게 한다.
 */
export function drawKifuBoard(svg, record, size = 19) {
  if (!svg || !record) return;
  svg.replaceChildren();
  const W = 244;
  const H = 244;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  const pad = 22;
  const gap = (W - pad * 2) / (size - 1);
  const at = (i) => ({ x: pad + (i % size) * gap, y: pad + ((i / size) | 0) * gap });

  const bg = el("rect", { x: 0, y: 0, width: W, height: H, rx: 10, fill: "rgba(20,14,8,0.55)" });
  svg.append(bg);
  for (let i = 0; i < size; i++) {
    const p = pad + i * gap;
    svg.append(el("line", { x1: pad, y1: p, x2: W - pad, y2: p, stroke: "rgba(200,161,94,0.18)", "stroke-width": 0.7 }));
    svg.append(el("line", { x1: p, y1: pad, x2: p, y2: H - pad, stroke: "rgba(200,161,94,0.18)", "stroke-width": 0.7 }));
  }
  const stars = size === 19
    ? [[3, 3], [9, 3], [15, 3], [3, 9], [9, 9], [15, 9], [3, 15], [9, 15], [15, 15]]
    : size === 13 ? [[3, 3], [9, 3], [3, 9], [9, 9], [6, 6]] : [[2, 2], [6, 2], [2, 6], [6, 6], [4, 4]];
  for (const [x, y] of stars) {
    const p = at(y * size + x);
    svg.append(el("circle", { cx: p.x, cy: p.y, r: 1.8, fill: "rgba(224,176,112,0.65)" }));
  }

  record.moves.forEach((mv, i) => {
    const idx = coordToIndex(mv.coord, size);
    if (idx < 0) return;
    const p = at(idx);
    const black = mv.color === BLACK;
    const r = gap * 0.46;
    svg.append(el("circle", {
      cx: p.x, cy: p.y, r,
      fill: black ? "#10141b" : "#f2ead7",
      stroke: black ? "rgba(122,178,255,0.55)" : "rgba(255,240,210,0.8)",
      "stroke-width": 0.9,
    }));
    svg.append(el("text", {
      x: p.x, y: p.y + r * 0.34, "text-anchor": "middle",
      "font-family": "SFMono-Regular, Roboto Mono, monospace",
      "font-size": Math.max(5, r * 0.95), "font-weight": 700,
      fill: black ? "#ffe9bd" : "#3a2a13",
    }, String(i + 1)));
  });
  svg.append(el("text", {
    x: W / 2, y: H - 6, "text-anchor": "middle",
    "font-size": 8, fill: "rgba(196,176,146,0.65)",
  }, `${size}줄 · 수순 ${record.moves.length}수 · 개념 도해`));
}
