// First-person weapon: ADS, sway, bob, recoil, reload choreography.
import * as THREE from 'three';import {gear,GT,CALL} from './gear.js';
import {reliefFor,reliefOn,buildGun,buildStats,STREAKS,baseOf} from './guns.js';import {iconPath} from './icons.js';import {Arms,GRIP,HOLD,hold,blend,handQ} from './hands.js';import {canvasTex} from './textures.js';import {gestPose,openW,GLOVES,FITS} from './outfit.js';
const L=(a,b,t)=>a+(b-a)*t,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),S=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},seg=(t,a,b)=>S((t-a)/(b-a));
const LENS=.0185; // how wide the back of a sniper scope is
export class ViewModel{
  constructor(){this.scene=new THREE.Scene();this.scene.onBeforeRender=()=>reliefOn(1);this.scene.onAfterRender=()=>reliefOn(0);this.cam=new THREE.PerspectiveCamera(52,1,.012,12);this.scene.add(this.cam);this.rig=new THREE.Group();this.cam.add(this.rig);this.sun=new THREE.DirectionalLight(0xffffff,3);this.scene.add(this.sun,this.sun.target);this.edge=new THREE.DirectionalLight(0xe6ecf2,0);this.edge.position.set(-3,2.2,-3.5);this.cam.add(this.edge,this.edge.target);this.fl=new THREE.PointLight(0xffc27a,0,3,1.6);this.cam.add(this.fl);this.lamp=new THREE.HemisphereLight(0xffffff,0x888888,0);this.scene.add(this.lamp);
    this.arms=new Arms(this.cam);this.guns={};this.k={z:0,p:0,y:0,r:0,vz:0,vp:0,vy:0,vr:0};this.sw={x:0,y:0};this.bob=0;this.low=0;this.spr=0;this.air=0;this.boltT=1;this.t=0;
    const ft=canvasTex(256,256,(c)=>{c.translate(128,128);const q=c.createRadialGradient(0,0,2,0,0,70);q.addColorStop(0,'rgba(255,255,240,1)');q.addColorStop(.25,'rgba(255,214,130,.9)');q.addColorStop(1,'rgba(255,120,30,0)');c.fillStyle=q;c.fillRect(-128,-128,256,256);for(let i=0;i<9;i++){c.rotate(.7+Math.random()*.5);const l=70+Math.random()*56;const g=c.createLinearGradient(0,0,l,0);g.addColorStop(0,'rgba(255,240,200,.95)');g.addColorStop(1,'rgba(255,130,30,0)');c.fillStyle=g;c.beginPath();c.moveTo(0,-13);c.lineTo(l,0);c.lineTo(0,13);c.fill()}});
    this.mf=new THREE.Mesh(new THREE.PlaneGeometry(.2,.2),new THREE.MeshBasicMaterial({map:ft,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));this.mf2=new THREE.Mesh(new THREE.PlaneGeometry(.3,.12),this.mf.material);this.mf2.rotation.y=Math.PI/2;this.mfg=new THREE.Group();this.mfg.add(this.mf,this.mf2);this.mfT=0;
    // knife and grenade
    const km=new THREE.MeshStandardMaterial({color:0x9aa0a4,metalness:.9,roughness:.3}),kd=new THREE.MeshStandardMaterial({color:0x17181a,roughness:.8});const ks=new THREE.Shape();[[0,-.014],[.13,-.014],[.175,.006],[.15,.014],[0,.014]].forEach((p,i)=>i?ks.lineTo(...p):ks.moveTo(...p));this.knife=new THREE.Group();const bl=new THREE.Mesh(new THREE.ExtrudeGeometry(ks,{depth:.002,bevelSize:.0015,bevelThickness:.001}).rotateY(Math.PI/2),km);this.knife.add(bl,new THREE.Mesh(new THREE.CapsuleGeometry(.0125,.074,4,10).rotateX(Math.PI/2).translate(0,0,.045),kd),new THREE.Mesh(new THREE.BoxGeometry(.012,.05,.008),kd));this.knife.userData={foreA:0,foreY:0,pistol:1};this.knife.visible=false;this.knife.rotation.y=-Math.PI/2;this.knife.position.set(-.012,-.0275,-.074);this.arms.L.h.add(this.knife);
    this.away=0;this.nade=new THREE.Group();this.nade.visible=false;this.gear={};this.arms.R.h.add(this.nade)}
  hold(k){for(const q in this.gear)this.gear[q].visible=q===k;if(this.gk===k)return;this.gk=k;const m=this.gear[k]||(this.gear[k]=gear(k));m.visible=true;if(k==='claymore')m.children.forEach(q=>{if(q.name==='beam')q.visible=false});const L=k==='axe';(L?this.arms.L:this.arms.R).h.add(this.nade);this.nade.add(m);this.nade.position.set(0,k==='shock'?-.034:L?-.034:-.046,k==='shock'||L?-.070:-.074);this.nade.rotation.set(k==='shock'||L?0:-1.0,0,k==='shock'?Math.PI/2:L?-Math.PI/2:0)}
  // your own gloves and sleeves
  dress(c){const w=openW(c),g=GLOVES[w.glove],s=FITS[w.fit]?FITS[w.fit][3]:[1,1,1],m=this.arms.mats;m[0].color.setRGB(...g);m[2].color.setRGB(...g);m[1].color.setRGB(...s);m[3].color.setRGB(...s)}
  key(id,a,c){return id+a.join()+c}
  setGun(id,atts=[],camo='none'){const k=this.key(id,atts,camo);if(this.cur===k){if(!this.plain&&this.rk!==k){this.rk=k;reliefFor(this.gun,id,atts)}return}this.cur=k;if(this.gun)this.rig.remove(this.gun);this.gun=this.guns[k]||(this.guns[k]=buildGun(id,atts,camo));if(!this.plain){this.rk=k;reliefFor(this.gun,id,atts)}{const K=Object.keys(this.guns);if(K.length>60)for(const q of K.slice(0,20))if(q!==k){this.guns[q].traverse(o=>o.geometry&&o.geometry!==this.mf.geometry&&o.geometry!==this.mf2.geometry&&o.geometry.dispose());delete this.guns[q]}}this.st=buildStats(id,atts);this.gid=baseOf(id);this.rig.add(this.gun);if(this.gunL)this.cam.remove(this.gunL);this.gunL=null;if(this.st.dw){const q=this.gun.clone();this.gunL=new THREE.Group();this.gunL.add(q);this.cam.add(this.gunL);this.kL=this.kL||0}this.gun.add(this.mfg);const U=this.gun.userData;if(U.foreW===undefined){this.gun.updateMatrixWorld(true);const M=[],inv=this.gun.matrixWorld.clone().invert(),rc=new THREE.Raycaster(),L=[];this.gun.traverse(o=>{if(o.isMesh&&!o.material.transparent)M.push(o)});for(const y of[.010,.018,.026])for(const z of[-.03,0,.02]){const o=V3([-.3,U.foreY+y,-U.foreA+z]).applyMatrix4(this.gun.matrixWorld),d=V3([1,0,0]).transformDirection(this.gun.matrixWorld);rc.set(o,d);const h=rc.intersectObjects(M,false)[0];if(h){const x=-h.point.applyMatrix4(inv).x;if(x>.004&&x<.06)L.push(x)}}L.sort((p,q)=>p-q);U.foreW=L.length?L[L.length>>1]:.020}this.mfg.position.set(0,U.mzY,-U.muzzle-.035);this.mfg.visible=false;this.boltT=1}
  shot(ads,left){if(left){this.kL=1;this.mfL=.045;return}const g=this.st,k=this.k,h=(g.cls==='Sniper'?3.2:g.cls==='Launcher'?4:g.cls==='Shotgun'?2.4:this.gid==='judge'?2.6:g.cls==='SMG'?.75:g.cls==='Pistol'?1.2:g.cls==='Special'?1.6:1)*(ads>.5?.62:1);this.hot=Math.min(1,(this.hot||0)+(g.auto?.16:.05));k.vz+=1.05*h;k.vp+=(ads>.5?.9:2.4)*h;k.vy+=(Math.random()-.5)*1.5*h;k.vr+=(Math.random()-.5)*5*h;this.mfT=g.supp?0:.045;this.mfg.rotation.z=Math.random()*6.28;this.mfg.scale.setScalar((g.cls==='SMG'||g.cls==='Pistol'?.62:g.cls==='Sniper'||g.cls==='Shotgun'?1.3:.85)*(.8+Math.random()*.45)*(ads>.5?.62:1));this.boltT=0}
  // where a hand belongs on this gun: contact point, palm normal, finger direction and finger pose, all in gun space
  // The back lens of a sniper scope. Far from the eye it is dark glass; as it comes up it clears, and you see the world through it.
  // One invisible disc blanks out the tube behind it, the others carry the glass, the dark rim and the crosshair.
  look(U,ads){if(!U.eye){const geo=new THREE.CircleGeometry(LENS*1.01,40),c=document.createElement('canvas');c.width=c.height=512;const x=c.getContext('2d'),q=x.createRadialGradient(256,256,0,256,256,256);q.addColorStop(0,'rgba(5,6,5,0)');q.addColorStop(.80,'rgba(5,6,5,0)');q.addColorStop(.97,'rgba(5,6,5,1)');q.addColorStop(1,'rgba(5,6,5,1)');x.fillStyle=q;x.fillRect(0,0,512,512);x.fillStyle='#050605';x.fillRect(0,254.5,512,3);x.fillRect(254.5,0,3,512);x.fillRect(0,250,160,12);x.fillRect(352,250,160,12);x.fillRect(250,352,12,160);
      const M=o=>new THREE.MeshBasicMaterial(o),hole=new THREE.Mesh(geo,M({colorWrite:false})),rim=new THREE.Mesh(geo,M({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,toneMapped:false})),dark=new THREE.Mesh(geo,M({color:0x05070a,transparent:true,depthWrite:false,toneMapped:false}));hole.renderOrder=-20;dark.renderOrder=30;rim.renderOrder=31;hole.position.set(0,U.sightY,.1523);dark.position.set(0,U.sightY,.1524);rim.position.set(0,U.sightY,.1525);this.gun.add(hole,dark,rim);U.eye={hole,dark,rim}}
    const o=S(Math.max(0,Math.min(1,(ads-.10)/.45)));U.eye.hole.visible=U.eye.rim.visible=U.eye.dark.visible=ads>.01;U.eye.dark.material.opacity=1-o;U.eye.rim.material.opacity=Math.min(1,o*1.3)}
  spot(k,U,g){const a=U.foreA,y=U.foreY;
    if(k==='fore')k=U.pistol?'support':U.vgrip?'vgrip':'guard';
    if(k==='guard'){const w=U.foreW,h=hold(HOLD.guardN,HOLD.guardW,clamp((w-.0155)/.011,-.2,1.25));return[[h.p[0],y+h.p[1]+.002,h.p[2]-a],h.P,h.F,h]}
    if(k==='vgrip')return[[-.013,y-.040,-a],[1,.02,.12],[.05,.10,-1],GRIP.support];
    if(k==='support'){const h=HOLD.support;return[h.p,h.P,h.F,h]}
    if(k==='mag'){const m=U.magG.position,M=U.magP;return[[-.013+m.x,(P2(U)?M[1]+.03:M[1]+.045)+m.y,-M[0]+m.z+.004],[1,.06,.05],[.02,.24,-1],GRIP.mag]}
    if(k==='rack')return[[-.030,U.pistol?U.sightY-.018:U.sightY*.66,-(U.ej[0]<0?.13:U.ej[0])+.02+U.boltG.position.z],U.pistol?[.75,-.62,0]:[.92,-.30,.1],[.12,.10,-1],GRIP.hook];
    if(k==='bolt')return[[.040,U.sightY*.36,-U.ej[0]+.075+U.boltG.position.z],[-.86,-.45,.1],[-.10,.05,-1],GRIP.hook];
    if(k==='port')return[[-.006,-.030,-.075],[.25,.95,0],[.35,.25,-.9],GRIP.ball];
    if(k==='cyl')return[[-.030,.0,-.055],[.96,.1,0],[.05,.2,-1],GRIP.ball]}
  place(o,side){ // gun space to camera space, wrist from palm contact
    const m=this.rig.matrix,q=handQ(V3(o[1]).transformDirection(m),V3(o[2]).transformDirection(m));const p=V3(o[0]).applyMatrix4(m).sub(new THREE.Vector3(0,-.0165,-.060).applyQuaternion(q));return{p,q,G:o[3]}}
  // Both arms once the gun is away: the pin is pulled low across the screen, the arm winds back out of view and waits, then throws.
  throwArms(N){const T=GT[N.k],t=N.t,A=this.arms,w=Math.sin(this.bob||0)*.004,at=(K,t)=>{let i=0;while(i<K.length-2&&t>=K[i+1][0])i++;const a=K[i],b=K[i+1],u=S((t-a[0])/(b[0]-a[0]));return{p:V3(a[1]).lerp(V3(b[1]),u),q:handQ(V3(a[2]),V3(a[3])).slerp(handQ(V3(b[2]),V3(b[3])),u),G:blend(a[4],b[4],u)}};
    const o=T.out,B=GRIP.ball,O=GRIP.open,F=GRIP.fist,TH=[[T.hold,[.62,.02,-.06],[-.3,-.8,.3],[-.5,.3,-.8],B],[o-.045,[.075,.050,-.50],[-.25,-.93,-.2],[-.62,.10,-.78],B],[o+.02,[-.015,.005,-.55],[-.2,-.95,-.1],[-.80,-.15,-.58],O],[o+.10,[-.020,-.150,-.48],[-.2,-.95,-.1],[-.85,-.35,-.40],O],[o+.17,[.04,-.50,-.36],[-.2,-.95,-.1],[-.85,-.35,-.40],O]];
    let R=null,L=null,rs=V3([.34,-.30,-.02]),ls=V3([-.5,-.24,-.06]);
    if(N.k==='axe'){if(t>T.hold){const m=TH.map(([a,p,P,D,G])=>[a,[-p[0],p[1],p[2]],[-P[0],P[1],P[2]],[-D[0],D[1],D[2]],G===B?F:G]);L=at(m,t);ls=V3([-.34,-.30,-.02])}}
    else if(t>T.hold){if(T.hold<.5){const U=[-.35,.70,.62],D=[-.62,.30,-.72];R=at([[T.hold,[.125,-.165,-.40],U,D,GRIP.support],[o,[.055,-.155,-.54],[-.2,-.7,.6],[-.3,.1,-.95],O],[o+.10,[.075,-.24,-.48],[-.2,-.8,.4],[-.3,-.2,-.9],O],[o+.20,[.13,-.52,-.36],[-.2,-.8,.4],[-.3,-.3,-.9],O]],t)}else{if(N.k==='shock')TH[0]=[T.hold,[.120,-.150,-.41],[-.86,0,.5],[-.5,0,-.86],F];R=at(TH,t)}}
    else if(T.hold<.5&&N.k!=='axe'){const U=[-.35,.70,.62],D=[-.62,.30,-.72];R=at([[0,[.26,-.46,-.34],U,D,F],[.18,[.125,-.165,-.40],U,D,GRIP.support],[9,[.125,-.165,-.40],U,D,GRIP.support]],t)}
    else if(N.k==='shock'){const U=[-.86,0,.5],D=[-.5,0,-.86],s1=Math.sin(this.t*1.7)*.0025;R=at([[.12,[.20,-.46,-.36],[-.1,.9,.4],[-.75,-.1,-.65],F],[.25,[.165,-.150,-.40],[-.1,.75,.6],[-.80,.1,-.58],F],[.36,[.150,-.135,-.40],[-.45,.45,.75],[-.55,.60,-.55],O],[.46,[.140,-.150,-.40],[-.75,.15,.62],[-.55,.25,-.78],GRIP.support],[.56,[.120,-.150+s1,-.41+w],U,D,F],[9,[.120,-.150+s1,-.41+w],U,D,F]],t);rs=V3([.27,-.42,.02])}
    else{rs=V3([.62,-.21,-.10]);
      R=at([[.12,[.36,-.40,-.36],[-.2,.55,.8],[-.95,.05,-.25],B],[.21,[.135,-.128,-.40],[-.2,.55,.8],[-.95,.02,-.28],B],[.33,[.125,-.130,-.40],[-.2,.5,.82],[-.95,.02,-.28],B],[.42,[.285,-.070,-.40],[-.3,.35,.86],[-.85,.35,-.35],B],[.50,[.62,.02,-.28],[-.3,.35,.86],[-.75,.5,-.35],B],[9,[.62,.02,-.28],[-.3,.35,.86],[-.75,.5,-.35],B]],t);
      L=at([[.12,[-.34,-.40,-.36],[.1,-.35,-.9],[.95,-.05,-.25],GRIP.hook],[.21,[-.065,-.130,-.385],[.1,-.35,-.9],[.96,-.02,-.22],GRIP.hook],[.31,[-.060,-.134,-.385],[.1,-.35,-.9],[.96,-.02,-.22],GRIP.hook],[.41,[-.275,-.080,-.38],[.1,-.45,-.85],[.90,.25,-.30],F],[.49,[-.66,-.02,-.28],[.1,-.45,-.85],[.90,.25,-.30],F],[9,[-.66,-.02,-.28],[.1,-.45,-.85],[.90,.25,-.30],F]],t)}
    const off={p:V3([0,-.9,-.1]),q:new THREE.Quaternion(),G:O};R=R||off;L=L||off;A.set(A.R,R.p,R.q,R.G,rs,V3([.6,-1,.2]));A.set(A.L,L.p,L.q,L.G,ls,V3([-.6,-1,.2]));
    this.nade.visible=t<o-.012&&t>.10;const q=this.gear[N.k].userData;if(q.pin)q.pin.visible=t<.31;if(q.blade){q.blade.visible=t>.34;q.blade.scale.y=Math.max(.05,seg(t,.34,.44));q.blade.position.y=.07*(1-q.blade.scale.y)}if(q.led)q.led.visible=(this.t*6|0)%2===0}
  // The tablet: comes up in the left hand, the right hand taps the call in, and it drops away again. Setting a turret down needs no prop.
  showTab(){if(!this.tab){this.tab=tablet(this.cam);this.tab.draw('uav',0)}this.tab.g.visible=true}
  callArms(C){const A=this.arms,off={p:V3([0,-.9,-.1]),q:new THREE.Quaternion(),G:GRIP.open};if(C.k!=='tab'){for(const h of[A.L,A.R])A.set(h,off.p,off.q,off.G,V3([0,-.9,0]),V3([.6,-1,.2]));return}
    if(!this.tab)this.tab=tablet(this.cam);const T=this.tab;if(T.id!==C.id){T.id=C.id;T.draw(C.id,0)}const n=CALL.tap.filter(q=>C.t>=q).length;if(T.n!==n){T.n=n;T.draw(C.id,n)}
    const u=S(C.t/CALL.up)*(1-seg(C.t,CALL.go+.08,CALL.end)),w=Math.sin(this.t*1.7)*.002,bx=Math.sin(this.bob||0)*.003,p=V3([.004+bx,-.105-.30*(1-u)+w,-.355]);T.g.visible=true;T.g.position.copy(p);T.g.rotation.set(-.50-.5*(1-u),.10,.05);T.g.updateMatrix();
    const m=T.g.matrix,at=(q,P,D,G)=>({p:V3(q).applyMatrix4(m),q:handQ(V3(P).transformDirection(m),V3(D).transformDirection(m)),G});
    const l=at(TB.l,TB.lp,TB.ld,GRIP.support);A.set(A.L,l.p,l.q,l.G,V3([-.27,-.36,.02]),PL);
    let k=0;for(const q of CALL.tap)k=Math.max(k,1-Math.min(1,Math.abs(C.t-q)/.07));const r=at([TB.r[0]+(n?-.018:0),TB.r[1]+(n?.012:0),TB.r[2]+.028*(1-S(k))],TB.rp,TB.rd,TB.g);A.set(A.R,r.p,r.q,r.G,V3([.29,-.34,.04]),PR)}
  // the second gun of a pair: a mirror of the first with a kick of its own
  twin(dt,s,x,y,z,rx,ry,rz,hide){this.kL*=Math.exp(-dt*13);this.mfL=(this.mfL||0)-dt;const G=this.gunL,k=this.kL,r=this.k;G.visible=!hide&&this.away<1&&!s.melee;G.position.set(-x-.004,y-r.p*.0036+k*.012,z-r.z*.95+k*.034);G.rotation.set(rx-r.p*.052+k*.16,-ry,-rz,'YXZ');G.updateMatrix();if(this.mfL>0){this.mfT=Math.max(this.mfT,0)}}
  // s:{ads,sprint,speed,side,air,raise 0..1,reload 0..1|null,empty,bolt 0..1,melee 0..1,nade 0..1,mantle,dx,dy,crouch,firing}
  update(dt,s,quat,light,sunDir){
    this.t+=dt;const U=this.gun.userData,g=this.st,a=S(g.scope?Math.min(1,s.ads/.93):1-Math.pow(1-s.ads,1.35)),P=U.pistol;this.cam.quaternion.copy(quat);
    const k=this.k;if(this.wasAir&&!s.air){k.vp-=1.5;k.vz+=.35;k.vr+=(Math.random()-.5)*2}if(!this.wasAir&&s.air)k.vp+=.8;this.wasAir=s.air;
    const sp=(p,v,c,d)=>{k[v]+=(-c*k[p]-d*k[v])*dt;k[p]+=k[v]*dt};for(let i=0,n=Math.max(1,Math.ceil(dt/.008)),q=dt/n;i<n;i++){const D=dt;dt=q;sp('z','vz',520,30);sp('p','vp',330,22);sp('y','vy',420,26);sp('r','vr',300,18);dt=D}
    this.spr=L(this.spr,s.sprint&&s.reload==null?1:0,1-Math.exp(-dt*(s.sprint?9:13)));this.air=L(this.air,s.air?1:0,1-Math.exp(-dt*6));this.sd=L(this.sd||0,s.side||0,1-Math.exp(-dt*7));this.mv=L(this.mv||0,Math.min(1,s.speed/4.8),1-Math.exp(-dt*8));
    this.sw.x=L(this.sw.x,Math.max(-1,Math.min(1,s.dx*.9)),1-Math.exp(-dt*8));this.sw.y=L(this.sw.y,Math.max(-1,Math.min(1,s.dy*.9)),1-Math.exp(-dt*8));
    this.bob+=dt*s.speed*L(1.45,1.26,this.spr);const m=this.mv*(s.air?.15:1),bA=1-a*.9,sk=S(this.spr)*(1-a),wk=m*bA*(1-sk);
    const c1=Math.sin(this.bob),c2=Math.cos(this.bob),st=Math.abs(c2);
    const H=this.gid==='reaper'?[.17,-.25,-.36]:P?[.118,-.146,-.47]:g.cls==='Launcher'?[.142,-.172,-.36]:[.127,clamp(-.140-(U.sightY-.089)*.6,-.172,-.118),U.butt<-.3&&U.magP[0]<0?-.43:-.38],lv=P||g.cls==='Launcher'||this.gid==='reaper'?0:1,al=this.alK=L(this.alK||0,s.alt&&U.sightY2?1:0,1-Math.exp(-dt*14)),A=[0,-L(U.sightY,U.sightY2||0,al),L((P?-.4:g.optic==='acog'||g.optic==='hybrid'||g.optic==='dual'?-.135:g.optic?-.25:-.21)+U.sightA,-.25+(U.sightA2||0),al)];if(g.scope)A[2]=-LENS/(.8*Math.tan(this.cam.fov*Math.PI/360))-.1525;
    let x=L(H[0],A[0],a),y=L(H[1],A[1],a),z=L(H[2],A[2],a),rx=-.075*lv*(1-a),ry=L(.04,0,a),rz=L(-.035,0,a);
    y-=Math.sin(a*Math.PI)*.014;rz+=Math.sin(a*Math.PI)*.085;x+=Math.sin(a*Math.PI)*.004;
    // breathing, walking, turning, strafing, jumping
    y+=Math.sin(this.t*1.5)*.0015*bA;rx+=Math.sin(this.t*1.5+.6)*.004*bA;
    // weight: it lags when you set off or stop, and sits back in the shoulder through a long burst
    this.vl=L(this.vl||0,s.speed,1-Math.exp(-dt*5));{const q=clamp((s.speed-this.vl)/4.5,-1,1)*bA;z+=q*.016;rx+=q*.030;y-=q*.004}
    this.hot=(this.hot||0)*Math.exp(-dt*3.2);z+=this.hot*.013*(1-a*.55);rx+=this.hot*.020*(1-a*.9);x+=Math.sin(this.t*61)*.0007*this.hot;y+=Math.sin(this.t*53)*.0006*this.hot;
    x+=c1*.0125*wk;y+=(-st*.0105+.005)*wk;rz+=c1*.016*wk;ry+=c1*.010*wk;rx+=(st-.5)*.018*wk;z+=.012*wk;
    x-=this.sw.x*.021*(1-a*.8);y+=this.sw.y*.016*(1-a*.8);ry+=this.sw.x*.085*(1-a*.82);rx+=this.sw.y*.06*(1-a*.82);rz+=this.sw.x*.10*(1-a*.7);
    rz-=this.sd*.055*(1-a*.6);x-=this.sd*.006*bA;y+=this.air*.014*(1-a);rx-=this.air*.05*(1-a);if(s.crouch){rz+=.06*(1-a);x-=.006*(1-a)}
    if(sk>.001){const w=Math.sin(this.bob),w2=Math.sin(this.bob*2+.5);if(P){x=L(x,.10+w*.022,sk);y=L(y,-.155+w2*.016,sk);z=L(z,-.36,sk);rx=L(rx,.62+w2*.07,sk);ry=L(ry,.16+w*.10,sk);rz=L(rz,.10+w*.10,sk)}
      else{const u=-Math.cos(this.bob*2);x=L(x,-.015+w*.062,sk);y=L(y,-.240+u*.028,sk);z=L(z,-.318,sk);rx=L(rx,-.34+u*.05,sk);ry=L(ry,.32-w*.10,sk);rz=L(rz,.16-w*.10,sk)}}
    const rs=1-(s.first!=null?S(s.first/.34):S(s.raise));y-=rs*(P?.25:.30);x+=rs*.03;rx+=rs*(P?-.75:.70);rz+=rs*(P?.42:.22);if(s.mantle){y-=.2*s.mantle;rx-=.6*s.mantle}
    // moving parts
    const mg=U.magG,bo=U.boltG;mg.position.set(0,0,0);mg.rotation.set(0,0,0);mg.visible=true;let bz=0;this.boltT+=dt;if(this.boltT<.09&&!g.bolt)bz=Math.sin(this.boltT/.09*Math.PI)*(P?.034:.03);if(P&&s.dry)bz=.034;
    const seq=[['fore',0]];let off=null; // the left hand visits these in turn: [spot, how far it has got there]
    const hit=(id,t,at,f)=>{if(t>=at&&(this.ht[id]??0)<at)f();this.ht[id]=t};this.ht=this.ht||{};
    if(s.reload!=null){const t=s.reload,E=s.empty,end=E?.88:.70,up=seg(t,0,.13)*(1-seg(t,end,end+.12));
      if(U.rev){rz-=.55*up;rx+=.30*up;y+=.05*up;x-=.05*up;mg.position.x=-.030*seg(t,.12,.2)*(1-seg(t,.78,.86));rx+=.45*seg(t,.22,.3)*(1-seg(t,.36,.44));seq.push(['cyl',seg(t,.05,.14)]);off=seg(t,.3,.4)*(1-seg(t,.46,.58));seq.push(['fore',seg(t,.86,.97)]);hit('m',t,.62,()=>{k.vp+=1.2})}
      else if(g.shell){rz-=.62*up;rx+=.16*up;y+=.045*up;x-=.045*up;const c=(t*(s.shells||4))%1;seq.push(['port',seg(t,.03,.1)]);off=(1-S(Math.abs(c-.5)*2.4))*.0+S(1-Math.abs(c-.0)*3)*.55+S(1-Math.abs(c-1)*3)*.55;off*=seg(t,.06,.12)*(1-seg(t,.86,.92));seq.push(['fore',seg(t,.88,.98)]);y+=S(1-Math.abs(c-.55)*9)*.004}
      else{ // tilt the well toward the free hand, strip the mag, bring the new one up, seat it
        rz-=(P?.34:.50)*up;rx+=(P?.24:.20)*up;ry+=(P?.10:.16)*up;y+=(P?.035:.050)*up;x-=(P?.03:.012)*up;if(!P){const q=Math.sin(seg(t,0,.17)*Math.PI);rx+=.13*q;y+=.016*q}z-=.015*up;const bp=!P&&U.magP[0]<0;if(bp){x-=.070*up;y+=.060*up;z-=.160*up;ry+=.20*up;rx+=.06*up}
        const pull=seg(t,.17,.29),back=seg(t,.36,.53),seat=seg(t,.575,.62);let ox=-.07*pull,oy=-.36*pull*pull-.02*seg(t,.15,.18),oz=.13*pull,rt=.55*pull;if(t>.32){const q=1-back;ox=-.16*q-.012*(1-seat);oy=-.34*q-.072*(1-seat);oz=.10*q+.018*(1-seat);rt=.65*q+.16*(1-seat)}
        mg.position.set(ox,oy,oz);mg.rotation.x=rt;seq.push(['mag',seg(t,.05,.15)]);
        rx+=.05*Math.sin(seg(t,.15,.24)*Math.PI);{const w=seg(t,.27,.38)*(1-seg(t,.46,.57));y-=.018*w;rx-=.05*w;rz+=.10*w;x+=.008*w+Math.sin(this.t*2.2)*.002*w}y+=.010*Math.sin(seg(t,.57,.68)*Math.PI);hit('m',t,.605,()=>{k.vp+=2.4;k.vz-=.25;k.vr+=1.6});
        if(E){const c=seg(t,.755,.80),d=seg(t,.825,.85);bz=Math.max(bz,P?.034*(1-seg(t,.80,.83)):.052*c*(1-d));seq.push(['rack',seg(t,.65,.74)]);seq.push(['fore',seg(t,.85,.96)]);rz+=(P?.1:.30)*seg(t,.64,.74)*(1-seg(t,end,end+.12));hit('b',t,.835,()=>{k.vz-=.4;k.vp-=1.2;k.vr-=1.5})}else seq.push(['fore',seg(t,.66,.82)])}}
    else this.ht={};
    if(s.first!=null&&s.reload==null&&g.cls!=='Streak'){const t=s.first,c=seg(t,.44,.58),d=seg(t,.64,.69),w=seg(t,.24,.40)*(1-seg(t,.78,.96));rz-=.34*w;rx+=.12*w;ry+=.12*w;y+=.03*w;x-=.03*w;bz=Math.max(bz,(P?.034:.052)*c*(1-d));seq.push(['rack',seg(t,.22,.40)]);seq.push(['fore',seg(t,.76,.95)]);hit('f',t,.65,()=>{k.vz-=.35;k.vr-=1.2})}
    if(this.gid==='reaper'){if(s.firing)this.spinV=26;this.spinV=(this.spinV||0)*Math.exp(-dt*1.8);bo.rotation.z+=this.spinV*dt}
    let rb=0;U.pump&&(U.pump.position.z=0);U.lever&&(U.lever.rotation.x=0);
    if(s.bolt!=null&&s.bolt<1){const t=s.bolt;if(U.lever){const q=seg(t,.16,.38)*(1-seg(t,.46,.70));U.lever.rotation.x=-q*1.05;rx+=q*.16;rz-=q*.12;y-=q*.008;hit('sb',t,.68,()=>{k.vr+=1})}else if(U.pump){const q=seg(t,.18,.40)*(1-seg(t,.48,.72));U.pump.position.z=q*.085;rx+=q*.06;rz-=q*.07;y-=q*.006;this.pumpZ=q*.085}
      else if(g.cls==='Sniper'&&g.bolt){const u=seg(t,.10,.24)*(1-seg(t,.74,.92)),q=seg(t,.30,.45)*(1-seg(t,.54,.70));bz=q*.085;rb=seg(t,.08,.24)*(1-seg(t,.76,.92));rz-=u*.16*(1-a*.6);rx+=u*.06+q*.03;x-=.012*u;hit('sb',t,.70,()=>{k.vr+=1})}}else this.pumpZ=0;
    bo.position.z=this.gid==='reaper'?0:bz;if(this.gid==='reaper'){const q=.04;bo.position.x=Math.sin(bo.rotation.z)*q;bo.position.y=q-Math.cos(bo.rotation.z)*q}
    // recoil springs
    x+=k.y*.012;y+=k.p*.0036;z+=k.z*.95;rx+=k.p*.052+k.z*.12*(1-a*.7);ry+=k.y*.025;rz+=k.r*.022;
    if(s.slide>.01){const q=s.slide*(1-a*.8);rz-=.20*q;ry+=.10*q;y+=.014*q;x-=.012*q;rx+=.05*q}
    if(this.gunL&&s.reload!=null){const w=seg(s.reload,0,.14)*(1-seg(s.reload,.82,1));y-=.17*w;rx-=.35*w;rz+=.2*w}
    // knife and throw: the gun drops away, the left arm does the work
    const M=s.melee||0,N=s.nade&&s.nade.t>=0?s.nade:null,ml=M?seg(M,0,.10)*(1-seg(M,.52,.90)):0,dn=ml;
    const C=s.call||null;if(N)this.hold(N.k);this.away=clamp(this.away+(N&&N.t<GT[N.k].end||C&&(C.k==='place'||C.t<CALL.end)?dt/.11:-dt/.17),0,1);{const w=N||C?this.away*this.away:S(this.away);x+=w*.17;y-=w*.40;z+=w*.05;rx+=w*.45;rz-=w*.55}x+=dn*.075;y-=dn*.105;z+=dn*.03;rx-=dn*.22;rz-=dn*.42;ry-=dn*.12;
    if(g.scope){const k=1-S(Math.max(0,Math.min(1,(s.ads-.55)/.38)));x*=.12+.88*k;y=L(-U.sightY,y,.12+.88*k);rx*=k;ry*=k;rz*=k}
    const r=this.rig;r.position.set(x,y,z);r.rotation.set(rx,ry,rz,'YXZ');r.updateMatrix();const hide=g.scope&&s.ads>.95;if(g.scope)this.look(U,s.ads);r.visible=!hide&&this.away<1;this.arms.g.visible=!hide;
    this.mfT-=dt;this.mfg.visible=this.mfT>0;this.fl.intensity=this.mfT>0?1.6:0;this.fl.position.set(x,y+.05,z-U.muzzle-.05);if(U.dot)U.dot.material.opacity=.35+.65*a;if(U.dot2)U.dot2.material.opacity=.35+.65*a;
    if(this.gunL)this.twin(dt,s,x,y,z,rx,ry,rz,hide);
    if(this.tab)this.tab.g.visible=false;const gs=s.gest&&s.reload==null&&!M&&!N&&!C?gestPose(s.gest.k,s.gest.t):null;if(this.coin)this.coin.visible=false;
    if(!hide){
      let h=null;for(const[n,t]of seq){if(h&&t<=0)continue;const q=n==='fore'?this.spot('fore',U,g):this.spot(n,U,g);if(n==='fore'&&this.pumpZ)q[0]=[q[0][0],q[0][1],q[0][2]+this.pumpZ];const p=this.place(q);h=h?mixH(h,p,t):p}
      if(off){const lo={p:new THREE.Vector3(-.20,-.36,-.26),q:h.q,G:h.G};h=mixH(h,lo,off*.75)}
      if(sk>.01&&P){const w=Math.sin(this.bob);h=mixH(h,{p:new THREE.Vector3(-.235-w*.02,-.235+w*.075,-.33-w*.10),q:handQ(V3([.95,-.15,.1]),V3([.15,.55+w*.2,-.8])),G:GRIP.fist},sk)}
      if(M){const B=(P,T)=>[P,V3(T).cross(V3(P)).toArray()];const K=[[0,h.p.toArray(),null],[.10,[-.215,-.105,-.36],B([.25,.75,.6],[-.45,.72,-.45])],[.17,[-.165,-.085,-.40],B([.1,.88,.45],[-.62,.42,-.62])],[.27,[-.02,-.085,-.47],B([0,.98,.2],[-.22,.20,-.95])],[.37,[.075,-.125,-.43],B([.1,.98,.1],[.55,.05,-.82])],[.54,[.07,-.31,-.34],B([.2,.95,0],[.7,-.2,-.65])]];h=key(K,M,h,GRIP.fist,.54,.92)}
      if(this.away>.35&&!N&&!C&&!this.gunL)h=mixH(h,{p:new THREE.Vector3(-.12,-.42,-.30),q:h.q,G:GRIP.open},S((this.away-.35)/.65));
      if(this.gunL&&!M&&this.away<1){const m=this.gunL.matrix,H=HOLD.pistol_fire,q=handQ(V3([-H.P[0],H.P[1],H.P[2]]).transformDirection(m),V3([-H.F[0],H.F[1],H.F[2]]).transformDirection(m));h={p:V3([-H.p[0],H.p[1],H.p[2]]).applyMatrix4(m).sub(new THREE.Vector3(0,-.0165,-.060).applyQuaternion(q)),q,G:H}}
      if(gs&&gs.w>0){h=mixH(h,{p:V3(gs.p),q:handQ(V3(gs.P).normalize(),V3(gs.D).normalize()),G:gs.G},gs.w);if(gs.coin&&gs.w>.5){if(!this.coin){this.coin=new THREE.Mesh(new THREE.CylinderGeometry(.0125,.0125,.0022,28),new THREE.MeshStandardMaterial({color:0xe2b04a,metalness:.95,roughness:.25}));this.cam.add(this.coin)}this.coin.visible=true;this.coin.position.set(...gs.coin.p);this.coin.rotation.set(gs.coin.r,0,.2)}}
      this.arms.set(this.arms.L,h.p,h.q,h.G,SHL,PL);
      const hr=hold(HOLD.pistol_rest,HOLD.pistol_fire,Math.max(s.firing?1:0,S(a)));let rh=this.place([hr.p,hr.P,hr.F,hr]);if(rb)rh=mixH(rh,this.place(this.spot('bolt',U,g)),rb);this.arms.set(this.arms.R,rh.p,rh.q,rh.G,SHR,PR);
      this.knife.visible=M>.04&&M<.72||!!g.tk&&s.reload==null&&!N&&!C;this.nade.visible=false;if(N&&this.away>=1)this.throwArms(N);else if(C&&this.away>=1)this.callArms(C)}else this.knife.visible=this.nade.visible=false;
    this.cam.updateMatrixWorld(true);
    this.sun.position.copy(sunDir).multiplyScalar(5);this.sun.intensity=Math.min(3.4,light.sun);this.edge.intensity=.7+Math.min(1.5,light.a*1.1);this.sun.color.copy(light.sunC);{const m=Math.max(light.r,light.g,light.b,.001),k=Math.min(1,.55/m),g=(light.r+light.g+light.b)/3;this.lamp.color.setRGB((light.r*.55+g*.45)*k,(light.g*.55+g*.45)*k,(light.b*.55+g*.45)*k)}this.lamp.groundColor.copy(this.lamp.color).multiplyScalar(.5);this.lamp.intensity=3.0;for(const q of this.arms.mats)q.envMapIntensity=Math.min(1.1,light.a)}
}
const TB={l:[-.128,-.055,-.030],lp:[.62,.10,.78],ld:[.55,.62,-.30],r:[.098,-.108,.060],rp:[-.12,.10,-1],rd:[-.42,.88,-.16],g:{f:[[.10,.16,.10],[1.05,1.45,.8],[1.15,1.5,.8],[1.15,1.5,.8]],t:[.55,.7,.45,.5]}};
// a rugged tablet with a live screen
function tablet(cam){const g=new THREE.Group(),dk=new THREE.MeshStandardMaterial({color:0x24282a,roughness:.72,metalness:.15}),rb=new THREE.MeshStandardMaterial({color:0x3a4034,roughness:.85}),c=document.createElement('canvas');c.width=512;c.height=320;const x=c.getContext('2d'),tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;
  const sh=new THREE.Shape(),W=.118,H=.078,r=.012;sh.moveTo(-W+r,-H);sh.lineTo(W-r,-H);sh.quadraticCurveTo(W,-H,W,-H+r);sh.lineTo(W,H-r);sh.quadraticCurveTo(W,H,W-r,H);sh.lineTo(-W+r,H);sh.quadraticCurveTo(-W,H,-W,H-r);sh.lineTo(-W,-H+r);sh.quadraticCurveTo(-W,-H,-W+r,-H);
  g.add(new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:.013,bevelSize:.002,bevelThickness:.002,bevelSegments:2}).translate(0,0,-.014),dk));for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const q=new THREE.Mesh(new THREE.BoxGeometry(.030,.026,.021),rb);q.position.set(a*(W-.009),b*(H-.007),-.0075);g.add(q)}
  const s=new THREE.Mesh(new THREE.PlaneGeometry(.196,.1225),new THREE.MeshBasicMaterial({map:tx,toneMapped:false}));s.position.z=.0015;g.add(s);const an=new THREE.Mesh(new THREE.CylinderGeometry(.0035,.0045,.05,8),dk);an.position.set(W-.02,H+.024,-.007);g.add(an);g.visible=false;cam.add(g);
  const draw=(id,n)=>{x.fillStyle='#0a1512';x.fillRect(0,0,512,320);x.strokeStyle='rgba(120,220,190,.16)';x.lineWidth=1;for(let i=0;i<=16;i++){x.beginPath();x.moveTo(i*32,0);x.lineTo(i*32,320);x.stroke();x.beginPath();x.moveTo(0,i*32);x.lineTo(512,i*32);x.stroke()}
    x.fillStyle=n>1?'#ff7a1a':'#7fe0c4';x.fillRect(0,0,512,40);x.fillStyle='#07100d';x.font='700 27px "Saira Condensed",sans-serif';x.textBaseline='middle';x.fillText((STREAKS[id]?STREAKS[id].n:'').toUpperCase(),16,21);
    x.save();x.translate(256,170);x.scale(5.2,5.2);x.translate(-16,-16);x.strokeStyle=n>1?'#ffb070':'#a8f4dc';x.lineWidth=1.7;x.lineJoin=x.lineCap='round';x.stroke(new Path2D(iconPath(id)));x.restore();
    x.font='700 25px "Saira Condensed",sans-serif';x.fillStyle=n>1?'#ff9a4a':'#7fe0c4';x.textAlign='center';x.fillText(['SELECT','CONFIRM','SENT'][n],256,292);x.textAlign='left';tx.needsUpdate=true};
  return{g,draw,id:'',n:-1}}
const V3=a=>new THREE.Vector3(a[0],a[1],a[2]),P2=U=>U.pistol,SHL=V3([-.21,-.33,.10]),SHR=V3([.235,-.33,.13]),PL=V3([-.55,-1,.1]),PR=V3([.75,-1,.1]);
const mixH=(a,b,t)=>({p:a.p.clone().lerp(b.p,t),q:a.q.clone().slerp(b.q,t),G:blend(a.G,b.G,t)});
// hand keys in camera space, eased between, then back to where the hand was
function key(K,t,h,G,o0,o1){const f=K.map(k=>({t:k[0],p:V3(k[1]),q:k[2]?handQ(V3(k[2][0]),V3(k[2][1])):h.q}));let i=0;while(i<f.length-2&&t>=f[i+1].t)i++;const a=f[i],b=f[i+1],u=S((t-a.t)/(b.t-a.t));const w={p:a.p.clone().lerp(b.p,u),q:a.q.clone().slerp(b.q,u),G:blend(h.G,G,S(t/.1))};return mixH(w,h,seg(t,o0,o1))}
