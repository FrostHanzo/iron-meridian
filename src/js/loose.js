// Loose things lying about: cones, buckets, cans, boxes, balls and bottles. They roll when you walk into them, jump when
// they are shot and fly when something goes off. Only for looks: nothing hides behind them and they are not sent online.
import * as THREE from 'three';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),M=(c,r=.7,m=0)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,vertexColors:true});
const tint=(g,f)=>{g=g.index?g.toNonIndexed():g;const p=g.attributes.position,c=new Float32Array(p.count*3),k=new THREE.Color();for(let i=0;i<p.count;i++){k.set(f(p.getX(i),p.getY(i),p.getZ(i)));k.toArray(c,i*3)}g.setAttribute('color',new THREE.BufferAttribute(c,3));return g};
const join=L=>{const g=new THREE.BufferGeometry();for(const k of['position','normal','color']){const a=L.map(q=>q.attributes[k].array),o=new Float32Array(a.reduce((n,q)=>n+q.length,0));let i=0;for(const q of a){o.set(q,i);i+=q.length}g.setAttribute(k,new THREE.BufferAttribute(o,3))}return g};
const lathe=(p,n=16)=>new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(...q)),n);
// r: how far the middle sits off the ground when upright, l: the same when it lies down (null: it only ever lies flat), m: weight, b: bounce
let KINDS=null;const kinds=()=>KINDS||(KINDS={
  cone:{r:.24,l:.15,m:1,b:.3,g:join([tint(lathe([[.17,-.21],[.045,.25],[.03,.25]]),(x,y)=>y>-.02&&y<.12?0xf0eee6:0xe8581c),tint(new THREE.BoxGeometry(.42,.035,.42).translate(0,-.222,0),()=>0xd84c18)]),mt:M(0xffffff,.75)},
  bucket:{r:.16,l:.14,m:1.1,b:.25,g:join([tint(lathe([[0,-.155],[.11,-.155],[.15,.15],[.158,.155],[.14,.15],[.1,-.14],[0,-.14]]),()=>0x9aa2a6)]),mt:M(0xffffff,.45,.6)},
  can:{r:.06,l:.034,m:.3,b:.4,g:tint(lathe([[0,-.06],[.03,-.06],[.033,-.05],[.033,.05],[.027,.06],[0,.058]],12),(x,y)=>Math.abs(y)>.049?0xc8ccd0:y>-.012&&y<.012?0xf0ece0:0xb8281c),mt:M(0xffffff,.35,.5)},
  box:{r:.15,l:.15,m:.8,b:.12,sq:1,g:join([tint(new THREE.BoxGeometry(.4,.3,.34),(x,y,z)=>0xb08a5a),tint(new THREE.BoxGeometry(.404,.302,.05),()=>0xcdb48a)]),mt:M(0xffffff,.95)},
  ball:{r:.11,l:.11,m:.45,b:.68,rd:1,g:tint(new THREE.IcosahedronGeometry(.11,3),(x,y,z)=>{const a=[[0,1,0],[.89,.45,0],[.28,.45,.85],[-.72,.45,.53],[-.72,.45,-.53],[.28,.45,-.85]];let m=0;for(const q of a)m=Math.max(m,Math.abs(x*q[0]+y*q[1]+z*q[2])/.11);return m>.935?0x1c1e20:0xf2f0ea}),mt:M(0xffffff,.55)},
  bottle:{r:.13,l:.036,m:.35,b:.3,g:tint(lathe([[0,-.13],[.033,-.13],[.036,-.12],[.036,.03],[.013,.075],[.013,.125],[0,.127]],12),()=>0x2c5a34),mt:M(0xffffff,.15,.1)},
  tin:{r:.1,l:.085,m:.9,b:.25,g:tint(lathe([[0,-.1],[.085,-.1],[.088,-.095],[.085,-.085],[.085,.085],[.088,.095],[.08,.1],[0,.095]]),(x,y)=>y>-.07&&y<.06?0x3c6a8a:0xb4b8ba),mt:M(0xffffff,.4,.45)}});
const SETS={city:['cone','can','box','bottle','bucket','ball','tin'],wild:['bucket','can','box','bottle','tin'],snow:['bucket','box','tin','cone','can'],ship:['bucket','tin','can','box','cone'],lab:['box','tin','can','cone']};
let L=[],W=null,G=null,play=null;const q=new THREE.Quaternion(),ax=V(),up=V(0,1,0),t=V();
export const list=()=>L;
export function clear(){if(G){G.removeFromParent();for(const m of G.children)m.dispose&&m.dispose()}G=null;L=[];W=null}
export function fill(world,scene,snd){clear();W=world;play=snd;const th=W.def.theme;const set=SETS[th.space?'lab':th.snow?'snow':W.def.own?'ship':['hills','jungle','mesa','dunes'].includes(th.back)?'wild':'city'],K=kinds();let s=77;for(const c of W.def.id)s=(s*31+c.charCodeAt(0))%2147483647;const R=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<9;i++)R();
  const N=W.nav.mainList.filter(n=>n.h<.3&&n.h>-.3);if(!N.length)return;
  for(let i=0;i<220&&L.length<30;i++){const n=N[R()*N.length|0],a=R()*6.283;
    // against something, the way litter collects
    const h=W.ray(n.x,n.y+.4,n.z,Math.sin(a),0,Math.cos(a),6);if(!h||h.t<.5)continue;const d=Math.max(0,h.t-.34-R()*.5),x=n.x+Math.sin(a)*d,z=n.z+Math.cos(a)*d,y=W.floorAt(x,z,n.y+.6);if(Math.abs(y-n.y)>.3||W.overlap(x,y+.06,z,.2,.3)||W.inWet(x,z)||L.some(o=>Math.hypot(o.p.x-x,o.p.z-z)<2.4)||W.spawns.some(o=>Math.hypot(o.x-x,o.z-z)<1))continue;
    const k=set[R()*set.length|0],m=k==='can'||k==='bottle'?1+(R()*3|0):1;for(let j=0;j<m;j++){const X=x+(j?(R()-.5)*.5:0),Z=z+(j?(R()-.5)*.5:0);if(j&&W.overlap(X,y+.06,Z,.06,.2))continue;put(k,X,y,Z,R()*6.283,R()<.3)}}
  G=new THREE.Group();scene.add(G);for(const k in K){const l=L.filter(o=>o.k===k);if(!l.length)continue;const m=new THREE.InstancedMesh(K[k].g,K[k].mt,l.length);m.castShadow=true;m.receiveShadow=true;m.frustumCulled=false;l.forEach((o,i)=>{o.m=m;o.i=i;show(o)});G.add(m)}}
function put(k,x,y,z,yaw,lie){const o={k,K:KINDS[k],p:V(x,y,z),v:V(),w:V(),q:new THREE.Quaternion().setFromAxisAngle(up,yaw),sl:1,t:0};if(lie&&!o.K.rd&&!o.K.sq)o.q.multiply(q.setFromAxisAngle(ax.set(1,0,0),Math.PI/2));o.p.y+=half(o);L.push(o)}
const mx=new THREE.Matrix4(),one=V(1,1,1);const show=o=>{mx.compose(o.p,o.q,one);o.m.setMatrixAt(o.i,mx);o.m.instanceMatrix.needsUpdate=true};
// how high the middle is above whatever it is touching, for the way it is turned
function half(o){const K=o.K;if(K.rd)return K.r;if(K.sq){let h=0;for(let i=0;i<3;i++)h+=Math.abs(t.set(i===0,i===1,i===2).applyQuaternion(o.q).y)*[.2,.15,.17][i];return h}const c=Math.abs(t.set(0,1,0).applyQuaternion(o.q).y);return K.l+(K.r-K.l)*c}
const wake=o=>{o.sl=0;o.t=0};
export function push(o,x,y,z,sp){wake(o);o.v.x+=x;o.v.y+=y;o.v.z+=z;ax.set(z,0,-x).normalize();o.w.addScaledVector(ax,sp).add(t.set((Math.random()-.5)*sp,(Math.random()-.5)*sp,(Math.random()-.5)*sp))}
export function shot(o0,d,max){for(const o of L){t.copy(o.p).sub(o0);const k=t.dot(d);if(k<0||k>max+.1)continue;const r=o.K.r*.85+.03;if(t.addScaledVector(d,-k).lengthSq()>r*r)continue;const f=3.1/o.K.m;push(o,d.x*f,1.6+Math.random()*1.4,d.z*f,14);play&&play('step',.5,o.p,7,o.K.mt.metalness>.3?2.2:1.3);return o}return null}
export function blast(p,rad){for(const o of L){const d=o.p.distanceTo(p);if(d>rad*1.25)continue;const f=(1-d/(rad*1.3))*11/Math.sqrt(o.K.m+.3);t.copy(o.p).sub(p).setY(0).normalize();push(o,t.x*f,2.5+f*.55,t.z*f,16)}}
export function tick(dt,men){if(!W)return;dt=Math.min(dt,.034);for(const o of L){const K=o.K;
  for(const a of men){if(!a.alive)continue;const dx=o.p.x-a.pos.x,dz=o.p.z-a.pos.z,dy=o.p.y-a.pos.y;if(dy<-.15||dy>1||dx>.7||dx<-.7||dz>.7||dz<-.7)continue;const l=Math.hypot(dx,dz)||.01,R=a.r+K.l*.9;if(l>=R)continue;const s=Math.hypot(a.vel.x,a.vel.z);if(s<.25&&o.sl)continue;const n=(dx*a.vel.x+dz*a.vel.z)/l,f=Math.max(.5,n*(K.rd?1.45:1.05));const c=(o.v.x*dx+o.v.z*dz)/l;if(c<f){const quiet=o.sl===0&&o.hush>0;push(o,dx/l*(f-c),K.rd?s*.16:s*.10,dz/l*(f-c),K.rd?0:3+s*.9);if(!quiet&&s>1.5){o.hush=.35;play&&play('step',.35,o.p,5,K.mt.metalness>.3?2:1.2)}}}
  if(o.hush>0)o.hush-=dt;if(o.sl)continue;
  o.v.y-=20*dt;const r=Math.min(.1,K.l);
  for(const x of['x','z']){const n=o.p[x]+o.v[x]*dt,X=x==='x'?n:o.p.x,Z=x==='z'?n:o.p.z;if(W.overlap(X,o.p.y-r*.5,Z,r,r)){o.v[x]*=-K.b;o.w.multiplyScalar(.6)}else o.p[x]=n}
  const vy=o.v.y;o.p.y+=vy*dt;const h=half(o),f=W.floorAt(o.p.x,o.p.z,o.p.y-Math.min(0,vy*dt)+.05);let on=0;
  if(o.p.y<f+h){o.p.y=f+h;on=1;if(vy<-1.3){o.v.y=-vy*K.b;o.w.multiplyScalar(.7);if(vy<-2.5&&play)play('step',Math.min(.4,-vy*.06),o.p,5,K.mt.metalness>.3?2:1.1)}else o.v.y=0;const g=Math.exp(-dt*(K.rd?.55:K.sq?7:3));o.v.x*=g;o.v.z*=g;
    if(W.H){const a=W.H(o.p.x-.2,o.p.z)-W.H(o.p.x+.2,o.p.z),b=W.H(o.p.x,o.p.z-.2)-W.H(o.p.x,o.p.z+.2);if(K.rd&&Math.abs(a)+Math.abs(b)<4){o.v.x+=a*18*dt;o.v.z+=b*18*dt}}}
  if(o.p.y<-45||f<-50&&o.p.y<-25){o.sl=1;o.p.y=-80;show(o);continue}
  // on the ground it rolls with its speed and comes to rest the way such a thing would
  if(on&&K.rd){const s=Math.hypot(o.v.x,o.v.z);o.w.set(o.v.z/K.r,0,-o.v.x/K.r);if(s<.06)o.v.x=o.v.z=0}
  else if(on){o.w.multiplyScalar(Math.exp(-dt*7));t.set(0,1,0).applyQuaternion(o.q);const c=t.y,want=Math.abs(c)>.86?Math.sign(c):0;
    if(K.sq){let b=0,X=0;for(let i=0;i<3;i++){const y=t.set(i===0,i===1,i===2).applyQuaternion(o.q).y;if(Math.abs(y)>Math.abs(b)){b=y;X=i}}t.set(X===0,X===1,X===2).applyQuaternion(o.q).multiplyScalar(Math.sign(b));const a=Math.acos(Math.min(1,t.y));if(a>.01){ax.crossVectors(t,up).normalize();q.setFromAxisAngle(ax,Math.min(a,dt*7));o.q.premultiply(q)}}
    else{const a=Math.asin(Math.max(-1,Math.min(1,c))),b=want?want*Math.PI/2:0,e=b-a;if(Math.abs(e)>.01){ax.set(t.x,0,t.z);if(ax.lengthSq()<1e-6)ax.set(1,0,0);ax.normalize();q.setFromAxisAngle(V(-ax.z,0,ax.x),Math.max(-dt*7,Math.min(dt*7,e)));o.q.premultiply(q)}}}
  const w=o.w.length();if(w>.05){q.setFromAxisAngle(ax.copy(o.w).divideScalar(w),Math.min(w,40)*dt);o.q.premultiply(q).normalize()}
  if(on&&Math.hypot(o.v.x,o.v.z)<.05&&w<.4){o.t+=dt;if(o.t>.5){o.sl=1;o.v.set(0,0,0);o.w.set(0,0,0)}}else o.t=0;show(o)}}
