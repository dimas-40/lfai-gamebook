// Evaluate a set of legal interception points against an ensemble of incoming shots.
// Readbacks run on another turn of the event loop. The CPU never blocks on the GPU.
import {clamp,reflect} from './rink.js';
export const PARAMS=32;
export function defensiveScores(input){
  const [x,z,u,v,keeper,line,bias]=input;
  const eta=clamp((line+z)/Math.max(.2,-v),0,1.4);
  return Float32Array.from({length:PARAMS},(_,i)=>{
    const position=(i-15.5)*.16;
    let sum=0;
    for(let j=0;j<32;j++){
      const sample=reflect(x+(u+(j-15.5)*.028+bias*.16)*eta);
      const d=sample-position;
      sum+=1/(1+4*d*d);
    }
    return sum-.17*Math.abs(keeper-position)-.12*Math.abs(position);
  });
}
const wgsl=`
@group(0) @binding(0) var<storage, read> s: array<f32>;
@group(0) @binding(1) var<storage, read_write> scores: array<f32>;
@compute @workgroup_size(32) fn evaluate(@builtin(global_invocation_id) id: vec3<u32>){
  let dt=clamp((s[5]+s[1])/max(.2,-s[3]),0.,1.4);
  let pos=(f32(id.x)-15.5)*.16;
  var sum=0.;
  for(var j=0u;j<32u;j++){
    let x=s[0]+(s[2]+(f32(j)-15.5)*.028+s[6]*.16)*dt;
    let period=11.06;
    let modx=(x+2.765)-floor((x+2.765)/period)*period;
    let projected=2.765-abs(modx-5.53);
    let d=projected-pos;
    sum+=1./(1.+4.*d*d);
  }
  scores[id.x]=sum-.17*abs(s[4]-pos)-.12*abs(pos);
}`;
export function best(scores){
  return (scores.indexOf(Math.max(...scores))-15.5)*.16;
}
export async function analyzer(device){
  const module=device.createShaderModule({code:wgsl,label:'Ghost intercept'});
  const pipeline=await device.createComputePipelineAsync({layout:'auto',compute:{module,entryPoint:'evaluate'}});
  const size=4*PARAMS,make=(size,usage)=>device.createBuffer({size,usage});
  const input=make(28,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_DST);
  const out=make(size,GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC);
  const read=make(size,GPUBufferUsage.COPY_DST|GPUBufferUsage.MAP_READ);
  const bg=device.createBindGroup({layout:pipeline.getBindGroupLayout(0),entries:[input,out].map((buffer,binding)=>({binding,resource:{buffer}}))});
  return async values=>{
    device.queue.writeBuffer(input,0,new Float32Array(values));
    const command=device.createCommandEncoder(),pass=command.beginComputePass();
    pass.setPipeline(pipeline);pass.setBindGroup(0,bg);pass.dispatchWorkgroups(1);pass.end();
    command.copyBufferToBuffer(out,0,read,0,size);
    device.queue.submit([command.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    try{return new Float32Array(read.getMappedRange().slice(0))}finally{read.unmap()}
  };
}
export function defensiveCoach(getGame,show){
  let compute=null,busy=false,next=0,revision=0;
  return {
    async connect(device){
      const generation=++revision;compute=null;show('CPU');
      if(!device)return;
      try{
        const run=await analyzer(device);
        const trial=[-.32,2.8,4.57,-6.12,-1.1,3.23,.5],gpu=await run(trial),reference=defensiveScores(trial);
        if(generation!==revision||!gpu.every((v,i)=>Math.abs(v-reference[i])<.002))return;
        compute=run;show('GPU');
      }catch{}
    },
    async update(now){
      const g=getGame(),b=g.puck;
      if(busy||now<next||g.phase!=='running'||b.v>=-.3||b.z< -2.4||g.mode==='team'||g.style!=='adaptive')return;
      busy=true;next=now+120;
      const f=g.personal;
      const values=[b.x,b.z,b.u,b.v,g.pads[1].x,3.234,(f.right-f.left)/(f.hits+2)];
      const at=g.bounce,elapsed=g.elapsed;
      try{
        let scores;
        try{if(compute)scores=await compute(values)}catch{compute=null;show('CPU')}
        if(!scores)scores=defensiveScores(values);
        if(g===getGame()&&g.phase==='running'&&at===g.bounce&&g.elapsed-elapsed<.18){
          g.guard={x:best(scores),at,elapsed};
        }
      }finally{busy=false}
    }
  };
}
