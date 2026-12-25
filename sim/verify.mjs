// Final gait table, checked with errors (robust.mjs) and against a steady cable pull. node verify.mjs
import {sim,FINAL} from './walker.mjs'; import {mc} from './robust.mjs';
const flip=x=>[-x[0],-x[1],x[2],x[3],x[4],x[5],x[6]+180,x[7],x[8]+180]; // mirror left-right
export const GAITS={forward:[0,0,28,28,140,0,0,0,0],back:[0,0,28,28,-140,0,0,0,0],arcL:[15,-14,24,27,146,0,0,0,0],spinL:[15,10,5,13,-103,16,-91,16,51]};
GAITS.arcR=flip(GAITS.arcL);GAITS.spinR=flip(GAITS.spinL);{const x=GAITS.arcL;GAITS.backL=[x[1],x[0],x[3],x[2],-x[4],0,0,0,0];GAITS.backR=flip(GAITS.backL);}
if(process.argv[1].endsWith('verify.mjs')){
 console.log('gait: 10th percentile, median, 90th percentile over 40 random cases');
 for(const k in GAITS)console.log(k.padEnd(8),JSON.stringify(mc(GAITS[k],40)));
 console.log('steady cable pull against forward travel, at the USB socket: mm/s');
 const c=x=>({f:1.2,of:x[0],or:x[1],Af:x[2],Ar:x[3],ph:x[4],h1:x[5],p1:x[6],h2:x[7],p2:x[8]});
 for(const mu of [.2,.4,.7])console.log('  grip',mu,[0,.02,.05,.08,.12,.16].map(d=>{const r=sim(FINAL,c(GAITS.forward),{T:5,dt:2e-4,lag:.05,mu,drag:d,dragDir:[-1,0]});return Math.round(d*102)+' g: '+(r.fell?'falls':r.fwd.toFixed(0))}).join('   '));
 console.log('step rate, grip 0.5:',[.6,.9,1.2,1.5,1.8].map(f=>{const r=sim(FINAL,{...c(GAITS.forward),f},{T:5,dt:2e-4,lag:.05});return f+' Hz: '+r.fwd.toFixed(0)}).join('   '));
 const r=sim(FINAL,c(GAITS.forward),{T:5,dt:1e-4,lag:.05,mu:.9});console.log('peak servo load at grip 0.9 (N·mm):',r.torque.map(t=>t.toFixed(0)).join(', '),' foot lift (mm):',r.lifts.map(t=>t.toFixed(1)).join(', '));
}
