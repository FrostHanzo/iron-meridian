// Rigged soldier: mocap legs, procedural aim, two-bone IK on both hands, crouch/prone, verlet ragdoll.
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {buildGun,GUNS} from './guns.js';
import {openW,headPart,backPart,FITS,gestPose,EMOTE} from './outfit.js';
const V=()=>new THREE.Vector3(),Q=()=>new THREE.Quaternion();
const t1=V(),t2=V(),t3=V(),t4=V(),t5=V(),t6=V(),q1=Q(),q2=Q(),q3=Q(),UP=new THREE.Vector3(0,1,0),mm=new THREE.Matrix4();
let gltf;
// each texel says what it is made of (cloth, webbing, glove or metal); cloth and webbing take the team's colours
// team 0 field tan and olive, team 1 charcoal with a rust cast, 2 arms, 3 infected
const DYE=[[[.215,.180,.118],[.088,.080,.052]],[[.108,.108,.114],[.062,.054,.050]],[[.095,.09,.066],[.022,.022,.021]],[[.17,.185,.11],[.085,.04,.03]]];
const TEX={};
const HEADER=`uniform vec3 kA,kB,rimC,kG;uniform float kM,kZ;uniform vec3 kT;uniform sampler2D kMask;float sRo,sMe,sSk,sEye;
float hsh(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
vec3 kit(vec3 c,vec2 uv,float ao){vec3 m=texture2D(kMask,uv).rgb;float body=step(uv.x,.6667);float l=sqrt(max(c.r,0.))*1.62;
#ifdef NEAR
  {vec2 q=uv*vec2(3072.,2048.)*1.9;float k=step(.5,fract((floor(q.x*.5)+floor(q.y*.5))*.5));float w=mix(abs(sin(q.x*1.5708)),abs(sin(q.y*1.5708)),k),n=hsh(floor(q*.5));l=mix(.80,l,.62)*(.80+.26*w+.10*(n-.5));}
#endif

  float gl=body*clamp(m.b*2.,0.,1.),w=max(0.,1.-m.r-m.g-gl);sMe=(1.-body)*smoothstep(.5,.9,m.b);
  if(uv.x>.6667&&uv.y<.29)c*=kT;
  vec3 o=c*w+kA*l*l*1.35*m.r+kB*l*l*1.45*m.g+kG*l*l*1.1*gl;
  vec2 h=vec2(uv.x*3.-2.,uv.y*2048./896.);sSk=0.;sEye=0.;
  if(h.x>0.&&h.y<1.){float face=step(h.y,.66);float eye=step(h.x,.355)*step(.84,h.y)*step(.14,h.x);sSk=max(face,eye);
    float q=smoothstep(.155,.135,abs(h.x-.5))*smoothstep(.052,.036,abs(h.y-.282));
    float k=kM*face*(1.-q);if(k>.001){float kn=.72+.28*sin(h.x*900.)*sin(h.y*820.);o=mix(o,(kB*.55+.012)*kn,k);sSk*=1.-k;}
    if(kZ>.5){float g=dot(c,vec3(.3,.59,.11));vec3 z=mix(vec3(g),c,.25)*vec3(.62,.95,.55)*1.1;z=mix(z,vec3(.10,.012,.01),smoothstep(.55,.8,hsh(floor(h*38.))*.55+hsh(floor(h*9.))*.45)*.55*face);o=mix(o,z,sSk);float d=length((h-vec2(.262,.925))*vec2(1.,1.14));sEye=eye*smoothstep(.055,.03,d);}}
  return o*mix(.30,1.,ao);}\n`;
export const KIT=TEX;export const TEAMC=DYE;export function dye(m,k,near){const u={kA:{value:new THREE.Color(...DYE[k][0])},kB:{value:new THREE.Color(...DYE[k][1])},kG:{value:new THREE.Color(.05,.05,.048)},kM:{value:k===1?1:0},kZ:{value:k===3?1:0},kT:{value:new THREE.Color(1,1,1)},kMask:{value:TEX[k===1?'Bm':'Am']},rimC:{value:k===3?new THREE.Color(.10,.20,.03):new THREE.Color(k===1?.10:.07,k===1?.07:.085,k===1?.06:.09)}};m.color.set(0xffffff);m.userData.dye=u;m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\n'+HEADER)
  .replace('#include <map_fragment>','#include <map_fragment>\ndiffuseColor.rgb=kit(diffuseColor.rgb,vMapUv,vColor.r);').replace('#include <color_fragment>','')
  .replace('#include <roughnessmap_fragment>','vec3 nrT=texture2D(normalMap,vNormalMapUv).xyz;float roughnessFactor=clamp(nrT.z,.16,1.);').replace('#include <metalnessmap_fragment>','float metalnessFactor=sMe*.9;')
  .replace('#include <normal_fragment_maps>','{vec3 mapN=vec3(nrT.xy*2.-1.,0.);mapN.xy*=normalScale;mapN.z=sqrt(max(.05,1.-dot(mapN.xy,mapN.xy)));normal=normalize(tbn*mapN);}')
  .replace('#include <emissivemap_fragment>','totalEmissiveRadiance*=diffuseColor.rgb*vColor.r;totalEmissiveRadiance+=vec3(1.5,1.9,.15)*sEye;')
  // skin lets a little light round its edge
  .replace('#include <opaque_fragment>','{float f=1.-clamp(dot(normalize(normal),normalize(vViewPosition)),0.,1.);outgoingLight+=rimC*pow(f,3.)*(totalEmissiveRadiance*6.+.10)*vColor.r;outgoingLight+=diffuseColor.rgb*vec3(.55,.16,.08)*sSk*f*f*.5*(reflectedLight.directDiffuse+reflectedLight.indirectDiffuse);}\n#include <opaque_fragment>')};m.defines={...m.defines,...(near?{NEAR:1}:{})};m.customProgramCacheKey=()=>near?'kitn':'kit'}
const bytes=t=>{const b=atob(t),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);return u};
export async function loadSoldier(){const D=(await import('./soldier-data.js')).default,L=new GLTFLoader();
  const pic=(k,srgb)=>new Promise((s,e)=>{const i=new Image();i.onload=()=>{const t=new THREE.Texture(i);t.flipY=false;t.anisotropy=8;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;TEX[k]=t;s()};i.onerror=()=>e(new Error('soldier picture '+k));i.src='data:image/webp;base64,'+D[k]});
  const[g]=await Promise.all([new Promise((s,e)=>L.parse(bytes(D.glb).buffer,'',s,e)),...['Ac','Bc'].map(k=>pic(k,1)),...['An','Am','Bn','Bm'].map(k=>pic(k))]);gltf=g;
  // index ranges: everything, bare headed, and a lighter set for soldiers far away
  g.scene.traverse(o=>{if(!o.isSkinnedMesh)return;const U=o.userData,I=o.geometry.index.array,a=U.body+U.exo,b=a+U.tiny,h=b+U.hat,mk=(...R)=>{const q=o.geometry.clone();for(const k in o.geometry.attributes)q.setAttribute(k,o.geometry.attributes[k]);q.setIndex(new THREE.BufferAttribute(I.constructor.from(R.flatMap(([s,e])=>Array.from(I.subarray(s,e)))),1));return q};
    const F=D.far[o.name.slice(-1)],W=new Uint16Array(bytes(F.i).buffer),far=n=>{const q=mk([0,0]);q.setIndex(new THREE.BufferAttribute(W.subarray(0,n),1));return q};
    GEO[o.name]={full:o.geometry,mask:mk([0,h]),bare:mk([0,b]),fullFar:far(W.length),maskFar:far(W.length),bareFar:far(F.n)}});return gltf}
const GEO={},SKIN=[[1,1,1],[1.5,1.47,1.42],[.68,.66,.66],[1.25,1.2,1.12]];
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
  const rF=W(-.12,.02,-1).normalize(),rP=W(-1,.08,.12).normalize();const rc=L(.012,-.036,.018);const rT=rc.clone().addScaledVector(rF,-.066).addScaledVector(rP,-.021);
  let lF,lP,lc;if(U.pistol){lF=W(.55,.12,-.8).normalize();lP=W(.8,.25,.5).normalize();lc=L(-.02,-.07,-.004)}else if(U.vgrip){lF=W(.35,.15,-.95).normalize();lP=W(1,.1,.3).normalize();lc=L(-.012,U.foreY-.036,-U.foreA+.01)}else{lF=W(.62,.34,-.72).normalize();lP=W(-.18,.95,.2).normalize();lc=L(-.004,U.foreY-.004,-U.foreA)}
  const lT=lc.clone().addScaledVector(lF,-.07).addScaledVector(lP,U.pistol?-.026:-.022);
  if(leftOverride){lT.lerp(leftOverride.p,leftOverride.k)}
  return{rT,rQ:handQ(rP,rF),lT,lQ:handQ(lP,lF)}}

const lods={};export const lodGun=(id,atts,camo)=>{const k=id+(atts||[]).join()+(camo||'');return(lods[k]||(lods[k]=buildGun(id,atts||[],camo||'none',true))).clone()};

export class SoldierView{
  constructor(scene,tint,shared){
    this.root=clone(gltf.scene);this.B=bones(this.root);this.group=new THREE.Group();this.group.add(this.root);scene.add(this.group);
    this.mats=[];const team=tint===1?'B':'A',drop=[];if(tint===3)this.hat='bare';this.root.traverse(o=>{if(!o.isMesh)return;if(o.name!=='soldier'+team){drop.push(o);return}o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;const m=new THREE.MeshStandardMaterial({map:TEX[team+'c'],normalMap:TEX[team+'n'],vertexColors:true});m.normalScale.set(1,-1);dye(m,tint);m.emissive=new THREE.Color(0);o.material=m;this.mats.push(m);this.body=o;this.geo=GEO[o.name]});for(const o of drop)o.parent.remove(o);this.lod();
    this.tone(Math.random()*4|0);
    for(const k in this.B)this.B[k].userData.r=this.B[k].quaternion.clone();this.hipR=this.B.Hips.position.clone();
    this.mix=new THREE.AnimationMixer(this.root);const A=n=>{const a=this.mix.clipAction(gltf.animations.find(c=>c.name===n));a.play();a.setEffectiveWeight(0);return a};this.idle=A('Idle');this.walk=A('Walk');this.run=A('Run');this.idle.setEffectiveWeight(1);
    this.by=0;this.sm=0;this.cr=0;this.pr=0;this.rag=null;this.hold=new THREE.Group();scene.add(this.hold);this.wep='';this.light=0;this.kick=0;this.spr=0;this.flash=new THREE.Vector3();this.scene=scene;
    this.idle.time=Math.random()*2}
  // dress the soldier: a new head replaces the moulded helmet, the rest hangs on the bones
  wear(c){if(this.fit===c)return;this.fit=c;const w=openW(c),B=this.B;for(const g of this.extra||[]){g.parent&&g.parent.remove(g);g.traverse(o=>{const i=o.isMesh?this.mats.indexOf(o.material):-1;if(i>=0)this.mats.splice(i,1)})}this.extra=[];
    this.hat=w.head!=='std'?'bare':w.face!=='none'?'mask':'full';this.lod();
    const own=g=>{const S=new Map();g.traverse(o=>{if(!o.isMesh)return;o.receiveShadow=true;let m=S.get(o.material);if(!m){m=o.material.clone();S.set(o.material,m);this.mats.push(m)}o.material=m})};
    if(w.head!=='std'||w.face!=='none'){const g=headPart(w.head,w.face);own(g);B.Head.add(g);this.extra.push(g)}if(w.back!=='none'){const g=backPart(w.back,BACKZ);own(g);B.Spine2.add(g);this.extra.push(g);this.cape=g.getObjectByName('cape')||null}else this.cape=null;
    for(const m of this.mats){const u=m.userData.dye;if(!u)continue;if(!u.d0)u.d0={a:u.kA.value.clone(),b:u.kB.value.clone(),r:u.rimC.value.clone()};const f=FITS[w.fit];if(f){u.kA.value.setRGB(...f[0]);u.kB.value.setRGB(...f[1]);u.rimC.value.setRGB(...f[2])}else{u.kA.value.copy(u.d0.a);u.kB.value.copy(u.d0.b);u.rimC.value.copy(u.d0.r)}}}
  // four complexions, so a squad is not the same man six times
  tone(i){const T=SKIN[i%SKIN.length];for(const m of this.mats)if(m.userData.dye)m.userData.dye.kT.value.setRGB(...T)}
  lod(){const k=(this.hat||'full')+(this.far?'Far':'');if(this.gk!==k){this.gk=k;this.body.geometry=this.geo[k]}}
  lit(light){for(const m of this.mats){m.envMapIntensity=light.a;if(m.userData.dye){m.emissive.setRGB(light.r,light.g,light.b).multiply(m.color);m.emissiveIntensity=.95}}}
  pose5(side,G){for(const[i,f]of['Index','Middle','Ring','Pinky'].entries())for(let j=0;j<3;j++){const b=this.B[side+'Hand'+f+(j+1)];if(b)b.quaternion.copy(b.userData.r).multiply(q1.setFromAxisAngle(hx.set(0,0,1),G.f[i][j]))}for(let i=1;i<=2;i++){const b=this.B[side+'HandThumb'+i];if(b)b.quaternion.copy(b.userData.r).multiply(q1.setFromAxisAngle(hx.set(0,0,1),Math.max(0,G.t[0])*(G.f[1][0]>1?2.3:1.1)))}}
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
    if(pr>.01)for(const n of['LeftUpLeg','LeftLeg','RightUpLeg','RightLeg']){const b=B[n];b.quaternion.slerp(b.userData.r,pr*(this.sm>.3?.55:.9))}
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
      if(!this.curled||this.curled<3){this.curled=(this.curled||0)+1}curl(B,'Right',.95,.4,.6);if(gs&&gs.w>.4)this.pose5('Left',gs.G);else curl(B,'Left',U.pistol?.95:U.vgrip?1:.92,.55)}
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
export let FACE=0;
export function calibrate(){const r=clone(gltf.scene);r.updateMatrixWorld(true);const b=bones(r);const a=wp(b.LeftFoot,V()),c=wp(b.LeftToeBase,V());FACE=c.z>a.z?Math.PI:0;return{FACE,head:wp(b.HeadTop_End,V()).y,l:wp(b.LeftArm,V()).x}}

