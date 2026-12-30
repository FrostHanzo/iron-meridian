import * as THREE from 'three';
import {World,FH} from './world.js';import {MAPS} from './maps.js';import {getMat,loadScans} from './textures.js';import {loadGunSkin} from './guns.js';
import {GUNS,PRIM,SEC,ATTS,PERKS,CAMOS,buildStats,IN,STREAKS as SK,canAtt,legal,HANDLE,FIRST,buildGun} from './guns.js';
import {SoldierView,loadSoldier,calibrate,lodGun} from './soldier.js';import {ViewModel} from './view.js';import {gear,GT,CALL} from './gear.js';
import {makeSky,backdrop,signMesh,FX} from './env.js';import {initAudio,play,listener,setVolume} from './audio.js';
import {cfg,inp,setup,lock,unlock,poll,rumble,took,clearHits,load,save,glyph} from './input.js';
import {hud,ui} from './ui.js';import {Streaks} from './streaks.js';import {Post} from './post.js';
import {NET,friends,share,leave as leaveNet} from './net.js';import * as PG from './progress.js';

const $=i=>document.getElementById(i),R=Math.random,clamp=(x,a,b)=>x<a?a:x>b?b:x,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),D=Math.PI/180,V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
// ---- movement constants, in engine units (inches) converted to metres ----
const GRAV=800*IN;
export const MV={speed:190*IN,sprint:1.5,strafe:.8,back:.7,crouch:.65,prone:.15,accel:9,air:1,fric:5.5,stop:100*IN,grav:800*IN,jump:Math.sqrt(2*800*39)*IN,sprintT:4,eye:[60*IN,40*IN,11*IN],h:[70*IN,50*IN,30*IN]};
export const NAMES=['Ortega','Vance','Kowalski','Reyes','Hale','Brandt','Okafor','Lindqvist','Marsh','Duval','Sato','Petrov','Ibarra','Quill','Rourke','Novak','Teague','Adeyemi','Castell','Whitlock'];
const DIFF=[{n:'Recruit',react:.62,err:3.7,turn:4.5,track:1,burst:.5,dmg:.7},{n:'Regular',react:.4,err:2.2,turn:7,track:1.6,burst:.7,dmg:.9},{n:'Hardened',react:.26,err:1.35,turn:10,track:2.4,burst:.9,dmg:1},{n:'Veteran',react:.15,err:.75,turn:15,track:3.6,burst:1,dmg:1}];
export const MODES={tdm:{n:'Team Deathmatch',lim:75,time:600,d:'First team to 75 kills, or the lead after ten minutes.'},hp:{n:'Hardpoint',lim:150,time:600,d:'Hold the moving zone. One point a second.'},dom:{n:'Domination',lim:200,time:600,d:'Capture and hold A, B and C. Each flag scores every five seconds.'},kc:{n:'Kill Confirmed',lim:75,time:600,d:'Kills only count when you pick up the tags.'},ffa:{n:'Free-for-All',lim:30,time:600,d:'Everyone is a target. First to 30.'},gun:{n:'Gun Game',lim:18,time:900,party:1,d:'Every kill swaps your gun for the next one. First through all 18 wins. Get knifed and you drop back one.'},sharp:{n:'Sharpshooter',lim:30,time:600,party:1,d:'Everyone gets the same random gun, and it changes every 45 seconds. First to 30 kills.'},gtdm:{n:'Team Deathmatch 9v9',base:'tdm',lim:100,time:600,n0:18,big:1,d:'18 players, nine a side. First team to 100 kills.'},gdom:{n:'Domination 9v9',base:'dom',lim:200,time:600,n0:18,big:1,d:'18 players fighting over A, B and C. First team to 200.'},gkc:{n:'Kill Confirmed 9v9',base:'kc',lim:90,time:600,n0:18,big:1,d:'18 players and a floor full of tags. First team to 90.'},ghp:{n:'Hardpoint 9v9',base:'hp',lim:200,time:600,n0:18,big:1,d:'18 players, one moving zone. First team to 200.'},snipe:{n:'Snipers Only',lim:50,time:600,party:1,d:'Bolt guns and pistols, nothing else. First team to 50 kills.'},inf:{n:'Infected',lim:18,n0:18,time:150,party:1,d:'18 players. One of them turns. Everyone they kill joins them. Survive until the clock runs out, but every new infection adds 30 seconds.'}};
let STREAKS=[];const pickStreaks=()=>{STREAKS=profile.streaks.map(id=>({id,...SK[id]})).sort((a,b)=>a.c-b.c)};
// ---- bullet penetration ----
// Depth in inches a round can cross, by material and by gun class [small, medium, large].
// Damage left = 1 - thickness / depth, summed over up to five surfaces, bodies included.
const DEPTH={wood:[8,14,18],leaf:[60,80,90],cloth:[99,99,99],rail:[99,99,99],glass:[30,40,50],stucco:[6.5,12,14.5],plaster:[6.5,12,14.5],siding:[8,14,18],plain:[8,14,18],sand:[2,6,8],snow:[4,9,12],grass:[2,6,8],metal:[3.2,8,10.5],steel:[2,4.5,7],paint:[2,4.5,7],concrete:[2,10,13],brick:[2.5,12.5,14],marble:[2,8,11],tile:[2,8,11],flesh:[20,33,45]};
const depthOf=(m,g)=>(DEPTH[m]||DEPTH.concrete)[g.pclass??1]*(g.pen||1);

let post=null,hurtF=0;let ST=null;const STW={mini:'reaper',gl:'thumper'};
let slK=0;
let running=false,ren,scene,cam,vm,W,fx,sky,sun,th,actors=[],me,G=null,time=0,nades=[],objs=[],hist=[],histT=0,kc=null,flashL,env,pmrem,previewOn=false;
export const state={get G(){return G},get W(){return W},get me(){return me},get actors(){return actors},get cam(){return cam},get ren(){return ren},get vm(){return vm},get fx(){return fx},get scene(){return scene},get hover(){return hovV},get ST(){return ST},get objs(){return objs},get drops(){return drops}};

// ================= actors =================
// free-for-all style modes keep a personal score
export const solo=m=>m==='ffa'||m==='gun'||m==='sharp',pts=a=>G&&G.mode==='gun'?a.gt||0:a.k;
const LADDER=['viper','anvil','falkner','marten','union','locust','vesper','drover','kolkov','mistral','dingo','patriot','bison','falcon','javelin','arbiter','rail','judge'];
const SHARP=PRIM.concat(['anvil','viper','judge']).filter(k=>GUNS[k].cls!=='Launcher');
const partyKit=a=>{if(!G)return null;if(G.mode==='gun')return[{id:LADDER[Math.min(a.gt||0,17)]}];if(G.mode==='sharp')return[{id:G.sharp}];if(G.mode==='inf')return a.team===1&&!a.armed?{0:{id:'viper'},bare:1,leth:'axe',ln:1,perks:a.isMe?['light','cond','reach','dex']:['cond','dex']}:{0:{id:G.sv},1:{id:G.sv2},perks:a.team===1?['light','cond','dex']:['scav','hands','steady'],leth:a.team===1?null:'semtex',ln:1};return null};
const SURV=['ural','vesper','tempest','breacher','drover','lancer','falkner','union','hammer'];
const bare=a=>G&&G.mode==='inf'&&a.team===1&&!a.armed;
// put a party kit in someone's hands; the infected carry an empty pistol and a knife
function giveKit(a,k,P){a.equip(k[0],k[1]||null,k.perks||P);if(k.bare){a.w.ammo=a.w.res=0}a.leth=k.leth||null;a.ln=k.leth?k.ln:0;a.tac=null;a.tn=0}
const BOLTS=['longbow','javelin','arbiter','outrider','rail'];
class Actor{
  constructor(name,team,isMe){Object.assign(this,{name,team,isMe,pos:V(),vel:V(),yaw:0,pitch:0,r:.34,h:MV.h[0],stance:0,eye:MV.eye[0],hp:100,alive:false,grounded:true,k:0,d:0,a:0,sc:0,sk:0,run:0,ads:0,sprinting:false,sprintLeft:4,spOut:0,next:0,shots:0,rel:0,relT:0,relE:false,raise:1,bolt:1,spread:0,kp:0,ky:0,kvp:0,kvy:0,stepOff:0,lastHit:-9,lastFire:-9,burst:0,dive:0,diveT:-9,landT:-9,jumpT:-9,mantle:null,melee:0,meleeHit:false,stepD:0,stun:0,dmgBy:{},leth:'frag',tac:'stun',ln:1,tn:1,nadeT:0,cook:0,nadeKind:null,brst:0,nshot:0,blind:0,sel:0,perks:{},earned:0,ready:[],respawn:0,cur:0,ws:[]});
    this.view=null}
  get w(){return this.ws[this.cur]}
  equip(p,s,perks=[]){const mk=(l)=>{const g=buildStats(l.id,l.atts||[]);if(perks.includes('steady')&&g.hip)g.hip=g.hip.map(v=>v*.65);if(perks.includes('stalk'))g.adsMove=Math.max(g.adsMove||0,.9);return{g,id:l.id,atts:l.atts||[],camo:l.camo||'none',ammo:g.mag,res:g.res}};this.ws=[p,s].filter(Boolean).map(mk);if(!this.ws.length)this.ws=[mk({id:'viper'})];this.cur=0;this.brst=0;this.perks={};for(const k of perks)this.perks[k]=1}
  eyePos(v=V()){const l=this.lean||0;return v.set(this.pos.x+Math.cos(this.yaw)*l,this.pos.y+this.eye,this.pos.z-Math.sin(this.yaw)*l)}
  dir(v=V(),kick=true){const y=this.yaw+(kick?this.ky*D:0),p=this.pitch+(kick?this.kp*D:0);return v.set(-Math.sin(y)*Math.cos(p),Math.sin(p),-Math.cos(y)*Math.cos(p))}
  enemy(o){return o!==this&&(this.team<0||o.team!==this.team)}
}
const quiet=a=>!a.isMe;
function setStance(a,s){if(a.stance===s)return true;const h=MV.h[s];if(h>a.h&&W.overlap(a.pos.x,a.pos.y+.02,a.pos.z,a.r,h))return false;a.stance=s;a.h=h;if(a.isMe)play('cloth',.25);return true}

// i: {x,z world wish dir (len<=1), fwd: -1..1 forward part, side, sprint, jump, ads}
function physics(a,i,dt){
  if(a.mantle){const m=a.mantle;m.t+=dt/m.d;const t=Math.min(1,m.t);const up=Math.min(1,t*1.55),f=Math.max(0,(t-.35)/.65);a.pos.set(m.a.x+(m.b.x-m.a.x)*f,m.a.y+(m.b.y-m.a.y)*(1-Math.pow(1-up,2)),m.a.z+(m.b.z-m.a.z)*f);a.vel.set(0,0,0);if(t>=1){a.mantle=null;a.grounded=true;const u=m.run?MV.speed*MV.sprint*.95:2.2;a.vel.set(-Math.sin(a.yaw)*u,0,-Math.cos(a.yaw)*u)}return}
  const g=a.w.g;let sp=MV.speed*G.r.speed/100*g.move*(a.perks.light?1.07:1);
  const wantS=G.r.run&&i.sprint&&i.fwd>.6&&a.stance===0&&!i.ads&&a.stun<=0;
  if(wantS&&a.sprintLeft>0&&(a.grounded||a.sprinting)){a.sprinting=true;a.sprintLeft-=dt}else{if(a.sprinting){a.spOut=a.perks.dex?.13:.26}a.sprinting=false;a.sprintLeft=Math.min(MV.sprintT*(a.perks.cond?2:1),a.sprintLeft+dt*(i.sprint&&a.sprintLeft<=.05?0:.9))}
  if(a.spOut>0)a.spOut-=dt;
  if(a.sprinting)sp*=MV.sprint;else{const L=Math.hypot(i.fwd,i.side)||1,ff=i.fwd/L,ss=i.side/L;sp*=Math.hypot(ff*(ff<0?MV.back:1),ss*MV.strafe)||1;sp*=[1,MV.crouch,MV.prone][a.stance];sp*=1+(g.adsMove-1)*a.ads}
  if(a.stun>0){a.stun-=dt;sp*=.42}
  const since=time-a.landT;if(since<.5&&a.grounded)sp*=.65+.7*since;
  let wl=Math.hypot(i.x,i.z),wx=wl?i.x/wl:0,wz=wl?i.z/wl:0;let ws=sp*Math.min(1,wl);const v=a.vel;
  if(a.dive){if(a.grounded&&time-a.diveT>.1){const q=Math.exp(-dt*5.2);v.x*=q;v.z*=q;if(time-a.diveT>.62||Math.hypot(v.x,v.z)<.6){a.dive=0;a.spOut=.22}}ws=0}
  else if(a.slide){const q=Math.exp(-dt*(a.grounded?1.45:.2));v.x*=q;v.z*=q;const el=time-a.slideT;if(el>.70||Math.hypot(v.x,v.z)<2.2||a.stance!==1)endSlide(a);ws=0}
  else if(a.grounded){const s=Math.hypot(v.x,v.z);if(s>.01){const c=Math.max(s,MV.stop),n=Math.max(0,s-c*MV.fric*dt)/s;v.x*=n;v.z*=n}}
  if(ws>0){const c=v.x*wx+v.z*wz,ad=ws-c;if(ad>0){const ac=Math.min(ad,(a.grounded?MV.accel:MV.air)*dt*Math.max(ws,MV.stop));v.x+=wx*ac;v.z+=wz*ac}}
  if(i.jump&&a.stun<=0){
    if(!tryMantle(a)&&a.grounded&&!a.dive){if(a.slide)endSlide(a),setStance(a,0);if(a.stance>0){setStance(a,a.stance===2?1:0)}else if(time-a.landT>.08){v.y=MV.jump*(time-a.landT<.45?.8:1);a.grounded=false;a.jumpT=time;if(a.isMe)play('cloth',.3)}}
  }else if(!a.grounded&&i.fwd>.6&&i.hold&&time-a.jumpT>.12)tryMantle(a);
  const wasG=a.grounded;v.y-=MV.grav*dt;a.hitWall=false;W.move(a,dt);
  if(a.grounded&&!wasG){const f=-a.landV;if(f>1.5){a.landT=time;play('land',Math.min(.8,f*.09),a.isMe?null:a.pos,5);if(a.isMe){hud.dip=Math.min(.16,f*.017);rumble(.2,.1,70)}if(f>9.6&&!a.perks.light)hurt(a,Math.min(95,(f-9.6)*24),null,{fall:1})}}
  if(a.pos.y<-20)hurt(a,999,null,{fall:1});
  // footsteps
  steps(a,dt);
  const e=MV.eye[a.stance]-(a.slide?.17:0);a.eye+=(e-a.eye)*(1-Math.exp(-dt*(a.dive||a.slide?16:11)));a.stepOff*=Math.exp(-dt*13)
}
function steps(a,dt){const v=a.vel,s=Math.hypot(v.x,v.z);if(a.grounded&&s>1.4&&!a.dive&&!a.slide){a.stepD+=s*dt;const L=a.sprinting?2.05:a.stance?1.5:1.7;if(a.stepD>L){a.stepD=0;const q=(a.sprinting?.5:a.stance?.1:.28);const m=W.gmat==='metal'||W.gmat==='steel';const dq=a.perks.dead?.3:1;if(a.isMe){play(m?'stepm':'step',q*.5*dq);if(!a.perks.dead&&a.sprinting)noise(a,90)}else play(m?'stepm':'step',q*dq*(me&&a.enemy(me)?(me.perks.aware?1.9:1.15):.5),a.pos,me&&me.perks.aware?4.6:3.4);if(a.remote&&!a.perks.dead&&a.sprinting)noise(a,90)}}}
// knee slide: tap crouch at a sprint. Keeps your speed, gun stays up, ends in a crouch.
function slide(a){if(!a.grounded||a.mantle||a.dive||time-(a.slideE??-9)<.35)return false;const l=Math.hypot(a.vel.x,a.vel.z);if(l<4||!setStance(a,1))return false;const s=MV.speed*MV.sprint*1.13*a.w.g.move*(a.perks.light?1.07:1);a.vel.x=a.vel.x/l*s;a.vel.z=a.vel.z/l*s;a.sprinting=false;a.slide=1;a.slideT=time;a.spOut=.12;play('cloth',.6,a.isMe?null:a.pos,5);play('land',.3,a.isMe?null:a.pos,5,1.5);if(a.isMe){sprTog=false;rumble(.15,.35,220)}
  for(let i=0;i<5;i++)fx.add(a.pos.x+(R()-.5)*.4,a.pos.y+.06,a.pos.z+(R()-.5)*.4,-a.vel.x*.06+(R()-.5),.3+R()*.4,-a.vel.z*.06+(R()-.5),.12,.7,.7,.72,.66,.56,.25);return true}
function endSlide(a){a.slide=0;a.slideE=time}
// aim at the edge of cover and you lean out past it
function leanTick(a,dt){let t=0;if(a.ads>.35&&a.grounded&&!a.slide&&!a.dive&&!a.mantle&&Math.hypot(a.vel.x,a.vel.z)<2.6){const y=a.pos.y+a.eye,fx0=-Math.sin(a.yaw),fz=-Math.cos(a.yaw),rx=Math.cos(a.yaw),rz=-Math.sin(a.yaw),x=a.pos.x,z=a.pos.z;if(W.ray(x,y,z,fx0,0,fz,1.35)){let bs=0;for(const s of[1,-1]){if(W.ray(x,y,z,rx*s,0,rz*s,.62))continue;const h=W.ray(x+rx*s*.46,y,z+rz*s*.46,fx0,0,fz,9),d=h?h.t:9;if(d>2.6&&d>bs){bs=d;t=s*.44}}}}a.lean=(a.lean||0)+(t-(a.lean||0))*(1-Math.exp(-dt*11));if(Math.abs(a.lean)<.002)a.lean=0}
function tryMantle(a){const fx=-Math.sin(a.yaw),fz=-Math.cos(a.yaw),p=a.pos;let top=-1;for(const d of[.55,.75]){const X=p.x+fx*d,Z=p.z+fz*d;W.each(X,Z,.05,b=>{if(X>b.x0-.05&&X<b.x1+.05&&Z>b.z0-.05&&Z<b.z1+.05&&b.mat!=='clip'){const h=b.y1-p.y;if(h>.5&&h<(a.grounded?1.5:1.25)&&h>top)top=h}});if(top>0){const y=p.y+top;for(const q of[.95,.7]){const tx=p.x+fx*q,tz=p.z+fz*q;for(const s of[0,1]){if(s<a.stance&&s===0&&a.stance>0)continue;if(!W.overlap(tx,y+.02,tz,a.r*.9,MV.h[s])&&!W.overlap(p.x,y+.02,p.z,a.r*.8,Math.min(1.1,MV.h[s]))){a.stance=s;a.h=MV.h[s];const run=a.sprinting&&top<1.2;a.mantle={run,t:0,d:(.3+top*.17)*(a.perks.dex?.72:1)*(run?.68:1),a:p.clone(),b:V(tx,y+.02,tz)};a.sprinting=false;cancelReload(a);if(a.isMe){play('cloth',.5);hud.mantle=1}return true}}}}}return false}

function cancelReload(a){a.rel=0;a.relT=0}
function reload(a){const w=a.w;if(a.rel||w.ammo>=w.g.mag||w.res<=0||a.melee||a.nadeKind||a.raise<1)return;a.relE=w.ammo===0;a.relT=0;a.relAdd=false;const sh=w.g.shell;if(sh){a.relN=Math.min(w.g.mag-w.ammo,w.res);a.relI=0;a.rel=sh[0]+sh[1]*a.relN+sh[2];a.relS=[];if(a.relE)a.relS.push([.96,'bolt']);return}a.relN=0;a.rel=w.g.rel[a.relE?1:0];const p=a.isMe?null:a.pos,v=a.isMe?.55:.4;a.relS=[[.16,'magout'],[.575,'magin']];if(a.relE)a.relS.push([.755,'bolt']);play('cloth',v*.4,p,4)}
// A swap is three parts: the old gun goes down, the new one comes up, and the first time a gun is ever drawn it is racked.
// Pressing swap again on the way down brings the same gun straight back (the reload cancel). A racking you interrupt
// is not used up, so it is still there for the next swap (a canswap).
const handle=(w,k)=>(HANDLE[w.g.cls]||HANDLE.SMG)[k];
function draw(a,to,r=0){const same=a.cur===to;a.cur=to;a.drop=0;a.raise=r;a.insta=r>.5&&!a.w.seen;a.first=!a.w.seen&&r<=.5;a.ads=0;a.bolt=1;a.brst=0;if(a.isMe){vm.setGun(a.w.id,a.w.atts,a.w.camo);if(!same)play('cloth',.45);hud.weapon(a)}if(a.view)a.view.setGun(a.w.id,a.w.atts,a.w.camo)}
const called=(a,k)=>{a.swK=k;a.swT=time};
function swap(a,to){if(!a.ws[to])return;
  // With equipment in hand: tactical then swap lines up the other gun, and swap again puts the equipment away and has that gun out at once (an instaswap).
  // From a plain hold it just goes back in the pouch. A frag stays out once the pin is gone.
  if(a.nadeKind){if(!a.isMe||a.nadeOut)return;if(a.nadeFrom===undefined&&a.nadeT<.26){a.nadeFrom=to;return}if(a.nadeKind==='frag'&&a.nadeT>=GT.frag.pin)return;const t=a.nadeFrom??a.cur,sw=a.nadeFrom!==undefined;a.nadeKind=null;a.nadeFrom=undefined;if(sw)called(a,'Instaswap');a.instaT=time;play('cloth',.4);draw(a,t,.78);return}
  if(a.isMe&&time-(a.instaT??-9)<.2){a.ghost=[time,to];return} // a double tap is one instaswap, not two swaps
  if(a.drop>0){if(to===a.swapTo&&!a.isMe)return;const k=a.drop;a.drop=0;a.raise=Math.max(0,1-k);if(a.raise<.02)a.raise=.02;return}
  if(a.cur===to)return;const nac=a.isMe&&a.rel&&a.relT<.17;a.brst=0;cancelReload(a);a.ads=0;
  if(nac){called(a,'Nac swap');draw(a,to,.7);return}
  a.swapTo=to;a.drop=a.raise<1?Math.max(.001,1-a.raise):.001;a.dropAt=time;if(a.isMe)play('cloth',.35)}

const o1=V(),d1=V();
function weaponTick(a,i,dt){const w=a.w,g=w.g;
  const hk=a.perks.hands?.5:1;
  if(a.drop>0){a.drop+=dt/(handle(w,0)*hk);a.ads=Math.max(0,a.ads-dt/.12);
    if(i.reload&&a.isMe&&time-a.dropAt<.14&&w.ammo<g.mag){called(a,'Nac swap');draw(a,a.swapTo,.7);return}
    if(a.drop>=1){called(a,a.ws[a.swapTo].seen?'Swap':'Canswap');draw(a,a.swapTo)}else if(!i.nade||!(i.nade==='leth'?a.ln>0&&a.leth:a.tn>0&&a.tac))return;else a.nadeFrom=a.swapTo,a.drop=0}
  else if(!a.nadeKind&&a.nadeFrom!==undefined){const t=a.nadeFrom;a.nadeFrom=undefined;if(t!==a.cur&&a.ws[t]){called(a,a.ws[t].seen?'Swap':'Canswap');draw(a,t,a.ws[t].seen?.45:0);return}}
  if(a.raise<1){const r0=a.raise;a.raise=Math.min(1,a.raise+dt/((handle(w,1)+(a.first&&g.cls!=='Streak'?FIRST:0))*hk));if(a.first&&r0<.46&&a.raise>=.46&&g.cls!=='Streak')play('bolt',a.isMe?.45:.25,a.isMe?null:a.pos,3);if(a.raise>=1){if(!a.insta)w.seen=true;a.insta=false;a.first=false;if(a.isMe&&time-(a.swT||-9)<2)a.swT=time}}
  if(g.streak&&w.ammo<=0&&w.res<=0&&!a.rel&&a.ws.length>1){a.ws.splice(a.cur,1);a.cur=-1;draw(a,0);return}
  const adsOk=i.ads&&!g.noads&&!a.sprinting&&!a.rel&&!a.melee&&!a.nadeKind&&!a.call&&!a.mantle&&a.raise>.6&&!a.dive&&!(g.scope&&a.bolt<.8&&false);if(adsOk&&a.ads<=0)a.adsAt=time;a.ads=clamp(a.ads+(adsOk?dt/g.ads:-dt/.18),0,1);
  a.spread=Math.max(0,a.spread-dt*2.6);
  // viewkick: velocity impulse per shot, constant acceleration back to centre
  for(const[p,v]of[['kp','kvp'],['ky','kvy']]){if(a[p]||a[v]){const q=a[p],c=g.cs*dt;a[v]-=Math.sign(q||a[v])*c;const n=q+a[v]*dt;if(q&&Math.sign(n)!==Math.sign(q)){a[p]=0;a[v]=0}else a[p]=n}}
  if(a.bolt<1){const b0=a.bolt;a.bolt=Math.min(1,a.bolt+dt/g.bolt);if(b0<.25&&a.bolt>=.25)play('bolt',a.isMe?.55:.4,a.isMe?null:a.pos,4)}
  if(a.rel){if(a.sprinting||a.melee){if(!a.relAdd||a.melee||a.sprinting)cancelReload(a)}else{a.relT+=dt;const t=a.relT/a.rel;while(a.relS.length&&t>=a.relS[0][0])play(a.relS.shift()[1],a.isMe?.6:.45,a.isMe?null:a.pos,4);if(a.relN){const sh=g.shell;while(a.relI<a.relN&&a.relT>=sh[0]+sh[1]*(a.relI+.7)){a.relI++;w.ammo++;w.res--;play('magin',a.isMe?.5:.35,a.isMe?null:a.pos,4,1.5);if(a.isMe)hud.ammo(a)}}
    else if(!a.relAdd&&t>=.62){a.relAdd=true;const n=Math.min(g.mag-w.ammo,w.res);w.ammo+=n;w.res-=n;if(a.isMe)hud.ammo(a)}if(t>=1)cancelReload(a)}}
  if(a.melee){a.melee+=dt/.62;if(!a.meleeHit&&a.melee>.2){a.meleeHit=true;meleeHit(a)}if(a.melee>=1)a.melee=0}
  if(a.call){callTick(a,i,dt);return}
  // grenades
  if(a.nadeKind){const T=GT[a.nadeKind],fr=a.nadeKind==='frag',t0=a.nadeT;a.nadeT+=dt*(a.perks.hands?1.35:1);if(!i.nadeHold)a.nadeRel=true;if(!a.nadeRel&&!a.nadeOut)a.nadeT=Math.min(a.nadeT,T.hold);
    if(t0<.30&&a.nadeT>=.30&&T.pin>.3)play('pin',a.isMe?.5:.3,a.isMe?null:a.pos,2);
    if(fr&&!a.nadeOut&&a.nadeT>=T.pin){const c0=a.cook;a.cook-=dt;if(a.isMe&&Math.ceil(c0)!==Math.ceil(a.cook)){play('ui',.35);hud.pulse=1}if(a.cook<=0){a.ln--;a.nadeKind=null;explode(a.eyePos(),a,'frag');return}}
    if(a.nadeT>=T.out&&!a.nadeOut){a.nadeOut=true;throwNade(a)}if(a.nadeT>=T.end){a.nadeKind=null;if(a.nadeFrom===undefined)a.raise=.5}return}
  if(i.melee&&!a.melee&&!a.mantle&&!a.dive){a.melee=.001;a.meleeHit=false;a.ads=0;play('knife',.5,a.isMe?null:a.pos,3);lunge(a);return}
  if(i.nade==='leth'&&a.isMe&&!a.melee&&!a.mantle&&!a.dive){const n=liveFrag(a);if(n){scene.remove(n.m);nades.splice(nades.indexOf(n),1);emit({t:'nx',id:n.id});a.brst=0;cancelReload(a);a.nadeKey='leth';a.nadeKind='frag';a.ln++;a.nadeT=GT.frag.hold-.14;a.cook=a.perks.hands?3.5:Math.max(.35,n.t);a.nadeRel=a.nadeOut=false;a.ads=0;a.raise=1;play('cloth',.6);return}}
  if(i.nade&&!a.melee&&!a.mantle&&!a.dive&&(i.nade==='leth'?a.ln>0&&a.leth:a.tn>0&&a.tac)){a.brst=0;cancelReload(a);a.nadeKey=i.nade;a.nadeKind=i.nade==='leth'?a.leth:a.tac;a.nadeT=0;a.cook=3.5;a.nadeRel=a.nadeOut=false;a.ads=0;if(a.isMe&&(a.raise<1||a.ghost)&&a.nadeFrom===undefined&&time-(a.swT||-9)<1)a.nadeFrom=a.ghost&&time-a.ghost[0]<.35?a.ghost[1]:a.cur;a.ghost=null;a.raise=1;play('cloth',.4,a.isMe?null:a.pos,2);return}
  if(i.reload)reload(a);
  if(!i.fire&&!a.brst)a.burst=0;
  const can=!a.sprinting&&a.spOut<=0&&!a.mantle&&!a.dive&&!(a.slide&&time-a.slideT<.16)&&!a.melee&&a.raise>=1&&a.bolt>=1;
  if(i.fire&&a.sprinting&&!g.burst||i.fireNew&&a.sprinting){a.sprinting=false;a.spOut=a.perks.dex?.13:.26}
  if(i.fireNew)a.fireQ=time;const tap=i.fireNew||(time-(a.fireQ??-9)<.09&&!g.auto);
  if((a.brst>0||(i.fire||tap)&&(g.auto||tap))&&can&&time>=a.next){
    if(a.rel){if(w.ammo>0&&a.relN&&a.relT>g.shell[0])cancelReload(a);else if(w.ammo>0&&a.relT/a.rel<.9||a.relAdd)cancelReload(a);else return}
    if(w.ammo<=0){a.brst=0;if(i.fireNew){play('empty',.5,a.isMe?null:a.pos,3);if(w.res>0)reload(a);else if(a.isMe&&a.ws.length>1)swap(a,(a.cur+1)%a.ws.length)}return}
    a.fireQ=-9;let rpm=g.rpm;if(g.burst){if(!a.brst)a.brst=g.burst;rpm=g.brpm}else if(g.burst0&&a.burst<g.burst0[0]-1)rpm=g.burst0[1];else if(g.ramp&&a.burst<g.ramp[0])rpm=g.ramp[1];
    a.next=(time-a.next<.03?a.next:time)+60/rpm;fire(a);a.burst++;
    if(g.burst){a.brst--;if(w.ammo<=0)a.brst=0;if(!a.brst)a.next+=g.bgap}
    if(g.every&&++a.nshot%g.every[0]===0){a.next=time+g.every[1];play('bolt',a.isMe?.5:.35,a.isMe?null:a.pos,4,.9)}}
  else if(w.ammo===0&&w.res>0&&!a.rel&&can&&time>a.next+.12&&(a.isMe||R()<.1))reload(a);
}
function fire(a){const w=a.w,g=w.g;w.ammo--;if(a.isMe)noteTrick(a);a.lastFire=time;a.shots++;if(!g.supp)a.ping=time;if(g.rocket)return rocket(a);
  a.eyePos(o1);const n=g.pellets||1,ads=a.ads>.95;const st=[1,.85,.75][a.stance];const mvk=clamp(Math.hypot(a.vel.x,a.vel.z)/4.5,0,1)*.5+(a.grounded?0:.7);const cone=g.pellets?(ads?g.adsSp:g.hip[0]):ads?0:clamp((g.hip[0]*st+(g.hip[1]-g.hip[0])*(mvk+a.spread))*(1-a.ads*.75),0,g.hip[1]*1.2);
  const mz=a.isMe||!a.view?null:a.view.muzzle(V());let hitE=null,head=false,dead=null,tot={};
  for(let k=0;k<n;k++){a.dir(d1);const s=cone*.5*D*Math.sqrt(R()),t=R()*6.283;const rt=V(Math.cos(a.yaw),0,-Math.sin(a.yaw)),up=V().crossVectors(rt,d1);const d=d1.clone().addScaledVector(rt,Math.cos(t)*s).addScaledVector(up,Math.sin(t)*s).normalize();
    const h=trace(o1,d,a,g);a.lastHitT=h.t;const from=mz||(a.isMe?cam.localToWorld(V(a.ads>.5?0:.09,a.ads>.5?-.05:-.09,-.7)):o1);
    if(k<3&&(a.isMe?a.shots%2===0||n>1:true)&&!(a.isMe&&a.ads>.9&&g.scope))g.rail?beam(from,h.p):fx.tracer(from,h.p);
    if(!a.isMe&&me&&me.alive&&k===0){const q=me.eyePos(V()).sub(o1),l=q.dot(d);if(l>2&&l<h.t+1&&q.addScaledVector(d,-l).length()<1.2)play('knife',.35,me.pos,5,2.4)}
    for(const q of h.hits){const e=tot[q.a.id]=tot[q.a.id]||{a:q.a,d:0,head:false,p:q.p,dir:d,t:q.t,wall:q.wall};e.d+=q.dmg;e.head=e.head||q.head;e.wall=e.wall&&q.wall}}let downed=0;
  for(const k in tot){const q=tot[k];const was=q.a.alive;hurt(q.a,q.d*(a.isMe?1:DIFF[G.diff].dmg),a,{head:q.head,gun:w.id,p:q.p,dir:q.dir,dist:q.t,wall:q.wall,trick:a.isMe?a.shotT:null});if(was&&!q.a.alive)downed++;if(a.isMe&&was&&!(G.r.heads&&!q.head))hud.hit(q.head,!q.a.alive)}if(downed>1&&n===1){addScore(a,100,'One bullet, two kills');if(a.isMe)hud.medal('One bullet, two kills')}
  if(!n0(g))ST.shot(a,o1,d1,a.lastHitT||60,g.dmg[0]*Math.min(n,3));
  const kk=1.28*(a.isMe?1:.6)*(ads?1:.75);a.kvp+=(g.vk[0]+R()*(g.vk[1]-g.vk[0]))*kk;a.kvy+=(g.vk[2]+R()*(g.vk[3]-g.vk[2]))*kk;if(a.kp===0)a.kp=1e-5;if(a.ky===0)a.ky=1e-5*Math.sign(a.kvy||1);a.spread=Math.min(1,a.spread+.22);
  if(g.bolt)a.bolt=0;const s=g.supp?'supp':g.snd;
  if(a.isMe){play(s,g.supp?.5:.85,null,6,1,g.supp?.06:.24);vm.shot(a.ads);hud.ammo(a);hud.shake=Math.min(1,hud.shake+(g.bolt?.8:.22));rumble(g.bolt||n>1?.9:g.cls==='LMG'?.5:.35,g.bolt?.7:.3,g.bolt?160:60);const c=cam;fx.shell(c.localToWorld(V(.17-.07*a.ads,-.085,-.46)),V(2.6+R()*1.2,1.5+R()*.9,.35).applyQuaternion(c.quaternion).add(a.vel),g.bolt||n>1);if(!g.supp)flash(c.localToWorld(V(.05,-.05,-1.4)),.75)}
  else{play(s,g.supp?.3:1,a.pos,g.supp?3:9,1,.05,!W.los(me?me.eyePos(V()):o1,o1));if(a.view){a.view.kick=1;const p=mz;if(!g.supp){for(let i=0;i<2;i++)fx.add(p.x,p.y,p.z,0,0,0,.34+R()*.2,.16,.05,7,3.6,1.1,1,1);flash(p,1.5)}fx.add(p.x,p.y,p.z,d1.x,.3,d1.z,.1,.4,.5,.5,.48,.45,.14)}if(n)noise(a)}
}
const n0=g=>!ST||g.rocket;
// ---- trick shots: what the player was doing at the moment the round left ----
function spin(a,dy,dt){if(Math.abs(dy)/dt>1.1){const s=Math.sign(dy);if(s!==a.spD){if(Math.abs(a.spin||0)>.6&&time-a.spT<.05&&Math.abs(dy)<.03)return;a.spin=0;a.spD=s}a.spin=(a.spin||0)+Math.abs(dy);a.spT=time}else if(time-(a.spT||-9)>.32)a.spin=0}
function noteTrick(a){a.shotT={deg:(a.spin||0)/D,air:!a.grounded||time-a.landT<.06,fell:a.grounded?0:Math.max(0,(a.topY??a.pos.y)-a.pos.y),ads:a.ads,adsFor:time-(a.adsAt??-9),scope:a.w.g.scope,sw:time-(a.swT??-9)<.75?a.swK:null}}
function trickName(q){if(!q)return null;const sp=Math.floor((q.deg+35)/180)*180;const p=[],fl=q.scope?(q.ads<.6?'no scope':q.adsFor<.55?'quickscope':''):'';if(q.sw&&q.sw!=='Swap')p.push(q.sw);if(sp>=180)p.push(sp);if(fl)p.push(fl);if(!p.length)return null;const pts=Math.min(500,(sp/360)*100+(q.sw&&q.sw!=='Swap'?50:0)+(fl==='no scope'?50:fl?25:0)+(q.air?25:0)+(q.fell>3?50:0));const n=p.join(' ');return{n:n[0].toUpperCase()+n.slice(1)+(q.fell>3?' off a ledge':q.air&&sp>=180?' in the air':''),pts:Math.round(pts/5)*5,ok:sp>=180||q.air&&(fl==='no scope'||q.sw&&q.sw!=='Swap')}}
function flash(p,i){flashL.position.copy(p);flashL.intensity=i*9;flashL.t=.045}
function noise(a,r2){if(r2&&a.perks.ghost)r2*=.4;for(const b of actors)if(!b.isMe&&b.alive&&b.enemy(a)&&!(G.jamThem>time&&b.enemy(me))&&b.pos.distanceToSquared(a.pos)<(r2||(a.w.g.supp?80:900))){if(!b.ai.heard||time-b.ai.heardT>1.4){b.ai.heard=a.pos.clone();b.ai.heardT=time}}}
// closest approach of a ray to a segment
function seg(o,d,ax,ay,az,bx,by,bz,r,max){const ux=bx-ax,uy=by-ay,uz=bz-az,wx=o.x-ax,wy=o.y-ay,wz=o.z-az;const b=d.x*ux+d.y*uy+d.z*uz,c=ux*ux+uy*uy+uz*uz,dd=d.x*wx+d.y*wy+d.z*wz,e=ux*wx+uy*wy+uz*wz,den=c-b*b;let s=den>1e-6?clamp((e-b*dd)/den,0,1):0;let t=b*s-dd;if(t<0)return-1;s=clamp((b*t+e)/(c||1),0,1);t=b*s-dd;if(t<0||t>max)return-1;const x=wx+d.x*t-ux*s,y=wy+d.y*t-uy*s,z=wz+d.z*t-uz*s;const q=x*x+y*y+z*z;return q<r*r?Math.max(0,t-Math.sqrt(r*r-q)):-1}
function hitActor(b,o,d,max){const p=b.pos,f=[-Math.sin(b.yaw),-Math.cos(b.yaw)];let hd;if(b.stance===2){hd=[p.x+f[0]*.3,p.y+.3,p.z+f[1]*.3];const t=seg(o,d,hd[0],hd[1],hd[2],hd[0],hd[1]+.05,hd[2],.14,max);if(t>=0)return{t,head:true};const s=seg(o,d,p.x,p.y+.18,p.z,p.x-f[0]*1.35,p.y+.14,p.z-f[1]*1.35,.24,max);return s>=0?{t:s,torso:true}:null}
  const H=b.eye;hd=[p.x+f[0]*(.07+b.eye*0),p.y+H+.03,p.z+f[1]*.07];const t=seg(o,d,hd[0],hd[1]-.03,hd[2],hd[0],hd[1]+.06,hd[2],.135,max);const s=seg(o,d,p.x,p.y+H*.62,p.z,p.x+f[0]*.04,p.y+H-.27,p.z+f[1]*.04,.27,max),l=seg(o,d,p.x,p.y+.12,p.z,p.x,p.y+H*.55,p.z,.21,max);
  if(t>=0&&(s<0||t<=s+.04))return{t,head:true};if(s>=0&&(l<0||s<=l+.05))return{t:s,torso:true};return l>=0?{t:l}:null}
function falloff(g,t){const u=t/IN,[a,b]=g.rng,[x,y]=g.dmg;return u<=a?x:u>=b?y:x+(y-x)*(u-a)/(b-a)}
const boxExit=(b,o,d)=>{let f=1e9;for(const[k,x]of[['x',d.x],['y',d.y],['z',d.z]])if(Math.abs(x)>1e-7)f=Math.min(f,((x>0?b[k+'1']:b[k+'0'])-o[k])/x);return Math.max(0,f)};
// follow one round until it stops: every body and every bit of cover on the way takes its share
function trace(o,d,a,g){const hits=[],seen=new Set();let org=o.clone(),done=0,mul=1,skip=null,wall=false,end=null;
  for(let n=0;n<=5;n++){const h=W.ray(org.x,org.y,org.z,d.x,d.y,d.z,160-done,skip),lim=h?h.t:160-done;let best=null;
    for(const b of actors)if(b.alive&&b!==a&&(a.enemy(b)||foul(a,b))&&!seen.has(b)){const q=hitActor(b,org,d,best?best.t:lim);if(q&&(!best||q.t<best.t))best={...q,b}}
    if(best){const t=done+best.t,p=org.clone().addScaledVector(d,best.t);fx.flesh(p,d);seen.add(best.b);hits.push({a:best.b,t,p,head:!!best.head,wall,dmg:falloff(g,t)*(best.head?g.head:best.torso?(g.torso||1):1)*mul});
      mul-=(best.head?7:best.torso?10:6)/depthOf('flesh',g);if(mul<=.03||n===5)return{hits,t,p};org=p.addScaledVector(d,.02);done=t+.02;continue}
    const p=org.clone().addScaledVector(d,lim);if(!h)return{hits,t:done+lim,p};
    const m=h.box.mat,N=V(h.nx,h.ny,h.nz),soft=m==='leaf'||m==='rail'||m==='cloth';if(!soft||n<1){fx.hit(p,N,m);if(!soft)fx.decal(p,N)}
    const L=boxExit(h.box,p,d),cs=Math.max(.2,Math.abs(d.dot(N))),inch=Math.max(1,h.box.thick!==undefined?h.box.thick===0?1:Math.min(L/IN,h.box.thick/cs):L/IN);
    mul-=inch/depthOf(m,g);if(mul<=.03||n===5||m==='clip')return{hits,t:done+h.t,p};
    const q=p.clone().addScaledVector(d,L);if(!soft){wall=true;let ex=V();const e=1e-3;if(Math.abs(q.x-h.box.x0)<e)ex.x=-1;else if(Math.abs(q.x-h.box.x1)<e)ex.x=1;else if(Math.abs(q.z-h.box.z0)<e)ex.z=-1;else if(Math.abs(q.z-h.box.z1)<e)ex.z=1;else ex.y=q.y>=h.box.y1-e?1:-1;fx.hit(q,ex,m);fx.decal(q,ex)}
    done+=h.t+L+.004;org=q.addScaledVector(d,.004);skip=h.box}
  return{hits,t:done,p:org}}
function beam(a,b){const d=b.clone().sub(a),l=d.length(),n=Math.min(70,l*1.6|0);for(let i=1;i<n;i++){const t=i/n,k=t*l*2.2;fx.add(a.x+d.x*t+Math.cos(k)*.035,a.y+d.y*t+Math.sin(k)*.035,a.z+d.z*t,(R()-.5)*.2,(R()-.5)*.2,(R()-.5)*.2,.035,.006,.35+R()*.25,.35,.75,1,.9,1)}}
function rocket(a){const d=a.dir(V()),p=a.eyePos(V()).addScaledVector(d,.9);const m=new THREE.Mesh(new THREE.CylinderGeometry(.025,.045,.42,10).rotateX(Math.PI/2),new THREE.MeshStandardMaterial({color:0x5a6236}));scene.add(m);objs.push({k:'rocket',t:0,m,p,arc:a.w.g.rocket===2,v:d.multiplyScalar(a.w.g.rocket===2?34:42).add(V(0,a.w.g.rocket===2?1.6:0,0)),a});play('mag',a.isMe?.9:1,a.isMe?null:a.pos,10,.7,.3);if(a.isMe){vm.shot(a.ads);hud.ammo(a);hud.shake=1.2;rumble(1,.8,220)}for(let i=0;i<8;i++)fx.add(p.x,p.y,p.z,-d.x*.06+(R()-.5),(R()-.5),-d.z*.06+(R()-.5),.2,1.2,.6+R()*.5,.6,.58,.54,.5);noise(a)}
function lunge(a){let b=null,bd=a.perks.reach?4.3:2.7;const f=a.dir(V(),false);for(const e of actors)if(e.alive&&a.enemy(e)){const q=e.pos.clone().sub(a.pos);const d=q.length();if(d<bd&&Math.abs(q.y)<1.3&&q.normalize().dot(V(f.x,0,f.z).normalize())>.8&&W.los(a.eyePos(V()),e.eyePos(V()))){b=e;bd=d}}if(b){const q=b.pos.clone().sub(a.pos);const d=Math.max(0,q.length()-.8);q.normalize();a.vel.x=q.x*d*6.5;a.vel.z=q.z*d*6.5;a.meleeT=b;if(a.isMe){a.yaw+=wrap(Math.atan2(-q.x,-q.z)-a.yaw)*.8}}else a.meleeT=null}
function meleeHit(a){let b=null,bd=a.perks.reach?2.7:2.1;const f=a.dir(V(),false);for(const e of actors)if(e.alive&&(a.enemy(e)||e!==a&&foul(a,e))){const q=e.pos.clone().sub(a.pos),d=q.length();if(d<bd&&Math.abs(q.y)<1.4&&(d<.7||q.normalize().dot(f)>.55)&&W.los(a.eyePos(V()),e.eyePos(V()))){b=e;bd=d}}if(b){play('stab',.8,a.isMe?null:a.pos,5);const p=b.eyePos(V());p.y-=.3;fx.flesh(p,f);hurt(b,135,a,{gun:'knife',p,dir:f});if(a.isMe){if(!G.r.heads)hud.hit(false,!NET.cl?!b.alive:G.r.hp<=130);rumble(.8,.4,120)}}}

let nadeN=0;const addNade=n=>{if(!n.net){n.id=(n.a.id)+'_'+(++nadeN);if(NET.live){if(own(n.a))emit({t:'nd',a:n.a.id,k:n.k,p:A3(n.p),v:A3(n.v),n:+n.t.toFixed(2),id:n.id});else n.net=1}}nades.push(n);return n};
const liveFrag=a=>nades.find(n=>n.k==='frag'&&!n.stuck&&n.t>.2&&n.p.distanceTo(a.pos)<2.1&&n.v.length()<8);
function throwNade(a){const k=a.nadeKind;if(k!=='mark')a.nadeKey==='leth'?a.ln--:a.tn--;const mk=k==='mark'?a.mkId:null;if(mk){a.ready.splice(a.ready.indexOf(mk),1);a.sel=0;hud.streaks(a,STREAKS)}const d=a.dir(V(),false),p=a.eyePos(V()).addScaledVector(d,.35),v=d.clone().multiplyScalar({axe:25,frag:17,semtex:17,shock:15}[k]||19);v.y+=k==='axe'?1.6:3.4;v.addScaledVector(a.vel,.5);const m=gear(k);if(m.userData.pin)m.userData.pin.visible=false;if(k!=='axe')m.scale.setScalar(1.25);scene.add(m);
  if(k==='shock'){const mine=nades.filter(n=>n.k==='shock'&&n.a===a);if(mine.length>1){const o=mine[0];scene.remove(o.m);nades.splice(nades.indexOf(o),1)}}
  if(a.isMe&&!mk)noteTrick(a);addNade({trick:k==='axe'&&a.isMe?a.shotT:null,p,v,k,a,t:k==='frag'?Math.max(.05,a.cook):k==='semtex'?2:k==='axe'?12:k==='shock'?60:k==='mark'?1.7:1.4,m,call:mk});play('knife',.3,a.isMe?null:a.pos,3);if(a.isMe)hud.ammo(a)}
function nadeTick(dt){for(let i=nades.length-1;i>=0;i--){const n=nades[i];n.t-=dt;if(n.k==='shock'&&n.stuck){n.arm=(n.arm||0)+dt;if(n.arm>.9){let hit=false;for(const b of actors)if(b.alive&&n.a.enemy(b)&&b.pos.distanceTo(n.p)<4.2&&Math.abs(b.pos.y-n.p.y)<2.2&&W.los(V(n.p.x+n.up.x*.2,n.p.y+n.up.y*.2,n.p.z+n.up.z*.2),b.eyePos(V())))hit=true;if(hit&&own(n.a)){shock(n.p,n.a);n.t=0;emit({t:'nx',id:n.id})}}if(n.t<=0){scene.remove(n.m);nades.splice(i,1)}continue}if(n.stuck){if(n.stuck.pos&&n.stuck.alive)n.p.set(n.stuck.pos.x,n.stuck.pos.y+n.stuck.eye*.7,n.stuck.pos.z);n.m.position.copy(n.p);if(n.t<=0){explode(n.p,n.a,n.k);scene.remove(n.m);nades.splice(i,1)}continue}
    const sp0=n.v.length();if((n.k==='axe'||n.k==='semtex')&&sp0>3&&!n.dead){const dd=n.v.clone().divideScalar(sp0);let hb=null;for(const b of actors)if(b.alive&&n.a.enemy(b)&&hitActor(b,n.p,dd,sp0*dt+.12)){hb=b;break}if(hb){if(n.k==='axe'){play('stab',.9,n.p,6);fx.flesh(n.p,dd);hurt(hb,200,n.a,{gun:'axe',trick:n.trick,p:n.p.clone(),dir:dd,dist:hb.pos.distanceTo(n.a.pos)});if(n.a.isMe)hud.hit(false,true);n.dead=1;n.v.multiplyScalar(.1)}else{n.stuck=hb;play('pin',.7,n.p,5);if(n.a.isMe)hud.medal('Stuck');continue}}}
    let left=dt;for(let k=0;k<3&&left>0;k++){const s=n.v.length();if(s<.05)break;const d=n.v.clone().divideScalar(s),h=W.ray(n.p.x,n.p.y,n.p.z,d.x,d.y,d.z,s*left+.06);if(!h){n.p.addScaledVector(n.v,left);break}const g=Math.max(0,h.t-.06);n.p.addScaledVector(d,g);left-=g/s;if(n.k==='semtex'){n.stuck={};play('pin',.5,n.p,4);break}const N=V(h.nx,h.ny,h.nz),q=n.v.dot(N);if(n.k==='shock'){n.stuck={};n.up=N;n.m.position.copy(n.p).addScaledVector(N,.06);n.m.quaternion.setFromUnitVectors(V(0,-1,0),N);play('pin',.7,n.p,4);break}n.v.addScaledVector(N,-1.42*q);n.v.multiplyScalar(h.ny>.5?.68:.55);if(Math.abs(q)>1.4)play('bounce',.4,n.p,3);left-=.001}if(n.stuck&&n.k==='shock')continue;n.v.y-=MV.grav*.72*dt;n.m.position.copy(n.p);n.m.rotation.x+=dt*n.v.length()*2;n.m.rotation.z+=dt*4;if(n.k==='mark')for(let q=0;q<2;q++)fx.add(n.p.x,n.p.y+.08,n.p.z,(R()-.5)*.7,1.2+R(),(R()-.5)*.7,.12,1,1.4,.95,.30,.12,.5);if(n.t<=0){if(n.k==='mark'){if(n.call)landed(n)}else if(n.k!=='axe')explode(n.p,n.a,n.k);scene.remove(n.m);nades.splice(i,1)}}}
// a planted spike goes off once: a crack of current that freezes anyone close enough to see it
function shock(p,a,nf){if(NET.live&&!nf){if(!own(a))return;emit({t:'sk',p:A3(p),a:a.id})}play('pistol',.9,p,10,2.1,.3);play('pistol',.5,p,8,.55,.3);flash(p.clone().add(V(0,.5,0)),34);for(let i=0;i<16;i++)fx.add(p.x,p.y+.25,p.z,(R()-.5)*7,R()*4,(R()-.5)*7,.05,.02,.25+R()*.3,.55,.85,1,1,1,5);
  for(const b of actors)if(b.alive&&(a.enemy(b)||b===a)){const e=b.eyePos(V()),d=e.distanceTo(p);if(d<5.5&&W.los(p.clone().add(V(0,.25,0)),e)){const f=(1-d/12)*(b.perks.mask?.35:1);b.stun=Math.max(b.stun,2.9*f);if(b.isMe)hud.stun=Math.max(hud.stun,2.2*f);if(a.isMe&&b!==a)hud.hit(false,false)}}}
function explode(p,a,k,big,tag,nf){if(NET.live&&!nf){if(!own(a))return;emit({t:'bm',p:A3(p),a:a.id,k,b:big?1:0,g:tag})}if(k==='flash'){play('pistol',1.2,p,16,1.25,.4);flash(p.clone().add(V(0,.4,0)),60);for(let i=0;i<5;i++)fx.add(p.x,p.y+.3,p.z,(R()-.5)*2,R()*2,(R()-.5)*2,.4,1.6,.5,.9,.9,.92,.5);for(const b of actors)if(b.alive&&(a.enemy(b)||b===a)){const e=b.eyePos(V()),q=p.clone().add(V(0,.25,0)),d=e.distanceTo(q);if(d<20&&W.los(q,e)){const lk=b.dir(V(),false).dot(q.sub(e).normalize());const f=(lk>.2?1:.35)*(1-d/24)*(b.perks.mask?.25:1);b.blind=Math.max(b.blind,3.6*f);if(b.isMe)hud.stun=Math.max(hud.stun,3.6*f);if(a.isMe&&b!==a)hud.hit(false,false)}}return}
  if(k==='stun'){play('pistol',1,p,12,.7,.3);for(let i=0;i<8;i++)fx.add(p.x,p.y+.3,p.z,(R()-.5)*3,R()*2,(R()-.5)*3,.6,2.4,.8+R()*.5,.7,.72,.75,.6);flash(p.clone().add(V(0,.5,0)),14);for(const b of actors)if(b.alive&&(a.enemy(b)||b===a)){const e=b.eyePos(V()),d=e.distanceTo(p);if(d<9&&W.los(p.clone().add(V(0,.25,0)),e)){const f=(1-d/11)*(b.perks.mask?.3:1);b.stun=Math.max(b.stun,3.4*f);if(b.isMe)hud.stun=Math.max(hud.stun,3.4*f);if(a.isMe&&b!==a)hud.hit(false,false)}}return}
  if(ST)ST.blast(p,big?6:4.5,big?500:260,a);fx.boom(p,big?1.5:1);play('boom',1,p,big?16:11,big?.8:1,.35);flash(p.clone().add(V(0,.8,0)),40);const rad=big?8.5:6.5,mx=200,mn=big?80:55;if(me){const d=me.pos.distanceTo(p);hud.shake=Math.min(2.4,hud.shake+clamp(2.6-d*.12,0,2.4));rumble(clamp(1-d/20,0,1),.5,260)}
  for(const b of actors)if(b.alive&&(a.enemy(b)||b===a||foul(a,b))){const e=V(b.pos.x,b.pos.y+b.h*.55,b.pos.z),d=e.distanceTo(p);if(d<rad&&(W.los(p.clone().add(V(0,.2,0)),e)||W.los(p.clone().add(V(0,.3,0)),b.eyePos(V())))){const was=b.alive;hurt(b,(mx+(mn-mx)*d/rad)*(b.perks.flak?.35:1),a,{gun:tag||(big?'strike':k),p:p.clone(),dir:e.clone().sub(p).normalize(),boom:1});if(a.isMe&&b!==a&&was)hud.hit(false,!b.alive)}}}

// ================= damage, scoring =================
export const slideOf=a=>slide(a);
// ================= custom match rules =================
// The list follows Black Ops 2's own custom game settings, with a few from the other games (sprint from CoD 4, speed and gravity).
const sec=v=>v>=60?`${v/60} minute${v===60?'':'s'}`:`${v} seconds`,pc=v=>v+'%',OO=[[1,'On'],[0,'Off']];
export const RULES={
  time:['Match','Time limit','How long the match lasts.',[[0,'Default'],...[60,120,180,300,450,600,900,1200,1800].map(v=>[v,sec(v)]),[1e9,'Unlimited']],0],
  score:['Match','Score limit','The score that wins the match. Gun Game and Infected keep their own.',[[0,'Default'],...[5,10,20,30,50,75,100,150,200,250,500].map(v=>[v,String(v)]),[1e9,'Unlimited']],0],
  size:['Match','Players a side','1 a side is a 1v1. With friends split between the teams, a small number means no bots.',[[0,'Default'],...[1,2,3,4,5,6,7,8,9].map(v=>[v,`${v} on ${v}`])],0],
  hc:['Match','Hardcore','30% health, friendly fire, and no crosshair, ammo counter or map unless a sweep is up.',[[0,'Off'],[1,'On']],0],
  hp:['Health and damage','Health','How much damage everyone can take. At 30% almost any hit is a kill.',[10,30,50,70,100,150,200,300].map(v=>[v,pc(v)]),100],
  regen:['Health and damage','Health recovery','How soon you start to heal after being hit: 2 seconds, 5 or 10.',[[2,'Fast'],[5,'Normal'],[10,'Slow'],[0,'None']],5],
  dmg:['Health and damage','Bullet damage','Changes guns only, not knives or explosives.',[25,50,75,100,125,150,200].map(v=>[v,pc(v)]),100],
  heads:['Health and damage','Headshots only','Nothing but a headshot does damage. Not used in Infected.',[[0,'Off'],[1,'On']],0],
  ff:['Health and damage','Friendly fire','Players can hurt their own team. Bots hold their fire around friends.',[[0,'Off'],[1,'On']],0],
  hm:['Health and damage','Hit markers','The mark and sound when you hit someone.',OO,1],
  resp:['Respawning','Respawn delay','How long you wait before you can come back.',[[0,'None'],[2.5,'2.5 seconds'],[5,'5 seconds'],[7.5,'7.5 seconds'],[10,'10 seconds'],[15,'15 seconds'],[30,'30 seconds']],0],
  kcam:['Respawning','Killcam','Replays each death from the other side.',OO,1],
  wep:['Weapons and gear','Weapons','Limits the match to one kind of gun. Your class swaps to one that fits.',[['','All'],['Sniper','Snipers only'],['Shotgun','Shotguns only'],['Pistol','Pistols only'],['SMG','SMGs only'],['Assault rifle','Assault rifles only'],['LMG','LMGs only']],''],
  eq:['Weapons and gear','Lethals and tacticals','Grenades, axes and shocks.',OO,1],
  perks:['Weapons and gear','Perks','Everyone plays without perks when this is off.',OO,1],
  stk:['Scorestreaks','Scorestreaks','Rewards for scoring without dying.',OO,1],
  lim:['Scorestreaks','Streak limits','How many can be up at once. Off lets the sky fill up.',[[1,'Black Ops 2 rules'],[0,'Off']],1],
  delay:['Scorestreaks','Delay at the start','Time before anyone can call a streak in.',[[0,'None'],[15,'15 seconds'],[30,'30 seconds'],[60,'1 minute'],[120,'2 minutes']],0],
  radar:['Movement and map','Map','Constant shows every enemy all the time.',[['','Normal'],['on','Constant'],['off','Hidden']],''],
  run:['Movement and map','Sprint','Turns sprinting on or off for everyone.',OO,1],
  speed:['Movement and map','Speed','How fast everyone moves.',[70,85,100,115,130,150].map(v=>[v,pc(v)]),100],
  grav:['Movement and map','Gravity','Lower gravity means higher, floatier jumps.',[[40,'Low'],[70,'Reduced'],[100,'Normal'],[130,'Heavy']],100]};
export const ruleOf=(r,k)=>r&&r[k]!==undefined?r[k]:RULES[k][4];
export const cleanRules=r=>{const o={};if(r&&typeof r==='object')for(const k in RULES){const v=RULES[k][3].find(q=>q[0]===r[k]);if(v&&v[0]!==RULES[k][4])o[k]=v[0]}return o};
export const ruleText=r=>Object.keys(cleanRules(r)).map(k=>[RULES[k][1],RULES[k][3].find(q=>q[0]===r[k])[1]]);
const fullRules=(r,m)=>{const o={};for(const k in RULES)o[k]=ruleOf(cleanRules(r),k);if(o.hc){o.hp=Math.min(o.hp,30);o.ff=1}if(m==='inf'){o.ff=0;o.heads=0;o.wep=''}if(m==='gun'||m==='sharp'||m==='snipe')o.wep='';return o};
// how many play: friends always fit, whatever the setting says
export function sizes(mode,rules,friendsN=0,split=false){const M=MODES[mode],q=ruleOf(cleanRules(rules),'size'),so=solo(mode)||mode==='inf',few=mode==='gun'||mode==='sharp';let sz=q||(few?4:(M.n0||12)/2);if(friendsN)sz=Math.max(sz,so?Math.ceil((friendsN+1)/2):split?Math.ceil((friendsN+1)/2):friendsN+1);return{sz,tot:solo(mode)&&!few&&!q?sz*2-1:sz*2}}
const wlist=w=>w==='Sniper'?BOLTS:Object.keys(GUNS).filter(k=>GUNS[k].cls===w&&!GUNS[k].streak);
function fitKit(p,q,bot){const w=G.r.wep;if(!w)return[p,q];const L=wlist(w),ok=z=>z&&L.includes(z.id),n=ok(p)?p:ok(q)?q:{id:bot?L[R()*L.length|0]:L[0],atts:[],camo:p&&p.camo||'none'};return[n,ok(q)&&q!==n&&q.id!==n.id?q:null]}
const gearOff=a=>{if(!G.r.eq){a.ln=a.tn=0;a.leth=a.tac=null}if(!G.r.perks)a.perks={}};
const foul=(a,b)=>G.r.ff&&a!==b&&(a.isMe||a.remote); // friendly fire counts for people, never for bots
// ---- how many streaks can be up at once ----
// Black Ops 2's own numbers: [in the whole match, per team]. The big ones allow a single one between both teams.
export const LIM={heli:[2,1],vtol:[1,1],lode:[1,1],hog:[1,1],strike:[1,1],dogs:[1,1],swarm:[1,1],escort:[1,1],seek:[3,3],dragon:[3,2],rc:[3,2],sentry:[8,4],guard:[8,4],agr:[4,2],care:[4,4],emp:[2,1]};
const LASTS={strike:11,hog:15,emp:20};
export const limText=k=>{const l=LIM[k];return!l?'':l[0]===1?'Only one can be up in the whole match.':l[0]===l[1]?`Up to ${l[0]} at once in the whole match.`:`Up to ${l[1]} at once for each team.`};
function upNow(k){const L=[],one=k==='dogs'||k==='swarm',tur=k==='sentry'||k==='guard';for(const o of objs){if(o.gone||!o.a)continue;const q=o.k==='seek'?o.tag==='swarm'?'swarm':'seek':o.k==='lode'&&!o.name?'':o.k==='care'&&o.down?'':o.k;if((q===k||tur&&(q==='sentry'||q==='guard'))&&!(one&&L.includes(o.a)))L.push(o.a)}for(const u of G.used)if(u.k===k&&time-u.t<LASTS[k]&&!L.includes(u.a))L.push(u.a);return L}
function crowded(a,k){const l=LIM[k];if(!l||!G.r.lim)return'';const T=!solo(G.mode),L=upNow(k),mine=L.filter(b=>!a.enemy(b)).length,mx=T?l[0]:Math.min(...l);if(k==='heli'&&upNow('vtol').length||k==='vtol'&&upNow('heli').length)return'Another helicopter is in the air';if(L.length>=mx)return l[0]===1||!T?`${SK[k].n} already in use`:'The match has as many as it can hold';if(T&&mine>=l[1])return l[1]===1?'Your team already has one up':'Your team has as many as it can hold';return''}
const usedNow=(a,k)=>{if(LASTS[k])G.used.push({k,a,t:time})};

function hurt(b,dmg,a,o){if(NET.live&&!(o&&o.net)){if(!own(a||b))return;if(NET.cl){if(b.alive&&G.phase==='play')NET.up0.send({t:'h',b:b.id,a:a?a.id:-1,d:+dmg.toFixed(1),o:{gun:o.gun,head:o.head?1:0,wall:o.wall?1:0,boom:o.boom,fall:o.fall,dist:o.dist,trick:o.trick,p:A3(o.p),dir:A3(o.dir)}});return}}
  if(o)o.full=b.hp>=99;if(!b.alive||!G||G.phase!=='play'&&G.phase!=='menu')return;
  {const r=G.r,gun=o&&GUNS[o.gun]&&!o.boom;if(r.heads&&a&&a!==b&&!(gun&&o.head))return;if(gun)dmg*=r.dmg/100;if(!(G.mode==='inf'&&o&&(o.gun==='knife'||o.gun==='axe')))dmg*=100/r.hp}
  b.hp-=dmg;b.lastHit=time;if(a&&a!==b)b.dmgBy[a.id]=(b.dmgBy[a.id]||0)+dmg;
  if(b.isMe){hud.hurt(a?a.pos:o.p,b);play('hurt',.6);rumble(.5,.5,90);const f=b.perks.tough?.35:1;b.kvp+=(30+R()*26)*f;b.kvy+=(R()-.5)*50*f;if(!b.kp)b.kp=1e-5}
  else if(b.remote)b.remote.send({t:'hu',hp:Math.round(b.hp),p:A3(a?a.pos:o.p),g:o.gun});
  else if(a&&b.ai){b.ai.heard=a.pos.clone();b.ai.heardT=time;b.ai.hitBy=a;b.ai.hitT=time;b.ai.shake=1}
  if(b.hp<=0)kill(b,a,o)}
const medal=(a,t)=>{if(a.isMe)hud.medal(t);else if(a.remote)a.remote.send({t:'md',n:t})};
function addScore(a,n,why,mom=1){if(NET.live){if(a.remote){a.sc+=n;a.remote.send({t:'pt',n,why,mom});return}if(NET.cl&&mom!==-1){NET.up0.send({t:'ps',a:a.id,n,why});if(!a.isMe)return}if(mom===-1)mom=1}a.sc+=n;const m=(a.perks.hard?1.25:1)*mom;const s0=a.run;a.run+=n*m;if(a.isMe){hud.score(n,why);STREAKS.forEach((s,i)=>{if(s0<s.c&&a.run>=s.c){if(a.ready.filter(q=>q===s.id).length>2)return;a.ready.push(s.id);a.sel=a.ready.length-1;hud.note(s.n+' ready',inp.pad?'D-pad right to use it':`Press ${i+3}`);play('streak',.5)}});const top=STREAKS.length?STREAKS[STREAKS.length-1].c:1e9;if(a.run>=top)a.run-=top;/* past the last one it starts over */hud.streaks(a,STREAKS)}else if(G.diff>0&&G.r.stk&&!partyKit(a)){const k=[1,.85,.62,.5][G.diff];for(const id of BOTSTK){const c=SK[id].c*k;if(s0<c&&a.run>=c)(a.bq=a.bq||[]).push({id,t:time})}}}
// bots hold a streak that has no room yet, and let it go if room never comes
function botCalls(){const cd=G.botCd=G.botCd||{};if(time<(cd.all||0)||G.el<G.r.delay)return;for(const a of actors){if(a.isMe||a.remote||!a.alive||!a.bq||!a.bq.length)continue;a.bq=a.bq.filter(q=>time-q.t<45);const q=a.bq.find(q=>time>(cd[q.id]||0)&&!crowded(a,q.id));if(q){a.bq.splice(a.bq.indexOf(q),1);cd[q.id]=time+(q.id==='heli'||q.id==='dogs'?110:50);cd.all=time+9;botStreak(a,q.id);return}}}
const BOTSTK=['uav','seek','cuav','strike','heli','dogs'];
function botStreak(a,id){usedNow(a,id);emit({t:'us',a:a.id,k:id});const foe=a.enemy(me);if(id==='uav'){if(foe)G.euav=time+30;else G.uav=Math.max(G.uav,time+30)}else if(id==='seek')drone(a,'seek');else if(id==='cuav')jam(a);else if(id==='strike')airstrike(a);else ST.use(a,id);announce(a,id)}
const LOUD=new Set(['uav','vsat','seek','swarm','cuav','strike','heli','dogs','hog','vtol','lode','storm','agr','emp','dragon']);
function announce(a,id){if(!LOUD.has(id))return;const foe=a.enemy(me),who=foe?'Enemy':'Friendly';hud.note(`${who} ${SK[id].n.toLowerCase()}`,foe?(id==='uav'?'They can see where you are':id==='cuav'?'Your map is down for 30 seconds':id==='heli'?'Stay indoors or shoot it down':id==='dogs'?'Find a wall for your back':id==='strike'?'Get indoors':'Find cover'):'');play(id==='strike'?'jet':'streak',.5,null,6,foe?.7:1)}
const jam=a=>{if(a.isMe||!a.enemy(me)){G.jamThem=time+30;G.euav=0}else G.jamUs=time+30};
function airstrike(a){const es=actors.filter(b=>b.alive&&a.enemy(b));const pts=[];for(let q=0;q<5;q++){const e=es[q%Math.max(1,es.length)];const z=e?e.pos:V();pts.push({p:V(z.x+(R()-.5)*3,0,z.z+(R()-.5)*3),t:2.6+q*.38})}objs.push({k:'strike',t:0,pts,a})}
const KN={knife:'Knife',frag:'Frag',semtex:'Semtex',axe:'Combat axe',strike:'Airstrike',seek:'Seeker drone',swarm:'Swarm',sentry:'Sentry gun',rc:'Bomb buggy',guard:'Microwave dish',storm:'Cluster missile',dragon:'Gun drone',agr:'Ground robot',heli:'Attack helicopter',escort:'Escort drone',hog:'Strafing run',lode:'Missile',vtol:'Gunship',dogs:'Robot hound',care:'Supply crate'};const STK=new Set(['strike','seek','swarm','sentry','rc','guard','storm','dragon','agr','heli','escort','hog','lode','vtol','dogs','care','reaper','thumper']);export const killName=k=>KN[k]||(GUNS[k]?GUNS[k].name:'Explosion');
const dropFrag=b=>{if(b.nadeKind==='frag'&&!b.nadeOut&&b.nadeT>=GT.frag.pin){const m=gear('frag');m.scale.setScalar(1.25);scene.add(m);b.ln--;addNade({p:b.eyePos(V()),v:b.vel.clone(),k:'frag',a:b,t:Math.max(.05,b.cook),m});b.nadeKind=null}};
function fallDown(b,o){const imp=(o.dir||V()).clone().multiplyScalar(o.boom?5.2:o.gun==='longbow'||o.gun==='breacher'?3.4:1.7);if(o.boom)imp.y+=3.2;if(b.view){b.view.show(true);b.view.die(W,b.vel.clone(),imp,o.p?o.p.y:b.pos.y+1.2);b.view.dieArgs=[b.vel.clone(),imp,o.p?o.p.y:b.pos.y+1.2]}}
let tagN=0;
function myKill(b,o){const w=me.ws.find(w=>w.id===o.gun),d=me.pos.distanceTo(b.pos),T=o.trick&&o.tn===undefined?trickName(o.trick):null;PG.kill({gun:o.gun,head:o.head&&!KN[o.gun],wall:o.wall,full:o.full,dist:d,tn:o.tn||T&&T.ok,streak:STK.has(o.gun)},w,Object.keys(me.perks).length,time,!!partyKit(me),bare(me))}
function kill(b,a,o){dropFrag(b);if(b.isMe){if(ST&&ST.remote)ST.end();endCall(b);PG.died()}if(a&&a.isMe&&b!==a&&a.enemy(b))myKill(b,o);dropGun(b);b.drop=0;b.nadeFrom=undefined;b.alive=false;b.hp=0;b.d++;b.respawn=b.isMe?Math.max(5.6,G.r.resp):Math.max(3+R()*1.5,G.r.resp);b.streakWas=b.streak||0;b.streak=0;b.run=0;b.brst=0;b.want=0;b.deathT=time;b.deathP=b.eyePos(V());
  fallDown(b,o);const kn=o.gun;hud.feed(a,b,kn,o,me);
  if(a&&a!==b&&!a.enemy(b)){a.sc-=100;if(a.isMe)hud.note('Friendly fire','You lose 100 points');else if(a.remote)a.remote.send({t:'nt',a:'Friendly fire',b:'You lose 100 points'})}
  else if(a&&a!==b){a.k++;a.streak=(a.streak||0)+1;if(G.mode==='tdm'||G.mode==='snipe')G.score[a.team]++;if(G.mode==='gun'){if(kn==='knife'){if(b.gt>0){b.gt--;medal(a,'Knocked back')}}else if(kn===LADDER[Math.min(a.gt||0,17)]){a.gt=(a.gt||0)+1;a.regun=1;if(a.isMe){play('streak',.45,null,6,1.25);if(a.gt<18)hud.note(GUNS[LADDER[a.gt]].name,`Gun ${a.gt+1} of 18`)}}}if(G.mode==='kc')dropTag(b,++tagN);a.chain=time-(a.lastK??-9)<4.2?(a.chain||1)+1:1;a.lastK=time;
    const mom=STK.has(kn)?.35:1;addScore(a,100,'Kill',mom);const M=(n,t)=>{addScore(a,n,t,mom);medal(a,t)};
    if(!G.fb){G.fb=1;M(100,'First blood')}if(o.head)M(25,'Headshot');if(o.dist>32&&!KN[kn])M(50,'Longshot');if(GUNS[kn]&&GUNS[kn].cls==='Sniper'&&o.full)M(25,'One shot, one kill');if(kn==='axe')M(50,'Hatchet');if(kn==='care')M(100,'Special delivery');if((a.isMe||a.remote)&&(kn==='axe'||GUNS[kn]&&!GUNS[kn].streak)){const T=trickName(o.trick);if(T&&(T.ok||GUNS[kn]&&GUNS[kn].cls==='Sniper'&&/scope/.test(T.n))){M(T.pts,T.n);o.tn=T.n}}if(!a.alive)M(50,'Afterlife');
    if(a.nem===b){M(50,'Revenge');a.nem=null}else if(actors.some(h=>h!==a&&!h.enemy(a)&&h.nemT>time-3&&h.nem===b))M(25,'Avenger');
    const top=actors.reduce((p,q)=>q.sc>p.sc?q:p);if(top===b&&b.sc>600)M(50,'Kingslayer');if((a.lossRun||0)>=3)M(50,'Comeback');a.lossRun=0;
    const RK={2:[50,'Double kill'],3:[100,'Triple kill'],4:[150,'Fury kill'],5:[200,'Frenzy kill'],6:[250,'Super kill'],7:[300,'Mega kill'],8:[350,'Ultra kill']}[a.chain];if(RK)M(...RK);else if(a.chain>8)M(400,'Kill chain');
    const KS={5:[50,'Bloodthirsty'],10:[100,'Merciless'],15:[150,'Ruthless'],20:[200,'Relentless'],25:[250,'Brutal'],30:[500,'Nuclear']}[a.streak];if(KS)M(...KS);if((b.streakWas||0)>=5)M(50,'Buzz kill');b.nemT=time;b.lossRun=(b.lossRun||0)+1;b.nem=a;
    for(const id in b.dmgBy){const h=actors[id];if(h&&h!==a&&h.alive&&h.enemy(b)&&b.dmgBy[id]>25){h.a++;addScore(h,Math.min(75,25*Math.ceil(b.dmgBy[id]/34)),'Assist')}}
    if(a.perks.scav){a.w.res=Math.min(a.w.g.res*1.5,a.w.res+a.w.g.mag);if(a.leth)a.ln=Math.max(a.ln,1);if(a.isMe)hud.ammo(a)}
    G.last={k:a.id,v:b.id,t:time,gun:kn,trick:o.tn};if(a.isMe){play('kill',.55)}}
  b.streakWas=0;b.dmgBy={};
  if(G.mode==='inf'&&G.phase==='play'&&G.inf){if(b.team===0)b.turn=1;if(a&&a!==b&&a.team===1&&a.armed){a.armed=0;a.regun=1}b.respawn=b.isMe?Math.max(5.6,G.r.resp):Math.max(3.4,G.r.resp)}
  if(b.isMe){hud.dead(a&&a!==b?a:null,o,b);b.kcAt=a&&a!==b&&G.r.kcam?time+1.5:1e9;b.killer=a;unzoom()}
  emit({t:'k',v:b.id,k:a?a.id:-1,tag:tagN,o:{gun:o.gun,head:o.head?1:0,wall:o.wall?1:0,full:o.full?1:0,boom:o.boom,tn:o.tn,p:A3(o.p),dir:A3(o.dir)}});checkEnd()}
// ---- guns on the floor ----
let drops=[];const dropMesh={};
function dropGun(b,w=b.w,at){if(G&&(G.mode==='gun'||G.mode==='sharp')||!w||w.g.streak||w.ammo+w.res<=0)return;const k=w.id+w.atts.join()+w.camo,T=dropMesh[k]||(dropMesh[k]=lodGun(w.id,w.atts,w.camo));const y=W.floorAt(b.pos.x,b.pos.z,b.pos.y+.5);if(y<-50)return;const m=T.clone();m.rotation.set(0,R()*6.28,Math.PI/2);if(at)m.position.set(...at);else m.position.set(b.pos.x+(R()-.5)*.5,y+.035,b.pos.z+(R()-.5)*.5);scene.add(m);drops.push({m,x:m.position.x,y,z:m.position.z,w:{...w,seen:false},t:time});if(drops.length>14)scene.remove(drops.shift().m)}
function dropTick(){for(let i=drops.length-1;i>=0;i--)if(time-drops[i].t>40){scene.remove(drops[i].m);drops.splice(i,1)}}
const useKey=()=>inp.pad?glyph('reload'):'R';
function nearby(a){if(bare(a))return null;const c=ST.crate(a);if(c)return{crate:c,t:`Hold ${useKey()} for ${SK[c.crate].n}`};let b=null,bd=1.35;for(const d of drops){if(Math.abs(d.y-a.pos.y)>1)continue;const q=Math.hypot(d.x-a.pos.x,d.z-a.pos.z);const own=a.ws.find(w=>w.id===d.w.id);if(own&&q<1.1){const n=Math.min(d.w.ammo+d.w.res,Math.round(own.g.res*1.5)-own.res);if(n>0){own.res+=n;play('magin',.5);hud.ammo(a);d.t=-99}continue}if(!own&&q<bd){bd=q;b=d}}return b?{gun:b,t:`Hold ${useKey()} to swap for ${b.w.g.name}`}:null}
function takeNear(a,q){if(q.crate){q.crate.gone=1;if(q.crate.net)emit({t:'ct',n:q.crate.net});a.ready.push(q.crate.crate);a.sel=a.ready.length-1;hud.note(SK[q.crate.crate].n,'Yours to use');play('streak',.5);hud.streaks(a,STREAKS);return}
  const d=q.gun;drops.splice(drops.indexOf(d),1);scene.remove(d.m);emit({t:'tk',x:d.x,z:d.z,g:d.w.id});const sl=a.w.g.streak?0:a.cur;if(a.ws.filter(w=>!w.g.streak).length<2){a.ws.splice(1,0,d.w);a.cur=-1;draw(a,1)}else{dropGun(a,a.ws[sl]);{const n=drops[drops.length-1];if(n&&n.w.id===a.ws[sl].id)emit({t:'dg',a:a.id,p:[n.x,n.y+.035,n.z],w:[n.w.id,n.w.atts,n.w.camo],n:[n.w.ammo,n.w.res]})}a.ws[sl]=d.w;a.cur=-1;draw(a,sl)}cancelReload(a);called(a,'Canswap')}
function unzoom(){me.ads=0;hud.scope(0)}
// hand out the next gun mid-life in the party modes
function reKit(a){if(a.remote){a.regun=0;a.remote.send({t:'rg',gt:a.gt||0,armed:a.armed?1:0,sharp:G.sharp});return}const k=partyKit(a);if(!k||!a.alive)return;a.regun=0;a.nadeKind=null;a.nadeFrom=undefined;a.brst=0;cancelReload(a);giveKit(a,k,Object.keys(a.perks));draw(a,0,.3);if(a.isMe)hud.ammo(a)}
// ---- Infected: one player turns, and everyone they catch joins them ----
const survivors=()=>actors.filter(a=>a.team===0);
const skin=a=>{const want=G.mode==='inf'?a.team===1?3:0:-1;if(want<0||a.skin===want)return;a.skin=want;const v=a.view;a.view=new SoldierView(scene,want);a.view.li=v?v.li:null;if(v)v.dispose();a.view.setGun(a.w.id,a.w.atts,a.w.camo);a.view.show(!a.isMe&&a.alive)};
function infTick(dt){if(!G.inf){G.t=G.md.time;const n0=Math.ceil(G.infT);G.infT-=dt;const n=Math.ceil(G.infT);if(n!==n0&&n>0&&(n===10||n<=5)){hud.note(`Infection in ${n}`,n===10?'Find somewhere to hold':'');play('ui',.4)}
    if(G.infT<=0){const L=actors.filter(a=>a.alive),z=L[R()*L.length|0];if(!z){G.infT=1;return}G.inf=1;z.team=1;z.armed=1;z.first1=1;emit({t:'tn',a:z.id,first:1});for(const k of['light','cond','dex'])z.perks[k]=1;skin(z);if(z.ai){z.ai.path=null;z.ai.tgt=null}hud.note(z.isMe?'You are infected':`${z.name} is infected`,z.isMe?'Kill the survivors. Your first kill costs you your gun':'Stay together and hold your ground');play('streak',.7,null,6,.5)}}
  for(const a of actors){if(a.turn){a.turn=0;if(a.team===0){a.team=1;a.armed=0;emit({t:'tn',a:a.id});G.t=Math.min(Math.max(300,G.md.time),G.t+30);const L=survivors();for(const q of L)if(q.alive)addScore(q,50,'Survivor');if(a.isMe)hud.note('You are infected','Knife or axe the survivors');else if(L.length===1){const q=L[0];hud.note(q.isMe?'Last survivor':'One survivor left',q.isMe?'They can all see you':'');play('streak',.6,null,6,q.isMe?.7:1);if(q.isMe||q.remote){addScore(q,200,'Last survivor');medal(q,'Last survivor')}}}}
    if(a.regun&&a.alive)reKit(a);if(a.alive&&!a.remote&&bare(a)&&a.ln<1&&!a.nadeKind){a.axT=(a.axT||0)+dt;if(a.axT>9){a.axT=0;a.ln=1;if(a.isMe)hud.ammo(a)}}}
  if(G.inf&&survivors().length===1&&me.team===1)G.uav=time+.5;const n=survivors().length;G.score=me.team===1?[actors.length-n,n]:[n,actors.length-n]}
function partyTick(dt){if(G.mode==='inf'){infTick(dt);return}if(G.mode==='sharp'){G.shT-=dt;if(G.shT<=0){let n;do n=SHARP[R()*SHARP.length|0];while(n===G.sharp);G.sharp=n;G.shT=45;hud.note(GUNS[n].name,'New gun for everyone');play('streak',.4);for(const a of actors)reKit(a)}}if(G.mode==='gun'||G.mode==='sharp')for(const a of actors){if(a.regun)reKit(a);if(a.alive&&!a.remote&&a.w&&a.w.res<a.w.g.mag)a.w.res=a.w.g.mag*2}}
function checkEnd(){if(G.phase!=='play'||NET.cl&&NET.live)return;const l=G.md.lim;let w=null;if(G.mode==='inf'){if(G.inf){const n=survivors().filter(a=>!a.turn).length;if(!n){w=me.team===1||me.turn?me.first1?0:1:0}else if(G.t<=0)w=me.team===0?0:1;if(w!==null)G.say=n?'The survivors held out':'Everyone is infected'}}else if(solo(G.mode)){const t=actors.reduce((p,q)=>pts(q)>pts(p)?q:p);if(pts(t)>=l||G.t<=0){w=t.isMe?0:1;G.top=t.id}}else if(G.score[0]>=l||G.score[1]>=l||G.t<=0)w=G.score[0]===G.score[1]?-1:G.score[0]>G.score[1]?0:1;
  if(w!==null){sendState();emit({t:'end',w,top:G.top,s:G.mode==='inf'?survivors().filter(a=>!a.turn).length:0,say:G.say});finish(w)}}
function finish(w){{if(ST.remote)ST.end();endCall(me);if(state.paused){state.paused=false;ui.pause(false)}hud.use(null);G.phase='end';G.win=w;G.endT=0;PG.flush();hud.end(w,G);inp.active=false;for(const a of actors)a.vel.set(0,0,0)}}

// ================= spawning =================
function pickSpawn(a){let b=null,bs=-1e9;for(const s of W.spawns){let q=R()*5;for(const e of actors)if(e.alive&&e!==a){const d=Math.hypot(e.pos.x-s.x,e.pos.z-s.z);if(a.enemy(e)){q-=d<9?70:d<16?26:0;q+=Math.min(d,36)*.3-Math.max(0,d-46)*.25;if(d<56&&W.los(V(s.x,s.y+1.5,s.z),e.eyePos(V())))q-=34}else{q+=d<14?3:0;if(d<1.4)q-=900}}if(G.mode!=='inf'&&G.t>G.md.time-8&&a.team>=0)q+=(a.team===0?-s.x:s.x)*3;if(q>bs){bs=q;b=s}}return b}
const C=(n,p,pa,s,sa,perks,leth,tac,tacN,wild=[],pc='none')=>({n,p:{id:p,atts:pa,camo:pc},s:{id:s,atts:sa,camo:'none'},perks,leth,lethN:leth?1:0,tac,tacN,wild});
const DEF=()=>({cur:0,streaks:['uav','seek','strike'],cls:[C('Assault','mako',['reflex','quick'],'viper',[],['light','tough','dex'],'frag','stun',1),C('Run and gun','marten',['laser','stock'],'stinger',[],['light','hands','cond'],'semtex','flash',1),C('Burst','raptor',['holo','grip'],'trident',[],['hard','tough','dex'],'frag','stun',1),C('Support','bulwark',['reflex','quick'],'harpoon',[],['flak','tough'],'semtex',null,0),C('Marksman','javelin',['cpu','fmj'],'sentinel',['quick'],['hard','cold','dex'],'frag','flash',1)]});
export const profile=(()=>{const d=DEF(),p=load('im_prof',null);if(!p||!p.cls||p.cls.length!==5)return d;try{for(const c of p.cls){if(c.p&&!GUNS[c.p.id])c.p.id='mako';if(c.s&&!GUNS[c.s.id])c.s.id='viper';c.wild=c.wild||[];legal(c)}p.streaks=(p.streaks||[]).filter(k=>SK[k]);while(p.streaks.length<3)p.streaks.push(Object.keys(SK).find(k=>!p.streaks.includes(k)));return p}catch(e){return d}})();
PG.grandfather(profile);if(!PG.everything()){PG.fit(profile);profile.cls.forEach(legal)}
// back to the starter classes, or to a set that was kept
export function setProfile(p){Object.assign(profile,p||DEF());if(!p)PG.grandfather(profile);profile.cls.forEach(legal);saveProfile()}
export const saveProfile=()=>save('im_prof',profile);export const myClass=()=>profile.cls[profile.cur];
let pool=[];function makePool(){pool=[];for(let i=0;i<16;i++){const cl=['Assault rifle','Assault rifle','Assault rifle','SMG','SMG','SMG','LMG','Shotgun','Sniper'][R()*9|0],ids=PRIM.filter(k=>GUNS[k].cls===cl),pr=ids[R()*ids.length|0];const at=[];for(const k of['reflex','holo'].sort(()=>R()-.5).slice(0,1).concat('supp','quick','grip'))if(canAtt(k,pr)&&R()<(k==='supp'?.16:k==='quick'||k==='grip'?.35:.6)&&at.length<2)at.push(k);const sc=SEC.filter(k=>GUNS[k].cls==='Pistol');pool.push([{id:pr,atts:at,camo:R()<.25?['desert','wood','arctic','carbon'][R()*4|0]:'none'},{id:sc[R()*sc.length|0]}])}for(const[p,q]of pool){lodGun(p.id,p.atts,p.camo);lodGun(q.id,[],'none')}}
function dress(a){if(partyKit(a))return;const c=myClass();a.equip(...fitKit(c.p,c.s),c.perks);a.leth=c.leth;a.ln=c.leth?c.lethN:0;a.tac=c.tac;a.tn=c.tac?c.tacN:0;gearOff(a);a.raise=0;a.drop=0;a.first=true;vm.setGun(a.w.id,a.w.atts,a.w.camo);if(a.view)a.view.setGun(a.w.id,a.w.atts,a.w.camo);hud.weapon(a)}
function spawn(a){const s=pickSpawn(a);a.pos.set(s.x,s.y+.01,s.z);a.vel.set(0,0,0);a.yaw=s.yaw;a.pitch=0;Object.assign(a,{slide:0,lean:0,drop:0,first:true,nadeFrom:undefined,spin:0,swT:-9,hp:100,alive:true,stance:0,h:MV.h[0],eye:MV.eye[0],grounded:true,ads:0,rel:0,raise:0,bolt:1,next:0,kp:0,ky:0,kvp:0,kvy:0,sprintLeft:4,spOut:0,mantle:null,dive:0,melee:0,nadeKind:null,leth:'frag',tac:'stun',ln:1,tn:1,stun:0,blind:0,brst:0,fireQ:-9,stepOff:0,dmgBy:{},spawnT:time,streak:0,run:0,landT:-9,sprinting:false,spread:0});
  if(a.view&&G.mode==='inf')a.reskin=1;const kit=partyKit(a);if(a.isMe){const c=myClass();if(kit)giveKit(a,kit,['light','cond']);else{let P1=c.p,P2=c.s;if(G.mode==='snipe'){if(!P1||!BOLTS.includes(P1.id))P1={id:'arbiter',atts:[],camo:P1&&P1.camo||'none'};if(P2&&GUNS[P2.id].cls!=='Pistol')P2={id:'viper',atts:[],camo:'none'}}[P1,P2]=fitKit(P1,P2);a.equip(P1,P2,c.perks);a.leth=c.leth;a.ln=c.leth?c.lethN:0;a.tac=c.tac;a.tn=c.tac?c.tacN:0;gearOff(a)}pickStreaks();if(kit||!G.r.stk)STREAKS=[];a.sel=0;vm.setGun(a.w.id,a.w.atts,a.w.camo);hud.spawn(a);hud.streaks(a,STREAKS);kc=null;hud.killcam(null);if(a.view)a.view.show(false);clearHits();a.ready=a.ready||[]}
  else{const Q=kit?[kit[0],null]:G.mode==='snipe'?[{id:BOLTS[R()*BOLTS.length|0]},{id:'viper'}]:fitKit(...pool[R()*pool.length|0],1);a.equip(Q[0],Q[1],[['light','flak','hard'][R()*3|0],['hands','tough','scav'][R()*3|0],['cond','dex','dead'][R()*3|0]]);a.leth=R()<.6?'frag':'semtex';a.tac=R()<.5?'stun':'flash';if(kit)giveKit(a,kit,Object.keys(a.perks));else gearOff(a);a.ai={path:null,pi:0,goalT:0,tgt:null,see:0,err:[0,0],et:0,strafe:0,stT:0,stuck:0,lp:V(),lt:0,scan:R()*.12,heard:null,fireT:0,shake:0,look:a.yaw,nadeAt:time+6+R()*20}}
  if(a.view)a.view.setGun(a.w.id,a.w.atts,a.w.camo);if(NET.live&&own(a)){a.gk=gkey(a);emit(spMsg(a))}}

// ================= bots =================
const e1=V(),e2=V();
function visible(a,b){const e=a.eyePos(e1);b.eyePos(e2);if(W.los(e,e2))return 1;e2.y-=b.eye*.38;return W.los(e,e2)?.8:0}
function bot(a,dt){const q=a.ai,Df=DIFF[G.diff],I={x:0,z:0,fwd:0,side:0,sprint:false,jump:false,ads:false,fire:false};
  q.scan-=dt;if(q.scan<=0){q.scan=.09+R()*.05;let best=null,bs=1e9;for(const b of actors)if(b.alive&&a.enemy(b)){const dx=b.pos.x-a.pos.x,dz=b.pos.z-a.pos.z,d=Math.hypot(dx,dz);if(d>70)continue;const an=Math.abs(wrap(Math.atan2(-dx,-dz)-a.yaw));const fov=G.mode==='inf'&&a.team===0&&d<17?3.2:q.tgt===b?2:d<5?2.1:1.15*(b.perks.cold?.72:1);if(an>fov)continue;if(!visible(a,b))continue;const s=d+(q.tgt===b?-8:0)+an*6;if(s<bs){bs=s;best=b}}
    if(best){if(q.tgt!==best){q.see=q.tgt?Df.react*.4:0;q.err=[(R()-.5)*2,(R()-.5)*2]}q.tgt=best;q.last=best.pos.clone();q.lostT=time}else if(q.tgt){if(!q.tgt.alive||time-q.lostT>.9){if(q.tgt.alive){q.goal=q.last;q.path=null;q.goalT=time+7}q.tgt=null;q.see=0}}q.vis=!!best}
  if(!q.tgt&&q.hitBy&&time-q.hitT<1.2&&q.hitBy.alive){q.look=Math.atan2(-(q.hitBy.pos.x-a.pos.x),-(q.hitBy.pos.z-a.pos.z));q.force=time+.6}
  q.shake*=Math.exp(-dt*4);let ty=a.yaw,tp=0,speed=Df.turn;
  const g=a.w.g;let rush=null;
  if(bare(a)){let t=null,bd=1e9;for(const b of actors)if(b.alive&&b.team===0){const d=a.pos.distanceTo(b.pos);if(d<bd){bd=d;t=b}}q.hold=0;q.post=false;if(t){const near=bd<7&&Math.abs(t.pos.y-a.pos.y)<1.1&&visible(a,t)&&!W.ray(a.pos.x,a.pos.y+.6,a.pos.z,(t.pos.x-a.pos.x)/bd,0,(t.pos.z-a.pos.z)/bd,Math.max(.1,bd-.5));if(near){rush=t;q.tgt=t;q.vis=true}else{if(q.tgt&&bd>8&&bd<20&&visible(a,t)&&a.ln>0&&!a.nadeKind&&R()<dt*.7*Df.burst){a.yaw=Math.atan2(-(t.pos.x-a.pos.x),-(t.pos.z-a.pos.z));a.pitch=Math.atan2(t.pos.y+t.eye*.8-a.pos.y-a.eye,bd)+bd*.004;I.nade='leth'}q.tgt=null;if(!q.path||time>(q.rT||0)){q.goal=t.pos.clone();q.path=null;q.rT=time+.9+Math.min(3,bd*.05)}}}else q.tgt=null}
  if(a.blind>0)a.blind-=dt;if(q.tgt&&a.stun<=0&&a.blind<=0){const b=q.tgt;q.see+=q.vis?dt:0;const d=a.pos.distanceTo(b.pos);q.et-=dt;if(q.et<=0){q.et=.22+R()*.3;q.err=[(R()+R()-1)*1.5,(R()+R()-1)*1.2]}
    const e=Df.err*(1+1.9*Math.exp(-q.see*Df.track))*(1+Math.hypot(b.vel.x,b.vel.z)*.1)*(1+q.shake)*(b.stance===2?1.25:1);const ay=b.pos.y+b.eye-(d<14&&G.diff>1?.08:.32);const dx=b.pos.x+b.vel.x*.04-a.pos.x,dz=b.pos.z+b.vel.z*.04-a.pos.z,dy=ay-(a.pos.y+a.eye);ty=Math.atan2(-dx,-dz)+q.err[0]*e*D-a.ky*D*.75;tp=Math.atan2(dy,Math.hypot(dx,dz))+q.err[1]*e*D-a.kp*D*.75;speed=Df.turn*1.5;
    const off=Math.abs(wrap(ty-a.yaw))+Math.abs(tp-a.pitch);I.ads=(d>5&&g.cls!=='Shotgun'||d>14)&&(g.cls!=='Sniper'||d>7);q.stT-=dt;if(q.stT<=0){q.stT=.35+R()*.8;q.strafe=R()<.22?0:R()<.5?-1:1;q.push=g.cls==='Shotgun'||g.cls==='SMG'?(d>8?1:R()<.5?.4:0):d<6?-.5:R()<.3?.5:0;if(d>18&&R()<.18&&a.stance===0)setStance(a,1);else if(a.stance)setStance(a,0);if(d<9&&R()<.09*Df.burst&&a.grounded)I.jump=true}
    const f=[-Math.sin(a.yaw),-Math.cos(a.yaw)],r=[Math.cos(a.yaw),-Math.sin(a.yaw)];I.fwd=q.push||0;I.side=q.strafe;I.x=f[0]*I.fwd+r[0]*I.side;I.z=f[1]*I.fwd+r[1]*I.side;const L=Math.hypot(I.x,I.z);if(L>1){I.x/=L;I.z/=L}
    if(rush){I.fwd=1;I.side=0;const l=Math.hypot(dx,dz)||1;I.x=dx/l;I.z=dz/l;ty=Math.atan2(-dx,-dz);speed=Df.turn*2.4;I.sprint=d>2.6;I.ads=false;if(d<2.4&&R()<dt*(2+Df.burst*3.5))I.melee=true}
    if(L&&!rush){const px=a.pos.x+I.x*.8,pz=a.pos.z+I.z*.8;if(W.floorAt(px,pz,a.pos.y+.3)<a.pos.y-1){I.x=I.z=0}}
    if(q.see>Df.react*(G.mode==='inf'&&a.team===0?.45:1)&&off<(d<6?.2:.085)&&(q.vis||g.pclass>0&&time-q.lostT<.55)){q.fireT-=dt;if(q.fireT<-.5-R()*.3)q.fireT=d>16?.22+R()*.3:.12;if(q.fireT<=0||g.auto===0){I.fire=true;I.fireNew=g.auto?true:R()<dt*(g.cls==='Pistol'?7:g.cls==='Sniper'?2.2:g.burst?6:5)*Df.burst}}
    if(d<1.9&&R()<dt*3*Df.burst)I.melee=true;
    if(a.w.ammo===0&&d<14&&a.cur===0&&(a.ws[1]||{ammo:0}).ammo>0&&!a.rel)swap(a,1);
    if(time>q.nadeAt&&d>9&&d<24&&a.ln>0&&!a.nadeKind){q.nadeAt=time+30;const r=R();if(r<.4)I.nade='leth';else if(r<.65&&a.tn>0)I.nade='tac'}
  }else{ // travel
    if(a.stance)setStance(a,0);if(a.cur===1&&!a.nadeKind&&a.ws[0].ammo+a.ws[0].res>0)swap(a,0);
    if(a.w.ammo<a.w.g.mag*.45&&!a.rel)I.reload=true;
    if(q.heard&&time-q.heardT<.3&&!q.heardUsed&&R()<.6){q.goal=q.heard;q.path=null;q.goalT=time+8;q.heardUsed=true}else if(q.heard&&time-q.heardT>2)q.heardUsed=false;
    if(q.post&&q.path&&q.pi>=q.path.length){q.post=false;q.hold=time+(G.mode==='inf'?9+R()*9:3+R()*4)}
    if(time<(q.hold||0)){ty=Math.atan2(a.pos.x,a.pos.z)+Math.sin(time*.7+a.id)*.9;speed=2.2;if(q.heard&&time-q.heardT<1.6)q.hold=0}
    else if(!q.path||time>q.goalT||q.pi>=q.path.length){let go=q.goal;q.goal=null;if(!go&&G.mode==='kc'&&tagsL.length&&R()<.8){let bt=null,bd=26;for(const t of tagsL){const d=Math.hypot(t.x-a.pos.x,t.z-a.pos.z)+(R()*6);if(d<bd){bd=d;bt=t}}if(bt)go=V(bt.x,bt.y,bt.z)}if(!go&&G.mode==='dom'&&R()<.85){const fs=G.flags.map((f,i)=>({f,i,d:Math.hypot(f.x-a.pos.x,f.z-a.pos.z)+(f.own===a.team?f.con?-10:55:0)+R()*30})).sort((p,q)=>p.d-q.d);const f=fs[0].f;go=V(f.x+(R()-.5)*2.4,f.y,f.z+(R()-.5)*2.4);q.stay=1}if(!go&&G.mode==='inf'&&a.team===0&&R()<.85){const P=R()<.5&&W.nav.mainUp.length?W.nav.mainUp:W.nav.mainList,mate=actors.find(b=>b!==a&&b.alive&&b.team===0&&b.ai&&b.ai.camp&&R()<.5);const n=mate?null:P[R()*P.length|0];go=mate?mate.ai.camp.clone().add(V((R()-.5)*3,0,(R()-.5)*3)):V(n.x,n.y,n.z);q.camp=go.clone();q.post=true}if(!go){if(G.mode==='hp'&&R()<.82){const z=W.zones[G.hp%W.zones.length];go=V(z.x+(R()-.5)*z.r*1.5,z.y,z.z+(R()-.5)*z.r*1.5)}else{const r=R();if(R()<.26&&W.nav.mainUp.length){const n=W.nav.mainUp[R()*W.nav.mainUp.length|0];go=V(n.x,n.y,n.z);q.post=true}else if(r<.3){const z=W.zones[R()*W.zones.length|0];go=V(z.x,z.y,z.z)}else if(r<(G.euav>time&&a.enemy(me)||G.uav>time&&!a.enemy(me)?.95:.62)){const es=actors.filter(b=>b.alive&&a.enemy(b)&&!(b.perks.ghost&&Math.hypot(b.vel.x,b.vel.z)>1));const e=es[R()*es.length|0];if(e)go=V(e.pos.x+(R()-.5)*9,e.pos.y,e.pos.z+(R()-.5)*9)}if(!go){const n=W.nav.mainList[R()*W.nav.mainList.length|0];go=V(n.x,n.y,n.z)}}}
      const s=R()*99;q.path=W.path(a.pos,go,n=>{const k=Math.sin(n.x*.31+s)*Math.cos(n.z*.27+s*1.7);return k>0?k*1.3:0});q.pi=1;q.goalT=time+6+(q.path?q.path.length*.24:0);q.wait=0}
    if(q.path&&q.pi<q.path.length){let n=q.path[q.pi];while(q.pi<q.path.length-1&&Math.hypot(n.x-a.pos.x,n.z-a.pos.z)<.52)n=q.path[++q.pi];const dx=n.x-a.pos.x,dz=n.z-a.pos.z,d=Math.hypot(dx,dz)||1;if(q.pi>=q.path.length-1&&d<.6)q.pi++;
      const l=q.path[Math.min(q.path.length-1,q.pi+7)];const lx=l.x-a.pos.x,lz=l.z-a.pos.z;if(time>(q.force||0)){if(Math.hypot(lx,lz)>.8)ty=Math.atan2(-lx,-lz);tp=clamp((l.y-a.pos.y)*.09,-.4,.4);if(q.heard&&time-q.heardT<1.6){const hx=q.heard.x-a.pos.x,hz=q.heard.z-a.pos.z;ty=Math.atan2(-hx,-hz)}}else ty=q.look;speed=Df.turn*.75;
      I.x=dx/d;I.z=dz/d;const f=[-Math.sin(a.yaw),-Math.cos(a.yaw)],r=[Math.cos(a.yaw),-Math.sin(a.yaw)];I.fwd=I.x*f[0]+I.z*f[1];I.side=I.x*r[0]+I.z*r[1];I.sprint=I.fwd>.75&&((q.path.length-q.pi)>7||bare(a))&&!a.rel&&Math.abs(n.y-a.pos.y)<.3;
      if(time-q.lt>.75){if(q.lp.distanceTo(a.pos)<.34){q.stuck++;I.jump=true;if(q.stuck>1){q.path=null;q.goalT=0;if(q.stuck>4){const m=W.nodeAt(a.pos.x,a.pos.y,a.pos.z);if(m)a.pos.set(m.x,m.y+.02,m.z);q.stuck=0}}}else q.stuck=0;q.lp.copy(a.pos);q.lt=time}
      if(G.mode==='dom'&&q.path&&q.pi>=q.path.length-1){const f=G.flags.find(f=>Math.hypot(f.x-a.pos.x,f.z-a.pos.z)<2.6&&Math.abs(f.y-a.pos.y)<2);if(f&&(f.own!==a.team||f.con)){I.x=I.z=0;q.stuck=0;q.lt=time;q.goalT=time+3;q.pi=q.path.length-1;q.look=ty=a.yaw+Math.sin(time*.8+a.id)*.02}}
      if(G.mode==='hp'&&q.path&&inZone(a)&&q.pi>=q.path.length-2){I.x=I.z=0;q.stuck=0;q.lt=time;q.look=ty=a.yaw+Math.sin(time*.8+a.id)*.02}}}
  a.yaw+=clamp(wrap(ty-a.yaw),-speed*dt,speed*dt)*Math.min(1,.35+dt*speed);a.pitch+=clamp(tp-a.pitch,-speed*dt,speed*dt)*.6;
  I.nadeHold=false;if(a.nadeKind==='frag'){a.cook=Math.max(a.cook,2.2)}
  I.hold=false;physics(a,I,dt);weaponTick(a,I,dt)}
const inZone=a=>{const z=W.zones[G.hp%W.zones.length];return a.alive&&Math.abs(a.pos.x-z.x)<z.r&&Math.abs(a.pos.z-z.z)<z.r&&Math.abs(a.pos.y-z.y)<2.4};

// ================= player =================
// stick look: degrees per second at sensitivity 4, hip and aimed
const TURN={yaw:260,pitch:120,yawAds:104,pitchAds:64,accel:1200},SENS=[0,.42,.6,.8,1,1.2,1.4,1.62,1.86,2.12,2.4,2.75,3.15,3.6,4.1],turn=[0,0];
let lookPrev=[0,0],sprTog=false,crHold=0,crDown=false,adsTog=false,aimT=null,snapT=0;
const healing=a=>G.r.regen&&time-a.lastHit>G.r.regen&&a.hp<100;
function player(dt){const a=me,g=a.w.g;const K=inp.keys;let dy=0,dp=0;const zoom=camFov()/baseFov();
  const s=.022*D*(.55+cfg.sens*.28)*(1+(zoom*cfg.adsSens/.8-1)*a.ads);dy-=inp.dx*s;dp-=inp.dy*s*(cfg.inv?-1:1);inp.dx=inp.dy=0;
  let slow=1;const as=cfg.assist&&inp.pad?assist(a,dt):null;if(as){slow=as.slow;dy+=as.y;dp+=as.p}
  if(inp.pad){ // turn rates blend from hip to sights, and ramp up instead of jumping to full speed
    const k=SENS[clamp(cfg.pad|0,1,14)],zm=g.fov<40?g.fov/40:1,yr=(TURN.yaw+(TURN.yawAds*zm-TURN.yaw)*a.ads)*k,pr=(TURN.pitch+(TURN.pitchAds*zm-TURN.pitch)*a.ads)*k;
    const ty=inp.lx*yr,tp=inp.ly*pr,mx=TURN.accel*Math.max(1,k)*dt,ap=(c,t)=>Math.abs(t)<=Math.abs(c)||t*c<0?t:c+clamp(t-c,-mx,mx);turn[0]=ap(turn[0],ty);turn[1]=ap(turn[1],tp);
    dy-=turn[0]*D*dt*slow;dp-=turn[1]*D*dt*slow*(cfg.inv?-1:1)}else turn[0]=turn[1]=0;
  if(ST.remote){const I={mx:inp.mx,mz:inp.mz,fire:!!K.fire,fireNew:took('fire'),aim:!!K.aim,jump:took('jump'),up:!!K.jump,down:!!K.crouch,exit:took('swap')||took('melee')};clearHits();ST.input(dy,dp,dt,I);const Z={x:0,z:0,fwd:0,side:0};physics(a,Z,dt);weaponTick(a,Z,dt);if(healing(a))a.hp=Math.min(100,a.hp+dt*62);return}
  spin(a,dy,dt);a.topY=a.grounded?a.pos.y:Math.max(a.topY??a.pos.y,a.pos.y);
  a.yaw=wrap(a.yaw+dy);a.pitch=clamp(a.pitch+dp,-85*D,85*D);lookPrev=[-dy/Math.max(dt,.004)*.16,dp/Math.max(dt,.004)*.16];
  const f=[-Math.sin(a.yaw),-Math.cos(a.yaw)],r=[Math.cos(a.yaw),-Math.sin(a.yaw)];
  if(inp.pad){if(took('sprint')||cfg.autoSprint&&inp.mz>.85&&!K.aim&&!K.fire&&a.stance===0&&!a.rel)sprTog=true;if(inp.mz<.5||a.stance)sprTog=false}
  if(cfg.toggleAds){if(took('aim'))adsTog=!adsTog}const adsK=cfg.toggleAds?adsTog:!!K.aim;
  const fireNew=took('fire'),jump=took('jump');
  // crouch: tap to crouch, hold for prone, hold while sprinting to dive
  if(took('crouch')){crDown=true;crHold=0;if(a.slide){endSlide(a)}else if(a.sprinting){if(!slide(a)){a.sprinting=false;sprTog=false;setStance(a,1)}}else{if(a.stance===1)setStance(a,0);else setStance(a,1)}}
  if(crDown){crHold+=dt;if(!K.crouch)crDown=false;else if(a.slide){if(crHold>.15&&crHold<.34&&a.grounded){a.slide=0;dive(a);crDown=false}}else if(!a.dive&&crHold>.38){setStance(a,2);crDown=false}}
  if(took('prone')){if(a.sprinting||a.slide){a.slide=0;dive(a)}else setStance(a,a.stance===2?0:2)}
  let sprint=inp.pad?sprTog:!!K.sprint;if((inp.pad?sprint:took('sprint'))&&inp.mz>.6&&a.stance&&!a.dive&&!a.slide&&!K.crouch)setStance(a,0);
  if(adsK&&a.ads<.1&&!K.sprint&&sprTog)sprTog=false;if(adsK)sprint=false;
  const I={x:f[0]*inp.mz+r[0]*inp.mx,z:f[1]*inp.mz+r[1]*inp.mx,fwd:inp.mz,side:inp.mx,sprint,jump,hold:!!K.jump,ads:adsK,fire:!!K.fire,fireNew,reload:took('reload'),melee:took('melee'),nadeHold:a.nadeKind==='mark'?!(a.mkGo||(a.mkGo=fireNew&&a.nadeT>.2)):a.nadeKind?!!K[a.nadeKey]:false};
  if(bare(a)){if(fireNew)I.melee=true;I.fire=I.fireNew=I.ads=false}
  if(a.call){I.melee=I.reload=false}else if(took('leth')){I.nade='leth';I.nadeHold=true}else if(took('tac')){I.nade='tac';I.nadeHold=true}
  if(took('swap')){if(a.call)endCall(a);else if(a.ws.length>1)swap(a,(a.cur+1)%a.ws.length);else hud.note('No other weapon','')}if(took('w1'))swap(a,0);if(took('w2'))swap(a,1);
  {const q=nearby(a),pb=inp.pad;hud.use(a.call&&a.call.k==='place'?`${pb?glyph('fire'):'Click'} to set it down, ${pb?glyph('swap'):'Q'} to put it away`:a.nadeKind==='mark'?a.nadeOut||a.mkGo?null:`${pb?glyph('fire'):'Click'} to throw the marker, ${pb?glyph('swap'):'Q'} to put it away`:!a.nadeKind&&liveFrag(a)?`Press ${inp.pad?glyph('leth'):'G'} to throw it back`:q&&!a.useDone?q.t:null);if(q&&(I.reload||a.useT>0)||a.useDone){if(K.reload&&!a.useDone){a.useT=(a.useT||0)+dt;if(a.useT>.3&&q){a.useDone=1;I.reload=false;takeNear(a,q)}else I.reload=false}else if(!K.reload){I.reload=a.useT>0&&!a.useDone;a.useT=0;a.useDone=0}else I.reload=false}else a.useT=0}
  STREAKS.forEach((q,i)=>{if(took('s'+(i+1)))callIn(a,q.id)});{const n=a.ready.length,u=took('sUp'),d=took('sDown');if(n&&(u||d)){a.sel=(a.sel+(u?1:n-1))%n;play('ui',.3);hud.streaks(a,STREAKS)}if(took('s4')&&n){const o=a.ready.find(r=>!STREAKS.some(q=>q.id===r));if(o)callIn(a,o)}if(took('sUse')&&n)callIn(a,a.ready[Math.min(a.sel,n-1)])}if(a.nadeKind==='mark'&&!a.mkGo)I.nadeHold=true;
  const br=g.scope&&a.ads>.9;if(br){const hold=K.sprint&&hud.breath>0;hud.breath=clamp(hud.breath+(hold?-dt/4:dt/5),0,1);const m=(hold?.08:1)*(g.steady||1);a.yaw+=Math.cos(time*1.1)*.00045*m;a.pitch+=Math.sin(time*1.9)*.00036*m}
  physics(a,I,dt);leanTick(a,dt);weaponTick(a,I,dt);
  if(healing(a))a.hp=Math.min(100,a.hp+dt*62);
}
function dive(a){if(!a.grounded||a.mantle)return;a.sprinting=false;sprTog=false;a.dive=1;a.diveT=time;a.stance=2;a.h=MV.h[2];const s=MV.speed*MV.sprint*1.12*(a.perks.light?1.07:1);const l=Math.hypot(a.vel.x,a.vel.z)||1;a.vel.x=a.vel.x/l*s;a.vel.z=a.vel.z/l*s;a.vel.y=3.5;a.grounded=false;cancelReload(a);a.ads=0;play('cloth',.7)}
function assist(a,dt){ // slowdown over a target, plus rotation that follows it while you are moving; never moves on its own
  const e=a.eyePos(V()),f=a.dir(V());let b=null,ba=1e9,bd=0;for(const q of actors)if(q.alive&&a.enemy(q)&&!q.perks.cold0){const c=V(q.pos.x,q.pos.y+q.eye-.3,q.pos.z).sub(e),d=c.length();if(d>55)continue;const an=Math.acos(clamp(c.divideScalar(d).dot(f),-1,1));if(an<Math.atan(.95/d)+.035&&an<ba&&visible(a,q)){ba=an;b=q;bd=d}}
  if(!b){aimT=null;return null}const c=V(b.pos.x,b.pos.y+b.eye-.3,b.pos.z).sub(e),d=c.length(),y=Math.atan2(-c.x,-c.z),p=Math.asin(c.y/d);
  const on=ba<Math.atan(.55/d)+.012,out={slow:on?(a.ads>.5?.5:.45):1,y:0,p:0};
  if(aimT&&aimT.b===b&&Math.hypot(inp.mx,inp.mz)>.15&&on){const k=.6*clamp(1.25-bd/60,.35,1);out.y=clamp(wrap(y-aimT.y)*k,-1.4*dt,1.4*dt);out.p=clamp((p-aimT.p)*k*.5,-.6*dt,.6*dt)}
  aimT={b,y,p};return out}
const makeSentry=()=>{const dk=new THREE.MeshStandardMaterial({color:0x2c302e,metalness:.6,roughness:.5}),m=new THREE.Group();for(let q=0;q<3;q++){const l=new THREE.Mesh(new THREE.CylinderGeometry(.025,.03,.8,8),dk);l.position.set(Math.cos(q*2.09)*.2,.36,Math.sin(q*2.09)*.2);l.rotation.set(Math.sin(q*2.09)*.5,0,-Math.cos(q*2.09)*-.5);m.add(l)}const h=new THREE.Group();h.position.y=.86;h.add(new THREE.Mesh(new THREE.BoxGeometry(.26,.22,.42),new THREE.MeshStandardMaterial({color:0x59634a,roughness:.7})),new THREE.Mesh(new THREE.BoxGeometry(.18,.16,.2).translate(.2,-.02,.02),dk));for(const q of[-.05,.05])h.add(new THREE.Mesh(new THREE.CylinderGeometry(.022,.022,.5,10).rotateX(Math.PI/2).translate(q,0,-.42),dk));m.add(h);m.traverse(o=>o.castShadow=true);return{m,h}};
const makeDrone=()=>{const m=new THREE.Group();m.add(new THREE.Mesh(new THREE.SphereGeometry(.2,14,10).scale(1,.6,1.6),new THREE.MeshStandardMaterial({color:0x2a2e30,metalness:.6,roughness:.4})),new THREE.Mesh(new THREE.BoxGeometry(1.1,.03,.18),new THREE.MeshStandardMaterial({color:0x4a5054})));return m};
function drone(a,tag,dx=0){const m=makeDrone();scene.add(m);objs.push({t:-Math.abs(dx)*.5,k:'seek',tag,m,p:a.pos.clone().add(V(dx*3,14,dx*2)),v:V(0,0,0),a,n:dx})}
// Calling a streak in takes both hands. Most go through a tablet, crates and robots need a marker thrown, turrets are set down.
const MARKED={care:1,agr:1},PLACED={sentry:1,guard:1};
function refused(a,id){if(G.empUs>time){hud.note('Streaks are down',`The EMP clears in ${Math.ceil(G.empUs-time)} seconds`);play('empty',.5);return true}
  if(G.el<G.r.delay&&id!=='mini'&&id!=='gl'){hud.note('Too early for that',`Ready in ${Math.ceil(G.r.delay-G.el)} seconds`);play('empty',.5);return true}
  const no=crowded(a,id);if(no){hud.note(no,'You keep yours until there is room');play('empty',.5);return true}return false}
function endCall(a){const c=a.call;if(!c)return;if(c.m)scene.remove(c.m);a.call=null;if(!ST.remote)a.raise=Math.min(a.raise,.35)}
function callIn(a,id){if(a.call){const same=a.call.id===id;endCall(a);if(same||id==null)return}if(!a.ready.includes(id)||ST.remote||a.nadeKind||a.mantle||a.melee||a.dive)return;if(STW[id]){useStreak(a,id);return}if(refused(a,id))return;
  cancelReload(a);a.brst=0;a.drop=0;a.nadeFrom=undefined;a.ghost=null;play('cloth',.5);if(MARKED[id]){a.nadeKey='mark';a.nadeKind='mark';a.mkId=id;a.mkGo=0;a.nadeT=0;a.nadeRel=a.nadeOut=false;a.raise=1;a.ads=0;return}
  const c=a.call={id,k:PLACED[id]?'place':'tab',t:0};if(c.k==='place'){c.m=id==='sentry'?makeSentry().m:ST.model('guard','',a);const M=c.mat=new THREE.MeshBasicMaterial({color:0x7cf08a,transparent:true,opacity:.42,depthWrite:false});c.m.traverse(o=>{if(o.isMesh){o.material=M;o.castShadow=false}});scene.add(c.m)}}
function callTick(a,i,dt){const c=a.call,t0=c.t;a.raise=1;if(c.k==='tab'){c.t+=dt*(a.perks.hands?1.3:1);for(const q of CALL.tap)if(t0<q&&c.t>=q)play('ui',.5,null,6,1.5);if(c.t>=CALL.go&&!c.sent){c.sent=1;const n=a.ready.length;useStreak(a,c.id);if(a.ready.length<n)PG.called();if(ST.remote){endCall(a);return}}if(c.t>=CALL.end)endCall(a);return}
  c.t+=dt;const f=[-Math.sin(a.yaw),-Math.cos(a.yaw)],x=a.pos.x+f[0]*1.7,z=a.pos.z+f[1]*1.7,y=W.floorAt(x,z,a.pos.y+.5),ok=a.grounded&&!W.overlap(x,y+.02,z,.3,1)&&Math.abs(y-a.pos.y)<=.6;c.m.position.set(x,Math.abs(y-a.pos.y)<=1.5?y:a.pos.y,z);c.m.rotation.y=a.yaw;c.mat.color.set(ok?0x7cf08a:0xff5a3a);
  if(i.fireNew&&c.t>.2){if(!ok){hud.note('No room for that here','Face open ground');play('empty',.5);return}const n=a.ready.length;useStreak(a,c.id);if(a.ready.length<n){PG.called();play('pin',.7);endCall(a)}}}
// the marker has stopped rolling: call the drop in on it, or hand the streak back if it cannot land there
function landed(n){const a=n.a;if(!own(a)||!a.isMe)return;a.ready.push(n.call);const back=(h,s)=>{hud.note(h,s);play('empty',.5);hud.streaks(a,STREAKS)};if(W.ray(n.p.x,n.p.y+.3,n.p.z,0,1,0,30)){back('No way down to that spot','It needs open sky. You keep the streak');return}const c=a.ready.length;useStreak(a,n.call,n.p.clone());if(a.ready.length<c)PG.called();else hud.streaks(a,STREAKS)}
function useStreak(a,id,at){const i=a.ready.indexOf(id);if(i<0||!at&&(ST.remote||a.nadeKind||a.mantle))return;if(refused(a,id))return;
  if(ST.kinds.has(id)){let roll=null;if(id==='care'){const r=Object.entries({rc:14,uav:14,cuav:12,seek:10,guard:9,storm:9,strike:8,sentry:8,mini:7,gl:6,agr:4,heli:3,emp:2,hog:2,vtol:1,dogs:1});let q=R()*110;for(const[k,w]of r)if((q-=w)<=0){roll=k;break}roll=roll||'uav'}if(ST.use(a,id,roll,at)===false){hud.note('No room for that here','Face open ground and try again');play('empty',.5);return}}
  if(STW[id]){const w={g:buildStats(STW[id],[]),id:STW[id],atts:[],camo:'none'};w.ammo=w.g.mag;w.res=w.g.res;w.seen=true;a.ws=a.ws.filter(q=>!q.g.streak);a.cur=Math.min(a.cur,a.ws.length-1);a.ws.push(w);cancelReload(a);swap(a,a.ws.length-1)}
  if(id==='sentry'){const f=[-Math.sin(a.yaw),-Math.cos(a.yaw)],x=a.pos.x+f[0]*1.7,z=a.pos.z+f[1]*1.7,y=W.floorAt(x,z,a.pos.y+.5);if(W.overlap(x,y+.02,z,.3,1)||Math.abs(y-a.pos.y)>.6){hud.note('No room for a sentry here','Face open ground and try again');play('empty',.5);return}
    const{m,h}=makeSentry();m.traverse(o=>o.castShadow=true);m.position.set(x,y,z);scene.add(m);objs.push({k:'sentry',t:0,m,h,a,p:V(x,y+.86,z),yaw:a.yaw,n:0});hud.note('Sentry online','40 seconds of cover')}
  a.ready.splice(i,1);usedNow(a,id);a.sel=0;play('streak',.4);if(id!=='mini'&&id!=='gl')emit({t:'us',a:a.id,k:id});
  if(id==='uav'){G.uav=time+30;hud.note('Recon sweep online','Enemies mark on your map for 30 seconds')}
  if(id==='vsat'){G.vsat=time+45;hud.note('Orbital scan online','Live enemy positions for 45 seconds')}
  if(id==='seek'){drone(a,'seek');hud.note('Seeker drone launched','It hunts the nearest hostile')}
  if(id==='swarm'){for(let q=0;q<8;q++)drone(a,'swarm',q-3.5);play('jet',.6);hud.note('Swarm inbound','Eight drones, eight targets')}
  if(id==='cuav'){jam(a);hud.note('Signal jammer online','They are blind and deaf for 30 seconds')}
  if(!ST.remote&&!STW[id]&&!a.call&&!at)a.raise=Math.min(a.raise,.2);
  hud.streaks(a,STREAKS)}
const SENTRY={dmg:[34,24],rng:[1200,2200],head:1.2,pclass:2,pen:1};
// ---- objective pieces ----
let tagsL=[];const tagGeo=new THREE.CylinderGeometry(.13,.13,.02,18).rotateX(Math.PI/2);
function dropTag(b,id){const y=W.floorAt(b.pos.x,b.pos.z,b.pos.y+.3);const m=new THREE.Mesh(tagGeo,new THREE.MeshStandardMaterial({color:b.enemy(me)?0xff6a3a:0x4ad8e8,emissive:b.enemy(me)?0xb8300c:0x147a8a,metalness:.6,roughness:.35}));m.position.set(b.pos.x,y+.75,b.pos.z);scene.add(m);tagsL.push({id,x:b.pos.x,y,z:b.pos.z,team:b.team,m,t:time,enemy:b.enemy(me)})}
function modeTick(dt){
  if(G.mode==='kc')for(let i=tagsL.length-1;i>=0;i--){const t=tagsL[i];t.m.rotation.y+=dt*2.4;if(time-t.t>30){scene.remove(t.m);tagsL.splice(i,1);continue}for(const a of actors)if(a.alive&&Math.hypot(a.pos.x-t.x,a.pos.z-t.z)<1&&Math.abs(a.pos.y-t.y)<1.4){if(a.team===t.team)addScore(a,50,'Kill denied');else{G.score[a.team]++;addScore(a,50,'Kill confirmed')}if(a.isMe){play('pin',.7);hud.medal(a.team===t.team?'Denied':'Confirmed')}emit({t:'tg',id:t.id,a:a.id,d:a.team===t.team?1:0});scene.remove(t.m);tagsL.splice(i,1);break}}
  if(G.mode==='dom'){for(const f of G.flags){let n=[0,0];for(const a of actors)if(a.alive&&Math.hypot(a.pos.x-f.x,a.pos.z-f.z)<2.8&&Math.abs(a.pos.y-f.y)<2.2)n[a.team]++;const t=n[0]&&!n[1]?0:n[1]&&!n[0]?1:-1;f.con=n[0]&&n[1]||t>=0&&t!==f.own;f.here=n;
      if(t>=0&&t!==f.own){f.prog+=dt*(1+.5*(Math.min(3,n[t])-1))/(f.own<0?5:7);f.by=t;if(f.prog>=1){f.prog=0;const was=f.own;f.own=t;for(const a of actors)if(a.alive&&a.team===t&&Math.hypot(a.pos.x-f.x,a.pos.z-f.z)<2.8){addScore(a,f.id===1?200:100,'Captured '+'ABC'[f.id])}hud.note(t===me.team?`We captured ${'ABC'[f.id]}`:was===me.team?`We lost ${'ABC'[f.id]}`:`They took ${'ABC'[f.id]}`,'')}}else if(!(n[0]&&n[1]))f.prog=Math.max(0,f.prog-dt*.2);
      f.m.material.uniforms.c.value.set([0x35c4d8,0xff5a30][f.own]??0xf0ead8)}
    G.acc+=dt;if(G.acc>=5){G.acc-=5;for(const f of G.flags)if(f.own>=0)G.score[f.own]++}}}
function placeFlags(){G.flags=[];// A and C sit toward each team's end, on open ground, mirrored; B is the contested middle
  const home=sg=>{let b=null,bs=1e9;for(const n of W.nav.mainList){if(n.y>1||n.n.length<14)continue;const x=n.x*sg,z=n.z*sg;let q=Math.abs(x-W.x0*.6)+Math.abs(z)*.35;if(q>bs)continue;if(W.ray(n.x,n.y+1.8,n.z,0,1,0,12))q+=6;if(W.overlap(n.x,n.y+.05,n.z,1.5,1.6))q+=8;if(q<bs){bs=q;b=n}}return b};
  const o=[home(1),W.zones[0],home(-1)];o.forEach((z,i)=>{const n=W.nodeAt(z.x,z.y,z.z)||z;const m=new THREE.Mesh(new THREE.CylinderGeometry(2.6,2.6,.7,40,1,true),ringMat(0xf0ead8));m.position.set(n.x,n.y+.36,n.z);scene.add(m);const pole=new THREE.Mesh(new THREE.CylinderGeometry(.035,.05,2.6,10),new THREE.MeshStandardMaterial({color:0x8a9094,metalness:.7,roughness:.4}));pole.position.y=.94;m.add(pole);G.flags.push({id:i,x:n.x,y:n.y,z:n.z,own:-1,prog:0,by:-1,m})})}
const ringMat=c=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(c)}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;void main(){gl_FragColor=vec4(c,pow(1.-u.y,1.8)*.6);}'});
function objTick(dt){for(let i=objs.length-1;i>=0;i--){const o=objs[i];o.t+=dt;if(o.k==='strike'){for(const q of o.pts)if(!q.d&&o.t>q.t){q.d=1;const h=W.ray(q.p.x,30,q.p.z,0,-1,0,40);q.p.y=h?30-h.t+.05:.05;explode(q.p,o.a,'frag',true)}if(o.pts.every(q=>q.d))objs.splice(i,1)}
    else if(o.st){if(o.tick(o,dt)===false){if(o.m)scene.remove(o.m);const q=objs.indexOf(o);if(q>=0)objs.splice(q,1)}}
    else if(o.k==='rocket'){if(o.arc)o.v.y-=11*dt;const l=o.v.length(),d=o.v.clone().divideScalar(l),st=l*dt,h=W.ray(o.p.x,o.p.y,o.p.z,d.x,d.y,d.z,st+.1);let hb=null;for(const b of actors)if(b.alive&&o.a.enemy(b)&&hitActor(b,o.p,d,st+.2)){hb=b;break}if(hb||h||o.t>5){if(h)o.p.addScaledVector(d,Math.max(0,h.t-.1));explode(o.p,o.a,'frag',false,o.arc?'thumper':'harpoon');scene.remove(o.m);objs.splice(i,1);continue}o.p.addScaledVector(o.v,dt);o.m.position.copy(o.p);o.m.lookAt(o.p.clone().add(o.v));fx.add(o.p.x,o.p.y,o.p.z,0,.2,0,.14,.9,.9,.62,.6,.57,.42);fx.add(o.p.x,o.p.y,o.p.z,0,0,0,.2,.05,.06,6,3,1,1,1)}
    else if(o.k==='sentry'){if(o.t>40){fx.boom(o.p,.4);scene.remove(o.m);objs.splice(i,1);continue}o.n-=dt;let b=null,bd=30;for(const e of actors)if(e.alive&&o.a.enemy(e)){const q=V(e.pos.x,e.pos.y+e.eye*.7,e.pos.z),d=q.distanceTo(o.p);if(d<bd&&W.los(o.p,q)){bd=d;b=e;o.q=q}}if(b){const ty=Math.atan2(-(o.q.x-o.p.x),-(o.q.z-o.p.z)),e=wrap(ty-o.yaw);o.yaw+=clamp(e,-3.4*dt,3.4*dt);if(Math.abs(e)<.12&&o.n<=0){o.n=.095;const d=o.q.clone().sub(o.p).normalize();d.x+=(R()-.5)*.05;d.y+=(R()-.5)*.04;d.z+=(R()-.5)*.05;d.normalize();const mz=o.p.clone().addScaledVector(d,.7),h=trace(mz,d,o.a,SENTRY);fx.tracer(mz,h.p);flash(mz,1.6);play('lmg',.7,o.p,8);for(const k of h.hits){const was=k.a.alive;hurt(k.a,k.dmg,o.a,{gun:'sentry',p:k.p,dir:d,dist:k.t});if(o.a.isMe&&was)hud.hit(false,!k.a.alive)}}}else o.yaw+=Math.sin(o.t*.8)*.5*dt;o.h.rotation.y=o.yaw}
    else{if(!o.b||!o.b.alive){let b=null,bd=1e9;for(const e of actors)if(e.alive&&o.a.enemy(e)&&!(o.tag==='swarm'&&objs.some(x=>x!==o&&x.b===e)&&actors.filter(x=>x.alive&&o.a.enemy(x)).length>1)){const open=!W.ray(e.pos.x,e.pos.y+1.9,e.pos.z,0,1,0,30);const d=e.pos.distanceTo(o.p)+(open?0:60);if(d<bd){bd=d;b=e}}o.b=b}const tg=o.t<2.2||!o.b?o.a.pos.clone().add(V(Math.sin(o.t*2)*4,12,Math.cos(o.t*2)*4)):o.b.pos.clone().add(V(0,1,0));const d=tg.sub(o.p),l=d.length();o.v.lerp(d.divideScalar(l||1).multiplyScalar(o.t<2.2?8:23),1-Math.exp(-dt*4.5));const h=W.ray(o.p.x,o.p.y,o.p.z,...o.v.clone().normalize().toArray(),o.v.length()*dt+.3);o.p.addScaledVector(o.v,dt);o.m.position.copy(o.p);o.m.lookAt(o.p.clone().sub(o.v));if(o.t>2.2)fx.add(o.p.x,o.p.y,o.p.z,0,0,0,.1,.5,.5,.6,.6,.6,.3);if((h&&o.t>2.2)||(o.t>2.2&&l<1.2)||o.t>12){explode(o.p,o.a,'frag',true,o.tag);scene.remove(o.m);objs.splice(i,1)}}}}

// ================= camera & killcam =================
const baseFov=()=>{const f=clamp(cfg.fov,65,100);return f};
const vert=f=>2*Math.atan(Math.tan(f*D/2)*9/16)/D; // the FOV setting is horizontal at 16:9
// zoom by how much bigger things look, not by degrees, so a scope closes in at an even pace instead of lurching at the end
function camFov(g=me&&me.w.g,ads=me?me.ads:0){const f=baseFov();if(!g||!ads)return f;const t=Math.atan(Math.tan(f*D/2)*Math.tan(g.fov*D/2)/Math.tan(65*D/2))*2/D;const e=ads*ads*(3-2*ads),a=Math.log(Math.tan(f*D/2)),b=Math.log(Math.tan(t*D/2));return 2*Math.atan(Math.exp(a+(b-a)*e))/D}
function lightAt(p,o={}){const l=[0,0,0];o.a=W.sky(p.x,p.y,p.z,0,1,0,8)*th.env;W.lampAt(p.x,p.y,p.z,null,0,0,l);o.r=l[0];o.g=l[1];o.b=l[2];const s=th._d;o.sun=W.ray(p.x,p.y,p.z,s.x,s.y,s.z,80)?0:th.si;o.sunC=sun.color;return o}
const lerpL=(a,b,k)=>{for(const q of['a','r','g','b','sun'])a[q]=a[q]===undefined?b[q]:a[q]+(b[q]-a[q])*k;a.sunC=b.sunC;return a};
let vl={},vlT=0,vlN=null;
function camera(dt){const a=me;hud.dip*=Math.exp(-dt*8);hud.shake*=Math.exp(-dt*6);
  if(kc)return killcam(dt);
  if(ST.remote&&ST.remote.cam&&a.alive){ST.cam(cam,dt);return}
  if(!a.alive){ // third-person look at the body
    const t=time-a.deathT,p=a.deathP;const back=V(Math.sin(a.yaw),.0,Math.cos(a.yaw));const want=V(p.x,p.y+.5+Math.min(1,t)*.5,p.z).addScaledVector(back,Math.min(2.6,t*4));const d=want.clone().sub(p),l=d.length()||1;const h=W.ray(p.x,p.y,p.z,d.x/l,d.y/l,d.z/l,l+.25);cam.position.copy(p).addScaledVector(d.divideScalar(l),h?Math.max(.05,h.t-.25):l);const hp=a.view&&a.view.rag?a.view.rag.P[0].p:a.pos;cam.lookAt(hp.x,hp.y+.1,hp.z);cam.fov=vert(baseFov());cam.updateProjectionMatrix();if(time>a.kcAt&&hist.length>40)startKc(a.killer.id,a.id,a.deathT,false);return}
  const sp=Math.hypot(a.vel.x,a.vel.z),m=a.grounded?Math.min(1,sp/4.8)*(1-a.ads*.8):0,b=vm.bob;const sh=hud.shake;
  {const l=a.lean||0;slK+=((a.slide?1:0)-slK)*(1-Math.exp(-dt*10));cam.position.set(a.pos.x+Math.cos(a.yaw)*l,a.pos.y+a.eye-a.stepOff-hud.dip-Math.abs(Math.cos(b))*.022*m*(a.sprinting?1.5:1),a.pos.z-Math.sin(a.yaw)*l)}
  const e=new THREE.Euler(a.pitch+a.kp*D+(R()-.5)*.012*sh+(a.dive?-.0:0)-hud.dip*.25,a.yaw+a.ky*D+(R()-.5)*.012*sh,Math.sin(b)*.0035*m*(a.sprinting?2:1)-(a.lean||0)*.17+slK*.055+(a.mantle?Math.sin(a.mantle.t*Math.PI)*.05:0)+(R()-.5)*.01*sh,'YXZ');cam.quaternion.setFromEuler(e);
  cam.fov=vert(camFov());cam.updateProjectionMatrix();
  vlT-=dt;if(vlT<=0){vlT=.08;vlN=lightAt(cam.position)}lerpL(vl,vlN,1-Math.exp(-dt*9));
  vm.update(dt,{slide:slK,ads:a.ads,sprint:a.sprinting,speed:a.grounded&&!a.slide?sp:0,side:clamp((a.vel.x*Math.cos(a.yaw)-a.vel.z*Math.sin(a.yaw))/4.6,-1,1),air:!a.grounded,raise:a.drop>0?1-a.drop:a.raise,first:a.drop>0||!a.first||a.raise>=1?null:a.raise,reload:a.rel?a.relT/a.rel:null,empty:a.relE,shells:a.relN||0,dry:a.w.ammo===0,bolt:a.w.g.bolt?a.bolt:null,melee:a.melee,call:a.call,nade:a.nadeKind?{k:a.nadeKind,t:a.nadeT}:null,mantle:a.mantle?Math.sin(Math.min(1,a.mantle.t)*Math.PI):a.dive?.4:0,dx:lookPrev[0],dy:lookPrev[1],crouch:a.stance===1,firing:time-a.lastFire<.1},cam.quaternion,vl,th._d);
  vm.cam.fov=54+(cfg.fov-80)*.25-8*a.ads;hud.scope(a.w.g.scope?clamp((a.ads-.86)/.08,0,1):0);
}
let hovT=0,hovV=0;function underCross(dt){hovT-=dt;if(hovT>0)return;hovT=.05;hovV=0;if(!me.alive||kc||ST.remote)return;const e=me.eyePos(V()),d=me.dir(V()),h=W.ray(e.x,e.y,e.z,d.x,d.y,d.z,70);let b=h?h.t:70;for(const q of actors)if(q!==me&&q.alive){const r=hitActor(q,e,d,b);if(r){b=r.t;hovV=q.enemy(me)?(q.perks.cold?0:2):1}}}
function record(){hist.push({t:time,s:actors.map(a=>({x:a.pos.x,y:a.pos.y-a.stepOff,z:a.pos.z,yaw:a.yaw,pitch:a.pitch,ky:a.ky,kp:a.kp,h:a.stance,eye:a.eye,vx:a.vel.x,vz:a.vel.z,alive:a.alive,sprint:a.sprinting,ads:a.ads,reload:a.rel?a.relT/a.rel:0,air:!a.grounded,shots:a.shots,rs:a.drop>0?1-a.drop:a.raise,fr:a.drop>0||!a.first||a.raise>=1?null:a.raise,nd:a.nadeKind?{k:a.nadeKind,t:a.nadeT}:null,ml:a.melee,bl:a.w&&a.w.g.bolt?a.bolt:null,wp:a.w?[a.w.id,a.w.atts,a.w.camo]:null}))});while(hist.length&&hist[0].t<time-11)hist.shift()}
function startKc(k,v,t,final){kc={k,v,t0:t,t:Math.max(hist[0].t,t-(final&&G.last.trick?5.5:final?4.2:3.6)),final,frames:hist.slice(),sh:null,ragged:false};hud.killcam(actors[k],final,final&&G.last.trick);for(const a of actors)if(a.view)a.view.rag=null}
function mixS(a,b,k){const o={...a};for(const q of['x','y','z','pitch','eye','vx','vz','ads','kp','ky','rs'])o[q]=a[q]+(b[q]-a[q])*k;o.yaw=a.yaw+wrap(b.yaw-a.yaw)*k;return o}
function killcam(dt){const slow=kc.final&&kc.t>kc.t0-.35&&kc.t<kc.t0+.35?.32:1;kc.t+=dt*slow;const F=kc.frames;let i=kc.i||0;while(i<F.length-2&&F[i+1].t<=kc.t)i++;kc.i=i;const A=F[i],B=F[i+1],k=clamp((kc.t-A.t)/(B.t-A.t||1),0,1);kc.S=A.s.map((s,j)=>s.alive===B.s[j].alive?mixS(s,B.s[j],k):s);
  const s=kc.S[kc.k];if(!s||!s.wp){endKc();return}vm.setGun(...s.wp);if(kc.sh!==null&&s.shots>kc.sh){vm.shot(s.ads);const g=vm.st;play(g.supp?'supp':g.snd,.6,null,6,slow<1?.6:1,.2)}kc.sh=s.shots;
  cam.position.set(s.x,s.y+s.eye,s.z);cam.quaternion.setFromEuler(new THREE.Euler(s.pitch+s.kp*D,s.yaw+s.ky*D,0,'YXZ'));const g=vm.st;cam.fov=vert(camFov(g,s.ads));cam.updateProjectionMatrix();vlT-=dt;if(vlT<=0){vlT=.08;vlN=lightAt(cam.position)}lerpL(vl,vlN,.2);const sp=Math.hypot(s.vx,s.vz);vm.update(dt*slow,{ads:s.ads,sprint:s.sprint,speed:s.air?0:sp,air:s.air,raise:s.rs??1,first:s.fr??null,nade:s.nd,melee:s.ml,reload:s.reload||null,empty:true,bolt:s.bl??null,dx:0,dy:0,crouch:s.h===1},cam.quaternion,vl,th._d);hud.scope(g.scope?clamp((s.ads-.86)/.08,0,1):0);
  if(kc.t>kc.t0+(kc.final?1.5:.9)||i>=F.length-2)endKc()}
function endKc(){const f=kc.final;kc=null;hud.killcam(null);hud.scope(0);if(f)hud.board(G,actors,me,true);else if(me&&!me.alive)me.respawn=Math.min(me.respawn,Math.max(.01,G.r.resp-(time-me.deathT)))}

// ================= main step =================
function step(dt){time+=dt;
  if(G.phase==='count'){const i=['w1','w2','s1','s2','s3'].findIndex(k=>took(k));let n=i;if(took('sUp'))n=(profile.cur+4)%5;if(took('sDown'))n=(profile.cur+1)%5;if(n>=0&&n!==profile.cur){profile.cur=n;saveProfile();dress(me);play('ui',.4)}hud.classes(G.cd>.4,profile.cur);G.cd-=dt;hud.count(G.cd,G);if(G.cd<=0){G.phase='play';hud.count(0,G);}}
  if(G.phase==='play'&&NET.cl&&NET.live)clientTick(dt);
  else if(G.phase==='play'){G.t-=dt;partyTick(dt);if(G.mode==='hp'){G.hpT-=dt;if(G.hpT<=0){G.hp++;G.hpT=60;placeZone();hud.note('Hardpoint moved','');for(const a of actors)if(a.ai)a.ai.goalT=0}const n=[0,0];for(const a of actors)if(inZone(a))n[a.team]++;G.own=n[0]&&n[1]?2:n[0]?0:n[1]?1:-1;if(G.own===0||G.own===1){G.acc+=dt;if(G.acc>=1){G.acc-=1;G.score[G.own]++;for(const a of actors)if(a.team===G.own&&inZone(a)){a.sc+=5;if(a.isMe||a.remote){a.zt=(a.zt||0)+1;if(a.zt%5===0)addScore(a,50,'Holding point')}}}}zoneFx()}modeTick(dt);dropTick();callouts();checkEnd()}
  const act=G.phase==='play';if(act){G.el+=dt;if(G.r.radar==='on')G.uav=G.vsat=time+1;if(!NET.cl||!NET.live){G.bt=(G.bt||0)-dt;if(G.bt<=0){G.bt=.5;botCalls()}}}
  if(G.mode==='inf')for(const a of actors)if(a.reskin&&a.alive){a.reskin=0;skin(a)}
  for(const a of actors){if(NET.live&&!own(a)){puppet(a,dt);if(NET.host&&a.alive&&healing(a))a.hp=Math.min(100,a.hp+dt*60);continue}if(a.alive){if(a.isMe){if(act)player(dt);else{if(G.phase==='count'){inp.mx=inp.mz=0;const s=.022*D*(.55+cfg.sens*.28);a.yaw-=inp.dx*s;a.pitch=clamp(a.pitch-inp.dy*s,-1.4,1.4);inp.dx=inp.dy=0;if(a.raise<1){a.raise=Math.min(1,a.raise+dt/(handle(a.w,1)+FIRST));if(a.raise>=1){a.w.seen=true;a.first=false}}}}}else if(act)bot(a,dt);if(!a.isMe&&healing(a))a.hp=Math.min(100,a.hp+dt*60)}
    else if(act){a.respawn-=dt;if(a.isMe){hud.respawn(a,G.r.resp-(time-a.deathT));const want=['use','reload','jump','melee'].map(took).some(Boolean);if(want)a.want=1;if((a.want&&time-a.deathT>Math.max(.45,G.r.resp))||(a.respawn<=0&&!kc))spawn(a)}else if(a.respawn<=0)spawn(a)}}
  if(act||G.phase==='end'){nadeTick(dt);objTick(dt)}
  if(act){histT-=dt;if(histT<=0){histT=1/30;record()}}
  if(G.phase==='end'){G.endT+=dt;if(G.endT>3.2&&!G.fk){G.fk=1;hud.endHide();if(G.last&&hist.length>40&&time-G.last.t<9)startKc(G.last.k,G.last.v,G.last.t,true);else hud.board(G,actors,me,true)}}
}
function callouts(){if(G.mode==='inf'){if(G.inf&&G.t<10&&Math.ceil(G.t)!==G.tk){G.tk=Math.ceil(G.t);play('ui',.6,null,6,1.4)}return}const m=G.mode,l=G.md.lim;let a,b;if(solo(m)){a=pts(me);b=Math.max(...actors.map(x=>x===me?0:pts(x)))}else[a,b]=G.score;const L=a>b?1:a<b?-1:0;if(L&&L!==G.lead){if(G.lead!==undefined||a+b>1){hud.note(L>0?(solo(m)?'You have taken the lead':'We have taken the lead'):solo(m)?'You have lost the lead':'We have lost the lead','');play('streak',.3,null,6,L>0?1.2:.7)}G.lead=L}
  const near=m==='hp'||m==='dom'?20:m==='kc'?8:solo(m)?3:8;if(!G.close&&Math.max(a,b)>=l-near){G.close=1;hud.note(a>=b?'Almost there':'They are close to winning',`${l-Math.max(a,b)} to go`)}
  if(G.t<60&&!G.m1){G.m1=1;hud.note('One minute left','')}if(G.t<10&&Math.ceil(G.t)!==G.tk){G.tk=Math.ceil(G.t);play('ui',.6,null,6,1.4)}}
function views(dt){const S=kc&&kc.S;const cp=cam.position;for(const a of actors){const v=a.view;if(!v)continue;const s=S?S[a.id]:null;
    if(S){if(!s||a.id===kc.k||!s.wp){v.show(false);continue}
      if(s.alive){v.show(true);v.setGun(...s.wp);v.update(s,dt,v.li);continue}
      if(a.id===kc.v&&v.dieArgs){if(!v.rag){v.show(true);v.die(W,...v.dieArgs)}v.update({alive:false},dt,v.li);v.show(true)}else v.show(false);continue}
    if(a.isMe&&a.alive&&!(ST.remote&&ST.remote.cam)){v.show(false);continue}
    if(!a.alive){v.show(true);v.update({alive:false},dt,v.li);continue}
    v.show(true);v.lt=(v.lt||0)-dt;if(v.lt<=0){v.lt=.2+R()*.1;v.ln=lightAt(V(a.pos.x,a.pos.y+1.1,a.pos.z))}v.li=lerpL(v.li||{},v.ln,1-Math.exp(-dt*7));
    v.update({x:a.pos.x,y:a.pos.y-a.stepOff,z:a.pos.z,yaw:a.yaw,pitch:a.pitch,h:a.stance,vx:a.vel.x,vz:a.vel.z,alive:true,sprint:a.sprinting,ads:a.ads>.5,reload:a.rel?a.relT/a.rel:0,air:!a.grounded},dt,v.li)}}
let zoneM;function placeZone(){if(zoneM)scene.remove(zoneM);zoneM=null;if(G.mode!=='hp')return;const z=W.zones[G.hp%W.zones.length];const g=new THREE.CylinderGeometry(z.r*1.0,z.r*1.0,1.5,4,1,true).rotateY(Math.PI/4).scale(Math.SQRT2,1,Math.SQRT2);zoneM=new THREE.Mesh(g,new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{c:{value:new THREE.Color(0xf0ead8)}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform vec3 c;void main(){gl_FragColor=vec4(c,pow(1.-u.y,2.2)*.55);}'}));zoneM.position.set(z.x,z.y+.78,z.z);scene.add(zoneM)}
function zoneFx(){if(zoneM)zoneM.material.uniforms.c.value.set([0x35c4d8,0xff5a30,0xf2d24a][G.own]??0xf0ead8)}


// ================= playing with friends =================
// The host's game is the real one: it runs the bots, the score and everyone's health. Each player moves, aims and fires on
// their own machine, so it feels the same as offline, and whoever does the shooting decides whether it hit.
let inquit=0,clk=null,tSnap=0,tState=0,tObj=0,goWait=null,loading=false,nextLoad=null,objN=0;const myObjs=new Map();
const own=a=>!NET.live||a===me||NET.host&&!a.remote;
const A3=v=>v?[+v.x.toFixed(2),+v.y.toFixed(2),+v.z.toFixed(2)]:null,V3=q=>V(q[0],q[1],q[2]),flip=t=>NET.flip&&(t===0||t===1)?1-t:t;
const inMatch=()=>friends().filter(p=>p.inm);
const emit=(m,skip)=>{if(!NET.live)return;if(NET.host){for(const p of inMatch())if(p!==skip)p.send(m)}else NET.up0.send(m)};
const gkey=a=>a.w?a.w.id+a.w.atts.join()+a.w.camo:'',wOf=a=>[a.w.id,a.w.atts,a.w.camo];
const spMsg=a=>({t:'sp',a:a.id,p:[+a.pos.x.toFixed(2),+a.pos.y.toFixed(2),+a.pos.z.toFixed(2),+a.yaw.toFixed(3)],w:wOf(a),pk:Object.keys(a.perks)});
// who sits where: friends share the host's team unless the lobby says to split up
function seats(o){const F=friends(),n=sizes(o.mode,o.rules,F.length,NET.split),{sz,tot}=n,names=(o.names||NAMES.slice().sort(()=>R()-.5)).slice(0,tot),free=[];
  const teams=!solo(o.mode)&&o.mode!=='inf';if(teams&&NET.split){for(let i=0;i<sz;i++){free.push(sz+i);if(i+1<sz)free.push(i+1)}}else for(let i=1;i<tot;i++)free.push(i);
  names[0]=NET.name;for(const p of F){p.id=free.shift();p.ready=false;p.inm=0;names[p.id]=p.name}Object.assign(o,{n,rules:cleanRules(o.rules)});const m={map:o.map,mode:o.mode,diff:o.diff,rules:o.rules,n};for(const p of F)p.send({t:'load',o:m,names,id:p.id});return{id:0,names}}
// everyone loads first, then the match starts together. A slow loader drops in when ready.
async function meet(){if(NET.host){const t0=performance.now();for(;;){const F=friends().filter(p=>p.id!==undefined),n=F.filter(p=>!p.ready).length;if(!n||performance.now()-t0>45000)break;ui.progress(1,`Waiting for ${n===1?F.find(p=>!p.ready).name:n+' friends'}`);await new Promise(r=>setTimeout(r,100));if(!G)return false}
    for(const p of friends())if(p.ready&&p.id!==undefined)seat(p,false);for(const a of actors)if(a.alive)a.alive=false;for(const a of actors)spawn(a);return true}
  NET.up0.send({t:'ready'});ui.progress(1,'Waiting for the host');const m=await new Promise(r=>goWait=r);goWait=null;if(!m||!G)return false;takeGo(m);return true}
function begin(){NET.live=true;keepTime();clk=null;myObjs.clear();tSnap=tState=tObj=0;if(NET.host){for(const p of friends())if(p.ready&&p.id!==undefined)p.send(goMsg(1));for(const a of actors)a.gk=gkey(a)}else{me.gk=gkey(me);if(G.phase!=='count'){spawn(me)}else emit(spMsg(me))}}
function seat(p,late){const a=actors[p.id];if(!a||a===me)return;a.remote=p;a.ai={};a.nb=[];a.nsh=undefined;a.clk=null;a.name=p.name;p.inm=1;if(late){a.alive=false;a.view&&a.view.show(false);a.sc=a.k=a.d=a.a=a.gt=0;hud.rename(a);emit({t:'nm',a:a.id,n:a.name},p);hud.note(`${p.name} joined`,'')}}
function goMsg(start){const g=G;return{t:'go',start,g:{t:g.t,cd:g.cd,phase:g.phase,score:g.score,inf:g.inf,infT:g.infT,sv:g.sv,sv2:g.sv2,sharp:g.sharp,hp:g.hp,hpT:g.hpT,el:g.el},s:stateMsg(),a:actors.map(a=>({...spMsg(a),n:a===me?NET.name:a.name,al:a.alive?1:0,tm:a.team,ar:a.armed?1:0})),o:start?[]:objs.filter(o=>o.nid).map(onMsg)}}
function takeGo(m){const g=m.g;Object.assign(G,{t:g.t,cd:g.cd,phase:g.phase==='end'?'play':g.phase,inf:g.inf,infT:g.infT,sv:g.sv,sv2:g.sv2,sharp:g.sharp,hp:g.hp,hpT:g.hpT,el:g.el||0});for(const q of m.a){const a=actors[q.a];if(!a)continue;if(G.mode==='inf'){a.team=q.tm;a.armed=q.ar}if(a===me){me.pos.set(...q.p.slice(0,3));me.yaw=q.p[3];const k=partyKit(me);if(k)giveKit(me,k,['light','cond']);vm.setGun(me.w.id,me.w.atts,me.w.camo)}else{a.name=q.n;a.alive=false;if(q.al)netSpawn(a,q);else a.view.show(false);if(G.mode==='inf')skin(a)}}takeState(m.s);placeZone();for(const o of m.o)takeOn(o)}
function netSpawn(a,m){a.pos.set(...m.p.slice(0,3));a.yaw=m.p[3];a.pitch=0;a.vel.set(0,0,0);Object.assign(a,{alive:true,hp:100,stance:0,h:MV.h[0],eye:MV.eye[0],grounded:true,sprinting:false,slide:0,dive:0,rel:0,ads:0,stepOff:0,lean:0,nb:[],nsh:undefined,spawnT:time,dmgBy:{},streak:0,run:0,stun:0,blind:0});if(a.view)a.view.rag=null;netGear(a,m.w,m.pk);if(G.mode==='inf')a.reskin=1}
function netGear(a,w,pk){if(!GUNS[w[0]])return;const P=pk||Object.keys(a.perks);a.equip({id:w[0],atts:w[1],camo:w[2]},null,P);if(a.view){a.view.setGun(w[0],w[1],w[2])}}
// somebody else's soldier: smooth between the positions that arrived, a tenth of a second behind
function puppet(a,dt){if(!a.alive)return;const B=a.nb;if(B&&B.length){const T=performance.now()/1000-.1;while(B.length>2&&B[1].t<=T)B.shift();const p=B[0],q=B[1]||p,k=q===p?1:clamp((T-p.t)/Math.max(.001,q.t-p.t),0,1),far=Math.abs(q.x-p.x)+Math.abs(q.z-p.z)>5,s=k>.5||far?q:p;
    if(far)a.pos.set(q.x,q.y,q.z);else a.pos.set(p.x+(q.x-p.x)*k,p.y+(q.y-p.y)*k,p.z+(q.z-p.z)*k);a.yaw=p.yaw+wrap(q.yaw-p.yaw)*k;a.pitch=p.pitch+(q.pitch-p.pitch)*k;a.vel.set(s.vx,0,s.vz);const f=s.f;a.sprinting=!!(f&2);a.ads+=((f&4?1:0)-a.ads)*Math.min(1,dt*14);a.grounded=!(f&8);a.slide=f&16?1:0;a.dive=f&32?1:0;a.rel=f&64?1:0;a.relT=s.rel;a.stance=s.st;a.h=MV.h[s.st];a.lean=s.lean}
  const e=MV.eye[a.stance]-(a.slide?.17:0);a.eye+=(e-a.eye)*(1-Math.exp(-dt*(a.dive||a.slide?16:11)));if(a.stun>0)a.stun-=dt;if(a.blind>0)a.blind-=dt;steps(a,dt)}
function snapBuf(){const L=NET.host?actors:[me],b=new ArrayBuffer(6+L.length*21),d=new DataView(b),i16=(o,v)=>d.setInt16(o,clamp(Math.round(v),-32767,32767));d.setUint8(0,1);d.setUint32(1,performance.now()>>>0);d.setUint8(5,L.length);let o=6;for(const a of L){const z=a.remote&&a.nb&&a.nb.length?a.nb[a.nb.length-1]:null,f=z?z.f&~1|(a.alive?1:0):(a.alive?1:0)|(a.sprinting?2:0)|(a.ads>.5?4:0)|(a.grounded?0:8)|(a.slide?16:0)|(a.dive?32:0)|(a.rel?64:0);const p=z||a.pos;d.setUint8(o,a.id);d.setUint8(o+1,f);d.setUint8(o+2,z?z.st:a.stance);d.setUint8(o+3,a.remote?a.nsh||0:a.shots&255);i16(o+4,p.x*100);i16(o+6,(z?z.y:a.pos.y-a.stepOff)*100);i16(o+8,p.z*100);i16(o+10,wrap(z?z.yaw:a.yaw)*1e4);i16(o+12,(z?z.pitch:a.pitch)*1e4);d.setInt8(o+14,clamp(Math.round((z?z.vx:a.vel.x)*10),-127,127));d.setInt8(o+15,clamp(Math.round((z?z.vz:a.vel.z)*10),-127,127));d.setUint8(o+16,Math.round(clamp(z?z.rel:a.rel?a.relT/a.rel:0,0,1)*200));d.setUint8(o+17,Math.max(0,Math.round(a.hp)));d.setInt8(o+18,Math.round((z?z.lean:a.lean||0)*100));o+=21}return b}
function takeSnap(from,buf){if(!NET.live||!G)return;const d=new DataView(buf);if(d.getUint8(0)!==1)return;const sent=d.getUint32(1)/1000,now=performance.now()/1000,H=from;const off=now-sent;if(H.clk===undefined||H.clk===null||off<H.clk||off>H.clk+3)H.clk=off;else H.clk+=(off-H.clk)*.004;const t=sent+H.clk,n=d.getUint8(5);for(let i=0,o=6;i<n;i++,o+=21){const id=d.getUint8(o),a=actors[id];if(!a)continue;if(NET.host&&a.remote!==from)continue;const f=d.getUint8(o+1),sh=d.getUint8(o+3);if(a===me){if(me.alive&&f&1&&time-me.spawnT>1)me.hp=d.getUint8(o+17);continue}if(!a.alive||!(f&1))continue;
    const z={t,f,st:Math.min(2,d.getUint8(o+2)),x:d.getInt16(o+4)/100,y:d.getInt16(o+6)/100,z:d.getInt16(o+8)/100,yaw:d.getInt16(o+10)/1e4,pitch:d.getInt16(o+12)/1e4,vx:d.getInt8(o+14)/10,vz:d.getInt8(o+15)/10,rel:d.getUint8(o+16)/200,lean:d.getInt8(o+18)/100},B=a.nb=a.nb||[];if(B.length&&t<=B[B.length-1].t)continue;B.push(z);if(B.length>12)B.shift();if(NET.cl)a.hp=d.getUint8(o+17);
    if(a.nsh===undefined)a.nsh=sh;else{const k=sh-a.nsh&255;a.nsh=sh;if(k&&k<40){const q=a.shots;for(let j=0;j<Math.min(3,k);j++){a.w.ammo=99;a.yaw=z.yaw;a.pitch=z.pitch;fire(a);a.kp=a.ky=a.kvp=a.kvy=0}a.shots=q+k}}}}
const stateMsg=()=>({t:'st',g:[+G.t.toFixed(1),G.score[0],G.score[1],G.hp,+G.hpT.toFixed(1),G.own,G.inf,+G.infT.toFixed(1),+G.cd.toFixed(1)],a:actors.map(a=>[a.sc,a.k,a.d,a.a,a.gt||0]),f:G.flags?G.flags.map(f=>[f.own,+f.prog.toFixed(2),f.con?1:0,f.by]):0});
const sendState=()=>{if(NET.live&&NET.host)emit(stateMsg())};
function takeState(m){const g=m.g;if(Math.abs(G.t-g[0])>.6)G.t=g[0];if(G.mode!=='inf')G.score=NET.flip?[g[2],g[1]]:[g[1],g[2]];if(G.hp!==g[3]){G.hp=g[3];placeZone();hud.note('Hardpoint moved','')}G.hpT=g[4];G.own=flip(g[5]);if(!G.inf)G.infT=g[7];m.a.forEach((q,i)=>{const a=actors[i];if(a){[a.sc,a.k,a.d,a.a]=q;a.gt=q[4]}});
  if(m.f&&G.flags)m.f.forEach((q,i)=>{const f=G.flags[i],o=flip(q[0]);if(o!==f.own){const was=f.own;f.own=o;if(NET.live)hud.note(o===me.team?`We captured ${'ABC'[i]}`:was===me.team?`We lost ${'ABC'[i]}`:`They took ${'ABC'[i]}`,'')}f.prog=q[1];f.con=!!q[2];f.by=flip(q[3]);f.m.material.uniforms.c.value.set([0x35c4d8,0xff5a30][o]??0xf0ead8)})}
// the parts of a mode that a guest's machine works out for itself between updates
function clientTick(dt){G.t=Math.max(0,G.t-dt);if(G.mode==='inf'){if(!G.inf){G.t=G.md.time;const n0=Math.ceil(G.infT);G.infT=Math.max(0,G.infT-dt);const n=Math.ceil(G.infT);if(n!==n0&&n>0&&(n===10||n<=5)){hud.note(`Infection in ${n}`,n===10?'Find somewhere to hold':'');play('ui',.4)}}
    if(me.alive&&bare(me)&&me.ln<1&&!me.nadeKind){me.axT=(me.axT||0)+dt;if(me.axT>9){me.axT=0;me.ln=1;hud.ammo(me)}}const n=survivors().length;if(G.inf&&n===1&&me.team===1)G.uav=time+.5;G.score=me.team===1?[actors.length-n,n]:[n,actors.length-n]}
  if((G.mode==='gun'||G.mode==='sharp')&&me.alive&&me.w.res<me.w.g.mag)me.w.res=me.w.g.mag*2;if(G.mode==='hp'){G.hpT-=dt;zoneFx()}
  for(let i=tagsL.length-1;i>=0;i--){const t=tagsL[i];t.m.rotation.y+=dt*2.4;if(time-t.t>31){scene.remove(t.m);tagsL.splice(i,1)}}dropTick();callouts()}
// ---- machines and equipment that somebody else owns ----
const onMsg=o=>({t:'on',n:o.nid,a:o.a.id,k:o.k,nm:o.name||'',hp:o.hp,r:o.r,hy:o.hy,c:o.crate,s:+o.m.scale.x.toFixed(2),p:A3(o.m.position),g:o.tag});
function takeOn(m){if(objs.some(o=>o.net===m.n))return;const a=actors[m.a];if(!a)return;let g=null,h=null;if(m.k==='sentry')({m:g,h}=makeSentry());else if(m.k==='seek')g=makeDrone();else g=ST.model(m.k,m.nm,a);if(!g)return;g.scale.setScalar(m.s||1);const p=V3(m.p);g.position.copy(p);scene.add(g);
  const o={st:1,t:0,net:m.n,k:m.k,a,p,m:g,h,name:m.nm,tag:m.g,hp:m.hp,r:m.r,hy:m.hy,crate:m.c,last:time,tick(o,dt){if(o.gone||time-o.last>6)return false;const w=o.w;if(w){const k=1-Math.exp(-dt*13);if(p.distanceTo(w.p)>9)p.copy(w.p);else p.lerp(w.p,k);g.position.copy(p);g.quaternion.slerp(w.q,k);const z=o.h||g.gun;if(z)z.rotation.y+=wrap(w.y-z.rotation.y)*k;if(g.chute)g.chute.visible=!o.down}if(g.ro)g.ro.forEach(r=>r.rotation.y+=dt*34);if(g.lg)g.lg.forEach((l,j)=>l.rotation.x=Math.sin(o.t*15+(j%3?0:Math.PI)+(j>1?.6:0))*.75);if(g.ro){o.hum=(o.hum||0)-dt;if(o.hum<0){o.hum=.17;play('rotor',o.k==='heli'?.8:.25,p,o.k==='heli'?16:4,o.k==='heli'?1:2.2)}}return true}};objs.push(o)}
function objSend(){const L=[];for(const o of objs)if(o.m&&!o.net&&o.k!=='rocket'&&o.a&&own(o.a)){if(!o.nid){o.nid=me.id+'_'+(++objN);myObjs.set(o.nid,o);emit(onMsg(o))}const q=o.m.quaternion,z=o.h||o.m.gun;L.push([o.nid,...A3(o.m.position),+q.x.toFixed(3),+q.y.toFixed(3),+q.z.toFixed(3),+q.w.toFixed(3),z?+z.rotation.y.toFixed(2):0,o.down?1:0])}
  for(const[k,o]of myObjs)if(!objs.includes(o)){myObjs.delete(k);emit({t:'ox',n:k,b:o.hp!==undefined?1:0})}if(L.length)fast(JSON.stringify({t:'ob',l:L}))}
const fast=(d,skip)=>{if(NET.host){for(const p of inMatch())if(p!==skip)p.fast(d)}else NET.up0.fast(d)};
const nearDrop=(x,z,g)=>{let b=null,bd=3;for(const d of drops)if(d.w.id===g){const q=Math.hypot(d.x-x,d.z-z);if(q<bd){bd=q;b=d}}return b};
// things any player can cause; the host passes them on to the others
const SHARED={sp(m){const a=actors[m.a];if(a&&a!==me)netSpawn(a,m)},gr(m){const a=actors[m.a];if(a&&a!==me)netGear(a,m.w,m.pk)},
  nd(m){const a=actors[m.a];if(!a)return;const g=gear(m.k);if(g.userData.pin)g.userData.pin.visible=false;if(m.k!=='axe')g.scale.setScalar(1.25);scene.add(g);addNade({net:1,id:m.id,a,k:m.k,p:V3(m.p),v:V3(m.v),t:m.n,m:g});play('knife',.3,a.pos,3)},
  nx(m){const i=nades.findIndex(n=>n.id===m.id);if(i>=0){scene.remove(nades[i].m);nades.splice(i,1)}},
  bm(m){const a=actors[m.a];if(a)explode(V3(m.p),a,m.k,!!m.b,m.g,1)},sk(m){const a=actors[m.a];if(a)shock(V3(m.p),a,1)},
  us(m){const a=actors[m.a],id=m.k;if(!a||!SK[id])return;usedNow(a,id);const foe=a.enemy(me);if(id==='uav'||id==='vsat'){const t=time+(id==='uav'?30:45);if(foe)G.euav=t;else if(id==='uav')G.uav=Math.max(G.uav,t);else G.vsat=t}else if(id==='cuav')jam(a);else if(id==='emp'){ST.use(a,'emp');return}announce(a,id)},
  on:takeOn,ox(m){const o=objs.find(o=>o.net===m.n);if(o){o.gone=1;if(m.b)fx.boom(o.p,.6)}},ob(m){for(const q of m.l){const o=objs.find(o=>o.net===q[0]);if(o){o.last=time;o.w={p:V(q[1],q[2],q[3]),q:new THREE.Quaternion(q[4],q[5],q[6],q[7]).normalize(),y:q[8]};o.down=q[9]}}},
  tr(m){const p=V3(m.p);fx.tracer(p,V3(m.q));flash(p,1.2);play(m.s,.6,p,9)},ct(m){const o=myObjs.get(m.n);if(o)o.gone=1},sh(m){const o=myObjs.get(m.n),a=actors[m.a];if(o&&a)ST.hit(o,m.d,a,1)},
  tk(m){const d=nearDrop(m.x,m.z,m.g);if(d){drops.splice(drops.indexOf(d),1);scene.remove(d.m)}},dg(m){const a=actors[m.a];if(!a||!GUNS[m.w[0]])return;dropGun(a,{g:buildStats(m.w[0],m.w[1]),id:m.w[0],atts:m.w[1],camo:m.w[2],ammo:m.n[0],res:m.n[1]},m.p)}};
const unpack=o=>({...o,p:o.p?V3(o.p):undefined,dir:o.dir?V3(o.dir):V(),net:1});
const OWNED=new Set(['sp','gr','nd','bm','sk','us','on','dg']); // a guest may only send these about their own soldier
function onHost(p,m){if(m.t==='ready'){p.ready=true;if(NET.live&&!p.inm){if(!actors[p.id]||actors[p.id].remote||actors[p.id]===me)p.id=freeSeat();if(p.id===undefined)return;seat(p,true);p.send(goMsg(0))}return}if(!NET.live||!G||!p.inm)return;const A=actors[p.id];
  if(m.t==='h'){const b=actors[m.b],a=m.a<0?null:actors[m.a];if(!b||a&&a!==A||!a&&b!==A)return;if(m.o.gun==='guard')b.stun=Math.max(b.stun,.5);hurt(b,Math.min(1000,+m.d||0),a,unpack(m.o));return}
  if(m.t==='ps'){const a=actors[m.a];if(!a)return;const n=clamp(+m.n||0,0,500);if(a===A)a.sc+=n;else addScore(a,n,String(m.why).slice(0,40));return}
  const f=SHARED[m.t];if(!f)return;if(OWNED.has(m.t)&&m.a!==p.id)return;if(m.t==='sp'&&A.alive)A.alive=false;f(m);if(m.t==='ob'||m.t==='tr')fast(JSON.stringify(m),p);else emit(m,p)}
const freeSeat=()=>{const L=actors.filter(a=>a!==me&&!a.remote&&!friends().some(p=>p.id===a.id)),S=NET.split?L.slice().sort((a,b)=>friends().filter(p=>actors[p.id]&&actors[p.id].team===a.team).length-friends().filter(p=>actors[p.id]&&actors[p.id].team===b.team).length):L.filter(a=>a.team===me.team).concat(L);return S[0]?S[0].id:undefined};
function onGuest(m){if(m.t==='load'){if(!m.o||!MODES[m.o.mode]||!MAPS.some(q=>q.id===m.o.map))return;const z=m.o.n;if(!z||!(z.tot>0&&z.tot<=18&&z.sz>0&&z.sz<=9))return;nextLoad=m;if(goWait)goWait(null);runLoads();return}if(m.t==='go'){if(goWait)goWait(m);return}if(m.t==='lobby'){nextLoad=null;if(goWait)goWait(null);NET.live=NET.playing=false;if(G||loading){clearMatch();state.paused=false;inp.active=false;unlock();hud.off();ui.menu('net')}return}
  if(!NET.live||!G)return;const f=SHARED[m.t];if(f){f(m);return}
  switch(m.t){case'st':takeState(m);break;case'k':netKill(m);break;case'end':{if(G.phase==='end')break;G.say=m.say;let w=m.w;if(G.mode==='inf')w=m.s?me.team===0?0:1:me.first1?0:1;else if(solo(G.mode))w=m.top===me.id?0:1;else w=flip(w);finish(w);break}
    case'hu':{if(!me.alive)break;me.hp=m.hp;me.lastHit=time;const f=me.perks.tough?.35:1;if(m.p)hud.hurt(V3(m.p),me);play('hurt',.6);rumble(.5,.5,90);me.kvp+=(30+R()*26)*f;me.kvy+=(R()-.5)*50*f;if(!me.kp)me.kp=1e-5;if(m.g==='guard'){me.stun=Math.max(me.stun,.5);hud.stun=Math.max(hud.stun,.35)}break}
    case'pt':addScore(me,m.n,m.why,-1);break;case'md':hud.medal(m.n);break;case'nt':hud.note(String(m.a).slice(0,60),String(m.b).slice(0,80));break;case'nm':{const a=actors[m.a];if(a&&a!==me){a.name=m.n;a.alive=false;a.view&&a.view.show(false);hud.rename(a);hud.note(m.l?`${m.l} left`:`${m.n} joined`,'')}break}
    case'tg':{const i=tagsL.findIndex(t=>t.id===m.id);if(i>=0){scene.remove(tagsL[i].m);tagsL.splice(i,1)}if(m.a===me.id){play('pin',.7);hud.medal(m.d?'Denied':'Confirmed')}break}
    case'rg':{const up=G.mode==='gun'&&m.gt>(me.gt||0),sh=m.sharp!==G.sharp;me.gt=m.gt;me.armed=m.armed;G.sharp=m.sharp;reKit(me);if(up){play('streak',.45,null,6,1.25);if(m.gt<18)hud.note(GUNS[LADDER[m.gt]].name,`Gun ${m.gt+1} of 18`)}if(sh&&G.mode==='sharp'){hud.note(GUNS[G.sharp].name,'New gun for everyone');play('streak',.4)}break}
    case'tn':{const a=actors[m.a];if(!a)break;a.team=1;a.armed=m.first?1:0;G.inf=1;if(a.alive)skin(a);else a.reskin=1;if(m.first){a.first1=1;if(a===me)for(const k of['light','cond','dex'])me.perks[k]=1;hud.note(a===me?'You are infected':`${a.name} is infected`,a===me?'Kill the survivors. Your first kill costs you your gun':'Stay together and hold your ground');play('streak',.7,null,6,.5)}else{const L=survivors();if(a===me)hud.note('You are infected','Knife or axe the survivors');else if(L.length===1){hud.note(L[0]===me?'Last survivor':'One survivor left',L[0]===me?'They can all see you':'');play('streak',.6)}}break}}}
function netKill(m){const b=actors[m.v],a=m.k>=0?actors[m.k]:null,o=unpack(m.o);if(!b)return;if(b===me){dropFrag(me);if(ST.remote)ST.end();endCall(me);PG.died();me.nadeKind=null}else if(a===me&&me.enemy(b))myKill(b,o);dropGun(b);b.drop=0;b.nadeFrom=undefined;b.alive=false;b.hp=0;b.respawn=Math.max(5.6,G.r.resp);b.streak=0;b.run=0;b.brst=0;b.want=0;b.deathT=time;b.deathP=b.eyePos(V());fallDown(b,o);hud.feed(a,b,o.gun,o,me);
  if(a&&a!==b&&a.enemy(b)){G.last={k:a.id,v:b.id,t:time,gun:o.gun,trick:o.tn};if(G.mode==='kc')dropTag(b,m.tag);if(a===me){hud.hit(false,true);play('kill',.55);if(me.perks.scav&&me.w){me.w.res=Math.min(me.w.g.res*1.5,me.w.res+me.w.g.mag);if(me.leth&&!bare(me))me.ln=Math.max(me.ln,1);hud.ammo(me)}}}
  if(b===me){hud.dead(a&&a!==b?a:null,o,b);b.kcAt=a&&a!==b&&G.r.kcam?time+1.5:1e9;b.killer=a;unzoom()}}
async function runLoads(){if(loading)return;loading=true;try{while(nextLoad){const m=nextLoad;nextLoad=null;await startMatch({...m.o,net:{id:m.id,names:m.names}})}}catch(e){console.error(e)}loading=false;if(!G&&NET.cl&&!nextLoad)ui.menu('net')}
function netTick(dt){for(const a of actors)if(own(a)&&a.alive&&a.w){const k=gkey(a);if(k!==a.gk){a.gk=k;emit({t:'gr',a:a.id,w:wOf(a),pk:Object.keys(a.perks)})}}
  tSnap+=dt;if(tSnap>=.05){tSnap=Math.min(.05,tSnap-.05);if(NET.host||me.alive)fast(snapBuf())}tObj+=dt;if(tObj>=.066){tObj=0;objSend()}if(NET.host){tState+=dt;if(tState>=.25){tState=0;sendState()}}}
NET.ver='3.'+Object.keys(GUNS).length+'.'+MAPS.length+'.'+Object.keys(MODES).length;NET.hooks.change=()=>ui.net();
NET.hooks.msg=(p,m)=>NET.host?onHost(p,m):onGuest(m);NET.hooks.bin=(p,b)=>takeSnap(p,b);
NET.hooks.join=p=>{if(NET.live&&G&&G.phase!=='end'){p.id=freeSeat();if(p.id===undefined)return;p.ready=false;const names=actors.map(a=>a===me?NET.name:a.name);names[p.id]=p.name;const o=G.opts;p.send({t:'load',o:{map:o.map,mode:o.mode,diff:o.diff,rules:o.rules,n:o.n},names,id:p.id})}};
NET.hooks.leave=p=>{const a=p.id!==undefined&&G?actors[p.id]:null;if(a&&a.remote===p){const n=a.name;a.remote=null;a.nb=null;a.name=NAMES.find(q=>!actors.some(b=>b.name===q))||'Bot';hud.rename(a);for(const o of objs)if(o.net&&o.a===a)o.gone=1;emit({t:'nm',a:a.id,n:a.name,l:n});hud.note(`${n} left`,'A bot takes the spot');a.alive=false;if(G.phase!=='end')spawn(a)}};
NET.hooks.lost=()=>{NET.live=false;nextLoad=null;if(goWait)goWait(null);if(G||loading){clearMatch();state.paused=false;inp.active=false;unlock();hud.off();ui.menu('net')}else NET.hooks.change()};
// a hidden window stops drawing, and a stopped host would freeze everyone, so a small worker keeps time instead
let ticker=0;const keepTime=()=>{if(ticker)return;ticker=1;try{const w=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),33)'])));w.onmessage=()=>{if(document.hidden&&NET.live&&running)try{frame(performance.now())}catch(e){console.error(e)}}}catch(e){}};

// ================= loading =================
// what the gun reflects: this map's light with most of the blue taken out, plus a bright band and a sun glow for clean highlights
let gunEnv=null;function studio(th){const c=h=>new THREE.Color(h),g=k=>{const l=k.r*.3+k.g*.59+k.b*.11;return k.lerp(new THREE.Color(l,l*.985,l*.95),.72)},m=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:g(c(th.sky[0]))},b:{value:g(c(th.sky[1]))},s:{value:th._d},k:{value:th.night?.55:1}},vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;uniform vec3 a,b,s;uniform float k;void main(){vec3 d=normalize(v);vec3 c=mix(b*1.15,a*.9+.12,smoothstep(0.,.8,d.y));c=mix(vec3(.16,.145,.125),c,smoothstep(-.10,.06,d.y));float m=max(dot(d,s),0.);c+=vec3(1.,.95,.86)*(pow(m,40.)*7.+pow(m,6.)*.5)*k;float az=atan(d.z,d.x);c+=vec3(1.,.99,.96)*k*1.5*smoothstep(.30,.42,d.y)*(1.-smoothstep(.60,.75,d.y))*smoothstep(.2,.7,sin(az*3.+1.));gl_FragColor=vec4(c,1.);}'});
  const es=new THREE.Scene(),q=new THREE.Mesh(new THREE.SphereGeometry(40,32,20),m);es.add(q);const t=pmrem.fromScene(es,.015,.1,100);q.geometry.dispose();m.dispose();return t}
let loadedId=null;
async function loadMap(id,prog){if(loadedId===id)return;const def=MAPS.find(m=>m.id===id);clearMatch();
  if(W){scene.remove(W.group);W.group.traverse(o=>o.geometry&&o.geometry.dispose());scene.remove(W.extra)}
  W=new World(def).build();W.def=def;try{W.dress()}catch(e){console.error(e);W.s=1}W.finish();prog(.03);await tick();await loadScans(Object.keys(W.parts));prog(.05);await tick();W.buildNav();th=def.theme;th._d=V(...th.dir).normalize();prog(.1);await tick();
  await W.bake(scene,p=>prog(.1+p*.82));
  W.extra=new THREE.Group();W.extra.add(backdrop(th,W));for(const s of W.signs)W.extra.add(signMesh(s));scene.add(W.extra);
  if(sky){scene.remove(sky);sky.geometry.dispose()}sky=makeSky(th);scene.add(sky);
  const es=new THREE.Scene(),s2=makeSky(th);s2.scale.setScalar(.05);es.add(s2);if(env)env.dispose();env=pmrem.fromScene(es,.02,.1,100);scene.environment=env.texture;if(gunEnv)gunEnv.dispose();gunEnv=studio(th);vm.scene.environment=gunEnv.texture;
  scene.fog=new THREE.Fog(th.fog[0],th.fog[1]*1.3,th.fog[2]*1.3);sun.color.set(th.sun);sun.intensity=th.si*(th.night?1:1.22);sun.position.copy(th._d).multiplyScalar(140);const c=sun.shadow.camera;const hs=Math.hypot(W.x1-W.x0,W.z1-W.z0)/2+2;c.left=c.bottom=-hs;c.right=c.top=hs;c.near=20;c.far=260;const cx=(W.x0+W.x1)/2,cz=(W.z0+W.z1)/2;sun.target.position.set(cx,0,cz);sun.position.add(sun.target.position);sun.target.updateMatrixWorld();c.updateProjectionMatrix();
  for(const n of Object.keys(W.parts))getMat(n).envMapIntensity=th.env*(th.night?1:1.4);ren.toneMappingExposure=th.exp||1;hud.plan(W);loadedId=id;prog(.96);await tick();ren.compile(scene,cam);prog(1)}
const tick=()=>new Promise(r=>setTimeout(r));
function clearMatch(){if(me)endCall(me);for(const a of actors)if(a.view)a.view.dispose();actors=[];me=null;for(const n of nades)scene.remove(n.m);nades.length=0;for(const o of objs)if(o.m)scene.remove(o.m);objs=[];for(const t of tagsL)scene.remove(t.m);tagsL=[];for(const d of drops)scene.remove(d.m);drops=[];if(ST)ST.remote=null;hud.remote(null);hud.use(null);if(G&&G.flags)for(const f of G.flags)scene.remove(f.m);hist=[];kc=null;if(zoneM){scene.remove(zoneM);zoneM=null}if(fx)fx.clear();G=null}
async function warm(){ui.classThumbs(ren,vm);hud.sils(ren,vm,[...actors.flatMap(a=>a.ws.map(w=>w.id)),...pool.flatMap(q=>q.map(w=>w.id)),...profile.cls.flatMap(c=>[c.p,c.s].filter(Boolean).map(w=>w.id))]);const c=myClass(),keep=me.w,n=(id,at=[],cm='none')=>{vm.setGun(id,at,cm);for(const m of[vm.knife,vm.nade,vm.mfg])m.visible=true;vm.showTab();for(const k of Object.keys(GT))vm.hold(k);for(const k in vm.gear)vm.gear[k].visible=true;vm.arms.g.visible=vm.rig.visible=true;shoot()};
  const shoot=()=>{const v=ren.getSize(new THREE.Vector2());cam.position.set(me.pos.x,me.pos.y+1.6,me.pos.z);cam.updateMatrixWorld(true);ren.shadowMap.needsUpdate=true;const q=post&&post.ok&&cfg.q!=='low';if(q)post.begin(cfg.q==='high'&&pr>.95?4:pr<.75?0:2);ren.autoClear=true;ren.render(scene,cam);ren.autoClear=false;if(q){post.aoOn=pr>=.75;post.shade(cam)}ren.clearDepth();ren.render(vm.scene,vm.cam);if(q){post.shade(vm.cam,.02,3);ren.autoClear=true;post.end({grade:th.grade});ren.autoClear=false}};
  const cull=[];scene.traverse(m=>{if(m.isMesh&&m.frustumCulled){cull.push(m);m.frustumCulled=false}});for(const a of actors)a.view&&a.view.show(true);
  const L=[c.p,c.s,{id:'reaper'},{id:'thumper'},...profile.cls.map(q=>q.p)].filter(Boolean);let i=0;for(const l of L){n(l.id,l.atts||[],l.camo||'none');if(++i%2===0)await tick()}
  for(const m of cull)m.frustumCulled=true;vm.setGun(keep.id,keep.atts,keep.camo);for(const a of actors)if(a.isMe&&a.view)a.view.show(false);ren.getContext().finish();await tick()}
export async function startMatch(o){if(NET.cl&&!o.net)return;const N=NET.host?seats(o):o.net||null;NET.live=false;NET.playing=!!N;if(NET.host)share();initAudio(cfg.vol/100);ui.loading(MAPS.find(m=>m.id===o.map),MODES[o.mode]);inp.active=false;const shown=performance.now();await tick();clearMatch();await loadMap(o.map,p=>ui.progress(p));clearMatch();
  const B=MODES[o.mode],r=fullRules(o.rules,o.mode),{sz,tot}=o.n||sizes(o.mode,o.rules),MD={...B,time:r.time||B.time,lim:r.score&&o.mode!=='gun'&&o.mode!=='inf'?r.score:B.lim};MV.grav=GRAV*r.grav/100;G={r,el:0,used:[],mode:B.base||o.mode,md:MD,diff:o.diff,score:[0,0],t:MD.time,phase:'count',cd:6.4,euav:0,hp:0,hpT:60,acc:0,own:-1,uav:0,vsat:0,opts:o,inf:0,infT:12,sv:SURV[R()*SURV.length|0],sv2:R()<.5?'judge':'anvil',sharp:SHARP[R()*SHARP.length|0],shT:45};time=10;const nm=o.names||NAMES.slice().sort(()=>R()-.5);
  const mi=N?N.id:0;NET.flip=!!(N&&!solo(o.mode)&&o.mode!=='inf'&&mi>=sz);for(let i=0;i<tot;i++){const t=solo(o.mode)?-1:o.mode==='inf'?0:flip(i<sz?0:1);const a=new Actor(i===mi?'You':N?N.names[i]:nm[i],t,i===mi);a.id=i;a.ai={};actors.push(a);if(i===mi)me=a}
  for(const a of actors){const fr=!a.enemy(me)||a.isMe;a.view=new SoldierView(scene,fr||o.mode==='inf'?0:1);a.skin=0;a.view.li=null}
  makePool();if(G.mode==='dom')placeFlags();for(const a of actors)spawn(a);placeZone();await warm();ui.progress(1);if(N&&!await meet(o))return;/* long enough to read the map name and the tip */if(!window.__manual&&!N)await new Promise(r=>setTimeout(r,Math.max(0,3400-(performance.now()-shown))));me.ready=[];me.call=null;PG.begin();sprTog=adsTog=false;hud.start(G,G.md,me,actors);ui.play();inp.active=true;clearHits();if(!inp.pad)lock();state.paused=false;if(N)begin()}
export function pause(auto){if(!G||G.phase==='end'||!me)return;if(state.paused&&auto)return;state.paused=!state.paused;if(auto)state.paused=true;ui.pause(state.paused);inp.active=!state.paused;for(const k in inp.keys)inp.keys[k]=false;clearHits();if(state.paused)unlock();else if(!inp.pad)lock()}
// picked in the match menu: straight away if you have not fired yet and the match has only just begun, otherwise on your next life
export function pickClass(i){profile.cur=i;legal(myClass());saveProfile();if(!G||!me||partyKit(me))return false;if(me.alive&&!me.call&&!me.nadeKind&&!ST.remote&&(G.phase==='count'||G.phase==='play'&&G.el<15&&me.shots===0&&me.hp>=100&&!me.d)){dress(me);return true}return false}
export function quit(){PG.flush();if(NET.on&&!inquit){if(NET.host){NET.live=NET.playing=false;for(const p of friends()){p.id=undefined;p.inm=0;p.send({t:'lobby'})}share()}else{inquit=1;leaveNet();inquit=0}}clearMatch();state.paused=false;inp.active=false;unlock();hud.off();ui.menu()}
export const rematch=()=>{if(!NET.cl)startMatch(G.opts)};

// ================= frame loop =================
let last=0,acc=0,ft=16,pr=1,slowN=0,fastN=0,held=0;
export function applyQuality(){const q=cfg.q;const mx=q==='high'?1.5:q==='medium'?1.15:.85;pr=Math.min(devicePixelRatio||1,mx);ren.setPixelRatio(pr);const s=q==='high'?4096:q==='medium'?2048:1536;if(sun.shadow.mapSize.x!==s){sun.shadow.mapSize.set(s,s);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}size()}
function size(){const w=innerWidth,h=innerHeight;ren.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();vm.cam.aspect=w/h;vm.cam.updateProjectionMatrix();hud.resize&&hud.resize()}
let menuT=0,fc=0;
export function frame(now,force){const dt0=force??Math.min(.1,(now-last)/1000);last=now;const dt=Math.min(.05,dt0);
  poll(pause,(G&&inp.active)?null:ui.pad,dt0);if(!inp.active)ui.tick(dt0);
  if(!force){ft=ft*.95+dt0*1000*.05;const full=Math.min(devicePixelRatio||1,cfg.q==='high'?1.5:cfg.q==='medium'?1.15:.85);if(!document.hasFocus()){slowN=fastN=0}/* a window in the background is slowed on purpose */else if(ft>24&&pr>.6){if(++slowN>90){slowN=0;pr*=.88;held=now+20000;ren.setPixelRatio(pr);size()}}else{slowN=0;if(ft<11.5&&pr<full-.01&&now>held){if(++fastN>240){fastN=0;pr=Math.min(full,pr*1.12);ren.setPixelRatio(pr);size()}}else fastN=0}}
  if(!W){return}
  const paused=false; // the menu never stops a match, the same as in the games this follows
  if(G&&me&&!paused){const n=Math.ceil(dt/.0125);for(let i=0;i<n;i++)if(G&&me)step(dt/n);if(!G||!me)return;PG.tick(me.sc,dt);if(NET.live){netTick(dt);if(document.hidden)return}camera(dt);cam.updateMatrixWorld();underCross(dt);views(dt);fx.update(dt,W);hud.update(dt,{G,me,actors,W,cam,kc,time,STREAKS,inZone,tagsL,nades});const e=new THREE.Euler().setFromQuaternion(cam.quaternion,'YXZ');listener(cam.position.x,cam.position.y,cam.position.z,e.y);flashL.t-=dt;if(flashL.t<0)flashL.intensity=0}
  else if(!G){menuT+=dt;const b=W.def,r=(W.x1-W.x0)*.47,a=menuT*.045+.9;cam.position.set(Math.cos(a)*r,12+Math.sin(menuT*.11)*2,Math.sin(a)*r*.8);cam.lookAt(0,1.8,0);cam.fov=48;cam.updateProjectionMatrix();fx.update(dt,W)}
  if(sky)sky.position.copy(cam.position);const sea=W.extra&&W.extra.children[0].userData.sea;if(sea){sea.offset.x+=dt*.006;sea.offset.y+=dt*.004}
  if(G&&!paused&&!th.snow&&cfg.q!=='low'&&R()<dt*14){const c=cam.position,a=R()*6.28,d=1.5+R()*7;fx.add(c.x+Math.sin(a)*d,c.y-1+R()*2.4,c.z+Math.cos(a)*d,(R()-.5)*.12,(R()-.4)*.06,(R()-.5)*.12,.012,.016,3.5,1,.95,.84,th.night?.18:.34,0,0,.1)}
  if(th.snow&&!paused)for(let i=0;i<4;i++){const c=cam.position;fx.add(c.x+(R()-.5)*24,c.y+3+R()*3,c.z+(R()-.5)*24,2.5+R(),-2-R(),1,.035,.035,1.9,1,1,1,.8,0,0,0)}
  fc++;ren.shadowMap.needsUpdate=cfg.q!=='low'||fc%2===0;ren.shadowMap.autoUpdate=false;
  let fin=false;ren.autoClear=true;if(!G&&ui.dark){if(ui.busy())ui.thumb(ren,vm);ren.setClearColor(0x070809,1);ren.clear()}
  else{fin=post&&post.ok&&cfg.q!=='low'&&!state.noPost;if(fin){post.aoOn=pr>=.75;post.begin(pr<.75?0:cfg.q==='high'&&pr>.95?4:2)}ren.render(scene,cam);if(fin)post.shade(cam)}
  const showVm=!(ST&&ST.remote&&ST.remote.cam)&&G&&me&&(me.alive&&!kc||kc)&&!paused||G&&paused&&me&&me.alive;
  if(showVm&&vm.gun){vm.cam.updateProjectionMatrix();ren.autoClear=false;ren.clearDepth();ren.render(vm.scene,vm.cam);if(fin)post.shade(vm.cam,.02,3)}
  if(fin){ren.autoClear=true;const v=me&&G;hurtF+=((v&&me.alive&&!kc?clamp(1-me.hp/70,0,1)*.55:0)-hurtF)*Math.min(1,dt*6);post.end({ads:v&&!kc&&me.alive&&!me.w.g.scope?me.ads:0,hurt:hurtF,grade:th.grade});ren.autoClear=false}
  if(ui.previewRect&&!G)ui.preview(ren,vm,dt,th)}
const loop=t=>{if(!running)return;requestAnimationFrame(loop);try{frame(t)}catch(e){console.error(e);window.__err=e.stack}};
export async function boot(){
  ren=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=THREE.PCFSoftShadowMap;ren.toneMapping=THREE.ACESFilmicToneMapping;ren.outputColorSpace=THREE.SRGBColorSpace;
  scene=new THREE.Scene();cam=new THREE.PerspectiveCamera(50,1,.05,1800);scene.add(cam);sun=new THREE.DirectionalLight(0xffffff,3);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;scene.add(sun,sun.target);flashL=new THREE.PointLight(0xffb870,0,11,1.7);flashL.t=0;scene.add(flashL);pmrem=new THREE.PMREMGenerator(ren);
  ui.progress(.02,'Loading');await loadGunSkin();await loadSoldier();calibrate();fx=new FX(scene);vm=new ViewModel();try{post=new Post(ren)}catch(e){post=null}
  ST=Streaks({get scene(){return scene},get W(){return W},get actors(){return actors},get me(){return me},get G(){return G},get time(){return time},get objs(){return objs},get STREAKS(){return STREAKS},fx,hud,play,hurt,explode,trace,flash,addScore,useKey,sent:(p,q,s)=>{if(NET.live)fast(JSON.stringify({t:'tr',p:A3(p),q:A3(q),s}))},gate:(q,d,a)=>{if(!NET.live)return false;if(!own(a))return true;if(q.net){emit({t:'sh',n:q.net,d:+d.toFixed(1),a:a.id});return true}return false},fov:(c,f)=>{c.fov=vert(f);c.updateProjectionMatrix()}});ST.kinds=new Set(['rc','care','guard','storm','strike','dragon','agr','heli','escort','emp','hog','lode','vtol','dogs']);applyQuality();addEventListener('resize',size);setup($('c'),pause);
  const first=load('im_last',{map:'relay'}).map;await loadMap(MAPS.some(m=>m.id===first)?first:'relay',p=>ui.progress(p));ui.menu();if(!window.__manual){running=true;requestAnimationFrame(loop)}}
Object.assign(state,{NET,puppet,nades,draw,dropGun,trickName,noteTrick,botStreak,paused:false,step,spawn,hurt,kill,fire,swap,explode,physics,MV,useStreak,callIn,endCall,noise,startMatch,loadMap,addScore,trace,setMe:f=>f(me),depthOf,assist,time:()=>time,kcOn:()=>!!kc,startKc});
