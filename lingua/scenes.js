// Each exchange supplies one listening prompt, a speaking turn, a word in
// context, and a grammar exercise. Brackets mark the exact part to hide.
function turn(call, meaning, goal, answer, word, gloss, distractors, tip){
  const [,gap]=answer.match(/\[(.+?)\]/);
  return {call,meaning,goal,answer,reply:answer.replace('[','').replace(']',''),word,gloss,gap,distractors,tip};
}
export const scenes={
  cafe:{
    title:'카페', place:'카페에서 주문하기',role:'카페 직원',document:'River Café · 이용 안내',
    turns:[
      turn('What would you like to drink?', '어떤 음료를 드릴까요?', '아이스 라테 한 잔을 주문하세요.', 'I would like [an] iced latte, please.', 'iced', '얼음을 넣은', ['a','two'], 'iced의 첫소리가 모음이라서 an을 써요.'),
      turn('What size would you like?', '어떤 크기로 드릴까요?', '작은 컵으로 달라고 하세요.', '[A] small cup, please.', 'cup', '컵', ['An','Some'], 'small의 첫소리가 자음이고 컵 하나를 주문하므로 a를 써요.'),
      turn('Is that for here or to go?', '매장에서 드시나요, 가져가시나요?', '가져가겠다고 하세요.', 'I will take it [to] go.', 'take', '가지고 가다', ['for','at'], '음식을 포장해 갈 때는 to go를 붙여요.'),
      turn('Would you like anything else?', '더 필요하신 게 있나요?', '초콜릿 쿠키 두 개도 주문하세요.', 'Two chocolate [cookies], please.', 'chocolate', '초콜릿', ['cookie','a cookie'], '두 개니까 셀 수 있는 명사 cookie에 s를 붙입니다.'),
      turn('Do you need a receipt?', '영수증이 필요하신가요?', '영수증이 필요하다고 답하세요.', 'Yes, I [do]. Thank you.', 'receipt', '영수증', ['am','have'], 'Do you로 시작한 질문에는 Yes, I do라고 짧게 답할 수 있어요.')
    ],
    text:['We open at seven every morning.','Order at the counter and collect your drinks by the window.','Bring your own cup to save one dollar.'],
    questions:[
      ['몇 시에 문을 여나요?',0,'오전 7시','오전 8시','오후 7시'],
      ['음료를 받는 곳은 어디인가요?',1,'창가','주문대','출입구'],
      ['1달러를 아끼려면 어떻게 해야 하나요?',2,'개인 컵 가져오기','음료 두 잔 사기','포장 주문하기']
    ]
  },
  rail:{
    title:'기차역',place:'기차표 예매하기',role:'매표소 직원',document:'Central Station · 운행 공지',
    turns:[
      turn('Where are you going?', '어디로 가시나요?', '런던으로 간다고 답하세요.', 'I am [going] to London.', 'going to London', '런던으로 가는 중', ['go','goes'], '지금 가는 곳을 말할 때 am 뒤에 going을 붙입니다.'),
      turn('How many tickets do you need?', '표가 몇 장 필요한가요?', '표 한 장을 요청하세요.', 'I need one [ticket], please.', 'ticket', '승차권', ['tickets','a ticket'], 'one 다음에는 단수 명사 ticket을 씁니다.'),
      turn('When would you like to leave?', '언제 출발하시겠어요?', '정오 전에 떠나고 싶다고 하세요.', 'I would like [to leave] before noon.', 'noon', '정오', ['leave','to leaving'], '원하는 행동은 would like 뒤에 to와 동사원형을 붙여요.'),
      turn('Do you prefer a window seat?', '창가 좌석이 더 좋으세요?', '창가 좌석을 원한다고 하세요.', 'Yes, I prefer [a] window seat.', 'seat','좌석',['an','many'], 'window는 자음 소리로 시작하고 좌석 한 개를 말하므로 a를 써요.'),
      turn('Do you have any questions?', '궁금한 점이 있나요?', '기차가 몇 번 승강장에서 출발하는지 물어보세요.', 'Which platform [does] the train leave from?', 'platform','승강장',['do','is'], '주어 the train은 단수입니다. 일반동사 leave를 물을 때 does를 써요.')
    ],
    text:['The train to London now leaves from platform six.','It departs at eleven thirty, ten minutes later than planned.','Please show your ticket before you board.'],
    questions:[
      ['런던행 열차를 어디에서 타나요?',0,'6번 승강장','10번 승강장','11번 승강장'],
      ['원래 예정된 출발 시각은 언제인가요?',1,'11시 20분','11시 30분','11시 40분','변경된 11시 30분에서 늦어진 10분을 빼요.'],
      ['기차를 타기 전에 무엇을 보여 줘야 하나요?',2,'승차권','여권','영수증']
    ]
  },
  hotel:{
    title:'호텔',place:'호텔 체크인',role:'호텔 직원',document:'Pine Hotel · 객실 안내',
    turns:[
      turn('Do you have a reservation?', '예약하셨나요?', '예약자 이름이 김이라고 하세요.', 'Yes, the reservation is [under] Kim.', 'reservation','예약',['from','between'],'예약 명의를 말할 때 under 뒤에 이름을 붙입니다.'),
      turn('How long are you staying?', '며칠 묵으실 건가요?', '이틀 밤을 묵는다고 하세요.', 'I am staying [for] two nights.', 'two nights','이틀 밤',['since','until'],'기간에는 for를, 시작 시점에는 since를 써요.'),
      turn('Would you like a quiet room?', '조용한 방을 원하시나요?', '조용한 방이면 좋겠다고 하세요.', 'A quiet room [would] be great.', 'quiet','조용한',['does','is'],'제안을 정중하게 받아들일 때 would be great를 써요.'),
      turn('Do you need help with your bags?', '짐을 옮기는 걸 도와드릴까요?', '가방 하나뿐이라 괜찮다고 하세요.', 'No, thanks. I only [have] one bag.', 'bag','가방',['has','having'],'주어가 I이므로 현재 시제에서는 have를 씁니다.'),
      turn('Would you like a wake-up call?', '모닝콜을 원하시나요?', '아침 7시에 전화해 달라고 하세요.', 'Please call me [at] seven in the morning.', 'morning','아침',['on','in'],'정확한 시각 앞에는 at을 씁니다. 아침은 in the morning이라고 해요.')
    ],
    text:['Breakfast is served on the second floor from six to nine.','Check out by eleven in the morning.','After checkout, we can store your bags at the front desk for free.'],
    questions:[
      ['식당은 몇 층에 있나요?',0,'2층','6층','9층'],
      ['늦어도 언제까지 퇴실해야 하나요?',1,'오전 11시','오전 9시','오후 11시'],
      ['퇴실 후 무료로 이용할 수 있는 서비스는 무엇인가요?',2,'짐 보관','조식','공항 이동']
    ]
  },
  office:{
    title:'업무',place:'회의 일정 조율',role:'같이 일하는 동료',document:'Design Team · 회의 변경 메일',
    turns:[
      turn('Are you free on Friday?', '금요일에 시간 있으세요?', '금요일 오후에 시간이 된다고 하세요.', 'I am free [on] Friday afternoon.', 'free','시간이 되는',['at','to'],'특정 요일의 오후에는 on을 씁니다.'),
      turn('What time works for you?', '몇 시가 편하세요?', '세 시가 좋다고 하세요.', 'Three [works] for me.', 'works','일정이 맞다',['work','working'],'Three는 여기서 한 시각을 가리켜요. 단수이므로 works가 됩니다.'),
      turn('Where should we meet?', '어디에서 만날까요?', '로비에서 만나자고 하세요.', "Let's [meet] in the lobby.", 'lobby','로비',['to meet','meeting'],'함께 하자고 제안할 때 let us 뒤에 동사원형이 옵니다.'),
      turn('Can you bring the report?', '보고서를 가져오실 수 있나요?', '두 부를 가져가겠다고 하세요.', 'I will bring two [copies].', 'report','보고서',['copy','copys'],'copy는 자음 다음 y를 i로 바꾸고 es를 붙여 복수형을 만들어요.'),
      turn('Did you send the agenda?', '회의 안건을 보내셨나요?', '오늘 아침 이메일로 보냈다고 하세요.', 'Yes, I [sent] it by email this morning.', 'agenda','회의 안건',['send','sending'],'이미 보낸 일을 말할 때 send의 과거형인 sent를 씁니다.')
    ],
    text:['Our Friday meeting has moved from three to four.','We will meet in the studio instead of the lobby.','Please read the report before the meeting and bring one question.'],
    questions:[
      ['바뀐 회의 시작 시각은 언제인가요?',0,'4시','3시','5시'],
      ['최종 회의 장소는 어디인가요?',1,'스튜디오','로비','식당'],
      ['회의 전에 무엇을 준비하나요?',2,'보고서를 읽고 질문 하나 준비','회의록 두 부 인쇄','일정표 전송']
    ]
  }
};
