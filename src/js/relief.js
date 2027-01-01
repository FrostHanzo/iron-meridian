// Machined detail for first-person guns. The gun's own shape is flattened into three views (left, right, top). From
// those come the shade in the gaps, the worn edges, and a design cut into every bare flat: pockets, slots, ribs and pins.
// The result is one texture for each gun, so a plain slab of receiver reads as milled metal with no extra triangles.
import * as THREE from 'three';
const W=1408,H=300,T=168,HT=H*2+T;
const blank=new THREE.DataTexture(new Uint8Array([128,128,255,0]),1,1);blank.needsUpdate=true;
export const RL={t:{value:blank},b:{value:new THREE.Vector4(0,1,0,1)},on:{value:0}};
const cache=new Map();
export function useRelief(key,g,o){let r=cache.get(key);if(!r){try{r=bake(g,o)}catch(e){console.error('relief',e);r={t:blank,b:[0,1,0,1]}}cache.set(key,r);if(cache.size>16){const k=cache.keys().next().value,q=cache.get(k);cache.delete(k);if(q.t!==blank)q.t.dispose()}}else{cache.delete(key);cache.set(key,r)}RL.t.value=r.t;RL.b.value.set(...r.b)}
const ss=(a,b,x)=>{x=(x-a)/(b-a);x=x<0?0:x>1?1:x;return x*x*(3-2*x)};
// running box blur, both ways
function blur(S,w,h,r,D,tmp){const n=1/(2*r+1);for(let y=0;y<h;y++){const o=y*w;let s=S[o]*(r+1);for(let i=0;i<r;i++)s+=S[o+Math.min(w-1,i)];for(let x=0;x<w;x++){s+=S[o+Math.min(w-1,x+r)];tmp[o+x]=s*n;s-=S[o+Math.max(0,x-r)]}}
  for(let x=0;x<w;x++){let s=tmp[x]*(r+1);for(let i=0;i<r;i++)s+=tmp[Math.min(h-1,i)*w+x];for(let y=0;y<h;y++){s+=tmp[Math.min(h-1,y+r)*w+x];D[y*w+x]=s*n;s-=tmp[Math.max(0,y-r)*w+x]}}}
function bake(g,{seed=1,sec=false,lab=null}){
  g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),M=new THREE.Matrix4(),v=new THREE.Vector3(),L=[];let a0=1e9,a1=-1e9;
  g.traverse(o=>{if(!o.isMesh||!o.visible||o.material.transparent||o.material.isMeshBasicMaterial||!o.geometry.attributes.normal)return;const p=o.geometry.attributes.position,ix=o.geometry.index,n=p.count,P=new Float32Array(n*3);M.multiplyMatrices(inv,o.matrixWorld);for(let i=0;i<n;i++){v.fromBufferAttribute(p,i).applyMatrix4(M);P[i*3]=v.x;P[i*3+1]=v.y;P[i*3+2]=-v.z;if(-v.z<a0)a0=-v.z;if(-v.z>a1)a1=-v.z}L.push([P,ix?ix.array:null,ix?ix.count:n,o.material.userData.kd||0])});
  a0=Math.max(a0,-.42);a1=Math.min(a1,.72);const len=Math.max(.2,a1-a0),px=W/len,y0=-.115,hy=.235,py=H/hy,x0=-.06,hx=.12,pt=T/hx,LOW=-9;
  const D=[new Float32Array(W*H).fill(LOW),new Float32Array(W*H).fill(LOW),new Float32Array(W*T).fill(LOW)],K=new Uint8Array(W*H);
  const tri=(B,h,k,X0,Y0,Z0,X1,Y1,Z1,X2,Y2,Z2,kd)=>{const A=(X1-X0)*(Y2-Y0)-(X2-X0)*(Y1-Y0);if(Math.abs(A)<1e-4)return;const xa=Math.max(0,Math.ceil(Math.min(X0,X1,X2)-.5)),xb=Math.min(W-1,Math.floor(Math.max(X0,X1,X2)+.5)),ya=Math.max(0,Math.ceil(Math.min(Y0,Y1,Y2)-.5)),yb=Math.min(h-1,Math.floor(Math.max(Y0,Y1,Y2)+.5)),q=1/A,e=-.02;
    for(let y=ya;y<=yb;y++)for(let x=xa;x<=xb;x++){const u=((x-X0)*(Y2-Y0)-(X2-X0)*(y-Y0))*q,w=((X1-X0)*(y-Y0)-(x-X0)*(Y1-Y0))*q;if(u<e||w<e||u+w>1-e)continue;const z=Z0+(Z1-Z0)*u+(Z2-Z0)*w,i=y*W+x;if(z>B[i]){B[i]=z;if(k===0)K[i]=kd}}};
  for(const[P,ix,n,kd]of L)for(let i=0;i<n;i+=3){const a=(ix?ix[i]:i)*3,b=(ix?ix[i+1]:i+1)*3,c=(ix?ix[i+2]:i+2)*3,A=q=>(P[q+2]-a0)*px,Y=q=>(P[q+1]-y0)*py,X=q=>(P[q]-x0)*pt;
    // facing: only the half that looks at each view
    const nx=(P[b+1]-P[a+1])*-(P[c+2]-P[a+2])+(P[b+2]-P[a+2])*(P[c+1]-P[a+1]);
    if(nx<=0)tri(D[0],H,0,A(a),Y(a),-P[a],A(b),Y(b),-P[b],A(c),Y(c),-P[c],kd);if(nx>=0)tri(D[1],H,1,A(a),Y(a),P[a],A(b),Y(b),P[b],A(c),Y(c),P[c],kd);tri(D[2],T,2,A(a),X(a),P[a+1],A(b),X(b),P[b+1],A(c),X(c),P[c+1],kd)}
  const out=new Uint8Array(W*HT*4),tmp=new Float32Array(W*H),B1=new Float32Array(W*H),B2=new Float32Array(W*H),mm=.001*px,my=.001*py;
  for(let s=0;s<3;s++){const d=D[s],h=s===2?T:H,N=W*h,off=(s===0?0:s===1?H:H*2)*W*4,Q=s===2?pt:py,rel=new Float32Array(N);
    if(s<2)design(d,K,rel,W,h,px,py,a0,y0,seed+(s?7:0),sec,s,lab);
    // empty space counts as far below, but not so far that it swamps the blur
    const F=new Float32Array(N);let hi=0;for(let i=0;i<N;i++)if(d[i]>hi)hi=d[i];for(let i=0;i<N;i++)F[i]=(d[i]===LOW?-.01:d[i])+rel[i];
    blur(F,W,h,Math.max(2,Math.round(2.2*mm)),B1,tmp);blur(F,W,h,Math.max(3,Math.round(6*mm)),B2,tmp);
    for(let y=0;y<h;y++)for(let x=0;x<W;x++){const i=y*W+x,o=off+i*4,l=x?i-1:i,r=x<W-1?i+1:i,u=y?i-W:i,w=y<h-1?i+W:i;
      const gx=(rel[r]-rel[l])*.5*px,gy=(rel[w]-rel[u])*.5*Q,c1=B1[i]-F[i],c2=B2[i]-F[i];
      out[o]=128+Math.max(-1,Math.min(1,gx*.8))*127;out[o+1]=128+Math.max(-1,Math.min(1,gy*.8))*127;
      const ao=1-Math.min(.62,Math.max(0,c1)/.0018*.55)-Math.min(.42,Math.max(0,c2)/.0055*.5);out[o+2]=255*Math.max(.1,ao);
      out[o+3]=d[i]===LOW?0:255*Math.min(1,Math.max(0,-c1-.00022)/.00075)}}
  const t=new THREE.DataTexture(out,W,HT);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return{t,b:[a0,1/len,y0,1/hy]}}
// cut a design into every bare flat of one side
function design(d,K,rel,w,h,px,py,a0,y0,seed,sec,side,lab){const N=w*h,flat=new Uint8Array(N),e=.00006;
  for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,c=d[i];if(c<-1)continue;if(Math.abs(d[i+1]-c)<e&&Math.abs(d[i-1]-c)<e&&Math.abs(d[i+w]-c)<e&&Math.abs(d[i-w]-c)<e)flat[i]=1}
  // distance to the edge of the flat, in pixels (rows and columns are close enough to square)
  const E=new Float32Array(N),k=px/py;for(let i=0;i<N;i++)E[i]=flat[i]?1e6:0;const D1=1,D2=k,DD=Math.hypot(1,k);
  for(let y=1;y<h;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(E[i])E[i]=Math.min(E[i],E[i-1]+D1,E[i-w]+D2,E[i-w-1]+DD,E[i-w+1]+DD)}for(let y=h-2;y>=0;y--)for(let x=w-2;x>0;x--){const i=y*w+x;if(E[i])E[i]=Math.min(E[i],E[i+1]+D1,E[i+w]+D2,E[i+w+1]+DD,E[i+w-1]+DD)}
  const id=new Int32Array(N),st=new Int32Array(N);let n=0,sd=seed*16807%2147483647||1;const R=()=>(sd=sd*16807%2147483647)/2147483647,mm=.001*px;
  for(let i0=0;i0<N;i0++){if(!flat[i0]||id[i0])continue;n++;let sp=0,ct=0,xa=w,xb=0,ya=h,yb=0;st[sp++]=i0;id[i0]=n;const px0=[];while(sp){const i=st[--sp];px0.push(i);ct++;const x=i%w,y=i/w|0;if(x<xa)xa=x;if(x>xb)xb=x;if(y<ya)ya=y;if(y>yb)yb=y;for(const j of[i-1,i+1,i-w,i+w])if(flat[j]&&!id[j]){id[j]=n;st[sp++]=j}}
    const Lmm=(xb-xa)/mm,Hmm=(yb-ya)/py*1000,kd=K[i0];if(ct<(sec?220:420)*mm*py*.001||Hmm<9||Lmm<22||kd===3)continue;
    // cells along the flat, with slanted ribs between them
    const cells=[],lx=!side&&lab?(lab[0]-a0)*1000:-99;let c=xa/mm,rb=0;const end=xb/mm;while(c<end){const fore=a0+c*.001>.165&&!sec,l=fore?300:26+R()*34,q=Math.min(end,c+l);cells.push({a:c,b:end-q<20?(q=>end)(0):q,k:fore?'slots':R()<.5?'pocket':!rb&&R()<.6?(rb=1,'ribs'):'plain',s:(R()<.5?-1:1)*.34,pin:R()});{const z=cells[cells.length-1];c=z.b;if(z.k!=='slots'&&z.b>lx-4&&z.a<lx+66){if(z.k==='ribs')rb=0;z.k='pocket';z.lb=1}}}
    let ymx=0,ymi=0;const mid=(ya+yb)/2/py*1000,inset=kd===2?2.6:2.2;
    const cy=new Float32Array(w);{const lo=new Float32Array(w).fill(1e9),hi=new Float32Array(w);for(const i of px0){const x=i%w,y=(i/w|0)/py*1000;if(y<lo[x])lo[x]=y;if(y>hi[x])hi[x]=y}for(let x=xa;x<=xb;x++)cy[x]=(lo[x]+hi[x])/2;
      const hh=new Float32Array(w);for(let x=xa;x<=xb;x++)hh[x]=hi[x]-lo[x];cy.hh=hh}
    for(const i of px0){const x=i%w,y=(i/w|0)/py*1000,X=x/mm,dd=E[i]/mm;let q=null;const sx=X-(y-mid)*.0;for(const z of cells)if(X>=z.a&&X<=z.b){q=z;break}if(!q)continue;let r=0;
      // a hairline step all the way round, as if the cover were a separate part
      r-=.00022*(1-ss(.18,.55,Math.abs(dd-1.5)));
      if(q.k==='slots'){const pit=39,u=((X-q.a+6)%pit)-pit/2,fit=(q.b-q.a)>30&&cy.hh[x]>13,c0=mid,sl=Math.hypot(Math.max(0,Math.abs(u)-12.5),y-c0)-3.3;if(fit&&dd>1.5&&X-q.a>4&&q.b-X>4)r-=.0021*(1-ss(-.9,.25,sl));const s2=Math.hypot(Math.max(0,Math.abs(u)-12.5),y-c0)-5.6;r-=.0005*(1-ss(-.6,.6,s2))}
      else{const sl=q.s*(y-mid),ea=X-q.a-sl-2.4,eb=q.b-X+sl-2.4,m=Math.min(dd-inset-1.2,q.a>xa/mm+1?ea:99,q.b<end-1?eb:99);
        if(q.k==='pocket')r-=.0011*ss(0,1.1,m);
        else if(q.k==='ribs'){const v=((y-mid)%4.4+4.4)%4.4;r-=.0008*ss(0,.8,m-1)*(1-ss(.75,1.5,Math.abs(v-2.2)))}
        else{const pa=(q.a+q.b)/2,pz=mid+(q.pin-.5)*Hmm*.35,z=Math.hypot(X-pa,y-pz);if(q.b-q.a>12){r+=.0006*(1-ss(2.5,3.1,z))*ss(.9,1.4,z);r-=.0004*(1-ss(.2,.6,Math.abs(z-3.7)))}}}
      rel[i]=r}}}
