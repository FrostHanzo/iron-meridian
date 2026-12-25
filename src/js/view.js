// First-person weapon: ADS, sway, bob, recoil, reload choreography.
import * as THREE from 'three';
import {buildGun,buildStats} from './guns.js';import {Arms} from './soldier.js';import {canvasTex} from './textures.js';
const L=(a,b,t)=>a+(b-a)*t,S=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},seg=(t,a,b)=>S((t-a)/(b-a));
export class ViewModel{
  constructor(){this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(52,1,.012,12);this.scene.add(this.cam);this.rig=new THREE.Group();this.cam.add(this.rig);this.sun=new THREE.DirectionalLight(0xffffff,3);this.scene.add(this.sun,this.sun.target);this.fl=new THREE.PointLight(0xffc27a,0,3,1.6);this.cam.add(this.fl);this.lamp=new THREE.HemisphereLight(0xffffff,0x888888,0);this.scene.add(this.lamp);
    this.arms=new Arms(this.cam,0xcfcfc4);this.guns={};this.k={z:0,p:0,y:0,r:0,vz:0,vp:0,vy:0,vr:0};this.sw={x:0,y:0};this.bob=0;this.low=0;this.spr=0;this.air=0;this.boltT=1;this.t=0;
    const ft=canvasTex(256,256,(c)=>{c.translate(128,128);const q=c.createRadialGradient(0,0,2,0,0,70);q.addColorStop(0,'rgba(255,255,240,1)');q.addColorStop(.25,'rgba(255,214,130,.9)');q.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=q;c.fillRect(-128,-128,256,256);for(let i=0;i<9;i++){c.rotate(.7+Math.random()*.5);const l=70+Math.random()*56;const g=c.createLinearGradient(0,0,l,0);g.addColorStop(0,'rgba(255,240,200,.95)');g.addColorStop(1,'rgba(255,130,30,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,-13);c.lineTo(l,0);c.lineTo(0,13);c.fill()}});
    this.mf=new THREE.Mesh(new THREE.PlaneGeometry(.2,.2),new THREE.MeshBasicMaterial({map:ft,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));this.mf2=new THREE.Mesh(new THREE.PlaneGeometry(.3,.12),this.mf.material);this.mf2.rotation.y=Math.PI/2;this.mfg=new THREE.Group();this.mfg.add(this.mf,this.mf2);this.mfT=0;
    // knife and grenade
    const km=new THREE.MeshStandardMaterial({color:0x9aa0a4,metalness:.9,roughness:.3}),kd=new THREE.MeshStandardMaterial({color:0x17181a,roughness:.8});const ks=new THREE.Shape();[[0,-.014],[.13,-.014],[.175,.006],[.15,.014],[0,.014]].forEach((p,i)=>i?ks.lineTo(...p):ks.moveTo(...p));this.knife=new THREE.Group();const bl=new THREE.Mesh(new THREE.ExtrudeGeometry(ks,{depth:.002,bevelSize:.0015,bevelThickness:.001}).rotateY(Math.PI/2),km);this.knife.add(bl,new THREE.Mesh(new THREE.CapsuleGeometry(.0135,.095,4,10).rotateX(Math.PI/2).translate(0,0,.06),kd),new THREE.Mesh(new THREE.BoxGeometry(.012,.05,.008),kd));this.knife.userData={foreA:0,foreY:0,pistol:1};this.knife.visible=false;this.cam.add(this.knife);
    this.nade=new THREE.Group();this.nade.add(new THREE.Mesh(new THREE.SphereGeometry(.031,16,12).scale(1,1.2,1),new THREE.MeshStandardMaterial({color:0x3f4730,roughness:.7})),new THREE.Mesh(new THREE.CylinderGeometry(.011,.013,.026,10).translate(0,.044,0),km));this.nade.visible=false;this.cam.add(this.nade)}
  key(id,a,c){return id+a.join()+c}
  setGun(id,atts=[],camo='none'){const k=this.key(id,atts,camo);if(this.cur===k)return;this.cur=k;if(this.gun)this.rig.remove(this.gun);this.gun=this.guns[k]||(this.guns[k]=buildGun(id,atts,camo));this.st=buildStats(id,atts);this.gid=id;this.rig.add(this.gun);this.gun.add(this.mfg);const U=this.gun.userData;this.mfg.position.set(0,U.mzY,-U.muzzle-.035);this.mfg.visible=false;this.boltT=1}
  shot(ads){const g=this.st,k=this.k,h=(g.cls==='Sniper'?3.2:g.cls==='Launcher'?4:g.cls==='Shotgun'?2.4:this.gid==='judge'?2.6:g.cls==='SMG'?.75:g.cls==='Pistol'?1.2:1)*(ads>.5?.62:1);k.vz+=1.05*h;k.vp+=(ads>.5?.9:2.4)*h;k.vy+=(Math.random()-.5)*1.5*h;k.vr+=(Math.random()-.5)*5*h;this.mfT=g.supp?0:.045;this.mfg.rotation.z=Math.random()*6.28;this.mfg.scale.setScalar((g.cls==='SMG'||g.cls==='Pistol'?.62:g.cls==='Sniper'||g.cls==='Shotgun'?1.3:.85)*(.8+Math.random()*.45)*(ads>.5?.62:1));this.boltT=0}
  // s:{ads,sprint,speed,air,raise 0..1,reload 0..1|null,empty,bolt 0..1,melee 0..1,nade 0..1,mantle,dx,dy,crouch,firing,scopeHide}
  update(dt,s,quat,light,sunDir){
    this.t+=dt;const U=this.gun.userData,g=this.st,a=S(s.ads);this.cam.quaternion.copy(quat);
    const k=this.k,sp=(p,v,c,d)=>{k[v]+=(-c*k[p]-d*k[v])*dt;k[p]+=k[v]*dt};for(let i=0,n=Math.max(1,Math.ceil(dt/.008)),q=dt/n;i<n;i++){const D=dt;dt=q;sp('z','vz',520,32);sp('p','vp',420,28);sp('y','vy',420,26);sp('r','vr',360,22);dt=D}
    const e=1-Math.exp(-dt*12);this.spr=L(this.spr,s.sprint?1:0,1-Math.exp(-dt*10));this.air=L(this.air,s.air?1:0,1-Math.exp(-dt*7));
    this.sw.x=L(this.sw.x,Math.max(-1,Math.min(1,s.dx*.9)),1-Math.exp(-dt*9));this.sw.y=L(this.sw.y,Math.max(-1,Math.min(1,s.dy*.9)),1-Math.exp(-dt*9));
    this.bob+=dt*(s.speed*1.62+ .0);const m=Math.min(1,s.speed/4.8)*(s.air?.15:1),bA=(1-a*.88);
    const bx=Math.sin(this.bob)*.0085*m*bA*(1+this.spr*1.9),by=-Math.abs(Math.cos(this.bob))*.0085*m*bA*(1+this.spr*1.3)+Math.sin(this.t*1.5)*.0012*bA;
    const P=U.pistol,H=this.gid==='reaper'?[.17,-.25,-.36]:P?[.1,-.125,-.44]:[.118,-.146,U.butt<-.3&&U.magP[0]<0?-.4:g.cls==='Launcher'?-.3:-.315],A=[0,-U.sightY,(P?-.4:g.optic==='acog'?-.135:g.optic?-.25:-.21)+U.sightA];
    if(g.scope)A[2]=-.13+U.sightA;
    const r=this.rig,sprK=this.spr*(1-a);let x=L(H[0],A[0],a),y=L(H[1],A[1],a),z=L(H[2],A[2],a),rx=0,ry=L(.02,0,a),rz=L(-.02,0,a);
    x+=Math.sin(a*Math.PI)*-.0;y+=Math.sin(a*Math.PI)*-.012;rz+=Math.sin(a*Math.PI)*.07;
    x+=bx-this.sw.x*.018*(1-a*.8);y+=by+this.sw.y*.014*(1-a*.8);ry+=this.sw.x*.07*(1-a*.8);rx+=this.sw.y*.05*(1-a*.8);rz+=this.sw.x*.09*(1-a*.65);
    if(P){y+=sprK*-.05;rx+=sprK*.75;z+=sprK*.06}else{x+=sprK*-.035;y+=sprK*-.045;z+=sprK*.055;ry+=sprK*.82;rx+=sprK*-.3;rz+=sprK*.28}rz+=Math.sin(this.bob)*.055*sprK;
    y+=this.air*.012*(1-a);rx+=this.air*-.04*(1-a);if(s.crouch)rz+=.05*(1-a);
    const rs=1-(s.first!=null?S(s.first/.34):S(s.raise));y-=rs*.24;rx-=rs*.7;rz+=rs*.35;if(s.mantle){y-=.2*s.mantle;rx-=.6*s.mantle}
    // reload choreography
    let left=null,lk=0;const mg=U.magG,bo=U.boltG;mg.position.set(0,0,0);mg.rotation.set(0,0,0);mg.visible=true;bo.position.z=0;let bz=0;this.boltT+=dt;if(this.boltT<.09&&!g.bolt)bz=Math.sin(this.boltT/.09*Math.PI)*(P?.034:.03);
    if(P&&s.dry)bz=.034;
    if(s.reload!=null){const t=s.reload,E=s.empty;const te=E?.72:.9;const up=seg(t,0,.13)*(1-seg(t,E?.88:.84,1));rx+=up*.2;rz+=up*(P?.25:-.42);ry+=up*.22;y+=up*(P?.02:-.002);x-=up*.02;
      const out=seg(t,.14,.3),inn=seg(t,.44,te*.68+.02);const f=out*(1-inn);
      if(U.rev){mg.position.x=-.028*seg(t,.12,.24)*(1-seg(t,.78,.88));rx+=.5*seg(t,.24,.34)*(1-seg(t,.4,.5));lk=seg(t,.05,.16)*(1-seg(t,.86,1));left=[-.05,.0-.06*seg(t,.4,.5)*(1-seg(t,.55,.66)),-.06]}
      else if(g.shell){const c=(t*(s.shells||4))%1;lk=seg(t,.05,.14)*(1-seg(t,.88,1));left=[-.01,-.05-.09*Math.abs(Math.cos(c*Math.PI)),-.1]}
      else{mg.position.set(-.03*f,-.3*f,.05*f);mg.rotation.x=.4*f;mg.visible=!(t>.3&&t<.42);lk=seg(t,.06,.15)*(1-seg(t,E?.93:.8,E?1:.96));const M=U.magP;left=[-.03-.03*f,M[1]-.07-.3*f,-M[0]+.09+.05*f];y+=(t>te*.68&&t<te*.68+.06)?.008:0;rx+=(t>te*.68&&t<te*.68+.08)?.035:0;
        if(E){const c=seg(t,.72,.79),d=seg(t,.82,.86);bz=Math.max(bz,(P?.034:.05)*(1-(P?seg(t,.8,.84):0))*(P?1:c*(1-d)));if(!P){const w=seg(t,.7,.76)*(1-seg(t,.9,.96));left=[L(left[0],-.045,w),L(left[1],U.sightY*.55,w),L(left[2],-U.ej[0]+.05*c*(1-d)+.02,w)]}}}}
    if(s.first!=null&&s.reload==null&&g.cls!=='Streak'){ // first time this gun comes up: rack it
      const t=s.first,c=seg(t,.44,.6),d=seg(t,.66,.73),w=seg(t,.26,.42)*(1-seg(t,.8,.96));rz-=.32*w;rx+=.1*w;ry+=.1*w;bz=Math.max(bz,(P?.034:.05)*c*(1-d));left=[L(-.004,-.045,w),L(U.foreY-.05,U.sightY*.55,w),L(-U.foreA+.06,-U.ej[0]+.05*c*(1-d)+.02,w)];if(P&&w<.05)left=null}
    if(this.gid==='reaper'){if(s.firing)this.spinV=26;this.spinV=(this.spinV||0)*Math.exp(-dt*1.8);bo.rotation.z+=this.spinV*dt;}
    if(s.bolt!=null&&s.bolt<1){const t=s.bolt;if(U.pump){const q=seg(t,.18,.42)*(1-seg(t,.5,.78));U.pump.position.z=q*.085;left=[-.004,U.foreY-.05,-U.foreA+.06+q*.085];lk=0;U.foreA0=U.foreA0??U.foreA;this.pumpZ=q*.085;rx+=q*.05;rz-=q*.04}else if(g.cls==='Sniper'&&g.bolt){const u=seg(t,.12,.26)*(1-seg(t,.74,.9)),q=seg(t,.28,.45)*(1-seg(t,.52,.72));bz=q*.085;rz+=u*-.18*(1-a*.6);rx+=u*.05;y-=.015*u;x+=.01*u;U.boltG.rotation.z=0}}else{this.pumpZ=0;if(U.pump)U.pump.position.z=0}
    bo.position.z=this.gid==='reaper'?0:bz;if(this.gid==='reaper'){const q=U.sightY*0+.04;bo.position.x=Math.sin(bo.rotation.z)*q;bo.position.y=q-Math.cos(bo.rotation.z)*q}
    x+=k.y*.012;y+=k.p*.004;z+=k.z*.9;rx+=k.p*.055+k.z*.12*(1-a*.7);ry+=k.y*.025;rz+=k.r*.02;
    const nd=s.nade?S(Math.min(1,s.nade*4))*(1-S((s.nade-.8)*5)):0,ml=s.melee?Math.sin(Math.min(1,s.melee)*Math.PI):0;y-=.16*Math.max(nd,ml*.6);rx-=.35*Math.max(nd,ml);x+=ml*.05;
    r.position.set(x,y,z);r.rotation.set(rx,ry,rz,'YXZ');const hide=g.scope&&s.ads>.86;r.visible=!hide;this.arms.g.visible=!hide;
    this.mfT-=dt;this.mfg.visible=this.mfT>0;this.fl.intensity=this.mfT>0?1.6:0;this.fl.position.set(x,y+.05,z-U.muzzle-.05);if(U.dot)U.dot.material.opacity=.35+.65*a;
    this.cam.updateMatrixWorld(true);if(!hide){const o={left,lk,trig:s.firing?1:0};if(this.pumpZ&&U.pump){o.leftWorld=null;const f=U.foreA;U.foreA=f-this.pumpZ;this.arms.pose(this.gun,this.cam,o);U.foreA=f}
      else{if(ml>0||nd>0){const w=Math.max(ml,nd);const tgt=ml>nd?new THREE.Vector3(L(-.26,.06,seg(s.melee,.05,.4)),L(-.2,-.07,seg(s.melee,.05,.35)),L(-.16,-.44,seg(s.melee,.05,.4))):new THREE.Vector3(L(-.16,-.06,S((s.nade-.6)*4)),L(-.13,-.04,S((s.nade-.55)*4)),L(-.32,-.45,S((s.nade-.6)*4)));this.cam.localToWorld(tgt);o.leftWorld=tgt;o.fist=ml>nd?1.25:.95;o.lwk=Math.min(1,w*3)}this.arms.pose(this.gun,this.cam,o)}
      const lh=this.arms.B.LeftHand;this.knife.visible=ml>.05;this.nade.visible=nd>.1&&s.nade<.72;const pt=new THREE.Vector3().setFromMatrixPosition(lh.matrixWorld);const fw=new THREE.Vector3(0,1,0).transformDirection(lh.matrixWorld),pn=new THREE.Vector3(-1,0,0).transformDirection(lh.matrixWorld);pt.addScaledVector(fw,.085).addScaledVector(pn,.035);this.cam.worldToLocal(pt);if(this.knife.visible){this.knife.position.copy(pt);const cq=this.cam.getWorldQuaternion(new THREE.Quaternion()).invert();this.knife.quaternion.copy(cq.multiply(lh.getWorldQuaternion(new THREE.Quaternion())))}if(this.nade.visible)this.nade.position.copy(pt)}else{this.knife.visible=this.nade.visible=false}
    this.sun.position.copy(sunDir).multiplyScalar(5);this.sun.intensity=light.sun;this.sun.color.copy(light.sunC);this.lamp.color.setRGB(light.r,light.g,light.b);this.lamp.groundColor.copy(this.lamp.color).multiplyScalar(.5);this.lamp.intensity=2.4;for(const q of this.arms.mats)q.envMapIntensity=light.a}
}
