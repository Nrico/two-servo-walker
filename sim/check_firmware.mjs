// Reads the gait table out of the firmware source and walks it, at the firmware's starting step rate and at 1.2.
import {readFileSync} from 'node:fs'; import {mc} from './robust.mjs'; 
const src=readFileSync(new URL('../firmware/src/main.cpp',import.meta.url),'utf8'); let bad=0;
const want={FORWARD:[1,0],BACK:[-1,0],SPIN_L:[0,1],SPIN_R:[0,-1],CURVE_L:[1,1],CURVE_R:[1,-1],BACK_L:[-1,1],BACK_R:[-1,-1]};
for(const m of src.matchAll(/const Gait (\w+)\s*=\s*\{"[^"]*",([^}]*)\}/g)){if(!want[m[1]])continue;const [cF,aF,hF,pF,cR,aR,phR,hR,pR]=m[2].split(',').map(Number);
 const peak=Math.max(Math.abs(cF)+aF+hF,Math.abs(cR)+aR+hR);
 for(const f of [.9,1.2]){const r=mc([cF,cR,aF,aR,phR,hF,pF,hR,pR],16,{},f);const [d,y]=want[m[1]];
  const ok=r.falls===0&&peak<=42&&(d?d*r.fwd[1]>30:Math.abs(r.fwd[1])<12)&&(y?y*r.yaw[1]>5:Math.abs(r.yaw[1])<3);if(!ok)bad++;
  console.log(ok?'ok  ':'BAD ',m[1].padEnd(8),f+' Hz','peak',peak,'fwd',r.fwd.join('/'),'mm/s  turn',r.yaw.join('/'),'deg/s');}}
process.exit(bad?1:0);
