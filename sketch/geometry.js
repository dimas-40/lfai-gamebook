// Compare the paths by length, independent of the pen's sample rate or speed.
export function resample(points,n=96){
  if(points.length<2)return [];
  const d=[0];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i];d.push(d.at(-1)+Math.hypot(x-points[i-1][0],y-points[i-1][1]));
  }
  if(!(d.at(-1)>6))return [];
  let i=1;
  return Array.from({length:n},(_,k)=>{
    const goal=k*d.at(-1)/(n-1);
    while(i<d.length-1&&d[i]<goal)i++;
    const w=(goal-d[i-1])/(d[i]-d[i-1]||1);
    return points[i-1].map((x,j)=>x+(points[i][j]-x)*w);
  });
}
export const templates={
  arch:{name:'아치',point:t=>[55+330*t,295-175*Math.sin(Math.PI*t)]},
  leaf:{name:'잎사귀',point:t=>{
    const a=t*2*Math.PI;return [218-134*Math.cos(a)+39*Math.sin(a),220+126*Math.cos(a)+91*Math.sin(a)*(.66+.34*Math.abs(Math.sin(a)))];
  }},
  wave:{name:'물결',point:t=>[48+344*t,220-103*Math.sin(t*2*Math.PI)]},
  curl:{name:'소용돌이',point:t=>[220+(165-136*t)*Math.cos(t*3.5*Math.PI),220+(165-136*t)*Math.sin(t*3.5*Math.PI)]}
};
export function template(key){return resample(Array.from({length:241},(_,i)=>templates[key].point(i/240)))}
export function compare(target,path){
  const trace=resample(path,target.length);
  if(!trace.length)return null;
  const errors=trace.map(([x,y],i)=>Math.hypot(x-target[i][0],y-target[i][1]));
  const mean=errors.reduce((a,b)=>a+b,0)/errors.length;
  const worst=errors.indexOf(Math.max(...errors));
  return {trace,errors,worst,mean,score:Math.max(0,Math.round(100-mean*1.28))};
}
