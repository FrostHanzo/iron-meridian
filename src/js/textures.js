// Procedural PBR surfaces. Every texture is computed here: no image files.
import * as THREE from 'three';

function rand(seed){let s=seed*7919+13;return()=>{s=(s*16807)%2147483647;return s/2147483647}}
function noise(seed,p){
  const r=rand(seed),t=new Float32Array(p*p);for(let i=0;i<t.length;i++)t[i]=r();
  return(u,v)=>{u=((u%1)+1)%1*p;v=((v%1)+1)%1*p;const x=u|0,y=v|0;let a=u-x,b=v-y;a=a*a*(3-2*a);b=b*b*(3-2*b);
    const X=(x+1)%p,Y=(y+1)%p;return(t[y*p+x]*(1-a)+t[y*p+X]*a)*(1-b)+(t[Y*p+x]*(1-a)+t[Y*p+X]*a)*b}
}
function fbm(seed,p,o){const n=[];for(let i=0;i<o;i++)n.push(noise(seed+i,p<<i));return(u,v)=>{let s=0,a=.5,t=0;for(const f of n){s+=f(u,v)*a;t+=a;a*=.55}return s/t}}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
const mixc=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];

// each recipe returns [r,g,b, height, roughness] for u,v in 0..1
const recipes={
  concrete(){const a=fbm(1,4,6),b=fbm(9,32,3),c=fbm(20,3,4);return(u,v)=>{const n=a(u,v),g=b(u,v),st=ss(.55,.75,c(u,v*.5));let k=150+n*50+g*18-st*28;
    const px=Math.min(Math.abs((u*2)%1-.0),1-Math.abs((u*2)%1)),py=Math.min((v*2)%1,1-(v*2)%1);const j=Math.min(px,py)<.006?1:0;
    const hole=Math.hypot(((u*4)%1)-.5,((v*2)%1)-.5)<.012?1:0;k-=j*45+hole*50;return[k,k*.985,k*.95,n*.35+g*.35-j*.5-hole*.6,.86+g*.1]}},
  plaster(){const a=fbm(31,5,6),b=fbm(40,48,3),c=fbm(50,4,5);return(u,v)=>{const n=a(u,v),g=b(u,v),p=ss(.71,.74,c(u,v));const k=205+n*30+g*14;const m=mixc([k,k,k],[142+g*30,124+g*26,104+g*20],p*.75);return[...m,n*.25+g*.3-p*.55,.9]}},
  stucco(){const a=fbm(431,5,6),b=fbm(440,60,3),c=fbm(450,10,3);return(u,v)=>{const n=a(u,v),g=b(u,v),st=ss(.55,.85,c(u*2,v*.15));const k=222+n*20+g*12-st*12;return[k,k*.995,k*.98,n*.12+g*.3,.88]}},
  siding(){const a=fbm(461,4,5),b=fbm(470,50,2);return(u,v)=>{const f=(v*10)%1,n=a(u,v*3),g=b(u*.4,v*4);const e=f<.07?1:0;const jx=Math.abs(((u*2+Math.floor(v*10)*.37)%1)-.5)<.003?1:0;const k=226+n*18+g*8-e*88-(1-f)*10-jx*50;return[k,k*.995,k*.975,-f*.85-e*.3+g*.06-jx*.4,.7]}},
  brick(){const a=fbm(61,16,4),b=fbm(66,40,3),r=rand(5),t=Array.from({length:128},()=>r());return(u,v)=>{const R=16,C=6;const row=Math.floor(v*R),x=u*C+(row%2)*.5,col=Math.floor(x)%C,fx=x%1,fy=(v*R)%1;const e=Math.min(fx,1-fx)*2.6,f=Math.min(fy,1-fy);const m=ss(.05,.12,Math.min(e,f)+a(u,v)*.05-.02);const q=t[(row*C+col)%128],n=b(u,v);
    return[...mixc([150+n*30,143+n*30,132+n*28],[118+q*42+n*34,62+q*22+n*24,48+q*16+n*20],m),m*.6+n*.25,.9]}},
  sand(){const a=fbm(71,4,6),b=fbm(80,64,2),c=fbm(90,24,3);return(u,v)=>{const n=a(u,v),g=b(u,v),s=ss(.7,.78,c(u,v));const k=.78+n*.32+g*.12;return[186*k-s*30,158*k-s*26,120*k-s*14,n*.4+g*.28+s*.35,.96]}},
  asphalt(){const a=fbm(101,5,5),b=fbm(110,128,2),c=fbm(120,6,5);return(u,v)=>{const n=a(u,v),g=b(u,v);const cr=Math.abs(c(u,v)-.5)<.006?1:0;const k=66+n*34+g*30-cr*38;return[k,k*.99,k*.97,g*.5+n*.15-cr*.6,.9-n*.1]}},
  paint(){const a=fbm(131,6,5),b=fbm(140,30,3),c=fbm(150,8,5),e=fbm(155,40,3),st=fbm(158,26,3);return(u,v)=>{const n=a(u,v),g=b(u,v),k0=c(u,v)*.72+e(u,v)*.28,r=ss(.70,.735,k0),h=ss(.63,.71,k0)*(1-r);const run=ss(.60,.86,st(u*1.6,v*.07))*.5,sc=ss(.745,.77,e(u*2.3,v*.22));const k=208+n*34-run*34-h*30;let m=mixc([k,k*.995,k*.985],[92+g*46,62+g*30,44+g*18],r*.92);m=mixc(m,[176,172,166],sc*.3*(1-r));return[...m,n*.1-r*.3+g*.08-sc*.08,.46+r*.42+g*.14+h*.2]}},
  metal(){const a=fbm(161,5,5),b=fbm(170,64,2);return(u,v)=>{const n=a(u,v),g=b(u,v);const px=(u*2)%1,py=(v*2)%1,j=Math.min(px,1-px,py,1-py)<.006?1:0;const rv=Math.hypot(Math.min(px,1-px)-.04,Math.min(py,1-py)-.04)<.008?1:0;const k=150+n*46+g*12-j*60;return[k,k*1.0,k*1.01,n*.12-j*.5+rv*.6,.5+n*.22]}},
  wood(){const a=fbm(181,4,4),b=noise(190,64),r=rand(8),t=Array.from({length:16},()=>r());return(u,v)=>{const P=6,p=Math.floor(v*P),f=(v*P)%1;const g=a(u*1+t[p],v*8),h=b(u*.5+t[p],v*4);const j=Math.min(f,1-f)<.025?1:0;const k=.72+g*.42+h*.12+t[p]*.16-j*.45;return[158*k,116*k,74*k,g*.35+h*.2-j*.8,.8]}},
  deck(){const a=fbm(201,4,4),b=noise(210,64),r=rand(18),t=Array.from({length:16},()=>r());return(u,v)=>{const P=12,p=Math.floor(v*P),f=(v*P)%1;const g=a(u+t[p],v*10),h=b(u*.5+t[p],v*4);const j=Math.min(f,1-f)<.05?1:0;const k=.86+g*.26+h*.08+t[p]*.1;return[...mixc([190*k,142*k,92*k],[38,32,28],j),g*.12-j*.5,.55]}},
  tile(){const a=fbm(221,6,5),b=fbm(230,40,2),r=rand(28),t=Array.from({length:64},()=>r());return(u,v)=>{const P=6,x=(u*P)%1,y=(v*P)%1,q=t[(Math.floor(u*P)*P+Math.floor(v*P))%64];const j=Math.min(x,1-x,y,1-y)<.012?1:0;const n=a(u,v),k=206+n*30+q*14-j*80+b(u,v)*8;return[k,k*.985,k*.955,-j*.5+n*.03,.34+n*.22+j*.4]}},
  marble(){const a=fbm(241,3,6),b=fbm(250,4,6);return(u,v)=>{const n=a(u,v),w=Math.abs(b(u+n*.25,v+n*.2)-.5);const vn=1-ss(0,.05,w);const k=228-vn*50-n*16;const j=Math.min((u*3)%1,1-(u*3)%1,(v*3)%1,1-(v*3)%1)<.004?1:0;return[k-j*60,k*.985-j*60,k*.96-j*60,-j*.3,.18+n*.14]}},
  roof(){const a=fbm(261,8,4);return(u,v)=>{const n=a(u,v),w=Math.sin(u*Math.PI*2*16)*.5+.5;const row=(v*8)%1;const e=row<.08?1:0;const k=.7+n*.35+w*.18-e*.35;return[172*k,92*k,62*k,w*.8-e*.5+n*.1,.85]}},
  grass(){const a=fbm(281,5,6),b=fbm(290,90,2),c=fbm(300,7,4);return(u,v)=>{const n=a(u,v),g=b(u,v),d=ss(.62,.75,c(u,v));const k=.55+g*.7+n*.2;return[...mixc([92*k,102*k,56*k],[136*k,112*k,78*k],d),g*.8+n*.2,.95]}},
  snow(){const a=fbm(311,4,6),b=fbm(320,80,2);return(u,v)=>{const n=a(u,v),g=b(u,v);const k=214+n*30+g*10;return[k*.965,k*.985,Math.min(255,k*1.02),n*.55+g*.12,.72+g*.2]}},
  steel(){const a=fbm(331,6,5),b=fbm(340,100,2);return(u,v)=>{const n=a(u,v),g=b(u,v);const k=92+n*42+g*20;return[k,k*1.01,k*1.03,g*.3+n*.1,.72+g*.15]}},
  cobble(){const r=rand(77),P=9,pts=[];for(let y=0;y<P;y++)for(let x=0;x<P;x++)pts.push([(x+.5+(r()-.5)*.55+(y%2)*.3)/P,(y+.5+(r()-.5)*.45)/P,r()]);const a=fbm(351,16,4);return(u,v)=>{let d1=9,d2=9,q=0;const gx=Math.floor(u*P),gy=Math.floor(v*P);for(let j=-1;j<=1;j++)for(let i=-2;i<=1;i++){const X=((gx+i)%P+P)%P,Y=((gy+j)%P+P)%P,p=pts[Y*P+X];let dx=Math.abs(u-p[0]),dy=Math.abs(v-p[1]);dx=Math.min(dx,1-dx);dy=Math.min(dy,1-dy);const d=Math.hypot(dx,dy);if(d<d1){d2=d1;d1=d;q=p[2]}else if(d<d2)d2=d}
    const e=ss(.004,.022,d2-d1),n=a(u,v);const k=.75+n*.3+q*.22;return[...mixc([92,82,68],[166*k,152*k,132*k],e),e*.75+n*.15,.88-e*.14]}},
};
export const TEXSCALE={concrete:4,plaster:4.6,stucco:4,siding:2.2,brick:1.7,sand:6,asphalt:5,paint:3,metal:3,wood:1.5,deck:1.8,tile:3,marble:4,roof:2.6,grass:4,snow:6,steel:4,cobble:2.6};
const BUMP={stucco:1.6,siding:4,concrete:2.2,plaster:2.4,brick:4.5,sand:4,asphalt:3,paint:1.5,metal:2.4,wood:3.4,deck:2.2,tile:1.6,marble:.8,roof:6,grass:5,snow:3.5,steel:2,cobble:5};

export function makeMaps(name,S=512){
  const f=recipes[name](),h=new Float32Array(S*S),c=new Uint8ClampedArray(S*S*4),ro=new Uint8ClampedArray(S*S*4),nm=new Uint8ClampedArray(S*S*4);
  for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++){const p=f(x/S,y/S),j=i*4;c[j]=p[0];c[j+1]=p[1];c[j+2]=p[2];c[j+3]=255;h[i]=p[3];ro[j]=ro[j+1]=p[4]*255;ro[j+2]=0;ro[j+3]=255}
  const b=BUMP[name]||2;
  for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++){const X=(x+1)%S,Y=(y+1)%S,W=(x+S-1)%S,N=(y+S-1)%S;let nx=(h[y*S+W]-h[y*S+X])*b,ny=(h[N*S+x]-h[Y*S+x])*b;const l=1/Math.hypot(nx,ny,1),j=i*4;nm[j]=(nx*l*.5+.5)*255;nm[j+1]=(ny*l*.5+.5)*255;nm[j+2]=(l*.5+.5)*255;nm[j+3]=255}
  const T=(d,srgb)=>{const t=new THREE.DataTexture(new Uint8Array(d.buffer),S,S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
  return{map:T(c,true),normalMap:T(nm),roughnessMap:T(ro)};
}
// baked sky visibility (aAO) and baked lamp light (aL) per vertex
export function patchBaked(m){
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aAO;attribute vec3 aL;varying float vAO;varying vec3 vL,vW,vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAO=aAO;vL=aL;vW=position;vG=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAO;varying vec3 vL,vW,vG;float mh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float mn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>','#include <color_fragment>\n{float q=mn(vW*.37+3.)*.6+mn(vW*1.13)*.4;diffuseColor.rgb*=.80+.38*q;\nfloat wl=1.-smoothstep(.3,.7,abs(vG.y));float e=mn(vW*vec3(2.2,.6,2.2)+7.);float st=mn(vec3(vW.x*3.3,vW.y*.22,vW.z*3.3));float dn=(1.-smoothstep(.05,.45+e*1.1,vW.y))*.42+smoothstep(.56,.80,st)*.20;diffuseColor.rgb*=1.-wl*dn*vec3(.92,1.,1.1);\nfloat gm=mn(vec3(vW.x*.16,3.,vW.z*.16)),gs=smoothstep(.55,.75,mn(vec3(vW.x*.9,1.,vW.z*.9)));diffuseColor.rgb*=mix(1.,(.80+.36*gm)*(1.-gs*.14),smoothstep(.7,.9,vG.y));}').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vAO*vec3(1.08,1.10,1.15);reflectedLight.indirectSpecular*=vAO*vAO;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vL;');
  };return m;
}
const cache={};
export function getMat(name){
  if(cache[name])return cache[name];let m;
  if(name==='glass')m=new THREE.MeshStandardMaterial({color:0x9fb4ba,transparent:true,opacity:.28,roughness:.06,metalness:.2,depthWrite:false,side:THREE.DoubleSide});
  else if(name==='emit'){m=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});m.color.setScalar(1.9)}
  else if(name==='water')m=new THREE.MeshStandardMaterial({color:0x0e3a4a,roughness:.12,metalness:.1});
  else if(name==='leaf')m=patchBaked(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide}));
  else if(name==='plain')m=patchBaked(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}));
  else if(name==='chrome')m=patchBaked(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.85}));
  else m=patchBaked(new THREE.MeshStandardMaterial({...makeMaps(name),vertexColors:true,metalness:name==='metal'||name==='steel'?.35:0,roughness:1}));
  m.name=name;return cache[name]=m;
}
export function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
