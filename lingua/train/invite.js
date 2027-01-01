import {key,restore,result} from './route.js';

function label(){
  const stage=document.querySelector('#premiere em');
  try{
    const state=restore(JSON.parse(localStorage.getItem(key)));
    stage.textContent=result(state)?'결말과 복습 →':state.steps.length?(state.steps.length+1)+'장 이어하기 →':'첫 장 열기 →';
  }catch{}
}
label();
addEventListener('pageshow',label);
addEventListener('storage',e=>{if(!e.key||e.key===key)label()});
