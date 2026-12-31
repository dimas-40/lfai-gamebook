import {createScorer} from '../vendor/pronunciada/index.mjs';
import {evidence} from './voice-check.js';

self.onmessage=async({data:{reference,pcm}})=>{
  let scorer;
  try{
    const target=(await (await fetch('./targets.json')).json())[reference];
    if(!target)throw Error();
    // Cache only fixed model assets. No recordings are stored or posted.
    const path=name=>new URL('../vendor/pronunciada/'+name,import.meta.url).href;
    scorer=await createScorer({lang:'en',model:path('pronunciada.onnx'),bundle:path('pronunciada-en.bin')});
    postMessage({status:'소리와 단어 위치를 비교하고 있어요.'});
    const result=scorer.score(pcm,target);
    postMessage({result:evidence(result)});
  }catch{postMessage({error:true})}
  finally{scorer?.free()}
};
