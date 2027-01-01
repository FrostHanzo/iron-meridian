// Ladders and the high spots they lead to. place() runs while a map is being built: it finds flat roofs near the middle
// of the map, looks for a bare stretch of wall with clear ground below and a clear roof above, and puts ladders there.
// A map with too few usable roofs gets scaffold lookouts instead. link() runs once the ground has its final shape.
const PAR=.55; // height of the low wall round a flat roof
export function place(w){w.ladders=w.ladders||[];const D=w.def;if(D.noladder)return;w.s=1;const FH=3.2,X=Math.max(-w.x0,w.x1),Z=Math.max(-w.z0,w.z1),hs=[];
  // nobody may walk through a pitched roof now that flat ones next door can be reached
  for(const[o,s]of w.houses||[])if(o.gable){const r=s<0?[-o.x1,-o.z1,-o.x0,-o.z0]:[o.x0,o.z0,o.x1,o.z1],b=w.col(r[0]-.4,(o.f||1)*FH+.05,r[1]-.4,r[2]+.4,30,r[3]+.4,'clip');b.hi=1}
  for(const[o,s]of w.houses||[]){if(o.gable||o.noroof||(o.f||1)>2||o.noup)continue;const r=s<0?[-o.x1,-o.z1,-o.x0,-o.z0]:[o.x0,o.z0,o.x1,o.z1],cx=(r[0]+r[2])/2,cz=(r[1]+r[3])/2;if(r[2]-r[0]<3.4||r[3]-r[1]<3.4||Math.abs(cx)>X*.68||Math.abs(cz)>Z*.92)continue;hs.push({r,Y:(o.f||1)*FH,cx,cz,d:Math.hypot(cx,cz*.8)+((o.f||1)>1?-2:0)})}
  hs.sort((a,b)=>Math.round((a.d-b.d)*10)||a.cx-b.cx);let roofs=0;
  for(const h of hs){if(roofs>=5)break;const[x0,z0,x1,z1]=h.r,S=[];
    for(const[nx,nz,len]of[[0,-1,x1-x0],[0,1,x1-x0],[-1,0,z1-z0],[1,0,z1-z0]]){let best=null;for(let t=.75;t<len-.7;t+=.25){const x=nx?(nx<0?x0:x1):x0+t,z=nz?(nz<0?z0:z1):z0+t;if(!fits(w,x,z,nx,nz,h.Y))continue;const e=Math.min(t,len-t),sc=-Math.abs(e-1.6)-.4*Math.abs(t-len/2)/len;if(!best||sc>best.sc)best={x,z,nx,nz,sc}}
      if(best){best.out=Math.abs(best.x+nx*2)/X;S.push(best)}}
    if(!S.length)continue;S.sort((a,b)=>b.sc-a.sc);const a=S[0],b=S.find(q=>q.nx===-a.nx&&q.nz===-a.nz)||S[1];for(const q of b?[a,b]:[a])make(w,q.x,q.z,q.nx,q.nz,w.floorAt(q.x+q.nx*.5,q.z+q.nz*.5,1),h.Y+PAR);roofs++}
  let n=roofs;if(n<2&&!D.noperch)for(const s of[-1,1]){const p=clear(w,s,X,Z);if(p)perch(w,p[0],p[1],s)}}
function fits(w,x,z,nx,nz,Y){const g=w.floorAt(x+nx*.5,z+nz*.5,1);if(g<-.2||g>.9)return false;
  if(Math.abs(x+nx)>w.x1-1.2||Math.abs(z+nz)>w.z1-1.2||Math.abs(x+nx)>-w.x0-1.2)return false;
  for(let y=g+.15;y<Y+PAR-.1;y+=.3)for(const q of[-.42,0,.42])if(!w.overlap(x-nx*.13-nz*q,y,z-nz*.13+nx*q,.03,.05))return false;
  if(w.overlap(x+nx*.47,g+.06,z+nz*.47,.38,Y+PAR+1.9-g)||w.overlap(x+nx*1.15,g+.45,z+nz*1.15,.36,1.4)||w.overlap(x+nx*1.8,g+.45,z+nz*1.8,.36,1.4))return false;
  return!w.overlap(x-nx*.8,Y+.06,z-nz*.8,.38,1.9)&&!w.overlap(x-nx*1.5,Y+.06,z-nz*1.5,.36,1.9)&&!(w.ladders.some(l=>Math.hypot(l.x-x,l.z-z)<3))&&!(w.wet||[]).some(q=>x+nx>q[0]&&x+nx<q[2]&&z+nz>q[1]&&z+nz<q[3])}
// the two rails, the rungs and the brackets that hold them off the wall
export function make(w,x,z,nx,nz,y0,y1){const c=0x5d6468,tx=-nz,tz=nx,k=.15,W=.23,top=y1+.05,B=(u0,v0,u1,v1,a,b)=>{const P=[x+nx*u0+tx*v0,z+nz*u0+tz*v0],Q=[x+nx*u1+tx*v1,z+nz*u1+tz*v1];w.V(Math.min(P[0],Q[0]),a,Math.min(P[1],Q[1]),Math.max(P[0],Q[0]),b,Math.max(P[1],Q[1]),'chrome',c)};
  for(const s of[-1,1]){const v=s*W;B(k-.03,v-.014,k+.03,v+.014,y0-.02,top+.55);for(let y=y0+.5;y<y1;y+=1.35)B(0,v-.02,k,v+.02,y,y+.03);B(-.2,v-.014,k+.03,v+.014,top+.52,top+.57);B(-.24,v-.014,-.19,v+.014,y1,top+.57)}
  for(let y=y0+.28;y<y1;y+=.3)B(k-.016,-W,k+.016,W,y,y+.03);
  w.ladders.push({x,z,nx,nz,y0,y1});(w.keep=w.keep||[]).push([Math.min(x,x+nx*2.4)-1.7,Math.min(z,z+nz*2.4)-1.7,Math.max(x,x+nx*2.4)+1.7,Math.max(z,z+nz*2.4)+1.7])}
function clear(w,s,X,Z){let b=null,bs=1e9;for(let x=X*.10;x<X*.5;x+=1)for(let z=-Z*.75;z<=Z*.75;z+=1){const px=s*x,pz=s*z,g=w.floorAt(px,pz,1.2);if(g<-.1||g>.05)continue;if(w.overlap(px,.06,pz,2.5,8)||w.overlap(px+s*2.9,.1,pz,1.25,2))continue;if((w.keep||[]).some(q=>px>q[0]-2&&px<q[2]+2&&pz>q[1]-2&&pz<q[3]+2)||(w.wet||[]).some(q=>px>q[0]-2&&px<q[2]+2&&pz>q[1]-2&&pz<q[3]+2)||w.spawns.some(q=>Math.hypot(q.x-px,q.z-pz)<9)||(w.zones||[]).some(q=>Math.hypot(q.x-px,q.z-pz)<4))continue;const sc=Math.abs(x-X*.26)+Math.abs(Math.abs(z)-Z*.45)*.7;if(sc<bs){bs=sc;b=[px,pz]}}return b}
// a scaffold lookout: open below, a plank deck with chest-high boards, one ladder facing away from the other team
function perch(w,x,z,s){const sea=w.def.theme.back==='sea',H=3.3,R=1.35,pt=sea?0xe4e9ea:0x6a7074,BM=sea?'paint':'wood',b0=sea?0xeef2f2:0xa88c60;for(const a of[-1,1])for(const b of[-1,1]){const px=x+a*(R-.06),pz=z+b*(R-.06);w.B(px-.05,0,pz-.05,px+.05,H+1.05,pz+.05,'metal',pt);w.V(px-.13,0,pz-.13,px+.13,.04,pz+.13,'metal',pt)}
  for(const y of[1.05,2.15]){w.V(x-R,y,z-R,x+R,y+.045,z-R+.045,'metal',pt);w.V(x-R,y,z+R-.045,x+R,y+.045,z+R,'metal',pt);w.V(x-s*R-.022,y,z-R,x-s*R+.022,y+.045,z+R,'metal',pt)}
  w.B(x-R,H-.12,z-R,x+R,H,z+R,'wood',sea?0xc9a878:0xb79a6c);w.V(x-R-.02,H-.2,z-R-.02,x+R+.02,H-.12,z+R+.02,'metal',pt);
  // boards on the three open sides, a low lip where the ladder comes up
  w.B(x-R,H+.1,z-R,x+R,H+.95,z-R+.05,BM,b0);w.B(x-R,H+.1,z+R-.05,x+R,H+.95,z+R,BM,b0);const f=x-s*R;w.B(Math.min(f,f+s*.05),H+.1,z-R,Math.max(f,f+s*.05),H+.95,z+R,BM,b0);
  const lx=x+s*R;w.B(Math.min(lx,lx-s*.05),H+.1,z-R,Math.max(lx,lx-s*.05),H+.95,z-.5,BM,b0);w.B(Math.min(lx,lx-s*.05),H+.1,z+.5,Math.max(lx,lx-s*.05),H+.95,z+R,BM,b0);
  make(w,lx+s*.02,z,s,0,0,H);w.ladders[w.ladders.length-1].open=1;w.perches=(w.perches||0)+1;(w.keep=w.keep||[]).push([x-R-1.9,z-R-1.9,x+R+1.9,z+R+1.9])}
// final heights, and the way bots get up and down
export function link(w,nodes,cells){if(!w.ladders)return;w.ladders=w.ladders.filter(l=>{
    const fx=l.x+l.nx*.5,fz=l.z+l.nz*.5,g=w.floorAt(fx,fz,w.H?w.H(fx,fz)+1:1),t=w.floorAt(l.x-l.nx*.13,l.z-l.nz*.13,g+9);if(t-g<2.4||t-g>8.2)return false;l.y0=g;l.y1=t;l.clear=[.5,1,1.5].every(u=>!w.overlap(l.x+l.nx*u,g+.5,l.z+l.nz*u,.34,1.3));
    let a=null,b=null,ad=1.7,bd=2;for(const n of nodes){const u=(n.x-l.x)*l.nx+(n.z-l.z)*l.nz,v=Math.abs((n.x-l.x)*-l.nz+(n.z-l.z)*l.nx);if(v>1.1)continue;if(u>.4&&Math.abs(n.y-g)<.6){const d=Math.abs(u-.8)+v;if(d<ad){ad=d;a=n}}else if(u<-.3&&n.y>t-.75&&n.y<t+.3){const d=Math.abs(u+.8)+v;if(d<bd){bd=d;b=n}}}
    if(!a||!b)return l.ok=false,true;const c=(t-g)*2.2+2;a.n.push(b.i,c);b.n.push(a.i,c*.7);l.ok=true;return true})}
