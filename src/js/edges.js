// Edges you can go over. A map gets one only where the place itself has one: the canyon a desert station sits on, the sea
// below a cliff villa, a harbour quay, the gorge under a dam, the rim of a roof. The edge runs the whole length of an outer
// lane, so that lane is both a way round and a risk, and one lookout hangs out over it.
// place() runs while a map is being built, cut() once the ground has its final shape, scene() draws the cliff and what is below.
import * as THREE from 'three';import {getMat,TEXSCALE} from './textures.js';import {make} from './ladders.js';
export const DEEP=-60;
// T: how far the map grows outward to make the cliff lane. w: how much the edge wanders. wall, tint: the cliff face. below: what is
// down there. far: a canyon's other side. at, h, out: the lookout. rail: what is left of the fence. floor: height of the bottom
export const EDGE={
  relay:{T:8,w:1,rock:1,wall:'concrete',tint:0xd89a66,below:'mist',far:46,floor:-27,at:6,h:7.4,out:3.4,look:'crane',rail:'posts'},
  casa:{T:7.5,w:.6,rock:1,wall:'concrete',tint:0xe0cca8,below:'sea',floor:-20,at:-18,h:6.8,out:3,look:'terrace',rail:'stucco'},
  whiteout:{T:8,w:1.2,rock:1,wall:'snow',tint:0xdfeaf4,below:'sea',floor:-20,at:12,h:7.8,out:3.6,look:'crane',rail:'posts'},
  kumo:{T:7,w:0,rock:0,wall:'stone',tint:0x8a9080,below:'mist',far:60,floor:-27,at:-4,h:7,out:3.2,look:'stage',rail:'stone'},
  neon:{T:7,w:0,wall:'concrete',tint:0x8a94a8,below:'sea',floor:-13,at:4,h:8.4,out:3.4,look:'crane',rail:'bollards'},
  highwater:{T:7,w:0,wall:'concrete',tint:0xb8b8b0,below:'mist',far:52,floor:-27,at:10,h:7.4,out:3.6,look:'crane',rail:'rail'},
  cutlass:{T:8,w:1.3,rock:1,wall:'concrete',tint:0xb09c78,below:'sea',floor:-16,at:2,h:7,out:3.4,look:'stage',rail:'posts'},
  perihelion:{T:5,w:0,wall:'panel',tint:0x8a969e,below:'space',floor:-26,at:0,h:7,out:5,look:'dock',rail:'rail'},
  mirabeau:{roof:1,T:0,w:0,below:'street',floor:-26}};
export const edgeOf=id=>EDGE[id]||null;
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// where the ground stops, for any x. It bites in around the lookout and closes up towards the corners
export function line(w,x){const e=w.edge,X=Math.min(-w.x0,w.x1),k=1-ss(X-20,X-5,Math.abs(x)),g=w.look?w.look[0]:e.at;let d=.5;if(e.w)d+=k*(1.1+e.w*(.9*Math.sin(x*.19+1)+.55*Math.sin(x*.47+2.2)+.28*Math.sin(x*1.13))*(.3+.7*ss(3,9,Math.abs(x-g))));if(e.w)d=Math.max(.3,d);return w.z1-d}
// ---- the lookout ----
function lookout(w,x,z,e){const R=1.35,h=e.h,o=e.out,c=e.look,wd=c==='stage'||c==='terrace',pm=c==='terrace'?'stucco':wd?'wood':'steel',pc={crane:0xb0923c,terrace:0xf2ead8,stage:0x6a4c34,dock:0xb8c0c6}[c],bm=c==='dock'?'panel':c==='terrace'?'tile':'wood',bc={crane:0x8e7a60,terrace:0xe8d4b4,stage:0xa88058,dock:0xd4d8da}[c];
  const B=(a,y0,b,c1,y1,d,m,t,col=true)=>col?w.B(x+a,y0,z+b,x+c1,y1,z+d,m,t):w.V(x+a,y0,z+b,x+c1,y1,z+d,m,t),t=wd?.13:.08;
  if(c==='terrace'){for(const a of[-1,1])for(const b of[-1,1]){const u=a*(R-.22),v=b*(R-.22);B(u-.22,0,v-.22,u+.22,h-.5,v+.22,'stucco',0xeee0c4);B(u-.28,0,v-.28,u+.28,.35,v+.28,'stone',0xcabfa6,false);B(u-.28,h-.72,v-.28,u+.28,h-.5,v+.28,'stone',0xcabfa6,false)}B(-R-.06,h-.5,-R-.06,R+.06,h-.14,R+.06,'stucco',0xeee0c4);for(const s of[-1,1])B(s>0?R-.3:-R,0,-R+.44,s>0?R:-R+.3,.85,R-.44,'stucco',0xeee0c4)}
  else{for(const a of[-1,1])for(const b of[-1,1]){const u=a*(R-t),v=b*(R-t);B(u-t,0,v-t,u+t,h+(c==='stage'?2.5:1),v+t,pm,pc);B(u-.2,0,v-.2,u+.2,.08,v+.2,'concrete',0xa8a49a,false)}
    for(let y=1.2;y<h-.6;y+=1.7){for(const s of[-1,1]){B(s*(R-t)-.04,y,-R,s*(R-t)+.04,y+.09,R,pm,pc,false);const L=Math.hypot(2*R,1.5);w.G(new THREE.BoxGeometry(L,.06,.06),pm,pc,x+s*(R-t),y+.8,z,Math.PI/2,1,1,1,0,s*Math.atan2(1.5,2*R))}B(-R,y,R-.1,R,y+.09,R,pm,pc,false)}}
  B(-R,h-.14,-R,R,h,R,bm,bc);for(const s of[-1,1])B(s>0?R-.06:-R,h+.1,-R,s>0?R:-R+.06,h+.92,R,pm,pc);for(const s of[-1,1]){B(s>0?.6:-R,h+.1,R-.06,s>0?R:-.6,h+.92,R,pm,pc);B(s>0?.5:-R,h+.1,-R,s>0?R:-.5,h+.92,-R+.06,pm,pc)}
  // the arm over the drop
  const a=.62;B(-a,h-.1,R,a,h,R+o,bm,bc);B(-a,h,R+o-.16,a,h+.012,R+o,'plain',0xd8702a,false);
  if(c==='crane'||c==='dock'){for(const s of[-1,1]){B(s*a-.05,h-.34,R-.4,s*a+.05,h-.1,R+o,pm,pc,false)}for(let q=0;q<o;q+=.9)B(-a,h-.3,R+q,a,h-.22,R+q+.08,pm,pc,false);
    if(c==='crane'){B(-.09,h+.9,-R,.09,h+4.2,-R+.18,pm,pc,false);const L=Math.hypot(3.1,o+2*R);for(const s of[-1,1])w.G(new THREE.BoxGeometry(.04,.04,L),'plain',0x2a2c2e,x+s*a*.5,h+2.5,z+o/2,0,1,1,1,Math.atan2(3.1,o+2*R),0);w.G(new THREE.CylinderGeometry(.03,.03,4.4,6),'plain',0x2a2c2e,x+a+.05,h-2.4,z+R+o-.5);w.G(new THREE.TorusGeometry(.16,.05,8,14,4.4),'metal',0xd8702a,x+a+.05,h-4.75,z+R+o-.5)}}
  if(c==='stage'||c==='terrace')for(const s of[-1,1])w.G(new THREE.BoxGeometry(.13,.13,Math.hypot(o*.8,1.7)),c==='terrace'?'stone':pm,c==='terrace'?0xcabfa6:pc,x+s*a*.8,h-1.0,z+R+o*.4,0,1,1,1,-Math.atan2(1.7,o*.8),0);
  if(c==='stage'){const y=h+2.5,S=R+.55;B(-R,y-.1,-R,R,y,R,pm,pc);const g=new THREE.ConeGeometry(S*1.42,1.15,4,1);g.rotateY(Math.PI/4);w.G(g,'roof',0x5a6068,x,y+.57,z)}
  make(w,x,z-R-.02,0,-1,0,h);const l=w.ladders[w.ladders.length-1];l.open=1;l.high=1;(w.keep=w.keep||[]).push([x-R-1,z-R-2.2,x+R+1,w.z1]);w.look=[x,z,h,o]}
export function place(w){const e=w.edge;if(!e)return;w.s=1;const X=Math.min(-w.x0,w.x1),id=w.def.id;w.ladders=w.ladders||[];
  if(e.roof){roofs(w);return}
  // somewhere clear near the spot it was drawn for
  const R=1.35;let b=null,bs=1e9;for(let x=-X*.6;x<X*.6;x+=.5){w.look=[x];const z=Math.floor(line(w,x)*4)/4-R-.25;if(w.overlap(x,.06,z,R+.5,9)||w.overlap(x,.1,z-R-1.2,.9,2.2)||w.spawns.some(s=>Math.hypot(s.x-x,s.z-z)<5))continue;const s=Math.abs(x-e.at);if(s<bs){bs=s;b=[x,z]}}
  w.look=null;if(b)lookout(w,...b,e);const K=w.keep=w.keep||[];K.push([w.x0,w.z1-5.4,w.x1,w.z1]);
  // what is left of the fence: short runs with gaps to go through
  const r=()=>w.rnd(),near=x=>w.look&&Math.abs(x-w.look[0])<2.6;let n=0;for(let x=-X+2.5;x<X-3;){const L=e.rail==='stucco'||e.rail==='stone'?3+r()*3.5:e.rail==='rail'?4+r()*4:1;if(!near(x)&&!near(x+L)&&!near(x+L/2)){const a=Math.min(line(w,x),line(w,x+L),line(w,x+L/2))-.18,hw=Math.abs(line(w,x)-line(w,x+L))<1.2;
      if(e.rail==='stucco'&&hw){w.B(x,0,a-.3,x+L,.82,a,'stucco',0xf2ead8);w.V(x-.05,.82,a-.36,x+L+.05,.92,a+.06,'stone',0xe0d4ba)}
      else if(e.rail==='stone'){w.B(x,0,a-.42,x+L,.72,a,'stone',0xb8b4a8);w.V(x-.04,.72,a-.47,x+L+.04,.84,a+.05,'concrete',0xa8a69c)}
      else if(e.rail==='rail'){for(let q=0;q<=L;q+=L/Math.ceil(L/2))w.V(x+q-.035,0,a-.07,x+q+.035,1.02,a,'metal',id==='perihelion'?0xe0e4e6:0x9a9c98);for(const y of[.5,.98])w.V(x,y,a-.06,x+L,y+.06,a-.01,'metal',id==='perihelion'?0xe0e4e6:0x9a9c98);w.col(x,0,a-.08,x+L,1.04,a,'metal',1)}
      else if(e.rail==='bollards'){w.G(new THREE.CylinderGeometry(.16,.2,.55,14),'metal',0x3a3e42,x+.5,.27,a-.5);w.G(new THREE.SphereGeometry(.22,14,8),'metal',0x3a3e42,x+.5,.58,a-.5);w.col(x+.3,0,a-.7,x+.7,.75,a-.3,'metal')}
      else if(hw){const t=(n++%5)*.03-.06;w.V(x-.05,0,a-.1,x+.05,1.05+t,a,'wood',0x8a745a);w.col(x-.05,0,a-.1,x+.05,1.05,a,'wood',1);if(r()<.55)w.G(new THREE.CylinderGeometry(.015,.015,2.6,5).rotateZ(Math.PI/2),'plain',0x5a4a38,x+1.3,.85,a-.05,0,1,1,1,0,(r()-.5)*.16)}}
    x+=L+(e.rail==='posts'?1.6:e.rail==='bollards'?6:3+r()*3)}
  // loose rock along a natural rim, low enough to step on
  if(e.w){const g=rock();for(let x=-X+1;x<X-1;x+=1.1+r()*1.6){if(near(x)&&r()<.7)continue;const k=.28+r()*.5;w.G(g,e.wall==='snow'?'snow':'concrete',e.tint,x,-.02-k*.15,line(w,x)+.05,r()*6,k*1.3,k*.55,k)}}}
let RK=null;const rock=()=>RK||(RK=(()=>{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.82+.2*Math.sin(x*3.3+y*2)*Math.cos(z*2.9+x);p.setXYZ(i,x*k,y*k,z*k)}g.computeVertexNormals();return g})());
// a hotel roof: a low parapet, missing in places, and two window cleaners' cradles hung off the side
function roofs(w){const{x0,z0,x1,z1}=w,T=.4,gap=[],r=()=>w.rnd();const run=(ax,c,a,b,s)=>{let q=a;while(q<b){const L=Math.min(b-q,7+r()*6);const B=(u,v,y0,y1,d,m,t,col)=>{const f=col?w.B:w.V,l=Math.min(c,c+s*d),h=Math.max(c,c+s*d);ax==='x'?f.call(w,u,y0,l,v,y1,h,m,t):f.call(w,l,y0,u,h,y1,v,m,t)};B(q,q+L,0,.40,T,'stone',0xd8d0c0,1);B(q-.04,q+L+.04,.40,.46,T+.06,'stone',0xe8e0d0);q+=L;if(q<b-4){gap.push([ax,c,q,s]);q+=2.2}}};
  run('x',z0,x0,x1,1);run('x',z1,x0,x1,-1);run('z',x0,z0+T,z1-T,1);run('z',x1,z0+T,z1-T,-1);
  // the cradles: at roof level, past the parapet, on two davits each
  w.cradle=[];for(const s of[-1,1]){const G=gap.filter(g=>g[0]==='x'&&g[3]===-s&&!w.overlap(g[2]+1.1,.1,g[1]-s*2.2,1.2,2.2)).sort((a,b)=>Math.abs(a[2])-Math.abs(b[2]))[0];if(!G)continue;const x=G[2]+1.1,z=G[1],a=z+s*.05,b=z+s*2.6,B=(u0,y0,v0,u1,y1,v1,m,c,col)=>(col?w.B:w.V).call(w,x+u0,y0,Math.min(v0,v1),x+u1,y1,Math.max(v0,v1),m,c);
    B(-1.05,-.12,a,1.05,0,b,'metal',0x9aa0a4,1);B(-1.05,0,b-s*.14,1.05,.012,b,'plain',0xd8702a);for(const k of[-1,1]){B(k*1.05-.04,0,a,k*1.05+.04,.9,a+s*1.5,'metal',0xb09040,1);B(k*1.25-.06,0,z-s*1.6,k*1.25+.06,2.6,z-s*1.48,'steel',0xb09040,1);B(k*1.25-.05,2.5,z-s*1.6,k*1.25+.05,2.62,b-s*.4,'steel',0xb09040);B(k*1.25-.012,0,b-s*.52,k*1.25+.012,2.5,b-s*.5,'plain',0x2a2c2e)}w.cradle.push([x,z,s]);(w.keep=w.keep||[]).push([x-1.6,Math.min(z,z-s*3),x+1.6,Math.max(z,z-s*3)])}}
// ---- the cut ----
export function cut(w){w.killY=-99;const e=w.edge;
  if(w.def.own){w.killY=(w.def.theme.sea??-5)-.5;w.drop=1;return}
  if(!e)return;w.drop=1;w.killY=e.below==='sea'?e.floor-.5:-20;w.s=1;
  if(e.roof){w.col(w.x0,-40,w.z0,w.x1,-.5,w.z1,'stone');return}
  const H0=w.H,g=(x,z)=>z-line(w,x);w.H0=H0;w.H=(x,z)=>g(x,z)>0?DEEP:H0(x,z);
  // trim everything that lies on the ground along the line, so the rim is a smooth curve and not a staircase
  for(const k in w.parts){const P=w.parts[k],{p,n,u,c,i:I}=P;if(!p||!p.length)continue;const V=p.length/3,d=new Float32Array(V),on=new Uint8Array(V);let any=0;for(let i=0;i<V;i++){const x=p[i*3],y=p[i*3+1],z=p[i*3+2];if(z<w.z1-9)continue;d[i]=g(x,z);if(n[i*3+1]>.4&&Math.abs(y-H0(x,z))<.09){on[i]=1;if(d[i]>0)any=1}}if(!any)continue;
    const J=[],mid=new Map(),cutAt=(a,b)=>{const q=a<b?a+'_'+b:b+'_'+a;let m=mid.get(q);if(m!==undefined)return m;const t=d[a]/(d[a]-d[b]);m=p.length/3;for(let s=0;s<3;s++){p.push(p[a*3+s]+(p[b*3+s]-p[a*3+s])*t);n.push(n[a*3+s]+(n[b*3+s]-n[a*3+s])*t);c.push(c[a*3+s]+(c[b*3+s]-c[a*3+s])*t)}for(let s=0;s<2;s++)u.push(u[a*2+s]+(u[b*2+s]-u[a*2+s])*t);mid.set(q,m);return m};
    for(let i=0;i<I.length;i+=3){const T=[I[i],I[i+1],I[i+2]];if(!(on[T[0]]&&on[T[1]]&&on[T[2]])||d[T[0]]<=0&&d[T[1]]<=0&&d[T[2]]<=0){J.push(...T);continue}const o=[];for(let s=0;s<3;s++){const a=T[s],b=T[(s+1)%3];if(d[a]<=0)o.push(a);if(d[a]<=0!==d[b]<=0)o.push(cutAt(a,b))}for(let s=1;s<o.length-1;s++)J.push(o[0],o[s],o[s+1])}P.i=J}
  // solid earth behind the cliff face, so nobody slips under the map on the way down
  for(let x=Math.floor(w.x0)-1;x<w.x1+1;x++){const z=Math.min(line(w,x),line(w,x+1),line(w,x+.5));let lo=99;for(const q of[0,.5,1])for(const r of[0,1,2])lo=Math.min(lo,H0(x+q,z-r));w.col(x,-70,z-2.5,x+1,lo-.95,z,'stone')}}
export const isVoid=(w,x,z)=>!!w.drop&&w.floorAt(x,z,(w.H?Math.max(-70,w.H(x,z)):0)+.7)<-10;
// where something that went over the side is left: the nearest ground on the way back to the middle
export function rim(w,x,z){if(!isVoid(w,x,z))return[x,z];const l=Math.hypot(x,z)||1,ux=w.edge&&!w.edge.roof?0:-x/l,uz=w.edge&&!w.edge.roof?-1:-z/l;for(let d=.5;d<60;d+=.5){const X=x+ux*d,Z=z+uz*d;if(isVoid(w,X,Z))continue;const A=X+ux*1.2,B=Z+uz*1.2,y=w.floorAt(A,B,(w.H?w.H(A,B):0)+.7);if(!isVoid(w,A,B)&&!w.overlap(A,y+.1,B,.3,1.2))return[A,B]}return[x,z]}
// bots stop at the edge
export function hold(w,a){const v=a.vel,s=Math.hypot(v.x,v.z);if(s<.3)return;const y=a.pos.y+.6,bad=(x,z)=>w.floorAt(x,z,y)<-10,k=.75/s;if(!bad(a.pos.x+v.x*k,a.pos.z+v.z*k))return;const x=bad(a.pos.x+Math.sign(v.x)*.75,a.pos.z),z=bad(a.pos.x,a.pos.z+Math.sign(v.z)*.75);if(x||!z)v.x=0;if(z||!x)v.z=0}

// ---- the picture ----
// the land round the map as seen from above, with the drop left out of it. Points are x, -z
export function land(w,r){const e=w.edge;if(!e||e.roof)return null;const X=Math.ceil(w.x1)+1,S=[],mk=p=>{const s=new THREE.Shape();p.forEach((q,i)=>i?s.lineTo(q[0],-q[1]):s.moveTo(q[0],-q[1]));return s},z=w.z1+.5,a=Math.asin(Math.min(1,z/r));
  const L=[[-Math.cos(a)*r,z],[-X,z]];for(let x=-X;x<=X;x++)L.push([x,line(w,x)-.1]);L.push([X,z],[Math.cos(a)*r,z]);for(let i=1;i<48;i++){const t=a-(Math.PI+2*a)*i/48;L.push([Math.cos(t)*r,Math.sin(t)*r])}S.push(mk(L));
  if(e.far){const f=w.z1+e.far,b=Math.asin(f/r),M=[[-Math.cos(b)*r,f]];for(let x=-420;x<=420;x+=Math.abs(x+1)>120?15:3)M.push([x,f+farz(x)]);M.push([Math.cos(b)*r,f]);for(let i=1;i<40;i++){const t=b+(Math.PI-2*b)*i/40;M.push([Math.cos(t)*r,Math.sin(t)*r])}S.push(mk(M))}return S}
const farz=x=>2.4*Math.sin(x*.07)+1.2*Math.sin(x*.21+1);
// trees and hills that would stand on thin air go down with the ground
export function sink(w,m){const e=w.edge;if(!e||e.roof)return m;const p=m.geometry.attributes.position,y0=m.position.y;for(let i=0;i<p.count;i++){const d=p.getZ(i)-w.z1;if(d<0||e.far&&d>e.far+3){if(e.far&&Math.hypot(p.getX(i),p.getZ(i))>110)p.setY(i,-3+(p.getY(i)+3)*ss(0,55,d<0?-d:d-e.far-3));continue}if(e.far)p.setY(i,-60);else{const r=Math.hypot(p.getX(i),p.getZ(i)),k=r<110?d<2?1:0:Math.max(0,1-d/90);p.setY(i,p.getY(i)*k+(k<1?-60*(1-k):0))}}p.needsUpdate=true;return m}
// is this spot outside the map past the edge? how far to push it, or null to leave it out
export const past=(w,z)=>{const e=w.edge;return e&&!e.roof&&z>w.z1-.5?(e.far?e.far+4:null):0};
export function scene(w,th,sea){const G=new THREE.Group(),e=w.edge;if(!e||e.roof)return G;const rough=!!e.rock,H=w.H0,c=new THREE.Color(e.tint),sc=TEXSCALE[e.wall]||3;let seed=7;const R=()=>(seed=seed*16807%2147483647)/2147483647,X=Math.ceil(w.x1);
  const deep=e.below==='space'?-6.4:e.floor-2,D=[0,-.5,-1.4,-2.8,-4.6,-7,-10,-14,-19,-23,-29].filter(d=>d>deep).concat(deep),far=new THREE.Color(e.below==='mist'?th.fog[0]:e.below==='sea'?0x23424c:0x14181c);
  const wall=(pts,nz,top)=>{const P=[],N=[],U=[],C=[],A=[],I=[],n=pts.length,r=D.length;pts.forEach(([x,z],i)=>{const t0=top(x,z);D.forEach((d,j)=>{const k=rough&&j>0?(R()-.35)*(j<2?.25:1.2)+(j>4?.7:0)+(Math.sin(x*.35+d*.3)+.8*Math.sin(x*.13+2)+.5*Math.sin(x*.9))*(j>2?.8:.1):0,y=j?Math.min(t0-.35,d+(rough&&j<r-1?(R()-.5)*.6:0)+(t0>0?t0*Math.max(0,1-j/5):0)):t0;P.push(x+(rough&&j?(R()-.5)*.4:0),y,z+nz*Math.max(0,k));N.push(0,0,nz);U.push(x/sc,-y/sc);const t=Math.min(1,Math.max(0,-d-3)/18),s=.82+.3*R()*(rough?1:0);C.push((c.r+(far.r-c.r)*t*.75)*s,(c.g+(far.g-c.g)*t*.75)*s,(c.b+(far.b-c.b)*t*.75)*s);A.push(Math.max(.35,1-j*.05))})});
    for(let i=0;i<n-1;i++)for(let j=0;j<r-1;j++){const a=i*r+j,b=a+r;nz>0?I.push(a,a+1,b,b,a+1,b+1):I.push(a,b,a+1,b,b+1,a+1)}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('aAO',new THREE.Float32BufferAttribute(A,1));g.setAttribute('aL',new THREE.Float32BufferAttribute(new Float32Array(P.length),3));g.setIndex(I);rough?g.computeVertexNormals():g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));const m=new THREE.Mesh(g,getMat(e.wall));m.receiveShadow=true;G.add(m)};
  const near=[];for(let x=-X-1;x<=X+1;x+=.5)near.push([x,line(w,x)]);if(e.below!=='space'){const O=[];for(let x=-X-380;x<-X-1;x+=x<-X-90?15:3)O.push([x,w.z1+.5]);near.unshift(...O);for(let x=X+2;x<X+380;x+=x<X+90?3:15)near.push([x,w.z1+.5])}
  wall(near,1,(x,z)=>Math.abs(x)<=X+1?H(x,z)+.004:-.34);
  if(e.far){const f=[];for(let x=-420;x<=420;x+=Math.abs(x+1)>120?15:3)f.push([x,w.z1+e.far+farz(x)]);wall(f,-1,()=>-.34)}
  const plane=(y,wd,d,mt)=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(wd,d).rotateX(-Math.PI/2),mt);p.position.set(0,y,w.z1-4+d/2);G.add(p);return p};
  if(e.below==='mist'){const f=new THREE.Color(th.fog[0]),d=e.far+12;plane(e.floor,840,d,new THREE.MeshBasicMaterial({color:f,fog:false}));for(const[y,o]of[[3.5,.42],[7,.32],[10.5,.22],[14,.13]])plane(e.floor+y,840,d,new THREE.MeshBasicMaterial({color:f,transparent:true,opacity:o,depthWrite:false,fog:false}))}
  else if(e.below==='sea'){const m=sea(th.night?0x081a28:e.wall==='snow'?0x1c4452:0x0f4a5c);plane(e.floor,1500,760,m);G.userData.sea=m.normalMap;
    // white water against the foot of the cliff
    const cv=document.createElement('canvas');cv.width=512;cv.height=64;const q=cv.getContext('2d');for(let i=0;i<900;i++){const t=R()**1.8;q.fillStyle=`rgba(${th.night?'150,180,200':'240,250,250'},${.55*(1-t)})`;q.beginPath();q.arc(R()*512,t*62,1+R()*4*(1-t),0,7);q.fill()}const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=THREE.RepeatWrapping;const P=[],U=[],I=[];near.forEach(([x,z],i)=>{P.push(x,e.floor+.06,z-.2,x,e.floor+.06,z+4.2);U.push(x/14,1,x/14,0);if(i)I.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1)});const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);G.add(new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false})))}
  return G}
