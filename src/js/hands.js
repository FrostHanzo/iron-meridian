// First-person gloves and sleeves. The hand is sculpted once as a smooth solid, skinned to 16 joints, and posed per grip.
import * as THREE from 'three';import {KIT,TEAMC,dye} from './soldier.js';import {FITS} from './outfit.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
// right hand, palm down (-y), fingers forward (-z), thumb toward -x; metres
const KN=[[-.0305,.001,-.086],[-.0100,.004,-.091],[.0110,.003,-.087],[.0300,-.001,-.077]],LEN=[[.043,.027,.022],[.047,.031,.023],[.044,.029,.022],[.034,.023,.020]],RAD=[[.0112,.0104,.0094],[.0114,.0106,.0096],[.0110,.0102,.0092],[.0100,.0092,.0084]],SPL=[.10,.02,-.06,-.15];
const TB=V(-.021,-.010,-.020),TD=[V(-.70,-.22,-.68).normalize(),V(-.50,-.10,-.86).normalize(),V(-.36,-.04,-.93).normalize()],TL=[.043,.033,.027],TR=[.0148,.0124,.0108];
const J=[];// {p, parent} rest joints: 0 wrist, 1-12 fingers, 13-15 thumb; plus tips
J.push({p:V(),pa:-1});const tips=[];
for(let f=0;f<4;f++){let p=V(...KN[f]),d=V(-Math.sin(SPL[f]),-.06,-Math.cos(SPL[f])).normalize();for(let i=0;i<3;i++){J.push({p:p.clone(),pa:i?J.length-1:0,d,r:RAD[f][i],l:LEN[f][i]});p.addScaledVector(d,LEN[f][i])}tips.push(p)}
{let p=TB.clone();for(let i=0;i<3;i++){J.push({p:p.clone(),pa:i?J.length-1:0,d:TD[i],r:TR[i],l:TL[i]});p.addScaledVector(TD[i],TL[i])}tips.push(p)}
const chains=[[1,2,3],[4,5,6],[7,8,9],[10,11,12],[13,14,15]];
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
const cap=(x,y,z,a,bx,by,bz,ra,rb)=>{const px=x-a.x,py=y-a.y,pz=z-a.z,l=bx*bx+by*by+bz*bz,t=Math.min(1,Math.max(0,(px*bx+py*by+pz*bz)/l));return Math.hypot(px-bx*t,py-by*t,pz-bz*t)-(ra+(rb-ra)*t)};
const ell=(x,y,z,c,r)=>{const a=(x-c[0])/r[0],b=(y-c[1])/r[1],d=(z-c[2])/r[2],k=Math.hypot(a,b,d);return(k-1)*Math.min(r[0],r[1],r[2])};
const W0=V(0,-.002,.004);
function field(x,y,z,out){ // distance to the glove; out gets the nearest finger and what the surface is
  let palm=ell(x,y,z,[0,-.002,.05],[.0315,.0235,.075]);for(let f=0;f<4;f++){const k=KN[f];palm=smin(palm,cap(x,y,z,W0,k[0]-W0.x+.0,k[1]-W0.y,k[2]-W0.z,.0185,.0128),.014)}
  palm=smin(palm,ell(x,y,z,[-.020,-.0125,-.036],[.0165,.0135,.029]),.012);palm=smin(palm,ell(x,y,z,[.023,-.0115,-.030],[.0125,.0115,.031]),.012);
  let best=palm,bf=-1,fd=1e9;for(let c=0;c<5;c++){let d=1e9;for(let i=0;i<3;i++){const j=J[chains[c][i]],n=i<2?J[chains[c][i+1]].r:j.r*.9;d=smin(d,cap(x,y,z,j.p,j.d.x*j.l,j.d.y*j.l,j.d.z*j.l,j.r,n),.004)}const m=smin(palm,d,c===4?.016:.010);if(m<best){best=m}if(d<fd){fd=d;bf=c}}
  // hard parts on the back: knuckle guard and a pad on each finger
  let hard=1e9;for(let f=0;f<4;f++){const k=KN[f];hard=smin(hard,ell(x,y,z,[k[0],k[1]+.0100,k[2]+.002],[.0098,.0066,.0135]),.005);const j=J[chains[f][0]],q=j.p.clone().addScaledVector(j.d,j.l*.62);hard=Math.min(hard,ell(x,y,z,[q.x,q.y+.0078,q.z],[.0072,.0040,.0105]))}
  const cuff=Math.max(ell(x,y,z,[0,-.002,.05],[.0345,.0262,.082]),Math.abs(z-.016)-.0105);
  if(out){out.f=bf;out.fd=fd;out.palm=palm;out.hard=hard;out.cuff=cuff}return Math.min(smin(best,hard,.003),smin(best,cuff,.002))}
function sculpt(){ // naive surface nets
  const S=.0024,lo=[-.0956,-.0456,-.2072],n=[Math.ceil(.1496/S),Math.ceil(.0812/S),Math.ceil(.2572/S)],[nx,ny,nz]=n,g=new Float32Array(nx*ny*nz),id=(i,j,k)=>i+nx*(j+ny*k);
  for(let k=0;k<nz;k++)for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)g[id(i,j,k)]=field(lo[0]+i*S,lo[1]+j*S,lo[2]+k*S);
  const vi=new Int32Array(nx*ny*nz).fill(-1),P=[];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let c=0,sx=0,sy=0,sz=0,m=0;const v=[];for(let q=0;q<8;q++){const w=g[id(i+(q&1),j+(q>>1&1),k+(q>>2))];v.push(w);if(w<0)m++}if(!m||m===8)continue;
    for(const[a,b]of EDGE)if(v[a]<0!==v[b]<0){const t=v[a]/(v[a]-v[b]);sx+=mix(a&1,b&1,t);sy+=mix(a>>1&1,b>>1&1,t);sz+=mix(a>>2,b>>2,t);c++}vi[id(i,j,k)]=P.length/3;P.push(lo[0]+(i+sx/c)*S,lo[1]+(j+sy/c)*S,lo[2]+(k+sz/c)*S)}
  const I=[];const quad=(a,b,c,d,f)=>{if(a<0||b<0||c<0||d<0)return;f?I.push(a,b,c,a,c,d):I.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=g[id(i,j,k)]<0;if(a!==g[id(i+1,j,k)]<0)quad(vi[id(i,j-1,k-1)],vi[id(i,j,k-1)],vi[id(i,j,k)],vi[id(i,j-1,k)],a);if(a!==g[id(i,j+1,k)]<0)quad(vi[id(i-1,j,k-1)],vi[id(i-1,j,k)],vi[id(i,j,k)],vi[id(i,j,k-1)],a);if(a!==g[id(i,j,k+1)]<0)quad(vi[id(i-1,j-1,k)],vi[id(i,j-1,k)],vi[id(i,j,k)],vi[id(i-1,j,k)],a)}
  const N=P.length/3,nm=new Float32Array(N*3),col=new Float32Array(N*3),si=new Uint16Array(N*4),sw=new Float32Array(N*4),uv=new Float32Array(N*2),rg=new Float32Array(N),o={};const e=.0008;
  for(let v=0;v<N;v++){const x=P[v*3],y=P[v*3+1],z=P[v*3+2];let a=field(x+e,y,z)-field(x-e,y,z),b=field(x,y+e,z)-field(x,y-e,z),c=field(x,y,z+e)-field(x,y,z-e);const l=Math.hypot(a,b,c)||1;nm[v*3]=a/l;nm[v*3+1]=b/l;nm[v*3+2]=c/l;field(x,y,z,o);
    // joints: walk down the nearest finger, handing over smoothly at each knuckle
    const ch=chains[o.f],th=o.f===4;let w=[1,0,0,0];const near=ss(.012,.0,o.fd-Math.max(0,-o.palm)*.0);for(let i=0;i<3;i++){const j=J[ch[i]],s=(x-j.p.x)*j.d.x+(y-j.p.y)*j.d.y+(z-j.p.z)*j.d.z,h=th&&!i?.016:.0085,t=ss(-h,h,s)*(i?1:near);w[i+1]=w[i]*t;w[i]*=1-t}
    if(z>-.008){const t=ss(-.008,.030,z);si.set([0,J.length,ch[1],ch[2]],v*4);sw.set([1-t,t,0,0],v*4)}else{si.set([0,ch[0],ch[1],ch[2]],v*4);sw.set(w,v*4)}
    // colour: grippy palm, woven back, black guards, strap
    const ps=ss(-.15,-.55,nm[v*3+1]),hd=o.hard<.0012,cf=o.cuff<.0006;let k=hd?[.022,.023,.026]:cf?[.030,.030,.031]:[mix(.082,.030,ps),mix(.080,.029,ps),mix(.068,.028,ps)];const seam=!hd&&!cf&&Math.abs(nm[v*3+1])<.10?.86:1;let crease=1;if(o.fd<.002)for(let i=1;i<3;i++){const j=J[ch[i]],s=(x-j.p.x)*j.d.x+(y-j.p.y)*j.d.y+(z-j.p.z)*j.d.z;crease*=1-.42*Math.exp(-Math.pow(s/.0016,2))*(hd?0:1)}
    const gap=ss(0,.006,Math.abs(o.fd-o.palm)+.003);k=k.map(q=>q*seam*crease*(.62+.38*gap));col.set(k,v*3);rg[v]=hd?.34:cf?.7:mix(.94,.74,ps);uv[v*2]=x*60;uv[v*2+1]=(z+y*.6)*60}
  return{P,I,nm,col,si,sw,uv,rg}}
const EDGE=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
let data=null,weave=null;
function weaveTex(){if(weave)return weave;const S=128,c=new Uint8Array(S*S*4);for(let y=0;y<S;y++)for(let x=0;x<S;x++){const u=x/8,v=y/8,k=(Math.floor(u)+Math.floor(v))&1;const h=k?Math.sin((u%1)*Math.PI):Math.sin((v%1)*Math.PI);const q=118+h*110+Math.random()*18,i=(y*S+x)*4;c[i]=c[i+1]=c[i+2]=Math.min(255,q);c[i+3]=255}const t=new THREE.DataTexture(c,S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return weave=t}
const lampU={value:new THREE.Color(0)};
const cloth=(o={})=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,bumpMap:weaveTex(),bumpScale:.7,...o});m.onBeforeCompile=s=>{s.uniforms.lampU=lampU;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float rg;varying float vR;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=rg;');s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vR;uniform vec3 lampU;').replace('#include <roughnessmap_fragment>','float roughnessFactor=vR*.86;diffuseColor.rgb*=.58;').replace('#include <opaque_fragment>','{float f=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);outgoingLight+=diffuseColor.rgb*pow(f,2.5)*(vec3(.22)+lampU*1.2);}\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'cloth';return m};
function hand(side){data=data||sculpt();const D=data,mir=side<0,g=new THREE.BufferGeometry(),P=new Float32Array(D.P),N=D.nm.slice(),I=D.I.slice();if(mir){for(let i=0;i<P.length;i+=3){P[i]*=-1;N[i]*=-1}for(let i=0;i<I.length;i+=3){const t=I[i];I[i]=I[i+1];I[i+1]=t}}
  g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('normal',new THREE.BufferAttribute(N,3));g.setAttribute('color',new THREE.BufferAttribute(D.col,3));g.setAttribute('uv',new THREE.BufferAttribute(D.uv,2));g.setAttribute('rg',new THREE.BufferAttribute(D.rg,1));g.setAttribute('skinIndex',new THREE.BufferAttribute(D.si,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(D.sw,4));g.setIndex(I);
  const bones=J.map(()=>new THREE.Bone());J.forEach((j,i)=>{const b=bones[i],p=j.p.clone();if(j.pa>=0){p.sub(J[j.pa].p);bones[j.pa].add(b)}if(mir)p.x*=-1;b.position.copy(p);b.userData.p=p.clone()});{const b=new THREE.Bone();b.position.set(0,-.002,.010);bones[0].add(b);bones.push(b)} // the wrist bends with the forearm
 
  const m=new THREE.SkinnedMesh(g,cloth());m.frustumCulled=false;m.add(bones[0]);m.updateMatrixWorld(true);m.bind(new THREE.Skeleton(bones));m.userData.b=bones;return m}
const FRL=3.15;
function sleeve(side){ // the soldier's own sleeve, rolled round the forearm: his cloth, his cuff, and the arm of the frame on the outside
  const A=40,L=44,LN=.50,P=[],C=[],U=[],I=[];const rad=(a,t)=>mix(.0345,.064,Math.pow(t,.75))+(t<.045?.0028:0)+Math.sin(a*3+t*21+side)*.0011*ss(.04,.2,t)+Math.sin(a*2-t*47)*.0009*ss(.04,.2,t)+Math.pow(Math.abs(Math.sin(t*23+Math.sin(a+side)*1.7)),3)*.0034*ss(.05,.3,t);
  for(let j=0;j<=L;j++)for(let i=0;i<=A;i++){const t=j/L,f=i/A,a=(f*6.2832-1.5708)*side,r=rad(a,t);P.push(Math.cos(a)*r*1.06,Math.sin(a)*r*.92,.022+t*LN);const y=1194-t*470,lo=94-t*76,hi=320+t*62;U.push((lo+(hi-lo)*f)/1400*.66667,y/1400);const k=.62+.38*ss(0,.10,t);C.push(k,k,k)}
  const w=A+1;for(let j=0;j<L;j++)for(let i=0;i<A;i++){const a=j*w+i;side>0?I.push(a,a+1,a+w,a+1,a+w+1,a+w):I.push(a,a+w,a+1,a+1,a+w,a+w+1)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();{const q=g.attributes.normal;for(let j=0;j<=L;j++){const a=j*w,b=a+A,n=V(q.getX(a)+q.getX(b),q.getY(a)+q.getY(b),q.getZ(a)+q.getZ(b)).normalize();q.setXYZ(a,n.x,n.y,n.z);q.setXYZ(b,n.x,n.y,n.z)}}
  const mt=new THREE.MeshStandardMaterial({vertexColors:true,map:KIT.Ac,normalMap:KIT.An});mt.normalScale.set(1,-1);dye(mt,0,1);mt.emissive=new THREE.Color(0);
  const m=new THREE.Mesh(g,mt);m.frustumCulled=false;
  // the frame: a channel, a carbon face, a piston and two straps, cut from the same sheet as the soldier's
  const by=[[],[],[],[]],put=(k,geo,x,y,z,rx=0,ry=0,rz=0)=>{geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx,ry,rz)).setPosition(x,y,z));by[k].push(geo.index?geo.toNonIndexed():geo)};
  const bev=(w,h,l,b=.0016)=>{const s=new THREE.Shape(),x=w/2-b,y=h/2-b;s.moveTo(-x,-y);s.lineTo(x,-y);s.lineTo(x,y);s.lineTo(-x,y);return new THREE.ExtrudeGeometry(s,{depth:l-2*b,bevelSize:b,bevelThickness:b,bevelSegments:1}).translate(0,0,-l/2+b)};
  const fa=new THREE.Group(),r0=.0485,z0=.072,z1=.345,ln=z1-z0,tilt=-.085;
  put(0,bev(.030,.010,ln),0,0,0);put(1,bev(.019,.005,ln-.05),0,.0062,0);for(const s of[-1,1])put(2,bev(.037,.014,.026),0,.0005,s*(ln/2-.02));
  put(0,new THREE.CylinderGeometry(.0052,.0052,ln*.44,14),.021,.002,ln*.17,Math.PI/2);put(2,new THREE.CylinderGeometry(.0028,.0028,ln*.5,12),.021,.002,-ln*.18,Math.PI/2);for(const z of[-ln*.40,ln*.38])put(0,bev(.013,.013,.014),.020,.002,z);
  for(const z of[-.42,-.33,.33,.42])put(2,new THREE.CylinderGeometry(.0026,.0026,.003,10),0,.0082+(Math.abs(z)>.4?.0005:-.0005),ln*z);
  put(0,new THREE.CylinderGeometry(.025,.025,.013,28),0,.001,ln/2+.014);put(2,new THREE.CylinderGeometry(.018,.020,.005,28),0,.0095,ln/2+.014);put(1,new THREE.CylinderGeometry(.009,.009,.004,20),0,.013,ln/2+.014);
  const M=[[0x2b2c2e,.44,.75],[0x101113,.34,.2],[0x85888a,.30,.9],[0x15160f,.95,0]].map(([c,r,q])=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:q})),add=(k,to)=>{let n=0;for(const q of by[k])n+=q.attributes.position.count;const p=new Float32Array(n*3),q=new Float32Array(n*3);let o=0;for(const e of by[k]){p.set(e.attributes.position.array,o);q.set(e.attributes.normal.array,o);o+=e.attributes.position.array.length}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(p,3));G.setAttribute('normal',new THREE.BufferAttribute(q,3));const e=new THREE.Mesh(G,M[k]);e.frustumCulled=false;to.add(e)};
  for(const k of[0,1,2])add(k,fa);const hold=new THREE.Group();fa.position.set(0,r0+.0075,(z0+z1)/2);fa.rotation.x=tilt;hold.add(fa);m.userData.fr=hold;hold.rotation.z=side>0?-.75:FRL;m.add(hold);
  for(const[t,h]of[[.13,.022],[.43,.024]]){const N=30,p=[],ix=[];for(let i=0;i<=N;i++){const a=i/N*6.2832;for(const[u,q]of[[-.5,0],[-.44,.0032],[.44,.0032],[.5,0]]){const T=t+u*h/LN,r=rad(a,T)+.0016+q;p.push(Math.cos(a)*r*1.06,Math.sin(a)*r*.92,.022+T*LN)}}for(let i=0;i<N;i++)for(let k=0;k<3;k++){const a=i*4+k,b=a+4;ix.push(a,b,a+1,a+1,b,b+1)}const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setIndex(ix);G.computeVertexNormals();const e=new THREE.Mesh(G,M[3]);e.frustumCulled=false;m.add(e)}
  return m}
// finger poses: per finger [knuckle, middle, tip] in radians toward the palm; thumb [in, under, bend1, bend2]
export const GRIP={
  pistol:{f:[[.38,.62,.35],[.88,1.42,.75],[.95,1.45,.75],[1.02,1.45,.7]],t:[.34,.42,.25,.35]},
  rest:{f:[[.16,.18,.12],[.88,1.42,.75],[.95,1.45,.75],[1.02,1.45,.7]],t:[.34,.42,.25,.35]}, // finger along the guard
  guard:{f:[[.62,.86,.50],[.70,.95,.55],[.74,.98,.55],[.76,.95,.5]],t:[-.10,.10,.12,.18]},
  fist:{f:[[1.12,1.55,.85],[1.18,1.6,.85],[1.2,1.6,.85],[1.2,1.55,.8]],t:[.62,.75,.45,.55]},
  mag:{f:[[.55,.80,.45],[.62,.92,.5],[.68,.95,.5],[.75,.95,.45]],t:[.28,.55,.15,.2]},
  support:{f:[[.70,.95,.5],[.78,1.02,.5],[.85,1.05,.5],[.9,1.0,.5]],t:[.10,.30,.10,.15]},
  open:{f:[[.18,.28,.18],[.16,.26,.18],[.2,.3,.2],[.28,.34,.2]],t:[-.05,.1,.05,.1]},
  hook:{f:[[.75,1.25,.6],[.8,1.3,.6],[1.0,1.4,.7],[1.1,1.4,.7]],t:[.45,.5,.3,.3]},
  ball:{f:[[.55,.75,.5],[.55,.8,.5],[.62,.82,.5],[.75,.85,.5]],t:[.15,.55,.2,.3]},
};
// How each hand really sits on a gun, solved against the grip's shape: contact point, palm direction, finger direction, finger bends.
// Right hand: web high behind the grip, three fingers round the front, thumb forward along the left side. On pistols the left
// hand closes over those fingers with its thumb laid just below the other. guardN and guardW are a slim and a wide fore-end.
export const HOLD={
pistol_rest:{p:[0.0128,-0.044,0.0463],P:[-0.9517,-0.2331,0.1997],F:[0.2873,0.0042,-0.9578],f:[[-0.1504,0.9639,0.0284],[0.5325,1.1901,0.9618],[0.6958,0.8571,1.0969],[0.8462,0.3319,1.064]],t:[-0.0838,0.5463,0.034,0.1707]},
pistol_fire:{p:[0.0152,-0.0437,0.0456],P:[-0.9751,-0.2101,-0.0712],F:[0.3135,-0.0119,-0.9495],f:[[-0.0699,1.5989,0.0462],[0.6426,1.0637,1.0042],[0.776,0.7697,1.102],[0.8932,0.3096,1.0484]],t:[-0.1587,0.63,0.0538,0.1938]},
support:{p:[-0.0368,-0.0581,0.0058],P:[0.9821,-0.0947,0.1631],F:[0.0184,-0.2879,-0.9575],f:[[0.768,0.7985,0.5123],[0.8384,0.8101,0.5219],[0.8936,0.5434,0.5559],[0.8947,0.5541,0.5362]],t:[0.232,-0.1814,-0.0923,-0.0752]},
guardN:{p:[-0.0003,-0.0232,0.0113],P:[0.1726,0.9581,-0.2287],F:[0.6562,0.0887,-0.7493],f:[[0.4733,0.3206,0.6471],[0.76,0.4301,1.1246],[1.0196,0.2418,1.124],[0.964,0.3409,1.1013]],t:[0.1078,0.7704,-0.2804,-0.135]},
guardW:{p:[0.0016,-0.0202,0.0154],P:[0.1015,0.9893,-0.1049],F:[0.6897,0.1269,-0.7128],f:[[0.3173,0.1989,0.9311],[0.5233,0.5861,1.1204],[0.7328,0.498,1.1205],[0.7186,0.4579,1.1019]],t:[-0.0308,0.5623,-0.2318,-0.1097]}};
export const hold=(a,b,t)=>({p:a.p.map((v,i)=>mix(v,b.p[i],t)),P:a.P.map((v,i)=>mix(v,b.P[i],t)),F:a.F.map((v,i)=>mix(v,b.F[i],t)),...blend(a,b,t)});
export const blend=(a,b,t)=>t<=0?a:t>=1?b:{f:a.f.map((q,i)=>q.map((v,j)=>mix(v,b.f[i][j],t))),t:a.t.map((v,i)=>mix(v,b.t[i],t))};
const mm=new THREE.Matrix4(),hx=V(),hy=V(),hz=V(),EU=new THREE.Euler();
export const handQ=(P,F)=>{hz.copy(F).negate().normalize();hy.copy(P).negate();hy.addScaledVector(hz,-hy.dot(hz)).normalize();hx.crossVectors(hy,hz);return new THREE.Quaternion().setFromRotationMatrix(mm.makeBasis(hx,hy,hz))};
export class Arms{
  constructor(parent){this.g=new THREE.Group();parent.add(this.g);this.R={h:hand(1),s:sleeve(1),k:1};this.L={h:hand(-1),s:sleeve(-1),k:-1};for(const a of[this.R,this.L])this.g.add(a.h,a.s);this.mats=[this.R.h,this.R.s,this.L.h,this.L.s].map(m=>m.material);}
  light(l){lampU.value.setRGB(l.r,l.g,l.b);for(const a of[this.R,this.L]){a.s.material.emissive.setRGB(l.r,l.g,l.b);a.s.material.emissiveIntensity=.8}}
  fingers(a,G){const B=a.h.userData.b,k=a.k;for(let f=0;f<4;f++)for(let i=0;i<3;i++)B[1+f*3+i].quaternion.setFromEuler(EU.set(-G.f[f][i],i?0:k*(-SPL[f]*Math.min(1,G.f[f][0])),0,'YXZ'));const T=G.t;B[13].quaternion.setFromEuler(EU.set(0,-T[0]*k,T[1]*k,'ZYX'));B[14].quaternion.setFromEuler(EU.set(-T[2]*.35,-T[2]*k,0,'YXZ'));B[15].quaternion.setFromEuler(EU.set(-T[3]*.35,-T[3]*k,0,'YXZ'))}
  cloth(f){const c=FITS[f]||TEAMC[0];for(const a of[this.R,this.L]){const u=a.s.material.userData.dye;u.kA.value.setRGB(...c[0]);u.kB.value.setRGB(...c[1])}}
  // everything here is in camera space: wrist position p, palm normal P, finger direction F, shoulder anchor
  set(a,p,q,G,sh,pole){a.h.position.copy(p);a.h.quaternion.copy(q);this.fingers(a,G);const back=V(0,0,1).applyQuaternion(q);// the forearm leaves along the wrist, eased toward the elbow
    const d=sh.clone().sub(p),L=d.length(),up=.27,lo=.29;d.normalize();const x=Math.min(L,up+lo-.005),h=Math.sqrt(Math.max(0,lo*lo-Math.pow((lo*lo-up*up+x*x)/(2*x),2))),along=(lo*lo-up*up+x*x)/(2*x);const pl=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();const el=d.multiplyScalar(along).addScaledVector(pl,h).normalize().multiplyScalar(.62).addScaledVector(back,.55).normalize();
    hz.copy(el);hy.set(0,1,0).applyQuaternion(q);hy.addScaledVector(hz,-hy.dot(hz)).normalize();hx.crossVectors(hy,hz);a.s.quaternion.setFromRotationMatrix(mm.makeBasis(hx,hy,hz));const wr=a.h.userData.b[J.length];wr.quaternion.copy(q).invert().multiply(a.s.quaternion);a.s.position.set(0,-.002,.010).applyQuaternion(q).add(p).addScaledVector(el,-.014)}
}
