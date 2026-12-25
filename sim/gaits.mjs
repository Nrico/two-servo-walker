// Tune arc and turn-on-the-spot gaits for their near-worst case under random errors (robust.mjs). About 45 s.
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {mc} from './robust.mjs';
const LIM=42,V=[['of',-28,28],['or',-28,28],['Af',5,32],['Ar',5,32],['ph',-180,180],['h1',0,16],['p1',-180,180],['h2',0,16],['p2',-180,180]];
const G={arc:r=>2*Math.min(r.yaw[0],25)+.5*Math.min(r.fwd[0],45),spin:r=>2*r.yaw[0]+.5*r.yaw[1]-.4*Math.max(Math.abs(r.fwd[0]),Math.abs(r.fwd[2]))};
function score(x,goal){const a=Math.abs(x[0])+x[2]+x[5],b=Math.abs(x[1])+x[3]+x[7];if(a>LIM||b>LIM)return -300-a-b;const r=mc(x,8,{T:2.6});return G[goal](r)-100*r.falls-1.5*Math.max(0,r.tilt[2]-14);}
if(isMainThread&&process.argv[1].endsWith('gaits.mjs')){await Promise.all(['arc','arc','arc','spin','spin','spin','spin','spin'].map((goal,i)=>new Promise(k=>{const w=new Worker(new URL(import.meta.url),{workerData:{i,goal}});w.on('message',m=>{const x=m.x.map(v=>Math.round(v));console.log(m.goal,m.s.toFixed(1),JSON.stringify(x),JSON.stringify(mc(x,24)))});w.on('exit',k)})));
}else if(workerData?.goal){const {i,goal}=workerData;let sd=i*104729+91;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/2**32};for(let k=0;k<9;k++)rnd();const N=16;
 let P=[...Array(N)].map(()=>V.map(([k,a,b])=>a+rnd()*(b-a)));if(goal==='arc'){P=P.map(p=>p.map((v,k)=>k===5||k===7?0:v));P[0]=[15,-12,26,30,150,0,0,0,0];}else P[0]=[15,12,5,10,-118,16,-93,14,60];const har=goal==='spin'||i===2;let S=P.map(x=>score(x,goal));const end=Date.now()+42e3;
 while(Date.now()<end)for(let i=0;i<N&&Date.now()<end;i++){const p=()=>P[Math.floor(rnd()*N)],best=P[S.indexOf(Math.max(...S))],a=p(),b=p(),c=p(),base=rnd()<.4?best:a;const y=P[i].map((v,k)=>{if(!har&&(k===5||k===7))return 0;if(rnd()<.8){let u=base[k]+.6*(b[k]-c[k]);const [,lo,hi]=V[k];return u<lo?lo+rnd()*(v-lo):u>hi?hi-rnd()*(hi-v):u}return v});const s=score(y,goal);if(s>S[i]){S[i]=s;P[i]=y}}
 const j=S.indexOf(Math.max(...S));parentPort.postMessage({goal,x:P[j],s:S[j]});}
