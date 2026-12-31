// A subject owns its rules. The host owns navigation, feedback and the current tutor.
export const subjects = {
  go: {
    name: '바둑', label: 'BADUK', title: '포석부터 한 수씩',
    lead: '나는 흑돌, 상대는 백돌로 둡니다.',
    action: '19줄 대국', target: '수 읽기', next: 'math'
  },
  math: {
    name: '수학', label: 'MATH', title: '등식의 균형 맞추기',
    lead: '한 줄씩 풀고 처음 식에 넣어 검산합니다.',
    action: '함께 풀기', target: '일차방정식', next: 'english'
  },
  english: {
    name: '영어', label: 'ENGLISH', title: '영어로 카페에서 주문하기',
    lead: '주문한 음료와 받은 음료를 비교해 보세요.',
    action: '주문하기', target: '카페 영어', next: 'go'
  }
};
export const subjectKey = value => Object.hasOwn(subjects, value) ? value : 'go';
