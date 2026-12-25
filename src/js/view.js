// First-person weapon: ADS, sway, bob, recoil, reload choreography.
import * as THREE from 'three';
import {buildGun,buildStats} from './guns.js';import {Arms,GRIP,blend,handQ} from './hands.js';import {canvasTex} from './textures.js';
const L=(a,b,t)=>a+(b-a)*t,S=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},seg=(t,a,b)=>S((t-a)/(b-a));
export class ViewModel{
  constructor(){this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(52,1,.012,12);this.scene.add(this.cam);this.rig=new THREE.Group();this.cam.add(this.rig);this.sun=new THREE.DirectionalLight(0xffffff,3);this.scene.add(this.sun,this.sun.target);this.edge=new THREE.DirectionalLight(0xe6ecf2,0);this.edge.position.set(-3,2.2,-3.5);this.cam.add(this.edge,this.edge.target);this.fl=new THREE.PointLight(0xffc27a,0,3,1.6);this.cam.add(this.fl);this.lamp=new THREE.HemisphereLight(0xffffff,0x888888,0);this.scene.add(this.lamp);
    this.arms=new Arms(this.cam);this.guns={};this.k={z:0,p:0,y:0,r:0,vz:0,vp:0,vy:0,vr:0};this.sw={x:0,y:0};this.bob=0;this.low=0;this.spr=0;this.air=0;this.boltT=1;this.t=0;
    const ft=canvasTex(256,256,(c)=>{c.translate(128,128);const q=c.createRadialGradient(0,0,2,0,0,70);q.addColorStop(0,'rgba(255,255,240,1)');q.addColorStop(.25,'rgba(255,214,130,.9)');q.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=q;c.fillRect(-128,-128,256,256);for(let i=0;i<9;i++){c.rotate(.7+Math.random()*.5);const l=70+Math.random()*56;const g=c.createLinearGradient(0,0,l,0);g.addColorStop(0,'rgba(255,240,200,.95)');g.addColorStop(1,'rgba(255,130,30,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,-13);c.lineTo(l,0);c.lineTo(0,13);c.fill()}});
    this.mf=new THREE.Mesh(new THREE.PlaneGeometry(.2,.2),new THREE.MeshBasicMaterial({map:ft,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));this.mf2=new THREE.Mesh(new THREE.PlaneGeometry(.3,.12),this.mf.material);this.mf2.rotation.y=Math.PI/2;this.mfg=new THREE.Group();this.mfg.add(this.mf,this.mf2);this.mfT=0;
    // knife and grenade
    const km=new THREE.MeshStandardMaterial({color:0x9aa0a4,metalness:.9,roughness:.3}),kd=new THREE.MeshStandardMaterial({color:0x17181a,roughness:.8});const ks=new THREE.Shape();[[0,-.014],[.13,-.014],[.175,.006],[.15,.014],[0,.014]].forEach((p,i)=>i?ks.lineTo(...p):ks.moveTo(...p));this.knife=new THREE.Group();const bl=new THREE.Mesh(new THREE.ExtrudeGeometry(ks,{depth:.002,bevelSize:.0015,bevelThickness:.001}).rotateY(Math.PI/2),km);this.knife.add(bl,new THREE.Mesh(new THREE.CapsuleGeometry(.0125,.074,4,10).rotateX(Math.PI/2).translate(0,0,.045),kd),new THREE.Mesh(new THREE.BoxGeometry(.012,.05,.008),kd));this.knife.userData={foreA:0,foreY:0,pistol:1};this.knife.visible=false;this.knife.rotation.y=-Math.PI/2;this.knife.position.set(-.012,-.0275,-.074);this.arms.L.h.add(this.knife);
    this.nade=new THREE.Group();this.nade.add(new THREE.Mesh(new THREE.SphereGeometry(.031,16,12).scale(1,1.2,1),new THREE.MeshStandardMaterial({color:0x3f4730,roughness:.7})),new THREE.Mesh(new THREE.CylinderGeometry(.011,.013,.026,10).translate(0,.044,0),km));this.nade.visible=false;this.nade.position.set(0,-.046,-.074);this.nade.rotation.x=-1.2;this.arms.L.h.add(this.nade)}
  key(id,a,c){return id+a.join()+c}
  setGun(id,atts=[],camo='none'){const k=this.key(id,atts,camo);if(this.cur===k)return;this.cur=k;if(this.gun)this.rig.remove(this.gun);this.gun=this.guns[k]||(this.guns[k]=buildGun(id,atts,camo));this.st=buildStats(id,atts);this.gid=id;this.rig.add(this.gun);this.gun.add(this.mfg);const U=this.gun.userData;this.mfg.position.set(0,U.mzY,-U.muzzle-.035);this.mfg.visible=false;this.boltT=1}
  shot(ads){const g=this.st,k=this.k,h=(g.cls==='Sniper'?3.2:g.cls==='Launcher'?4:g.cls==='Shotgun'?2.4:this.gid==='judge'?2.6:g.cls==='SMG'?.75:g.cls==='Pistol'?1.2:1)*(ads>.5?.62:1);k.vz+=1.05*h;k.vp+=(ads>.5?.9:2.4)*h;k.vy+=(Math.random()-.5)*1.5*h;k.vr+=(Math.random()-.5)*5*h;this.mfT=g.supp?0:.045;this.mfg.rotation.z=Math.random()*6.28;this.mfg.scale.setScalar((g.cls==='SMG'||g.cls==='Pistol'?.62:g.cls==='Sniper'||g.cls==='Shotgun'?1.3:.85)*(.8+Math.random()*.45)*(ads>.5?.62:1));this.boltT=0}
  // where a hand belongs on this gun: contact point, palm normal, finger direction and finger pose, all in gun space
  spot(k,U,g){const a=U.foreA,y=U.foreY;
    if(k==='fore')k=U.pistol?'support':U.vgrip?'vgrip':'guard';
    if(k==='guard')return[[-.004,y-.003,-a],[.40,.92,.06],[.66,.10,-.74],GRIP.guard];
    if(k==='vgrip')return[[-.013,y-.040,-a],[1,.02,.12],[.05,.10,-1],GRIP.support];
    if(k==='support')return[[-.021,-.050,.012],[.97,.12,-.16],[.22,-.10,-1],GRIP.support];
    if(k==='mag'){const m=U.magG.position,M=U.magP;return[[-.013+m.x,(P2(U)?M[1]+.03:M[1]+.045)+m.y,-M[0]+m.z+.004],[1,.06,.05],[.02,.24,-1],GRIP.mag]}
    if(k==='rack')return[[-.030,U.pistol?U.sightY-.018:U.sightY*.66,-(U.ej[0]<0?.13:U.ej[0])+.02+U.boltG.position.z],U.pistol?[.75,-.62,0]:[.92,-.30,.1],[.12,.10,-1],GRIP.hook];
    if(k==='bolt')return[[.040,U.sightY*.36,-U.ej[0]+.075+U.boltG.position.z],[-.86,-.45,.1],[-.10,.05,-1],GRIP.hook];
    if(k==='port')return[[-.006,-.030,-.075],[.25,.95,0],[.35,.25,-.9],GRIP.ball];
    if(k==='cyl')return[[-.030,.0,-.055],[.96,.1,0],[.05,.2,-1],GRIP.ball]}
  place(o,side){ // gun space to camera space, wrist from palm contact
    const m=this.rig.matrix,q=handQ(V3(o[1]).transformDirection(m),V3(o[2]).transformDirection(m));const p=V3(o[0]).applyMatrix4(m).sub(new THREE.Vector3(0,-.0165,-.060).applyQuaternion(q));return{p,q,G:o[3]}}
  // s:{ads,sprint,speed,side,air,raise 0..1,reload 0..1|null,empty,bolt 0..1,melee 0..1,nade 0..1,mantle,dx,dy,crouch,firing}
  update(dt,s,quat,light,sunDir){
    this.t+=dt;const U=this.gun.userData,g=this.st,a=S(s.ads),P=U.pistol;this.cam.quaternion.copy(quat);
    const k=this.k;if(this.wasAir&&!s.air){k.vp-=1.5;k.vz+=.35;k.vr+=(Math.random()-.5)*2}if(!this.wasAir&&s.air)k.vp+=.8;this.wasAir=s.air;
    const sp=(p,v,c,d)=>{k[v]+=(-c*k[p]-d*k[v])*dt;k[p]+=k[v]*dt};for(let i=0,n=Math.max(1,Math.ceil(dt/.008)),q=dt/n;i<n;i++){const D=dt;dt=q;sp('z','vz',520,30);sp('p','vp',330,22);sp('y','vy',420,26);sp('r','vr',300,18);dt=D}
    this.spr=L(this.spr,s.sprint&&s.reload==null?1:0,1-Math.exp(-dt*(s.sprint?9:13)));this.air=L(this.air,s.air?1:0,1-Math.exp(-dt*6));this.sd=L(this.sd||0,s.side||0,1-Math.exp(-dt*7));this.mv=L(this.mv||0,Math.min(1,s.speed/4.8),1-Math.exp(-dt*8));
    this.sw.x=L(this.sw.x,Math.max(-1,Math.min(1,s.dx*.9)),1-Math.exp(-dt*8));this.sw.y=L(this.sw.y,Math.max(-1,Math.min(1,s.dy*.9)),1-Math.exp(-dt*8));
    this.bob+=dt*(s.speed*1.62);const m=this.mv*(s.air?.15:1),bA=1-a*.9,sk=S(this.spr)*(1-a),wk=m*bA*(1-sk);
    const c1=Math.sin(this.bob),c2=Math.cos(this.bob),st=Math.abs(c2);
    const H=this.gid==='reaper'?[.17,-.25,-.36]:P?[.098,-.128,-.43]:[.112,-.150,U.butt<-.3&&U.magP[0]<0?-.40:g.cls==='Launcher'?-.3:-.325],A=[0,-U.sightY,(P?-.4:g.optic==='acog'?-.135:g.optic?-.25:-.21)+U.sightA];if(g.scope)A[2]=-.13+U.sightA;
    let x=L(H[0],A[0],a),y=L(H[1],A[1],a),z=L(H[2],A[2],a),rx=0,ry=L(.035,0,a),rz=L(-.035,0,a);
    y-=Math.sin(a*Math.PI)*.014;rz+=Math.sin(a*Math.PI)*.085;x+=Math.sin(a*Math.PI)*.004;
    // breathing, walking, turning, strafing, jumping
    y+=Math.sin(this.t*1.5)*.0015*bA;rx+=Math.sin(this.t*1.5+.6)*.004*bA;
    x+=c1*.0088*wk;y+=(-st*.0105+.005)*wk;rz+=c1*.016*wk;ry+=c1*.010*wk;rx+=(st-.5)*.018*wk;z+=.012*wk;
    x-=this.sw.x*.021*(1-a*.8);y+=this.sw.y*.016*(1-a*.8);ry+=this.sw.x*.085*(1-a*.82);rx+=this.sw.y*.06*(1-a*.82);rz+=this.sw.x*.10*(1-a*.7);
    rz-=this.sd*.055*(1-a*.6);x-=this.sd*.006*bA;y+=this.air*.014*(1-a);rx-=this.air*.05*(1-a);if(s.crouch){rz+=.06*(1-a);x-=.006*(1-a)}
    if(sk>.001){const w=Math.sin(this.bob),w2=Math.sin(this.bob*2+.5);if(P){x=L(x,.10+w*.022,sk);y=L(y,-.155+w2*.016,sk);z=L(z,-.36,sk);rx=L(rx,.62+w2*.07,sk);ry=L(ry,.16+w*.10,sk);rz=L(rz,.10+w*.10,sk)}
      else{x=L(x,-.012+w*.034,sk);y=L(y,-.182+w2*.017,sk);z=L(z,-.325+w2*.008,sk);rx=L(rx,.30+w2*.06,sk);ry=L(ry,.80+w*.09,sk);rz=L(rz,.30+w*.11,sk)}}
    const rs=1-(s.first!=null?S(s.first/.34):S(s.raise));y-=rs*.25;x+=rs*.03;rx-=rs*.75;rz+=rs*.42;if(s.mantle){y-=.2*s.mantle;rx-=.6*s.mantle}
    // moving parts
    const mg=U.magG,bo=U.boltG;mg.position.set(0,0,0);mg.rotation.set(0,0,0);mg.visible=true;let bz=0;this.boltT+=dt;if(this.boltT<.09&&!g.bolt)bz=Math.sin(this.boltT/.09*Math.PI)*(P?.034:.03);if(P&&s.dry)bz=.034;
    const seq=[['fore',0]];let off=null; // the left hand visits these in turn: [spot, how far it has got there]
    const hit=(id,t,at,f)=>{if(t>=at&&(this.ht[id]??0)<at)f();this.ht[id]=t};this.ht=this.ht||{};
    if(s.reload!=null){const t=s.reload,E=s.empty,end=E?.88:.70,up=seg(t,0,.13)*(1-seg(t,end,end+.12));
      if(U.rev){rz-=.55*up;rx+=.30*up;y+=.05*up;x-=.05*up;mg.position.x=-.030*seg(t,.12,.2)*(1-seg(t,.78,.86));rx+=.45*seg(t,.22,.3)*(1-seg(t,.36,.44));seq.push(['cyl',seg(t,.05,.14)]);off=seg(t,.3,.4)*(1-seg(t,.46,.58));seq.push(['fore',seg(t,.86,.97)]);hit('m',t,.62,()=>{k.vp+=1.2})}
      else if(g.shell){rz-=.62*up;rx+=.16*up;y+=.045*up;x-=.045*up;const c=(t*(s.shells||4))%1;seq.push(['port',seg(t,.03,.1)]);off=(1-S(Math.abs(c-.5)*2.4))*.0+S(1-Math.abs(c-.0)*3)*.55+S(1-Math.abs(c-1)*3)*.55;off*=seg(t,.06,.12)*(1-seg(t,.86,.92));seq.push(['fore',seg(t,.88,.98)]);y+=S(1-Math.abs(c-.55)*9)*.004}
      else{ // tilt the well toward the free hand, strip the mag, bring the new one up, seat it
        rz-=(P?.34:.50)*up;rx+=(P?.24:.20)*up;ry+=(P?.10:.16)*up;y+=(P?.035:.062)*up;x-=(P?.03:.052)*up;z-=.015*up;const bp=!P&&U.magP[0]<0;if(bp){x-=.085*up;y+=.075*up;z-=.150*up;ry+=.20*up;rx+=.06*up}
        const pull=seg(t,.17,.29),back=seg(t,.36,.53),seat=seg(t,.575,.62);let ox=-.07*pull,oy=-.36*pull*pull-.02*seg(t,.15,.18),oz=.13*pull,rt=.55*pull;if(t>.32){const q=1-back;ox=-.16*q-.012*(1-seat);oy=-.34*q-.072*(1-seat);oz=.10*q+.018*(1-seat);rt=.65*q+.16*(1-seat)}
        mg.position.set(ox,oy,oz);mg.rotation.x=rt;seq.push(['mag',seg(t,.05,.15)]);
        rx+=.05*Math.sin(seg(t,.15,.24)*Math.PI);{const w=seg(t,.27,.38)*(1-seg(t,.46,.57));y-=.018*w;rx-=.05*w;rz+=.10*w;x+=.008*w+Math.sin(this.t*2.2)*.002*w}y+=.010*Math.sin(seg(t,.57,.68)*Math.PI);hit('m',t,.605,()=>{k.vp+=2.4;k.vz-=.25;k.vr+=1.6});
        if(E){const c=seg(t,.755,.80),d=seg(t,.825,.85);bz=Math.max(bz,P?.034*(1-seg(t,.80,.83)):.052*c*(1-d));seq.push(['rack',seg(t,.65,.74)]);seq.push(['fore',seg(t,.85,.96)]);rz+=(P?.1:.30)*seg(t,.64,.74)*(1-seg(t,end,end+.12));hit('b',t,.835,()=>{k.vz-=.4;k.vp-=1.2;k.vr-=1.5})}else seq.push(['fore',seg(t,.66,.82)])}}
    else this.ht={};
    if(s.first!=null&&s.reload==null&&g.cls!=='Streak'){const t=s.first,c=seg(t,.44,.58),d=seg(t,.64,.69),w=seg(t,.24,.40)*(1-seg(t,.78,.96));rz-=.34*w;rx+=.12*w;ry+=.12*w;y+=.03*w;x-=.03*w;bz=Math.max(bz,(P?.034:.052)*c*(1-d));seq.push(['rack',seg(t,.22,.40)]);seq.push(['fore',seg(t,.76,.95)]);hit('f',t,.65,()=>{k.vz-=.35;k.vr-=1.2})}
    if(this.gid==='reaper'){if(s.firing)this.spinV=26;this.spinV=(this.spinV||0)*Math.exp(-dt*1.8);bo.rotation.z+=this.spinV*dt}
    let rb=0;U.pump&&(U.pump.position.z=0);
    if(s.bolt!=null&&s.bolt<1){const t=s.bolt;if(U.pump){const q=seg(t,.18,.40)*(1-seg(t,.48,.72));U.pump.position.z=q*.085;rx+=q*.06;rz-=q*.07;y-=q*.006;this.pumpZ=q*.085}
      else if(g.cls==='Sniper'&&g.bolt){const u=seg(t,.10,.24)*(1-seg(t,.74,.92)),q=seg(t,.30,.45)*(1-seg(t,.54,.70));bz=q*.085;rb=seg(t,.08,.24)*(1-seg(t,.76,.92));rz-=u*.16*(1-a*.6);rx+=u*.06+q*.03;x-=.012*u;hit('sb',t,.70,()=>{k.vr+=1})}}else this.pumpZ=0;
    bo.position.z=this.gid==='reaper'?0:bz;if(this.gid==='reaper'){const q=.04;bo.position.x=Math.sin(bo.rotation.z)*q;bo.position.y=q-Math.cos(bo.rotation.z)*q}
    // recoil springs
    x+=k.y*.012;y+=k.p*.0036;z+=k.z*.95;rx+=k.p*.052+k.z*.12*(1-a*.7);ry+=k.y*.025;rz+=k.r*.022;
    // knife and throw: the gun drops away, the left arm does the work
    const M=s.melee||0,N=s.nade||0,ml=M?seg(M,0,.10)*(1-seg(M,.52,.90)):0,nd=N?seg(N,0,.16)*(1-seg(N,.80,1)):0,dn=Math.max(ml,nd*.8);x+=dn*.075;y-=dn*.105;z+=dn*.03;rx-=dn*.22;rz-=dn*.42;ry-=dn*.12;
    const r=this.rig;r.position.set(x,y,z);r.rotation.set(rx,ry,rz,'YXZ');r.updateMatrix();const hide=g.scope&&s.ads>.86;r.visible=!hide;this.arms.g.visible=!hide;
    this.mfT-=dt;this.mfg.visible=this.mfT>0;this.fl.intensity=this.mfT>0?1.6:0;this.fl.position.set(x,y+.05,z-U.muzzle-.05);if(U.dot)U.dot.material.opacity=.35+.65*a;
    if(!hide){
      let h=null;for(const[n,t]of seq){if(h&&t<=0)continue;const q=n==='fore'?this.spot('fore',U,g):this.spot(n,U,g);if(n==='fore'&&this.pumpZ)q[0]=[q[0][0],q[0][1],q[0][2]+this.pumpZ];const p=this.place(q);h=h?mixH(h,p,t):p}
      if(off){const lo={p:new THREE.Vector3(-.20,-.36,-.26),q:h.q,G:h.G};h=mixH(h,lo,off*.75)}
      if(sk>.01&&P){const w=Math.sin(this.bob);h=mixH(h,{p:new THREE.Vector3(-.235-w*.02,-.235+w*.075,-.33-w*.10),q:handQ(V3([.95,-.15,.1]),V3([.15,.55+w*.2,-.8])),G:GRIP.fist},sk)}
      if(M){const B=(P,T)=>[P,V3(T).cross(V3(P)).toArray()];const K=[[0,h.p.toArray(),null],[.10,[-.215,-.105,-.36],B([.25,.75,.6],[-.45,.72,-.45])],[.17,[-.165,-.085,-.40],B([.1,.88,.45],[-.62,.42,-.62])],[.27,[-.02,-.085,-.47],B([0,.98,.2],[-.22,.20,-.95])],[.37,[.075,-.125,-.43],B([.1,.98,.1],[.55,.05,-.82])],[.54,[.07,-.31,-.34],B([.2,.95,0],[.7,-.2,-.65])]];h=key(K,M,h,GRIP.fist,.54,.92)}
      if(N){const K=[[0,h.p.toArray(),null],[.20,[-.150,-.125,-.335],[[.82,.30,-.42],[.16,.86,-.46]]],[.555,[-.150,-.120,-.335],[[.82,.30,-.42],[.16,.86,-.46]]],[.63,[-.185,-.015,-.215],[[.45,.10,-.90],[.05,1,.22]]],[.71,[-.055,-.010,-.455],[[.15,-.35,-.92],[.05,.85,-.50]]],[.80,[.02,-.170,-.43],[[.1,-.95,-.25],[.1,-.2,-.98]]]];h=key(K,N,h,N<.70?GRIP.ball:GRIP.open,.80,1)}
      this.arms.set(this.arms.L,h.p,h.q,h.G,SHL,PL);
      let rh=this.place([[.0165,-.0235,.0385],[-1,.05,.03],[-.05,.17,-1],blend(GRIP.rest,GRIP.pistol,Math.max(s.firing?1:0,a*.85))]);if(rb)rh=mixH(rh,this.place(this.spot('bolt',U,g)),rb);this.arms.set(this.arms.R,rh.p,rh.q,rh.G,SHR,PR);
      this.knife.visible=M>.04&&M<.72;this.nade.visible=N>.03&&N<.70}else this.knife.visible=this.nade.visible=false;
    this.cam.updateMatrixWorld(true);
    this.sun.position.copy(sunDir).multiplyScalar(5);this.sun.intensity=Math.min(3.4,light.sun);this.edge.intensity=.35+Math.min(1.0,light.a*.7);this.sun.color.copy(light.sunC);{const m=Math.max(light.r,light.g,light.b,.001),k=Math.min(1,.55/m),g=(light.r+light.g+light.b)/3;this.lamp.color.setRGB((light.r*.55+g*.45)*k,(light.g*.55+g*.45)*k,(light.b*.55+g*.45)*k)}this.lamp.groundColor.copy(this.lamp.color).multiplyScalar(.5);this.lamp.intensity=2.4;for(const q of this.arms.mats)q.envMapIntensity=Math.min(1.1,light.a)}
}
const V3=a=>new THREE.Vector3(a[0],a[1],a[2]),P2=U=>U.pistol,SHL=V3([-.21,-.33,.10]),SHR=V3([.235,-.33,.13]),PL=V3([-.55,-1,.1]),PR=V3([.75,-1,.1]);
const mixH=(a,b,t)=>({p:a.p.clone().lerp(b.p,t),q:a.q.clone().slerp(b.q,t),G:blend(a.G,b.G,t)});
// hand keys in camera space, eased between, then back to where the hand was
function key(K,t,h,G,o0,o1){const f=K.map(k=>({t:k[0],p:V3(k[1]),q:k[2]?handQ(V3(k[2][0]),V3(k[2][1])):h.q}));let i=0;while(i<f.length-2&&t>=f[i+1].t)i++;const a=f[i],b=f[i+1],u=S((t-a.t)/(b.t-a.t));const w={p:a.p.clone().lerp(b.p,u),q:a.q.clone().slerp(b.q,u),G:blend(h.G,G,S(t/.1))};return mixH(w,h,seg(t,o0,o1))}
