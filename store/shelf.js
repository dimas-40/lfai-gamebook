import {books} from './books.js';
const $=id=>document.getElementById(id);
const memory=new Map();
const storageKey=book=>'lfai.gamebook.'+book.id+'.edition.'+book.edition;
function saved(book){
  const key=storageKey(book);
  if(memory.has(key))return memory.get(key);
  try{
    const value=localStorage.getItem(key);
    return value==='0'||value==='1'?Number(value):-1;
  }catch{return -1}
}
function commit(book,index){
  const key=storageKey(book);
  memory.set(key,index);
  try{localStorage.setItem(key,String(index))}
  catch{$('storage').textContent='저장 공간을 사용할 수 없어 현재 화면에서만 선택을 기억합니다.'}
}
function make(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
const themes=['전체',...new Set(books.map(b=>b.theme))];
let theme='전체',current;
function shelf(){
  const count=books.filter(b=>saved(b)>=0).length;
  $('progress').textContent=count+' / '+books.length+'권 플레이';
  for(const opt of $('filters').children)opt.ariaPressed=String(theme===opt.textContent);
  $('list').replaceChildren(...books.filter(b=>theme==='전체'||b.theme===theme).map(b=>{
    const card=make('a','');
    card.href='#'+b.id;
    if(current===b)card.setAttribute('aria-current','true');
    card.append(make('span',b.id.slice(1)),make('b',b.title),make('small',saved(b)>=0?'✓ 읽음':b.theme));
    card.onclick=()=>{if(location.hash===card.hash)openBook(true)};
    return card;
  }));
}
for(const label of themes){
  const button=make('button',label);
  button.onclick=()=>{theme=label;shelf()};
  $('filters').append(button);
}
function ornament(n){
  const art=$('ornament');
  art.replaceChildren();
  for(let i=0;i<25;i++){
    const ring=document.createElementNS('http://www.w3.org/2000/svg','ellipse');
    ring.setAttribute('ry',String(81-i*1.23));
    ring.setAttribute('rx',String(19+(n%6)*3+i*.72));
    ring.setAttribute('cy',String(5+8*Math.sin(i/9)));
    ring.setAttribute('transform','rotate('+(i*(5+n%8)+n*13)+')');
    art.append(ring);
  }
}
function openBook(move=false){
  const id=location.hash.slice(1);
  current=books.find(b=>b.id===id)||books[0];
  const b=current,num=b.id.slice(1);
  document.title=b.title+' · '+num+'권 · LFAI Gamebook Store';
  $('meta').textContent=num+'권　/　'+b.theme+'　·　게임북 '+b.edition+'판';
  $('name').textContent=b.title;
  $('no').textContent=num;
  $('premiere').hidden=b.id!=='v02';
  $('source').href=$('cover').href=b.source;
  $('cover').ariaLabel=b.title+' 원작 소개 열기';
  $('title').textContent=b.game;
  $('scene').textContent=b.scene;
  const neighbor=books[(books.indexOf(b)+1)%books.length];
  $('next').href='#'+neighbor.id;
  $('next').textContent=neighbor===books[0]?'첫 권으로 →':'다음 권 →';
  ornament(Number(num));
  function show(index){
    $('outcome').textContent=b.choices[index]?.[1]||'';
    [...$('choices').children].forEach((button,i)=>button.ariaPressed=String(i===index));
  }
  $('choices').replaceChildren(...b.choices.map(([label],i)=>{
    const btn=make('button',label);
    btn.prepend(make('span',i===0?'A':'B'));
    btn.onclick=()=>{commit(b,i);show(i);shelf()};
    return btn;
  }));
  show(saved(b));shelf();
  if(move){window.scrollTo(0,0);$('title').focus({preventScroll:true})}
}
addEventListener('hashchange',()=>{
  if(location.hash==='#shelf')$('shelf').scrollIntoView();
  else openBook(true);
});
openBook();
if(location.hash==='#shelf')$('shelf').scrollIntoView();
if(matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches){
  $('cover').onpointermove=e=>{
    const r=$('cover').getBoundingClientRect();
    $('cover').style.setProperty('--ry',(e.clientX-r.left)/r.width*26-17+'deg');
    $('cover').style.setProperty('--rx',7-(e.clientY-r.top)/r.height*14+'deg');
  };
  $('cover').onpointerleave=()=>{$('cover').style.cssText=''};
}
import('../assets/ghost/mark.js').then(m=>m.start($('seal'),matchMedia('(prefers-reduced-motion: reduce)').matches)).catch(()=>{});
