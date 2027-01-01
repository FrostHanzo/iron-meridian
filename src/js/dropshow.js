// Opening a supply drop: the crate falls in, its latches blow, the lid swings open and light in the colour of the best item pours out.
import * as THREE from 'three';
const S=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)},seg=(t,a,b)=>S((t-a)/(b-a));
export const AT={land:.95,latch:[1.42,1.58,1.74],open:1.95,cards:2.35,first:2.95,gap:.95};
let D=null;
function build(env){
  const s=new THREE.Scene(),c=new THREE.PerspectiveCamera(34,1,.05,80),M=(col,r,m,x={})=>new THREE.MeshStandardMaterial({color:col,roughness:r,metalness:m,...x}),g=new THREE.Group();s.environment=env;s.fog=new THREE.Fog(0x050607,5.2,11.5);
  const body=M(0x3d4440,.5,.55),dark=M(0x16191a,.55,.6),edge=M(0x8b9290,.32,.9),warm=M(0xd9641c,.5,.3),glow=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}),box=(p,m,w,h,d,x,y,z,b=.012)=>{const sh=new THREE.Shape(),W=w/2-b,H=h/2-b;sh.moveTo(-W,-H);sh.lineTo(W,-H);sh.lineTo(W,H);sh.lineTo(-W,H);sh.closePath();const q=new THREE.Mesh(new THREE.ExtrudeGeometry(sh,{depth:Math.max(.001,d-2*b),bevelSize:b,bevelThickness:b,bevelSegments:2}).translate(0,0,-d/2+b),m);q.position.set(x,y,z);p.add(q);return q};
  // the tub: a floor and four walls, so there is an inside to look into
  box(g,dark,1.60,.08,1.0,0,.10,0);box(g,body,1.60,.58,.07,0,.42,.465);box(g,body,1.60,.58,.07,0,.42,-.465);box(g,body,.07,.58,.9,-.765,.42,0);box(g,body,.07,.58,.9,.765,.42,0);
  for(const x of[-.80,.80])for(const z of[-.5,.5]){box(g,edge,.11,.68,.11,x,.40,z);box(g,dark,.17,.08,.17,x,.04,z)}
  for(const x of[-.5,0,.5]){box(g,dark,.30,.36,.03,x,.42,.508);box(g,edge,.30,.018,.035,x,.60,.51,.004)}
  const strip=new THREE.MeshBasicMaterial({color:0xff7a22,toneMapped:false});for(const x of[-.5,0,.5])box(g,strip,.20,.022,.012,x,.30,.528,.003);
  box(g,warm,1.50,.035,.085,0,.69,.475,.006);
  const inner=new THREE.Mesh(new THREE.PlaneGeometry(1.44,.86).rotateX(-Math.PI/2),glow);inner.position.y=.17;g.add(inner);
  // two lid halves on hinges, each carrying half of the badge
  const lids=[-1,1].map(k=>{const p=new THREE.Group();p.position.set(k*.80,.73,0);const w=.80;box(p,body,w,.075,1.02,-k*w/2,.035,0);box(p,edge,w-.02,.03,.09,-k*w/2,.085,.40,.008);box(p,edge,w-.02,.03,.09,-k*w/2,.085,-.40,.008);box(p,dark,.50,.03,.56,-k*.42,.083,0,.008);box(p,warm,.035,.05,.86,-k*(w-.03),.085,0,.006);g.add(p);return p});
  const la=[-.52,0,.52].map(x=>{const p=new THREE.Group();p.position.set(x,.66,.52);box(p,edge,.10,.17,.05,0,0,.02,.008);box(p,warm,.06,.05,.03,0,-.03,.055,.006);g.add(p);return p});s.add(g);
  // ground, with a pool of light that fades into the dark
  const fc=document.createElement('canvas');fc.width=fc.height=512;const x=fc.getContext('2d'),gr=x.createRadialGradient(256,256,20,256,256,256);gr.addColorStop(0,'#5b5f60');gr.addColorStop(.5,'#22262a');gr.addColorStop(1,'#070809');x.fillStyle=gr;x.fillRect(0,0,512,512);x.globalCompositeOperation='overlay';for(let i=0;i<9000;i++){x.fillStyle=`rgba(${Math.random()<.5?'0,0,0':'255,255,255'},.10)`;x.fillRect(Math.random()*512,Math.random()*512,1+Math.random()*2,1+Math.random()*2)}x.globalCompositeOperation='multiply';x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=2;for(let i=0;i<=512;i+=64){x.beginPath();x.moveTo(i,0);x.lineTo(i,512);x.moveTo(0,i);x.lineTo(512,i);x.stroke()}
  const ft=new THREE.CanvasTexture(fc);ft.colorSpace=THREE.SRGBColorSpace;ft.anisotropy=8;const fl=new THREE.Mesh(new THREE.PlaneGeometry(18,18).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({map:ft,roughness:.55,metalness:.25,envMapIntensity:.25}));s.add(fl);
  const soft=(a,b)=>{const q=document.createElement('canvas');q.width=q.height=128;const y=q.getContext('2d'),r=y.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,a);r.addColorStop(1,b);y.fillStyle=r;y.fillRect(0,0,128,128);return new THREE.CanvasTexture(q)};
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(3.2,2.4).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:soft('rgba(0,0,0,.95)','rgba(0,0,0,0)'),transparent:true,depthWrite:false}));sh.position.y=.006;s.add(sh);
  // the light shaft: nested open cones that fade upward
  const sm=()=>new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color()},a:{value:0}},vertexShader:'varying float h;varying vec3 n,v;void main(){h=uv.y;n=normalize(normalMatrix*normal);vec4 p=modelViewMatrix*vec4(position,1.);v=-normalize(p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;uniform float a;varying float h;varying vec3 n,v;void main(){float e=pow(abs(dot(normalize(n),v)),1.6);gl_FragColor=vec4(c*e*pow(1.-h,1.7)*a,1.);}'});
  const shaft=[[.62,1.5,.34],[.40,.95,.5]].map(([a,b,k])=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(b,a,3.8,40,1,true),sm());m.scale.z=.62;m.position.y=.25+1.9;m.userData.k=k;s.add(m);return m});
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:soft('rgba(255,255,255,.9)','rgba(255,255,255,0)'),blending:THREE.AdditiveBlending,depthWrite:false,depthTest:false,transparent:true,fog:false,opacity:0}));halo.position.set(0,.75,0);s.add(halo);
  const N=150,pos=new Float32Array(N*3),P=[...Array(N)].map(()=>({x:0,y:-9,z:0,u:0,v:0,w:0,l:0})),pg=new THREE.BufferGeometry();pg.setAttribute('position',new THREE.BufferAttribute(pos,3));const dust=new THREE.Points(pg,new THREE.PointsMaterial({map:soft('rgba(190,186,176,.30)','rgba(190,186,176,0)'),size:1.0,transparent:true,depthWrite:false,opacity:0}));dust.frustumCulled=false;s.add(dust);
  const E=90,ep=new Float32Array(E*3),er=[...Array(E)].map(()=>[Math.random(),Math.random(),Math.random(),Math.random()]),eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(ep,3));const spark=new THREE.Points(eg,new THREE.PointsMaterial({map:soft('#fff','rgba(255,255,255,0)'),size:.055,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,opacity:0}));spark.frustumCulled=false;s.add(spark);
  const key=new THREE.SpotLight(0xfff0dc,70,14,.55,.7,1.6);key.position.set(2.6,5.2,3.4);key.target=g;const rim=new THREE.DirectionalLight(0x86b6ff,2.6);rim.position.set(-4,2.6,-4);const lamp=new THREE.PointLight(0xffffff,0,7,1.6);lamp.position.set(0,1.0,0);s.add(key,rim,lamp,new THREE.HemisphereLight(0xaab6c4,0x1a1512,.5));
  return{s,c,g,lids,la,glow,shaft,halo,dust,P,pos,spark,ep,er,lamp,sh,hitAt:-1}}
// t: seconds since the button, col: colour of the best item, still: no falling or shaking
export function drawDrop(ren,env,t,dt,col,still,aspect){
  const d=D||(D=build(env)),C=new THREE.Color(col);if(t<.1)d.hitAt=-1;
  const f=Math.min(1,Math.max(0,(t-.1)/(AT.land-.1))),y=still?0:11*(1-f*f),hit=t>=AT.land,sl=t-AT.land,b=hit&&!still?Math.abs(Math.sin(sl*15))*.055*Math.exp(-sl*9):0;
  d.g.position.y=y+b;d.g.rotation.set(still||hit?0:.10*(1-f),.32+(still||hit?0:.5*(1-f)),still||hit?0:-.08*(1-f));d.sh.material.opacity=Math.max(0,1-y/5);d.sh.rotation.y=.32;
  d.la.forEach((q,i)=>{const k=seg(t,AT.latch[i],AT.latch[i]+.07);q.rotation.x=k*1.15;q.position.z=.52+k*.04});
  const o=seg(t,AT.open,AT.open+.55),crack=seg(t,AT.latch[2]+.05,AT.open),shiver=!still&&t>AT.latch[0]&&t<AT.open?Math.sin(t*90)*.004:0;d.lids[0].rotation.z=crack*.05+o*1.95;d.lids[1].rotation.z=-crack*.05-o*1.95;d.g.position.x=shiver;
  const L=crack*.35+o*.65,pu=1+Math.sin(t*2.6)*.06,fl=Math.exp(-Math.max(0,t-AT.open-.2)*2.4)*seg(t,AT.open,AT.open+.2);d.glow.color.copy(C).multiplyScalar(.05+L*1.9);for(const q of d.shaft){q.material.uniforms.c.value.copy(C);q.material.uniforms.a.value=q.userData.k*o*pu*(1+fl*1.6)}d.lamp.color.copy(C);d.lamp.intensity=(L*9+fl*26)*pu;d.halo.material.color.copy(C);d.halo.material.opacity=Math.min(1,L*.32+fl*.5);d.halo.scale.setScalar(2.2+fl*3.2);
  // dust kicked up by the landing
  if(hit&&d.hitAt<0){d.hitAt=t;if(!still)d.P.forEach((p,i)=>{const a=i/d.P.length*6.283*7,r=.7+Math.random()*.4,v=1.4+Math.random()*3.2;Object.assign(p,{x:Math.cos(a)*r,y:.05+Math.random()*.15,z:Math.sin(a)*r*.7,u:Math.cos(a)*v,v:.25+Math.random()*.9,w:Math.sin(a)*v})})}
  if(hit)d.P.forEach((p,i)=>{const k=Math.exp(-dt*3);p.u*=k;p.w*=k;p.v*=Math.exp(-dt*1.6);p.x+=p.u*dt;p.y+=p.v*dt;p.z+=p.w*dt;d.pos[i*3]=p.x;d.pos[i*3+1]=p.y;d.pos[i*3+2]=p.z});else d.P.forEach((p,i)=>{d.pos[i*3+1]=-9});d.dust.geometry.attributes.position.needsUpdate=true;d.dust.material.opacity=hit&&!still?.62*Math.exp(-sl*1.1):0;
  d.er.forEach((r,i)=>{const h=(t*(.22+r[2]*.35)+r[3])%1,a=r[0]*6.283+t*.25,q=(.12+r[1]*.5)*(1+h*.9);d.ep[i*3]=Math.cos(a)*q;d.ep[i*3+1]=.3+h*3.2;d.ep[i*3+2]=Math.sin(a)*q*.6});d.spark.geometry.attributes.position.needsUpdate=true;d.spark.material.color.copy(C);d.spark.material.opacity=o*.85;
  // camera: starts close to the crate, then drops back and looks higher to leave room for the cards
  const k=seg(t,AT.open,AT.cards+.5),sk=hit&&!still?Math.exp(-sl*6)*.07:0,nar=Math.max(1,1.25/aspect);d.c.aspect=aspect;d.s.fog.near=5.2*nar;d.s.fog.far=11.5*nar;d.c.position.set(Math.sin(t*71)*sk,1.75+k*.35+Math.cos(t*83)*sk,(4.6+k*1.3)*nar);d.c.lookAt(0,.62+k*.98,0);d.c.updateProjectionMatrix();
  ren.autoClear=false;ren.clearDepth();ren.render(d.s,d.c)}
