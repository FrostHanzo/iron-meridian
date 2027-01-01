// Hills, banks and dips. Maps are laid out flat; this then raises the ground and everything standing on it.
// Anything built (houses, decks, stairs, water) keeps a level pad, and the ground runs smoothly from pad to pad.
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// u and v run -1..1 across the map. ['x',a,b,h] climbs h from u=a to u=b, ['z',a,b,h] the same north to south,
// ['o',u,v,ru,rv,h] is a round hill, or a hollow when h is below zero.
export const RELIEF={
  relay:[['z',-.45,.55,2.6],['o',0,0,.42,.55,1.3],['o',-.9,-.7,.35,.5,1.2],['o',.9,.7,.35,.5,-1]],sunny:[['o',0,0,.42,1.6,-1.5],['o',-1,.8,.3,.6,.8],['o',1,-.8,.3,.6,.8]],casa:[['z',-.75,.55,3.4],['o',.6,-.4,.35,.5,1]],
  checkpoint:[['z',.85,-.6,2.4],['o',0,.05,.35,.5,1.1],['o',-.9,.6,.35,.6,1.2]],terminal:[['o',0,0,.72,2.4,1.5],['o',-.95,.7,.3,.6,1],['o',.95,-.7,.3,.6,1]],backstreets:[['x',-.85,.85,2.6],['z',-.7,.7,1.3]],
  overpass:[['o',0,0,.5,.62,-1.9],['x',-.9,.9,1.4],['z',.9,.3,.9]],neon:[['x',-.75,.75,2.4],['z',.8,-.8,1]],whiteout:[['o',0,0,.5,.7,1.7],['z',-.9,.75,2.2]],medina:[['z',.9,-.8,3.1],['x',-.9,.9,1.1]],
  mayday:[['x',-.25,.8,2.6],['z',.9,-.7,1.7],['o',-.1,-.1,.22,.35,-.8]],kumo:[['o',-.6,-.6,.52,.75,3.4],['o',.62,.5,.5,.7,2],['o',.6,-.7,.4,.5,1.2],['o',-.6,.6,.36,.5,1]],drywell:[['o',0,0,.55,.55,1.2],['o',-.85,-.85,.6,.6,1.6],['o',.9,.9,.6,.6,1.6]],
  proving:[['x',.1,.8,2],['o',-.5,.55,.5,.6,1.8],['o',-.2,-.8,.4,.5,1]],radome:[['o',.52,.5,.62,.8,2.3],['o',-.62,-.7,.55,.65,1.4]],lastchance:[['z',.05,.5,1.8],['o',-.65,-.7,.4,.55,1.5],['o',.6,-.75,.4,.55,1.1]],
  blockd:[['x',-.35,-.85,-1.8],['x',.4,.8,1.7],['z',.45,.9,1],['z',-.5,-.9,1.3]],catalyst:[['o',0,0,.5,.62,-1.5],['x',-.9,.9,1.2],['o',-.7,.8,.4,.5,1.2],['o',.7,-.8,.4,.5,1.2]],hollow:[['z',-.12,-.75,2.8],['z',.12,.75,2.2],['x',-.8,.8,.9]],
  cutlass:[['x',.12,.62,3.2],['x',-.15,-.55,1.1],['o',.75,-.6,.3,.5,1]],livefire:[['z',.2,.75,1.4],['o',-.1,-.7,.4,.5,.9],['x',.5,.9,.8]],finca:[['z',-.95,-.35,1.9],['z',0,.65,1.2],['o',.68,.1,.35,.8,1.3],['o',-.8,.2,.35,.7,1.1]],
  greyworks:[['x',-.85,.75,2],['z',.85,-.8,1.7]],lionsgate:[['o',0,0,.62,.62,-1.3],['x',-.9,.9,1],['z',.9,-.9,1]],
  brevelle:[['z',.6,-.7,2.4],['x',-.9,.9,1.2],['o',.32,-.44,.16,.2,-1.1],['o',-.85,.7,.35,.5,1]],siroc:[['x',-.7,.35,2.4],['o',.75,.6,.4,.6,1.2],['z',-.5,-.95,1]],highwater:[['z',.1,.62,-2.8],['z',-.2,-.6,-.9],['x',.45,.95,2],['x',-.45,-.95,1.6]],
  perihelion:[['x',.42,1,2.6],['x',-.42,-1,2.6]],luzia:[['x',-.85,.85,2.2],['z',-.35,-.9,1.6],['z',.3,.8,-.9]],skyrail:[['x',-.8,.85,2],['z',.2,.85,1.5],['o',-.8,-.7,.4,.5,1.2]]};
const LIM=.46; // steepest ground, rise over run
export function lift(w){const R=RELIEF[w.def.id];if(!R)return;const S=1,m=16,gx0=Math.floor(w.x0)-m,gz0=Math.floor(w.z0)-m,nx=Math.ceil(w.x1)+m-gx0+1,nz=Math.ceil(w.z1)+m-gz0+1,cx=(w.x0+w.x1)/2,cz=(w.z0+w.z1)/2,hx=(w.x1-w.x0)/2,hz=(w.z1-w.z0)/2;
  const T=(x,z)=>{const u=Math.max(-1,Math.min(1,(x-cx)/hx)),v=Math.max(-1,Math.min(1,(z-cz)/hz));let h=0;for(const r of R){if(r[0]==='x')h+=r[3]*(r[1]<r[2]?ss(r[1],r[2],u):ss(-r[1],-r[2],-u));else if(r[0]==='z')h+=r[3]*(r[1]<r[2]?ss(r[1],r[2],v):ss(-r[1],-r[2],-v));else{const d=Math.hypot((u-r[1])/r[3],(v-r[2])/r[4]);h+=r[5]*(1-ss(.35,1,d))}}return h*(hx>45?1.4:1.2)+.16*Math.sin(x*.31+1)*Math.cos(z*.27)};
  // everything that has to stay level, as boxes on the plan
  const rig=[],E=1.15;for(const[o,s]of w.houses||[]){const a=o.x0*s,b=o.x1*s,c=o.z0*s,d=o.z1*s;rig.push([Math.min(a,b)-E,Math.min(c,d)-E,Math.max(a,b)+E,Math.max(c,d)+E])}for(const q of w.level||[])rig.push(q);
  for(const b of w.boxes){if(b.mat==='clip'||b.y0<-.5||b.mat==='cloth')continue;const l=b.x1-b.x0,d=b.z1-b.z0;if(b.y0>1.9&&l*d>.5&&b.y0<9||Math.min(l,d)>1.7&&l*d>11&&b.y1>.25)rig.push([b.x0-.7,b.z0-.7,b.x1+.7,b.z1+.7])}
  // pads that touch are one pad
  const P=[],par=rig.map((_,i)=>i),find=i=>{while(par[i]!==i)i=par[i]=par[par[i]];return i};for(let i=0;i<rig.length;i++)for(let j=i+1;j<rig.length;j++){const a=rig[i],b=rig[j];if(a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1])par[find(i)]=find(j)}
  const G=new Map();rig.forEach((q,i)=>{const r=find(i);(G.get(r)||G.set(r,{q:[],h:0,a:0}).get(r)).q.push(q)});for(const g of G.values()){for(const q of g.q){const a=(q[2]-q[0])*(q[3]-q[1]);g.h+=T((q[0]+q[2])/2,(q[1]+q[3])/2)*a;g.a+=a}g.h/=g.a;P.push(g)}
  // neighbours too close for a gentle bank meet half way
  const gap=(a,b)=>{let m=1e9;for(const p of a.q)for(const q of b.q){const dx=Math.max(0,p[0]-q[2],q[0]-p[2]),dz=Math.max(0,p[1]-q[3],q[1]-p[3]);m=Math.min(m,Math.hypot(dx,dz))}return m};const near=[];for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++){const d=gap(P[i],P[j]);if(d<14)near.push([P[i],P[j],Math.max(0,d-1)*LIM*.82])}
  for(let k=0;k<400;k++)for(const[a,b,mx]of near){const d=a.h-b.h,e=Math.abs(d)-mx;if(e>0){const t=a.a+b.a,s=Math.sign(d)*e;a.h-=s*b.a/t;b.h+=s*a.a/t}}
  const H=new Float32Array(nx*nz),fix=new Uint8Array(nx*nz),I=(i,j)=>j*nx+i;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=gx0+i,z=gz0+j;let ws=0,hs=0,md=1e9,on=null;for(const g of P)for(const q of g.q){const dx=Math.max(0,q[0]-x,x-q[2]),dz=Math.max(0,q[1]-z,z-q[3]),d=Math.hypot(dx,dz);if(d<=1){on=g}if(d<md)md=d;if(d<9){const v=1/(d*d+.2);ws+=v;hs+=v*g.h}}
    if(on){H[I(i,j)]=on.h;fix[I(i,j)]=1}else{const t=ss(0,8,md),h=T(x,z);H[I(i,j)]=ws?h*t+hs/ws*(1-t):h}}
  const N=[[1,0],[-1,0],[0,1],[0,-1]];for(let k=0;k<90;k++)for(let q=0;q<nx*nz;q++){const n=k&1?nx*nz-1-q:q;if(fix[n])continue;const i=n%nx,j=n/nx|0;if(!i||!j||i===nx-1||j===nz-1)continue;let s=0,lo=-1e9,hi=1e9;for(const[a,b]of N){const h=H[n+a+b*nx];s+=h;lo=Math.max(lo,h-LIM);hi=Math.min(hi,h+LIM)}let h=H[n];if(k<26)h=h*.55+s/4*.45;H[n]=lo>hi?s/4:Math.min(hi,Math.max(lo,h))}
  // the lowest ground is level zero, and past the walls it runs back down to it
  let mn=1e9;for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=gx0+i,z=gz0+j;if(x>=w.x0&&x<=w.x1&&z>=w.z0&&z<=w.z1)mn=Math.min(mn,H[I(i,j)])}
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const x=gx0+i,z=gz0+j,d=Math.hypot(Math.max(0,w.x0-1-x,x-w.x1-1),Math.max(0,w.z0-1-z,z-w.z1-1));H[I(i,j)]=Math.max(0,H[I(i,j)]-mn)*(1-ss(0,13,d))}
  let mx=0;for(const h of H)if(h>mx)mx=h;w.hMax=mx;w.hf={H,nx,nz,x0:gx0,z0:gz0};
  // the ground under your feet: two flat triangles in every square metre, the same ones that are drawn
  w.H=(x,z)=>{let a=x-gx0,b=z-gz0;a=a<0?0:a>nx-1.001?nx-1.001:a;b=b<0?0:b>nz-1.001?nz-1.001:b;const i=a|0,j=b|0,n=j*nx+i;a-=i;b-=j;return a+b<=1?H[n]+(H[n+1]-H[n])*a+(H[n+nx]-H[n])*b:H[n+nx+1]+(H[n+nx]-H[n+nx+1])*(1-a)+(H[n+1]-H[n+nx+1])*(1-b)};
  // raise the collision, cutting long things into short pieces where the ground slopes under them
  const old=w.boxes;w.boxes=[];w.grid=w.grid.map(()=>[]);const tk=w.thk;w.s=1;for(const b of old){w.thk=b.thick;const add=(x0,z0,x1,z1,h)=>{const q=w.col(x0,b.y0+h-(b.y0<=.05?.6:0),z0,x1,b.y1+h,z1,b.mat,b.pen);q.f0=b.y0;q.f1=b.y1;return q};
    if(b.mat==='clip'&&!b.hi){const q=w.col(b.x0,-20,b.z0,b.x1,60,b.z1,'clip');q.f0=b.y0;q.f1=b.y1;continue}if(b.y0<-.5){w.gmat0=b.mat;continue}
    const l=b.x1-b.x0,d=b.z1-b.z0,h=w.H((b.x0+b.x1)/2,(b.z0+b.z1)/2);let v=0;const kx=Math.max(1,Math.ceil(l/1)),kz=Math.max(1,Math.ceil(d/1));for(let i=0;i<=kx;i++)for(let j=0;j<=kz;j++)v=Math.max(v,Math.abs(w.H(b.x0+l*i/kx,b.z0+d*j/kz)-h));if(v<.09||Math.max(l,d)<1.3){add(b.x0,b.z0,b.x1,b.z1,h);continue}
    const ax=l>1.3?Math.ceil(l/.9):1,az=d>1.3?Math.ceil(d/.9):1;for(let i=0;i<ax;i++)for(let j=0;j<az;j++){const x0=b.x0+l*i/ax,x1=b.x0+l*(i+1)/ax,z0=b.z0+d*j/az,z1=b.z0+d*(j+1)/az;add(x0,z0,x1,z1,w.H((x0+x1)/2,(z0+z1)/2))}}w.thk=tk;
  w.gbox={x0:-1e3,y0:-60,z0:-1e3,x1:1e3,y1:0,z1:1e3,mat:w.gmat0||w.gmat,pen:0,st:0,ground:1};
  // and everything you can see
  for(const k in w.parts){const p=w.parts[k].p,n=w.parts[k].n;for(let i=0;i<p.length;i+=3){const x=p[i],z=p[i+2],y=w.H(x,z);p[i+1]+=y;if(n[i+1]>.4){const e=.5,a=(w.H(x-e,z)-w.H(x+e,z)),b=(w.H(x,z-e)-w.H(x,z+e));if(a||b){const X=n[i]+a*n[i+1],Z=n[i+2]+b*n[i+1],l=Math.hypot(X,n[i+1],Z);n[i]=X/l;n[i+1]/=l;n[i+2]=Z/l}}}}
  for(const l of w.lamps)l[1]+=w.H(l[0],l[2]);for(const s of w.signs)s.y+=w.H(s.x,s.z);for(const s of w.spawns)s.y+=w.H(s.x,s.z);for(const z of w.zones)z.y+=w.H(z.x,z.z);for(const b of w.bushes)b.y=w.H(b.x,b.z)}
// flat sheets on the ground, cut on the same square-metre lines as the height map so nothing pokes through
export function sheet(P,x0,z0,x1,z1,y,col,sc){const cut=(a,b)=>{const l=[a];for(let q=Math.floor(a)+1;q<b;q++)if(q-a>.004&&b-q>.004)l.push(q);l.push(b);return l},X=cut(x0,x1),Z=cut(z0,z1),b=P.p.length/3,w=X.length;for(const z of Z)for(const x of X){P.p.push(x,y,z);P.n.push(0,1,0);P.c.push(...col);P.u.push(x/sc,-z/sc)}for(let j=0;j<Z.length-1;j++)for(let i=0;i<w-1;i++){const a=b+j*w+i;P.i.push(a,a+w,a+1,a+1,a+w,a+w+1)}}
// where a line of sight or a bullet meets the hillside
export function hitGround(w,ox,oy,oz,dx,dy,dz,max){const f=t=>oy+dy*t-w.H(ox+dx*t,oz+dz*t);let a=0,b=max;if(dy>1e-6){const t=(w.hMax-oy)/dy;if(t<0)return-1;b=Math.min(b,t+.01)}else if(dy<-1e-6){const t=(w.hMax-oy)/dy;if(t>0)a=Math.min(b,t)}else if(oy>w.hMax)return-1;if(a>=b)return-1;const h=Math.hypot(dx,dz),st=h<.02?b-a:.8/h;let t=a,y=f(t);while(y<=0&&t<a+.45){t+=.08;if(t>b)return-1;y=f(t)}if(y<=0)return a>0?a:-1;while(t<b){const n=Math.min(b,t+st),q=f(n);if(q<=0){let lo=t,hi=n;for(let i=0;i<9;i++){const m=(lo+hi)/2;f(m)>0?lo=m:hi=m}return lo}t=n;y=q}return-1}
