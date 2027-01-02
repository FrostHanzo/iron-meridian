// World: axis-aligned collision, map-building helpers, baked light, navigation grid.
import * as THREE from 'three';import {lift,sheet,hitGround,RELIEF} from './terrain.js';import {scatter,greens,smooth,chips,razor} from './clutter.js';
import {getMat,TEXSCALE} from './textures.js';
import {place as ladders,link,make} from './ladders.js';import {place as edges,cut as cutEdge,edgeOf,past,line} from './edges.js';
export const FH=3.2;            // floor-to-floor height
const CELL=4,STEP=.47;
const hex=c=>{const k=new THREE.Color(c);return[k.r,k.g,k.b]};

// Layouts are drawn on a compact plan and laid out at map scale: ground, walls, rooms and stairs
// stretch together, while cars, crates, doors and people stay life-size.
export class Layout{
  constructor(w){this.w=w;this.kx=w.kx;this.kz=w.kz;this.put=[]}
  get s(){return this.w.s} set s(v){this.w.s=v}
  X(x){return x*this.kx} Z(z){return z*this.kz}
  sym(f){f();this.s=-1;f();this.s=1}
  ladder(x,z,nx,nz,y0,y1){const w=this.w,s=w.s;w.ladders=w.ladders||[];w.s=1;make(w,x,z,nx,nz,y0,y1);w.ladders[w.ladders.length-1].open=1;w.s=s}
  ground(...a){return this.w.ground(...a)} perimeter(...a){return this.w.perimeter(...a)}
  // things that sit together stay together
  at(x,z,y=0){let b=null,bd=y>.3?2.6:1.75;for(const p of this.put){if(p.s!==this.s)continue;const d=Math.hypot(p.x-x,p.z-z);if(d<bd){bd=d;b=p}}const q=b?[b.X+x-b.x,b.Z+z-b.z]:[this.X(x),this.Z(z)];this.put.push({x,z,X:q[0],Z:q[1],s:this.s});return q}
  wall(ax,c,a,b,y0,y1,t,mat,tint,ops=[],trim,pen){const k=ax==='x'?this.kx:this.kz,q=ax==='x'?this.kz:this.kx;return this.w.wall(ax,c*q,a*k,b*k,y0,y1,t,mat,tint,ops.map(o=>[o[0]*k,o[1]*k,o[2],o[3]]),trim,pen)}
  stairs(x,z,d,y,rise,w=1.5,mat,tint){const a=d[1]==='x';return this.w.stairs(this.X(x),this.Z(z),d,y,rise,w*(a?this.kz:this.kx),mat,tint,.3*(a?this.kx:this.kz))}
  house(o){const{kx,kz}=this,q={...o,x0:o.x0*kx,x1:o.x1*kx,z0:o.z0*kz,z1:o.z1*kz},sc=(t,k)=>t&&t.trim().split(/\s+/).map(e=>e[0]+(parseFloat(e.slice(1))*k).toFixed(3)).join(' ');
    for(const f of['','1','2']){for(const e of'ns')if(o[e+f])q[e+f]=sc(o[e+f],kx);for(const e of'we')if(o[e+f])q[e+f]=sc(o[e+f],kz);
      if(o['p'+f])q['p'+f]=o['p'+f].map(p=>{const X=p[0]==='x',k=X?kx:kz,l=X?o.x0:o.z0,h=X?o.x1:o.z1,e=v=>v-l<.42?l*k+.25:h-v<.42?h*k-.25:v*k;return[p[0],p[1]*(X?kz:kx),e(p[2]),e(p[3]),sc(p[4],k)]})}
    if(o.st)q.st=[o.st[0]*kx,o.st[1]*kz,o.st[2]];return this.w.house(q)}
  G(g,m,t,x,y,z,...r){return this.w.G(g,m,t,this.X(x),y,this.Z(z),...r)}
  lamp(x,y,z,...r){return this.w.lamp(this.X(x),y,this.Z(z),...r)}
  sign(t,x,y,z,...r){return this.w.sign(t,this.X(x),y,this.Z(z),...r)}
  // teams start behind the end blocks; the old spots stay as spawns further in
  spawn(x,z,...r){const d=this.w.def,g=d.wing||0;if(g&&Math.abs(x)>d.bounds[2]*.88)this.w.spawn(this.X(x)+Math.sign(x)*g,this.Z(z)*.94,...r);return this.w.spawn(this.X(x),this.Z(z),...r)}
  fire(x,z,...r){return this.w.fire(this.X(x),this.Z(z),...r)}
  zone(x,z,y=0,r=4){return this.w.zone(this.X(x),this.Z(z),y,r*1.15)}
}
for(const f of['B','V','col'])Layout.prototype[f]=function(x0,y0,z0,x1,y1,z1,...r){return this.w[f](x0*this.kx,y0,z0*this.kz,x1*this.kx,y1,z1*this.kz,...r)};
for(const f of['patch','line'])Layout.prototype[f]=function(x0,z0,x1,z1,...r){const b=this.w.def.bounds,g=this.w.def.wing||0,L=x0<b[0]+1.2?g:0,R=x1>b[2]-1.2?g:0;return this.w[f](x0*this.kx-L,z0*this.kz,x1*this.kx+R,z1*this.kz,...r)};
Layout.prototype.bush=function(x,z,...r){return this.w.bush(this.X(x),this.Z(z),...r)};Layout.prototype.crop=function(a,z,b,...r){return this.w.crop(this.X(a),this.Z(z),this.X(b),...r)};
for(const f of['slab','railing','awning','sofa','hedge'])Layout.prototype[f]=function(x0,z0,x1,z1,...r){return this.w[f](x0*this.kx,z0*this.kz,x1*this.kx,z1*this.kz,...r)};
for(const[f,i]of[['crate',1],['barrel',1],['container',1],['car',9],['truck',9],['tank',9],['palm',9],['tree',9],['pole',9],['stall',9],['barrier',9],['sandbags',9]])Layout.prototype[f]=function(x,z,...r){const q=f==='pole'?[this.X(x),this.Z(z)]:this.at(x,z,i===1?r[1]:0);return this.w[f](q[0],q[1],...r)};

// The block at each end of a map: two buildings you can walk through hold the three lanes apart, with cover in
// between. Sizes here are real metres. The same block, turned round, sits at the other end.
const TOWN={relay:{a:['plaster',0xe4cda0,0x6a5a40,'concrete'],b:['concrete',0xd2c4a6,0x6a5a40,'concrete'],p:'yard'},casa:{a:['stucco',0xf6efe2,0x8a5a3c,'tile'],b:['stucco',0xf2dcc0,0x8a5a3c,'tile'],p:'garden'},checkpoint:{a:['plaster',0xe0b890,0x4a5a50,'concrete'],b:['stucco',0xe8dcc0,0x8a3a30,'concrete'],p:'street'},
  terminal:{a:['concrete',0xe2e6e6,0x3a5a78,'tile'],b:['brick',0xffffff,0x3a4448,'tile'],p:'yard'},backstreets:{a:['brick',0xffffff,0x4a4a44,'concrete'],b:['plaster',0xd0c8b4,0x8a3a30,'concrete'],p:'street'},overpass:{a:['brick',0xe8dccc,0x3a4448,'concrete'],b:['concrete',0xd8cfc0,0x3a4448,'concrete'],p:'street'},
  neon:{a:['panel',0x5a6484,0x2a3040,'tile'],b:['concrete',0x8a92a8,0x2a3040,'tile'],p:'street'},whiteout:{a:['metal',0xa86a54,0xe8ecec,'wood'],b:['metal',0x7f98a4,0xe8ecec,'wood'],p:'yard'},medina:{a:['plaster',0xead0a0,0x8a5a3c,'tile'],b:['plaster',0xe0b888,0x3a6a78,'tile'],p:'souk'},
  mayday:{a:['plaster',0xe4cda0,0x5a6a6a,'concrete'],b:['plaster',0xd4b488,0x7a4a34,'concrete'],p:'souk'},kumo:{a:['stucco',0xf4eee0,0x3a2a20,'wood'],b:['stucco',0xf4eee0,0x3a2a20,'wood'],p:'bush'},lastchance:{a:['stucco',0xe0c0a0,0x4a7a78,'tile'],b:['brick',0xf0dcc8,0x5a4a3a,'concrete'],p:'street'},
  blockd:{a:['concrete',0xc8ccc4,0x4a5a5a,'concrete'],b:['brick',0xffffff,0x4a5a5a,'concrete'],p:'yard'},hollow:{a:['wood',0x8a6a4c,0x4a3828,'wood'],b:['wood',0x7a5c40,0x4a3828,'wood'],p:'bush'},cutlass:{a:['wood',0xb8946c,0x5a4430,'wood'],b:['wood',0xa88460,0x5a4430,'wood'],p:'bush'},
  finca:{a:['brick',0xd8b894,0x5a4a3a,'concrete'],b:['wood',0xb0906c,0x5a4430,'dirt'],p:'bush'},greyworks:{a:['concrete',0xc8c8bc,0x5a6a5a,'concrete'],b:['brick',0xffffff,0x5a6a5a,'concrete'],p:'yard'},
  brevelle:{a:['stone',0xe0d4bc,0x5a6a72,'wood'],b:['brick',0xffffff,0xd8d2c4,'wood'],p:'street'},siroc:{a:['plaster',0xe8cc9c,0x7a5a3c,'dirt'],b:['plaster',0xd8b484,0x7a5a3c,'dirt'],p:'souk'},highwater:{a:['wood',0x9a7450,0x4a3828,'wood'],b:['stone',0xd0c8b8,0x4a3828,'concrete'],p:'bush'},
  luzia:{a:['stucco',0x6ab0b8,0xf4ecdc,'tile'],b:['stucco',0xf0c860,0xf4ecdc,'tile'],p:'garden'},skyrail:{a:['concrete',0xd0ccc4,0x3a4248,'tile'],b:['panel',0x5a6a78,0x24282c,'tile'],p:'street'}};
function wings(w,l){const id=w.def.id,G=w.def.wing,D=w.z1-w.z0,X=w.x0,R=()=>w.rnd(),E=X+G; // E: where the old map begins
  const hi=t=>(w.def.theme.night?0xbcd0ff:0xffd9a8);
  if(id==='sunny'){w.sym(()=>{w.house({x0:X+3.2,z0:-3.4,x1:X+8.6,z1:2.6,mat:'siding',c:0xe8dcc0,trim:0xffffff,gable:'z',fm:'wood',bare:1,n:'d'+(X+5.9),s:'d'+(X+5.9),e:'w-.4',w:''});w.hedge(X+7,8.4,X+8,15,1.25);w.hedge(X+7,-17,X+8,-10.6,1.25);w.tree(X+4.2,-13.6,6);w.tree(X+4.4,19.6,5.4);w.crate(X+10.2,5,1.1);w.B(X+3,0,11.6,X+5,.75,13,'wood',0xc8a478,1);w.B(X+9.4,0,-22,X+9.7,1.5,-18.6,'wood',0xd8c8a8,1)});return}
  const S=TOWN[id];if(!S)return;const kx=w.kx,kz=w.kz;w.kx=w.kz=1.4;
  w.sym(()=>{const a0=X+6.4,a1=E-1.2,am=(a0+a1)/2,az0=-D*.27,az1=az0+Math.max(13,D*.20),b0=X+6.8,b1=E-.8,bm=(b0+b1)/2,bz0=D*.115,bz1=bz0+Math.max(9.5,D*.15),[m1,c1,t1,f1]=S.a,[m2,c2,t2,f2]=S.b;
    // two floors, stairs along the outer wall, a window over the middle lane
    w.house({x0:a0,z0:az0,x1:a1,z1:az1,f:2,mat:m1,c:c1,trim:t1,fm:f1,st:[a0+1.5,az0+2.2,'+z'],w:'d'+(az1-2.2),e:'d'+(az0+3)+' w'+(az1-2.6),n:'d'+(a1-1.8),s:'d'+(am+.6),w1:'W'+(az0+az1)/2,e1:'W'+(az0+4)+' w'+(az1-2.4),n1:'w'+(a1-2.2),s1:'W'+am,lc:hi()});
    w.B(a1-3,0,(az0+az1)/2-.6,a1-1.2,1.02,(az0+az1)/2+1.4,'wood',0xa8845c,1);w.B(a1-2.6,FH,az0+5.2,a1-1,FH+.9,az0+7,'wood',0x8a6a4c,1);
    w.house({x0:b0,z0:bz0,x1:b1,z1:bz1,mat:m2,c:c2,trim:t2,fm:f2,w:'d'+(bz0+2.4),e:'o'+(bz0+bz1)/2,n:'d'+(bm+1)+'',s:'W'+(bm-1),lc:hi()});w.B(b0+1.2,0,bz1-3.4,b0+3.4,1,bz1-2.3,'metal',0x7c8478,1);
    w.pole(X+4.4,-1.2,6);w.crate(E+1.2,az1+1.6,1.15);w.crate(X+4.4,az0-2.4,1.2);
    if(S.p==='yard'){w.container(X+4.6,D*.40,'x',0,0x8a5a3c);w.container(E+.4,-D*.40,'z',0,0x4a6a78);w.barrel(X+3,2.6,0x7a4a34);w.barrel(X+3.8,3.1,0x5a6a5a);w.sandbags(X+4.6,az1+2.4,3.4,'x');w.crate(X+4.9,D*.34,1.1)}
    else if(S.p==='street'){w.car(X+4.4,D*.36,1,0x5a6a78);w.car(E+.8,-D*.42,0,0x8a3a30,1);w.barrier(E-1,az1+3.6,'x');w.barrier(X+4,az1+3.2,'z');w.crate(E+.6,D*.40,1.1);w.barrel(X+4,-D*.42,0x5a6a5a)}
    else if(S.p==='bush'){const sn=w.def.theme.snow,k=sn?'snow':w.def.green==='jungle'?'jungle':'lush';w.tree(X+3.4,D*.40,6.6,sn?'pine':'round');w.tree(E+.4,-D*.42,6.8,sn?'pine':'round');w.sandbags(X+4,az1+2.6,'z',3);w.crate(X+4,D*.33,1.1);w.crate(E+.8,D*.41,1.2);for(const[x,z]of[[E-1.6,az1+3.6],[E-.7,az1+4.6],[X+3.2,-D*.40],[X+4.2,-D*.38],[E+1,D*.36]])w.bush(x,z,.9,1.5,k)}
    else if(S.p==='garden'){w.hedge(E-2,az1+2.4,E-1,az1+6.4,1.15);w.palm(X+3.6,D*.42,6.4);w.palm(E+.6,-D*.44,6.8);w.hedge(X+3,-D*.42,X+4,-D*.34,1.15);w.B(X+3.4,0,D*.30,X+4.6,.9,D*.36,'stone',0xf0e4cc);w.car(E+1.4,D*.42,0,0x2a3034)}
    else{w.stall(X+4,D*.36,0);w.stall(E+.8,-D*.41,1);w.crate(X+3.6,az1+3,1.1);w.crate(X+4.6,az1+3.8,1);w.awning(a0-3.4,az0+3,a0-.1,az0+7.4,2.8,0xb8552f,0xf0e4cc);w.barrel(E+.4,D*.42,0x8a6a3c)}});
  w.kx=kx;w.kz=kz}
function jetAt(w,x,z,s){JET.f&&JET.f({X:v=>v,Z:v=>v,w},x,z,s)}
export const JET={f:null},FX={f:{}};

export class World{
  constructor(def){
    this.def=def;this.boxes=[];this.bushes=[];this.parts={};this.lamps=[];this.spawns=[];this.zones=[];this.signs=[];this.s=1;this.seed=1;
    const[kx,kz]=def.k||[1,1];this.kx=kx;this.kz=kz;const wg=def.wing||0,b0=def.bounds[0]*kx-wg,b1=def.bounds[1]*kz,b2=def.bounds[2]*kx+wg,eg=this.edge=edgeOf(def.id),b3=def.bounds[3]*kz+(eg?eg.T:0);this.x0=b0;this.z0=b1;this.x1=b2;this.z1=b3;
    this.gx=Math.floor((b0-8)/CELL);this.gz=Math.floor((b1-8)/CELL);this.gw=Math.ceil((b2+8)/CELL)-this.gx+1;this.gh=Math.ceil((b3+8)/CELL)-this.gz+1;
    this.grid=Array.from({length:this.gw*this.gh},()=>[]);this.stamp=0;
  }
  build(){const l=new Layout(this);this.def.build(l);if(this.def.wing)wings(this,l);this.s=1;if(FX.f[this.def.id]&&!this.def.plain)FX.f[this.def.id](this);this.s=1;this.balconies();edges(this);ladders(this);this.s=1;scatter(this);this.s=1;greens(this);this.s=1;this.solidify();/* step any spawn clear of props */const bad=s=>this.overlap(s.x,s.y+.05,s.z,.5,1.7)||Math.abs(s.x)>this.x1-.8||Math.abs(s.z)>this.z1-.8;this.spawns=this.spawns.filter(s=>{const x=s.x,z=s.z;for(let i=0;i<60;i++){if(!bad(s))return true;const a=i*2.4,r=.35*Math.sqrt(i+1);s.x=x+Math.cos(a)*r;s.z=z+Math.sin(a)*r}return false});return this}
  // Anything big enough to bump into that was only ever drawn gets a body too. Boxes get a box; other shapes are filled in
  // column by column from their own surface, so you can still walk through an arch or under a tent.
  solidify(){const skip=new Set(['leaf','emit','water','bark','cloth','glow']),s=this.s;this.s=1;let n=0;
    const want=q=>{const sx=q[3]-q[0],sy=q[4]-q[1],sz=q[5]-q[2],cx=(q[0]+q[3])/2,cz=(q[2]+q[5])/2;if(Math.max(sx,sz)<.3||Math.min(sx,sz)<.12||cx<this.x0+.5||cx>this.x1-.5||cz<this.z0+.5||cz>this.z1-.5)return-1;
      const up=q[1]>=2;if(up){if(sy<.35||q[1]>12)return-1;const f=this.floorAt(cx,cz,q[1]+.12);if(f<q[1]-.5||f<1.8)return-1}else if(sy<.5||q[1]>1.3||q[4]<.55)return-1;
      const a=up?q[1]+.05:Math.max(q[1],.5),b=Math.min(q[4],up?q[1]+1.5:1.5);if(b<=a)return-1;let hit=0;for(const u of[.3,.5,.7])for(const v of[.3,.5,.7])for(const t of[.25,.6])if(this.overlap(q[0]+sx*u,a+(b-a)*t,q[2]+sz*v,.03,.05))hit++;return hit<6.1?up?q[1]:0:-1};
    for(const q of this.vq||[])if(!skip.has(q[6])&&want(q)>=0){this.col(...q.slice(0,6),q[6]);n++}
    for(const[m,p0,i0,i1]of this.gi||[]){if(skip.has(m))continue;const P=this.parts[m],q=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=i0;i<i1;i++){const k=P.i[i]*3;for(let c=0;c<3;c++){const v=P.p[k+c];if(v<q[c])q[c]=v;if(v>q[c+3])q[c+3]=v}}const base=want(q);if(base<0)continue;const C=.25,X0=Math.floor(q[0]/C),Z0=Math.floor(q[2]/C),nx=Math.ceil(q[3]/C)-X0,nz=Math.ceil(q[5]/C)-Z0;if(nx*nz>1400||i1-i0>30000)continue;const lo=new Float32Array(nx*nz).fill(99),hi=new Float32Array(nx*nz).fill(-99);
      for(let i=i0;i<i1;i+=3){const a=P.i[i]*3,b=P.i[i+1]*3,c=P.i[i+2]*3,p=P.p,L=Math.max(Math.hypot(p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]),Math.hypot(p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]),Math.hypot(p[c]-p[b],p[c+1]-p[b+1],p[c+2]-p[b+2])),k=Math.min(40,Math.ceil(L/.14));for(let u=0;u<=k;u++)for(let v=0;v<=k-u;v++){const f=u/k,g=v/k,h=1-f-g,y=p[a+1]*h+p[b+1]*f+p[c+1]*g;if(y>base+1.9)continue;const x=Math.min(nx-1,Math.max(0,Math.floor((p[a]*h+p[b]*f+p[c]*g)/C)-X0)),z=Math.min(nz-1,Math.max(0,Math.floor((p[a+2]*h+p[b+2]*f+p[c+2]*g)/C)-Z0)),j=z*nx+x;if(y<lo[j])lo[j]=y;if(y>hi[j])hi[j]=y}}
      const mat=m==='chrome'?'metal':m;for(let z=0;z<nz;z++)for(let x=0;x<nx;){const j=z*nx+x;if(hi[j]-base<.25){x++;continue}let e=x+1,a=lo[j],b=hi[j];while(e<nx&&hi[z*nx+e]-base>=.25&&Math.abs(hi[z*nx+e]-b)<.2&&Math.abs(lo[z*nx+e]-a)<.2){a=Math.min(a,lo[z*nx+e]);b=Math.max(b,hi[z*nx+e]);e++}if(b-a<.06)b=a+.06;this.col((X0+x)*C,a<base+.3?base:a,(Z0+z)*C,(X0+e)*C,b,(Z0+z+1)*C,mat);x=e}n++}
    this.gi=null;this.s=s;this.solid=n}
  rnd(){this.seed=(this.seed*16807)%2147483647;return this.seed/2147483647}
  // ---------- collision ----------
  col(x0,y0,z0,x1,y1,z1,mat='concrete',pen=0){
    if(this.s<0){[x0,x1]=[-x1,-x0];[z0,z1]=[-z1,-z0]}
    if(x0>x1)[x0,x1]=[x1,x0];if(z0>z1)[z0,z1]=[z1,z0];
    if(mat==='panel')mat='metal';else if(mat==='smooth')mat='stucco';
    const b={x0,y0,z0,x1,y1,z1,mat,pen,st:0,thick:this.thk??(mat==='wood'?4:mat==='metal'?4:mat==='plain'?5:undefined)};this.boxes.push(b);
    const c0=Math.max(0,Math.floor(x0/CELL)-this.gx),c1=Math.min(this.gw-1,Math.floor(x1/CELL)-this.gx),r0=Math.max(0,Math.floor(z0/CELL)-this.gz),r1=Math.min(this.gh-1,Math.floor(z1/CELL)-this.gz);
    for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)this.grid[r*this.gw+c].push(b);return b;
  }
  ray(ox,oy,oz,dx,dy,dz,max,skip){
    const st=++this.stamp;let cx=Math.floor(ox/CELL)-this.gx,cz=Math.floor(oz/CELL)-this.gz;
    const sx=dx>=0?1:-1,sz=dz>=0?1:-1,ix=1/(dx||1e-9),iy=1/(dy||1e-9),iz=1/(dz||1e-9);
    let tx=((cx+this.gx+(sx>0?1:0))*CELL-ox)*ix,tz=((cz+this.gz+(sz>0?1:0))*CELL-oz)*iz;const ddx=Math.abs(CELL*ix),ddz=Math.abs(CELL*iz);
    let best=max,hit=null,ax=0,t=0;
    while(t<=best){
      if(cx>=0&&cz>=0&&cx<this.gw&&cz<this.gh){const l=this.grid[cz*this.gw+cx];
        for(let i=0;i<l.length;i++){const b=l[i];if(b.st===st)continue;b.st=st;if(b===skip||b.mat==='clip')continue;
          let a=(b.x0-ox)*ix,c=(b.x1-ox)*ix;if(a>c){const q=a;a=c;c=q}let n=a,f=c,x=0;
          a=(b.y0-oy)*iy;c=(b.y1-oy)*iy;if(a>c){const q=a;a=c;c=q}if(a>n){n=a;x=1}if(c<f)f=c;
          a=(b.z0-oz)*iz;c=(b.z1-oz)*iz;if(a>c){const q=a;a=c;c=q}if(a>n){n=a;x=2}if(c<f)f=c;
          if(n<=f&&f>0&&n<best&&n>=0){best=n;hit=b;ax=x}}}
      else if((cx<0&&sx<0)||(cz<0&&sz<0)||(cx>=this.gw&&sx>0)||(cz>=this.gh&&sz>0))break;
      if(tx<tz){t=tx;tx+=ddx;cx+=sx}else{t=tz;tz+=ddz;cz+=sz}
    }
    if(this.slopes)for(const q of this.slopes){if(q.box===skip)continue;const oa=q.X?ox:oz,ow=(q.X?oz:ox)-q.c,da=q.X?dx:dz,dw=q.X?dz:dx,k=q.h/q.W;for(let n=0;n<(q.hip?4:2);n++){const s=n&1?1:-1;let A,B,na=0,nw=0; // the plane: y = A + B*t along the ray
        if(n<2){A=q.y+q.h-k*s*ow;B=-k*s*dw;nw=k*s}else{const m=q.h/q.hip;A=s<0?q.y+m*(oa-q.a0):q.y+m*(q.a1-oa);B=s<0?m*da:-m*da;na=s<0?-m:m}
        const e=dy-B;if(Math.abs(e)<1e-7)continue;const t=(A-oy)/e;if(t<1e-4||t>=best)continue;const x=ox+dx*t,z=oz+dz*t,y=oy+dy*t;if(Math.abs(this.slopeOf(q,x,z)-y)>.012)continue;best=t;const l=Math.hypot(1,na,nw),d=e<0?1:-1;hit={slope:1,b:q.box,nx:(q.X?na:nw)/l*d,ny:1/l*d,nz:(q.X?nw:na)/l*d}}}
    if(this.H&&skip!==this.gbox){const t=hitGround(this,ox,oy,oz,dx,dy,dz,best);if(t>=0){const x=ox+dx*t,z=oz+dz*t,a=this.H(x-.4,z)-this.H(x+.4,z),b=this.H(x,z-.4)-this.H(x,z+.4),l=Math.hypot(a,.8,b),g=this.gbox;g.y1=oy+dy*t;return{t,box:{...g},nx:a/l,ny:.8/l,nz:b/l}}}
    if(!hit)return null;if(hit.slope)return{t:best,box:hit.b,nx:hit.nx,ny:hit.ny,nz:hit.nz};return{t:best,box:hit,nx:ax===0?-sx:0,ny:ax===1?(dy>0?-1:1):0,nz:ax===2?-sz:0};
  }
  slopeOf(q,x,z){if(x<q.x0||x>q.x1||z<q.z0||z>q.z1)return-99;const a=q.X?x:z;let f=1-Math.abs((q.X?z:x)-q.c)/q.W;if(q.hip)f=Math.min(f,(a-q.a0)/q.hip,(q.a1-a)/q.hip);return q.y+q.h*Math.max(0,f)}
  los(a,b){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dy,dz)||1e-6;return!this.ray(a.x,a.y,a.z,dx/l,dy/l,dz/l,l-.02)}
  each(x,z,r,f){const c0=Math.max(0,Math.floor((x-r)/CELL)-this.gx),c1=Math.min(this.gw-1,Math.floor((x+r)/CELL)-this.gx),r0=Math.max(0,Math.floor((z-r)/CELL)-this.gz),r1=Math.min(this.gh-1,Math.floor((z+r)/CELL)-this.gz);const st=++this.stamp;
    for(let q=r0;q<=r1;q++)for(let c=c0;c<=c1;c++)for(const b of this.grid[q*this.gw+c]){if(b.st===st)continue;b.st=st;if(f(b)===true)return b}return null}
  overlap(x,y,z,r,h){return this.each(x,z,r,b=>x+r>b.x0+1e-4&&x-r<b.x1-1e-4&&z+r>b.z0+1e-4&&z-r<b.z1-1e-4&&y+h>b.y0+1e-4&&y<b.y1-1e-4)}
  // height of a pitched roof over a point, no higher than ymax
  slopeAt(x,z,ymax=1e9){let y=-99;const S=this.slopes;if(S)for(let i=0;i<S.length;i++){const q=S[i];if(x<q.x0||x>q.x1||z<q.z0||z>q.z1)continue;const a=q.X?x:z,w=Math.abs((q.X?z:x)-q.c);let f=1-w/q.W;if(q.hip)f=Math.min(f,(a-q.a0)/q.hip,(q.a1-a)/q.hip);const g=q.y+q.h*Math.max(0,f);if(g<=ymax&&g>y)y=g}return y}
  floorAt(x,z,ymax,r=.02){let y=-99;this.each(x,z,r,b=>{if(x+r>b.x0&&x-r<b.x1&&z+r>b.z0&&z-r<b.z1&&b.y1<=ymax&&b.y1>y)y=b.y1});if(this.H){const g=this.H(x,z);if(g<=ymax&&g>y)y=g}if(this.slopes){const g=this.slopeAt(x,z,ymax);if(g>y)y=g}return y}
  // a: {pos,vel,r,h,grounded}
  move(a,dt){
    const p=a.pos,v=a.vel,r=a.r,h=a.h;
    for(const ax of['x','z']){const d=v[ax]*dt;if(!d)continue;const n=p[ax]+d;const X=ax==='x'?n:p.x,Z=ax==='z'?n:p.z;
      if(!this.overlap(X,p.y,Z,r,h)){p[ax]=n;continue}
      let top=-99;this.each(X,Z,r,b=>{if(X+r>b.x0&&X-r<b.x1&&Z+r>b.z0&&Z-r<b.z1&&p.y+h>b.y0&&p.y<b.y1&&b.y1>top)top=b.y1});
      if((a.grounded||v.y<=0)&&top-p.y<=STEP&&!this.overlap(X,top+.001,Z,r,h)){a.stepOff=(a.stepOff||0)+(top-p.y);p[ax]=n;p.y=top+.001;continue}
      let lim=n;this.each(X,Z,r,b=>{if(X+r>b.x0&&X-r<b.x1&&Z+r>b.z0&&Z-r<b.z1&&p.y+h>b.y0+1e-4&&p.y<b.y1-1e-4){lim=d>0?Math.min(lim,b[ax+'0']-r-1e-3):Math.max(lim,b[ax+'1']+r+1e-3)}});
      if(d>0?lim>p[ax]:lim<p[ax])p[ax]=lim;v[ax]=0;a.hitWall=true}
    const was=a.grounded;const ny=p.y+v.y*dt;a.grounded=false;
    if(v.y>0){const b=this.overlap(p.x,ny,p.z,r,h);if(b){v.y=0}else p.y=ny}
    else{let f=this.floorAt(p.x,p.z,p.y+.02,r),soft=0;if(this.H){const g=this.H(p.x,p.z);if(g>f&&g-p.y<1.2){f=g;soft=1}}if(this.slopes){const g=this.slopeAt(p.x,p.z,p.y+.45);if(g>=f-.001&&g>-90){f=Math.max(f,g);soft=1}}
      if(ny<=f+.002){if(soft&&f<p.y&&!was){}p.y=f+.001;a.landV=v.y;v.y=0;a.grounded=true}
      else if(was&&p.y-f<=STEP&&v.y<=0){if(!soft)a.stepOff=(a.stepOff||0)-(p.y-f);p.y=f+.001;v.y=0;a.grounded=true}
      else p.y=ny}
  }
  // ---------- geometry ----------
  part(m){return this.parts[m]||(this.parts[m]={p:[],n:[],u:[],c:[],i:[]})}
  face(P,o,U,V,N,mat,col){ // rectangle o + U*s + V*t, tessellated so light can be baked per vertex
    const L=(a)=>Math.hypot(a[0],a[1],a[2]),lu=L(U),lv=L(V),nu=Math.max(1,Math.min(120,Math.ceil(lu/.95))),nv=Math.max(1,Math.min(120,Math.ceil(lv/.95))),b=P.p.length/3,sc=TEXSCALE[mat]||3;
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const s=i/nu,t=j/nv,x=o[0]+U[0]*s+V[0]*t,y=o[1]+U[1]*s+V[1]*t,z=o[2]+U[2]*s+V[2]*t;P.p.push(x,y,z);P.n.push(...N);P.c.push(...col);
      if(N[1])P.u.push(x/sc,-z/sc);else if(N[0])P.u.push(-z*N[0]/sc,y/sc);else P.u.push(x*N[2]/sc,y/sc)}
    const w=nu+1;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=b+j*w+i;P.i.push(a,a+1,a+w,a+1,a+w+1,a+w)}
  }
  V(x0,y0,z0,x1,y1,z1,mat,tint=0xffffff,noBottom){
    if(x0>x1)[x0,x1]=[x1,x0];if(y0>y1)[y0,y1]=[y1,y0];if(z0>z1)[z0,z1]=[z1,z0]; // a box given back to front would be drawn inside out
    if(this.s<0){[x0,x1]=[-x1,-x0];[z0,z1]=[-z1,-z0]}
    if(mat==='water'&&y0<.05)(this.wet=this.wet||[]).push([Math.min(x0,x1),Math.min(z0,z1),Math.max(x0,x1),Math.max(z0,z1)]);if(mat==='water'&&y0<.05)(this.level=this.level||[]).push([Math.min(x0,x1)-.4,Math.min(z0,z1)-.4,Math.max(x0,x1)+.4,Math.max(z0,z1)+.4]);
    if(y0>2.2&&y0<6.5&&mat!=='plain'&&mat!=='emit'&&Math.abs(x1-x0)*Math.abs(z1-z0)>.9&&Math.min(x0,x1)>this.x0&&Math.max(x0,x1)<this.x1&&Math.min(z0,z1)>this.z0&&Math.max(z0,z1)<this.z1)(this.level=this.level||[]).push([Math.min(x0,x1)-.5,Math.min(z0,z1)-.5,Math.max(x0,x1)+.5,Math.max(z0,z1)+.5]);
    (this.vq=this.vq||[]).push([x0,y0,z0,x1,y1,z1,mat,tint,noBottom])}
  finish(){for(const q of this.vq||[])this.cut(...q);this.vq=[];lift(this);if(this.H&&this.slopes)for(const q of this.slopes){const h=this.H((q.x0+q.x1)/2,(q.z0+q.z1)/2);q.y+=h;q.box={...q.box,y0:q.box.y0+h,y1:q.box.y1+h}}cutEdge(this);return this}
  get hilly(){return!!RELIEF[this.def.id]}
  cut(x0,y0,z0,x1,y1,z1,mat,tint,noBottom){
    const P=this.part(mat),c=hex(tint),lo=[x0,y0,z0],hi=[x1,y1,z1],m=Math.min(x1-x0,y1-y0,z1-z0),b=m<.15||mat==='emit'||mat==='water'||mat==='glass'||mat==='leaf'?0:Math.min(mat==='concrete'||mat==='stone'||mat==='sand'?.05:.035,m*.2);
    const O={},ov=(p)=>this.overlap(p[0],p[1],p[2],.004,.008);
    // an edge is open when nothing sits beside either face there
    if(b)for(let k=0;k<3;k++){const u=(k+1)%3,v=(k+2)%3;for(const su of[0,1])for(const sv of[0,1]){let open=true;for(const t of[.12,.5,.88]){const p=[0,0,0];p[k]=lo[k]+(hi[k]-lo[k])*t;const U=su?hi[u]:lo[u],V=sv?hi[v]:lo[v],du=su?1:-1,dv=sv?1:-1;for(const[a,e]of[[.03,-.07],[-.07,.03],[.03,.03]]){p[u]=U+du*a;p[v]=V+dv*e;if(ov(p)){open=false;break}}if(!open)break}if(open&&!(lo[1]<.02&&(u===1&&!su||v===1&&!sv)))O[k+''+su+sv]=1}}
    const at=(k,u,su,sv)=>u===(k+1)%3?O[k+''+su+sv]:O[k+''+sv+su]; // edge along k, side su on axis u, side sv on the other
    for(let n=0;n<3;n++)for(const sn of[0,1]){if(n===1&&!sn&&(noBottom||y0<=.01&&!this.def.low))continue;const u=(n+1)%3,v=(n+2)%3;
      const a0=lo[u]+(at(v,u,0,sn)?b:0),a1=hi[u]-(at(v,u,1,sn)?b:0),b0=lo[v]+(at(u,v,0,sn)?b:0),b1=hi[v]-(at(u,v,1,sn)?b:0);
      const o=[0,0,0],U=[0,0,0],V=[0,0,0],N=[0,0,0];N[n]=sn?1:-1;o[n]=sn?hi[n]:lo[n];if(sn){o[u]=a0;o[v]=b0;U[u]=a1-a0;V[v]=b1-b0}else{o[u]=a1;o[v]=b0;U[u]=a0-a1;V[v]=b1-b0}this.face(P,o,U,V,N,mat,c)}
    if(b)for(const e in O){const k=+e[0],su=+e[1],sv=+e[2],u=(k+1)%3,v=(k+2)%3,L=hi[k]-lo[k],n=Math.max(1,Math.min(120,Math.ceil(L/.95))),A=[0,0,0],B=[0,0,0],Na=[0,0,0],Nb=[0,0,0];A[u]=su?hi[u]:lo[u];A[v]=(sv?hi[v]:lo[v])+(sv?-b:b);B[v]=sv?hi[v]:lo[v];B[u]=(su?hi[u]:lo[u])+(su?-b:b);Na[u]=su?1:-1;Nb[v]=sv?1:-1;const q=P.p.length/3,sc=TEXSCALE[mat]||3,flip=(su===sv);
      for(let i=0;i<=n;i++)for(const[p,N]of[[A,Na],[B,Nb]]){const w=p.slice();w[k]=lo[k]+(i?i===n?L-b*.5:L*i/n:b*.5);P.p.push(...w);P.n.push(...N);P.c.push(...c);if(N[1])P.u.push(w[0]/sc,-w[2]/sc);else if(N[0])P.u.push(-w[2]*N[0]/sc,w[1]/sc);else P.u.push(w[0]*N[2]/sc,w[1]/sc)}
      for(let i=0;i<n;i++){const a=q+i*2;flip?P.i.push(a,a+1,a+2,a+1,a+3,a+2):P.i.push(a,a+2,a+1,a+1,a+2,a+3)}}
  }
  // any flat four-cornered sheet, a-b along the bottom, d-c along the top, seen from the side its corners run anticlockwise
  quad(a,b,c,d,mat,tint,step=1.4){const k=this.s,f=p=>[p[0]*k,p[1],p[2]*k];[a,b,c,d]=[a,b,c,d].map(f);const P=this.part(mat),col=hex(tint),S=(p,q)=>[q[0]-p[0],q[1]-p[1],q[2]-p[2]],l=v=>Math.hypot(...v),e1=S(a,b),e2=S(a,d),e3=l(e2)<1e-4?S(b,c):e2;const N=[e1[1]*e3[2]-e1[2]*e3[1],e1[2]*e3[0]-e1[0]*e3[2],e1[0]*e3[1]-e1[1]*e3[0]],n=l(N)||1;for(let i=0;i<3;i++)N[i]/=n;const ux=e1.map(v=>v/(l(e1)||1)),vx=[N[1]*ux[2]-N[2]*ux[1],N[2]*ux[0]-N[0]*ux[2],N[0]*ux[1]-N[1]*ux[0]],sc=TEXSCALE[mat]||3;
    const nu=Math.max(1,Math.ceil(Math.max(l(e1),l(S(d,c)))/step)),nv=Math.max(1,Math.ceil(Math.max(l(e2),l(S(b,c)))/step)),q=P.p.length/3;for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){const s=i/nu,t=j/nv,p=[0,1,2].map(m=>(a[m]*(1-s)+b[m]*s)*(1-t)+(d[m]*(1-s)+c[m]*s)*t);P.p.push(...p);P.n.push(...N);P.c.push(...col);P.u.push((p[0]*ux[0]+p[1]*ux[1]+p[2]*ux[2])/sc,(p[0]*vx[0]+p[1]*vx[1]+p[2]*vx[2])/sc)}
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const m=q+j*(nu+1)+i;P.i.push(m,m+1,m+nu+2,m,m+nu+2,m+nu+1)}}
  // hip or gable roof over a rectangle, with eaves, soffit, fascia, ridge and gutters
  roof(x0,z0,x1,z1,Y,o={}){const ax=o.ax||(x1-x0>=z1-z0?'x':'z'),ov=o.ov??.55,mat=o.mat||'roof',tint=o.tint??0xffffff,X=ax==='x',W=(X?z1-z0:x1-x0)/2+ov,h=(o.pitch||.5)*W,c=X?(z0+z1)/2:(x0+x1)/2,a0=(X?x0:z0)-ov,a1=(X?x1:z1)+ov,hip=o.hip?Math.min(W*.95,(a1-a0)/2-.1):0,p=(a,y,w)=>X?[a,y,c+w]:[c-w,y,a],y0=Y-.02,y1=Y+h,t=.13,fa=o.fascia??0xb8b0a0;
    for(const s of[-1,1]){const A=s>0?a0:a1,B=s>0?a1:a0,HA=s>0?hip:-hip;this.quad(p(A,y0+t,s*W),p(B,y0+t,s*W),p(B-HA,y1+t,0),p(A+HA,y1+t,0),mat,tint);this.quad(p(B,y0+t-.03,s*W),p(A,y0+t-.03,s*W),p(A+HA,y1+t-.03,0),p(B-HA,y1+t-.03,0),'plain',fa);this.quad(p(A,y0,s*W),p(B,y0,s*W),p(B,y0+t,s*W),p(A,y0+t,s*W),'plain',fa);this.quad(p(B,y0-.01,s*W),p(A,y0-.01,s*W),p(A,y0-.01,s*(W-ov-.05)),p(B,y0-.01,s*(W-ov-.05)),'plain',fa);
      const E=s>0?a1:a0;if(hip){this.quad(p(E,y0+t,s*W),p(E,y0+t,-s*W),p(E-s*hip,y1+t,0),p(E-s*hip,y1+t,0),mat,tint);this.quad(p(E,y0+t-.03,-s*W),p(E,y0+t-.03,s*W),p(E-s*hip,y1+t-.03,0),p(E-s*hip,y1+t-.03,0),'plain',fa);this.quad(p(E,y0,s*W),p(E,y0,-s*W),p(E,y0+t,-s*W),p(E,y0+t,s*W),'plain',fa);const q=ov+.05;this.quad(p(E,y0-.01,-s*W),p(E,y0-.01,s*W),p(E-s*q,y0-.01,s*W),p(E-s*q,y0-.01,-s*W),'plain',fa)}
      else{const g=E-s*(ov-.02),w=W-ov,hh=h*w/W;this.quad(p(g,Y,s*w),p(g,Y,-s*w),p(g,Y+hh,0),p(g,Y+hh,0),o.wall||'plaster',o.wt??0xffffff);for(const k of[-1,1]){const lo=[p(E,y0,s*k*W),p(E,y1,0),p(E,y1+t+.06,0),p(E,y0+t+.06,s*k*W)];k>0?this.quad(...lo,'plain',fa):this.quad(lo[1],lo[0],lo[3],lo[2],'plain',fa);const u=[p(E,y0,s*k*W),p(E,y1,0),p(g,y1,0),p(g,y0,s*k*W)];this.quad(...(k*1>0?[u[1],u[0],u[3],u[2]]:u),'plain',fa)}}
      const G=new THREE.CylinderGeometry(.07,.07,B>A?B-A:A-B,8);this.G(G,'paint',0x8d8f88,...(X?[(A+B)/2,y0+.06,c+s*(W+.06)]:[c-s*(W+.06),y0+.06,(A+B)/2]),0,1,1,1,X?0:Math.PI/2,X?Math.PI/2:0)}
    {const k=this.s,q=X?[a0,c-W,a1,c+W]:[c-W,a0,c+W,a1],r=k<0?[-q[2],-q[3],-q[0],-q[1]]:q;if(r[2]>this.x0-1&&r[0]<this.x1+1&&r[3]>this.z0-1&&r[1]<this.z1+1){(this.slopes=this.slopes||[]).push({X,x0:r[0],z0:r[1],x1:r[2],z1:r[3],c:c*k,a0:X?r[0]:r[1],a1:X?r[2]:r[3],W,h,y:y0+t-.02,hip,box:{x0:r[0],y0:Y,z0:r[1],x1:r[2],y1:y1+t,z1:r[3],mat:'wood',pen:0,st:0,thick:5}});
      if(!hip){const w=W-ov,hh=h*w/W,n=Math.ceil(w/.35);for(const E of[a0+ov-.1,a1-ov])for(let i=-n;i<n;i++){const u0=i/n*w,u1=(i+1)/n*w,H=hh*(1-Math.min(Math.abs(u0),Math.abs(u1))/w);if(H>.1)X?this.col(E,Y,c+u0,E+.1,Y+H-.04,c+u1,'plain'):this.col(c+u0,Y,E,c+u1,Y+H-.04,E+.1,'plain')}}}}
    const L=a1-a0-2*hip;if(L>.2){const G=new THREE.CylinderGeometry(.11,.11,L,8);this.G(G,mat,tint,...(X?[(a0+a1)/2,y1+t,c]:[c,y1+t,(a0+a1)/2]),0,1,1,1,X?0:Math.PI/2,X?Math.PI/2:0)}
    return y1}
  B(x0,y0,z0,x1,y1,z1,mat,tint,pen=0){this.V(x0,y0,z0,x1,y1,z1,mat,tint);return this.col(x0,y0,z0,x1,y1,z1,mat,pen)}
  G(geo,mat,tint,x,y,z,ry=0,sx=1,sy=sx,sz=sx,rx=0,rz=0){
    if(this.s<0){x=-x;z=-z;ry+=Math.PI}
    const g=geo,m=new THREE.Matrix4().compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),new THREE.Vector3(sx,sy,sz)),nm=new THREE.Matrix3().getNormalMatrix(m);
    const P=this.part(mat),v=new THREE.Vector3(),c=hex(tint),A=g.attributes,k=mat==='leaf'||mat==='glass'||mat==='water'?FACE0:faces(g),mir=sx*sy*sz<0,n=g.index?g.index.count:A.position.count,I=g.index?i=>g.index.getX(i):i=>i;
    // once as it is, and once more facing the other way when you could look in through an open side
    const i0=P.i.length,p0=P.p.length;for(const back of k.two?[0,1]:[0]){const b=P.p.length/3,nf=(k.neg?-1:1)*(back?-1:1);
      for(let i=0;i<A.position.count;i++){v.fromBufferAttribute(A.position,i).applyMatrix4(m);P.p.push(v.x,v.y,v.z);v.fromBufferAttribute(A.normal,i).applyMatrix3(nm).normalize().multiplyScalar(nf);P.n.push(v.x,v.y,v.z);P.c.push(...c);if(A.uv)mat==='leaf'?P.u.push(A.uv.getX(i),A.uv.getY(i)):P.u.push(A.uv.getX(i)*Math.max(1,sx*.6),A.uv.getY(i)*Math.max(1,sy*.4));else P.u.push(0,0)}
      if(!!back!==(k.flip!==mir))for(let i=0;i<n;i+=3)P.i.push(I(i)+b,I(i+2)+b,I(i+1)+b);else for(let i=0;i<n;i++)P.i.push(I(i)+b)}
    if(mat!=='leaf'&&mat!=='bark')(this.gi=this.gi||[]).push([mat,p0,i0,P.i.length]);
  }
  sym(f){f();this.s=-1;f();this.s=1}
  // wall along 'x' or 'z' at constant c, from a to b, with openings [from,to,y0,y1]
  wall(ax,c,a,b,y0,y1,t,mat,tint,ops=[],trim=0xd8d2c4,pen=0){
    const tk0=this.thk;if(mat==='metal'||mat==='panel')this.thk=4;else if(mat==='siding')this.thk=6;const T=t/2,W=(a,b,q0,q1)=>{if(b-a<.01||q1-q0<.01)return;ax==='x'?this.B(a,q0,c-T,b,q1,c+T,mat,tint,pen):this.B(c-T,q0,a,c+T,q1,b,mat,tint,pen)};
    ops=ops.slice().sort((p,q)=>p[0]-q[0]);let at=a;
    for(const[o0,o1,h0,h1]of ops){W(at,o0,y0,y1);W(o0,o1,y0,h0);W(o0,o1,h1,y1);at=o1;
      const F=(a,b,q0,q1,e=.05)=>ax==='x'?this.V(a,q0,c-T-e,b,q1,c+T+e,'plain',trim):this.V(c-T-e,q0,a,c+T+e,q1,b,'plain',trim);
      if(trim!==null){F(o0-.07,o0+.012,h0,h1+.07);F(o1-.012,o1+.07,h0,h1+.07);F(o0,o1,h1-.012,h1+.07);if(h0>y0+.2)F(o0-.1,o1+.1,h0-.07,h0+.012,.09)}}
    W(at,b,y0,y1);this.thk=tk0;
  }
  // "d-5 w2 W6 o3" => openings centred on a coordinate: d door, w window, W wide window, o wide opening
  ops(str,y,H=FH){if(!str)return[];return str.trim().split(/\s+/).map(q=>{const k=q[0],c=parseFloat(q.slice(1));return k==='d'?[c-.9,c+.9,y,y+2.3]:k==='w'?[c-.95,c+.95,y+1,y+2.3]:k==='W'?[c-2.1,c+2.1,y+1,y+2.4]:[c-2.3,c+2.3,y,y+2.65]})}
  slab(x0,z0,x1,z1,y,t,mat,tint,hole){
    const f=(a,b,c,d)=>{if(c-a>.01&&d-b>.01)this.B(a,y-t,b,c,y,d,mat,tint)};
    if(!hole)return f(x0,z0,x1,z1);const[h0,h1,h2,h3]=hole;f(x0,z0,x1,h1);f(x0,h3,x1,z1);f(x0,h1,h0,h3);f(h2,h1,x1,h3);
  }
  // stairs climbing in dir from (x,z) start-centre
  stairs(x,z,dir,y=0,rise=FH,w=1.5,mat='concrete',tint=0xb8b4aa,run=.3){
    const n=Math.round(rise/.2),L=n*run,ax=dir[1],s=dir[0]==='+'?1:-1,T=w/2;{const a=ax==='x'?[x,z-T,x+L*s,z+T]:[x-T,z,x+T,z+L*s],k=this.s;(this.level=this.level||[]).push([Math.min(a[0]*k,a[2]*k)-1.1,Math.min(a[1]*k,a[3]*k)-1.1,Math.max(a[0]*k,a[2]*k)+1.1,Math.max(a[1]*k,a[3]*k)+1.1])}
    for(let i=0;i<n;i++){const a=i*run*s,b=(i+1)*run*s,h=y+(i+1)*.2,lo=Math.max(y,h-.5);const[p,q]=a<b?[a,b]:[b,a];
      ax==='x'?this.B(x+p,lo,z-T,x+q,h,z+T,mat,tint):this.B(x-T,lo,z+p,x+T,h,z+q,mat,tint)}
    return ax==='x'?[Math.min(x,x+L*s),z-T,Math.max(x,x+L*s),z+T]:[x-T,Math.min(z,z+L*s),x+T,Math.max(z,z+L*s)];
  }
  railing(x0,z0,x1,z1,y,tint=0x55585a,h=1.02){const tk0=this.thk;this.thk=0;try{return this._railing(...arguments)}finally{this.thk=tk0}}
  _railing(x0,z0,x1,z1,y,tint=0x55585a,h=1.02){
    if(x0>x1)[x0,x1]=[x1,x0];if(z0>z1)[z0,z1]=[z1,z0];const lx=x1-x0,lz=z1-z0,L=Math.max(lx,lz),n=Math.max(1,Math.round(L/1.5));
    this.col(x0-.03,y,z0-.03,x1+.03,y+h,z1+.03,'rail',2);
    this.V(x0-.03,y+h-.05,z0-.03,x1+.03,y+h,z1+.03,'chrome',tint);this.V(x0-.015,y+.52,z0-.015,x1+.015,y+.55,z1+.015,'chrome',tint);
    for(let i=0;i<=n;i++){const X=x0+lx*i/n,Z=z0+lz*i/n;this.V(X-.025,y,Z-.025,X+.025,y+h-.04,Z+.025,'chrome',tint)}
  }
  flight(x,z,d,y){const a=d[1]==='x';return this.stairs(x,z,d,y,FH,1.5*(a?this.kz:this.kx),'concrete',0xb8b4aa,.3*(a?this.kx:this.kz))}
  house(o){
    (this.houses=this.houses||[]).push([o,this.s]);const{x0,z0,x1,z1}=o,F=o.f||1,t=.26,mat=o.mat||'plaster',tint=o.c??0xffffff,fm=o.fm||'tile',ft=o.ft??0xb9aa94,trim=o.trim===undefined?0xd8d2c4:o.trim,ci=o.in??0xffffff;
    if(!o.nofloor)this.V(x0,.005,z0,x1,.02,z1,fm,ft);let hole=null;
    for(let i=0;i<F;i++){const y=i*FH,k=i||'',top=y+FH;
      this.wall('x',z0+t/2,x0,x1,y,top,t,mat,tint,this.ops(o['n'+k],y),trim);this.wall('x',z1-t/2,x0,x1,y,top,t,mat,tint,this.ops(o['s'+k],y),trim);
      this.wall('z',x0+t/2,z0+t,z1-t,y,top,t,mat,tint,this.ops(o['w'+k],y),trim);this.wall('z',x1-t/2,z0+t,z1-t,y,top,t,mat,tint,this.ops(o['e'+k],y),trim);
      for(const p of(o['p'+k]||[]))this.wall(p[0],p[1],p[2],p[3],y,top-.2,.18,o.imat||'stucco',ci,this.ops(p[4],y),trim);
      if(i<F-1&&o.twin){ // one staircase in each half, floor split so both keep an open well
        const k=this.s,A=this.flight(x0+6.2*this.kx,z1-t-.05-.75*this.kz,'-x',y),B=[-A[2],-A[3],-A[0],-A[1]];this.s=-k;this.flight(x0+6.2*this.kx,z1-t-.05-.75*this.kz,'-x',y);this.s=k;
        this.slab(x0+t,z0+t,0,z1-t,top,.2,'concrete',0xc8c4ba,A);this.slab(0,z0+t,x1-t,z1-t,top,.2,'concrete',0xc8c4ba,B);hole=A;
        for(const h of[A,B]){const inner=h===A?h[1]:h[3];this.railing(h[0],inner,h[2],inner,top);h===A?this.railing(h[2],h[1],h[2],h[3],top):this.railing(h[0],h[1],h[0],h[3],top)}
      }else if(i<F-1&&o.st){hole=this.flight(o.st[0],o.st[1],o.st[2],y);const h=hole,d=o.st[2];
        this.slab(x0+t,z0+t,x1-t,z1-t,top,.2,'concrete',0xc8c4ba,h);
        // guard rails on every open edge except the one you walk out of
        const rl=(a,b,c,e)=>this.railing(a,b,c,e,top);
        if(d[1]==='x'){if(h[1]-z0>.6)rl(h[0],h[1],h[2],h[1]);if(z1-h[3]>.6)rl(h[0],h[3],h[2],h[3]);d[0]==='+'?rl(h[0],h[1],h[0],h[3]):rl(h[2],h[1],h[2],h[3])}
        else{if(h[0]-x0>.6)rl(h[0],h[1],h[0],h[3]);if(x1-h[2]>.6)rl(h[2],h[1],h[2],h[3]);d[0]==='+'?rl(h[0],h[1],h[2],h[1]):rl(h[0],h[3],h[2],h[3])}
      }else if(i<F-1||!o.noroof)this.slab(x0+t,z0+t,x1-t,z1-t,top,.2,'concrete',0xc8c4ba);
      const cx=(x0+x1)/2,cz=(z0+z1)/2,nx=Math.max(1,Math.round((x1-x0)/8.5)),nz=Math.max(1,Math.round((z1-z0)/8.5));
      for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){const X=x0+(a+.5)*(x1-x0)/nx,Z=z0+(b+.5)*(z1-z0)/nz;if(hole&&i===0&&X>hole[0]-.4&&X<hole[2]+.4&&Z>hole[1]-.4&&Z<hole[3]+.4)continue;if(i<F-1||!o.noroof)this.lamp(X,top-.24,Z,o.lc??0xffd9a8,o.li??1.5)}
    }
    const Y=F*FH;
    const Rf=this.def.roofs;if(!o.gable&&!o.noroof&&!o.flat&&Rf&&(Math.abs(Math.round(x0*3.1+z0*1.7))%10)/10<Rf.n){o.gable=x1-x0>=z1-z0?'x':'z';o.hip=Rf.hip;o.pitch=Rf.pitch;o.rm=Rf.mat;o.rc=o.rc??Rf.tint}
    if(o.gable){this.roof(x0,z0,x1,z1,Y,{ax:o.gable,hip:o.hip,mat:o.rm||'roof',tint:o.rc??0xffffff,wall:mat,wt:tint,pitch:o.pitch||.62,ov:.55});
      if(mat==='brick'||mat==='plaster'||mat==='stucco'){const cx=x0+(x1-x0)*.72,cz=z0+(z1-z0)*.32;this.V(cx-.4,Y+.2,cz-.4,cx+.4,Y+Math.min(x1-x0,z1-z0)*.36+.7,cz+.4,'brick',0xffffff);this.V(cx-.48,Y+Math.min(x1-x0,z1-z0)*.36+.6,cz-.48,cx+.48,Y+Math.min(x1-x0,z1-z0)*.36+.76,cz+.48,'concrete',0xffffff)}}
    else if(!o.noroof){const p=.38;for(const q of[[x0,z0,x1,z0+t],[x0,z1-t,x1,z1],[x0,z0,x0+t,z1],[x1-t,z0,x1,z1]]){this.B(q[0],Y,q[1],q[2],Y+p,q[3],mat,tint);this.V(q[0]-.05,Y+p,q[1]-.05,q[2]+.05,Y+p+.07,q[3]+.05,'plain',trim??0xd8d2c4)}
      if(!o.bare){const ax=x0+(x1-x0)*.3,az=z0+(z1-z0)*.55;this.V(ax,Y,az,ax+1.3,Y+.9,az+1,'paint',0xc9ccc8);this.G(new THREE.CylinderGeometry(.36,.36,.05,20),'plain',0x24282a,ax+.65,Y+.92,az+.5)}}
    if(!o.bare){this.G(new THREE.CylinderGeometry(.05,.05,Y,8),'paint',0x9a9a94,x0+.5,Y/2,z0-.07);this.G(new THREE.CylinderGeometry(.05,.05,Y,8),'paint',0x9a9a94,x1-.5,Y/2,z1+.07)}
    if(!o.nofloor)this.V(x0-.03,0,z0-.03,x1+.03,.0,z1+.03,'plain',0x888888,true);
  }
  // ---------- detail pass: looks only, nothing here can be bumped into ----------
  // a shallow balcony under some upstairs windows, with a rail you can shoot through
  balconies(){for(const[o,s]of this.houses||[]){if((o.f||1)<2||!['plaster','stucco','brick','concrete'].includes(o.mat||'plaster'))continue;this.s=s;let n=0;for(const k of'nswe'){if(n>1||!o[k+'1'])continue;for(const q of this.ops(o[k+'1'],FH)){if(q[2]<FH+.5||n>1||this.rnd()<.35)continue;const a=(q[0]+q[1])/2,h=(q[1]-q[0])/2+.35,d=.95,[x0,z0,x1,z1]=k==='n'?[a-h,o.z0-d,a+h,o.z0]:k==='s'?[a-h,o.z1,a+h,o.z1+d]:k==='w'?[o.x0-d,a-h,o.x0,a+h]:[o.x1,a-h,o.x1+d,a+h];
        const cx=(x0+x1)/2*s,cz=(z0+z1)/2*s,e=k==='n'||k==='s';let bad=cx-h<this.x0+1||cx+h>this.x1-1||cz-h<this.z0+1||cz+h>this.z1-1;for(let t=-1;t<=1&&!bad;t+=.5){const X=e?cx+t*h:cx+(k==='w'?-.16:.16)*s,Z=e?cz+(k==='n'?-.16:.16)*s:cz+t*h;if(this.overlap(X,FH-.6,Z,.32,2.4))bad=true}if(bad)continue;n++;
        this.B(x0,FH-.16,z0,x1,FH-.01,z1,'concrete',0xd0c8ba);for(const t of[-.7,.7]){const m=a+t*h;e?this.V(m-.07,FH-.42,k==='n'?z1-.45:z0,m+.07,FH-.16,k==='n'?z1:z0+.45,'concrete',0xc4bcae):this.V(k==='w'?x1-.45:x0,FH-.42,m-.07,k==='w'?x1:x0+.45,FH-.16,m+.07,'concrete',0xc4bcae)}
        const Y=FH-.01;if(k==='n'||k==='s'){const z=k==='n'?z0+.06:z1-.06;this.railing(x0,z,x1,z,Y);this.railing(x0+.05,z0,x0+.05,z1,Y);this.railing(x1-.05,z0,x1-.05,z1,Y)}else{const x=k==='w'?x0+.06:x1-.06;this.railing(x,z0,x,z1,Y);this.railing(x0,z0+.05,x1,z0+.05,Y);this.railing(x0,z1-.05,x1,z1-.05,Y)}}}}this.s=1}
  dress(){const R=()=>this.rnd(),mk=(r0,r1,h,n=10)=>new THREE.CylinderGeometry(r0,r1,h,n);
    for(const[o,s]of this.houses||[]){this.s=s;const{x0,z0,x1,z1}=o,F=o.f||1,Y=F*FH,trim=o.trim??0xd8d2c4,dim=(c,k)=>{const h=hex(c);return new THREE.Color(h[0]*k,h[1]*k,h[2]*k).getHex()},mat=o.mat||'plaster',base=dim(o.c??0xffffff,.55);
      const side={n:[x0,x1],s:[x0,x1],w:[z0,z1],e:[z0,z1]},ax={n:'x',s:'x',w:'z',e:'z'};
      const out=(k,a,b,q0,q1,e,m,c,g=0)=>k==='n'?this.V(a,q0,z0-e-g,b,q1,z0-g,m,c):k==='s'?this.V(a,q0,z1+g,b,q1,z1+e+g,m,c):k==='w'?this.V(x0-e-g,q0,a,x0-g,q1,b,m,c):this.V(x1+g,q0,a,x1+e+g,q1,b,m,c);
      const at=(k,a,d)=>k==='n'?[a,z0-d]:k==='s'?[a,z1+d]:k==='w'?[x0-d,a]:[x1+d,a];
      const free=(k,a,y,w,h,d=.45)=>{const[x,z]=at(k,a,.36);if(Math.abs(x)>1e3)return false;return!this.overlap(x*s,y,z*s,Math.min(.30,w),h)&&x*s>this.x0&&x*s<this.x1&&z*s>this.z0&&z*s<this.z1};
      for(const k of'nswe'){if(k==='n'&&this.edge)continue;const[a0,a1]=side[k],all=[];for(let i=0;i<F;i++)for(const q of this.ops(o[k+(i||'')],i*FH))all.push(q);
        const band=(q0,q1,e,m,c)=>{let at0=a0-(ax[k]==='x'?e:0);const end=a1+(ax[k]==='x'?e:0);for(const q of all.filter(q=>q[2]<q1&&q[3]>q0).sort((p,r)=>p[0]-r[0])){if(q[0]-.08>at0)out(k,at0,q[0]-.08,q0,q1,e,m,c);at0=q[1]+.08}if(end>at0)out(k,at0,end,q0,q1,e,m,c)};
        ['plaster','stucco','brick'].includes(mat)&&!o.bare?(band(0,.82,.07,'stone',0xf0ece0),band(.82,.92,.10,'concrete',0xd8d2c4)):mat==='smooth'?band(0,.22,.03,'plain',0x2f8fa0):band(0,.34,.045,'concrete',dim(0xb8b0a2,1));if(F>1)for(let i=1;i<F;i++)band(i*FH-.16,i*FH+.03,.055,'plain',dim(trim,.8));if(!o.gable&&!o.noroof){band(Y-.10,Y+.02,.07,'plain',dim(trim,.85));band(Y+.02,Y+.10,.11,'plain',trim)}
        for(const c of[a0,a1-.34])if(!all.some(q=>q[0]<c+.4&&q[1]>c-.06))out(k,c,c+.34,.34,Y-.1,.03,mat,dim(o.c??0xffffff,.82));
        for(const q of all){const m=(q[0]+q[1])/2,dr=q[2]<.02||Math.abs(q[2]-FH)<.02;if(dr&&q[3]<FH){if(free(k,m,2.5,.2,.4)){out(k,m-.16,m+.16,q[3]+.14,q[3]+.26,.16,'plain',0x2a2c2d);out(k,m-.12,m+.12,q[3]+.115,q[3]+.14,.13,'emit',0xffd9a0)}out(k,q[0]-.16,q[0]-.07,q[2],q[3]+.12,.03,'plain',dim(trim,.62));out(k,q[1]+.07,q[1]+.16,q[2],q[3]+.12,.03,'plain',dim(trim,.62))}
          else if(!dr){out(k,q[0]-.14,q[1]+.14,q[2]-.13,q[2]-.05,.12,'concrete',0xb5ad9e);if((mat==='siding'||mat==='plaster')&&q[1]-q[0]<1.8&&R()<.6)for(const c of[q[0]-.50,q[1]+.10]){const col=[0x3f5a52,0x5c4a3a,0x394a5c][(Math.abs(x0*7)|0)%3];out(k,c,c+.40,q[2]-.03,q[3]+.05,.045,'wood',col);for(let i=0;i<7;i++)out(k,c+.05,c+.35,q[2]+.05+i*.17,q[2]+.13+i*.17,.06,'wood',dim(col,.8))}
            if(q[2]>FH&&R()<.5&&free(k,m,q[2]-.8,.4,.6)){out(k,m-.42,m+.42,q[2]-.72,q[2]-.16,.40,'paint',0xc6c8c2);out(k,m-.34,m+.10,q[2]-.66,q[2]-.22,.415,'plain',0x1c1f21);for(let i=0;i<6;i++)out(k,m-.34,m+.10,q[2]-.63+i*.075,q[2]-.615+i*.075,.42,'plain',0x8a8d8a)}}}
        if(['plaster','stucco','concrete'].includes(mat)&&!o.bare&&!['leeward','flattop','neon'].includes(this.def.id))for(let i=0,m=Math.round((a1-a0)*F/15*(.4+R()));i<m;i++){const a=a0+.9+R()*(a1-a0-1.8),y=1.25+R()*(Y-2),w=1.25;if(a-w<a0+.4||a+w>a1-.4||all.some(q=>q[0]<a+w+.2&&q[1]>a-w-.2&&q[2]<y+.75&&q[3]>y-.75))continue;const[cx,cz]=at(k,a,.12);if(this.overlap(cx*s,y-.3,cz*s,.08,.6))continue;chips(this,at,R,k,a,y,mat==='concrete'?'stone':'brick',dim(o.c??0xffffff,.70))}
        // boxes, conduit, pipes and vents on the clear stretches
        const L=a1-a0,n=Math.max(1,Math.round(L/4.2));for(let i=0;i<n;i++){const a=a0+.7+(L-1.4)*(i+.2+R()*.6)/n;if(all.some(q=>q[0]<a+.75&&q[1]>a-.75)||!free(k,a,.9,.3,1))continue;const r=R();
          if(r<.36){out(k,a-.24,a+.24,1.15,1.85,.13,'paint',0x9fa39c);out(k,a-.20,a+.20,1.19,1.81,.145,'paint',0xb3b7ae);out(k,a+.12,a+.16,1.45,1.55,.165,'plain',0x1a1c1d);out(k,a-.03,a+.03,1.85,Y-.12,.05,'plain',0x55595a);out(k,a-.03,a+.03,.34,1.15,.05,'plain',0x55595a)}
          else if(r<.62){out(k,a-.045,a+.045,.34,Y-.12,.09,'paint',0x8f8c80);for(const h of[.9,2.2,3.5])if(h<Y)out(k,a-.08,a+.08,h,h+.05,.11,'plain',0x4c4f50);out(k,a-.045,a+.045,.2,.34,.2,'paint',0x8f8c80)}
          else if(r<.82){out(k,a-.32,a+.32,2.35,2.75,.04,'plain',0x6c706c);for(let j=0;j<6;j++)out(k,a-.27,a+.27,2.39+j*.058,2.415+j*.058,.055,'plain',0x24272a)}
          else{const c=[0xd9d2bd,0xc9b58a,0xb9c2c4][R()*3|0],h=1.05+R()*.3;for(let j=0;j<2+R()*2;j++)out(k,a-.55+j*.38,a-.22+j*.38,h+R()*.08,h+.5,.012,'plain',j%2?c:dim(c,.8))}}}
      if(!o.gable&&!o.noroof&&x1-x0>5){const m=1+Math.round((x1-x0)*(z1-z0)/60);for(let i=0;i<m;i++){const x=x0+1.4+R()*(x1-x0-2.8),z=z0+1.4+R()*(z1-z0-2.8);if(this.overlap(x*s,Y+.05,z*s,.6,1.2))continue;const r=R();
          if(r<.45){this.V(x-.6,Y+.12,z-.4,x+.6,Y+.95,z+.4,'paint',0xb9bcb6);this.V(x-.55,Y+.2,z-.43,x+.55,Y+.85,z+.43,'plain',0x35393a);this.G(mk(.3,.3,.06,18),'plain',0x1c1f20,x,Y+.97,z)}
          else if(r<.75){this.G(mk(.11,.11,1.1),'chrome',0x8d9192,x,Y+.55,z);this.G(mk(.2,.13,.16),'chrome',0x7d8182,x,Y+1.12,z)}
          else{this.G(mk(.022,.03,3.2,6),'chrome',0x5a5e60,x,Y+1.6,z);for(let j=0;j<4;j++)this.V(x-.42+j*.05,Y+2.1+j*.3,z-.012,x+.42-j*.05,Y+2.125+j*.3,z+.012,'chrome',0x5a5e60)}}}}
    // the outer wall takes the same wear, and wire along the top where it suits
    this.s=1;if(['relay','checkpoint','terminal','overpass','whiteout','backstreets'].includes(this.def.id)||this.def.razor)razor(this,4);
    if(['relay','casa','checkpoint','terminal','overpass','medina','backstreets'].includes(this.def.id)||this.def.wear){const at=(k,a,d)=>k==='s'?[a,this.z0+d]:k==='n'?[a,this.z1-d]:k==='e'?[this.x0+d,a]:[this.x1-d,a];for(const k of'nswe'){if(k==='n'&&this.edge)continue;const[a0,a1]=k==='n'||k==='s'?[this.x0,this.x1]:[this.z0,this.z1];for(let a=a0+2+R()*3;a<a1-2;a+=9+R()*14){if(Math.abs(((a-a0)/4)%1-.0)<.2)continue;chips(this,at,R,k,a,.9+R()*2.2,'brick',0x9a9284)}}}
    // cables slung between roofs
    const H=(this.houses||[]).map(([o,s])=>({x:(o.x0+o.x1)/2*s,z:(o.z0+o.z1)/2*s,hx:(o.x1-o.x0)/2,hz:(o.z1-o.z0)/2,y:(o.f||1)*FH+.4}));this.s=1;let nc=this.def.own?99:0;for(let i=0;i<H.length&&nc<9;i++)for(let j=i+1;j<H.length&&nc<9;j++){const a=H[i],b=H[j],d=Math.hypot(a.x-b.x,a.z-b.z);if(d>42||d<7)continue;nc++;const u=Math.sign(b.x-a.x)||1,v=Math.sign(b.z-a.z)||1,A=new THREE.Vector3(a.x+u*a.hx*.9,a.y,a.z+v*a.hz*.9),B=new THREE.Vector3(b.x-u*b.hx*.9,b.y,b.z-v*b.hz*.9),l=A.distanceTo(B);if(l<3)continue;for(let q=0;q<2;q++){const pt=[];for(let t=0;t<=12;t++){const p=A.clone().lerp(B,t/12);p.y-=(l*.045+q*.16)*4*(t/12)*(1-t/12);p.x+=q*.22;pt.push(p)}const g=new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pt),18,.014,5);this.G(g,'plain',0x17181a,0,0,0)}}
    // rubble and litter gathers against walls
    if(!['tile','marble','steel','metal','deck'].includes(this.gmat)){const rk=World.rock||(World.rock=(()=>{const g=new THREE.IcosahedronGeometry(1,2),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.72+.4*Math.abs(Math.sin(x*5.1+y*3.3)*Math.cos(z*4.7));p.setXYZ(i,x*k,y*k*.7,z*k)}return smooth(g)})()),snow=this.gmat==='snow';let n=0;
      for(let i=0;i<9000&&n<520;i++){const x=this.x0+R()*(this.x1-this.x0),z=this.z0+R()*(this.z1-this.z0),near=this.overlap(x,.05,z,.42,.4);if(this.inWet(x,z))continue;if(!near&&R()>.05||this.overlap(x,.03,z,.08,.2)||this.ray(x,.4,z,0,1,0,9)&&R()>.15)continue;n++;const r=R();if(r<.86||snow){const k=.025+R()*R()*.11;this.G(rk,snow?'snow':'concrete',snow?0xffffff:[0xb9ab92,0x9d978c,0xc6b592][R()*3|0],x,k*.35,z,R()*6,k)}else{const c=R()*6.28,q=.09+R()*.07;this.G(World.sheet||(World.sheet=new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2)),'plain',[0xcfc9b8,0xb8ad95,0x8a8f92][R()*3|0],x,.028,z,c,q*1.4,1,q)}}}
    this.s=1;this.plants();this.outside()}
  plants(){const th=this.def.theme;if(['sea','snow','space','roofs'].includes(th.back)||['tile','marble','steel','deck'].includes(this.gmat))return;const R=()=>this.rnd(),g=World.tuft||(World.tuft=(()=>{const p=[],n=[],u=[],ix=[];for(let k=0;k<3;k++){const a=k*1.047+.2,c=Math.cos(a)*.5,s=Math.sin(a)*.5,q=k*4;p.push(-c,0,-s,c,0,s,c,1,s,-c,1,-s);for(let i=0;i<4;i++)n.push(0,1,0);u.push(0,0,.5,0,.5,.5,0,.5);ix.push(q,q+1,q+2,q,q+2,q+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g})());
    const dry=th.back==='mesa'||this.gmat==='sand',lush=this.gmat==='grass',C=dry?[0xb0a070,0xa89a66,0x8f9058]:[0x8a9a58,0x9aa264,0x748a4c],max=lush?900:420;let n=0;for(let i=0;i<16000&&n<max;i++){const x=this.x0+R()*(this.x1-this.x0),z=this.z0+R()*(this.z1-this.z0),near=this.overlap(x,.05,z,.5,.4);if(this.inWet(x,z))continue;if(!near&&R()>(lush?.10:.012)||this.overlap(x,.03,z,.12,.3)||this.ray(x,.4,z,0,1,0,9))continue;const hard=this.paved(x,z);if(hard&&(!near||R()>.22)||near&&R()>.6)continue;n++;const h=.16+R()*R()*.5,tc=C[R()*3|0],tr=R()*6;if(World.grass<1&&n%20>=World.grass*20)continue;this.G(g,'leaf',tc,x,.0,z,tr,h*1.5,h,h*1.5)}}
  // what you can see past the walls: more of the same town, trees and rocks
  outside(){const b=this.def.theme.back;if(b==='sea')return;const R=()=>this.rnd(),night=this.def.theme.night,W=this.x1-this.x0,D=this.z1-this.z0,put=(t,d)=>{const q=put0(t,d),k=past(this,q[1]);if(k===null)return null;if(k){q[1]+=k;q[3]=1}return q},put0=(t,d)=>{const L=W*2+D*2;t=((t%L)+L)%L;return t<W?[this.x0+t,this.z0-d,0,-1]:t<W+D?[this.x1+d,this.z0+t-W,1,0]:t<W*2+D?[this.x1-(t-W-D),this.z1+d,0,1]:[this.x0-d,this.z1-(t-W*2-D),-1,0]};
    const S={mesa:{m:['plaster','concrete','stucco'],c:[0xe8d0a4,0xd8bc8c,0xe0ccb0],f:[1,3],pitch:.0,tree:.25,rock:.4},hills:{m:['stucco','plaster','stone'],c:[0xf4ead8,0xe8d8b8,0xffffff],f:[1,3],pitch:.85,tree:1,rock:.1},city:{m:['brick','concrete','brick'],c:[0xffffff,0xd8d4cc,0xd8c8bc],f:[2,5],pitch:.25,tree:.4,rock:0},citynight:{m:['concrete','panel'],c:[0x8a90a0,0x6a7080],f:[3,6],pitch:0,tree:.15,rock:0},snow:{m:['metal','metal'],c:[0xa86a54,0x7f98a4,0xc8ccc8],f:[1,2],pitch:.9,tree:.9,rock:.25}}[b];if(!S)return;
    const L=W*2+D*2;for(let t=6;t<L-4;t+=9+R()*9){const w=7+R()*7,d=6+R()*5,off=1.6+R()*5,F=S.f[0]+(R()*(S.f[1]-S.f[0]+.99)|0),Q=put(t,off+d/2);if(!Q)continue;const[x,z,nx,nz]=Q,hx=nx?d/2:w/2,hz=nx?w/2:d/2,y=F*3+.8,m=S.m[R()*S.m.length|0],c=S.c[R()*S.c.length|0];if(R()<.16)continue;this.V(x-hx,-.4,z-hz,x+hx,y,z+hz,m,c,true);
      if(R()<S.pitch)this.roof(x-hx,z-hz,x+hx,z+hz,y,{mat:b==='snow'?'snow':'roof',tint:b==='snow'?0xffffff:[0xffffff,0xd8c8c0,0xc8b8a8][R()*3|0],hip:R()<.5,wall:m,wt:c,pitch:.5+R()*.3});else{this.V(x-hx-.12,y,z-hz-.12,x+hx+.12,y+.22,z+hz+.12,'concrete',0xd8d2c4);if(R()<.6){this.V(x-1,y+.2,z-.8,x+.8,y+1.5,z+.9,'paint',0xb4b8b0)}if(b==='mesa'&&R()<.35){this.G(new THREE.CylinderGeometry(.9,.9,1.7,18),'paint',0xb0a898,x+hx*.4,y+1.8,z);for(const q of[-.6,.6])this.V(x+hx*.4+q-.05,y,z-.05,x+hx*.4+q+.05,y+1,z+.05,'plain',0x55524a)}}
      // windows on the side that faces the map
      for(let f=0;f<F;f++)for(let q=-w/2+1.3;q<w/2-.8;q+=2.3){const wy=f*3+1.6,X=nx?x-nx*hx:x+q,Z=nx?z+q:z-nz*hz,e=.06,W2=.55;if(R()<.12)continue;const lit=night&&R()<.5;const bx=(a,b0,g,mt,cc)=>nx?this.V(X-(nx>0?g:0),wy-b0,Z-a,X+(nx<0?g:0),wy+b0+.35,Z+a,mt,cc):this.V(X-a,wy-b0,Z-(nz>0?g:0),X+a,wy+b0+.35,Z+(nz<0?g:0),mt,cc);bx(W2+.1,.72,e,'plain',0xc8c0b0);const gl=[0x74858f,0x5e6f7a,0x8b989c][(f*3+Math.round(q*2)+99)%3];bx(W2,.62,e+.03,lit?'emit':'chrome',lit?0xffc880:gl);if(!lit){const k=(f*5+Math.round(q*7)+99)%5;if(k<2)bx(W2,k?.1:.3,e+.035,'plain',k?0xb8ae98:0x8e887a);nx?this.V(X-(nx>0?e+.06:0),wy-.62,Z-.03,X+(nx<0?e+.06:0),wy+.97,Z+.03,'plain',0xb8b0a0):this.V(X-.03,wy-.62,Z-(nz>0?e+.06:0),X+.03,wy+.97,Z+(nz<0?e+.06:0),'plain',0xb8b0a0)}}}
    const kind=b==='snow'?'pine':b==='hills'?null:'round';for(let t=0;t<L;t+=4+R()*7){if(R()>S.tree)continue;const Q=put(t,1.2+R()*12);if(!Q)continue;const[x,z]=Q;this.tree(x,z,6+R()*5,kind||(R()<.45?'pine':'round'),false)}
    if(S.rock){const g=World.rock2||(World.rock2=(()=>{const g=new THREE.IcosahedronGeometry(1,3),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=.8+.22*Math.sin(x*3.1+y*2.2)*Math.cos(z*2.7+x)+.08*Math.sin(x*9+z*7)*Math.cos(y*8);p.setXYZ(i,x*k,y*k*.75,z*k)}g.computeVertexNormals();return g})());for(let t=0;t<L;t+=6+R()*9){if(R()>S.rock)continue;const Q=put(t,3+R()*14);if(!Q)continue;const[x,z]=Q,k=1.5+R()*4;this.G(g,b==='snow'?'snow':'concrete',b==='snow'?0xffffff:0xd0aa80,x,k*.1,z,R()*6,k*(1+R()*.6),k,k)}}}
  lamp(x,y,z,c=0xffd9a8,I=1.5,vis=true){const k=this.s;if(vis)this.V(x-.32,y,z-.12,x+.32,y+.05,z+.12,'emit',c);const q=hex(c);this.lamps.push([x*k,y-.12,z*k,q[0]*I,q[1]*I,q[2]*I])}
  fire(x,z,y=.3,s=1){const k=this.s;(this.fires=this.fires||[]).push({x:x*k,y,z:z*k,s});if(y<.6)(this.keep=this.keep||[]).push([x*k-.9,z*k-.9,x*k+.9,z*k+.9]);this.lamps.push([x*k,y+.6,z*k,3.2*s,1.5*s,.45*s])}
  spawn(x,z,yaw=0,y=0){const k=this.s;this.spawns.push({x:x*k,y,z:z*k,yaw:k<0?yaw+Math.PI:yaw})}
  zone(x,z,y=0,r=4){this.zones.push({x,y,z,r})}
  // ---------- props ----------
  container(x,z,ax,y=0,tint=0x9a4632,open){const tk0=this.thk;this.thk=open?1.5:3;try{return this._container(...arguments)}finally{this.thk=tk0}}
  _container(x,z,ax,y=0,tint=0x9a4632,open){
    const L=6.06,W=2.44,Hh=2.6,X=ax==='x'?L/2:W/2,Z=ax==='x'?W/2:L/2,ry=ax==='x'?0:Math.PI/2;
    if(open){const t=.1;if(ax==='x'){this.col(x-X,y,z-Z,x+X,y+Hh,z-Z+t,'metal',1);this.col(x-X,y,z+Z-t,x+X,y+Hh,z+Z,'metal',1)}else{this.col(x-X,y,z-Z,x-X+t,y+Hh,z+Z,'metal',1);this.col(x+X-t,y,z-Z,x+X,y+Hh,z+Z,'metal',1)}this.col(x-X,y+Hh-.1,z-Z,x+X,y+Hh,z+Z,'metal');this.V(x-X+.05,y+.01,z-Z+.05,x+X-.05,y+.05,z+Z-.05,'wood',0xb09a80)}
    else this.col(x-X,y,z-Z,x+X,y+Hh,z+Z,'metal');
    const g=World.corr||(World.corr=(()=>{const s=new THREE.Shape(),n=20,l=L-.3,p=l/n;s.moveTo(-l/2,0);for(let i=0;i<n;i++){const a=-l/2+i*p;s.lineTo(a+p*.18,0);s.lineTo(a+p*.32,-.036);s.lineTo(a+p*.68,-.036);s.lineTo(a+p*.82,0)}s.lineTo(l/2,0);s.lineTo(l/2,-.08);s.lineTo(-l/2,-.08);const e=new THREE.ExtrudeGeometry(s,{depth:Hh-.3,steps:3,bevelEnabled:false});e.rotateX(-Math.PI/2);const u=e.attributes.uv,q=e.attributes.position;for(let i=0;i<u.count;i++)u.setXY(i,q.getX(i)/3,q.getY(i)/3);return e})());
    const c=Math.cos(ry),sn=Math.sin(ry);
    this.G(g,'paint',tint,x+sn*(W/2-.03),y+.15,z+c*(W/2-.03),ry+Math.PI);this.G(g,'paint',tint,x-sn*(W/2-.03),y+.15,z-c*(W/2-.03),ry);
    const bx=(a0,b0,c0,a1,b1,c1,tt=tint)=>ax==='x'?this.V(x+a0,y+b0,z+c0,x+a1,y+b1,z+c1,'paint',tt):this.V(x+c0,y+b0,z+a0,x+c1,y+b1,z+a1,'paint',tt);
    const l=L/2,w=W/2;for(const sx of[-1,1])for(const sz of[-1,1]){const a=sx*l,b=sz*w;bx(Math.min(a,a-sx*.16),0,Math.min(b,b-sz*.12),Math.max(a,a-sx*.16),Hh,Math.max(b,b-sz*.12))}
    for(const sz of[-1,1]){const b=sz*w;bx(-l,Hh-.16,Math.min(b,b-sz*.1),l,Hh,Math.max(b,b-sz*.1));bx(-l,0,Math.min(b,b-sz*.1),l,.16,Math.max(b,b-sz*.1))}
    bx(-l+.05,Hh-.07,-w+.05,l-.05,Hh-.03,w-.05);
    if(!open)for(const sx of[-1,1]){const a=sx*(l-.06);bx(a-.03,.1,-w+.1,a+.03,Hh-.1,w-.1);if(sx>0)for(const q of[-.75,-.3,.3,.75])bx(l-.03,.1,q-.02,l+.03,Hh-.1,q+.02,0xb8bab8)}
    else for(const sx of[-1,1])bx(Math.min(sx*l,sx*l-sx*.1),Hh-.2,-w,Math.max(sx*l,sx*l-sx*.1),Hh,w);
  }
  crate(x,z,s=1.15,y=0,tint=0xffffff,mat='wood'){const tk0=this.thk;this.thk=5;try{return this._crate(...arguments)}finally{this.thk=tk0}}
  _crate(x,z,s=1.15,y=0,tint=0xffffff,mat='wood'){const h=s/2;this.col(x-h,y,z-h,x+h,y+s,z+h,'wood',s<.7?1:0);this.V(x-h+.03,y+.03,z-h+.03,x+h-.03,y+s-.03,z+h-.03,mat,tint);
    const e=.09,q=(a,b,c,d,f,g)=>this.V(x+a,y+b,z+c,x+d,y+f,z+g,mat,tint&0xd8d8d8);for(const i of[-1,1])for(const j of[-1,1]){const X=i*h,Z=j*h;q(Math.min(X,X-i*e),0,Math.min(Z,Z-j*e),Math.max(X,X-i*e),s,Math.max(Z,Z-j*e));q(-h,j>0?s-e:0,Math.min(i*h,i*h-i*e),h,j>0?s:e,Math.max(i*h,i*h-i*e));q(Math.min(X,X-i*e),j>0?s-e:0,-h,Math.max(X,X-i*e),j>0?s:e,h)}}
  barrel(x,z,tint=0x2f5d7a,y=0){const tk0=this.thk;this.thk=3.5;try{return this._barrel(...arguments)}finally{this.thk=tk0}}
  _barrel(x,z,tint=0x2f5d7a,y=0){this.col(x-.27,y,z-.27,x+.27,y+.9,z+.27,'metal');const c=new THREE.CylinderGeometry(.29,.29,.9,18,3);this.G(c,'paint',tint,x,y+.45,z);for(const h of[.02,.3,.6,.88])this.G(new THREE.TorusGeometry(.29,.018,5,18),'paint',tint,x,y+h,z,0,1,1,1,Math.PI/2)}
  barrier(x,z,ax='x',L=2.4,tint=0xd2cec2){const s=World.jer||(World.jer=(()=>{const s=new THREE.Shape();[[-.3,0],[.3,0],[.3,.1],[.14,.36],[.09,.95],[-.09,.95],[-.14,.36],[-.3,.1]].forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const g=new THREE.ExtrudeGeometry(s,{depth:1,steps:3,bevelEnabled:false});g.translate(0,0,-.5);return g})());
    ax==='x'?this.col(x-L/2,0,z-.2,x+L/2,.95,z+.2):this.col(x-.2,0,z-L/2,x+.2,.95,z+L/2);this.G(s,'concrete',tint,x,0,z,ax==='x'?Math.PI/2:0,1,1,L)}
  sandbags(x,z,ax='x',L=3,h=1.05){const g=World.bag||(World.bag=(()=>{const g=new THREE.SphereGeometry(.5,10,7);const p=g.attributes.position;for(let i=0;i<p.count;i++){for(const k of['X','Y','Z']){const v=p['get'+k](i);p['set'+k](i,Math.sign(v)*Math.pow(Math.abs(v)*2,.55)/2)}}g.computeVertexNormals();return g})());
    ax==='x'?this.col(x-L/2,0,z-.27,x+L/2,h,z+.27,'sand'):this.col(x-.27,0,z-L/2,x+.27,h,z+L/2,'sand');const R=Math.round(h/.2),n=Math.round(L/.6);
    for(let r=0;r<R;r++)for(let i=0;i<n;i++)for(const d of[-.13,.13]){const a=-L/2+(i+.5+(r%2?.25:-.0))*L/n,j=(this.rnd()-.5)*.05;this.G(g,'stucco',[0xb8a67e,0xa89870,0xc2b088][(i+r)%3],ax==='x'?x+a:x+d+j,.11+r*.2,ax==='x'?z+d+j:z+a,(ax==='x'?0:Math.PI/2)+j*2,.62,.23,.34)}}
  car(x,z,ry,tint=0x8a2f2a,van){const tk0=this.thk;this.thk=5;try{return this._car(...arguments)}finally{this.thk=tk0}}
  _car(x,z,ry,tint=0x8a2f2a,van){ // ry 0 = along x, 1 = along z
    const L=van?5.4:4.5,W=1.86,a=ry?Math.PI/2:0;const lo=van?1:.92,hi=van?2.25:1.45;
    const cb=(p,q,y0,y1)=>ry?this.col(x-W/2,y0,z-q,x+W/2,y1,z-p,'metal'):this.col(x+p,y0,z-W/2,x+q,y1,z+W/2,'metal');cb(-L/2,L/2,0,lo);cb(van?-L/2+1.1:-L/2+1.1,van?L/2:L/2-.75,lo,hi);
    const g=World['car'+(van?1:0)]||(World['car'+(van?1:0)]=carGeo(van)),PC=[tint,0xffffff,0xffffff];this.G(g.paint,'paint',tint,x,0,z,a);this.G(g.glass,'chrome',0x20272b,x,0,z,a);this.G(g.dark,'plain',0x1b1d1e,x,0,z,a);this.G(g.metal,'chrome',0xa9adad,x,0,z,a);this.G(g.front,'plain',0xe6e4d8,x,0,z,a);this.G(g.back,'plain',0x86201a,x,0,z,a)}
  truck(x,z,ry,tint=0x55603f,cargo=0x6a6a52){const tk0=this.thk;this.thk=6.5;try{return this._truck(...arguments)}finally{this.thk=tk0}}
  _truck(x,z,ry,tint=0x55603f,cargo=0x6a6a52){const L=7.4,W=2.4,a=ry?Math.PI/2:0;const cb=(p,q,y0,y1)=>ry?this.col(x-W/2,y0,z-q,x+W/2,y1,z-p,'metal'):this.col(x+p,y0,z-W/2,x+q,y1,z+W/2,'metal');cb(-L/2,L/2,0,1.25);cb(-L/2+.6,-L/2+2.1,1.25,2.6);cb(-1.4,L/2,1.25,3.1);
    const bx=(p,y0,q,p1,y1,q1,m,c)=>ry?this.V(x+q,y0,z-p1,x+q1,y1,z-p,m,c):this.V(x+p,y0,z+q,x+p1,y1,z+q1,m,c);
    bx(-3.6,.55,-1.0,3.7,.85,1.0,'plain',0x222420);const ex=(k,pts,w,b)=>World[k]||(World[k]=(()=>{const s=new THREE.Shape();pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));const g=new THREE.ExtrudeGeometry(s,{depth:w-2*b,bevelSize:b,bevelThickness:b,bevelSegments:4,curveSegments:8});g.translate(0,0,-w/2+b);return g})());
    this.G(ex('tk0',[[-3.62,.62],[-1.72,.62],[-1.72,2.48],[-1.95,2.56],[-2.75,2.52],[-2.98,2.40],[-3.28,1.62],[-3.66,1.50],[-3.72,1.30]],2.24,.09),'paint',tint,x,0,z,a);this.G(ex('tk1',[[-3.375,1.72],[-3.135,2.33],[-3.0,2.33],[-3.2,1.72]],1.90,.02),'chrome',0x1a2024,x,0,z,a);this.G(ex('tk2',[[-3.02,1.66],[-2.04,1.66],[-2.04,2.32],[-2.82,2.32]],2.27,.02),'chrome',0x1a2024,x,0,z,a);
    bx(-3.86,.45,-1.14,-3.64,.78,1.14,'plain',0x2a2c28);bx(-3.80,.92,-.72,-3.70,1.28,.72,'plain',0x1c1e1e);for(let i=0;i<4;i++)bx(-3.83,.95+i*.09,-.70,-3.79,.98+i*.09,.70,'chrome',0x9a9e9c);for(const q of[-.92,.92]){const g=new THREE.SphereGeometry(.12,14,10);this.G(g,'plain',0xe8e6da,ry?x+q:x-3.73,1.10,ry?z+3.73:z+q,a,.6,1,1.2);bx(-3.05,1.55,q*1.33-.05,-2.95,2.15,q*1.33+.05,'plain',0x1b1d1e)}
    bx(-1.45,.9,-1.2,3.7,3.1,1.2,'paint',cargo);bx(-1.62,.9,-.9,-1.45,2.2,.9,'plain',0x2a2c28);bx(3.68,.45,-1.1,3.8,.62,1.1,'plain',0x2a2c28);for(let i=0;i<5;i++)bx(-1.45+i*1.25,.9,-1.24,-1.35+i*1.25,3.14,1.24,'paint',cargo);
    const wg=new THREE.CylinderGeometry(.5,.5,.34,20),hg=new THREE.CylinderGeometry(.24,.24,.37,10);for(const p of[-2.6,1.2,2.5])for(const q of[-.98,.98]){const X=ry?x+q:x+p,Z=ry?z-p:z+q;this.G(wg,'plain',0x171712,X,.5,Z,a,1,1,1,Math.PI/2);this.G(hg,'plain',tint,X,.5,Z,a,1,1,1,Math.PI/2)}
  }
  tank(x,z,r=1.6,h=3.4,tint=0xe0ddd2){const tk0=this.thk;this.thk=60;try{return this._tank(...arguments)}finally{this.thk=tk0}}
  _tank(x,z,r=1.6,h=3.4,tint=0xe0ddd2){this.col(x-r*.85,0,z-r*.85,x+r*.85,h,z+r*.85,'metal');this.G(new THREE.CylinderGeometry(r,r,h,32,4),'paint',tint,x,h/2,z);this.G(new THREE.SphereGeometry(r,32,8,0,7,0,Math.PI/2),'paint',tint,x,h,z,0,1,.35,1);for(let i=1;i<4;i++)this.G(new THREE.TorusGeometry(r,.035,6,32),'paint',tint,x,h*i/4,z,0,1,1,1,Math.PI/2)}
  palm(x,z,h=6){this.col(x-.16,0,z-.16,x+.16,h*.9,z+.16,'wood');const n=8;let px=x,pz=z;const dx=(this.rnd()-.5)*.22,dz=(this.rnd()-.5)*.22;for(let i=0;i<n;i++){this.G(new THREE.CylinderGeometry(.15-.006*i,.2-.006*i,h/n*1.05,9),'wood',0x9c8a70,px,h/n*(i+.5),pz);px+=dx*i/n*1.4;pz+=dz*i/n*1.4}
    const g=World.frond||(World.frond=(()=>{const p=[],u=[],ix=[],n=8,L=2.9;for(const sd of[-1,1]){const o=p.length/3;for(let i=0;i<=n;i++){const t=i/n,X=L*t*(1-.16*t),Y=.85*Math.sin(t*2.1)-1.9*t*t,w=.72,D=.34;p.push(X,Y,0,X,Y-D,sd*w);u.push(.5+t*.5,.75,.5+t*.5,sd>0?1:.5)}for(let i=0;i<n;i++){const a=o+i*2;ix.push(a,a+1,a+2,a+1,a+3,a+2)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();const m=g.attributes.normal;for(let i=0;i<m.count;i++)if(m.getY(i)<0)m.setXYZ(i,-m.getX(i),-m.getY(i),-m.getZ(i));return g})());
    for(let i=0;i<22;i++)this.G(g,'leaf',[0x74904a,0x86a05a,0x647f40,0x9a8f58][i%11===10?3:i%3],px,h+(i%3)*.14,pz,i*2.4+this.rnd(),.95+this.rnd()*.3,1+((i%4)-1.6)*.42,1.1)}
  // a crown: sprays of leaves on a rough ball, lit as if it were one soft shape
  leafGeo(){return World.leaf||(World.leaf=spray(120,.42,0,.5))}
  pineGeo(){return World.pine||(World.pine=(()=>{const p=[],n=[],u=[],ix=[];let s=9;const r=()=>(s=(s*16807)%2147483647)/2147483647;const L=19;for(let l=0;l<L;l++){const y=l/L,R=(1-y)*.95+.06,m=Math.max(6,Math.round(15*(1-y*.55)));for(let i=0;i<m;i++){const a=i/m*6.283+l*.7+r()*.3,c=Math.cos(a),d=Math.sin(a),w=R*.62+.03,q=p.length/3,dy=-.07-.05*r();p.push(0-d*-w*.3,y,c*-w*.3,0-d*w*.3,y,c*w*.3,c*R-d*w,y+dy,d*R+c*w,c*R+d*w,y+dy,d*R-c*w);for(let k=0;k<4;k++)n.push(c*.55,.8,d*.55);u.push(.5,0,.5,.5,1,.5,1,0);ix.push(q,q+1,q+2,q,q+2,q+3)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g})())}
  tree(x,z,h=5,kind='round',solid=true){if(solid)this.col(x-.18,0,z-.18,x+.18,h*.5,z+.18,'wood');const R=()=>this.rnd(),y0=solid?0:-.4;
    if(kind==='pine'){this.G(new THREE.CylinderGeometry(.05,.2,h,9,4),'bark',0xffffff,x,h/2+y0,z);this.G(this.pineGeo(),'leaf',R()<.5?0x4e6a50:0x5c7858,x,h*.12+y0,z,R()*6,h*.27,h*.92,h*.27);return}
    const lean=(R()-.5)*.12;this.G(new THREE.CylinderGeometry(.10,.21,h*.62,10,5),'bark',0xffffff,x,h*.31+y0,z,0,1,1,1,lean,lean);const n=5;for(let i=0;i<n;i++){const a=i/n*6.283+R(),l=h*.34;this.G(new THREE.CylinderGeometry(.035,.075,l,6),'bark',0xf0f0f0,x+Math.cos(a)*l*.32,h*.62+y0,z+Math.sin(a)*l*.32,-a,1,1,1,0,-.75)}
    const g=this.leafGeo();for(let i=0;i<7;i++){const a=i*2.4,q=i?h*(.14+R()*.10):0;this.G(g,'leaf',(solid&&this.def.leaf||[0x83985a,0x94a566,0x748a4e])[i%3],x+Math.cos(a)*q,h*(.74+(i?(R()-.4)*.20:.12))+y0,z+Math.sin(a)*q,a,h*(.18+R()*.06),h*(.15+R()*.05),h*(.18+R()*.06))}}
  // a bush: thick enough to hide in, nothing to bump into, and bullets go straight through
  bush(x,z,r=.9,h=1.4,kind='lush'){const k=this.s,R=()=>this.rnd(),g=World.hedge||(World.hedge=spray(46,.62,0,.5)),C={lush:[0x6c8a46,0x7c9a54,0x5e7a3e],dry:[0x9a8f5c,0x84854e,0xa89a68],snow:[0xe8eef2,0xaab8b0,0xf4f8fa],jungle:[0x4e7a3a,0x6a9246,0x3f6a34]}[kind]||[0x6c8a46];this.bushes.push({x:x*k,z:z*k,r:r*1.02,h});
    const n=r>.95?5:r>.7?4:3,a0=R()*6;for(let i=0;i<n;i++){const a=a0+i*6.283/n,q=r*(.42+R()*.14),s=r*(.60+R()*.12);this.G(g,'leaf',C[i%C.length],x+Math.cos(a)*q,h*(.30+R()*.06),z+Math.sin(a)*q,a,s,h*(.34+R()*.05),s)}this.G(g,'leaf',C[1%C.length],x+(R()-.5)*r*.4,h*.64,z+(R()-.5)*r*.4,R()*6,r*.72,h*.36,r*.72);
    const st=World.stem||(World.stem=new THREE.CylinderGeometry(.012,.03,1,4,1,true).translate(0,.5,0));for(let i=0;i<3;i++)this.G(st,'bark',0x9a8468,x,0,z,i*1.6+a0,1,h*.7,1,.35+R()*.25)}
  crop(x0,z,x1,h=1.3,kind='jungle'){const n=Math.max(1,Math.round((x1-x0)/1.25));for(let i=0;i<n;i++)this.bush(x0+(i+.5)*(x1-x0)/n,z+(this.rnd()-.5)*.18,.82,h*(.9+this.rnd()*.2),kind)}
  // is the line from a to b lost in leaves? someone standing inside a bush can look out of it
  bushy(a,b,near=4.5){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,l=Math.hypot(dx,dz);if(l<near||!this.bushes.length)return false;for(const q of this.bushes){const u=((q.x-a.x)*dx+(q.z-a.z)*dz)/(l*l);if(u<-.02||u>1.05)continue;const v=Math.min(1,Math.max(0,u)),X=a.x+dx*v-q.x,Z=a.z+dz*v-q.z,rr=q.r*.80;if(X*X+Z*Z>rr*rr)continue;const ax=a.x-q.x,az=a.z-q.z;if(ax*ax+az*az<q.r*q.r*1.2)continue;if(a.y+dy*v<(q.y||0)+q.h*.92)return true}return false}
  inBush(x,y,z){for(const q of this.bushes){const a=x-q.x,b=z-q.z;if(a*a+b*b<q.r*q.r*.8&&y<(q.y||0)+q.h)return q}return null}
  hedge(x0,z0,x1,z1,h=1.1){this.col(x0,0,z0,x1,h,z1,'leaf',2);this.V(x0+.2,0,z0+.2,x1-.2,h-.18,z1-.2,'grass',0x6a7a50);{const g=World.hedge||(World.hedge=spray(46,.62,0,.5));World.hg=g;const nx=Math.max(1,Math.round((x1-x0)/.8)),nz=Math.max(1,Math.round((z1-z0)/.8));for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)this.G(World.hg,'leaf',(i+j)%2?0x74904c:0x829c58,x0+(i+.5)*(x1-x0)/nx,h*.52,z0+(j+.5)*(z1-z0)/nz,i+j,.56,h*.52,.56)}}
  pole(x,z,h=5,c=0xffe2b8,I=2.2){this.col(x-.1,0,z-.1,x+.1,h,z+.1,'metal');this.G(new THREE.CylinderGeometry(.05,.09,h,10),'chrome',0x4a4d4e,x,h/2,z);this.V(x-.05,h-.08,z-.6,x+.05,h,z+.6,'chrome',0x4a4d4e);for(const d of[-.55,.55]){this.V(x-.12,h-.14,z+d-.2,x+.12,h-.08,z+d+.2,'emit',c)}this.lamp(x,h-.2,z,c,I,false)}
  sign(text,x,y,z,ry,w,h,o={}){this.signs.push({text,x:x*this.s,y,z:z*this.s,ry:ry+(this.s<0?Math.PI:0),w,h,...o});if(o.glow){const k=hex(o.fg||0xffffff);this.lamps.push([x*this.s+Math.sin(ry)*1.3*this.s,y-.4,z*this.s+Math.cos(ry)*1.3*this.s,k[0]*o.glow*.6,k[1]*o.glow*.6,k[2]*o.glow*.6])}}
  awning(x0,z0,x1,z1,y,c1=0xb8402f,c2=0xe6dcc6,posts=true){const tk0=this.thk;this.thk=0;try{return this._awning(...arguments)}finally{this.thk=tk0}}
  _awning(x0,z0,x1,z1,y,c1=0xb8402f,c2=0xe6dcc6,posts=true){const n=Math.max(2,Math.round((x1-x0)/.5));for(let i=0;i<n;i++){const a=x0+(x1-x0)*i/n,b=x0+(x1-x0)*(i+1)/n;this.V(a,y,z0,b,y+.05,z1,'plain',i%2?c1:c2)}this.col(x0,y,z0,x1,y+.06,z1,'cloth',3);if(posts)for(const X of[x0+.06,x1-.06])for(const Z of[z0+.06,z1-.06]){this.V(X-.035,0,Z-.035,X+.035,y,Z+.035,'wood',0x8f7a5e)}}
  stall(x,z,ax='x',c1,c2){const tk0=this.thk;this.thk=4;try{return this._stall(...arguments)}finally{this.thk=tk0}}
  _stall(x,z,ax='x',c1,c2){const L=1.5,W=.55;ax==='x'?this.B(x-L,.0,z-W,x+L,.95,z+W,'wood',0xc8b090,1):this.B(x-W,0,z-L,x+W,.95,z+L,'wood',0xc8b090,1);ax==='x'?this.awning(x-L-.2,z-W-.5,x+L+.2,z+W+.5,2.35,c1,c2):this.awning(x-W-.5,z-L-.2,x+W+.5,z+L+.2,2.35,c1,c2);
    const g=new THREE.SphereGeometry(.09,8,6);for(let i=0;i<26;i++){const a=(i%9)/8*2.5-1.25,b=Math.floor(i/9)*.3-.3;this.G(g,'plain',[0xc8702a,0xa82e22,0xc9b03a,0x5d7a2c][(i*7>>2)%4],ax==='x'?x+a:x+b,1.02,ax==='x'?z+b:z+a)}}
  sofa(x0,z0,x1,z1,c=0xf2eee6,back='n'){const tk0=this.thk;this.thk=9;try{return this._sofa(...arguments)}finally{this.thk=tk0}}
  _sofa(x0,z0,x1,z1,c=0xf2eee6,back='n'){this.col(x0,0,z0,x1,.8,z1,'leaf',0);const L=x1-x0,Z=z1-z0;this.V(x0,.06,z0,x1,.34,z1,'wood',0xb08a62);const w=L>Z,n=Math.max(1,Math.round((w?L:Z)/.95));for(let i=0;i<n;i++){const g=.025;w?this.V(x0+L*i/n+g,.34,z0+g,x0+L*(i+1)/n-g,.52,z1-g,'plain',c):this.V(x0+g,.34,z0+Z*i/n+g,x1-g,.52,z0+Z*(i+1)/n-g,'plain',c)}w?this.V(x0,.34,z0,x1,.82,z0+.2,'plain',c):this.V(x0,.34,z0,x0+.2,.82,z1,'plain',c);for(let i=0;i<n;i+=2)w?this.V(x0+L*(i+.3)/n,.52,z0+.2,x0+L*(i+.3)/n+.42,.86,z0+.36,'plain',0x2c5a74):this.V(x0+.2,.52,z0+Z*(i+.3)/n,x0+.36,.86,z0+Z*(i+.3)/n+.42,'plain',0x2c5a74)}
  perimeter(kind,h=4,tint){const{x0,z0,x1,z1}=this,T=.4,eg=this.edge;if(eg&&eg.roof)return;
    const clip=(a,b,c,d)=>this.col(a,h,b,c,30,d,'clip');clip(x0-T,z0-T,x1+T,z0);eg||clip(x0-T,z1,x1+T,z1+T);clip(x0-T,z0,x0,z1);clip(x1,z0,x1+T,z1);
    if(kind==='rail'){this.railing(x0,z0,x1,z0,0);this.railing(x0,z1,x1,z1,0);this.railing(x0,z0,x0,z1,0);this.railing(x1,z0,x1,z1,0);
      const c2=(a,b,c,d)=>this.col(a,1.1,b,c,30,d,'clip');this.grid.forEach(g=>{});c2(x0-T,z0-T,x1+T,z0-.05);c2(x0-T,z1+.05,x1+T,z1+T);c2(x0-T,z0,x0-.05,z1);c2(x1+.05,z0,x1+T,z1);return}
    const w=(ax,c,a,b)=>{const m=kind==='fence'?'wood':kind;ax==='x'?this.B(a,0,c-T/2,b,h,c+T/2,m,tint):this.B(c-T/2,0,a,c+T/2,h,b,m,tint);const n=Math.round((b-a)/4);for(let i=0;i<=n;i++){const q=a+(b-a)*i/n;ax==='x'?this.V(q-.2,0,c-T/2-.08,q+.2,h+.12,c+T/2+.08,m,tint):this.V(c-T/2-.08,0,q-.2,c+T/2+.08,h+.12,q+.2,m,tint)}ax==='x'?this.V(a,h,c-T/2-.05,b,h+.09,c+T/2+.05,'plain',0x9c9688):this.V(c-T/2-.05,h,a,c+T/2+.05,h+.09,b,'plain',0x9c9688)};
    w('x',z0-T/2,x0-T,x1+T);eg||w('x',z1+T/2,x0-T,x1+T);w('z',x0-T/2,z0,z1);w('z',x1+T/2,z0,z1)}
  ground(mat,tint=0xffffff){const{x0,z0,x1,z1}=this;if(this.edge&&this.edge.roof){this.col(x0,-1,z0,x1,0,z1,mat);this.V(x0,-.2,z0,x1,0,z1,mat,tint,true);this.gmat=mat;this.pat=[];return}this.col(x0-3,-1,z0-3,x1+3,0,z1+3,mat);this.hilly?sheet(this.part(mat),x0-1,z0-1,x1+1,z1+1,0,hex(tint),TEXSCALE[mat]||3):this.V(x0-1,-.2,z0-1,x1+1,0,z1+1,mat,tint,true);this.gmat=mat;this.pat=[]}
  inWet(x,z){return this.edge&&!this.edge.roof&&z>line(this,x)-.3||!!this.wet&&this.wet.some(q=>x>q[0]&&x<q[2]&&z>q[1]&&z<q[3])}
  paved(x,z){let m=this.gmat;for(const p of this.pat||[])if(x>p[0]&&x<p[2]&&z>p[1]&&z<p[3])m=p[4];return!['grass','sand','dirt'].includes(m)}
  patch(x0,z0,x1,z1,mat,tint=0xffffff,y=.012){const P=this.part(mat);if(this.s<0){[x0,x1]=[-x1,-x0];[z0,z1]=[-z1,-z0]}if(mat!=='plain'&&this.pat)this.pat.push([x0,z0,x1,z1,mat]);if(this.hilly){sheet(P,x0,z0,x1,z1,y+.012,hex(tint),TEXSCALE[mat]||3);return}this.face(P,[x0,y,z1],[x1-x0,0,0],[0,0,-(z1-z0)],[0,1,0],mat,hex(tint))}
  line(x0,z0,x1,z1,tint=0xd8d4c4,y=.02){this.patch(x0,z0,x1,z1,'plain',tint,y)}

  // ---------- baked light ----------
  sky(x,y,z,nx,ny,nz,n=14){ // fraction of the sky dome this point can see, with a little bounce
    const D=World.dirs||(World.dirs=(()=>{const a=[];for(let i=0;i<64;i++){const u=(i+.5)/64,p=i*2.39996,c=1-2*u,s=Math.sqrt(1-c*c);a.push([s*Math.cos(p),c,s*Math.sin(p)])}return a})());
    let s=0,k=0;const step=n>=20?1:2;for(let i=(this.stamp&1)%step;i<64;i+=step){const d=D[i];const w=d[0]*nx+d[1]*ny+d[2]*nz;if(w<=.05)continue;k+=w;if(d[1]<-.15){s+=w*.45;continue}const h=this.ray(x,y,z,d[0],d[1],d[2],9);if(!h)s+=w;else s+=w*(.10+.03*Math.min(4,h.t))}
    return k?s/k:1}
  lampAt(x,y,z,nx,ny,nz,out){let r=0,g=0,b=0;for(const l of this.lamps){const dx=l[0]-x,dy=l[1]-y,dz=l[2]-z,d2=dx*dx+dy*dy+dz*dz;if(d2>110)continue;const d=Math.sqrt(d2)||.01,c=nx===null?.6:(dx*nx+dy*ny+dz*nz)/d;if(c<=0)continue;if(this.ray(x,y,z,dx/d,dy/d,dz/d,d-.1))continue;const f=c*3.2/(1+d2*.55)*(1-d2/110);r+=l[3]*f;g+=l[4]*f;b+=l[5]*f}out[0]=r;out[1]=g;out[2]=b;return out}
  async bake(scene,progress){
    const group=new THREE.Group(),L=[0,0,0];let tot=0,done=0;for(const k in this.parts)tot+=this.parts[k].p.length/3;let last=performance.now();
    for(const k in this.parts){const P=this.parts[k],N=P.p.length/3,ao=new Float32Array(N),al=new Float32Array(N*3),memo=new Map();
      const baked=!['glass','emit','water'].includes(k);
      if(baked)for(let i=0;i<N;i++){const nx=P.n[i*3],ny=P.n[i*3+1],nz=P.n[i*3+2],x=P.p[i*3]+nx*.05,y=P.p[i*3+1]+ny*.05,z=P.p[i*3+2]+nz*.05;
        const q=k==='leaf'?4:16,key=((x*q|0)+4096)*67108864+((z*q|0)+2048)*8192+((y*q|0)+200)*8+(ny>.5?0:ny<-.5?1:nx>.5?2:nx<-.5?3:nz>0?4:5);
        let m=memo.get(key);if(m===undefined){const ins=k!=='leaf'&&this.overlap(x,y-.01,z,.005,.02);const a=ins?.3:this.sky(x,y,z,nx,ny,nz);ins?L.fill(0):this.lampAt(x,y,z,nx,ny,nz,L);m=[a,L[0],L[1],L[2]];memo.set(key,m)}
        ao[i]=m[0];al[i*3]=m[1];al[i*3+1]=m[2];al[i*3+2]=m[3];
        if((i&255)===0&&performance.now()-last>40){progress&&progress((done+i)/tot);await new Promise(r=>setTimeout(r));last=performance.now()}}
      done+=N;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(P.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(P.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(P.c,3));g.setAttribute('aAO',new THREE.BufferAttribute(ao,1));g.setAttribute('aL',new THREE.BufferAttribute(al,3));g.setIndex(P.i);
      const me=new THREE.Mesh(g,getMat(k));me.receiveShadow=baked;me.castShadow=baked;me.matrixAutoUpdate=false;group.add(me);this.parts[k]={}}
    this.group=group;scene.add(group);return tot}

  // ---------- navigation ----------
  buildNav(){
    const S=.8,w=Math.floor((this.x1-this.x0)/S),h=Math.floor((this.z1-this.z0)/S),cells=Array.from({length:w*h},()=>null),nodes=[];
    for(let r=0;r<h;r++)for(let c=0;c<w;c++){const x=this.x0+(c+.5)*S+.0137,z=this.z0+(r+.5)*S+.0171,ys=new Set();this.each(x,z,.05,b=>{if(x>b.x0&&x<b.x1&&z>b.z0&&z<b.z1&&b.y1<9+(this.hMax||0)&&b.y1>(this.def.low||-.5))ys.add(Math.round(b.y1*1000)/1000)});const gh=this.H?this.H(x,z):0;if(this.H){for(const y of ys)if(y<gh-.02)ys.delete(y);ys.add(gh)}
      const l=[];for(const y of ys){let Y=y;for(const q of[.02,.22,.42]){if(!this.overlap(x,y+q,z,.345,1.78-q)){l.push({x,y:Y,z,h:y-(gh<-9&&this.H0?this.H0(x,z):gh),n:[],i:0});break}}}for(let i=l.length-1;i>=0;i--)if(l.some(q=>q.y>l[i].y+.01&&q.y<l[i].y+.5))l.splice(i,1);cells[r*w+c]=l;for(const n of l){n.i=nodes.length;nodes.push(n)}}
    const near=(c,r,y)=>{if(c<0||r<0||c>=w||r>=h)return null;for(const n of cells[r*w+c])if(Math.abs(n.y-y)<=.62)return n;return null};
    const ok=(a,b)=>{const mx=(a.x+b.x)/2,mz=(a.z+b.z)/2,f=this.floorAt(mx,mz,Math.max(a.y,b.y)+.05);if(Math.abs(f-a.y)>.47||Math.abs(f-b.y)>.47)return false;return!this.overlap(mx,Math.max(f,Math.min(a.y,b.y))+.44,mz,.345,1.3)};
    for(let r=0;r<h;r++)for(let c=0;c<w;c++)for(const n of cells[r*w+c]){const N={};for(const[k,i,j]of[['e',1,0],['w',-1,0],['s',0,1],['n',0,-1]]){const m=near(c+i,r+j,n.y);if(m&&ok(n,m)){N[k]=m;n.n.push(m.i,1)}}
      for(const[a,b,i,j]of[['e','s',1,1],['e','n',1,-1],['w','s',-1,1],['w','n',-1,-1]])if(N[a]&&N[b]){const m=near(c+i,r+j,n.y);if(m&&Math.abs(m.y-n.y)<(this.H&&m.h<.05&&n.h<.05?.6:.05)&&ok(n,m))n.n.push(m.i,1.414)}}
    link(this,nodes,cells);
    // keep only the largest connected area so bots never aim for sealed rooftops
    const comp=new Int32Array(nodes.length).fill(-1);let best=0,bc=-1,id=0;for(let i=0;i<nodes.length;i++){if(comp[i]>=0)continue;const q=[i];comp[i]=id;let k=0;while(k<q.length){const n=nodes[q[k++]].n;for(let j=0;j<n.length;j+=2)if(comp[n[j]]<0){comp[n[j]]=id;q.push(n[j])}}if(q.length>best){best=q.length;bc=id}id++}
    const mainUp=nodes.filter(n=>comp[n.i]===bc&&n.h>2.8&&n.h<4.4);this.nav={mainUp,S,w,h,cells,nodes,comp,main:bc,mainList:nodes.filter(n=>comp[n.i]===bc)};
    this.g=new Float32Array(nodes.length);this.from=new Int32Array(nodes.length);this.mark=new Int32Array(nodes.length);this.closed=new Int32Array(nodes.length);this.run=0;return this.nav}
  nodeAt(x,y,z){const N=this.nav,c=Math.floor((x-this.x0)/N.S),r=Math.floor((z-this.z0)/N.S);let b=null,bd=1e9;for(let R=0;R<5&&!b;R++)for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){if(Math.max(Math.abs(i),Math.abs(j))!==R)continue;const C=c+i,Q=r+j;if(C<0||Q<0||C>=N.w||Q>=N.h)continue;for(const n of N.cells[Q*N.w+C]){if(N.comp[n.i]!==N.main)continue;const d=(n.x-x)**2+(n.z-z)**2+((n.y-y)*2)**2;if(d<bd){bd=d;b=n}}}return b}
  path(a,b,avoid){
    const s=this.nodeAt(a.x,a.y,a.z),e=this.nodeAt(b.x,b.y,b.z);if(!s||!e)return null;const N=this.nav.nodes,run=++this.run,H=[],G=this.g;
    const push=(i,f)=>{let k=H.length;H.push([f,i]);while(k){const p=(k-1)>>1;if(H[p][0]<=f)break;H[k]=H[p];k=p;H[k]=[f,i]}},pop=()=>{const t=H[0],l=H.pop();if(H.length){let k=0;for(;;){let c=2*k+1;if(c>=H.length)break;if(c+1<H.length&&H[c+1][0]<H[c][0])c++;if(H[c][0]>=l[0])break;H[k]=H[c];k=c}H[k]=l}return t[1]};
    const hh=n=>Math.hypot(n.x-e.x,n.z-e.z)/this.nav.S+Math.abs(n.y-e.y)*2;G[s.i]=0;this.mark[s.i]=run;this.from[s.i]=-1;push(s.i,hh(s));
    while(H.length){const i=pop();if(this.closed[i]===run)continue;this.closed[i]=run;if(i===e.i){const p=[];let k=i;while(k>=0){p.push(N[k]);k=this.from[k]}return p.reverse()}
      const n=N[i];for(let j=0;j<n.n.length;j+=2){const m=n.n[j];if(this.closed[m]===run)continue;let g=G[i]+n.n[j+1]*(n.n.length<16?1.35:1);if(avoid)g+=avoid(N[m]);if(this.mark[m]!==run||g<G[m]){this.mark[m]=run;G[m]=g;this.from[m]=i;push(m,g+hh(N[m]))}}}
    return null}
}

// which way round a shape was built: inside out, normals against the faces, or open so that its inside can be seen
const FACE0={two:false,flip:false,neg:false},FACE=new WeakMap(),SOLID={BoxGeometry:1,TubeGeometry:1,IcosahedronGeometry:1,PlaneGeometry:1,CircleGeometry:1,RingGeometry:1,ShapeGeometry:1};
function faces(g){if(SOLID[g.type])return FACE0;let r=FACE.get(g);if(r)return r;const p=g.attributes.position.array,q=g.attributes.normal.array,ix=g.index,N=ix?ix.count:p.length/3;r=FACE0;
  if(N<9000){const id=new Map(),K=new Int32Array(p.length/3),E=new Map();let cx=0,cy=0,cz=0;for(let i=0;i<p.length;i+=3){cx+=p[i];cy+=p[i+1];cz+=p[i+2];const k=Math.round(p[i]*4000)+','+Math.round(p[i+1]*4000)+','+Math.round(p[i+2]*4000);let n=id.get(k);if(n===undefined)id.set(k,n=id.size);K[i/3]=n}const M=p.length/3;cx/=M;cy/=M;cz/=M;let vol=0,abs=0,agree=0,flat=[1e9,1e9,1e9,-1e9,-1e9,-1e9];for(let i=0;i<p.length;i++){const a=i%3;flat[a]=Math.min(flat[a],p[i]);flat[a+3]=Math.max(flat[a+3],p[i])}
    for(let i=0;i<N;i+=3){const a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2,A=K[a],B=K[b],C=K[c];if(A===B||B===C||A===C)continue;const e=p[b*3]-p[a*3],f=p[b*3+1]-p[a*3+1],h=p[b*3+2]-p[a*3+2],u=p[c*3]-p[a*3],v=p[c*3+1]-p[a*3+1],w=p[c*3+2]-p[a*3+2],X=f*w-h*v,Y=h*u-e*w,Z=e*v-f*u,d=X*(p[a*3]-cx)+Y*(p[a*3+1]-cy)+Z*(p[a*3+2]-cz);vol+=d;abs+=Math.abs(d);agree+=X*q[a*3]+Y*q[a*3+1]+Z*q[a*3+2]>0?1:-1;for(const[s,t]of[[A,B],[B,C],[C,A]]){const k=s*65536+t;E.set(k,(E.get(k)||0)+1)}}
    let open=0;for(const[k,n]of E){const s=Math.floor(k/65536),t=k%65536;open+=Math.max(0,n-(E.get(t*65536+s)||0))}const thin=Math.min(flat[3]-flat[0],flat[4]-flat[1],flat[5]-flat[2])<1e-4;
    if(!thin){const two=open>2,flip=!two&&vol<0;r={two,flip,neg:agree<0!==flip}}}
  FACE.set(g,r);return r}
function spray(n,size,u0,v0){const p=[],N=[],u=[],ix=[];let s=3;const r=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<n;i++){const y=1-2*(i+.5)/n,a=i*2.39996,c=Math.sqrt(1-y*y),R=.62+.42*r(),d=[c*Math.cos(a),y,c*Math.sin(a)],o=d.map(v=>v*R);const t=[r()-.5,r()-.5,r()-.5],k=(q,w)=>[q[1]*w[2]-q[2]*w[1],q[2]*w[0]-q[0]*w[2],q[0]*w[1]-q[1]*w[0]],nm=q=>{const l=Math.hypot(...q)||1;return q.map(v=>v/l)},f=nm(d.map((v,i)=>v+t[i]*1.3)),A=nm(k(f,[t[1],t[2]+.3,t[0]])),B=k(f,A),z=size*(.75+r()*.5),b=i*4;
    for(const[e,g,U,V]of[[-1,-1,0,0],[1,-1,1,0],[1,1,1,1],[-1,1,0,1]]){p.push(...o.map((v,i)=>v+(A[i]*e+B[i]*g)*z));N.push(...d);u.push(u0+U*.5,v0+V*.5)}ix.push(b,b+1,b+2,b,b+2,b+3)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setIndex(ix);return g}
// a car skinned over cross-sections, front toward -x: arches cut round the wheels, glass set between painted pillars
function carGeo(van){const L=van?5.4:4.5,H=L/2,W=.93,wr=.34,wx=[-L*.32,L*.31],mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
  const lin=(P,x)=>{for(let i=1;i<P.length;i++)if(x<=P[i][0]){const t=(x-P[i-1][0])/(P[i][0]-P[i-1][0]);return mix(P[i-1][1],P[i][1],t*t*(3-2*t)*.6+t*.4)}return P[P.length-1][1]};
  const belt=van?[[-2.7,.72],[-2.45,.98],[-1.75,1.18],[-1.2,1.28],[2.7,1.28]]:[[-2.25,.60],[-2.05,.76],[-1.05,.93],[.9,.96],[1.75,.98],[2.2,.92],[2.25,.80]],roof=van?[[-1.85,1.2],[-1.15,2.12],[-.6,2.24],[2.3,2.26],[2.62,2.16],[2.66,1.2]]:[[-1.12,.93],[-.38,1.36],[.1,1.44],[.7,1.41],[1.62,.97]];
  const B={};const geo=k=>B[k]||(B[k]={p:[],i:[],m:new Map()});
  const vert=(k,q)=>{const g=geo(k),key=q.map(v=>Math.round(v*2000)).join();let i=g.m.get(key);if(i===undefined){i=g.p.length/3;g.p.push(...q);g.m.set(key,i)}return i};const quad=(k,a,b,c,d)=>{const g=geo(k),[A,Bb,C,D]=[a,b,c,d].map(q=>vert(k,q));if(A!==Bb&&Bb!==C&&A!==C)g.i.push(A,Bb,C);if(A!==C&&C!==D&&A!==D)g.i.push(A,C,D)};
  // lower body
  const xs=[];for(let i=0;i<=72;i++)xs.push(-H+L*i/72);
  const ring=x=>{const e=Math.min(1,(x+H)/.55),f=Math.min(1,(H-x)/.40),n=Math.sqrt(Math.max(0,1-(1-e)**2)),m=Math.sqrt(Math.max(0,1-(1-f)**2)),w=W*(.80+.20*n)*(.86+.14*m),y1=lin(belt,x);let y0=.24+.10*(1-n)+.10*(1-m);for(const c of wx){const d=wr+.07;if(Math.abs(x-c)<d)y0=Math.max(y0,wr+Math.sqrt(d*d-(x-c)**2)*.96)}y0=Math.min(y0,y1-.12);const q=[];for(const[a,b]of[[.90,0],[.97,.10],[1,.30],[1.0,.55],[.975,.70],[.985,.76],[.95,.90],[.84,.975],[.5,1.012],[0,1.03]])q.push([x,mix(y0,y1,b),w*a]);return q};
  const R=xs.map(ring);for(let i=0;i<R.length-1;i++)for(let j=0;j<9;j++){const a=R[i][j],b=R[i+1][j],c=R[i+1][j+1],d=R[i][j+1],M=q=>[q[0],q[1],-q[2]];quad('paint',a,b,c,d);quad('paint',M(b),M(a),M(d),M(c))}
  for(const[i,s]of[[0,1],[72,-1]])for(let j=0;j<9;j++){const a=R[i][j],d=R[i][j+1],M=q=>[q[0],q[1],-q[2]];s>0?quad('paint',M(a),a,d,M(d)):quad('paint',a,M(a),M(d),d)}
  // cabin
  const c0=roof[0][0],c1=roof[roof.length-1][0],cx=[];for(let i=0;i<=40;i++)cx.push(c0+(c1-c0)*i/40);const pil=van?[-.95,.10,2.5]:[-.02,.82];const flat=van?[-1.1,2.55]:[-.42,.80];
  const cr=x=>{const yb=lin(belt,x)-.02,y1=Math.max(yb+.004,lin(roof,x)),t=(y1-yb),wb=W*.95,wt=W*(van?.90:.74),q=[];for(const[b,k]of[[0,0],[.12,.10],[.80,.82],[.93,.95],[1,1.08]])q.push([x,yb+t*b,mix(wb,wt,k*Math.min(1,t/(van?.9:.45)))]);q.push([x,y1+t*.025,wt*.55],[x,y1+t*.035,0]);return q};
  const C=cx.map(cr);for(let i=0;i<40;i++){const xm=(cx[i]+cx[i+1])/2;for(let j=0;j<6;j++){const a=C[i][j],b=C[i+1][j],c=C[i+1][j+1],d=C[i][j+1],M=q=>[q[0],q[1],-q[2]];const slope=xm<flat[0]||xm>flat[1],post=pil.some(p=>Math.abs(xm-p)<.05)||van&&xm>.12&&xm<2.62;const k=j===1&&!post?'glass':j>=4&&slope&&!(van&&xm>0)?'glass':'paint';quad(k,a,b,c,d);quad(k,M(b),M(a),M(d),M(c))}}
  const out={};const prim=(k,g)=>{(out[k]=out[k]||[]).push(g.index?g.toNonIndexed():g)},box=(k,x,y,z,a,b,c)=>{const g=new THREE.BoxGeometry(a,b,c);g.translate(x,y,z);prim(k,g)};
  for(const k in B){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(B[k].p,3));g.setIndex(B[k].i);g.computeVertexNormals();g.setAttribute('uv',new THREE.Float32BufferAttribute(B[k].p.flatMap((v,i,a)=>i%3?[]:[a[i]/3,(a[i+1]+a[i+2]*.4)/3]),2));prim(k,g)}
  for(const c of wx)for(const s of[-1,1]){const t=new THREE.TorusGeometry(wr-.09,.092,12,28);t.scale(1,1,1.15);t.translate(c,wr,s*(W-.13));prim('dark',t);const d=new THREE.CylinderGeometry(wr-.12,wr-.12,.10,24).rotateX(Math.PI/2);d.translate(c,wr,s*(W-.12));prim('metal',d);const hb=new THREE.CylinderGeometry(.05,.06,.14,12).rotateX(Math.PI/2);hb.translate(c,wr,s*(W-.10));prim('metal',hb);for(let i=0;i<5;i++){const g=new THREE.CylinderGeometry(.042,.042,.115,10).rotateX(Math.PI/2);const a=i*1.2566;g.translate(c+Math.cos(a)*.135,wr+Math.sin(a)*.135,s*(W-.115));prim('dark',g)}const h=new THREE.CylinderGeometry(wr+.06,wr+.06,.34,20,1).rotateX(Math.PI/2);h.translate(c,wr+.02,s*(W-.32));prim('dark',h)}
  const f=-H,b=H,fy=van?.62:.56;box('dark',0,.27,0,L-.7,.12,1.5);box('dark',f+.03,fy,0,.10,.16,.92);for(let i=0;i<3;i++)box('metal',f-.025,fy-.05+i*.05,0,.03,.014,.88);box('dark',f+.02,.36,0,.12,.12,1.35);box('dark',b-.04,.40,0,.12,.13,1.40);box('front',f-.005,.36,0,.12,.09,.42);box('front',b+.0,van?.78:.58,0,.06,.10,.44);
  for(const s of[-1,1]){const g=new THREE.SphereGeometry(1,14,10);g.scale(.09,.085,.17);g.translate(f+.13,fy+.03,s*.62);prim('front',g);box('back',b-.035,van?1.0:.74,s*(van?.76:.60),.07,van?.34:.12,van?.10:.32);const m=new THREE.SphereGeometry(1,12,8);m.scale(.07,.075,.12);m.translate(van?-1.35:-.72,van?1.42:1.02,s*(W+.06));prim('paint',m);for(const x of van?[-.35,1.2]:[-.18,.70])box('dark',x,van?1.02:.78,s*(W-.004),.16,.028,.03);for(const x of van?[-1.18,.10]:[-.92,-.02,.86])box('dark',x,van?.82:.66,s*(W-.012),.010,van?.80:.50,.03)}
  const join=l=>{const p=[],n=[],u=[];for(const g of l){p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array);if(g.attributes.uv)u.push(...g.attributes.uv.array);else for(let i=0;i<g.attributes.position.count;i++)u.push(0,0)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));return g};
  for(const k in out)out[k]=join(out[k]);return out}
