// Surfaces: scanned ones where there is a scan, computed ones for the rest.
import * as THREE from 'three';
import {SCANS} from './scans.js';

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
  smooth(){const a=fbm(431,5,6),b=fbm(440,60,3),c=fbm(450,10,3);return(u,v)=>{const n=a(u,v),g=b(u,v),st=ss(.55,.85,c(u*2,v*.15));const k=222+n*20+g*12-st*12;return[k,k*.995,k*.98,n*.12+g*.3,.88]}},
  siding(){const a=fbm(461,4,5),b=fbm(470,50,2);return(u,v)=>{const f=(v*10)%1,n=a(u,v*3),g=b(u*.4,v*4);const e=f<.07?1:0;const jx=Math.abs(((u*2+Math.floor(v*10)*.37)%1)-.5)<.003?1:0;const k=226+n*18+g*8-e*88-(1-f)*10-jx*50;return[k,k*.995,k*.975,-f*.85-e*.3+g*.06-jx*.4,.7]}},
  brick(){const a=fbm(61,16,4),b=fbm(66,40,3),r=rand(5),t=Array.from({length:128},()=>r());return(u,v)=>{const R=16,C=6;const row=Math.floor(v*R),x=u*C+(row%2)*.5,col=Math.floor(x)%C,fx=x%1,fy=(v*R)%1;const e=Math.min(fx,1-fx)*2.6,f=Math.min(fy,1-fy);const m=ss(.05,.12,Math.min(e,f)+a(u,v)*.05-.02);const q=t[(row*C+col)%128],n=b(u,v);
    return[...mixc([150+n*30,143+n*30,132+n*28],[118+q*42+n*34,62+q*22+n*24,48+q*16+n*20],m),m*.6+n*.25,.9]}},
  sand(){const a=fbm(71,4,6),b=fbm(80,64,2),c=fbm(90,24,3);return(u,v)=>{const n=a(u,v),g=b(u,v),s=ss(.7,.78,c(u,v));const k=.78+n*.32+g*.12;return[186*k-s*30,158*k-s*26,120*k-s*14,n*.4+g*.28+s*.35,.96]}},
  asphalt(){const a=fbm(101,5,5),b=fbm(110,128,2),c=fbm(120,6,5);return(u,v)=>{const n=a(u,v),g=b(u,v);const cr=Math.abs(c(u,v)-.5)<.006?1:0;const k=66+n*34+g*30-cr*38;return[k,k*.99,k*.97,g*.5+n*.15-cr*.6,.9-n*.1]}},
  paint(){const a=fbm(131,6,5),b=fbm(140,30,3),c=fbm(150,8,5),e=fbm(155,40,3),st=fbm(158,26,3);return(u,v)=>{const n=a(u,v),g=b(u,v),k0=c(u,v)*.72+e(u,v)*.28,r=ss(.70,.735,k0),h=ss(.63,.71,k0)*(1-r);const run=ss(.60,.86,st(u*1.6,v*.07))*.5,sc=ss(.745,.77,e(u*2.3,v*.22));const k=208+n*34-run*34-h*30;let m=mixc([k,k*.995,k*.985],[92+g*46,62+g*30,44+g*18],r*.92);m=mixc(m,[176,172,166],sc*.3*(1-r));return[...m,n*.1-r*.3+g*.08-sc*.08,.46+r*.42+g*.14+h*.2]}},
  panel(){const a=fbm(161,5,5),b=fbm(170,64,2);return(u,v)=>{const n=a(u,v),g=b(u,v);const px=(u*2)%1,py=(v*2)%1,j=Math.min(px,1-px,py,1-py)<.006?1:0;const rv=Math.hypot(Math.min(px,1-px)-.04,Math.min(py,1-py)-.04)<.008?1:0;const k=150+n*46+g*12-j*60;return[k,k*1.0,k*1.01,n*.12-j*.5+rv*.6,.5+n*.22]}},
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
Object.assign(TEXSCALE,{concrete:3.4,plaster:3.2,stucco:3,brick:1.7,sand:3.2,asphalt:4,metal:2.7,wood:2,deck:2,tile:2.4,paving:2.6,marble:3,roof:2.5,grass:2.4,snow:3.4,steel:1.6,cobble:2.2,stone:2.4,bark:1.4,panel:3,smooth:4,rock:3,dirt:3.6});
const BUMP={panel:2.4,smooth:.4,stucco:1.6,siding:4,concrete:2.2,plaster:2.4,brick:4.5,sand:4,asphalt:3,paint:1.5,metal:2.4,wood:3.4,deck:2.2,tile:1.6,marble:.8,roof:6,grass:5,snow:3.5,steel:2,cobble:5};

// scan, base colour, second colour, how much of it, contrast, cavity shade, roughness, bump
const SCAN={
  concrete:['concrete',[182,180,174],[158,154,146],.30,1.15,.12,.9,2.6],plaster:['plaster',[210,205,194],[180,170,152],.40,1.15,.20,.95,2.2],stucco:['plaster',[226,222,212],[204,196,180],.35,.95,.14,.92,1.6],
  brick:['brick',[146,84,64],[172,162,146],.75,1.15,.30,.95,1.3],stone:['stone_blocks',[160,152,136],[120,116,96],.45,1.4,.50,.95,1.2],sand:['dirt',[186,160,122],[150,126,94],.55,1.35,.30,1,1.6],dirt:['dirt',[136,110,82],[104,88,62],.55,1.35,.30,1,1.6],asphalt:['asphalt',[92,91,88],[116,113,106],.45,1.0,.18,.95,1.5],
  metal:['corrugated_metal',[186,188,184],[142,112,86],.38,1.25,.45,.72,1],steel:['steel',[108,112,116],[82,78,72],.45,1.3,.2,.8,1.6],wood:['wood_planks',[196,160,118],[170,142,110],.45,.85,.22,.9,1.4],deck:['wood_floor',[192,156,114],[168,130,92],.45,.8,.18,.6,1],
  tile:['tiles',[206,202,192],[182,176,162],.4,1.1,.25,.5,1],paving:['paving',[190,184,170],[158,148,128],.4,1.0,.28,.85,1.2],marble:['marble',[226,220,208],[186,170,146],.45,1.1,.1,.42,.6],roof:['roof_tiles',[166,92,64],[118,84,66],.55,1.35,.50,.95,1],grass:['lawn',[96,106,58],[128,120,74],.55,1.1,.30,1,1.4],
  snow:['snow',[228,233,238],[214,222,232],.35,.75,.1,.9,1.6],cobble:['cobblestone',[164,152,132],[132,122,104],.5,1.1,.36,.95,1.2],bark:['bark',[104,90,72],[84,82,66],.5,1.3,.5,1,1]};
const SZ={dirt:.012,concrete:.004,plaster:.0025,brick:.009,stone:.02,sand:.012,asphalt:.006,metal:.018,steel:.001,wood:.006,deck:.0025,tile:.002,paving:.006,marble:.0006,roof:.05,grass:.03,snow:.03,cobble:.03,bark:.03,stucco:.0025};
export const TEX={ani:8,max:1024};
const half=(d,S)=>{const h=S>>1,o=new Uint8Array(h*h*4);for(let y=0,i=0;y<h;y++)for(let x=0;x<h;x++)for(let c=0;c<4;c++,i++){const p=(y*2*S+x*2)*4+c;o[i]=(d[p]+d[p+4]+d[p+S*4]+d[p+S*4+4])>>2}return o};
const fit=(d,S)=>{while(S>TEX.max){d=half(d,S);S>>=1}return new THREE.DataTexture(d,S,S)};
const scanned={};
export async function loadScans(names){for(const n of names)if(SCAN[n]&&!scanned[n]&&!cache[n])try{scanned[n]=await fromScan(n)}catch(e){console.error('scan',n,e)}}
async function fromScan(name){const[f,A,B,ak,con,cav,rg,bp]=SCAN[name],im=new Image();im.src='data:image/webp;base64,'+SCANS[f];await im.decode();const S=im.height,cv=document.createElement('canvas');cv.width=im.width;cv.height=S;const x=cv.getContext('2d',{willReadFrequently:true});x.drawImage(im,0,0);const d=x.getImageData(0,0,im.width,S).data,W=im.width,N=S*S,h=S>>1;
  const c=new Uint8ClampedArray(N*4),ro=new Uint8ClampedArray(N*4),nm=new Uint8ClampedArray(N*4),H=new Float32Array(N);const lut=new Float32Array(256);// the scans were taken with light in them: ease that back and let the sun and the relief draw the contrast
  for(let i=0;i<256;i++)lut[i]=Math.pow(Math.max(i,10)/128,con*.66);
  // the scan holds light, height, second colour and roughness side by side
  for(let y=0,i=0;y<S;y++)for(let q=0;q<S;q++,i++){const j=i*4,L=lut[d[(y*W+q)*4]],e=d[(y*W+S+q)*4]/255,a=d[((y>>1)*W+2*S+(q>>1))*4]/255*ak,g=d[(((y>>1)+h)*W+2*S+(q>>1))*4]/255,k=L*(1-cav*.55*(1-e)*(1-e)*1.6+cav*.14);H[i]=e;c[j]=(A[0]+(B[0]-A[0])*a)*k;c[j+1]=(A[1]+(B[1]-A[1])*a)*k;c[j+2]=(A[2]+(B[2]-A[2])*a)*k;c[j+3]=255;ro[j]=ro[j+1]=Math.min(255,(.35+.65*g)*rg*255);ro[j+3]=255}
  const b=bp*SZ[name]/(TEXSCALE[name]/S)*.5*1.6;for(let y=0,i=0;y<S;y++){const u=((y+1)&(S-1))*S,v=((y-1)&(S-1))*S;for(let q=0;q<S;q++,i++){const nx=(H[y*S+((q-1)&(S-1))]-H[y*S+((q+1)&(S-1))])*b,ny=(H[v+q]-H[u+q])*b,l=1/Math.hypot(nx,ny,1),j=i*4;nm[j]=(nx*l*.5+.5)*255;nm[j+1]=(-ny*l*.5+.5)*255;nm[j+2]=(l*.5+.5)*255;nm[j+3]=255}}
  const T=(a,srgb)=>{const t=fit(new Uint8Array(a.buffer),S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=TEX.ani;t.flipY=true;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
  await new Promise(r=>setTimeout(r));return{map:T(c,true),normalMap:T(nm),roughnessMap:T(ro)}}
// leaves, palm fronds and grass, drawn once with see-through gaps: four cells in one picture
let leafT=null;function leafTex(){if(leafT)return leafT;const S=1024,h=S/2;let q=77;const R=()=>(q=(q*16807)%2147483647)/2147483647;
  leafT=canvasTex(S,S,c=>{c.clearRect(0,0,S,S);const g=(l)=>`rgb(${l*.97|0},${l|0},${l*.9|0})`;const leaf=(x,y,a,l,w,s)=>{c.save();c.translate(x,y);c.rotate(a);c.fillStyle=g(s);c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(l*.4,-w,l,0);c.quadraticCurveTo(l*.4,w,0,0);c.fill();c.strokeStyle=g(s*.72);c.lineWidth=1.5;c.beginPath();c.moveTo(0,0);c.lineTo(l*.92,0);c.stroke();c.restore()};
    // 0: a spray of broad leaves
    c.save();c.beginPath();c.rect(0,0,h,h);c.clip();for(let i=0;i<11;i++){const a=i/11*6.283+R()*.4,L=h*(.26+R()*.17);let x=h/2,y=h/2;c.strokeStyle=g(95);c.lineWidth=4;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(a)*L,y+Math.sin(a)*L);c.stroke();for(let k=1;k<=8;k++){const t=k/8;for(const s of[-1,1])leaf(x+Math.cos(a)*L*t,y+Math.sin(a)*L*t,a+s*(.95-t*.5)+R()*.4-.2,30+R()*20,8+R()*4,125+R()*120)}}c.restore();
    // 1: a palm frond, stem to tip left to right
    c.save();c.beginPath();c.rect(h,0,h,h);c.clip();for(let i=0;i<74;i++){const t=i/74,x=h+8+t*(h-60);for(const s of[-1,1])leaf(x,h/2,s*(1.05-t*.75)+R()*.12-.06,h*(.44*Math.sin(Math.PI*Math.min(1,t*.8+.17))+.05),5.5,140+R()*100)}c.fillStyle=g(150);c.fillRect(h+4,h/2-4,h-50,8);c.restore();
    // 2: grass blades from the bottom edge
    c.save();c.beginPath();c.rect(0,h,h,h);c.clip();for(let i=0;i<95;i++){const x=h*(.12+R()*.76),H=h*(.35+R()*.6),b=(x-h/2)*.55+(R()-.5)*90,w=4+R()*5,s=110+R()*130;c.fillStyle=g(s);c.beginPath();c.moveTo(x-w,S);c.quadraticCurveTo(x-w*.4+b*.2,S-H*.6,x+b,S-H);c.quadraticCurveTo(x+w*.6+b*.25,S-H*.55,x+w,S);c.fill()}c.restore();
    // 3: a pine branch
    c.save();c.beginPath();c.rect(h,h,h,h);c.clip();for(let i=0;i<60;i++){const t=i/60,x=h+10+t*(h-40);for(const s of[-1,1])for(let k=0;k<3;k++)leaf(x,h*1.5,s*(.75+R()*.5),h*(.40*(1-t*.8))*(.6+R()*.4),3.2,120+R()*110)}c.fillStyle=g(90);c.fillRect(h,h*1.5-4,h-40,8);c.restore()});
  leafT.generateMipmaps=true;leafT.minFilter=THREE.LinearMipmapLinearFilter;leafT.anisotropy=8;return leafT}
export function makeMaps(name,S=512){
  const f=recipes[name](),h=new Float32Array(S*S),c=new Uint8ClampedArray(S*S*4),ro=new Uint8ClampedArray(S*S*4),nm=new Uint8ClampedArray(S*S*4);
  for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++){const p=f(x/S,y/S),j=i*4;c[j]=p[0];c[j+1]=p[1];c[j+2]=p[2];c[j+3]=255;h[i]=p[3];ro[j]=ro[j+1]=p[4]*255;ro[j+2]=0;ro[j+3]=255}
  const b=BUMP[name]||2;
  for(let y=0,i=0;y<S;y++)for(let x=0;x<S;x++,i++){const X=(x+1)%S,Y=(y+1)%S,W=(x+S-1)%S,N=(y+S-1)%S;let nx=(h[y*S+W]-h[y*S+X])*b,ny=(h[N*S+x]-h[Y*S+x])*b;const l=1/Math.hypot(nx,ny,1),j=i*4;nm[j]=(nx*l*.5+.5)*255;nm[j+1]=(ny*l*.5+.5)*255;nm[j+2]=(l*.5+.5)*255;nm[j+3]=255}
  const T=(d,srgb)=>{const t=fit(new Uint8Array(d.buffer),S);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=TEX.ani;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t};
  return{map:T(c,true),normalMap:T(nm),roughnessMap:T(ro)};
}
// baked sky visibility (aAO) and baked lamp light (aL) per vertex
// where the sun is, shared by every surface so the haze brightens toward it
export const SUNU={d:{value:new THREE.Vector3(0,1,0)},c:{value:new THREE.Color(1,1,1)},g:{value:1}};
export function patchBaked(m,tile=true){
  m.customProgramCacheKey=()=>'b'+(tile?1:0);m.onBeforeCompile=s=>{
    // the same scan read again much larger breaks up the repeat
    if(tile&&m.map)s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','{vec4 a=texture2D(map,vMapUv);vec3 b=texture2D(map,mat2(.8,.6,-.6,.8)*vMapUv*.19+.37).rgb,v=textureLod(map,vMapUv,9.).rgb;float k=dot(b,vec3(.333))/max(dot(v,vec3(.333)),.02);a.rgb*=mix(1.,clamp(k,.6,1.45),.30);diffuseColor*=a;gH=clamp(dot(a.rgb,vec3(.333))/max(dot(v,vec3(.333)),.02),.3,1.7);}');
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float aAO;attribute vec3 aL;varying float vAO;varying vec3 vL,vW,vG;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAO=aAO;vL=aL;vW=position;vG=normal;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float vAO;varying vec3 vL,vW,vG;float gH=1.,gW=0.;float mh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float mn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(mh(i),mh(i+vec3(1,0,0)),f.x),mix(mh(i+vec3(0,1,0)),mh(i+vec3(1,1,0)),f.x),f.y),mix(mix(mh(i+vec3(0,0,1)),mh(i+vec3(1,0,1)),f.x),mix(mh(i+vec3(0,1,1)),mh(i+vec3(1,1,1)),f.x),f.y),f.z);}').replace('#include <color_fragment>',`#include <color_fragment>\n{float q=mn(vW*.37+3.)*.6+mn(vW*1.13)*.4;diffuseColor.rgb*=.91+.20*q;\nfloat wl=1.-smoothstep(.3,.7,abs(vG.y));float e=mn(vW*vec3(2.2,.6,2.2)+7.);float st=mn(vec3(vW.x*3.3,vW.y*.22,vW.z*3.3));float dn=(1.-smoothstep(.05,.45+e*1.1,vW.y))*.30+smoothstep(.60,.84,st)*.09;diffuseColor.rgb*=1.-wl*dn*vec3(.92,1.,1.1);\nfloat gm=mn(vec3(vW.x*.16,3.,vW.z*.16)),gs=smoothstep(.55,.75,mn(vec3(vW.x*.9,1.,vW.z*.9)));diffuseColor.rgb*=mix(1.,(.80+.36*gm)*(1.-gs*.14),smoothstep(.7,.9,vG.y));
#ifdef USE_MAP
if(uGr>.001){float n1=mn(vW*vec3(.55,.42,.55)+11.)*.62+mn(vW*2.6+5.)*.26+mn(vW*9.)*.12,low=1.-gH*.5;
// soot and damp: runs down walls, gathers at the foot, sits in the low parts of the surface first
float run=mn(vec3(vW.x*5.5,vW.y*.35+2.,vW.z*5.5))*mn(vec3(vW.x*1.1,vW.y*.12,vW.z*1.1)+4.);float dirt=smoothstep(.52,.74,n1*.72+low*.34+run*.30*wl);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.60,.56,.50),dirt*.62*uGr);
float foot=wl*(1.-smoothstep(.0,.75+e*.9,vW.y))*smoothstep(.25,.7,n1+low*.3);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.50,.45,.39),foot*.55*uGr);
// bleached and rubbed where the high parts catch weather
float wear=smoothstep(.60,.80,mn(vW*.8+21.)*.6+gH*.28);diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.16+.018,wear*.5*uGr);gW=dirt*.5-wear*.2;}
#endif
}`).replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nroughnessFactor=clamp(roughnessFactor*(1.-.30*smoothstep(.50,.72,mn(vW*.33+9.)))+gW*.25,.08,1.);').replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=pow(vAO,.86)*vec3(1.34,1.42,1.58);reflectedLight.indirectSpecular*=vAO*vAO;reflectedLight.indirectDiffuse+=diffuseColor.rgb*vL;\n// sunlight coming back up off the ground onto walls, ledges and ceilings near openings\nreflectedLight.indirectDiffuse+=diffuseColor.rgb*uSc*vec3(.62,.53,.42)*(.5-.5*normalize(vG).y)*vAO*vAO*.34;').replace('#include <common>','#include <common>\nuniform vec3 uSd,uSc;uniform float uGr;').replace('#include <fog_fragment>','#ifdef USE_FOG\nfloat ff=smoothstep(fogNear,fogFar,vFogDepth);float sg=pow(max(dot(normalize(vW-cameraPosition),uSd),0.),6.);gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,uSc,sg*.75),max(ff,(1.-exp(-vFogDepth*.014))*(.15+.26*sg)));\n#endif');s.uniforms.uSd=SUNU.d;s.uniforms.uSc=SUNU.c;s.uniforms.uGr=SUNU.g;
  };return m;
}
const cache={};
export function getMat(name){
  if(cache[name])return cache[name];let m;
  if(name==='glass')m=new THREE.MeshStandardMaterial({color:0x9fb4ba,transparent:true,opacity:.28,roughness:.06,metalness:.2,depthWrite:false,side:THREE.DoubleSide});
  else if(name==='emit'){m=new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false});m.color.setScalar(1.9)}
  else if(name==='water')m=new THREE.MeshStandardMaterial({color:0x0e3a4a,roughness:.12,metalness:.1});
  else if(name==='leaf')m=patchBaked(new THREE.MeshStandardMaterial({color:0xe2d3ae,vertexColors:true,roughness:.72,side:THREE.DoubleSide,map:leafTex(),alphaTest:.42}),false);
  else if(name==='plain')m=patchBaked(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.6}));
  else if(name==='chrome')m=patchBaked(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.85}));
  else m=patchBaked(new THREE.MeshStandardMaterial({...(scanned[name]||makeMaps(recipes[name]?name:'concrete')),vertexColors:true,metalness:name==='metal'||name==='steel'||name==='panel'?.35:0,roughness:1}));
  m.name=name;return cache[name]=m;
}
export function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// change how sharply textures are read at a slant, on everything already made
export function setAni(n){if(TEX.ani===n)return;TEX.ani=n;const T=new Set();for(const k in cache){const m=cache[k];for(const q of['map','normalMap','roughnessMap'])if(m[q])T.add(m[q])}for(const t of T){t.anisotropy=n;t.needsUpdate=true}}
