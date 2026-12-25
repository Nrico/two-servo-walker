// Rigid-body walker: one body, four feet moved by two servos, Coulomb stick-slip contact.
// Units: metre, kilogram, second, radian. x forward, y left, z up. Body origin = centre of mass at rest.
const D = Math.PI / 180;
export const G0 = {            // geometry (mm, degrees)
  L: 90,        // distance between the two servo axes at hub height
  hub: 38,      // hub height above the desk
  ff: 10, rf: -10, // how far each foot stands ahead of its own hub
  wf: 50, wr: 50, // half track, front and rear
  tf: 45, tr: 45, // axis lean from vertical: + leans the axis top backwards at the front, forwards at the rear
  comx: 0, comy: 0, comz: 12, // centre of mass: ahead of mid body, to its left, above hub
  m: 0.085, foot: 3.5,
};
export const C0 = { f: 1.2, Af: 25, Ar: 25, ph: 90, of: 0, or: 0 };
const rot = (a, th, v) => { // Rodrigues
  const c = Math.cos(th), s = Math.sin(th), d = (a[0]*v[0]+a[1]*v[1]+a[2]*v[2])*(1-c);
  return [v[0]*c+(a[1]*v[2]-a[2]*v[1])*s+a[0]*d, v[1]*c+(a[2]*v[0]-a[0]*v[2])*s+a[1]*d, v[2]*c+(a[0]*v[1]-a[1]*v[0])*s+a[2]*d];
};
const cr = (a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export function sim(g, c, o = {}) {
  g = { ...G0, ...g }; c = { ...C0, ...c };
  const { mu = 0.5, T = 8, dt = 1e-4, drag = 0, dragDir = null, lag = 0.03, trace = null, slope = 0, settle = 1 } = o;
  const r = g.foot/1e3, m = g.m, W = m*9.81, sl = slope*D;
  const af = [-Math.sin(g.tf*D),0,Math.cos(g.tf*D)], ar = [Math.sin(g.tr*D),0,Math.cos(g.tr*D)];
  const Hf = [(g.L/2-g.comx)/1e3,-g.comy/1e3,-g.comz/1e3], Hr=[(-g.L/2-g.comx)/1e3,-g.comy/1e3,-g.comz/1e3];
  const zf = -(g.hub-g.foot)/1e3;
  const F0 = [[g.ff,g.wf],[g.ff,-g.wf],[g.rf,g.wr],[g.rf,-g.wr]].map(p=>[p[0]/1e3,p[1]/1e3,zf]);
  const I=[m*(0.045**2+0.03**2)/3, m*(0.06**2+0.03**2)/3, m*(0.06**2+0.045**2)/3];
  let p=[0,0,(g.hub+g.comz)/1e3], q=[1,0,0,0], v=[0,0,0], w=[0,0,0];
  const kn=1500, cn=2*0.35*Math.sqrt(kn*m/2), kt=1500, ct=1.2;
  const anc=[null,null,null,null]; let th=[c.of*D,c.or*D], thp=[...th], ramp=0;
  let minClear=1e9; const belly=[[36,6,13.8],[36,-6,13.8],[-36,6,13.8],[-36,-6,13.8],[52,6,18],[-52,6,18],[0,8,14.4],[0,-8,14.4]].map(q=>[(q[0]-g.comx)/1e3,(q[1]-g.comy)/1e3,(q[2]-g.hub-g.comz)/1e3]); let maxTilt=0, slip=0, tq=[0,0], tqm=[0,0], lift=0, fell=false, nT=0; const lifts=[0,0,0,0];
  let start=null; const N=Math.round((T+settle)/dt);
  let tiltSum=0,tiltN=0;
  for(let n=0;n<N;n++){
    const t=n*dt-settle, env=t<0?0:Math.min(1,t*c.f*2), ph=2*Math.PI*c.f*Math.max(0,t);
    const cmd=[(c.of+env*(c.Af*Math.sin(ph)+(c.h1?c.h1*Math.sin(2*ph+c.p1*D):0)))*D,(c.or+env*(c.Ar*Math.sin(ph+c.ph*D)+(c.h2?c.h2*Math.sin(2*ph+c.p2*D):0)))*D];
    thp=[...th]; for(let k=0;k<2;k++) th[k]+= lag>0 ? (cmd[k]-th[k])*dt/lag : cmd[k]-th[k];
    const td=[(th[0]-thp[0])/dt,(th[1]-thp[1])/dt];
    const [a,b,cc,d]=q; const R=[1-2*(cc*cc+d*d),2*(b*cc-a*d),2*(b*d+a*cc),2*(b*cc+a*d),1-2*(b*b+d*d),2*(cc*d-a*b),2*(b*d-a*cc),2*(cc*d+a*b),1-2*(b*b+cc*cc)];
    const M=u=>[R[0]*u[0]+R[1]*u[1]+R[2]*u[2],R[3]*u[0]+R[4]*u[1]+R[5]*u[2],R[6]*u[0]+R[7]*u[1]+R[8]*u[2]];
    let F=[-W*Math.sin(sl),0,-W*Math.cos(sl)], Tq=[0,0,0]; tq=[0,0];
    const ww=M(w), pos=[];
    for(let i=0;i<4;i++){
      const k=i<2?0:1, ax=k?ar:af, H=k?Hr:Hf, e=rot(ax,th[k],F0[i]);
      const pb=[H[0]+e[0],H[1]+e[1],H[2]+e[2]], ve=cr(ax,e);
      const rw=M(pb), vr=M([ve[0]*td[k],ve[1]*td[k],ve[2]*td[k]]), z=p[2]+rw[2]-r, x=p[0]+rw[0], y=p[1]+rw[1];
      const cp=[rw[0],rw[1],rw[2]-r]; const vv=cr(ww,cp); const V=[v[0]+vv[0]+vr[0],v[1]+vv[1]+vr[1],v[2]+vv[2]+vr[2]];
      if(trace) pos.push([x*1e3,y*1e3,z*1e3]);
      if(z<0){
        const fn=Math.max(0,-kn*z-cn*V[2]);
        if(!anc[i]) anc[i]=[x,y];
        let fx=-kt*(x-anc[i][0])-ct*V[0], fy=-kt*(y-anc[i][1])-ct*V[1]; const ft=Math.hypot(fx,fy), lim=mu*fn;
        if(ft>lim){ const s=lim/(ft||1); fx*=s; fy*=s; anc[i]=[x+fx/kt,y+fy/kt]; if(t>0) slip+=Math.hypot(V[0],V[1])*dt; }
        const f=[fx,fy,fn]; F=[F[0]+fx,F[1]+fy,F[2]+fn]; const tt=cr(cp,f); Tq=[Tq[0]+tt[0],Tq[1]+tt[1],Tq[2]+tt[2]];
        const aw=M(ax), arm=M(e); const te=cr(arm,f); tq[k]+=te[0]*aw[0]+te[1]*aw[1]+te[2]*aw[2];
      } else { anc[i]=null; if(t>1) lifts[i]=Math.max(lifts[i],z*1e3); }
    }
    if(drag){ // cable pulls at the tail: opposite to motion, or in a fixed world direction
      let dd=dragDir; if(!dd){ const s=Math.hypot(v[0],v[1])+1e-3; dd=[-v[0]/s,-v[1]/s]; }
      const tail=M((o.cableAt??[0,0,52-g.hub-g.comz]).map(u=>u/1e3)), f=[dd[0]*drag,dd[1]*drag,0]; F=[F[0]+f[0],F[1]+f[1],F[2]]; const tt=cr(tail,f); Tq=[Tq[0]+tt[0],Tq[1]+tt[1],Tq[2]+tt[2]];
    }
    for(let k=0;k<3;k++){ v[k]+=F[k]/m*dt; p[k]+=v[k]*dt; }
    const Tb=[R[0]*Tq[0]+R[3]*Tq[1]+R[6]*Tq[2],R[1]*Tq[0]+R[4]*Tq[1]+R[7]*Tq[2],R[2]*Tq[0]+R[5]*Tq[1]+R[8]*Tq[2]];
    const gy=cr(w,[I[0]*w[0],I[1]*w[1],I[2]*w[2]]); for(let k=0;k<3;k++) w[k]+=(Tb[k]-gy[k])/I[k]*dt;
    const h=dt/2; const nq=[a-h*(b*w[0]+cc*w[1]+d*w[2]),b+h*(a*w[0]+cc*w[2]-d*w[1]),cc+h*(a*w[1]-b*w[2]+d*w[0]),d+h*(a*w[2]+b*w[1]-cc*w[0])];
    const nn=Math.hypot(...nq); q=nq.map(u=>u/nn);
    const tilt=Math.acos(Math.min(1,R[8]))/D; if(tilt>60||!isFinite(p[0])){fell=true;break;}
    if(t>0){ maxTilt=Math.max(maxTilt,tilt); tiltSum+=tilt;tiltN++; if(n%20===0) for(const b of belly) minClear=Math.min(minClear,(p[2]+R[6]*b[0]+R[7]*b[1]+R[8]*b[2])*1e3); tqm=tqm.map((u,k)=>Math.max(u,Math.abs(tq[k]))); }
    if(!start&&t>=0) start={p:[...p],yaw:Math.atan2(R[3],R[0])};
    if(start){ let y=Math.atan2(R[3],R[0]); const l=start.last??start.yaw; let dy=y-l; if(dy>Math.PI)dy-=2*Math.PI; if(dy<-Math.PI)dy+=2*Math.PI; start.acc=(start.acc??0)+dy; start.last=y; start.path=(start.path??0)+(v[0]*Math.cos(y)+v[1]*Math.sin(y))*dt; }
    if(trace&&n%50===0) trace.push({t,p:p.map(u=>u*1e3),yaw:start?.acc/D||0,tilt,th:th.map(u=>u/D),feet:pos,tq:[...tq]});
  }
  if(fell||!start) return {fell:true,fwd:0,yaw:0,maxTilt:90,slip:1e3,torque:[0,0],lifts,clear:0};
  return { fell:false, fwd:start.path*1e3/T, dx:(p[0]-start.p[0])*1e3/T, dy:(p[1]-start.p[1])*1e3/T, yaw:start.acc/D/T, maxTilt, meanTilt:tiltSum/tiltN, slip:slip*1e3/T, torque:tqm.map(u=>u*1e3), lifts, clear:minClear };
}

// The printed design: 18 degree servo lean, 90 mm between axes, feet 54 mm out. Masses from the CAD model.
export const FINAL = { tf:18, tr:18, ff:6, rf:-6, wf:54, wr:54, L:90, hub:40, comx:0, comy:-1, comz:-7, m:0.057, foot:3.5 };
