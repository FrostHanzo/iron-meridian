// Fourteen more maps, one for each stretch of the series: each takes the flow of a well-known map (where the lanes
// run, what the middle is, who looks down on whom) and builds a new place around it. Sizes are real metres.
import * as THREE from 'three';import {smooth} from './clutter.js';
const FY=3.2,PI=Math.PI;
const west=(m,x,zs)=>zs.forEach(z=>m.spawn(x,z,-PI/2)),east=(m,x,zs)=>zs.forEach(z=>m.spawn(x,z,PI/2));
const DAY={sky:[0x2f6fb5,0xbcd4e4],sun:0xfff0d8,si:3.4,dir:[.5,.8,.35],env:.85,fog:[0xc3d3dc,80,460]},T=o=>({...DAY,...o});
const DESERT=o=>T({sky:[0x3f7db8,0xe6d3b0],sun:0xffe2b4,fog:[0xdcc9a6,70,400],back:'mesa',...o});
const cyl=(a,b,h,n=18)=>new THREE.CylinderGeometry(a,b,h,n);
const one={},geo=(k,f)=>one[k]||(one[k]=f());
// a two-floor building; the stairs run along the south wall unless told otherwise
const two=(m,x0,z0,x1,z1,o)=>m.house({x0,z0,x1,z1,f:2,st:[x0+2.1,z1-1.08,'+x'],...o});
// ---- landmarks ----
function heli(m,x,z){ // a big transport helicopter on its belly, nose toward -z
  const c=0x4a4c42,k=0x1c1d1b,g=geo('hb',()=>{const s=new THREE.Shape();s.moveTo(-1.2,.3);s.quadraticCurveTo(-1.45,1.6,-.9,2.3);s.quadraticCurveTo(0,2.75,.9,2.3);s.quadraticCurveTo(1.45,1.6,1.2,.3);s.quadraticCurveTo(0,-.05,-1.2,.3);const q=new THREE.ExtrudeGeometry(s,{depth:6.4,bevelSize:.10,bevelThickness:.45,bevelSegments:3,curveSegments:8});q.translate(0,0,-3.2);return q});
  m.G(g,'paint',c,x,0,z,.10,1,1,1,0,.09);m.G(new THREE.SphereGeometry(1.22,20,14),'paint',c,x-.36,1.15,z-3.5,.1,1,.88,1.25);m.G(new THREE.SphereGeometry(1.06,18,12),'plain',0x15191b,x-.40,1.42,z-3.75,.1,1,.72,1.12);
  m.G(cyl(.22,.95,5.6,14),'paint',c,x+.8,1.75,z+6.1,.16,1,1,1,PI/2+.05);m.G(new THREE.BoxGeometry(.16,2.3,1.3),'paint',c,x+1.3,2.9,z+8.7,.16,1,1,1,-.42);m.G(cyl(.42,.55,.8),'plain',k,x,2.95,z-.4);
  for(let i=0;i<5;i++)m.G(new THREE.BoxGeometry(.34,.05,6.2).translate(0,0,3.3),'plain',0x24262a,x,3.35-(i%2)*.10,z-.4,i*1.257+.35,1,1,1,.05+(i%3)*.09);
  for(const s of[-1,1]){m.G(new THREE.BoxGeometry(.05,1.5,1.7),'plain',k,x+s*1.32,1.35,z+.4,.1);m.G(cyl(.34,.34,.22),'plain',k,x+s*1.45,.34,z-1.9,0,1,1,1,0,PI/2);m.G(cyl(.42,.5,2.4),'paint',0x3a3c36,x+s*1.05,2.5,z+.6,.1,1,1,1,PI/2)}
  m.col(x-1.5,0,z-4.8,x+1.2,2.5,z-1.2,'metal',0);m.col(x-1.25,0,z-1.2,x+1.45,2.6,z+3.7,'metal',0);m.col(x-.1,.6,z+3.7,x+1.6,2.5,z+9,'metal',0);
  const a=m.w,R=()=>a.rnd();for(let i=0;i<26;i++){const t=R()*6.28,d=2+R()*3.4;m.G(new THREE.BoxGeometry(.2+R()*.6,.03,.15+R()*.5),'plain',R()<.5?c:k,x+Math.cos(t)*d,.03+R()*.05,z+Math.sin(t)*d*1.3,R()*6,1,1,1,R()*.3,R()*.3)}}
function deck(m,x0,z0,x1,z1,y,mat='metal',c=0x9aa0a2,t=.2){m.B(x0,y-t,z0,x1,y,z1,mat,c)}
function rails(m,x0,z0,x1,z1,y,skip=''){if(!skip.includes('n'))m.railing(x0,z0,x1,z0,y);if(!skip.includes('s'))m.railing(x0,z1,x1,z1,y);if(!skip.includes('w'))m.railing(x0,z0,x0,z1,y);if(!skip.includes('e'))m.railing(x1,z0,x1,z1,y)}
function legs(m,x0,z0,x1,z1,y,mat='steel',c=0x7a5a48,r=.16){for(const x of[x0+r,x1-r])for(const z of[z0+r,z1-r])m.B(x-r,0,z-r,x+r,y-.2,z+r,mat,c)}
function silo(m,x,z,r,h,c=0xc4c0b4){m.G(cyl(r,r,h,30),'concrete',c,x,h/2,z);m.G(new THREE.ConeGeometry(r*1.04,r*.7,30),'metal',0xa8a8a0,x,h+r*.35,z);for(let y=1.2;y<h;y+=1.9)m.G(new THREE.TorusGeometry(r+.01,.045,6,34).rotateX(PI/2),'plain',0x8a867c,x,y,z);const q=r*.72;m.col(x-q,0,z-q,x+q,h,z+q,'concrete');m.col(x-r*.96,0,z-r*.36,x+r*.96,h,z+r*.36,'concrete');m.col(x-r*.36,0,z-r*.96,x+r*.36,h,z+r*.96,'concrete')}
function pillar(m,x,z,h,r=.42,mat='stone',c=0xe8d8b8,cap=1){m.G(cyl(r*.88,r,h,20),mat,c,x,h/2,z);m.B(x-r*1.3,0,z-r*1.3,x+r*1.3,.34,z+r*1.3,mat,c);if(cap)m.V(x-r*1.3,h-.22,z-r*1.3,x+r*1.3,h+.06,z+r*1.3,mat,c);m.col(x-r*.85,0,z-r*.85,x+r*.85,h,z+r*.85,mat)}
function rock(m,x,z,r,h,c=0xa89478,mat='concrete'){const g=geo('rk'+((x*7+z*3|0)&3),()=>{const g=new THREE.IcosahedronGeometry(1,4),p=g.attributes.position,k=(x*7+z*3|0)&3;for(let i=0;i<p.count;i++){const X=p.getX(i),Y=p.getY(i),Z=p.getZ(i),n=.84+.16*Math.sin(X*2.6+k*2+Y)*Math.cos(Z*2.3+k)+.06*Math.sin(X*7+k)*Math.sin(Y*6+Z*5)+.03*Math.sin(X*15+Z*13);p.setXYZ(i,X*n,Y*n,Z*n)}return smooth(g)});
  const snow=mat==='snow';m.G(g,snow?'stone':mat,snow?0x9aa2a8:c,x,h*.30,z,x+z,r,h*.74,r);if(snow)m.G(g,'snow',0xffffff,x,h*.62,z,x-z,r*.8,h*.42,r*.8);const q=r*.66;m.col(x-q,0,z-q,x+q,h*.86,z+q,'stone');m.col(x-r*.86,0,z-r*.34,x+r*.86,h*.7,z+r*.34,'stone');m.col(x-r*.34,0,z-r*.86,x+r*.34,h*.7,z+r*.86,'stone')}
// a wall of sandbags or snow with a gap, waist to head high, for trenches
function berm(m,ax,c,a,b,h=1.25,mat='snow',tint=0xffffff){const w=.62;ax==='x'?m.B(a,0,c-w,b,h,c+w,mat,tint):m.B(c-w,0,a,c+w,h,b,mat,tint);const n=Math.round((b-a)/1.5),g=geo('bm',()=>new THREE.SphereGeometry(1,14,10));for(let i=0;i<=n;i++){const q=a+(b-a)*i/n;m.G(g,mat,tint,ax==='x'?q:c,h*.86,ax==='x'?c:q,i,ax==='x'?1.0:.92,.32,ax==='x'?.92:1.0)}}
function tent(m,x,z,ax,c=0x5c6448,L=6){const W=2.1,g=geo('tn'+L,()=>{const s=new THREE.Shape();s.moveTo(-2.3,0);s.lineTo(-2.0,1.5);s.lineTo(0,2.75);s.lineTo(2.0,1.5);s.lineTo(2.3,0);s.lineTo(2.22,0);s.lineTo(1.93,1.46);s.lineTo(0,2.66);s.lineTo(-1.93,1.46);s.lineTo(-2.22,0);const q=new THREE.ExtrudeGeometry(s,{depth:L,bevelEnabled:false});q.translate(0,0,-L/2);q.scale(1,1.12,1);q.computeVertexNormals();return q});m.G(g,'stucco',c,x,0,z,ax==='x'?PI/2:0);
  for(const s of[-1,1])ax==='x'?m.col(x-L/2,0,z+s*W-.12,x+L/2,1.6,z+s*W+.12,'cloth',3):m.col(x+s*W-.12,0,z-L/2,x+s*W+.12,1.6,z+L/2,'cloth',3);for(const t of[-1,1]){const X=ax==='x'?x+t*L/2*.94:x,Z=ax==='x'?z:z+t*L/2*.94;m.G(cyl(.05,.05,2.7,8),'wood',0x8a6c48,X,1.35,Z);m.col(X-.06,0,Z-.06,X+.06,2.7,Z+.06,'wood',1)}}
function arch(m,x,z,ax,w=3.2,h=3.4,t=.9,mat='stone',c=0xe8cfa0){const g=geo(`ar${w},${h},${t}`,()=>{const s=new THREE.Shape(),W=w/2+.8,H=h+1.1;s.moveTo(-W,0);s.lineTo(-W,H);s.lineTo(W,H);s.lineTo(W,0);s.lineTo(w/2,0);s.lineTo(w/2,h-w/2);s.absarc(0,h-w/2,w/2,0,PI,false);s.lineTo(-w/2,0);const q=new THREE.ExtrudeGeometry(s,{depth:t,bevelSize:.04,bevelThickness:.04,bevelSegments:1,curveSegments:12});q.translate(0,0,-t/2);const p=q.attributes.position,u=q.attributes.uv,n=q.attributes.normal;for(let i=0;i<p.count;i++)u.setXY(i,(Math.abs(n.getX(i))>.6?p.getZ(i):p.getX(i))/2.4,(Math.abs(n.getY(i))>.6?p.getZ(i):p.getY(i))/2.4);return q});m.G(g,mat,c,x,0,z,ax==='x'?0:PI/2);
  const W=w/2+.8;for(const s of[-1,1]){const a=s*w/2,b=s*W,l=Math.min(a,b),r=Math.max(a,b);ax==='x'?m.col(x+l,0,z-t/2,x+r,h+1.1,z+t/2,mat):m.col(x-t/2,0,z+l,x+t/2,h+1.1,z+r,mat)}ax==='x'?m.col(x-W,h-.3,z-t/2,x+W,h+1.1,z+t/2,mat):m.col(x-t/2,h-.3,z-W,x+t/2,h+1.1,z+W,mat)}
function target(m,x,z,ry=0){m.G(new THREE.BoxGeometry(.5,.95,.04),'plain',0xd8c8a0,x,1.25,z,ry);m.G(new THREE.SphereGeometry(.17,12,8),'plain',0xd8c8a0,x,1.86,z,ry,1,1.15,.2);m.G(new THREE.RingGeometry(.08,.14,20),'plain',0xa83226,x+Math.sin(ry)*.03,1.35,z+Math.cos(ry)*.03,ry);m.G(cyl(.03,.03,.9,6),'wood',0x8a6c48,x,.45,z)}
function armor(m,x,z,ry,c=0x6a6448){const L=ry%2?[1.7,3.3]:[3.3,1.7],f=ry*PI/2,b=(w,h,d,X,Y,Z,col=c)=>{const p=ry%2?[Z,-X]:[X,Z];m.G(new THREE.BoxGeometry(w,h,d),'paint',col,x+p[0],Y,z+p[1],f)};b(6.4,.75,3.1,0,1.15,0);b(5.2,.35,2.9,-.2,1.65,0);b(5.7,.6,2.3,0,.68,0,0x3a3a30);for(const s of[-1,1]){b(6.6,.95,.55,0,.50,s*1.42,0x24251f);for(let i=0;i<6;i++){const X=-2.6+i*1.04,p=ry%2?[s*1.45,-X]:[X,s*1.45];m.G(cyl(.42,.42,.62,16),'plain',0x2c2d27,x+p[0],.46,z+p[1],f,1,1,1,PI/2)}}b(2.6,.8,2.1,-.3,2.15,0);b(1.2,.55,1.6,1.2,2.1,0);{const p=ry%2?[0,-3.6]:[3.6,0];m.G(cyl(.09,.12,4.2,12),'paint',c,x+p[0],2.2,z+p[1],f,1,1,1,0,PI/2+.05)}m.G(cyl(.35,.4,.3,16),'paint',c,x-(ry%2?0:.8),2.7,z+(ry%2?.8:0));
  m.col(x-L[0],0,z-L[1],x+L[0],1.75,z+L[1],'metal',0);ry%2?m.col(x-1.1,1.75,z-1.9,x+1.1,2.6,z+1.7,'metal',0):m.col(x-1.7,1.75,z-1.1,x+1.9,2.6,z+1.1,'metal',0)}

export{west,east,DAY,T,DESERT,cyl,geo,two,heli,deck,rails,legs,silo,pillar,rock,berm,tent,arch,target,armor,FY};
export const MORE=[
// ---- a downed helicopter in a small desert town
{id:'mayday',roofs:{n:.15,mat:'roof',tint:0xe0c8a8,pitch:.4},wing:14,place:'Tozeur, Tunisia',name:'Mayday',size:'Medium',blurb:'A helicopter is down in the town square. A three-floor tower watches the wreck, and alleys run round every side.',
 theme:DESERT({fog:[0xd4c4a8,50,330],dir:[.55,.62,.4]}),bounds:[-52,-32,52,32],kit:'mound dock ruin hesco wreck jars pallets drums dumpster lowwall shrub cart',green:'dry',wear:1,
 build(m){const A=0xe0c89c,B=0xd4b488,C=0xecdcbc,t=0x5a6a6a;m.ground('dirt',0xf0dcb8);m.perimeter('plaster',4.4,0xdcc498);m.patch(-14,-10,12,9,'cobble',0xe8d8bc);m.patch(-51.9,-6,-14,-1,'asphalt',0xd8ccb4);m.patch(12,9.5,51.9,15,'asphalt',0xd8ccb4);
  heli(m,-5.5,-3.5);
  // the tower
  m.house({x0:2.5,z0:-22,x1:14.5,z1:-10,f:3,c:C,trim:t,flat:1,st:[4.8,-20.9,'+x'],w:'d-12.4',s:'d11.8 w7',e:'d-13',w1:'W-13.5',s1:'W5.4 w11.6',e1:'w-13',n1:'',w2:'W-13.5',s2:'W5.6 W11',e2:'W-14',n2:'w12.8'});m.crate(11.6,-12.6,1.05);
  m.house({x0:-19,z0:-29,x1:-7,z1:-19.5,c:A,trim:t,s:'d-16 W-11',e:'d-24',w:'w-24'});m.house({x0:-33,z0:-17,x1:-22,z1:-8,c:B,trim:0x7a4a34,e:'d-12.5',s:'d-29.5 w-25',w:'w-13'});
  // south arcade
  two(m,-9,12.5,7.5,22.5,{c:C,trim:t,n:'d-6 W0 d5',w:'d15.6',e:'d16',s:'',n1:'W-5 W3.6',w1:'w15',e1:'w16',p:[['z',1.4,12.8,18.4,'d15.4']]});deck(m,-9,9.6,7.5,12.5,FY,'plaster',C);rails(m,-9,9.6,7.5,12.5,FY,'s');for(const x of[-8.6,-4.6,-.7,3.2,7.1])m.B(x-.24,0,9.7,x+.24,3,10.2,'plaster',C);m.wall('x',12.6,-3.2,-1.2,FY,FY+2.3,.1,'wood',0x8a6a48,[],null);
  m.house({x0:-29,z0:7,x1:-16,z1:15.5,c:A,trim:0x3a6a78,n:'d-26 w-20',e:'d11.6',s:'d-19',w:'w11',p:[['z',-22.6,7.3,12.6,'']]});m.house({x0:-44,z0:19,x1:-28,z1:28.5,c:B,trim:t,n:'d-31 W-37',e:'d24',w:'d25'});
  two(m,19,-7,31.5,3.4,{c:B,trim:0x3a6a78,n:'d28.5 w22',w:'d-3.6',s:'',e:'d-2.4',n1:'W25',w1:'W-2.6',e1:'w-4'});m.house({x0:21,z0:-27,x1:33.5,z1:-17,c:C,trim:t,s:'d24 W30',w:'d-22',e:'d-20'});m.house({x0:39,z0:-13,x1:47.5,z1:-3,c:A,trim:0x7a4a34,w:'d-6.6',s:'d43',n:'w42'});
  m.house({x0:17,z0:18.5,x1:30,z1:28,c:C,trim:0x7a4a34,n:'d20 W26',w:'d24',e:'d22'});
  m.wall('z',35.8,-1,8,0,2.5,.3,'plaster',A,[[2.8,4.8,0,2.3]],null);m.wall('x',-14.2,-21,-13.4,0,2.4,.3,'plaster',B);m.wall('x',17.6,-41,-34,0,2.4,.3,'plaster',A);m.wall('z',11.6,17.6,24,0,2.4,.3,'plaster',B);m.wall('z',-14.6,19,26,0,2.3,.3,'plaster',B);
  m.car(-15.5,3.2,1,0x3a5a6a);m.car(3.4,3.8,0,0xb8a880);m.car(13.2,5.8,1,0x2a2c2c,1);m.car(-24,-24.6,0,0x7a2f24);m.truck(38,12.2,0,0x6a6a5a,0xb0a484);m.car(-40,-3.4,0,0xc8b48a);m.stall(-13.6,16.8,'z',0xb84a2f,0xf0e0c0);m.stall(15.2,-13.6,'z',0x2f6a7a,0xf0e0c0);m.barrel(1.6,-9.4,0x8a3b26);m.crate(15.6,-20.8,1.2);m.palm(-37,8,6.6);m.palm(34,-13.6,6.4);m.palm(9.6,27,6);m.pole(-12.6,-9.6,5.4);m.pole(16,11.2,5.4);
  west(m,-49.5,[-26,-17,-9,1,9,16,25]);east(m,49.5,[-25,-17,0,6,17,22,28]);m.spawn(-24,29,0);m.spawn(8,-29,PI);m.zone(-2,4.6);m.zone(8.5,-13);m.zone(0,19);m.zone(25,-2);m.zone(-23,11)}},

// ---- a hill castle: keep on one side, tea house on the other, a pond between
{id:'kumo',nogreen:[[-7.6,-21,7.6,22]],roofs:{n:1,hip:1,mat:'roof',tint:0x5a6068,pitch:.5},wing:14,place:'Kumamoto, Japan',name:'Kumo Castle',size:'Medium',blurb:'An old hill castle in blossom season. The keep looks down on the garden, and one small bridge splits the map.',leaf:[0xf0a8c0,0xf8c4d4,0xe890ac],
 theme:T({sky:[0x5a86b0,0xe8dcd4],sun:0xffe8d0,si:3.2,dir:[-.5,.7,.35],back:'hills',fog:[0xd8d0cc,60,380],env:.95}),bounds:[-48,-32,48,32],kit:'mound planter lowwall jars ammo rocks bags shrub logs shrub',green:'lush',
 build(m){const W=0xf4eee0,D=0x3a2a20,rf={rm:'roof',rc:0x5a6068,hip:1,pitch:.55},J={mat:'stucco',c:W,trim:D,fm:'wood',ft:0xb89468,bare:1};m.ground('grass');m.perimeter('stone',3.6,0xd8d0c0);m.patch(-46,-3,-8,2,'paving',0xe0d8c8);m.patch(9,-2,46,3,'paving',0xe0d8c8);m.patch(-34,-24,-10,-6,'dirt',0xe8d8c0);
  // the keep, on a stone foot
  two(m,-38,-26,-19,-12.5,{...J,gable:'x',...rf,n:'',s:'W-33 d-22.6',st:[-33,-24.9,'+x'],e:'o-19',w:'d-15',s1:'W-33 W-24.5',e1:'W-19',w1:'w-19',p:[['z',-28.6,-22.6,-12.8,'d-16']]});m.slab(-38,-12.5,-19,-10.4,3.2,.18,'wood',0x7a5a40);m.railing(-38,-10.4,-19,-10.4,3.2);m.railing(-38,-12.5,-38,-10.4,3.2);m.railing(-19,-12.5,-19,-10.4,3.2);m.wall('x',-12.5,-29.9,-28.1,3.2,5.5,.32,'wood',D,[[-29.9,-28.1,3.2,5.5]],null);
  for(const x of[-37.7,-31.6,-25.4,-19.3])m.B(x-.14,0,-10.7,x+.14,3.02,-10.45,'wood',D);
  // training hall in the west garden, gallery along its side
  two(m,-33,11,-19.5,22,{...J,gable:'x',...rf,n:'o-28.6 w-22',e:'d14',w:'d18',s:'',n1:'W-26.6',e1:'W15.6',w1:'w14'});
  // tea house and long hall to the east
  m.house({x0:17,z0:-25,x1:30,z1:-14,...J,gable:'x',...rf,s:'o21 w27.6',w:'d-20',e:'d-17',n:'w25',p:[['z',24.4,-24.7,-18.6,'']]});
  two(m,19,9.5,37,19.5,{...J,gable:'x',...rf,n:'d22 W30',w:'d12.4',e:'d13',s:'',n1:'W24 W32',w1:'W14',p:[['z',28.4,9.8,17,'d12.6']]});m.slab(19,7.4,37,9.5,3.2,.18,'wood',0x7a5a40);m.railing(19,7.4,37,7.4,3.2);m.railing(19,7.4,19,9.5,3.2);m.railing(37,7.4,37,9.5,3.2);for(const x of[19.2,25,31,36.8])m.B(x-.14,0,7.45,x+.14,3.02,7.7,'wood',D);
  m.house({x0:37,z0:-16,x1:44.5,z1:-7,...J,gable:'z',...rf,w:'d-11.4',s:'d41',n:'w41'});m.house({x0:-46,z0:3,x1:-39,z1:12,...J,gable:'z',...rf,e:'d7.4',n:'d-42.6',s:'w-42'});
  // pond and bridge
  m.V(-6.4,.012,-20,6.8,.05,-5.4,'water');m.V(-5.6,.012,4.8,6.2,.05,21,'water');for(const[z0,z1]of[[-20.4,-5],[4.4,21.4]])for(const s of[-6.8,6.9])for(let z=z0;z<z1;z+=2.7)m.B(s-.28,0,z,s+.28,.42,Math.min(z1,z+2.1),'stone',0xc8c0b0);
  for(let i=0;i<4;i++)m.B(-7.6+i*.42,0,-2.4,7.6-i*.42,.2*(i+1),1.8,'wood',0xa83a2c);for(const z of[-2.3,1.7])for(let x=-6;x<=6;x+=2)m.B(x-.08,.8,z-.08,x+.08,1.75,z+.08,'wood',0x8a2a20);for(const z of[-2.3,1.7])m.B(-6,1.6,z-.06,6,1.74,z+.06,'wood',0x8a2a20,1);
  // gates, garden walls, lanterns
  for(const x of[-14.5,13.5]){m.B(x-.28,0,-4.4,x+.28,4,-3.8,'wood',0xa83a2c);m.B(x-.28,0,3,x+.28,4,3.6,'wood',0xa83a2c);m.V(x-.3,3.4,-4.6,x+.3,3.75,3.8,'wood',0xa83a2c);m.V(x-.45,4,-5.2,x+.45,4.35,4.4,'wood',0x2a2220)}
  const gw=(ax,c,a,b)=>{m.wall(ax,c,a,b,0,2.1,.4,'stucco',W);ax==='x'?m.V(a-.1,2.1,c-.5,b+.1,2.3,c+.5,'roof',0x5a6068):m.V(c-.5,2.1,a-.1,c+.5,2.3,b+.1,'roof',0x5a6068)};gw('z',-14.5,6,14.6);gw('x',-6.6,-17,-9.6);gw('z',12.6,-15.4,-7.6);gw('x',24,-14,-8);gw('x',5,29,35);gw('x',-28,8,14);gw('z',-41,-12,-6.6);gw('z',41.4,8,15);
  const lan=(x,z)=>{m.B(x-.3,0,z-.3,x+.3,.3,z+.3,'stone');m.B(x-.14,.3,z-.14,x+.14,1.1,z+.14,'stone');m.V(x-.26,1.1,z-.26,x+.26,1.5,z+.26,'emit',0xffd090);m.V(x-.45,1.5,z-.45,x+.45,1.68,z+.45,'stone');m.lamp(x,1.6,z,0xffc880,1.6,false)};lan(-9.4,3.6);lan(9.6,-3.8);lan(-16.6,-9.4);lan(16,6.8);lan(-35,8.6);lan(34,-20);
  for(const[x,z,h]of[[-11.8,-24,6.4],[-10.6,10.6,5.6],[10.6,-9.6,6],[13.6,14.6,6.4],[-37,18,6],[33.6,-27,6.4],[-43.6,-24,6.6],[42.4,24,6],[14.4,-28,5.6],[-25,27.4,5.8]])m.tree(x,z,h);
  rock(m,-3.8,-27,2.2,2.2);rock(m,4.4,27,2.4,2.4);rock(m,33.6,-9.6,1.8,1.7);rock(m,-14,18.6,1.6,1.4);m.sandbags(-22,-6,'x',3.4);m.sandbags(22.6,3.8,'x',3);m.crate(-42,-19,1.1);m.crate(40,19,1.1);
  west(m,-45.6,[-27,-19,-9,-1,16,23,28]);east(m,45.6,[-27,-20,-3,3,12,21,28]);m.spawn(-22,28.6,0);m.spawn(23,-29,PI);m.zone(0,-.3,.8,4);m.zone(-28,-18.4);m.zone(23.4,-18.6);m.zone(27,12.6);m.zone(-26,15)}},

// ---- one tall tower in an oil yard, and nothing else
{id:'drywell',place:'Kyzylkum Desert, Uzbekistan',name:'Dry Well',size:'Small',blurb:'An oil yard in a sandstorm, built round one tower. Climb it and everyone can see you.',
 theme:DESERT({sky:[0x9a8a6a,0xe0c08a],sun:0xffd49a,si:3,fog:[0xd8b884,26,170],dir:[-.5,.6,.45]}),bounds:[-28,-28,28,28],kit:'dock pipes drums pallets gen tyres spool ibc shrub',green:'dry',gap:4.2,
 build(m){const o=0x8a4a30,s=0x9a8a74;m.ground('sand',0xf4d8a8);m.perimeter('metal',4,0xb09070);m.patch(-10,-10,10,10,'concrete',0xd8c4a0);
  // tower: two decks and a crow's nest
  legs(m,-5,-5,5,5,FY,'steel',o,.2);deck(m,-5,-5,5,5,FY,'metal',s);rails(m,-5,-5,5,5,FY,'nswe');m.railing(-5,-5,5,-5,FY);m.railing(5,-5,5,2.8,FY);m.railing(-5,-2.8,-5,5,FY);m.railing(-5,5,5,5,FY);
  m.stairs(-9.75,-3.9,'+x',0,FY,1.7,'metal',s);m.stairs(9.75,3.9,'-x',0,FY,1.7,'metal',s);
  for(const[x,z]of[[-1.9,-1.9],[1.9,-1.9],[-1.9,1.9],[1.9,1.9]])m.B(x-.14,0,z-.14,x+.14,9.6,z+.14,'steel',o);deck(m,-2.3,-2.3,2.3,2.3,6.4,'metal',s);m.stairs(-3.55,3.6,'+x',FY,3.2,1.2,'metal',s);deck(m,1.2,2.3,2.4,4.2,6.4,'metal',s);m.railing(-2.3,-2.3,2.3,-2.3,6.4);m.railing(-2.3,-2.3,-2.3,2.3,6.4);m.railing(2.3,-2.3,2.3,2.3,6.4);m.railing(-2.3,2.3,1.2,2.3,6.4);m.V(-2.6,9.6,-2.6,2.6,9.8,2.6,'metal',o);
  m.B(-1.2,0,-1.2,1.2,1.5,1.2,'paint',0xb8963a);m.G(cyl(.5,.5,9,16),'paint',0xb8b0a0,0,5,0);m.col(-.5,1.5,-.5,.5,9,.5,'metal');m.crate(3.6,-3.6,1.05,FY);m.B(-4.6,FY,.6,-3.6,FY+1,2,'paint',0x6a6a5a);
  // long pipes you can duck behind
  for(const[z,c]of[[-14.2,0xa89878],[13.8,0x8a6a4a]]){m.G(cyl(.55,.55,17,20),'paint',c,z<0?6:-6,.62,z,0,1,1,1,0,PI/2);m.col((z<0?6:-6)-8.5,0,z-.5,(z<0?6:-6)+8.5,1.17,z+.5,'metal');for(const k of[-6,0,6])m.B((z<0?6:-6)+k-.25,0,z-.7,(z<0?6:-6)+k+.25,.5,z+.7,'concrete')}
  m.container(-17,-15,'x',0,0x3f6076);m.container(-17.6,-15.2,'x',2.6,0x8f4a34);m.container(-20.4,-6.6,'z',0,0x8f4a34,true);m.container(17,15.4,'x',0,0x8f3a2a);m.container(20.6,7,'z',0,0x3f6076,true);m.container(18,-20.4,'x',0,0x6a6a4a);
  m.house({x0:12.5,z0:-13,x1:23.5,z1:-4.6,mat:'metal',c:0xa89a84,trim:0x5a4a3a,fm:'concrete',w:'o-9',s:'d21',n:'w17',e:'d-7.6',bare:1});m.B(17,0,-11.4,19.6,1,-10.4,'metal',0x7a6a5a,1);
  m.house({x0:-23.5,z0:5.6,x1:-13,z1:13.4,mat:'metal',c:0x8a8f88,trim:0x5a4a3a,fm:'concrete',e:'d9.4',n:'d-21',s:'W-18',w:'',bare:1});
  m.tank(-7.6,21,2.1,4.4,0xc8b898);m.tank(-2.6,22,1.8,3.8,0xc8b898);m.tank(8,-22.4,2,4,0xc8b898);m.truck(4.6,20.4,0,0x7a5a3a,0x9a8a6a);m.truck(-6.4,-20.4,0,0x6a6a5a,0x8a7a5a);m.barrel(-9.4,7,0x8a3b26);m.barrel(-8.8,7.8,0xa88b2c);m.barrel(9,-7.6,0x8a3b26);m.crate(11,8.8,1.2);m.crate(-11.4,-9.4,1.2);m.crate(-12.4,-9.8,1);
  for(const q of[[24.4,-24.6],[-25,24.6]]){const[x,z]=q;m.B(x-1.5,0,z-1.5,x+1.5,1.1,z+1.5,'concrete');}
  west(m,-26,[-22,-12,-1,3,17,22]);east(m,26,[-15,-2,2,12,20,24]);m.spawn(0,-25.6,PI);m.spawn(12,25.6,0);m.zone(3.4,3.4,0,4.6);m.zone(-17,-10.6);m.zone(18,-8.8);m.zone(17,11.6);m.zone(-10,16.8)}},

// ---- an army training range in the hills
{id:'proving',place:'Fort Ridley, Virginia',name:'Proving Ground',size:'Small',blurb:'A muddy training range. Plywood houses, a tin shed with an upper floor, and a lookout tower over the middle.',
 theme:T({back:'hills',sky:[0x4a7eb0,0xd6dcd4],fog:[0xc4ccc0,60,340],dir:[.45,.7,-.45]}),bounds:[-40,-28,40,28],kit:'mound dock tyres logs hesco pallets bags ammo spool shrub ruin',green:'lush',gap:4.2,
 build(m){const P=0xd8b888,T1={mat:'wood',c:P,trim:0x8a6a48,fm:'wood',ft:0xc8a478,bare:1};m.ground('dirt',0xe8d4b4);m.perimeter('wood',3.8,0xc0a078);m.patch(-39.9,-27.9,-22,27.9,'grass');m.patch(24,-27.9,39.9,27.9,'grass');
  // lookout
  legs(m,-2.2,-2.6,2.2,1.8,FY,'wood',0x9a7a54,.15);deck(m,-2.2,-2.6,2.2,1.8,FY,'wood',P);m.stairs(-7,-1.8,'+x',0,FY,1.3,'wood',P);m.B(-2.2,FY,-2.6,2.2,FY+1,-2.45,'wood',P,1);m.B(2.05,FY,-2.6,2.2,FY+1,1.8,'wood',P,1);m.B(-2.2,FY,1.65,2.2,FY+1,1.8,'wood',P,1);m.B(-2.2,FY,-1,-2.05,FY+1,1.8,'wood',P,1);for(const x of[-2.1,2.1])for(const z of[-2.5,1.7])m.B(x-.09,FY,z-.09,x+.09,5.6,z+.09,'wood',0x9a7a54);m.V(-2.7,5.6,-3.1,2.7,5.75,2.3,'metal',0x9a8a78);m.sandbags(3.6,2.6,'x',2.6);m.sandbags(-3.8,3.8,'x',2.6);
  // tin shed, upper floor over the middle
  two(m,11,-18,23.5,-8.4,{mat:'metal',c:0xa8a498,trim:0x5a4a3a,fm:'concrete',bare:1,gable:'x',rm:'metal',rc:0xa89888,pitch:.36,w:'d-14.6 w-11',s:'',n:'d20.6 w14',e:'d-11',w1:'W-13.5',s1:'W18.6',n1:'w15',e1:'d-13'});m.slab(23.5,-15.2,26.4,-10.6,3.2,.18,'wood',P);m.railing(26.4,-15.2,26.4,-10.6,3.2);m.railing(23.5,-15.2,26.4,-15.2,3.2);m.stairs(24.95,-5.8,'-z',0,FY,1.4,'wood',P);m.railing(23.6,-10.6,24.2,-10.6,3.2);m.railing(25.7,-10.6,26.4,-10.6,3.2);
  // plywood house
  two(m,-24,6.4,-11,16.6,{...T1,n:'d-21 W-15.4',e:'d9.4',w:'d9',s:'',n1:'W-19 w-13.6',e1:'W10',w1:'W10.4',noroof:0,p:[['z',-17.4,6.7,13.4,'d10.6']]});
  m.house({x0:7.4,z0:7.4,x1:17,z1:15.4,...T1,noroof:1,n:'d10 w14',w:'o11.6',s:'d14.4',e:'w11',p:[['x',11.6,11.4,16.8,'']]});m.house({x0:-20,z0:-20,x1:-9,z1:-12,mat:'siding',c:0xd8d8cc,trim:0x4a5a50,fm:'tile',bare:1,s:'d-17 W-12.6',e:'d-17.6',w:'w-16'});// trailer
  m.house({x0:26,z0:7.6,x1:36,z1:15,mat:'concrete',c:0xb8b4a4,trim:0x4a4a40,fm:'concrete',bare:1,w:'d11',n:'w31',s:'d33.4',e:'w11'});
  // the range itself: benches and targets down the west side
  for(let i=0;i<5;i++){target(m,-37,-20+i*4.4,PI/2);target(m,-34.6,-18+i*4.4,PI/2)}for(let i=0;i<4;i++)m.B(-29,0,-20.5+i*5,-28.1,1.02,-17.5+i*5,'wood',0xa88a60,1);m.awning(-30.4,-21,-26.8,-2.4,2.7,0x5c6448,0x5c6448);
  // tyre maze in the south, walls to weave round
  m.wall('z',-5,8,14.4,0,2.3,.16,'wood',P,[],null,1);m.wall('x',19.4,-8,-1,0,2.3,.16,'wood',P,[],null,1);m.wall('z',2.4,17,23.4,0,2.3,.16,'wood',P,[],null,1);m.wall('x',-7.6,-13.6,-7.4,0,2.2,.16,'wood',P,[],null,1);m.wall('z',7.6,-6.4,-.6,0,2.2,.16,'wood',P,[],null,1);m.wall('x',3.4,12,19,0,2.3,.16,'wood',P,[[15,17,0,2.2]],null,1);
  target(m,-6.6,13,.4);target(m,0,16.6,-.3);target(m,9.4,-4.6,PI/2);target(m,-10,1.4,0);target(m,19.6,1.4,-.6);
  m.container(-1.6,-15.6,'x',0,0x5d6b3e,true);m.truck(3.6,-22.6,0,0x55603f,0x6a6a52);m.car(27,-22,1,0x5c6444,1);m.crate(5.4,-11,1.2);m.crate(6.4,-12,1.1);m.crate(-26.4,20.4,1.2);m.barrel(9.8,-10,0x5d6b3e);
  for(const[x,z]of[[-30,14],[-34,20.4],[32,-14],[35.6,-4],[30.6,22],[-27,-25],[-36.6,6]])m.tree(x,z,6.4,(x+z)%2?'pine':'round');rock(m,34.6,-20,2,1.9);rock(m,-32.6,9.4,1.7,1.5);
  west(m,-37.6,[-24,2,11,16.4,24]);west(m,-25,[-24.4,1.6]);east(m,37.6,[-25,-11,0,4,19,24.6]);m.spawn(26,25,0);m.spawn(-9,25.4,0);m.spawn(12,-25.4,PI);m.zone(0,-.4);m.zone(17,-13.6);m.zone(-18,11);m.zone(12,11);m.zone(-14.6,-16)}},

// ---- radar dome on a desert outpost
{id:'radome',place:'Rub al Khali, Oman',name:'Radome',size:'Small',blurb:'A tiny radar outpost. One white dome, one bunker, one office, and no way to cross without being seen.',
 theme:DESERT({sky:[0x4a88c0,0xeadcb8],dir:[.6,.62,-.35]}),bounds:[-38,-28,38,28],kit:'mound hesco drums gen ammo pallets bags tyres shrub wreck',green:'dry',gap:4.1,razor:1,
 build(m){const c=0xd8ccb0,t=0x5a5a4a;m.ground('sand',0xf0dcb4);m.perimeter('concrete',3.6,0xd4c4a0);m.patch(-37.9,-3,37.9,3.6,'asphalt',0xe0d4b8);m.patch(9,3.6,30,24,'concrete',0xd8ccb0);
  // the dome: a round room with doors on four sides and a walkway outside
  m.house({x0:13,z0:7,x1:25.4,z1:19.4,mat:'concrete',c:0xe0dcd0,trim:t,fm:'concrete',noroof:1,bare:1,w:'o13.2',e:'d10',n:'d16 w22',s:'d22.4'});m.G(geo('dm',()=>new THREE.SphereGeometry(7.6,20,9,0,PI*2,0,PI*.5)),'smooth',0xf4f2ea,19.2,3.1,13.2,0,1,.92,1);m.G(geo('di',()=>{const g=new THREE.SphereGeometry(7.5,20,9,0,PI*2,0,PI*.5),x=g.index.array,n=g.attributes.normal;for(let i=0;i<x.length;i+=3){const t=x[i];x[i]=x[i+1];x[i+1]=t}for(let i=0;i<n.count;i++)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i));return g}),'smooth',0xd8d8d0,19.2,3.1,13.2,0,1,.92,1);m.col(13,FY+2.6,7,25.4,9.6,19.4,'smooth');m.slab(13,7,14.4,19.4,3.25,.1,'concrete',0xe0dcd0);m.slab(24,7,25.4,19.4,3.25,.1,'concrete',0xe0dcd0);m.slab(14.4,7,24,8,3.25,.1,'concrete',0xe0dcd0);m.slab(14.4,18.4,24,19.4,3.25,.1,'concrete',0xe0dcd0);m.B(17.6,0,11.8,20.8,1.1,14.6,'paint',0x8a9088);m.G(cyl(.5,.9,2.4,18),'paint',0xb8bcb4,19.2,2.2,13.2);for(const q of[[14.6,8.4],[23.8,18]])m.lamp(q[0],2.9,q[1],0xfff0d0,1.8);
  deck(m,9.8,5.4,13,19.4,FY,'metal',0x9a9a8c,.16);m.railing(9.8,5.4,9.8,19.4,FY);m.railing(9.8,5.4,13,5.4,FY);deck(m,13,3.8,25.4,7,FY,'metal',0x9a9a8c,.16);m.railing(13,3.8,25.4,3.8,FY);m.railing(25.4,3.8,25.4,7,FY);m.railing(13,3.8,13,5.4,FY);for(const[x,z]of[[10,5.6],[10,12.4],[10,19.2],[25.2,4],[19,4]])m.B(x-.09,0,z-.09,x+.09,3.04,z+.09,'steel',0x7a7a6c);m.stairs(11.4,24.2,'-z',0,FY,1.5,'metal',0x9a9a8c);
  // office
  two(m,-30,-23,-15,-12,{mat:'concrete',c,trim:t,s:'W-26.6',st:[-27.6,-13.1,'+x'],e:'d-19.6 w-15.4',n:'d-27.6 w-20',w:'d-19.6',s1:'W-26 W-18.6',e1:'W-18',w1:'w-18',p:[['z',-21.4,-22.7,-15.6,'d-20']]});
  // bunker, half buried
  m.house({x0:-14.6,z0:8,x1:-1,z1:19,mat:'concrete',c:0xc4b898,trim:0x6a6a58,fm:'concrete',flat:1,bare:1,n:'d-4 w-10.4',e:'d15.4',w:'d11.6',s:'d-11.6',p:[['x',13.4,-14.3,-6,'d-11.8'],['z',-6,13.4,18.7,'']],lc:0xffc890,li:1.3});for(let i=0;i<3;i++)m.B(-14.6-.9+i*.3,FY+.55+i*.12,8,-1,FY+.66+i*.12,19,'sand',0xf0dcb4);m.sandbags(-10,6.2,'x',3.4);m.sandbags(1,17.8,'z',3);
  // low barracks and tents
  m.house({x0:4,z0:-22,x1:16,z1:-13.4,mat:'metal',c:0x9a9c84,trim:t,fm:'concrete',gable:'x',rm:'metal',rc:0xa8a48c,pitch:.5,s:'d6.6 w12',w:'d-17.6',e:'d-17.6',n:'w10',bare:1});m.B(8,0,-19.6,11.4,.7,-18.6,'wood',0x9a8a68,1);tent(m,26,-17,'z',0x8a8460);tent(m,-24,19.4,'x',0x8a8460);
  armor(m,-6.4,-3.4,1,0x8a7c58);m.truck(3.4,-6.6,0,0x8a7c58,0x9a8c68);m.tank(29.6,-5.6,1.7,3.4,0xd8ccb0);m.tank(33,-7.4,1.6,3.2,0xd8ccb0);m.container(-28,2.4,'x',0,0x8a7c58,true);m.container(29.8,12,'z',0,0x6a6a4a);m.barrier(-15,-6.6);m.barrier(9,-9.4);m.barrier(-19,6.4,'z');m.crate(-31,-7.4,1.2);m.crate(-30,-8.2,1.1);m.crate(18.4,-8.4,1.2);m.barrel(1.4,5,0x8a3b26);m.barrel(2.2,5.4,0x5d6b3e);m.car(20,-24.6,0,0x9a8c68,1);
  m.wall('z',-2.6,-22.6,-14,0,2.5,.3,'concrete',c);m.wall('x',-9.6,20,27,0,2.4,.3,'concrete',c);m.pole(-12.4,-9.4,5.4);m.pole(8.2,2.4,5.4);
  west(m,-35.6,[-24.6,-9,-3,6.6,13,24]);east(m,35.6,[-24.6,-15,1.6,6,17,24.6]);m.spawn(-9,25,0);m.spawn(-9.6,-25.4,PI);m.spawn(20,24.6,0);m.zone(0,.4);m.zone(19,9);m.zone(-10,15.6);m.zone(-18,-17.4);m.zone(9.6,-17)}},

// ---- a strip at the edge of nowhere: gas, motel, gambling
{id:'lastchance',roofs:{n:.3,mat:'metal',tint:0xb89c80,pitch:.32},wing:14,place:'Highway 93, Nevada',name:'Last Chance',size:'Medium',blurb:'A burned-out highway stop at sundown. The gas station is the fight; the motel balcony and the card room take sides.',
 theme:DESERT({sky:[0x4a5a88,0xf0b078],sun:0xffb878,si:3.6,dir:[-.72,.36,.42],fog:[0xd8a47c,60,380],env:.9}),bounds:[-50,-30,50,30],kit:'mound dock wreck tyres drums dumpster jersey ruin pallets vend shrub',green:'dry',wear:1,
 build(m){const c=0xe8d4b8;m.ground('dirt',0xe8cca4);m.perimeter('fence',3,0xc8b498);m.patch(-49.9,-5.4,49.9,5.4,'asphalt',0xd4c8b8);m.patch(-16,-19,16,-5.4,'concrete',0xdcd0bc);m.patch(-34,5.4,-6,14,'concrete',0xdcd0bc);for(let x=-47;x<47;x+=5)m.line(x,-.08,x+2.6,.08,0xdcc25a);
  // gas station
  for(const x of[-8,0,8])m.B(x-.25,0,-9.4,x+.25,4.4,-8.9,'paint',0xe8e4d8);m.B(-11,4.4,-13.4,11,4.9,-5.2,'metal',0xe8e4d8);m.V(-11.1,4.35,-13.5,11.1,4.98,-13.4,'plain',0xb83a24);m.V(-11.1,4.35,-5.2,11.1,4.98,-5.1,'plain',0xb83a24);for(const x of[-6,0,6])m.lamp(x,4.34,-9,0xffe8c8,2.2);for(const x of[-4.4,4.4]){m.B(x-1.5,0,-9.9,x+1.5,.18,-8.5,'concrete');m.B(x-.9,.18,-9.6,x-.2,1.8,-8.8,'paint',0xb83a24);m.B(x+.3,.18,-9.6,x+1,1.8,-8.8,'paint',0xb83a24)}
  m.house({x0:-9,z0:-26,x1:9,z1:-17,mat:'stucco',c,trim:0xb83a24,fm:'tile',flat:1,s:'W-5 d0 W5',w:'d-21',e:'d-23',n:'d5.6',p:[['x',-22.6,-8.7,1.6,'d-3']]});m.B(3,0,-21.4,6.6,1.1,-20.4,'wood',0xc8a478,1);m.B(-6.6,0,-19.9,-2.4,1.4,-19.2,'metal',0xb8b8ac,1);m.sign('LAST CHANCE GAS',0,3.75,-16.86,0,9,.8,{fg:0xffe8c0,bg:0xb83a24});
  // motel: long, two floors, balcony facing the road
  two(m,-40,9,-12,18,{mat:'stucco',c:0xd8b8a0,trim:0x4a7a78,fm:'wood',flat:1,st:[-22,16.92,'+x'],n:'d-36 w-31 d-26 w-21 d-16',w:'d13',e:'d13',s:'d-33',n1:'d-36 w-31 d-26 w-21 d-16',e1:'d14.4',w1:'w13',p:[['z',-30,9.3,15.8,'d14.4'],['z',-23.4,9.3,14.8,'d13.6']],p1:[['z',-30,9.3,17.7,'d15'],['z',-23.4,9.3,14.6,'d13.6']]});deck(m,-40,6.8,-12,9,FY,'concrete',0xd8c8b4,.18);m.railing(-40,6.8,-12,6.8,FY);m.railing(-40,6.8,-40,9,FY);for(let x=-39.7;x<-11;x+=5.5)m.B(x-.1,0,6.9,x+.1,3,7.1,'paint',0x4a7a78);m.stairs(-7.1,7.9,'-x',0,FY,1.6,'concrete',0xd0c4b0);
  m.sign('MOTEL',-26,7.4,8.8,PI,6,1.2,{fg:0xff7a50,glow:1.8});
  // card room
  two(m,13,9.4,34,23,{mat:'stucco',c:0xc8a8b8,trim:0xc89a3a,fm:'tile',ft:0xb08a7a,flat:1,n:'o18 W26',w:'d13 w17.4',e:'d12.6',s:'d29.4',st:[16,21.92,'+x'],n1:'W18 W28',w1:'W14',e1:'w14',p:[['z',27,14.6,22.7,'d17']],lc:0xffb070,li:2});m.B(18,0,14.4,21.4,1,16,'plain',0x2f6a4a,1);m.B(22.4,0,18,24.6,1,20,'plain',0x2f6a4a,1);m.B(14.6,0,11,15.6,1.7,14.6,'paint',0xb83a5a);m.sign('LUCKY PALMS',23,7.6,9.2,PI,9,1.5,{fg:0xffc860,glow:2});
  // workshops north side
  m.house({x0:-36,z0:-25,x1:-22,z1:-13,mat:'metal',c:0xa8987c,trim:0x5a4a3a,fm:'concrete',s:'o-32 w-25',e:'d-19',n:'d-26',w:'w-19',gable:'x',rm:'metal',rc:0xa88a70,pitch:.4});m.car(-31.6,-19.6,1,0x7a3a2a);two(m,21,-25,34,-13.6,{mat:'brick',c:0xf0dcc8,trim:0x5a4a3a,s:'',n:'d31',w:'d-21.6',e:'d-17 w-22',s1:'W24.6 w31',w1:'W-20',e1:'w-18'});
  m.truck(-14.6,-1.6,0,0xb8402f,0xc8c0ac);m.car(-2.4,2.4,0,0x4a5a68);m.car(12.6,-2.2,0,0xc8b48a,1);m.car(30,2.6,0,0x3a3230);m.car(-28,1.6,0,0x8a3a2a);m.car(13.4,-13.6,1,0x4a6a5a);m.container(40.6,-6,'z',0,0x8a5a3c);m.container(-43,-14,'z',0,0x4a6a78);m.crate(37.6,13,1.2);m.crate(-9.2,14.6,1.2);m.crate(-8.4,20,1.2);m.barrel(-12,-15.4,0xb83a24);m.barrel(15.4,-8,0xb83a24);m.barrier(-19,-7.6);m.barrier(20,-7.4);
  m.wall('x',24,-30,-13,0,2,.25,'concrete',c);m.wall('z',5,12,20,0,2.2,.25,'concrete',c,[[15,17,0,2.2]],null);m.palm(-44,8,7);m.palm(10,7.4,7);m.palm(38.6,8,7);m.palm(-18,-24,6.6);m.pole(-20,-6.4,6);m.pole(20,6.4,6);
  west(m,-47.4,[-24,-9,-2,3,13,20,26.6]);east(m,47.4,[-24,-15,-1,4,14,20,26.6]);m.spawn(-24,26.6,0);m.spawn(14,-27.4,PI);m.spawn(2,26.4,0);m.zone(0,-9.4,0,4.4);m.zone(-26,12.6);m.zone(23,13.6);m.zone(0,-20);m.zone(-28,-18)}},

// ---- after a prison riot
{id:'blockd',nogreen:[[-25,-15,25,15]],roofs:{n:.3,mat:'metal',tint:0x9ca09c,pitch:.3},wing:14,place:'Karst Prison, Serbia',name:'Block D',size:'Medium',blurb:'The morning after a riot. Three lanes cut through one huge cell block, with the yard at one end and the car park at the other.',
 theme:T({back:'hills',sky:[0x5a7a94,0xccd2d0],si:2.8,sun:0xf8ecd8,fog:[0xb8c0be,50,300],dir:[.4,.74,.5]}),bounds:[-48,-30,48,30],kit:'dock mound pallets jersey tyres dumpster drums spool ruin gen shrub',green:'weed',razor:1,wear:1,
 build(m){const c=0xc8ccc4,t=0x4a5a5a;m.ground('asphalt',0xd8d8d0);m.perimeter('concrete',5,0xc8c8bc);m.patch(-47.9,-29.9,-27,29.9,'grass');m.patch(-26,-14,26,14,'concrete',0xc8ccc8);
  // the cell block: open hall, cells either side, a gallery upstairs that looks down the hall
  const h=6.4,W2=(ax,q,a,b,o)=>{m.wall(ax,q,a,b,0,3.2,.4,'concrete',c,o.filter(k=>k[2]<3),t);m.wall(ax,q,a,b,3.2,h,.4,'concrete',c,o.filter(k=>k[2]>3),t)};W2('x',-14,-24,24,[[-18,-16,0,2.4],[-6,-2,1,2.4],[8,12,0,2.7],[17,19,1,2.4],[-14,-9,4.2,5.6],[1,6,4.2,5.6],[14,19,4.2,5.6]]);W2('x',14,-24,24,[[16,18,0,2.4],[2,6,1,2.4],[-12,-8,0,2.7],[-19,-17,1,2.4],[9,14,4.2,5.6],[-6,-1,4.2,5.6],[-19,-14,4.2,5.6]]);
  W2('z',-24,-14,14,[[-2.4,2.4,0,3],[-10,-8,0,2.4],[8.4,10.4,0,2.4],[-3,3,4,5.8]]);W2('z',24,-14,14,[[-2.4,2.4,0,3],[8,10,0,2.4],[-10.4,-8.4,0,2.4],[-3,3,4,5.8]]);
  m.V(-24.4,h,-14.4,-15,h+.3,14.4,'concrete',0xb8bcb4);m.V(15,h,-14.4,24.4,h+.3,14.4,'concrete',0xb8bcb4);m.V(-15,h,-14.4,15,h+.3,-5,'concrete',0xb8bcb4);m.V(-15,h,5,15,h+.3,14.4,'concrete',0xb8bcb4);m.col(-24.4,h,-14.4,-15,h+.3,14.4,'concrete');m.col(15,h,-14.4,24.4,h+.3,14.4,'concrete');m.col(-15,h,-14.4,15,h+.3,-5,'concrete');m.col(-15,h,5,15,h+.3,14.4,'concrete');for(let x=-13;x<15;x+=4)m.B(x-.1,h,-5,x+.1,h+.25,5,'steel',t);
  for(const s of[-1,1]){m.s=s;for(let i=0;i<9;i++){const x=-21.6+i*4.8;m.wall('z',x,-13.8,-9.6,0,3,.2,'concrete',0xd4d8d0,[],null)}m.wall('x',-9.6,-21.6,-16.8,0,3,.14,'steel',0x5a6464,[[-20.2,-18.4,0,2.3]],null,2);for(let i=2;i<8;i++){const x=-21.6+i*4.8;if(i===3||i===6)continue;for(let q=x+.3;q<x+2.6;q+=.22)m.V(q,0,-9.66,q+.05,2.9,-9.58,'steel',0x5a6464);m.col(x,0,-9.7,x+2.7,2.9,-9.54,'metal',3)}
   deck(m,-23.8,-13.8,16.6,-7.6,FY,'concrete',0xc0c4bc);m.railing(-23.8,-7.6,16.6,-7.6,FY);m.railing(16.6,-13.8,16.6,-9.5,FY);m.stairs(21.4,-8.5,'-x',0,FY,1.6,'metal',0x8a908c);for(let x=-20;x<16;x+=7.2)m.B(x-.16,0,-7.9,x+.16,3,-7.62,'concrete',c);for(const x of[-18,-6,6,18]){m.lamp(x,2.9,-10.6,0xe8f0ff,1.5);m.lamp(x,6.2,-10.4,0xe8f0ff,1.8)}m.B(-13,FY,-12.6,-11,FY+1,-11.4,'metal',0x7a8480,1);m.B(4,FY,-12.8,6.2,FY+.9,-11.8,'wood',0x9a8a70,1)}m.s=1;
  m.B(-7.4,0,-1.8,-4,.8,.2,'steel',0x9aa09c,1);m.B(4.2,0,.4,7.6,.8,2.4,'steel',0x9aa09c,1);m.B(-1.6,0,-3.4,1.6,1.25,3.2,'concrete',0xb8bcb4);m.crate(-13.4,2.8,1.2);m.crate(12.4,-2.8,1.2);m.B(-19.4,0,-2,-17.6,1.15,1.4,'metal',0x7a8480,1);m.B(16.4,0,-1.4,18.2,1.15,2.2,'metal',0x7a8480,1);
  // yard on the west: huts, goal wall, weights
  m.house({x0:-45,z0:-26,x1:-35,z1:-16,mat:'brick',trim:t,fm:'concrete',s:'d-42 w-37.6',e:'d-22',w:''});two(m,-44,13.6,-31.6,24,{mat:'concrete',c,trim:t,n:'d-34 W-40',e:'d17.4',w:'d18',s:'',n1:'W-38',e1:'W18'});m.wall('x',-7,-41,-34,0,2.5,.3,'concrete',c);m.wall('z',-32,-3.6,3.6,0,2.4,.3,'concrete',c,[[-1,1,0,2.4]],null);m.B(-40.4,0,3.4,-37.8,.9,4.4,'steel',0x7a8480,1);
  // car park and gatehouse on the east
  two(m,30,-24,43.6,-13.4,{mat:'brick',trim:t,s:'',w:'d-20',n:'d41',e:'d-17',s1:'W34.6 w41',w1:'W-19'});m.house({x0:31,z0:14,x1:42,z1:23,mat:'concrete',c,trim:0x8a4a34,n:'d39 W34.6',w:'d19',s:'d34'});m.car(34,-5,1,0x3a4a5a);m.car(38,-5.6,1,0x8a8a80,1);m.car(33.6,6,1,0x5a3a30);m.truck(40,3.4,1,0x55603f,0x4a5460);m.barrier(28.4,-3.4,'z');m.barrier(28.4,3.6,'z');
  // outer lanes
  m.container(-12,-20.6,'x',0,0x5a6a6a);m.container(4,-24.6,'x',0,0x8a5a3c,true);m.car(16.6,-20,0,0x2f4a6a,1);m.wall('z',-19,-26,-18.6,0,2.4,.3,'concrete',c);m.wall('x',-18.4,19,26,0,2.4,.3,'concrete',c);m.container(10,20.6,'x',0,0x8a5a3c);m.container(-7,25,'x',0,0x5a6a6a);m.car(-18.4,20.4,0,0x8a8a80);m.wall('z',18,19,26,0,2.4,.3,'concrete',c);m.crate(-3,18.4,1.2);m.crate(-2,19.4,1.1);m.pole(-27.6,-16.4,7);m.pole(27.6,16.4,7);m.tree(-29.6,8.4,6);m.tree(-30,-11.6,6.4);m.tree(-46,8,6);
  west(m,-46,[-11,-4,0,7,11.6,27]);west(m,-29,[-24,26]);east(m,46,[-27,-10,-3,7,11,26]);m.spawn(27,-26.4,PI/2);m.spawn(26,26.4,PI/2);m.zone(0,-5.4);m.zone(-38,-11.6);m.zone(36.6,18.4);m.zone(0,22);m.zone(-4,-18)}},

// ---- a green research station in the sand
{id:'catalyst',place:'Sahara, Egypt',name:'Catalyst',size:'Small',blurb:'A crop lab buried in the dunes. The glasshouse in the middle is all short corners, and both outside lanes run long.',
 theme:DESERT({sky:[0x3a86c8,0xe8dcc0],env:.95,dir:[.5,.72,.4]}),bounds:[-40,-27,40,27],kit:'dock gbox ibc gen pallets shrub vend gbox',green:'box',gap:4.2,
 build(m){const c=0xe4e6e2,t=0x3a5a5a,g={mat:'panel',c,trim:t,fm:'tile',flat:1,bare:1};m.ground('sand',0xf4deb4);m.perimeter('panel',4.2,0xd8dcd8);m.patch(-32,-20,32,20,'concrete',0xdcd8cc);
  // glasshouse hall
  m.house({x0:-11,z0:-7.4,x1:11,z1:7.4,...g,n:'o-6.6 W1 d8',s:'d-8 W-1 o6.6',w:'o0',e:'o0',p:[['x',-2.6,-10.7,-3,''],['x',2.6,3,10.7,''],['z',-3,-7.1,-4.4,''],['z',3,4.4,7.1,'']],lc:0xe8fff0,li:2.1});for(const[a,b]of[[-8.6,-5.2],[4.6,-5],[-7,4.6],[8.4,4.8]]){m.B(a-1.4,0,b-.5,a+1.4,.75,b+.5,'metal',0x9aa09a,1);m.bush(a-.7,b,.55,1.35);m.bush(a+.7,b,.55,1.3)}m.B(-1.1,0,-1.1,1.1,2.4,1.1,'panel',0x3a5a5a);m.V(-1.12,.9,-.7,1.12,1.6,.7,'emit',0x7affc8);
  // two control blocks, upper windows down the lanes
  two(m,-30,-18,-17,-7,{...g,s:'',st:[-27.6,-8.08,'+x'],n:'d-20 W-26',e:'d-13.6',w:'d-14',n1:'W-24',e1:'W-13.6',s1:'W-25'});two(m,17,7,30,18,{...g,s:'d20 W26',st:[19.4,8.08,'+x'],n:'',e:'d14',w:'d13.6',s1:'W24',w1:'W13.6',n1:'W25'});
  m.house({x0:-29,z0:8,x1:-18,z1:16.4,...g,n:'d-26 w-21',e:'o12',s:'d-20.6',w:'w12'});m.house({x0:18,z0:-16.4,x1:29,z1:-8,...g,s:'d26 w21',w:'o-12',n:'d20.6',e:'w-12'});
  // solar lanes north and south
  const pv=(x,z)=>{m.G(new THREE.BoxGeometry(3.6,.08,2),'plain',0x1c3a5c,x,1.55,z,0,1,1,1,.5);for(const k of[-1.2,0,1.2])m.G(new THREE.BoxGeometry(.03,.1,2),'chrome',0xb8c0c0,x+k,1.56,z,0,1,1,1,.5);m.B(x-1.6,0,z-.2,x+1.6,1.1,z+.2,'metal',0x9aa09a);m.col(x-1.8,1.1,z-.8,x+1.8,1.9,z+.4,'metal',1)};for(const x of[-14,-5,4.6,13.4])pv(x,-21.6);for(const x of[-13.4,-4.6,5,14])pv(x,21.6);
  m.sym(()=>{m.container(-9.6,-13,'x',0,0xe4e6e2);m.B(1.6,0,-13.6,3.8,1.2,-12.4,'panel',0x9aa8a4);m.wall('z',-14.4,-5,1.6,0,2.4,.25,'panel',c,[],null);m.B(-36.4,0,-3,-34.6,1.3,2,'panel',0xc8ccc8);m.tank(-34.6,-13.6,1.7,3.4,0xe8eae4);m.B(-24,FY,-15.6,-22,FY+.9,-14.2,'metal',0x9aa8a4,1);m.B(-24.6,0,-2.6,-22,1,-1.2,'panel',0x9aa8a4);m.barrel(-15.6,4.6,0x3a7a6a);m.crate(-32.4,5,1.1);m.palm(-35,20.6,6.6);m.palm(-12.6,16.6,6);m.pole(-14.6,-9.4,5)});rock(m,37,19.6,2.2,2,0xc8a878);rock(m,-37,-20,2.2,2,0xc8a878);
  m.sym(()=>{west(m,-38,[-23,-8,4,10,16,23.6]);m.spawn(-20,-24.6,PI);m.spawn(-30.6,0,-PI/2)});m.zone(0,4.8);m.zone(-23.6,-13);m.zone(23.6,13);m.zone(3,-16.6);m.zone(-3,16.6)}},

// ---- snow, pines and a stalled convoy
{id:'hollow',roofs:{n:1,mat:'snow',tint:0xffffff,pitch:.55},wing:14,place:'Ardennes, Belgium',name:'Winter Hollow',size:'Medium',blurb:'A frozen forest camp. Dug-in snow walls, log bunkers and a stalled convoy down the middle road.',
 theme:{sky:[0x8a9cac,0xdce2e4],sun:0xfff0dc,si:2.4,dir:[.62,.42,-.35],env:1,fog:[0xd0d8dc,30,190],back:'snow',snow:1,grade:{sat:.84,con:.28,lo:[.92,1,1.08],hi:[1.02,1,.97]}},bounds:[-46,-31,46,31],kit:'mound mound logs rocks ammo bags logs drums shrub shrub',green:'snow',
 build(m){const L={mat:'wood',c:0x8a6a4c,trim:0x4a3828,fm:'wood',ft:0xa88a64,rm:'snow',rc:0xffffff,pitch:.6,bare:1,lc:0xffb870,li:1.6};m.ground('snow');m.perimeter('wood',3.2,0x9a8468);m.patch(-45.9,-3.4,45.9,3.4,'dirt',0xd8d4d0);
  // convoy
  m.truck(-17,-1,0,0x5c6448,0x6a6a4c);armor(m,-4.4,.8,0,0x6a6a58);m.truck(8.6,-1.2,0,0x5c6448,0x6a6a4c);m.car(18.4,1.2,0,0x5a5c48,1);
  // command house in the north, barn in the south
  two(m,-8,-24,6,-13,{...L,gable:'x',s:'',st:[-5.6,-14.08,'+x'],n:'d2.6 W-4',w:'d-20.6',e:'d-17.6 w-21',s1:'W-5 W2.6',w1:'w-19',e1:'W-19',p:[['z',-1,-23.7,-17,'d-19']]});m.house({x0:-9,z0:12,x1:7,z1:23,...L,gable:'x',n:'o-1',w:'d17',e:'d15',s:'d3.6',p:[['x',18,-8.7,-3,'']]});m.crate(3.6,20.4,1.2);
  // log bunkers
  const bk=(x0,z0,x1,z1,o)=>{m.house({x0,z0,x1,z1,...L,flat:1,...o});m.B(x0-.3,FY+.5,z0-.3,x1+.3,FY+1,z1+.3,'snow')};bk(-32,-19,-22,-11,{s:'W-27',e:'d-15',w:'d-13',n:'d-24'});bk(22,10,32,18,{n:'W27',w:'d14',e:'d15.6',s:'d24'});bk(20,-22,29,-14,{w:'d-17',s:'w25',e:'d-19.4'});bk(-30,13,-21,21,{e:'d17',n:'w-26',w:'d19'});
  // trenches: snow walls that bend across both woods
  berm(m,'x',-8.6,-34,-21,1.35);berm(m,'x',-8.6,-17,-10,1.35);berm(m,'z',-12,-19,-12.6,1.45);berm(m,'x',-9.4,10,19,1.35);berm(m,'x',-9.4,23,33,1.35);berm(m,'z',13.6,-24,-14,1.45);berm(m,'x',8.4,-30,-19,1.35);berm(m,'x',8.4,-15,-6.6,1.35);berm(m,'z',-14.6,13,22,1.45);berm(m,'x',8,4,15,1.35);berm(m,'x',8,19,25,1.35);berm(m,'z',12.4,12,19,1.45);berm(m,'z',-37,-7,-1,1.3);berm(m,'z',37,1,8,1.3);
  tent(m,-38,14,'z',0x8a8c7a);tent(m,38,-14,'z',0x8a8c7a);tent(m,15.6,24.6,'x',0x8a8c7a);m.sandbags(-24,-5.6,'x',3.4);m.sandbags(25,5.6,'x',3.4);m.crate(-35.6,-22,1.2);m.crate(34.6,21,1.2);m.crate(-16.4,-22.4,1.1);m.crate(17,14.6,1.1);m.barrel(-9.6,-11,0x5c6448);m.barrel(9,10.4,0x5c6448);
  rock(m,-20.6,-26,2.1,2,0,'snow');rock(m,19,-27,2,1.9,0,'snow');rock(m,-19,26,2.1,2,0,'snow');rock(m,30,25,2,1.9,0,'snow');rock(m,-41,3.4,1.8,1.6,0,'snow');rock(m,41,-5,1.8,1.6,0,'snow');
  const pine=[[-41,-25],[-35.6,-26.4],[-28,-24],[-16,-27],[-10.6,-28],[9.4,-27.4],[15.6,-18.6],[25,-26],[33,-24],[41,-26],[-42,-13],[-34.6,-10.6],[-19.6,-13.4],[17.6,-12.6],[31.6,-11.4],[41.6,-17],[-42.4,24],[-34,24],[-25.4,25.6],[-12,26.6],[11,16.4],[9.6,27],[24,22.4],[35,14],[42,26],[-34,10.6],[-17.4,15.6],[18.6,11],[35,8.4],[42.6,12],[-43,8],[43,-9]];for(const[x,z]of pine)m.tree(x,z,7+((x*3+z)&3),'pine');
  west(m,-43.8,[-28,-19,-8,-1.6,4.6,17,28]);east(m,43.8,[-28,-21,-4,1.6,7,19,28]);m.spawn(0,-28,PI);m.spawn(-2,27.6,0);m.zone(0,-6);m.zone(-1,-18.6);m.zone(-1,15);m.zone(-27,-15);m.zone(27,14)}},

// ---- beach on one side, jungle on the other
{id:'cutlass',nogreen:[[-4.4,-30,4.4,30],[-48,21,-22,30]],roofs:{n:1,mat:'wood',tint:0x9a7a50,pitch:.55},wing:14,place:'Bocas del Toro, Panama',name:'Cutlass Cove',size:'Medium',blurb:'A smugglers’ island. Open sand and a broken ship on one side, thick jungle on the other, one bridge between.',
 theme:T({back:'hills',sky:[0x2a78c0,0xc4e0e4],sun:0xfff2d8,env:1,fog:[0xbcd8d8,70,400],dir:[-.45,.8,.4]}),bounds:[-48,-30,48,30],kit:'mound dock rocks logs pallets drums shrub jars ammo shrub',green:'jungle',
 build(m){const w=0xa88460,H={mat:'wood',c:0xb8946c,trim:0x5a4430,fm:'wood',ft:0xb89468,rm:'wood',rc:0x9a7a50,pitch:.6,bare:1};m.ground('sand',0xfff0d0);m.perimeter('stone',4,0xb8b090);m.patch(4.4,-29.9,47.9,29.9,'grass',0xe0e8c8);m.V(-4,.012,-29.9,4,.05,29.9,'water');m.V(-47.9,.012,21,-22,.05,29.9,'water');for(let i=0;i<13;i++)for(const s of[-1,1]){const z=-27+i*4.4;if(Math.abs(z)<4||Math.abs(Math.abs(z)-16)<2.4)continue;rock(m,s*(4.7+((i*7)%3)*.3),z+s,.9+((i*5)%3)*.2,.8+((i*3)%3)*.2,0xa8987c)}
  // bridge with a box on it, a lower ford each side
  for(let i=0;i<5;i++)m.B(-9+i*.4,0,-2.4,9-i*.4,.2*(i+1),2.4,'wood',w);for(const z of[-2.35,2.35]){for(let x=-7;x<=7;x+=2)m.B(x-.09,1,z-.09,x+.09,2.05,z+.09,'wood',0x6a4e34,1);m.B(-7,1.85,z-.06,7,2,z+.06,'wood',0x6a4e34,1)}m.crate(.4,-.9,1.35,1);m.crate(-.9,.9,1.05,1);
  // the wreck: a broken hull you can run through
  const hull=(z,s)=>{const P=[[-40,4.6],[-36,5.6],[-32,6],[-28,5.6],[-24.6,4.6]];for(let i=0;i<4;i++){if(s>0&&i===1||s<0&&i===2)continue;const[a,d]=P[i],[b,e]=P[i+1],k=(d+e)/2;m.B(a,0,z+s*k-.2,b,2.9-(i%2)*.8,z+s*k+.2,'wood',i%2?0x8a6a48:0x7a5c40)}};hull(-14,1);hull(-14,-1);m.B(-40.3,0,-18.6,-39.9,3.6,-15.4,'wood',0x7a5c40);m.B(-40.3,0,-12.6,-39.9,3.6,-9.4,'wood',0x7a5c40);deck(m,-39.9,-18.4,-32.4,-9.6,3,'wood',0x8a6a48,.22);m.stairs(-27.6,-14,'-x',0,3,1.7,'wood',w);m.railing(-32.4,-18.4,-32.4,-15,3);m.railing(-32.4,-13,-32.4,-9.6,3);m.G(cyl(.16,.24,9,12),'wood',0x7a5c40,-34.6,5.6,-14,0,1,1,1,.2,.35);for(let i=0;i<7;i++)for(const s of[-1,1])m.G(new THREE.BoxGeometry(.18,3.4,.18),'wood',0x6a4e34,-39+i*2.3,1.7,-14+s*(5.2+(i%2)*.4),0,1,1,1,s*.14);
  // fishing huts on the sand
  two(m,-30,6,-17.6,16.4,{...H,gable:'x',n:'d-27 W-21.6',e:'d9.4',w:'d9',s:'',n1:'W-24',e1:'W10',w1:'w10'});m.house({x0:-15,z0:-24,x1:-7.4,z1:-15,...H,gable:'z',s:'d-11.4',w:'d-20',n:'w-11',e:'W-20'});deck(m,-47,19.6,-34,21.8,.42,'wood',w,.42);
  // jungle camp
  two(m,18,-20,31,-9.4,{...H,gable:'x',s:'',st:[20.4,-10.48,'+x'],n:'d28 W22',w:'d-15',e:'d-13',s1:'W22 w28.6',w1:'W-16',e1:'W-15'});m.house({x0:14,z0:10,x1:25,z1:19,...H,gable:'x',n:'o18',e:'d14',w:'d15.6',s:'w20'});tent(m,34,12.6,'z',0x5c6448);tent(m,39.6,-20,'z',0x5c6448);
  // cave mouth: rock pair with a stone lintel
  rock(m,33.6,-1.6,2.6,4,0x8a8470,'stone');rock(m,33.6,6,2.4,4,0x8a8470,'stone');m.B(32,3.3,-2,35.4,4.3,6.4,'stone',0xa8a088);rock(m,11.6,-6.6,1.8,2,0x8a8470,'stone');rock(m,12,4.4,1.7,1.9,0x8a8470,'stone');rock(m,28,24.6,2.3,2.4,0x8a8470,'stone');rock(m,10.4,-25,2.2,2.4,0x8a8470,'stone');rock(m,-19,-6.4,2,1.8);rock(m,-40.6,1.6,2.1,2);rock(m,-12,22.6,1.9,1.7);rock(m,-22.6,-27,2,2);
  m.crate(-22,-2.6,1.2);m.crate(-23,-1.6,1.1);m.crate(-13,3.6,1.2);m.crate(27.4,-4.6,1.2);m.crate(9.4,13,1.2);m.crate(38,2,1.1);m.barrel(-16,-9,0x4a6a78);m.barrel(16,-6.6,0x8a5a3c);m.B(-36,0,9.4,-33.6,.8,13.4,'wood',0x9a7a50,1);
  for(const[x,z,h]of[[-44,-4,7],[-33,2.4,7.4],[-10,-10.6,7],[-25,-22.6,7.2],[-9,16.4,7],[-41,13,6.6],[8.6,-13,7.6],[13,22.6,7.4],[37.4,-10,7.6],[42,8.6,7.4]])m.palm(x,z,h);for(const[x,z,h]of[[15.4,-26,8],[25.4,-25.6,8],[34.6,-26,8.4],[43,-14,8],[43.4,18,8.4],[33.6,20.6,8],[20.6,3,7.6],[27,3.6,7.8],[9,8,7],[20,25,8]])m.tree(x,z,h);
  west(m,-45.6,[-26,-20,-8,-1,5.6,14]);west(m,-31,[-26.4]);east(m,45.6,[-26.6,-8,-2,4,13,24]);m.spawn(38,26,0);m.spawn(12,-17,PI/2);m.spawn(-15,26.6,0);m.zone(0,0,1,3.6);m.zone(-36,-14);m.zone(24.6,-15);m.zone(-23.6,10.4);m.zone(19.4,14)}},

// ---- a live-fire box: three straight lanes
{id:'livefire',place:'Chihuahua, Mexico',name:'Live Fire',size:'Small',blurb:'A plywood kill house in the open. Three tight lanes, a hanging helicopter shell and an office with windows on all of it.',
 theme:DESERT({sky:[0x3a7cb8,0xe8d8bc],dir:[-.4,.74,-.45]}),bounds:[-40,-25,40,25],kit:'dock mound tyres pallets drums jersey spool hesco shrub ammo',green:'dry',gap:4,
 build(m){const P=0xdcbc8c,wd=(ax,c,a,b,o=[],h=2.9)=>m.wall(ax,c,a,b,0,h,.2,'wood',P,o,null,1);m.ground('dirt',0xecd4a8);m.perimeter('metal',4,0xb8a488);m.patch(-39.9,-3.6,39.9,3.6,'concrete',0xdccca8);
  // office, long and tall, square across the north and middle lanes
  two(m,-16,-20,-6,-3.4,{mat:'plaster',c:0xe8dcc4,trim:0x9a3a2a,fm:'concrete',flat:1,st:[-14.92,-17.6,'+z'],n:'',s:'o-10.6',w:'d-6.6',e:'d-17 W-9',s1:'W-10.6',e1:'W-15 W-7.6',w1:'w-6.4',bare:1,p:[['x',-11.6,-13.2,-6.3,'d-8.4']]});deck(m,-6,-12,-3.8,-3.4,FY,'metal',0xa89c88,.16);m.railing(-3.8,-12,-3.8,-3.4,FY);m.railing(-6,-12,-3.8,-12,FY);m.stairs(-4.9,1.5,'-z',0,FY,1.5,'metal',0xa89c88);
  // centre lane
  wd('x',-4.8,2,9,[[4.4,6.4,0,2.4]]);wd('x',4.6,-12,-3,[[-9.4,-7.4,0,2.4]]);wd('x',4.6,1,14,[[6,8,0,2.4],[10.4,12.2,1,2.2]]);m.container(6,-8.4,'x',0,0xb03a2a);m.container(5.6,-8.6,'x',2.6,0xb03a2a);m.container(3.6,9.6,'z',0,0xb03a2a);m.car(-1.4,1.2,1,0x8a6a4a);m.car(10.4,-.8,1,0x4a3a34,1);m.B(-.6,0,-2.2,1.2,1.15,-1,'wood',P);
  // hanging helicopter shell over the middle
  {const x=3,z=.4,g=new THREE.CapsuleGeometry(1.1,4.2,8,18).rotateZ(PI/2);m.G(g,'paint',0x4a4e44,x,5.4,z,.4,1,1,1,0,.08);m.G(cyl(.2,.6,4.4,12),'paint',0x4a4e44,x+4.2,5.7,z-1.8,.4,1,1,1,0,PI/2+.1);for(const s of[-1,1])m.G(cyl(.03,.03,2.6,6),'plain',0x2a2c2c,x+s*1.4,7.6,z-s*.6);m.B(x-3.6,8.8,z-.2,x+4,9.1,z+.2,'steel',0xb8963a);for(const q of[-3.5,3.9]){m.B(x+q-.14,0,z-5.2,x+q+.14,9,z-4.9,'steel',0xb8963a);m.B(x+q-.14,8.8,z-5.2,x+q+.14,9.1,z+.2,'steel',0xb8963a)}m.col(x-3.2,4.3,z-1.4,x+3.2,6.5,z+1.4,'metal')}
  // south lane: junk yard into shacks
  m.house({x0:14,z0:7,x1:26,z1:15,mat:'metal',c:0xa88c6c,trim:0x5a4a3a,fm:'dirt',bare:1,w:'o11',e:'d9.4',n:'w20',s:'d23',p:[['z',20,7.3,11,'']]});m.house({x0:14.6,z0:17.6,x1:22.6,z1:23,mat:'wood',c:P,trim:0x8a6a48,fm:'dirt',bare:1,n:'d18.6',e:'d20.4',w:'w20.4'});m.car(-20,10,0,0x7a4a34);m.car(-14.6,15.6,1,0x3a4a52);m.car(-22.4,17.4,0,0x5a4a3a,1);m.container(-8,13.6,'z',0,0x4a6a78);m.car(-1.6,18.4,0,0x6a5a48);wd('z',9.6,14.4,21,[],2.6);wd('x',8.6,-30,-24,[],2.6);
  // north lane: containers, gate, back alley
  m.container(1.6,-19.4,'z',0,0x3f6076,true);m.container(13.4,-16,'x',0,0x5d6b3e);m.container(12.6,-22.6,'x',0,0xb03a2a);two(m,20.4,-20,32,-9,{mat:'plaster',c:0xe0d0b4,trim:0x4a5a50,fm:'concrete',flat:1,bare:1,s:'',st:[22.8,-10.08,'+x'],w:'d-14 w-17.4',n:'d29',e:'d-15',w1:'W-15',s1:'W25',e1:'w-15'});
  wd('z',-24,-21,-13.4);wd('x',-10.4,-32,-25.6);wd('z',-20,-6,-1.4);wd('z',20.4,-4.6,1.4);wd('x',4,24,31);wd('z',28.6,16,22.6);m.B(-28.6,0,-19.6,-26.2,1.8,-18.2,'paint',0xc8a43a);m.crate(-30,-3.4,1.2);m.crate(-29.2,-4.4,1.1);m.crate(29.4,-5.2,1.2);m.crate(33,9.6,1.2);m.crate(-32.6,13.6,1.2);m.barrel(-19,-11,0x8a3b26);m.barrel(17.6,-6.6,0x3f6076);
  for(const[x,z,r]of[[-23,-2.4,PI/2],[-13.6,7,0],[7.4,1.8,-PI/2],[17,4.4,0],[-27.4,-14,0],[17,-20.6,0],[29.6,1,-PI/2],[8,20,.5],[-3.4,-15,PI/2]])target(m,x,z,r);
  west(m,-37.6,[-21,-14,-6,0,5,11,20]);east(m,37.6,[-21,-12,-3,2,7,14,21]);m.spawn(-32,21.6,-PI/2);m.spawn(35,-21,PI/2);m.zone(1.6,-.6,0,4);m.zone(20,11);m.zone(8,-19);m.zone(-17,13);m.zone(-10.6,-8)}},

// ---- coffee rows, a hangar and a dry river
{id:'finca',nogreen:[[-21,-14,21,14]],roofs:{n:.7,mat:'metal',tint:0xa88c70,pitch:.42},wing:14,place:'Matagalpa, Nicaragua',name:'Finca Verde',size:'Large',blurb:'A hidden airstrip farm. Rows of coffee bushes fill the middle, a big hangar holds one side and a creek bed slips round the other.',
 theme:T({back:'hills',sky:[0x2f78c0,0xd4dcd4],sun:0xffecc8,fog:[0xc4ccb8,70,400],dir:[.55,.7,.4],env:.95}),bounds:[-56,-33,56,33],kit:'mound dock logs pallets drums bags ammo rocks shrub tyres shrub',green:'jungle',
 build(m){const br=0xd8b894;m.ground('dirt',0xe0c49c);m.perimeter('wood',3.8,0x9a8460);m.patch(-55.9,-32.9,55.9,-17,'grass',0xe0e8c8);m.patch(-55.9,-17,-34,32.9,'grass',0xe0e8c8);m.patch(38,-17,55.9,32.9,'grass',0xe0e8c8);m.patch(-15,16,17,32.9,'concrete',0xd8d0bc);
  // coffee rows: thick, chest high, with gaps to cut through
  for(let i=0;i<6;i++){const z=-11.6+i*4.5;for(const[a,b]of i%2?[[-19,-8.6],[-5.4,6.4],[9.4,20]]:[[-20,-12],[-9,2],[5,17]])m.crop(a,z,b,1.75)}
  // hangar
  m.house({x0:-13,z0:19,x1:15,z1:32,mat:'metal',c:0xa8a898,trim:0x5a4a3a,fm:'concrete',gable:'x',rm:'metal',rc:0xb0a890,pitch:.42,n:'o-8.4 o.6 o9.8',w:'d24',e:'d28 w22',s:'',bare:1,p:[['z',6,25.4,31.7,'d28.6']]});m.B(-8,0,26,-4.4,1.4,28,'paint',0x8a5a3c);m.B(8.6,0,23.6,12,1.05,24.8,'wood',0xa8845c,1);m.crate(-1,29,1.2);m.crate(0,28.2,1.1);m.crate(1,23.4,1.2);
  // brick warehouse with the lookout on top
  two(m,-35,3,-22,15,{mat:'brick',c:br,trim:0x5a4a3a,fm:'concrete',flat:1,n:'d-32 W-26',e:'d6.6 w10.6',w:'d9',s:'',n1:'W-29',e1:'W8',w1:'w9'});two(m,-52,-8,-40,3,{mat:'plaster',c:0xe0ccA4,trim:0x4a5a50,n:'d-43 w-48',e:'d-4.6',w:'',s:'',n1:'W-46',e1:'W-4'});
  // guard tower
  legs(m,-18.6,-23,-14.2,-18.6,FY,'wood',0x8a6c48,.17);deck(m,-18.6,-23,-14.2,-18.6,FY,'wood',0xb89468);m.stairs(-9.4,-19.5,'-x',0,FY,1.4,'wood',0xb89468);m.B(-18.6,FY,-23,-14.2,FY+1,-22.84,'wood',0xb89468,1);m.B(-18.6,FY,-23,-18.44,FY+1,-18.6,'wood',0xb89468,1);m.B(-18.6,FY,-18.76,-14.2,FY+1,-18.6,'wood',0xb89468,1);for(const x of[-18.5,-14.3])for(const z of[-22.9,-18.7])m.B(x-.08,FY,z-.08,x+.08,5.7,z+.08,'wood',0x8a6c48);m.V(-19.1,5.7,-23.5,-13.7,5.85,-18.1,'metal',0x9a8468);
  // sheds
  const S={mat:'wood',c:0xb0906c,trim:0x5a4430,fm:'dirt',bare:1,gable:'x',rm:'metal',rc:0xa88c70,pitch:.45};m.house({x0:25,z0:-9,x1:36,z1:-1,...S,w:'o-5',e:'d-3.6',n:'d32.6',s:'w29'});m.house({x0:24,z0:7,x1:34,z1:15,...S,w:'d11',n:'d30.6 w27',e:'d12.6',s:'w28'});m.house({x0:41,z0:10,x1:51,z1:18,...S,w:'d14.4',n:'d47',s:'d44.6'});m.house({x0:40,z0:-14.6,x1:50,z1:-6.4,...S,s:'d43',w:'d-10.6',e:'w-10'});
  // creek along the north
  m.V(-55.9,.012,-30,24,.05,-26.4,'water');m.V(20,.012,-28.6,55.9,.05,-24.4,'water');for(const[x,z,r,h]of[[-46,-22.6,2.4,2.4],[-38,-24.6,1.8,1.7],[-29,-22,2.6,2.8],[-23.6,-14.6,2,2],[-4,-22.4,2.4,2.4],[5.6,-23.4,2,1.9],[14.4,-20.6,2.6,2.9],[24.6,-19.6,2.2,2.2],[34,-21.4,2.5,2.6],[44.6,-20.4,2.1,2],[-41,13.4,2.1,2],[38.6,3.4,1.9,1.8],[-10,-28.6,1.5,1.2],[31,-31,1.6,1.4]])rock(m,x,z,r,h,0x9c8c70,'stone');
  m.truck(-18.6,20,1,0x55603f,0x6a6a52);m.truck(21.4,21.4,1,0x7a5a3a,0x9a8a6a);m.car(-37,-13.6,0,0x6a6a52,1);m.car(20.4,-15,0,0x8a7a5a);m.container(-29,24,'x',0,0x5d6b3e,true);m.container(30,25.6,'x',0,0x8a5a3c);m.crate(-39,8.6,1.2);m.crate(37.6,-3.6,1.2);m.crate(-24,-4.6,1.2);m.crate(22.6,3.6,1.2);m.barrel(-19.6,14.6,0x8a3b26);m.barrel(17.6,16.4,0x4a6a78);m.sandbags(-21.6,-8.6,'z',3.4);m.sandbags(22,-10.4,'z',3);m.stall(38,20.6,'x',0x5c6448,0x8a8460);
  for(const[x,z,h]of[[-53,-19,8],[-44,-29,8],[-33.6,-30,8.4],[-25,-24.6,7.6],[-2,-31,8],[11,-30.6,8],[28,-30,8.4],[40,-30.6,8],[52,-20,8.4],[53,-2,8],[-53,11,8],[-46,21,8],[-38,29.6,8.4],[50,26,8],[38.6,28.6,8]])m.tree(x,z,h);m.palm(-36.6,-2,7.4);m.palm(36,4.6,7.4);m.palm(-19,28,7);m.palm(20,29,7);
  west(m,-53.6,[-25,-14,6,15,20,27]);west(m,-37.4,[-20,20]);east(m,53.6,[-29,-16,-8,4,8,21,28]);m.spawn(-3,-25.4,PI);m.spawn(34,30.6,0);m.zone(-3,-1);m.zone(1,22.6);m.zone(-28.6,8);m.zone(30,-5);m.zone(6,-18)}},

// ---- an overgrown cement works with a kill house in it
{id:'greyworks',nogreen:[[-11,-9,13,8]],roofs:{n:.3,mat:'metal',tint:0x9c8c78,pitch:.35},wing:14,place:'Kotor, Montenegro',name:'Greyworks',size:'Medium',blurb:'A dead cement plant, half swallowed by trees. A roofless kill house fills the middle; long streets run round it.',
 theme:T({back:'hills',sky:[0x6a8698,0xd0d8d0],si:2.7,sun:0xf4ecd8,fog:[0xb4c0b4,40,260],dir:[-.5,.68,-.4]}),bounds:[-42,-34,42,34],kit:'dock mound pipes ruin spool drums tyres jersey pallets shrub shrub',green:'jungle',wear:1,
 build(m){const c=0xc8c8bc,P=0xd4b484,wd=(ax,q,a,b,o=[])=>m.wall(ax,q,a,b,0,2.8,.2,'wood',P,o,null,1),t=0x5a6a5a;m.ground('concrete',0xc8ccc0);m.perimeter('concrete',4.2,0xb8bcb0);m.patch(-41.9,-33.9,41.9,-28,'grass');m.patch(-41.9,28,41.9,33.9,'grass');m.patch(-41.9,-10,-34,12,'grass');m.patch(35,-14,41.9,16,'grass');
  // kill house: open to the sky, rooms off a cross of corridors
  const x0=-11,x1=13,z0=-9,z1=8;m.wall('x',z0,x0,x1,0,3.2,.3,'concrete',c,[[-8,-6,0,2.4],[2,4,0,2.4],[8.4,10.2,1,2.2]],t);m.wall('x',z1,x0,x1,0,3.2,.3,'concrete',c,[[-4,-2,0,2.4],[7,9,0,2.4],[-9,-7.2,1,2.2]],t);m.wall('z',x0,z0,z1,0,3.2,.3,'concrete',c,[[-2,.6,0,2.6]],t);m.wall('z',x1,z0,z1,0,3.2,.3,'concrete',c,[[.8,3.2,0,2.6]],t);
  wd('x',-3.4,-10.8,-1,[[-9,-7.2,0,2.3]]);wd('x',2.4,-8,3,[[-6,-4.2,0,2.3]]);wd('z',-1,-8.8,-5,[]);wd('z',3,-3.4,7.8,[[-1.4,.6,0,2.3]]);wd('x',-3.4,3,12.8,[[8.6,10.6,0,2.3]]);wd('z',7.6,-3.4,4.6,[[1,2.8,0,2.3]]);for(const[x,z,r]of[[-5,-7,0],[5.6,-6.4,.3],[-8.6,5.2,PI/2],[5.4,5.6,-.4],[10.6,-.6,-PI/2]])target(m,x,z,r);m.crate(.8,5.4,1.1);m.crate(10.8,6,1);
  deck(m,-1,-9,3,-3.4,3,'metal',0x9a9c90,.16);m.railing(-1,-3.4,3,-3.4,3);m.railing(3,-9,3,-3.4,3);m.railing(-1,-9,-1,-3.4,3);m.stairs(1,-14.1,'+z',0,3,1.6,'metal',0x9a9c90);
  // halls on each side
  two(m,-30,-27,-14,-16,{mat:'concrete',c,trim:t,flat:1,s:'',st:[-27.4,-17.08,'+x'],n:'d-18 W-25',e:'d-22',w:'d-20',s1:'W-26 W-18',e1:'W-23',p:[['z',-21.4,-26.7,-19.6,'d-24']]});m.house({x0:8,z0:-28,x1:24,z1:-17,mat:'brick',trim:t,fm:'concrete',s:'o12 W19.4',w:'d-24',e:'d-20',n:'d21',p:[['z',16.4,-27.7,-22,'']]});
  two(m,-29,16,-12,27,{mat:'brick',trim:t,flat:1,n:'d-26 W-19.6',e:'d19',w:'d20',s:'',n1:'W-24 W-16.4',e1:'W20',p:[['z',-20.6,16.3,23.6,'d18.6']]});two(m,7,17,24,28,{mat:'concrete',c,trim:t,flat:1,n:'d10 W18',w:'d22',e:'d20.6',s:'',n1:'W12.6 W20',w1:'W21'});
  m.house({x0:-33,z0:-9,x1:-23,z1:9,mat:'metal',c:0xa8a898,trim:0x5a4a3a,fm:'concrete',gable:'z',rm:'metal',rc:0x9c8c78,pitch:.4,e:'o-4.6 w4',w:'d3',n:'d-26',s:'d-30',bare:1});m.B(-30,0,-1,-27.6,1.3,2.6,'paint',0x7a8a5a);m.car(-28,-5.4,1,0x6a7a70,1);
  // silos and hopper
  silo(m,30,-22.6,2.7,12);silo(m,35.4,-21,2.5,11);silo(m,30.6,-28.6,2.3,10);for(const x of[27.4,35.4])for(const z of[-6.4,1.4])m.B(x-.35,0,z-.35,x+.35,5.2,z+.35,'concrete',c);m.B(26.8,5.2,-7,36,5.6,2,'concrete',c);m.G(new THREE.CylinderGeometry(4,.9,3,4).rotateY(PI/4),'metal',0x9c9484,31.4,4.4,-2.4);m.col(29.6,3.2,-4,33.2,5.2,-.6,'metal');m.B(30.4,0,-3.4,32.4,1.2,-1.4,'concrete',c);
  m.truck(-3.6,-21.4,1,0x8a8a7a,0xa8a494);m.truck(17.6,-1.6,1,0x7a6a4a,0xa8a494);m.container(20.4,8.6,'x',0,0x6a7a5a,true);m.container(-18,-9.6,'z',0,0x8a5a3c);m.container(-5.4,14.4,'x',0,0x4a6a78);m.car(-17.4,7,1,0x5a4a3a);m.car(29,10.4,0,0x7a7a6a);m.barrier(-14.6,-13);m.barrier(4,12.4);m.wall('z',-4.6,19,27,0,2.4,.3,'concrete',c);m.wall('z',2.6,-29,-20,0,2.4,.3,'concrete',c);m.wall('x',14,27,35,0,2.4,.3,'concrete',c);m.crate(-35.6,13.6,1.2);m.crate(27,16.6,1.2);m.barrel(-20.4,12,0x8a5a3c);m.barrel(18.6,-11,0x8a5a3c);
  for(const[x,z,h]of[[-38,-24,8],[-36,-13,8],[-38.4,6,8.4],[-36.6,22,8],[-24,30.6,7.6],[-2,30.6,8],[14,31.4,7.6],[30.6,25,8.4],[38.6,10,8],[38.6,-9,8],[4.6,-31.4,8],[-10,-31,7.6],[26,-31.6,7],[-20,2.6,6.6],[19.4,-12.6,6.6]])m.tree(x,z,h);
  west(m,-39.6,[-29,-18,-6,0,11,17,28]);east(m,39.6,[-31,-15,-3,4,17,23,30]);m.spawn(-7,-27,PI);m.spawn(1,24,0);m.zone(0,-.4,0,4.6);m.zone(-25,-2.4);m.zone(31.4,4.6);m.zone(-20,20);m.zone(14,-21)}},

// ---- brick ruins under palm trees
{id:'lionsgate',place:'Hillah, Iraq',name:'Lion’s Gate',size:'Small',blurb:'Old brick ruins round a raised altar. Arches on every side, broken pillars to climb, and never more than a few steps to a fight.',
 theme:DESERT({sky:[0x5a8ab4,0xf0d8a8],sun:0xffdca8,fog:[0xe4c898,50,320],dir:[-.55,.6,.4]}),bounds:[-34,-26,34,26],kit:'mound lowwall ruin jars bags ammo hesco shrub lowwall',green:'dry',gap:4.1,
 build(m){const S=0xecc890,B2=0xe0b478;m.ground('sand',0xf4dcac);m.perimeter('stone',4.4,B2);m.patch(-13,-11,13,11,'paving',0xf0d8ac);
  // altar: three broad steps up to a platform
  for(let i=0;i<4;i++)m.B(-6.4+i*.5,0,-5.4+i*.5,6.4-i*.5,.3*(i+1),5.4-i*.5,'stone',S);m.B(-1.3,1.2,-1,1.3,2.35,1,'stone',B2);for(const[x,z,h]of[[-4,-3,3.6],[4,-3,2.1],[-4,3,2.2],[4,3,3.6]]){m.G(cyl(.36,.42,h,18),'stone',S,x,1.2+h/2,z);m.col(x-.38,1.2,z-.38,x+.38,1.2+h,z+.38,'stone')}
  // arches on the four approaches
  arch(m,-15,0,'z',3.6,3.8,1,'stone',S);arch(m,15,0,'z',3.6,3.8,1,'stone',S);arch(m,-4,-13.6,'x',3.2,3.6,1,'stone',B2);arch(m,4,13.6,'x',3.2,3.6,1,'stone',B2);arch(m,5,-13.6,'x',3.2,3.6,1,'stone',B2);arch(m,-5,13.6,'x',3.2,3.6,1,'stone',B2);
  const w=(ax,c,a,b,h=2.6)=>m.wall(ax,c,a,b,0,h,.6,'stone',B2,[],null);w('z',-15,2.8,9,3.4);w('z',-15,-9,-2.8,2);w('z',15,2.8,9,2);w('z',15,-9,-2.8,3.4);w('x',-13.6,-12,-6.6,3);w('x',-13.6,7.8,12.4,2);w('x',13.6,-12.4,-7.8,2);w('x',13.6,6.6,12,3);
  // corner halls
  m.house({x0:-30,z0:-22,x1:-18.6,z1:-12.4,mat:'stone',c:S,trim:B2,fm:'paving',flat:1,bare:1,s:'o-24',e:'d-15.6',n:'w-24',w:'d-19'});two(m,18.6,-22.6,31,-12,{mat:'stone',c:S,trim:B2,fm:'paving',flat:1,bare:1,st:[21,-21.52,'+x'],n:'',s:'d22 W27.6',w:'d-15.4',e:'d-15',s1:'W25',w1:'W-16'});two(m,-31,12,-18.6,22.6,{mat:'stone',c:S,trim:B2,fm:'paving',flat:1,bare:1,n:'d-22 W-27.6',e:'d15.4',w:'d15',s:'',n1:'W-25',e1:'W16'});m.house({x0:18.6,z0:12.4,x1:30,z1:22,mat:'stone',c:S,trim:B2,fm:'paving',flat:1,bare:1,n:'o24',w:'d15.6',s:'w24',e:'d19'});
  // north walk, a step up
  deck(m,-12,-23,12,-18.4,.6,'stone',S,.6);for(const x of[-9,3]){m.B(x,0,-18.4,x+4,.4,-17.9,'stone',S);m.B(x,0,-17.9,x+4,.2,-17.4,'stone',S)}for(const x of[-10.6,-5,.6,6.2,11])pillar(m,x,-19.4,x===.6||x===11?2.2:4.4,.4,'stone',S,x!==.6);
  for(const[x,z,h]of[[-20.6,-7,3.8],[-20.6,6.4,1.6],[20.6,7,3.8],[20.6,-6.4,1.6],[-9,18.4,3.6],[0,19.4,1.7],[9.6,18.6,3.6]])pillar(m,x,z,h,.45,'stone',S,h>2);m.G(cyl(.42,.42,3,18),'stone',S,-11.6,.42,8,.4,1,1,1,0,PI/2);m.col(-13,0,7.5,-10.2,.84,8.6,'stone');m.G(cyl(.42,.42,3,18),'stone',S,11.4,.42,-8,.4,1,1,1,0,PI/2);m.col(10,0,-8.6,12.8,.84,-7.4,'stone');
  m.truck(-26,.6,1,0x8a7c58,0x9a8c68);m.car(26.4,1.2,1,0x9a8c68,1);m.tank(-8.6,22.6,1.4,2.8,0xb0a07c);m.crate(-22.6,-3,1.2);m.crate(22.4,3,1.2);m.crate(9,-16,1.1);m.crate(-9.6,16,1.1);
  for(const[x,z,h]of[[-16.8,-15.4,7],[17,15.6,7],[-31,-7.6,7.4],[31.4,8,7.4],[14.4,-20.6,7],[-15.6,21,7],[13.6,21.6,6.6]])m.palm(x,z,h);
  west(m,-31.8,[-24,-10,-4,4,9.4,24]);east(m,31.8,[-24,-9.4,-4,4.4,10,24]);m.spawn(-15,-23.6,PI);m.spawn(5,24,0);m.zone(0,-7.6);m.zone(-24,-17);m.zone(24,17);m.zone(1,-20.6,.6);m.zone(24.6,-15.4)}},
];
