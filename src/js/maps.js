// The first twelve maps (the rest are in maps2.js). Each follows a classic close-quarters recipe: three lanes, a contested middle,
// raised windows over the lanes, and spawns that flip end to end.
import * as THREE from 'three';import {JET} from './world.js';import {MORE} from './maps2.js';import {LAST} from './maps3.js';
const FY=3.2;
const E=-Math.PI/2; // facing +x
const ends=(m,x,zs,y=0)=>m.sym(()=>{for(const z of zs)m.spawn(x,z,E,y)});
const SUNNY={sky:[0x2f6fb5,0xbcd4e4],sun:0xfff0d8,si:3.4,dir:[.5,.8,.35],env:.85,fog:[0xc3d3dc,70,420]};
const T=(o)=>({...SUNNY,...o});

export const MAPS=[
{id:'relay',place:'Sonoran Desert, Mexico',roofs:{n:.45,mat:'metal',tint:0xc8b8a0,pitch:.34},k:[1.4,1.55],wing:15,name:'Relay 9',size:'Medium',blurb:'Desert listening station. A two-floor control house splits the container yard from the motor pool.',
 theme:T({sky:[0x3f7db8,0xe6d3b0],sun:0xffe2b4,fog:[0xdcc9a6,60,380],dir:[.55,.62,.4],back:'mesa'}),bounds:[-34,-23,34,23],
 build(m){m.ground('sand');m.perimeter('concrete',4,0xd9ccb0);m.patch(-13,9,33.5,22.6,'asphalt',0xd8d0c0);m.patch(-9.8,-6.8,9.8,6.8,'concrete',0xcfc6b2);
  m.sym(()=>{ // side buildings
   m.house({x0:-26,z0:9,x1:-15,z1:19,f:2,c:0xd8c39a,st:[-22.3,17.95,'+x'],e:'d11.2 w15.5',n:'d-23.4 W-18.5',w:'d16.6 w11.5',s:'w-24',n1:'W-21.5',e1:'W12.4',w1:'w12',s1:'w-24.5',in:0xe8e2d0});
   m.crate(-17.2,12.8,1.1);m.crate(-24.8,10.4,.9);m.B(-20.8,FY,10.6,-19.2,FY+.95,11.4,'wood',0xa89070,1);
   m.wall('z',-13.2,-6.5,.6,0,2.5,.3,'concrete',0xd9ccb0);m.sandbags(-13.2,3.1,'z',3);m.sandbags(-29,-4,'z',3.6);m.barrel(-12.5,-7.2,0x8a3b26);m.barrel(-12.4,1.4);
   m.wall('x',4.6,-21.6,-15.6,0,2.4,.3,'concrete',0xd9ccb0);m.pole(-28.5,5.5,5.5)});
  m.house({x0:-9,z0:-6,x1:9,z1:6,f:2,mat:'concrete',c:0xe4dccb,twin:1,n:'d-5.4 w1.8',s:'d5.4 w-1.8',w:'d2.6 w-3',e:'d-2.6 w3',n1:'d-5 W5',s1:'d5 W-5',w1:'W0',e1:'W0',p:[['z',0,-5.7,-1.7,''],['z',0,1.7,5.7,'']]});
  m.sym(()=>{m.slab(-8.2,-7.7,-2,-6,3.2,.18,'metal',0x8d8f8c);m.railing(-8.2,-7.7,-2,-7.7,3.2);m.railing(-8.2,-7.7,-8.2,-6,3.2);m.railing(-2,-7.7,-2,-6,3.2);m.crate(-6.4,.9,.95);m.B(-6.2,FY,-1.1,-4.4,FY+.9,.1,'steel',0xb8bcb8)});
  m.container(-20,-17,'x',0,0x8f4a34);m.container(-19.4,-17,'x',2.6,0x3f6076);m.container(-11.5,-14,'z',0,0x5d6b3e);m.container(-2.5,-17,'x',0,0xb07a35,true);m.container(6,-13,'z',0,0x44687a);m.container(9.5,-20.6,'x',0,0x8f4a34);
  m.crate(1.6,-11,1.2);m.crate(2.6,-12.2,1.2);m.crate(1.9,-11.5,.9,1.2);m.crate(-7,-20.5,1.2);m.barrel(-15.7,-14.2,0xa88b2c);
  m.truck(2,16.2,0);m.car(11.5,12.5,1,0xb9b2a0,1);m.container(24,17.5,'x',0,0x3f6076);m.barrier(-6,12);m.barrier(-3.4,12);m.tank(17.5,20.2,1.5,3.2);m.crate(-9.5,19.8,1.2);m.crate(-8.2,20,1.2);m.barrier(7.4,19.4,'z');
  m.sym(()=>{m.house({x0:-28,z0:-13.4,x1:-19.5,z1:-7.6,mat:'concrete',c:0xd2c4a6,trim:0x6a5a40,n:'d-26 w-21.8',s:'W-22.4',e:'d-11.6',w:'d-9.6'});m.B(-25.4,0,-11.2,-23.4,1,-10.2,'metal',0x7c8478,1)});
  m.awning(-13,15.2,-7.5,21.8,3,0xa99a78,0xb8aa88);dish(m,0,7,0,2.6);ends(m,-31.5,[-18,-10,-2,3,9,16]);ends(m,-12.5,[-20.5]);
  m.zone(0,0);m.zone(-3,-14.5);m.zone(6,12.8);m.zone(-20.5,13)}},

{id:'leeward',place:'Ionian Sea, Greece',k:[1.2,1.7],wing:8,name:'Leeward',size:'Small',blurb:'A superyacht at anchor. Bow to stern in seconds, two cabins, two side decks and nowhere to hide.',
 theme:T({sky:[0x1d64b0,0xa9d2ea],fog:[0xa9cfe2,90,600],back:'sea',env:.95}),bounds:[-33,-9,33,9],
 build(m){m.ground('deck');m.perimeter('rail');
  m.sym(()=>{m.house({mat:'smooth',x0:-21,z0:-5.8,x1:-7,z1:5.8,f:2,c:0xffffff,trim:0x2a3238,fm:'marble',ft:0xffffff,st:[-14.2,4.75,'-x'],w:'d-2.6 w2.8',e:'d2.4 W-2.6',n:'d-10 W-16',s:'w-10 w-13',w1:'W0',e1:'W0',n1:'d-18.5 w-12',s1:'w-10',p:[['z',-14,-5.5,.4,'d-3.6']],li:1.7});
   m.slab(-20.5,-8,-16.5,-5.8,3.2,.18,'deck');m.railing(-20.5,-8,-16.5,-8,3.2);m.railing(-20.5,-8,-20.5,-5.8,3.2);m.railing(-16.5,-8,-16.5,-5.8,3.2);
   m.sofa(-11.8,-4.7,-8.8,-3.7);m.B(-19.6,0,2.4,-17.6,.95,3.1,'wood',0x9a6a48,1);m.B(-12.6,FY,-3,-11,FY+.9,-1.2,'plain',0x2c4a5c,1);
   m.sofa(-25.5,-1.8,-24.2,1.8);m.B(-24.1,0,-2.2,-23.8,1.15,2.2,'chrome',0xd8dcde);m.crate(-28.6,-6.4,1);m.crate(-28.6,5.8,1.1);m.sofa(-30,-1.4,-28.8,1.4);m.B(-12.6,0,7.3,-10.8,1.05,8.4,'wood',0xc89a6a);for(const y of[2.75,5.95]){m.V(-21.12,y,-5.92,-6.88,y+.34,-5.8,'plain',0x1c2a34);m.V(-21.12,y,5.8,-6.88,y+.34,5.92,'plain',0x1c2a34);m.V(-21.12,y,-5.8,-21,y+.34,5.8,'plain',0x1c2a34);m.V(-7,y,-5.8,-6.88,y+.34,5.8,'plain',0x1c2a34)}m.V(-21.6,6.4,-6.3,-6.4,6.55,6.3,'plain',0xf6f6f2);m.V(-15.5,6.9,-4.2,-14.7,8.6,-3.8,'plain',0xf4f4f0);m.V(-15.5,6.9,3.8,-14.7,8.6,4.2,'plain',0xf4f4f0);m.V(-15.7,8.5,-4.4,-14.3,8.75,4.4,'plain',0xf4f4f0);m.G(new THREE.SphereGeometry(.7,20,14),'plain',0xffffff,-15,9.3,0);m.V(-15.4,8.75,2.4,-14.6,8.95,3.6,'chrome',0xd0d4d6)});
  // midships pool deck
  m.B(-3,0,-2.4,3,.55,2.4,'marble',0xffffff);m.V(-2.6,.55,-2,2.6,.57,2,'water');m.B(-.5,.55,-.5,.5,1.9,.5,'marble');m.sym(()=>{m.sofa(-4.9,4.3,-2.2,5.3);m.awning(-5.4,3.8,-1.6,7.4,2.5,0xf4efe4,0x2c5a74)});
  ends(m,-31.3,[-6.5,-3,3,6.5]);ends(m,-23,[-7.4,7.4]);ends(m,-5.8,[-7.8]);m.zone(0,-4.6);m.zone(-10.5,0);m.zone(10.5,0)}},

{id:'sunny',place:'Test Range 4, New Mexico',k:[1.3,1.5],wing:10,name:'Sunny Acres',size:'Small',blurb:'A mock suburb on a test range. Two houses stare at each other across a blocked street.',
 theme:T({sky:[0x3a86c8,0xd6e4e6],fog:[0xd5dcd6,60,380],back:'mesa'}),bounds:[-26,-17,26,17],
 build(m){m.ground('grass',0xe6e2c8);m.perimeter('fence',2.6,0xf2ede0);m.patch(-6.5,-17,6.5,17,'asphalt');m.sym(()=>{m.patch(-8.6,-17,-6.5,17,'concrete',0xe2ddd0)});
  for(let z=-15;z<16;z+=3.4)m.line(-.07,z,.07,z+1.7,0xdcc25a);
  const H=(c,rc)=>{m.house({mat:'siding',x0:-19,z0:-7,x1:-9.5,z1:6,f:2,c,rc,gable:'z',fm:'wood',ft:0xd8b890,st:[-17.9,.6,'-z'],e:'d-4.4 W2.6',w:'d3.6 w-3.4',n:'w-13',s:'d-12.5',e1:'W-3.6 W2.8',w1:'d3.4',n1:'w-13',s1:'w-14',p:[['x',1.4,-16.4,-9.8,'o-12.6']]});
   m.slab(-22,1.4,-19,5.4,3.2,.18,'wood',0xffffff);m.railing(-22,1.4,-22,5.4,3.2);m.railing(-22,1.4,-19,1.4,3.2);const h=m.stairs(-20.5,10.2,'-z',0,3.2,1.5,'wood',0xffffff);m.railing(-21.25,5.4,-22,5.4,3.2);m.railing(-19.75,5.4,-19,5.4,3.2);
   m.house({mat:'siding',x0:-18,z0:-15.6,x1:-10.5,z1:-9.4,c,rc,gable:'x',fm:'concrete',e:'o-12.5',w:'d-12.5',bare:1});m.B(-16.6,0,-15.1,-13,.95,-14.4,'wood',0xb89a70,1);m.crate(-12,-10.4,.9);
   m.B(-15.2,0,3.1,-12.4,.8,4.2,'plain',0x7a4438,1);m.B(-11.4,0,-1.7,-10,.95,0,'wood',0xc8a478,1);m.B(-12.6,FY,-5.8,-11.2,FY+.7,-3.6,'plain',0x9ab0b8,1)};
  H(0xf0d27a,0xb0d0c8);m.s=-1;H(0x8fc4c0,0xffffff);m.s=1;
  m.sym(()=>{m.hedge(-24.8,-6,-23.9,-1.4,1.2);m.tree(-23.4,12.6,5.4);m.crate(-22.6,-10.2,1.1);m.hedge(-9.2,8.6,-8.4,13.4,1.1);m.pole(-7.6,7.5,5);m.B(-15.6,0,10.4,-13,.75,11.5,'wood',0xc8a478,1)});
  m.truck(-2.2,3.4,1,0xd8d4c8,0xc85a3a);m.car(2.3,-4,1,0xe8c24a,1);m.car(3.6,9.6,1,0x3f7a8c);m.car(-3.8,-10.5,1,0xb8402f);m.barrier(0,14.6);m.barrier(0,-14.6);
  ends(m,-24.4,[-14,-8.5,2,8,15]);ends(m,-20.6,[13.5]);m.zone(0,-.3);m.zone(-14,-2);m.zone(14,2)}},

{id:'casa',place:'Amalfi Coast, Italy',roofs:{n:1,hip:1,mat:'roof',tint:0xffffff,pitch:.42},k:[1.4,1.5],wing:14,name:'Casa Alta',size:'Medium',blurb:'A hillside villa. Marble halls look over the courtyard fountain; the garden and motor court wrap the flanks.',
 theme:T({sky:[0x2b74bd,0xd0dfe4],sun:0xfff2dc,back:'hills',env:.95}),bounds:[-33,-24,33,24],
 build(m){m.ground('grass');m.perimeter('stucco',4,0xf2ead8);m.patch(-12,-9,12,9,'marble',0xf4ecdc);m.patch(-32.8,-23.8,32.8,-14,'cobble',0xe8ddc8);m.patch(-32,-2.5,-12,2.5,'tile',0xe8dcc4);m.patch(12,-2.5,32,2.5,'tile',0xe8dcc4);
  m.house({mat:'stucco',x0:-12,z0:9,x1:12,z1:19,f:2,c:0xfdf8ee,fm:'marble',ft:0xffffff,rc:0xffffff,st:[-9.3,17.9,'+x'],n:'o0 W-7.5 W7.5',s:'d6',w:'d12.5',e:'d14.5 w11',n1:'d0 W-6.5 W6.5',s1:'W5',w1:'w12',e1:'W14',p:[['z',4.5,9.3,18.7,'o13.8']]});
  m.slab(-4.5,6.8,4.5,9,3.2,.2,'marble');m.railing(-4.5,6.8,4.5,6.8,3.2);m.railing(-4.5,6.8,-4.5,9,3.2);m.railing(4.5,6.8,4.5,9,3.2);for(const x of[-4.2,4.2])m.B(x-.2,0,6.95,x+.2,3,7.35,'marble');
  m.B(-1.6,0,11.6,1.6,.95,12.6,'marble',0xd8c8b0);m.B(6.6,0,12,8.2,.8,14.8,'plain',0x6a4a3a,1);m.B(6,FY,11,7.6,FY+.95,13,'wood',0x8a6a4a,1);
  // fountain and courtyard
  m.B(-2.6,0,-2.6,2.6,.6,2.6,'marble',0xe8dcc8);m.V(-2.3,.6,-2.3,2.3,.62,2.3,'water');m.B(-.55,.6,-.55,.55,2.2,.55,'marble');m.sym(()=>{m.hedge(-9.5,-6.5,-5.5,-5.5,1.15);m.B(-10.6,0,2.6,-9.6,1,5.6,'stucco',0xf4ecdc);m.palm(-7.4,-3,6.5)});
  // garage and guest house
  m.house({mat:'stucco',x0:-11,z0:-20,x1:3,z1:-10,c:0xf4e6cc,fm:'concrete',n:'o-4',s:'d-8 w-2',e:'d-13',w:'o-15',p:[['z',-4,-19.7,-13.5,'']]});m.car(-7.6,-12.4,0,0xa8231c);m.B(-2.6,0,-19.4,1.8,.95,-18.7,'wood',0xffffff,1);
  m.house({mat:'stucco',x0:14,z0:-21,x1:25,z1:-8,f:2,c:0xfbf2e2,st:[24,-15.6,'+z'],w:'o-14.5 w-10',s:'d17',n:'d19',e:'w-19',w1:'W-14.5 W-18.5',s1:'W18',n1:'w17'});m.B(17,0,-15.6,19.4,.85,-14.6,'marble');
  m.house({mat:'stucco',x0:-26,z0:7,x1:-17,z1:20,f:2,c:0xfbf2e2,st:[-25,14,'-z'],e:'d14 w9.5',n:'d-20',w:'d17',s:'w-21',e1:'W12 w17.5',n1:'W-20',p:[['x',15.2,-23.5,-17.3,'d-21']]});
  // pool terrace on the east
  m.patch(16,6,30,21,'tile',0xf0e4cc);m.B(19,0,9,27,.3,17,'marble',0xe8dcc8);m.V(19.5,.3,9.5,26.5,.315,16.5,'water');m.B(22,.3,12.4,24,1.4,13.6,'marble');m.awning(15.5,7,18.4,11,2.6,0xf4efe4,0xc87a4a);m.B(15.8,0,8,18,.95,8.8,'wood',0xa07850,1);
  m.car(-19,-18,0,0x1c2226);m.car(9,-17,1,0xd8d4c8,1);m.sym(()=>{m.hedge(-28,-9.5,-20,-8.6,1.2);m.wall('z',-14.4,-5.6,-2.4,0,2.3,.3,'stucco',0xf4ecdc);m.B(-22.5,0,3.2,-19.2,1.05,3.9,'stucco',0xf4ecdc)});
  m.palm(-29,-19,7);m.palm(29,4,7);m.palm(28.6,20.5,6);m.tree(-29.5,20.8,5);m.tree(29,-20,5);m.hedge(-14.8,-13.5,-14,-9,1.2);
  ends(m,-31,[-15,-8,-3.5,3.5,9,15]);m.spawn(0,-22.5,Math.PI);m.spawn(0,21.5,0);m.zone(0,-5);m.zone(0,14);m.zone(-4,-15);m.zone(19,-13)}},

{id:'checkpoint',place:'Border crossing, Baja California',roofs:{n:.7,mat:'roof',tint:0xf0dcc8,pitch:.42},k:[1.4,1.55],wing:14,name:'Checkpoint Sur',size:'Medium',blurb:'Border crossing. The inspection station is the fight; rooftops and a gas stop watch the approach.',
 theme:T({sky:[0x4c86b6,0xe8d9bd],sun:0xffe6be,fog:[0xdccfb4,60,360],back:'mesa',dir:[-.45,.7,.5]}),bounds:[-33,-22,33,22],
 build(m){m.ground('asphalt',0xe2d9c6);m.perimeter('concrete',4.4,0xe0d4ba);m.patch(-32.9,-21.9,-10,-9,'sand');m.patch(10,9,32.9,21.9,'sand');
  // inspection canopy
  m.sym(()=>{m.B(-9,0,-3.2,-8.2,4.4,-2.4,'concrete',0xe8e2d2);m.B(-9,0,2.4,-8.2,4.4,3.2,'concrete',0xe8e2d2);m.house({x0:-6,z0:-5.4,x1:-1.6,z1:-1.2,c:0xe0e4de,trim:0x3a5a48,s:'w-4',n:'w-2.8',w:'d-3.6',e:'d-3',bare:1});m.barrier(-11.6,-1,'z');m.barrier(-11.6,4,'z');m.barrier(-4,3.6);m.crate(-1,5.6,1.05)});
  m.B(-10.5,4.4,-6.8,10.5,4.8,6.8,'metal',0xb8beb8);m.V(-10.6,4.35,-6.9,10.6,5,-6.78,'plain',0x2f6a4e);m.V(-10.6,4.35,6.78,10.6,5,6.9,'plain',0x2f6a4e);for(const x of[-6,0,6])m.lamp(x,4.32,0,0xfff0d8,2);
  m.sign('PUERTO SUR',0,5.6,6.92,0,7,1.1,{fg:0xf2ead8,bg:0x2f6a4e});m.sign('ALL VEHICLES STOP',0,5.6,-6.92,Math.PI,7,1.1,{fg:0xf2ead8,bg:0x2f6a4e});
  m.sym(()=>{m.house({x0:-26,z0:8,x1:-13,z1:18,f:2,c:0xe2a878,rc:0xffffff,st:[-22,16.9,'+x'],n:'d-22.5 W-17',e:'d14.6 w10.6',w:'d11',s:'w-24.5',n1:'d-22 W-16.5',e1:'W13',w1:'w12.5',p:[['z',-19,8.3,15.2,'d11']]});m.slab(-24.5,6.2,-19.5,8,3.2,.18,'wood');m.railing(-24.5,6.2,-19.5,6.2,3.2);m.railing(-24.5,6.2,-24.5,8,3.2);m.railing(-19.5,6.2,-19.5,8,3.2);
   m.B(-16.6,FY,10.6,-14.8,FY+.95,11.8,'wood',0xa88a68,1);m.crate(-15,16,1.1);m.wall('z',-20.4,-5.5,1.5,0,2.4,.3,'plaster',0xe8c89a);m.sandbags(-27.2,-1.4,'z',3.4);m.pole(-12.4,7,5.4)});
  // north: gas stop; south: bus and trucks
  m.house({x0:-9,z0:-20,x1:3,z1:-12,c:0xf0ead8,trim:0xa83226,s:'d-6 W0',w:'d-15.5',e:'d-17',n:'w-3',p:[['x',-16.4,-8.7,-3,'']]});m.sign('GAS · HIELO',-3,3.75,-11.9,0,5,.8,{fg:0xffffff,bg:0xa83226});m.B(7.4,0,-15.4,8.4,1.7,-14,'plain',0xa83226);m.B(7.4,0,-11.8,8.4,1.7,-10.4,'plain',0xa83226);m.car(10.4,-13,1,0x6a7a80);m.barrel(4.4,-12.7,0xa83226);
  m.truck(-6.5,13.5,0,0x8a8a7a,0xc8b890);m.car(4,17.4,0,0xe0d8c8,1);m.car(7.5,10.4,1,0x355a7a);m.container(-20,-15,'x',0,0x8f4a34,true);m.container(-14,-12.4,'z',0,0x3f6076);m.crate(-26,-12,1.2);m.crate(-25,-13.4,1.2);m.palm(12.5,20,6);m.palm(-29,-19.4,6.4);
  m.house({x0:15,z0:8.6,x1:26,z1:17,c:0xd8c8a4,trim:0x4a5a50,fm:'concrete',n:'o18.4 w23.4',w:'d12.4',e:'d14.8',s:'d21',p:[['z',21.4,13,16.7,'']]});m.B(17.4,0,14.4,19.6,1,15.4,'metal',0x7a8a80,1);
  ends(m,-31,[-17,-9,-4,3,9,16]);m.spawn(-4,20.4,0);m.spawn(4,-20.8,Math.PI);m.zone(0,0);m.zone(-3,-14.4);m.zone(0,14.5);m.zone(16,-12)}},

{id:'terminal',place:'Rotterdam, Netherlands',k:[1.4,1.55],wing:16,name:'Terminal Nine',size:'Medium',blurb:'High-speed rail hall. Fight along the platforms, through the parked train, or over the footbridge.',
 theme:T({sky:[0x4f88b4,0xcfdce2],si:3,dir:[.4,.75,-.5],back:'city',env:.8}),bounds:[-34,-21,34,21],
 build(m){m.ground('concrete',0xd2d4d2);m.perimeter('concrete',5,0xf0f2f2);m.patch(-33.9,-20.9,33.9,-9.5,'tile',0xf0ece2);m.patch(-33.9,9.5,33.9,20.9,'tile',0xf0ece2);
  // platforms with ramps of shallow steps at both ends
  m.sym(()=>{m.B(-24,0,-9.5,24,.8,-4.6,'tile',0xe4ded0);m.V(-24,.8,-5.1,24,.815,-4.7,'plain',0xdcb93a);for(let i=0;i<3;i++){m.B(-24.35-i*.35,0,-9.5,-24-i*.35,.6-i*.2,-4.6,'concrete');m.B(24+i*.35,0,-9.5,24.35+i*.35,.6-i*.2,-4.6,'concrete')}for(let i=0;i<3;i++)for(const x of[-17,0,17])m.B(x-2,0,-9.85-i*.35,x+2,.6-i*.2,-9.5-i*.35,'concrete');
   for(const x of[-21,-9.5,9.5,21]){m.B(x-.3,.8,-8.9,x+.3,6.6,-8.3,'plaster',0xf0f0ea);}m.V(-25,6.6,-10.2,25,6.85,-4.2,'metal',0xc8ccca);m.col(-25,6.6,-10.2,25,6.85,-4.2,'metal');for(const x of[-18,-6,6,18])m.lamp(x,6.5,-7.4,0xeef4ff,2);
   m.B(-15,.8,-8,-12.4,1.75,-7.3,'plain',0x2f6a8a,1);m.B(5,.8,-6.9,6.4,1.85,-6.2,'plain',0xd8dcd8,1);
   m.house({x0:-25,z0:-20.8,x1:-13,z1:-12.6,c:0xe8ecea,trim:0x2f4f66,s:'W-22 d-16.5',e:'d-17.4',w:'d-18.6 w-15',bare:1,p:[['z',-19,-20.6,-16.6,'']]});m.B(-17.6,0,-15.4,-14.6,1,-14.7,'marble');
   m.B(-6.5,0,-17.6,-2.6,1.1,-16.6,'marble',0xd8dcd8);m.B(-9.6,0,-14.4,-8.2,2.3,-13.6,'plain',0x2f4f66);m.B(4,0,-14.4,7.5,.5,-13.8,'wood',0xc8a478,1);m.B(9.4,0,-19,10.4,1.2,-16,'plain',0x5a7a4a);m.barrier(-29,-2,'z')});
  // train: walk-through cars down the middle, gaps between them
  const car=(x0,x1)=>{const c=0xdfe5e6;m.B(x0,.0,-1.6,x1,.8,1.6,'plain',0x24303a);for(const z of[-1.6,1.45]){m.wall('x',z+.075,x0,x1,.8,3.3,.15,'plain',c,[[x0+1.2,x0+2.9,.8,2.95],[x1-2.9,x1-1.2,.8,2.95],[x0+4,x1-4,1.75,2.75]],0x2f4f66,2)}m.B(x0,3.3,-1.6,x1,3.5,1.6,'plain',c);m.V(x0,1.2,-1.63,x1,1.45,-1.6,'plain',0xc8442e);m.V(x0,1.2,1.6,x1,1.45,1.63,'plain',0xc8442e);m.lamp((x0+x1)/2-2.5,3.24,0,0xeef4ff,1.4);m.lamp((x0+x1)/2+2.5,3.24,0,0xeef4ff,1.4);for(const s of[-1,1])for(const x of[x0+1.2,x1-2.9])for(let i=0;i<3;i++)m.B(x,0,s>0?1.6+i*.35:-1.95-i*.35,x+1.7,.6-i*.2,s>0?1.95+i*.35:-1.6-i*.35,'metal',0x9a9e9c);m.B(x0,.8,-1.45,x0+.1,3.3,-.6,'plain',c);m.B(x0,.8,.6,x0+.1,3.3,1.45,'plain',c);m.B(x1-.1,.8,-1.45,x1,3.3,-.6,'plain',c);m.B(x1-.1,.8,.6,x1,3.3,1.45,'plain',c)};
  car(-19,-4);car(4,19);m.sym(()=>{m.line(-34,-.8,-19,-.7,0x6a6a66);m.line(-34,.7,-19,.8,0x6a6a66)});
  // footbridge
  m.B(-1.6,4,-9.5,1.6,4.2,9.5,'metal',0xb0b6b4);m.railing(-1.6,-9.5,-1.6,9.5,4.2);m.railing(1.6,-9.5,1.6,9.5,4.2);m.sym(()=>{m.stairs(0,-15.8,'+z',0,4.2,2.4,'metal',0xb0b6b4)});
  m.sign('PLATFORM 9',-17,4.4,-4.1,0,5,.8,{fg:0xffffff,bg:0x2f4f66,glow:.5});m.sign('PLATFORM 9',17,4.4,4.1,Math.PI,5,.8,{fg:0xffffff,bg:0x2f4f66,glow:.5});
  ends(m,-32,[-17,-11,-6,0,6,12,17]);m.zone(0,0,0,3.5);m.zone(-5,-14.6);m.zone(5,14.6);m.zone(-11,0,.8,3.5)}},

{id:'backstreets',place:'Baltimore, Maryland',roofs:{n:.5,mat:'roof',tint:0xa8a4a4,pitch:.5},k:[1.45,1.55],wing:14,name:'Backstreets',size:'Medium',blurb:'Run-down blocks around a dry fountain. Tight alleys, laundromat windows and quick flanks.',
 theme:T({sky:[0x5d8bb0,0xd9dcd4],sun:0xffeed0,fog:[0xc8ccc4,50,300],back:'city',dir:[.35,.8,.5]}),bounds:[-31,-22,31,22],
 build(m){m.ground('asphalt');m.perimeter('brick',4.6,0xffffff);m.patch(-9,-8,9,8,'cobble',0xd8d0c4);
  m.B(-2.4,0,-2.4,2.4,.65,2.4,'concrete',0xd8d0c0);m.B(-.7,.65,-.7,.7,2.6,.7,'concrete',0xe2dac8);m.sym(()=>{m.B(-7.6,0,-5.8,-5.6,.95,-5.1,'concrete',0xcfc8ba);m.B(-7.6,0,-5.1,-6.9,.95,-3,'concrete',0xcfc8ba);m.tree(-6.4,5.6,5.2);m.pole(-8.6,-8,5.2)});
  m.sym(()=>{ // corner blocks
   m.house({x0:-24,z0:-19,x1:-11,z1:-8,f:2,mat:'brick',c:0xffffff,trim:0xcfc6b0,st:[-20,-18,'+x'],s:'W-19 d-13',e:'d-15 w-11',w:'d-10',n:'',s1:'W-19 w-13',e1:'W-12.5',w1:'w-12',p:[['z',-17.5,-15.8,-8.3,'d-11.6']]});m.B(-15.6,0,-12.6,-14.6,1.1,-9.8,'plain',0xe4e6e2);m.B(-22.6,0,-12,-21.4,1.1,-9.2,'plain',0xe4e6e2);m.B(-14.4,FY,-10.9,-12.4,FY+.9,-9.9,'wood',0x9a7a58,1);
   m.house({x0:-24,z0:4,x1:-13,z1:11,mat:'plaster',c:0xd8b48c,trim:0x4a5a50,n:'d-21.5 W-16.5',e:'d7.6',s:'d-16',w:'w7.5'});m.B(-19.4,0,6.4,-16.6,1,7.2,'wood',0xa08060,1);
   m.wall('x',14.6,-23,-15,0,2.6,.25,'brick',0xffffff,[],null);m.B(-12.4,0,14.6,-10,1.4,16.2,'paint',0x3f6a4a);m.wall('z',-10.6,11.5,14.4,0,2.4,.25,'brick',0xffffff,[],null);m.barrel(-25.4,-6.4,0x7a4a2a);m.crate(-25.2,1.6,1.1);m.B(-20.8,0,-4.6,-18.2,1.3,-3.2,'paint',0x4a6a7a)});
  m.house({x0:-6,z0:-20.5,x1:5,z1:-12,c:0xc8d0c4,trim:0xb8402f,s:'d-3.6 W1.8',w:'d-17',e:'d-15.5',n:'',f:1,p:[['x',-16,-3,2,'']]});m.sign('LAUNDROMAT',0,3.8,-11.9,0,5.4,.8,{fg:0xffffff,bg:0x2f5f8a});
  m.house({x0:-5,z0:12,x1:6,z1:20.5,mat:'brick',trim:0x2f3a34,n:'d3.6 W-1.8',e:'d17',w:'d15.5'});m.sign('BODEGA',0,3.8,11.9,Math.PI,4,.8,{fg:0xf2e2b0,bg:0x7a2a1f});m.B(-2.6,0,15.4,2.4,1.3,16.4,'wood',0xb8946a,1);
  m.car(-12.2,.4,1,0x7a3a2a);m.car(12.4,-.6,1,0x3a4a52);m.car(-1,-9.7,0,0xc8b89a,1);m.car(1,9.8,0,0x6a7a4a);
  ends(m,-28.6,[-18,-12,-2,3,8,18]);ends(m,-8.4,[-19.6]);m.zone(0,-5);m.zone(-.5,-14.2);m.zone(.5,14.2);m.zone(-20.5,-11)}},

{id:'flattop',place:'South Atlantic Ocean',k:[1.3,1.7],wing:22,name:'Flattop',size:'Large',blurb:'Carrier flight deck. Long sightlines past parked jets, broken up by the island tower and crated ordnance.',
 theme:T({sky:[0x4a7da8,0xc4d6df],si:3.1,fog:[0xb9ccd6,90,600],back:'sea'}),bounds:[-40,-19,40,19],
 build(m){m.ground('steel',0xd0d6da);m.perimeter('rail');for(let x=-38;x<38;x+=4)m.line(x,-3.1,x+2.4,-2.85,0xd8d4c4);m.line(-39,-12.2,39,-12,0xc8a43a);m.line(-39,12,39,12.2,0xa83a2c);
  m.house({x0:-6,z0:9.5,x1:9,z1:17.5,f:2,mat:'panel',c:0xc2c8cc,trim:0x6a7276,fm:'steel',imat:'panel',in:0xc2c8cc,st:[-3.5,16.5,'+x'],n:'d-3.6 w4',w:'d14.5',e:'d12',s:'',n1:'W-2.5 W4.5',w1:'d12.5',e1:'W13',lc:0xffe0c0});m.B(-2,6.95,11.4,5,9.2,15.4,'metal',0xb8bec2);m.V(-2.05,7.7,11.35,5.05,8.5,15.45,'plain',0x12191d);m.G(cyl(.2,.3,5),'paint',0xb8bec2,2.5,11.6,13.6);m.G(cyl(.05,.05,3),'chrome',0x9a9e9c,.5,10.6,12.4);
  m.slab(-9,10.4,-6,16,3.2,.18,'metal',0xa8aeb2);m.railing(-9,10.4,-9,16,3.2);m.railing(-9,10.4,-6,10.4,3.2);
  m.house({x0:-9,z0:-18,x1:5,z1:-11,mat:'panel',c:0xb2babf,trim:0x6a7276,fm:'steel',s:'o-6 W0',w:'d-14.5',e:'d-13.2',n:''});m.crate(-2.4,-16.4,1.2);m.crate(2.6,-13,1.1);
  jet(m,-19,-4.5,1);jet(m,17.5,4.2,-1);jet(m,1.5,-3.6,1,1);
  m.sym(()=>{m.container(-28,-14.4,'x',0,0x5a6a72);m.container(-17.5,-15,'z',0,0x76806a);m.container(-26,12.6,'z',0,0x6a7276,true);m.crate(-13.2,3.4,1.2);m.crate(-12,4.4,1.2);m.crate(-12.8,3.9,1,1.2);m.crate(-31,4,1.2);m.crate(-31,-6,1.2);m.crate(-22,6.4,1.1);m.B(-34.5,0,-1.6,-33.6,1.1,1.6,'paint',0xc8a43a);m.B(-16.6,0,10.2,-14,1.4,11.7,'paint',0xc8a43a);m.barrel(-10.8,-7.4,0xa83a2c);m.barrel(-10.2,-8.1,0xa83a2c);m.B(-10.5,0,7.4,-8.2,1.05,8.2,'metal',0x9aa2a6)});
  m.sym(()=>{m.B(-30,0,-8.5,-21.5,2.5,-8.2,'metal',0x8a949a);for(const x of[-29.4,-25.9,-22.4])m.V(x,0,-8.2,x+.3,2.3,-7.6,'metal',0x6a7276)});
  // raised ordnance lifts: a step up over the middle lane
  m.sym(()=>{m.B(-10.6,0,-2.3,-7.4,1.2,1.9,'steel',0x9aa6ac);m.stairs(-12.1,-.2,'+x',0,1.2,1.5,'steel',0xc8a43a);m.stairs(-5.9,-.2,'-x',0,1.2,1.5,'steel',0xc8a43a);m.crate(-9.8,-1.4,1.05,1.2);m.B(-10.6,1.2,1.4,-8.6,2.1,1.9,'paint',0xc8a43a)});
  ends(m,-37.5,[-15,-9,-3,3,9,15]);ends(m,-22,[-17]);m.zone(0,2.8);m.zone(-2,-14.5);m.zone(1,12.6);m.zone(-20,-9)}},

{id:'overpass',place:'Detroit, Michigan',roofs:{n:.35,mat:'metal',tint:0xa8a49c,pitch:.3},k:[1.3,1.6],wing:14,name:'Overpass',size:'Large',blurb:'A downtown freeway after the collapse. Climb the broken deck for the angle, or push the stores below.',
 theme:T({sky:[0x5f86a8,0xd8d2c4],sun:0xffe8cc,si:3.5,dir:[.7,.42,.3],fog:[0xc6c4bc,40,260],back:'city'}),bounds:[-38,-22,38,22],
 build(m){m.ground('asphalt');m.perimeter('concrete',4.6,0xc4beb0);m.sym(()=>{m.patch(-37.9,-21.9,37.9,-9,'concrete',0xc8c2b4)});for(let x=-36;x<36;x+=5)m.line(x,-.1,x+2.6,.1,0xd8d4c4);
  // broken deck crossing the street
  m.B(-6,3.4,-14,6,4.0,14,'concrete',0xc8c2b6);m.sym(()=>{m.B(-6,4,-14,-5.7,4.95,14,'concrete',0xd4cec2);for(const z of[-11,-2.6,8]){m.B(-4.6,0,z-.6,-3.4,3.4,z+.6,'concrete',0xc8c2b6)}m.B(-5.7,4,-14,-1.6,4.95,-13.7,'concrete',0xd4cec2);m.B(1.6,4,-14,5.7,4.95,-13.7,'concrete',0xd4cec2);
   m.stairs(0,-20,'+z',0,4,2.8,'concrete',0xc8c2b4);m.lamp(0,3.36,-6,0xffd9a8,1.4)});m.car(-3,3.5,1,0x6a2f2a);
  m.sym(()=>{m.B(-3.6,4,-6.4,-1.4,5.2,-2.2,'paint',0x7a8a90);m.B(1.8,4,-9.8,2.4,4.95,-7.4,'concrete',0xd4cec2)});
  m.sym(()=>{m.house({x0:-26,z0:-21.5,x1:-11,z1:-11,f:2,mat:'concrete',c:0xd8cfc0,trim:0x3a4448,st:[-22,-20.5,'+x'],s:'o-22 W-15.5',e:'d-13.2',w:'d-14',s1:'W-22 W-15',e1:'w-13.5',w1:'w-15',p:[['z',-18.4,-18.2,-11.3,'d-14.6']]});m.B(-16.6,0,-16.4,-13,1.05,-15.6,'marble',0xc8c8c0);m.B(-24,FY,-14.4,-22,FY+.95,-13,'wood',0x9a7a58,1);
   m.B(-17,0,-6.2,-12.2,1.1,-4.6,'concrete',0xb8b2a4);m.B(-15.8,1.1,-6,-13.6,1.9,-4.8,'concrete',0xb8b2a4);m.barrier(-28.6,-2.8,'z');m.barrier(-28.6,-.2,'z');m.pole(-9.4,-9.6,5.6);m.container(-31.5,-14.5,'z',0,0x7a5a3a);m.crate(-9.6,-6.2,1.1)});
  m.sym(()=>{m.house({x0:-27,z0:11.4,x1:-13.6,z1:20.4,mat:'brick',c:0xe8dccc,trim:0x3a4448,fm:'concrete',n:'d-16.4 W-22.4',e:'d17.6 w13.6',w:'d14.4',s:'',p:[['z',-20,14.6,20.1,'d16.6']]});m.B(-24.8,0,16.6,-22,1.05,17.4,'wood',0xa08464,1)});
  m.truck(-19,1.4,0,0x9a4a34,0xb8b2a4);m.car(-12,4.4,0,0xc8c4b8);m.car(18,-2.2,0,0x35566a,1);m.car(11.4,3.6,1,0x8a8a82);m.car(24.6,4.6,1,0x7a2a22);m.car(-24.8,-3.8,1,0x2a3034);
  m.sign('GRAND AVE  EXIT 9',-6.1,4.45,0,-Math.PI/2,7,1,{fg:0xf0ece0,bg:0x2a6a4a});m.sign('MARKET',18.5,3.9,10.9,Math.PI,5,.8,{fg:0xffffff,bg:0x9a3a2a});m.sign('PAWN',-18.5,3.9,-10.9,0,4,.8,{fg:0xf2d27a,bg:0x2a2a30});
  ends(m,-35.6,[-19,-10,-4,3,9,17]);ends(m,-8.5,[-19]);m.zone(0,0);m.zone(0,-1,4,3.6);m.zone(-15,-14);m.zone(15,14)}},

{id:'neon',place:'Macau, China',k:[1.4,1.55],wing:14,name:'Neon Plaza',size:'Medium',blurb:'A pleasure district at night. Club balconies, glowing storefronts and a long promenade through the middle.',
 theme:{sky:[0x0a1022,0x33506a],sun:0xb4d0e8,si:3.0,dir:[-.4,.8,.45],env:4.2,fog:[0x24384a,26,220],back:'citynight',night:1,exp:1.5,grade:{sat:.74,con:.24,lo:[.94,1.02,1.08],hi:[1.07,1,.92]}},bounds:[-32,-22,32,22],
 build(m){const hot=0xff4a86,cy=0x4ad8ff,am=0xffb45a;m.ground('tile',0x9a9ea8);m.perimeter('metal',4.6,0x7a8088);m.patch(-6,-22,6,22,'marble',0xb8b8c0);
  m.house({x0:-8,z0:-6,x1:8,z1:6,f:2,mat:'panel',c:0x8a909c,trim:0x2a2e38,fm:'marble',ft:0x9a9aa8,in:0x6a6a7a,st:[-3.4,-4.95,'+x'],n:'o-5.6',s:'o5.6 W0',w:'o1.6 ',e:'o-1.4 w3.8',n1:'W4',s1:'d-4 W3',w1:'W0',e1:'W1',lc:0xff7ab0,li:2.2});m.B(-3,0,.2,3,1.1,1.6,'plain',0x20242e);m.V(-3,1.1,.15,3,1.16,1.65,'emit',0x3aa8d8);m.B(3.6,FY,-.6,5.4,FY+.95,1,'plain',0x3a2a4a,1);m.slab(-6.6,6,-1.4,8.2,3.2,.18,'metal',0x8a909c);m.railing(-6.6,8.2,-1.4,8.2,3.2);m.railing(-6.6,6,-6.6,8.2,3.2);m.railing(-1.4,6,-1.4,8.2,3.2);
  m.sign('CLUB MIRAGE',0,5.7,6.1,0,8,1.2,{fg:hot,glow:3});m.sign('CLUB MIRAGE',0,5.7,-6.1,Math.PI,8,1.2,{fg:hot,glow:3});
  m.sym(()=>{m.house({mat:'stucco',x0:-26,z0:-20,x1:-12,z1:-9,f:2,c:0xb8bcc8,trim:0x2a2e38,fm:'marble',ft:0xa8a8b4,st:[-13.1,-13.2,'-z'],s:'o-22 W-16.5',e:'d-11 ',w:'d-13',s1:'W-21.5 W-16',e1:'W-13',w1:'w-14',p:[['z',-19,-19.7,-13.5,'']],lc:0xbfe4ff,li:1.8});m.B(-24.6,0,-16.8,-21,1.05,-16,'marble');m.B(-23.6,FY,-12.4,-21.6,FY+.9,-11.2,'plain',0x3a4a5a,1);
   m.house({mat:'stucco',x0:-25,z0:5,x1:-14,z1:12.5,c:0xb0a8b8,trim:0x2a2e38,fm:'tile',n:'d-22.4 W-17.5',e:'o8.8',s:'d-17',w:'w8.8',lc:0xffc890,li:1.9});m.B(-20.4,0,7.4,-17,1.05,8.2,'wood',0xa07850,1);
   m.B(-11.6,0,-3.6,-10.2,1.05,.2,'marble',0xa8a8b8);m.V(-11.6,.95,-3.6,-10.15,1,.25,'emit',cy);m.B(-20.6,0,-4.4,-17.4,.9,-3.2,'marble',0xa8a8b8);m.tree(-19,-3.8,4.2);m.B(-9.6,0,14,-6.8,1.1,15.2,'marble',0xa8a8b8);m.V(-9.65,.98,13.95,-6.75,1.03,15.25,'emit',hot);m.B(-20.6,0,16.4,-17.6,2.4,18.6,'plain',0x2a2e38);m.pole(-10,9.6,4.8,0xd8e4ff,2);m.pole(-28,-6.5,4.8,0xffd0a0,2.2);m.pole(-28,14.8,4.8,0xd8e4ff,2)});
  m.sign('NOODLE 88',-18.5,3.85,-8.9,0,6,.9,{fg:cy,glow:2.4});m.sign('ARCADE',18.5,3.85,8.9,Math.PI,5,.9,{fg:0x9aff7a,glow:2.4});m.sign('SUSHI BAR',-19,3.85,4.9,Math.PI,5,.9,{fg:am,glow:2.2});m.sign('RECORDS',19,3.85,-4.9,0,5,.9,{fg:0xc88aff,glow:2.2});
  m.B(-1.4,0,-14.6,1.4,1.1,-13,'marble',0xa8a8b8);m.B(-1.4,0,13,1.4,1.1,14.6,'marble',0xa8a8b8);m.car(5.4,-19,0,0x7a1a2a);m.car(-4.8,19,0,0x1a3a5a);
  m.sym(()=>{m.pole(-28.5,1.6,4.8,0xffd0a0,2.6);m.pole(-9.6,-19.6,4.8,0xd8e4ff,2.4);m.lamp(-17.5,3.9,-8.7,0xbfe4ff,2.4,false);m.lamp(-31.4,3.4,-10,0x9ab8ff,2,false);m.lamp(-31.4,3.4,8,0xffb0d0,2,false);m.lamp(-3.4,4.2,-21.4,0xffd0a0,2.4,false)});ends(m,-30,[-18,-10,-2,2,8,17]);m.spawn(-4,-19.6,Math.PI);m.spawn(4,19.6,0);m.zone(0,-3);m.zone(0,-15.6);m.zone(0,15.6);m.zone(-22,-12.6)}},

{id:'whiteout',place:'Svalbard, Norway',roofs:{n:.95,mat:'snow',tint:0xffffff,pitch:.55},k:[1.4,1.55],wing:14,name:'Whiteout',size:'Medium',blurb:'Arctic drill camp in a squall. Warm huts, frozen fuel tanks and a generator hall in the centre lane.',
 theme:{sky:[0x7f97aa,0xd3dde4],sun:0xf2f4ff,si:2.1,dir:[.6,.5,-.35],env:1,fog:[0xcdd8e0,22,150],back:'snow',snow:1,grade:{sat:.86,con:.3,lo:[.88,.99,1.12],hi:[1,1,.99]}},bounds:[-33,-22,33,22],
 build(m){m.ground('snow');m.perimeter('metal',4,0xb8c4cc);
  m.house({x0:-10,z0:-5.5,x1:10,z1:5.5,mat:'metal',c:0xb0563a,trim:0xe0e4e4,fm:'steel',imat:'metal',f:2,st:[-3.4,4.4,'+x'],n:'o-6 w1',s:'o6 w-3',w:'d-3 w2',e:'d3 w-2',n1:'W4 W-5',s1:'d-6',w1:'W0',e1:'W0',lc:0xffc080,li:1.8});m.B(-2.4,0,-2.6,2.4,1.9,-.6,'paint',0x4a6a5a);m.B(-7.6,0,1.4,-6.2,1.1,3.6,'paint',0xc8a43a);m.B(4,FY,-3.6,6,FY+1,-2.2,'wood',0xa88a68,1);
  m.slab(-8.6,5.5,-3.4,7.4,3.2,.18,'metal',0x9aa4aa);m.railing(-8.6,7.4,-3.4,7.4,3.2);m.railing(-8.6,5.5,-8.6,7.4,3.2);m.railing(-3.4,5.5,-3.4,7.4,3.2);
  m.sym(()=>{m.house({x0:-25,z0:9,x1:-13,z1:17.5,mat:'metal',c:0x4f7486,trim:0xe0e4e4,fm:'wood',ft:0xc8a884,f:2,st:[-20.6,16.45,'+x'],n:'d-22 W-16.5',e:'d12.4',w:'d13.5',s:'w-23',n1:'W-20.5 w-15',e1:'W12.5',w1:'w12',p:[['z',-19,9.3,15,'d11.2']],lc:0xffc080});m.B(-16.4,0,14,-14.4,.9,14.9,'wood',0xffffff,1);m.B(-23.8,FY,10.4,-22,FY+.8,12.2,'plain',0x5a4a3a,1);
   m.tank(-21,-15.6,2,3.8,0xe4e8ea);m.tank(-15.6,-16.6,1.7,3.4,0xe4e8ea);m.container(-23.6,-7.4,'x',0,0xb0563a,true);m.crate(-14.6,-9.4,1.2);m.crate(-13.4,-9.8,1.2);m.crate(-14,-9.5,1,1.2);m.B(-16.6,0,-2.4,-15.4,1.2,2.2,'snow');m.barrel(-12,3.6,0xb0563a);m.barrel(-11.6,4.6,0x4f7486);m.sandbags(-28,2.2,'z',3.4);m.pole(-12,7.6,5.2,0xffd9a8,2.4);m.tree(-29.6,-19.2,6.5,'pine')});
  m.container(-3.4,-14.4,'x',0,0x4f7486);m.container(4.6,-18.4,'x',0,0xb0563a);m.truck(2,14.4,0,0xb8402f,0xc8ced0);m.crate(-7.6,-10.2,1.2);m.B(-10.6,0,-19.4,-9,1.1,-15.4,'snow');m.B(6.5,0,-12.2,9.5,1.15,-10.8,'snow');m.B(-10,0,15.6,-8.4,1.15,19,'snow');m.crate(9.2,18.8,1.2);
  derrick(m,0,0,6.4);ends(m,-31,[-14,-8,-2,3,10,16]);ends(m,-11,[-20.6]);m.zone(-2,2.8);m.zone(0,-10.4);m.zone(0,10.6);m.zone(16.4,-12)}},

{id:'medina',place:'Fez, Morocco',roofs:{n:.2,hip:1,mat:'roof',tint:0xf0d8c0,pitch:.4},k:[1.4,1.5],wing:14,name:'Medina',size:'Medium',blurb:'Old-town souk. Covered market through the centre, rooftop windows above, alleys on both sides.',
 theme:T({sky:[0x3f80ba,0xead7b2],sun:0xffe2b0,fog:[0xe0cda8,60,340],back:'hills',dir:[-.5,.68,-.4]}),bounds:[-31,-23,31,23],
 build(m){const C=[0xecd6ac,0xe4c492,0xf2e4c8,0xd8b080];m.ground('cobble',0xf0e0c4);m.perimeter('plaster',4.6,0xe8d0a4);
  m.sym(()=>{m.house({x0:-9.5,z0:-10,x1:-2.6,z1:-2,f:2,c:C[0],trim:0x7a5a3a,st:[-8.45,-3.2,'-z'],e:'d-7.4 w-4',w:'d-5 ',s:'d-5',n:'w-6',e1:'W-6',s1:'W-5',w1:'w-4.6'});
   m.house({x0:-25,z0:-19,x1:-14,z1:-7,f:2,c:C[1],trim:0x2f6a7a,st:[-21.2,-17.9,'+x'],s:'d-21.5 W-16.6',e:'d-10 w-14.6',w:'d-10',n:'',s1:'W-19',e1:'W-12.5',w1:'w-10.6',p:[['z',-19.4,-15,-7.3,'d-10.4']]});
   m.house({x0:-24,z0:4,x1:-13,z1:14,c:C[2],trim:0x7a5a3a,n:'d-16.6 w-21',e:'d11 w6.6',s:'d-20',w:'d7',p:[['x',9,-23.7,-17,'']]});
   m.B(-17,FY,-10.6,-15.6,FY+.9,-9,'wood',0xa07a50,1);m.B(-16.4,0,-13.6,-14.7,.9,-12.4,'wood',0xa07a50,1);m.stall(-11.8,3.4,'z',0xb84a2f,0xf0e0c0);m.stall(-6.4,14.6,'x',0x2f6a7a,0xf0e0c0);m.stall(-.6,17.8,'x',0xc89a3a,0xf0e0c0);
   m.wall('x',-20.6,-12,-9,0,2.5,.3,'plaster',C[3]);m.wall('z',-11.6,-19,-13,0,2.7,.3,'plaster',C[3]);m.crate(-12.6,-11.4,1);m.crate(-26.4,1.2,1.1);m.barrel(-10.4,17.6,0x8a5a3a);m.palm(-27.5,17.4,6.4);m.palm(-11.4,9.6,5.6);m.B(-20.6,0,-2.4,-18,1,-1.4,'plaster',C[0]);m.B(-20.6,0,-1.4,-19.6,1,1.4,'plaster',C[0]);
   m.awning(-2.6,-9.5,2.6,-6.5,3.05,0xb84a2f,0xf0e0c0,false);m.stall(-.9,-14.2,'x',0x7a3a5a,0xf0e0c0)});
  // archway hall in the centre
  m.sym(()=>{m.B(-2.6,2.9,-2,2.6,3.4,-1.2,'plaster',C[0])});m.B(-1.1,0,-.8,1.1,.75,.8,'tile',0x5a9ab0);m.B(-.3,.75,-.3,.3,1.9,.3,'marble');m.car(-5.4,-19.6,0,0xc8b48a,1);m.car(6,20.4,0,0x5a7a86);
  ends(m,-28.8,[-19,-12,-5,4,10,19]);m.spawn(8,-20.8,Math.PI);m.spawn(-8,20.8,0);m.zone(0,-4.4);m.zone(0,-16.4);m.zone(0,16.2);m.zone(-18,7)}},
...[...MORE,...LAST].map(m=>({...m,fresh:1}))];
const cyl=(a,b,h,n=16)=>new THREE.CylinderGeometry(a,b,h,n);
function dish(m,x,y,z,r){x=m.X(x);z=m.Z(z);m=m.w;const p=[];for(let i=0;i<=12;i++){const t=i/12;p.push(new THREE.Vector2(r*t,.42*r*t*t))}for(let i=12;i>=0;i--){const t=i/12;p.push(new THREE.Vector2(r*t+.02,.42*r*t*t-.06))}
  m.G(cyl(.35,.5,1.6),'paint',0xd8d8d0,x,y+.4,z);m.G(new THREE.LatheGeometry(p,40),'paint',0xf0eee6,x,y+1.6,z,.6,1,1,1,.7);m.G(cyl(.03,.03,1.9,6),'chrome',0xb8bab8,x+.45,y+2.4,z+.65,.6,1,1,1,.7);m.G(new THREE.SphereGeometry(.16,10,8),'plain',0x33383a,x+.72,y+3.1,z+1.04)}
function derrick(m,x,z,y){x=m.X(x);z=m.Z(z);m=m.w;const H=11,w=2.6;for(const a of[-1,1])for(const b of[-1,1]){m.G(cyl(.07,.1,H+.3,6),'paint',0xb8402f,x+a*w*.3,y+H/2,z+b*w*.3,0,1,1,1,-b*.09,a*.09)}for(let i=0;i<7;i++){const t=i/7,q=w*(1-t*.75)*.52;for(const s of[-1,1]){m.G(new THREE.BoxGeometry(q*2,.07,.07),'paint',0xb8402f,x,y+H*t+.2,z+s*q);m.G(new THREE.BoxGeometry(.07,.07,q*2),'paint',0xb8402f,x+s*q,y+H*t+.2,z)}}}
function jet(m,x,z,s,short){x=m.X(x);z=m.Z(z);m=m.w; // parked strike fighter, nose toward +x*s
  const L=short?9:12,g=0x8d979d,k=s*m.s;const c=(a,b,y0,y1,e,f)=>m.col(x+Math.min(a*s,b*s),y0,z+e,x+Math.max(a*s,b*s),y1,z+f,'metal');c(-L*.42,L*.3,1.05,2.3,-.75,.75);c(-L*.3,L*.02,1.45,1.75,-4,4);for(const q of[[L*.26,0],[-L*.12,-1.2],[-L*.12,1.2]]){c(q[0]-.16,q[0]+.16,0,1.1,q[1]-.12,q[1]+.12);m.G(cyl(.3,.3,.2,16),'plain',0x1a1a18,x+q[0]*s,.3,z+q[1],0,1,1,1,Math.PI/2);m.G(cyl(.06,.06,1,8),'chrome',0xd0d4d4,x+q[0]*s,.8,z+q[1])}
  const body=new THREE.LatheGeometry([[0,-.52],[.42,-.5],[.62,-.38],[.72,-.1],[.7,.1],[.5,.3],[.24,.44],[.03,.52],[0,.52]].map(p=>new THREE.Vector2(p[0],p[1]*L)),24);body.rotateZ(-Math.PI/2);const f=s>0?0:Math.PI;m.G(body,'paint',g,x,1.7,z,f,1,.92,1.05);
  const can=new THREE.SphereGeometry(1,20,12);m.G(can,'plain',0x1a2226,x+L*.2*s,2.2,z,f,1.35,.42,.42);
  const wing=(p,t)=>{const h=new THREE.Shape();p.forEach((q,i)=>i?h.lineTo(...q):h.moveTo(...q));const e=new THREE.ExtrudeGeometry(h,{depth:t,bevelSize:.03,bevelThickness:.03,bevelSegments:1});e.rotateX(Math.PI/2);return e};
  for(const d of[-1,1]){m.G(wing([[L*.12,.5*d],[-L*.2,4.2*d],[-L*.3,4.2*d],[-L*.3,.5*d]],.09),'paint',g,x,1.65,z,f);m.G(wing([[-L*.34,.4*d],[-L*.46,2.1*d],[-L*.52,2.1*d],[-L*.5,.4*d]],.07),'paint',g,x,1.65,z,f);const t=wing([[-L*.28,0],[-L*.44,1.9],[-L*.5,1.9],[-L*.48,0]],.08);t.rotateX(-Math.PI/2);m.G(t,'paint',g,x,1.9,z+d*.75,f,1,1,1,d*(s>0?1:-1)*.28)}
  m.G(cyl(.42,.5,.7,20),'plain',0x2a2a28,x-L*.52*s,1.7,z,0,1,1,1,0,Math.PI/2)}

JET.f=jet;
