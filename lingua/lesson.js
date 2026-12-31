import {charts} from './chart.js';

export function lessons(script){
  const course=charts[script];
  return ['basic','blend'].flatMap(mode=>course[mode].map(card=>({
    ...card,mode,key:mode+'/'+card.label
  })));
}
export function restore(script,raw){
  const all=lessons(script);
  const valid=key=>all.some(c=>c.key===key);
  const read=k=>Array.isArray(raw?.[k])?new Set(raw[k].filter(valid)):new Set();
  return {seen:read('seen'),stars:read('stars')};
}
export function lessonCards(script,mode,stars){
  return lessons(script).filter(c=>mode==='review'?stars.has(c.key):c.mode===mode);
}
export function readingOf(script,card){
  const target=card.contrast&&charts[script].lang!=='ja'?card.contrast:card.shown;
  const hint=charts[script].lang==='ja'?card.reading:'/'+card.reading+'/';
  return {target,hint,display:card.hint+'　'+hint};
}
export function forAgent(script,card){
  const {system,title}=charts[script],{target,hint}=readingOf(script,card);
  return [
    '링구아 발음 수업입니다. '+system+'의 '+title+'를 눈으로 보고 소리 내어 읽는 연습을 합니다.',
    '지금 보는 글자 또는 표현은 「'+card.shown+'」입니다. 읽기 예시는 「'+target+'」 '+hint+'입니다.',
    '이 문맥에서 나는 소리를 설명하고, 음성 출력이 가능하면 예시를 천천히 한 번, 자연스럽게 한 번 읽어 주세요.',
    '헷갈리기 쉬운 소리 하나와 비교한 뒤 비슷한 예시 한 개로 읽기를 연습시켜 주세요. 철자 입력이나 쓰기는 생략하세요.',
    '제 음성은 아직 제공되지 않았습니다. 발음을 들은 것처럼 평가하지 말아 주세요.'
  ].join('\n');
}

// Pair lookalikes, nearby sounds and different spellings of the same sound.
const pairs={
  hira:['あお','いり','えん','うつ','ぬめ','れね','わね','はほ','るろ','きさ','しち','すむ','へえ','おを'],
  kata:['シツ','ソン','クケ','コユ','アマ','スヌ','ナメ','ワウ','チテ','フラ','オヲ'],
  ru:['РП','ВБ','НМ','СЦ','ШЩ','ЫИ','ЁЕ','УЮ','АЯ','ЭЕ','ЪЬ','ЗЖ','ЧШ','КГ','ТД'],
  la:['CG','VF','BV','CK','QU','IU','PX','AE','OU','IY','TD','LR'],
  el:['ΡΠ','ΒΦ','ΔΘ','ΓΧ','ΗΙ','ΙΥ','ΟΩ','ΞΨ','ΖΣ','ΛΡ','ΜΝ','ΚΓ']
};
export function contrasts(script){
  const pool=charts[script].basic;
  return pairs[script].map(pair=>Array.from(pair,glyph=>pool.find(card=>card.label.startsWith(glyph))));
}
