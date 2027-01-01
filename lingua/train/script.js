// English segments are the units of the reconstruction puzzle and its audio script.
const option=(label,time,parts,meaning,tip)=>({label,time,parts:parts.split('|'),line:parts.replaceAll('|',' '),meaning,tip});
const call=(line,ko)=>({line,ko});
export const acts=[
 {title:'역 안의 카페',speaker:'바리스타',cue:'english',goal:'밤 9시 런던행 막차를 타야 해요. 출발 전, 마실 것을 고르세요.',
  calls:[call('Good evening. What can I get you?','어서 오세요. 무엇을 드릴까요?')],
  answers:[
    option('따뜻한 차',1,'Could I|have a cup|of tea, please?','차 한 잔 주시겠어요?','Could I have로 정중하게 주문을 시작해요.'),
    option('아이스 라테',3,'I’d like|an iced latte,|please.','아이스 라테 한 잔 주세요.','iced는 모음 소리로 시작해요. 앞에 an을 붙여요.')]},
 {title:'창가의 빈자리',speaker:'바리스타',cue:'speaking',goal:'비를 맞으며 갈지, 잠시 창가에서 마시고 갈지 정하세요.',
  calls:[call('Here’s your tea. Is that for here or to go?','차 나왔습니다. 여기서 드세요, 가져가세요?'),
         call('One iced latte. Will you have it here or take it with you?','아이스 라테 나왔어요. 여기서 드세요, 가져가세요?')],
  answers:[
    option('가져가기',0,'I’ll take|it|to go.','가지고 갈게요.','to go를 붙이면 포장해 달라는 뜻이 돼요.'),
    option('창가에서 마시기',4,'I’ll have|it|here, thanks.','여기서 마실게요. 고마워요.','여기서 먹거나 마신다고 할 때 have it here를 써요.')]},
 {title:'누군가의 책',speaker:'바리스타',cue:'speaking',goal:'《탱고의 첫걸음》이 남겨져 있어요. 표지 안쪽에 오늘 밤 공연 티켓이 꽂혀 있습니다.',
  calls:[call('Excuse me. Is this your book by the counter?','실례합니다. 계산대 옆의 이 책이 손님 건가요?'),
         call('Is that your book on the window seat?','창가 자리에 놓인 책이 손님 건가요?')],
  answers:[
    option('분실물 센터로 직접 가기',3,'No,|I’ll take it|to lost and found.','아니요. 제가 분실물 센터에 가져갈게요.','lost and found는 잃어버린 물건을 맡기고 찾는 곳이에요.'),
    option('직원에게 맡기기',1,'No,|could you keep it|here, please?','아니요. 여기 보관해 주시겠어요?','Could you 다음에 부탁할 행동을 넣어요.')]},
 {title:'바뀐 승강장',speaker:'역 안내 방송',cue:'listening',goal:'표에는 6번이라고 적혀 있어요. 방송을 듣고 어느 승강장으로 갈지 답하세요.',
  calls:[call('Attention, please. The London train now leaves from platform nine, not platform six.','알려 드립니다. 런던행 열차는 이제 6번이 아닌 9번 승강장에서 출발합니다.')],
  answers:[
    option('6번으로 가서 확인',2,'Is platform six|still|the right one?','아직도 6번 승강장이 맞나요?','still은 ‘여전히’예요. 방송은 now와 not으로 바뀐 장소를 알려 줬어요.'),
    option('9번으로 바로 이동',0,'I need|to get to|platform nine.','9번 승강장으로 가야 해요.','get to 뒤에 도착할 장소를 붙여요.')]},
 {title:'마지막 갈림길',speaker:'역무원',cue:'listening',goal:'9번 승강장까지 갈 길을 고르세요. 밤 9시 정각에 문이 닫혀요.',
  calls:[call('You need platform nine. The stairs take three minutes. The lift takes five.','9번으로 가셔야 해요. 계단은 3분, 승강기는 5분 걸려요.'),
         call('Platform nine is upstairs. Three minutes by the stairs or five by the lift.','9번은 위층이에요. 계단으로 3분, 승강기로 5분 걸려요.')],
  answers:[
    option('계단',3,'I’ll take|the stairs,|thank you.','계단으로 갈게요. 고맙습니다.','여러 계단을 함께 가리켜 the stairs라고 해요.'),
    option('승강기',5,'I’ll wait|for|the lift.','승강기를 기다릴게요.','무언가를 기다릴 때 wait for를 써요. 영국에서는 승강기를 lift라고 해요.')]}
];
export const endings={
 dance:{title:'열차 안의 첫 춤',line:'That’s my book! Thank you for turning it in.',ko:'제 책이에요! 맡겨 주셔서 고마워요.',story:'책을 되찾은 무용수가 건너편 좌석에 앉습니다. 열차가 움직이자 그가 손끝으로 탱고의 첫 박자를 짚어 줍니다.'},
 letter:{title:'창 너머의 인사',line:'We found the owner. Have a lovely trip!',ko:'주인을 찾았어요. 좋은 여행 되세요!',story:'카페 직원이 책 주인과 함께 승강장에 나와 손을 흔듭니다. 창밖의 두 사람이 빗속에서 천천히 멀어집니다.'},
 rain:{title:'비가 그치는 아침',line:'The last train has left. The first train leaves at six.',ko:'막차는 떠났습니다. 첫차는 6시에 출발해요.',story:'창 너머로 마지막 객차의 불빛이 사라집니다. 카페로 돌아온 당신은 새벽 첫차를 기다리며 내일의 경로를 다시 그립니다.'}
};
export function recordings(){
 const lines={};
 acts.forEach((a,i)=>{
  a.calls.forEach((c,j)=>lines['q'+i+j]=c.line);
  a.answers.forEach((o,j)=>lines['r'+i+j]=o.line);
 });
 for(const [id,e] of Object.entries(endings))lines[id]=e.line;
 return lines;
}
