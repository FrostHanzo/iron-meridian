// Rigged soldier: mocap legs, procedural aim, two-bone IK on both hands, crouch/prone, verlet ragdoll.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {buildGun,GUNS} from './guns.js';
import {openW,headPart,backPart,FITS,gestPose,EMOTE} from './outfit.js';
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const t1=V(),t2=V(),t3=V(),t4=V(),t5=V(),t6=V(),q1=Q(),q2=Q(),q3=Q(),UP=new THREE.Vector3(0,1,0),mm=new THREE.Matrix4();
let gltf;
// desaturate the kit and re-dye it: team 0 field tan and olive, team 1 charcoal with a rust cast, arms dark
const DYE=[[[.27,.245,.17],[.055,.06,.042]],[[.20,.178,.158],[.040,.037,.040]],[[.095,.09,.066],[.022,.022,.021]],[[.30,.34,.20],[.085,.022,.018]]];
function dye(m,k){const u={kA:{value:new THREE.Color(...DYE[k][0])},kB:{value:new THREE.Color(...DYE[k][1])},rimC:{value:k===3?new THREE.Color(.10,.20,.03):new THREE.Color(k===1?.10:.07,k===1?.07:.085,k===1?.06:.09)}};m.color.set(0xffffff);m.userData.dye=u;m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);const F='uniform vec3 kA,kB,rimC;vec3 dyeIt(vec3 c){float l=dot(c,vec3(.3,.59,.11));return mix(kB,kA,smoothstep(.015,.42,l))*(.72+l*.8);}\n';
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+F).replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=dyeIt(diffuseColor.rgb);').replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=diffuseColor.rgb;').replace('#include <opaque_fragment>','{float f=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);outgoingLight+=rimC*pow(f,3.)*(totalEmissiveRadiance*6.+.12);}\n#include <opaque_fragment>')};m.customProgramCacheKey=()=>'dye'}
export async function loadSoldier(){const t=atob((await import('./soldier-data.js')).default),u=new Uint8Array(t.length);for(let i=0;i<u.length;i++)u[i]=t.charCodeAt(i);
  // plain <img> decoding: the bitmap path fetches blob: URLs, which a strict page policy blocks
  const keep=window.createImageBitmap;window.createImageBitmap=undefined;try{const L=new GLTFLoader();const p=new Promise((s,e)=>L.parse(u.buffer,'',s,e));gltf=await p}finally{window.createImageBitmap=keep}return gltf}
const N=n=>'mixamorig'+n;
function bones(root){const b={};root.traverse(o=>{if(o.name.startsWith('mixamorig'))b[o.name.replace('mixamorig','').replace(':','')]=o});return b}
const wp=(o,v)=>v.setFromMatrixPosition(o.matrixWorld);
function setWQ(b,q){b.parent.getWorldQuaternion(q3).invert();b.quaternion.copy(q3.multiply(q));b.updateMatrix();b.updateWorldMatrix(false,true)}
function aim(b,child,target){wp(b,t1);wp(child,t2).sub(t1).normalize();t3.copy(target).sub(t1).normalize();q1.setFromUnitVectors(t2,t3);b.getWorldQuaternion(q2);setWQ(b,q1.multiply(q2).clone())}
function turn(b,axis,ang){q1.setFromAxisAngle(axis,ang);b.getWorldQuaternion(q2);setWQ(b,q1.multiply(q2).clone())}
const el=V();
function ik(a,b,c,target,pole){wp(a,t4);const la=t4.distanceTo(wp(b,t5)),lb=t5.distanceTo(wp(c,t6));t6.copy(target).sub(t4);const d=Math.min(Math.max(t6.length(),.05),(la+lb)*.998);t6.normalize();const x=(la*la-lb*lb+d*d)/(2*d),h=Math.sqrt(Math.max(0,la*la-x*x));
  t5.copy(pole).addScaledVector(t6,-pole.dot(t6)).normalize();el.copy(t4).addScaledVector(t6,x).addScaledVector(t5,h);const tg=target.clone();aim(a,b,el);aim(b,c,tg)}
// palm normal P, finger direction F (world)
const hx=V(),hy=V(),hz=V();
function handQ(P,F){hy.copy(F).normalize();hx.copy(P).negate();hx.addScaledVector(hy,-hx.dot(hy)).normalize();hz.crossVectors(hx,hy);return new THREE.Quaternion().setFromRotationMatrix(mm.makeBasis(hx,hy,hz))}
function curl(B,side,amt,thumb=.35,trig){for(const[f,k]of[['Index',trig??amt],['Middle',amt],['Ring',amt],['Pinky',amt]])for(let i=1;i<=3;i++){const b=B[side+'Hand'+f+i];if(b){b.quaternion.copy(b.userData.r).multiply(q1.setFromAxisAngle(hx.set(0,0,1),k*(i===1?.8:1.05)))}}
  for(let i=1;i<=2;i++){const b=B[side+'HandThumb'+i];if(b)b.quaternion.copy(b.userData.r).multiply(q1.setFromAxisAngle(hx.set(0,0,1),thumb*.8))}}
// where the wrists go for a gun frame: returns world target + orientation
const gp=V(),gP=V(),gF=V();
function hands(gunObj,U,B,curlR=.95,leftOverride){
  const gq=gunObj.getWorldQuaternion(new THREE.Quaternion());const W=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(gq),L=(x,y,z)=>gunObj.localToWorld(new THREE.Vector3(x,y,z));
  const rF=W(-.12,.02,-1).normalize(),rP=W(-1,.08,.12).normalize();const rc=L(.012,-.036,.018);const rT=rc.clone().addScaledVector(rF,-.078).addScaledVector(rP,-.026);
  let lF,lP,lc;if(U.pistol){lF=W(.55,.12,-.8).normalize();lP=W(.8,.25,.5).normalize();lc=L(-.02,-.07,-.004)}else if(U.vgrip){lF=W(.35,.15,-.95).normalize();lP=W(1,.1,.3).normalize();lc=L(-.012,U.foreY-.036,-U.foreA+.01)}else{lF=W(.62,.34,-.72).normalize();lP=W(-.18,.95,.2).normalize();lc=L(-.004,U.foreY-.004,-U.foreA)}
  const lT=lc.clone().addScaledVector(lF,-.08).addScaledVector(lP,-.03);
  if(leftOverride){lT.lerp(leftOverride.p,leftOverride.k)}
  return{rT,rQ:handQ(rP,rF),lT,lQ:handQ(lP,lF)}}

const lods={};export const lodGun=(id,atts,camo)=>{const k=id+(atts||[]).join()+(camo||'');return(lods[k]||(lods[k]=buildGun(id,atts||[],camo||'none',true))).clone()};

export class SoldierView{
  constructor(scene,tint,shared){
    this.root=clone(gltf.scene);this.B=bones(this.root);this.group=new THREE.Group();this.group.add(this.root);scene.add(this.group);
    this.mats=[];this.root.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;const m=o.material.clone();m.metalness=.05;m.roughness=.82;if(m.map){m.map.anisotropy=8;dye(m,tint);m.emissive=new THREE.Color(0);m.emissiveMap=m.map}else{m.color.set(0x151a1c);m.roughness=.2;m.metalness=.6;if(tint===3){m.emissive=new THREE.Color(.75,1,.1);m.emissiveIntensity=1.3}}o.material=m;this.mats.push(m)}});
    for(const k in this.B)this.B[k].userData.r=this.B[k].quaternion.clone();this.hipR=this.B.Hips.position.clone();
    this.mix=new THREE.AnimationMixer(this.root);const A=n=>{const a=this.mix.clipAction(gltf.animations.find(c=>c.name===n));a.play();a.setEffectiveWeight(0);return a};this.idle=A('Idle');this.walk=A('Walk');this.run=A('Run');this.idle.setEffectiveWeight(1);
    this.by=0;this.sm=0;this.cr=0;this.pr=0;this.rag=null;this.hold=new THREE.Group();scene.add(this.hold);this.wep='';this.light=0;this.kick=0;this.spr=0;this.flash=new THREE.Vector3();this.scene=scene;
    this.idle.time=Math.random()*2}
  // dress the soldier: a new head replaces the moulded helmet, the rest hangs on the bones
  wear(c){if(this.fit===c)return;this.fit=c;const w=openW(c),B=this.B;for(const g of this.extra||[]){g.parent&&g.parent.remove(g);g.traverse(o=>{const i=o.isMesh?this.mats.indexOf(o.material):-1;if(i>=0)this.mats.splice(i,1)})}this.extra=[];
    this.root.traverse(o=>{if(!o.isSkinnedMesh)return;if(!o.userData.g0)o.userData.g0=o.geometry;if(/visor/.test(o.name))o.visible=w.head==='std';else o.geometry=w.head==='std'?o.userData.g0:bald(o)});
    const own=g=>{const S=new Map();g.traverse(o=>{if(!o.isMesh)return;o.receiveShadow=true;let m=S.get(o.material);if(!m){m=o.material.clone();S.set(o.material,m);this.mats.push(m)}o.material=m})};
    if(w.head!=='std'){const g=headPart(w.head,w.face);own(g);B.Head.add(g);this.extra.push(g)}if(w.back!=='none'){const g=backPart(w.back,BACKZ);own(g);B.Spine2.add(g);this.extra.push(g);this.cape=g.getObjectByName('cape')||null}else this.cape=null;
    for(const m of this.mats){const u=m.userData.dye;if(!u)continue;if(!u.d0)u.d0={a:u.kA.value.clone(),b:u.kB.value.clone(),r:u.rimC.value.clone()};const f=FITS[w.fit];if(f){u.kA.value.setRGB(...f[0]);u.kB.value.setRGB(...f[1]);u.rimC.value.setRGB(...f[2])}else{u.kA.value.copy(u.d0.a);u.kB.value.copy(u.d0.b);u.rimC.value.copy(u.d0.r)}}}
  lit(light){for(const m of this.mats){m.envMapIntensity=light.a;if(m.emissiveMap){m.emissive.setRGB(light.r,light.g,light.b).multiply(m.color);m.emissiveIntensity=.55}}}
  pose5(side,G){for(const[i,f]of['Index','Middle','Ring','Pinky'].entries())for(let j=0;j<3;j++){const b=this.B[side+'Hand'+f+(j+1)];if(b)b.quaternion.copy(b.userData.r).multiply(q1.setFromAxisAngle(hx.set(0,0,1),G.f[i][j]))}for(let i=1;i<=2;i++){const b=this.B[side+'HandThumb'+i];if(b)b.quaternion.copy(b.userData.r).multiply(q1.setFromAxisAngle(hx.set(0,0,1),Math.max(0,G.t[0])*1.1))}}
  // a winner's circle emote: no gun, whole body, feet on the ground unless it leaves it on purpose
  emote(k,t,p,yaw,dt,light){if(light)this.lit(light);if(this.rag){this.rag=null;for(const k in this.B)this.B[k].quaternion.copy(this.B[k].userData.r);this.B.Hips.position.copy(this.hipR)}const B=this.B,e=(EMOTE[k]||EMOTE.cheer)(t);this.hold.visible=false;this.group.visible=true;
    this.run.setEffectiveWeight(0);this.walk.setEffectiveWeight(e.walk?.85:0);this.walk.timeScale=e.walk||1;this.idle.setEffectiveWeight(e.walk?.15:1);this.mix.update(dt);
    const y=yaw+(e.by||0),f=[-Math.sin(y),-Math.cos(y)],r=new THREE.Vector3(-f[1],0,f[0]),fw=new THREE.Vector3(f[0],0,f[1]),g=this.group;g.quaternion.setFromAxisAngle(UP,y+FACE);g.position.set(p.x,p.y+(e.y||0),p.z);if(e.slide)g.position.addScaledVector(fw,-e.slide);
    if(e.fl){q1.setFromAxisAngle(r,-e.fl);g.quaternion.premultiply(q1);const c=t1.set(0,1,0).applyQuaternion(q1);g.position.x-=c.x;g.position.y+=1-c.y;g.position.z-=c.z}g.updateMatrixWorld(true);
    const W=(v,o=new THREE.Vector3())=>o.set(0,0,0).addScaledVector(r,v[0]).addScaledVector(UP,v[1]).addScaledVector(fw,v[2]),tip=v=>e.fl?v.applyQuaternion(q2.setFromAxisAngle(r,-e.fl)):v;
    if(e.h||e.x){const lf=wp(B.LeftFoot,V()),rf=wp(B.RightFoot,V()),lq=B.LeftFoot.getWorldQuaternion(Q()),rq=B.RightFoot.getWorldQuaternion(Q()),h=wp(B.Hips,V());h.add(tip(W([e.x||0,-(e.h||0),0])));if(e.air){lf.addScaledVector(fw,.16).addScaledVector(UP,.05);rf.addScaledVector(fw,-.10).addScaledVector(UP,.12)}B.Hips.parent.worldToLocal(h);B.Hips.position.copy(h);B.Hips.updateMatrix();B.Hips.updateWorldMatrix(false,true);const pole=tip(fw.clone().addScaledVector(UP,.3));ik(B.LeftUpLeg,B.LeftLeg,B.LeftFoot,lf,pole);ik(B.RightUpLeg,B.RightLeg,B.RightFoot,rf,pole);setWQ(B.LeftFoot,lq);setWQ(B.RightFoot,rq)}
    const s=e.sp||[0,0,0],ax=tip(r.clone()),up=tip(UP.clone()),fx=tip(fw.clone());for(const b of[B.Spine,B.Spine1,B.Spine2]){turn(b,up,-s[1]/3);turn(b,ax,-s[0]/3);turn(b,fx,s[2]/3)}if(e.hd){turn(B.Head,ax,-e.hd[0]);turn(B.Head,up,-e.hd[1])}
    // hands are placed in the chest's own frame, so they follow when it bends
    const o=wp(B.Spine2,V());o.addScaledVector(up,.10);const lean=q3.setFromAxisAngle(ax,-s[0]*.85).clone(),at=v=>tip(W(v)).applyQuaternion(lean).add(o),dr=v=>tip(W(v)).applyQuaternion(lean).normalize();
    for(const[S,T,P,D,k]of[['Left',e.L,e.LP,e.LD,-1],['Right',e.R,e.RP,e.RD,1]]){const w=at(T),pole=dr([k*.9,T[1]>.15?-.25:-.9,T[1]>.15?-.35:-.35]);ik(B[S+'Arm'],B[S+'ForeArm'],B[S+'Hand'],w,pole);if(P||D){const d=D?dr(D):V().copy(w).sub(wp(B[S+'ForeArm'],t2)).normalize();setWQ(B[S+'Hand'],handQ(P?dr(P):dr([-k,0,.2]),d))}this.pose5(S,e.G)}}
  setGun(id,atts,camo){const k=id+(atts||[]).join()+(camo||'');if(this.wep===k)return;this.wep=k;if(this.gun)this.hold.remove(this.gun);this.gun=lodGun(id,atts,camo);this.gun.userData=(lods[id+(atts||[]).join()+(camo||'')]).userData;this.hold.add(this.gun)}
  show(v){this.group.visible=v;this.hold.visible=v}
  // s:{x,y,z,yaw,pitch,h,vx,vz,alive,sprint,reload,air}
  update(s,dt,light){
    if(light)this.lit(light);if(this.cape)this.cape.rotation.x=Math.min(.85,this.sm*.13)+Math.sin(performance.now()*.004)*.02;
    if(this.hot){if(!this.wasHot){this.wasHot=1;for(const m of this.mats)m.userData.e0=[m.emissive.clone(),m.emissiveIntensity]}for(const m of this.mats){m.emissive.setRGB(1,1,1);m.emissiveIntensity=7}}else if(this.wasHot){this.wasHot=0;for(const m of this.mats){m.emissive.copy(m.userData.e0[0]);m.emissiveIntensity=m.userData.e0[1]}}
    if(!s.alive){if(this.rag)this.stepRag(dt);return}
    if(this.rag){this.rag=null;for(const k in this.B)this.B[k].quaternion.copy(this.B[k].userData.r);this.B.Hips.position.copy(this.hipR);this.by=s.yaw}
    const B=this.B,k=1-Math.exp(-dt*11);const sp=Math.hypot(s.vx,s.vz);this.sm+=(sp-this.sm)*k;
    const crT=s.h===1?1:0,prT=s.h===2?1:0;this.cr+=(crT-this.cr)*(1-Math.exp(-dt*12));this.pr+=(prT-this.pr)*(1-Math.exp(-dt*9));this.spr+=((s.sprint?1:0)-this.spr)*k;
    const fx=-Math.sin(s.yaw),fz=-Math.cos(s.yaw);let ty=s.yaw,back=false;
    if(sp>.35){let my=Math.atan2(-s.vx,-s.vz),d=my-s.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));if(Math.abs(d)>1.85){back=true;d=Math.atan2(Math.sin(d+Math.PI),Math.cos(d+Math.PI))}ty=s.yaw+Math.max(-1.25,Math.min(1.25,d))}
    let dy=ty-this.by;dy=Math.atan2(Math.sin(dy),Math.cos(dy));this.by+=dy*(1-Math.exp(-dt*10));
    const wr=Math.max(0,Math.min(1,(this.sm-2.2)/2)),ww=Math.max(0,Math.min(1,this.sm/1.2))*(1-wr);this.run.setEffectiveWeight(wr);this.walk.setEffectiveWeight(ww);this.idle.setEffectiveWeight(Math.max(0,1-wr-ww));
    const dir=back?-1:1;this.run.timeScale=dir*Math.max(.6,this.sm/4.6);this.walk.timeScale=dir*Math.max(.5,this.sm/1.7);
    if(s.air){this.run.timeScale*=.25}
    this.mix.update(dt);
    const g=this.group;const pr=this.pr;g.position.set(s.x-fx*1.35*pr,s.y+.16*pr,s.z-fz*1.35*pr);const yaw=pr>.5?s.yaw:this.by;g.quaternion.setFromAxisAngle(UP,yaw+FACE);if(pr>.01){t1.set(-fz,0,fx);q1.setFromAxisAngle(t1,-1.5*pr);g.quaternion.premultiply(q1)}
    g.updateMatrixWorld(true);
    const right=t4.set(-fz,0,fx).clone(),fwd=new THREE.Vector3(fx,0,fz);
    if(this.cr>.01){ // keep the feet, sink the hips
      const lf=wp(B.LeftFoot,V()),rf=wp(B.RightFoot,V()),lq=B.LeftFoot.getWorldQuaternion(Q()),rq=B.RightFoot.getWorldQuaternion(Q());const bf=new THREE.Vector3(-Math.sin(this.by),0,-Math.cos(this.by));if(this.sm<.5){rf.addScaledVector(bf,-.26*this.cr);lf.addScaledVector(bf,.16*this.cr)}
      const h=wp(B.Hips,V());h.y-=.43*this.cr;B.Hips.parent.worldToLocal(h);B.Hips.position.copy(h);B.Hips.updateMatrix();B.Hips.updateWorldMatrix(false,true);turn(B.Hips,right,-.22*this.cr);
      const pole=bf.clone().addScaledVector(UP,.35);ik(B.LeftUpLeg,B.LeftLeg,B.LeftFoot,lf,pole);ik(B.RightUpLeg,B.RightLeg,B.RightFoot,rf,pole);setWQ(B.LeftFoot,lq);setWQ(B.RightFoot,rq)}
    let tw=s.yaw-(pr>.5?s.yaw:this.by);tw=Math.atan2(Math.sin(tw),Math.cos(tw));const pistol=this.gun&&this.gun.userData.pistol;const bl=pistol?0:-.42*(1-this.spr)*(1-pr);const lean=-s.pitch*.8*(1-pr)+(.10+.1*this.cr)*(1-pr)+this.spr*.14;
    for(const b of[B.Spine,B.Spine1,B.Spine2]){turn(b,UP,(tw+bl)/3);turn(b,right,-lean/3)}
    turn(B.Neck,UP,-bl*.6);turn(B.Head,UP,-bl*.4);turn(B.Head,right,-lean*-.35+pr*1.05-.0);
    // gun frame
    this.kick*=Math.exp(-dt*16);const H=this.hold,U=this.gun?this.gun.userData:{};
    const head=wp(B.Head,V());const pit=s.pitch*(1-this.spr*.6)-this.spr*.55-(s.reload?.35:0),yw=s.yaw+this.spr*.75;
    q1.setFromAxisAngle(UP,yw);q2.setFromAxisAngle(t1.set(1,0,0),pit);H.quaternion.copy(q1).multiply(q2);
    const af=new THREE.Vector3(0,0,-1).applyQuaternion(H.quaternion);
    if(pistol)H.position.copy(head).addScaledVector(UP,-.1).addScaledVector(af,.5-this.kick*.05).addScaledVector(right,.03);
    else H.position.copy(head).addScaledVector(UP,-.115-.16*this.spr-(s.ads?0:.035)).addScaledVector(right,.115-.03*this.spr).addScaledVector(af,-(U.butt||-.3)-.03-this.kick*.05+(this.spr*-.1));
    H.updateMatrixWorld(true);
    if(this.gun){const h=hands(this.gun,U,B);const pl=new THREE.Vector3().addScaledVector(UP,-1).addScaledVector(right,.55),pl2=new THREE.Vector3().addScaledVector(UP,-1).addScaledVector(right,-.45);
      if(s.reload){const p=Math.sin(Math.min(1,s.reload)*Math.PI);h.lT.addScaledVector(UP,-.22*p).addScaledVector(af,-.12*p)}
      // a gesture takes the left hand off the gun and holds it up where the other side can read it
      const gs=s.gest?gestPose(s.gest.k,s.gest.t):null;if(gs&&gs.w>0){const W=v=>new THREE.Vector3().addScaledVector(right,v[0]).addScaledVector(UP,v[1]).addScaledVector(fwd,-v[2]);const p=gs.p,T=head.clone().add(W([p[0]*1.7-.10,p[1]*1.25+.02,p[2]*1.12]));h.lT.lerp(T,gs.w);h.lQ.slerp(handQ(W(gs.P).normalize(),W(gs.D).normalize()),gs.w);pl2.lerp(new THREE.Vector3().addScaledVector(UP,-1).addScaledVector(right,-1.1),gs.w)}
      ik(B.RightArm,B.RightForeArm,B.RightHand,h.rT,pl);setWQ(B.RightHand,h.rQ);ik(B.LeftArm,B.LeftForeArm,B.LeftHand,h.lT,pl2);setWQ(B.LeftHand,h.lQ);
      if(!this.curled||this.curled<3){this.curled=(this.curled||0)+1}curl(B,'Right',.95,.4,.6);if(gs&&gs.w>.4)this.pose5('Left',gs.G);else curl(B,'Left',U.pistol?.95:.62,.3)}
  }
  muzzle(v){const U=this.gun.userData;return v.set(0,U.mzY,-U.muzzle-.03).applyMatrix4(this.gun.matrixWorld)}
  die(world,vel,imp,hitY){ // imp: impulse direction
    this.group.updateMatrixWorld(true);const B=this.B,names=['Hips','Spine2','Head','LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand','LeftUpLeg','LeftLeg','LeftFoot','RightUpLeg','RightLeg','RightFoot'];
    const P=names.map(n=>{const p=wp(B[n],V());const o=p.clone();const k=Math.exp(-Math.pow((p.y-hitY)*2.2,2));const v=vel.clone().multiplyScalar(.8).addScaledVector(imp,.6+k*2.4);v.y+=.5*k+Math.random()*.3;o.addScaledVector(v,-1/60);return{p,o,r:n==='Head'?.11:n==='Spine2'||n==='Hips'?.13:.06}});
    const L=[];const c=(a,b,s=1,min)=>L.push([a,b,P[a].p.distanceTo(P[b].p),s,min]);
    for(const[a,b]of[[0,1],[1,2],[1,3],[1,6],[3,6],[0,9],[0,12],[9,12],[3,4],[4,5],[6,7],[7,8],[9,10],[10,11],[12,13],[13,14],[3,9],[6,12],[3,12],[6,9],[2,3],[2,6]])c(a,b);
    for(const[a,b,m]of[[3,5,.18],[6,8,.18],[9,11,.4],[12,14,.4],[10,13,.12],[11,14,.12],[2,0,.45],[10,1,.42],[13,1,.42]])L.push([a,b,m,1,true]);
    this.rag={P,L,names,world,t:0,acc:0,basis:null};const h=this.hold;h.userData.v=vel.clone().multiplyScalar(.6).add(new THREE.Vector3((Math.random()-.5),1.2,(Math.random()-.5)));h.userData.w=(Math.random()-.5)*7;
    const R=this.rag;R.q0=this.torso(R).invert();R.hq=B.Hips.getWorldQuaternion(Q());R.sq=B.Spine2.getWorldQuaternion(Q());R.s0=B.Spine.getWorldQuaternion(Q())}
  torso(R){const P=R.P;const x=V().copy(P[3].p).sub(P[6].p).normalize(),y=V().copy(P[1].p).sub(P[0].p).normalize();x.addScaledVector(y,-x.dot(y)).normalize();const z=V().crossVectors(x,y);return new THREE.Quaternion().setFromRotationMatrix(mm.makeBasis(x,y,z))}
  stepRag(dt){const R=this.rag,W=R.world;R.t+=dt;if(R.t<3.2){R.acc=Math.min(.1,R.acc+dt);while(R.acc>=1/60){R.acc-=1/60;
      for(const q of R.P){const vx=(q.p.x-q.o.x)*.985,vy=(q.p.y-q.o.y)*.99,vz=(q.p.z-q.o.z)*.985;q.o.copy(q.p);q.p.x+=vx;q.p.y+=vy-9.8*1.5/3600;q.p.z+=vz}
      for(let it=0;it<5;it++){for(const[a,b,l,s,min]of R.L){const A=R.P[a].p,C=R.P[b].p;t1.copy(C).sub(A);const d=t1.length()||1e-4;if(min&&d>l)continue;t1.multiplyScalar((d-l)/d*.5*s);A.add(t1);C.sub(t1)}
        for(const q of R.P){const f=W.floorAt(q.p.x,q.p.z,q.o.y+.12,.02)+q.r;if(q.p.y<f){q.p.y=f;q.o.x+=(q.p.x-q.o.x)*.45;q.o.z+=(q.p.z-q.o.z)*.45;if(q.o.y<q.p.y-.02)q.o.y=q.p.y-.005}
          const b=W.overlap(q.p.x,q.p.y-.02,q.p.z,.05,.05);if(b&&b.y1>q.p.y+.03){q.p.x=q.o.x;q.p.z=q.o.z}}}}
      const B=this.B,P=R.P,dq=this.torso(R).multiply(R.q0);const h=P[0].p.clone();B.Hips.parent.worldToLocal(h);B.Hips.position.copy(h);B.Hips.updateMatrix();B.Hips.updateWorldMatrix(false,true);setWQ(B.Hips,dq.clone().multiply(R.hq));setWQ(B.Spine,dq.clone().multiply(R.s0));setWQ(B.Spine2,dq.clone().multiply(R.sq));
      aim(B.Neck,B.Head,P[2].p);for(const[a,b,i]of[['LeftArm','LeftForeArm',4],['LeftForeArm','LeftHand',5],['RightArm','RightForeArm',7],['RightForeArm','RightHand',8],['LeftUpLeg','LeftLeg',10],['LeftLeg','LeftFoot',11],['RightUpLeg','RightLeg',13],['RightLeg','RightFoot',14]])aim(B[a],B[b],P[i].p)}
    const H=this.hold,v=H.userData.v;if(v&&R.t<3){v.y-=14*dt;H.position.addScaledVector(v,dt);const f=W.floorAt(H.position.x,H.position.z,H.position.y+.25,.02)+.03;if(H.position.y<f){H.position.y=f;v.set(0,0,0);H.userData.w=0;const e=new THREE.Euler().setFromQuaternion(H.quaternion,'YXZ');e.x=0;e.z=1.5;H.quaternion.setFromEuler(e)}else{H.rotateX(H.userData.w*dt);H.rotateZ(H.userData.w*.6*dt)}}}
  dispose(){this.scene.remove(this.group);this.scene.remove(this.hold)}
}
// how far the back armour stands behind the upper spine, in the bone's centimetres
const BACKZ=17;
// the body without its helmet, for when something else goes on the head
const bareG=new Map();function bald(o){const g0=o.userData.g0;if(bareG.has(g0))return bareG.get(g0);const h=o.skeleton.bones.findIndex(b=>/Head$/.test(b.name)),e=o.skeleton.bones.findIndex(b=>/HeadTop_End$/.test(b.name)),J=g0.attributes.skinIndex,W=g0.attributes.skinWeight,ix=g0.index,out=[],K=['getX','getY','getZ','getW'];const on=i=>{let s=0;for(const k of K){const j=J[k](i);if(j===h||j===e)s+=W[k](i)}return s>.55};for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);if(!(on(a)&&on(b)&&on(c)))out.push(a,b,c)}const g=g0.clone();g.setIndex(out);bareG.set(g0,g);return g}
export let FACE=0;
export function calibrate(){const r=clone(gltf.scene);r.updateMatrixWorld(true);const b=bones(r);const a=wp(b.LeftFoot,V()),c=wp(b.LeftToeBase,V());FACE=c.z>a.z?Math.PI:0;return{FACE,head:wp(b.HeadTop_End,V()).y,l:wp(b.LeftArm,V()).x}}

// First-person arms: the same rig, trimmed to the arms, posed by IK onto the weapon.
export class Arms{
  constructor(parent,tint=0xffffff){this.root=clone(gltf.scene);this.B=bones(this.root);this.g=new THREE.Group();this.g.add(this.root);this.root.rotation.y=FACE;parent.add(this.g);this.mats=[];
    const keep=/^(Left|Right)(Arm|ForeArm|Hand)/;this.root.traverse(o=>{if(!o.isSkinnedMesh)return;o.frustumCulled=false;const sk=o.skeleton.bones.map(b=>keep.test(b.name.replace('mixamorig','').replace(':',''))),J=o.geometry.attributes.skinIndex,Wt=o.geometry.attributes.skinWeight,ix=o.geometry.index,out=[];
      const w=i=>{let s=0;for(let k=0;k<4;k++){const f=['getX','getY','getZ','getW'][k];if(sk[J[f](i)])s+=Wt[f](i)}return s};for(let i=0;i<ix.count;i+=3){const a=ix.getX(i),b=ix.getX(i+1),c=ix.getX(i+2);if(w(a)>.985&&w(b)>.985&&w(c)>.985)out.push(a,b,c)}
      const g=o.geometry.clone();g.setIndex(out);o.geometry=g;const m=o.material.clone();m.metalness=.03;m.roughness=.86;dye(m,2);m.emissive=new THREE.Color(0);m.emissiveMap=m.map;o.material=m;this.mats.push(m)});
    for(const k in this.B)this.B[k].userData.r=this.B[k].quaternion.clone();this.g.updateMatrixWorld(true);this.pr=this.B.RightArm.position.clone();this.pl=this.B.LeftArm.position.clone()}
  pose(gun,cam,o={}){const B=this.B,U=gun.userData;for(const n of['LeftArm','LeftForeArm','LeftHand','RightArm','RightForeArm','RightHand'])B[n].quaternion.copy(B[n].userData.r);this.g.updateMatrixWorld(true);
    let lo=null;if(o.left)lo={p:gun.localToWorld(new THREE.Vector3(...o.left)),k:o.lk??1};const h=hands(gun,U,B,.95,lo);if(o.leftWorld){h.lT.lerp(o.leftWorld,o.lwk);}
    const place=(arm,fore,hand,T,q,sh,pole)=>{const S=cam.localToWorld(new THREE.Vector3(...sh)),d=S.distanceTo(T);if(d>.44)S.lerp(T,1-.44/d);const p=S.clone();arm.parent.worldToLocal(p);arm.position.copy(p);arm.updateMatrix();arm.updateWorldMatrix(false,true);ik(arm,fore,hand,T,pole);setWQ(hand,q)};
    const W=(x,y,z)=>new THREE.Vector3(x,y,z).transformDirection(cam.matrixWorld);
    place(B.RightArm,B.RightForeArm,B.RightHand,h.rT,h.rQ,[.23,-.3,.12],W(.55,-1,.1));place(B.LeftArm,B.LeftForeArm,B.LeftHand,h.lT,h.lQ,[-.22,-.34,.02],W(-.6,-1,0));
    curl(B,'Right',.98,.45,.98-.35*(1-(o.trig||0)));curl(B,'Left',o.fist?o.fist:U.pistol?.95:U.vgrip?1.05:.66,U.pistol?1.35:.8)}
}
