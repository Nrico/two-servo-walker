// Differential-evolution search over a front/back-symmetric walker. 8 parallel islands, ~45 s.
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {sim} from './walker.mjs';
const V=[['t',-60,60],['ff',-15,25],['w',42,58],['L',76,96],['hub',38,50],['A',14,30],['ph',0,180],['so',-26,26],['sr',-26,26]];
export const LIM=42;
export const geo=o=>({tf:o.t,tr:o.t,ff:o.ff,rf:-o.ff,wf:o.w,wr:o.w,L:o.L,hub:o.hub,comz:-14,m:.06});
const split=x=>{const o={};V.forEach(([k],i)=>o[k]=x[i]);return o};
export function gap(o){ // least front-rear foot gap for any two angles inside +-LIM (each reaches inward the same)
  let mn=1e9;for(let a=-LIM;a<=LIM;a+=2){const c=Math.cos(a*Math.PI/180),s=Math.sin(a*Math.PI/180);mn=Math.min(mn,o.L/2+o.ff*c-o.w*s, o.L/2+o.ff*c+o.w*s)}return 2*mn;}
export function score(x,full){const o=split(x),g=geo(o),c={f:1.2,Af:o.A,Ar:o.A,ph:o.ph};const O={T:3,dt:2e-4,lag:.05};
  if(Math.max(Math.abs(o.so),Math.abs(o.sr))+o.A>LIM)return -200-Math.abs(o.so);const gp=gap(o);if(gp<10)return -150+gp;
  const a=[.3,.8].map(mu=>sim(g,c,{...O,mu})); const d=sim(g,c,{...O,mu:.5,drag:.05});
  const t=sim(g,{...c,of:o.so,or:o.sr},{...O,mu:.5}); if([...a,d,t].some(r=>r.fell))return -100;
  const fw=Math.min(...a.map(r=>Math.abs(r.fwd)),Math.abs(d.fwd)), tilt=Math.max(...a.map(r=>r.maxTilt)), sl=a.reduce((s,r)=>s+r.slip,0)/2, tq=Math.max(...a.flatMap(r=>r.torque),...t.torque),lift=Math.min(...a.flatMap(r=>r.lifts));
  const s=Math.min(fw,70)+1.2*Math.min(Math.abs(t.yaw),35)-.06*sl-1.0*Math.max(0,tilt-10)-.4*Math.max(0,tq-45)-.4*Math.max(0,t.maxTilt-14)-8*Math.max(0,5-lift);
  return full?{s,fw,yaw:t.yaw,turnFwd:t.fwd,tilt,sl,tq,gp,a:a.map(r=>[r.fwd,r.yaw]),drag:d.fwd,lifts:a[1].lifts,pp:1.2*2*Math.PI*o.A}:s;}
if(isMainThread){const n=8;const res=[];await Promise.all([...Array(n)].map((_,i)=>new Promise(r=>{const w=new Worker(new URL(import.meta.url),{workerData:i});w.on('message',m=>res.push(m));w.on('exit',r)})));
  res.sort((a,b)=>b.s-a.s);for(const {x} of res){const f=score(x,true);console.log(V.map(([k],i)=>k+'='+x[i].toFixed(0)).join(' '));console.log('   ',JSON.stringify(f,(k,v)=>typeof v==='number'?+v.toFixed(1):v));}
}else if(typeof workerData==='number'){let sd=workerData*7919+13;const rnd=()=>{sd=(sd*1664525+1013904223)>>>0;return sd/2**32};for(let i=0;i<9;i++)rnd();
  const N=20;const B=V.map(v=>[...v]);if(workerData<4)B[0][1]=2;else B[0][2]=-2; // half the islands lean each way
  let P=[...Array(N)].map(()=>B.map(([k,a,b])=>a+rnd()*(b-a))),S=P.map(x=>score(x));const end=Date.now()+45e3;
  while(Date.now()<end)for(let i=0;i<N;i++){const p=()=>P[Math.floor(rnd()*N)],best=P[S.indexOf(Math.max(...S))],a=p(),b=p(),c=p();const base=rnd()<.4?best:a;const y=P[i].map((v,k)=>{if(rnd()<.8){let u=base[k]+.6*(b[k]-c[k]);const [,lo,hi]=B[k];return u<lo?lo+rnd()*(v-lo):u>hi?hi-rnd()*(hi-v):u}return v});const s=score(y);if(s>S[i]){S[i]=s;P[i]=y}}
  const j=S.indexOf(Math.max(...S));parentPort.postMessage({x:P[j],s:S[j]});}
