export const hz=n=>440*2**((n-69)/12);
export const note=n=>['도','도♯','레','레♯','미','파','파♯','솔','솔♯','라','라♯','시'][n%12]+(Math.floor(n/12)-1);
export const cents=(f,target)=>1200*Math.log2(f/target);
// Cumulative mean normalized difference, then fractional-lag interpolation.
// Decimate in pairs at 44/48 kHz. Reuse the scratch buffers across frames.
export function detector(rate,length=4096){
  const dec=Math.max(1,Math.floor(rate/20000)),sr=rate/dec;
  const buffer=new Float32Array(Math.floor(length/dec));
  const start=Math.max(2,Math.floor(sr/1000)),end=Math.ceil(sr/65);
  const work=new Float32Array(end+1),window=Math.min(Math.floor(sr*.048),buffer.length-end);
  if(window<end)throw Error('분석 구간이 너무 짧습니다.');
  return raw=>{
    let e=0,dc=0;
    for(let i=0;i<window+end;i++){
      let v=0;for(let j=0;j<dec;j++)v+=raw[i*dec+j];v/=dec;
      buffer[i]=v;e+=v*v;dc+=v;
    }
    const volume=Math.sqrt(Math.max(0,e/(window+end)-(dc/(window+end))**2));
    if(!(volume>.006))return null;
    let total=0;
    work[0]=1;
    for(let lag=1;lag<=end;lag++){
      let sum=0;
      for(let i=0;i<window;i++){const d=buffer[i]-buffer[i+lag];sum+=d*d}
      total+=sum;work[lag]=total?lag*sum/total:1;
      const k=lag-1;
      if(k>=start&&work[k]<.14&&work[k]<=work[k-1]&&work[k]<work[lag]){
        const adjustment=.5*(work[k-1]-work[lag])/(work[k-1]+work[lag]-2*work[k]);
        const pitch=sr/(k+adjustment);
        if(pitch>=65&&pitch<=1000)return {pitch,volume,quality:1-work[k]};
      }
    }
    return null;
  };
}
const median=values=>{const a=values.slice().sort((x,y)=>x-y),i=a.length>>1;return a.length%2?a[i]:(a[i-1]+a[i])/2};
export function summarize(samples){
  let first,last,streak=0,best=0;
  const voiced=[];
  for(const [time,d] of samples){
    if(Number.isFinite(d))voiced.push(d);
    if(!Number.isFinite(d)||Math.abs(d)>25){first=last=null;streak=0;continue}
    if(first==null||time-last>.16)first=time;
    last=time;streak=last-first;best=Math.max(best,streak);
  }
  if(voiced.length<6)return null;
  const center=median(voiced),wobble=median(voiced.map(x=>Math.abs(x-center)));
  return {center,wobble,best,clip:Math.abs(center)>25?(center>0?'sharp':'low'):wobble>15||best<1?'drift':'steady'};
}
