const drinks = {
  latte: {name:'iced latte', ko:'아이스 라테', other:'tea'},
  tea: {name:'iced tea', ko:'아이스티', other:'latte'}
};

export function cafe({state,button,say,advance,finish,page}) {
  if (!state.drink) {
    page('What would you like?', '아이스 라테 또는 아이스티', '내 차례 · 음료 주문');
    for(const [key,drink] of Object.entries(drinks)) {
      button('An ' + drink.name + ', please.', () => {
        state.drink = key;
        advance('Here you go! An iced ' + (key === 'latte' ? 'tea' : 'latte') + '. 주문한 음료가 맞는지 살펴봐.');
      });
    }
    return;
  }
  const ordered = drinks[state.drink];
  const given = state.step === 1 ? ordered.other : state.drink;
  const cup = '<div aria-hidden="true" class="cup '+given+'"><i></i><i></i><i></i></div>';
  page(cup + '<b>' + drinks[given].name + '</b>', '주문한 음료 · '+ordered.ko, state.step === 1 ? '내 차례 · 잘못 온 주문' : '주문 정정 완료');
  if(state.step === 1) {
    button('Yes, thank you.', () => say('그대로 받으면 ' + drinks[given].ko + '야. 네가 주문한 ' + ordered.ko + '를 다시 말해 볼래?'));
    button('Sorry, I ordered an ' + ordered.name + '.', () => advance('My mistake. Here’s your ' + ordered.name + '! 이미 주문한 걸 말할 때는 ordered를 써.'));
  } else finish();
}
