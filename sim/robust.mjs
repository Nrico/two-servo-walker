// Monte Carlo robustness: random desk grip, servo lag, trim error, amplitude error, cable pull, weight and slope.
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {sim,FINAL} from './walker.mjs';
import {readFileSync} from 'node:fs';
export function mc(x,n=24,o={},f=1.2){let sd=99;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/2**32},u=(a,b)=>a+rnd()*(b-a);const out=[];
 for(let i=0;i<n;i++){const an=u(0,6.283);const g={...FINAL,m:u(.052,.075),comy:u(-3,2),comx:u(-3,3),comz:u(-9,-3)};
  out.push(sim(g,{f,of:x[0]+u(-4,4),or:x[1]+u(-4,4),Af:x[2]*u(.9,1.05),Ar:x[3]*u(.9,1.05),ph:x[4]+u(-12,12),h1:x[5],p1:x[6],h2:x[7],p2:x[8]},{T:4,dt:2e-4,mu:u(.2,.9),lag:u(.03,.09),drag:u(0,.03),dragDir:[Math.cos(an),Math.sin(an)],slope:u(-1,1),...o}));}
 const q=(k)=>{const a=out.map(r=>r[k]).sort((a,b)=>a-b);return [a[Math.floor(n*.1)],a[n>>1],a[Math.floor(n*.9)]].map(v=>+v.toFixed(0))};
 return {falls:out.filter(r=>r.fell).length,fwd:q('fwd'),yaw:q('yaw'),tilt:q('maxTilt'),clear:q('clear')};}
if(isMainThread&&process.argv[1].endsWith('robust.mjs')){const L=JSON.parse(process.argv[2]);const n=+(process.argv[3]||24);const r=[];let next=0;await Promise.all([...Array(8)].map(()=>new Promise(k=>{const w=new Worker(new URL(import.meta.url),{workerData:n});const go=()=>next<L.length?w.postMessage([next,L[next++]]):w.terminate();w.on('message',([i,m])=>{r[i]=m;go()});w.on('exit',k);go()})));L.forEach((x,i)=>console.log(JSON.stringify(x),JSON.stringify(r[i])));
}else if(typeof workerData==='number')parentPort.on('message',([i,x])=>parentPort.postMessage([i,mc(x,workerData)]));
