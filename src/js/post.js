// The finishing pass: glow, film curve, colour grade, vignette, grain, and soft edges while aiming.
import * as THREE from 'three';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk=(fs,un)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false});
export class Post{
  constructor(ren){this.ren=ren;this.ok=!!ren.extensions.get('EXT_color_buffer_float')||!!ren.extensions.get('EXT_color_buffer_half_float');this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new THREE.Scene();this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);this.w=this.h=0;this.smp=-1;
    const t=()=>({value:null});
    this.down=mk('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2)c+=min(texture2D(t,u+p*vec2(x,y)).rgb,vec3(12.));gl_FragColor=vec4(c*.25,1.);}',{t:t(),p:{value:new THREE.Vector2()}});
    this.blur=mk('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.2270;c+=(texture2D(t,u+p*1.3846).rgb+texture2D(t,u-p*1.3846).rgb)*.3162;c+=(texture2D(t,u+p*3.2308).rgb+texture2D(t,u-p*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:t(),p:{value:new THREE.Vector2()}});
    this.fin=mk(`varying vec2 u;uniform sampler2D t,b0,b1,b2;uniform vec2 p;uniform float ex,ads,tm,asp,hurt,sat,con;uniform vec3 lo,hi,su,suc;
      vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return a/b;}
      vec3 aces(vec3 c){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c*=ex/.6;return clamp(O*rrt(I*c),0.,1.);}
      float hs(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=u-.5;float r=length(d*vec2(asp,1.))*1.15;vec3 c=texture2D(t,u).rgb;
        vec3 n=texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb;vec3 s=c-n*.25;c=max(c+clamp(s*.30,-.08,.08),0.); // a touch of sharpening
        vec3 g0=texture2D(b0,u).rgb,g1=texture2D(b1,u).rgb,g2=texture2D(b2,u).rgb;
        c=mix(c,g0,ads*smoothstep(.36,.95,r)*.85);
        c+=max(g0-1.,0.)*.10+max(g1-.85,0.)*.16+max(g2-.75,0.)*.20;c=mix(c,g2,.012); // glow off bright things, faint haze
        if(su.z>.001){vec2 s1=(su.xy-u)/14.;vec3 a=vec3(0.);float k=1.;vec2 q=u+s1*fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))));for(int i=0;i<14;i++){a+=max(texture2D(b0,clamp(q,0.,1.)).rgb-1.1,0.)*k;q+=s1;k*=.93;}float sd=length((u-su.xy)*vec2(asp,1.));c+=min(a/14.,vec3(1.2))*suc*su.z*.34*exp(-sd*1.1);
          float vis=clamp(dot(texture2D(b1,clamp(su.xy,0.,1.)).rgb,vec3(.3))-1.,0.,1.)*su.z;c+=suc*vis*(.16*exp(-sd*3.2)+.05*smoothstep(.03,0.,abs(sd-.42))); // light shafts and a lens glow
          for(int i=0;i<3;i++){vec2 gp=mix(su.xy,vec2(1.)-su.xy,.55+float(i)*.32);float gd=length((u-gp)*vec2(asp,1.));c+=vec3(.5,.75,1.)*vis*.035*smoothstep(.05+float(i)*.03,.02+float(i)*.03,gd);}}
        c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
        c*=mix(lo,hi,smoothstep(.02,.72,l));c=mix(c,c*c*(3.-2.*c),con);
        c*=1.-.20*smoothstep(.50,1.15,r);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.12,.9,.86),hurt);
        c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c));c+=(hs(u*vec2(917.,613.)+tm)-.5)*.010;gl_FragColor=vec4(c,1.);}`,
      {t:t(),b0:t(),b1:t(),b2:t(),p:{value:new THREE.Vector2()},ex:{value:1},ads:{value:0},tm:{value:0},asp:{value:1.78},hurt:{value:0},su:{value:new THREE.Vector3()},suc:{value:new THREE.Color(1,1,1)},sat:{value:.88},con:{value:.42},lo:{value:new THREE.Color(.90,.99,1.10)},hi:{value:new THREE.Color(1.05,1.0,.93)}});
  }
  // corners and undersides darken: read depth, look around each point, soften, multiply over the picture
  shade(cam,rad=.85,far=55){if(!this.aoOn)return;const o=this.ao||(this.ao=mk(`varying vec2 u;uniform sampler2D d;uniform vec2 p;uniform vec4 k;uniform float n,f,R,F;
      float Z(vec2 q){float z=texture2D(d,q).r;return n*f/(f-z*(f-n));}
      vec3 P(vec2 q){float z=Z(q);return vec3((q*2.-1.)*k.xy*z,z);}
      void main(){vec3 c=P(u);if(c.z>F){gl_FragColor=vec4(1.,c.z,0.,1.);return;}
        vec3 r=P(u+vec2(p.x,0.))-c,l=c-P(u-vec2(p.x,0.)),t=P(u+vec2(0.,p.y))-c,b=c-P(u-vec2(0.,p.y));vec3 dx=abs(r.z)<abs(l.z)?r:l,dy=abs(t.z)<abs(b.z)?t:b;vec3 N=normalize(cross(dy,dx));if(N.z>0.)N=-N;
        float a=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832,s=0.;vec2 sc=R/(c.z*k.xy)*.5;sc=min(sc,vec2(.16));
        for(int i=0;i<14;i++){float e=(float(i)+.5)/14.;float g=a+float(i)*2.39996;vec3 v=P(u+vec2(cos(g),sin(g))*sc*e)-c;float l2=dot(v,v),h=max(dot(v,N)-.03*R-c.z*.0012,0.)/sqrt(l2+.0004*R*R);s+=h*max(0.,1.-l2/(R*R));}
        gl_FragColor=vec4(clamp(1.-s/14.*2.7,0.,1.),c.z,0.,1.);}`,{d:{value:null},p:{value:new THREE.Vector2()},k:{value:new THREE.Vector4()},n:{value:.05},f:{value:1800},R:{value:.85},F:{value:55}}));
    const bl=this.aob||(this.aob=mk(`varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec2 c=texture2D(t,u).rg;float s=c.r,w=1.;for(int i=-3;i<=3;i++){if(i==0)continue;vec2 q=texture2D(t,u+p*float(i)).rg;float k=max(0.,1.-abs(q.g-c.g)*3./(.02+c.g*.06+.28*step(4.,c.g)));s+=q.r*k;w+=k;}gl_FragColor=vec4(s/w,c.g,0.,1.);}`,{t:{value:null},p:{value:new THREE.Vector2()}}));
    const mu=this.aom||(this.aom=(()=>{const m=mk('varying vec2 u;uniform sampler2D t;uniform float F;void main(){vec2 c=texture2D(t,u).rg;float a=mix(c.r,1.,smoothstep(F*.5,F,c.g));gl_FragColor=vec4(mix(vec3(.10,.11,.14),vec3(1.),a),1.);}',{t:{value:null},F:{value:55}});m.blending=THREE.MultiplyBlending;m.transparent=true;return m})());
    const ren=this.ren,A=ren.autoClear;ren.autoClear=false;const W=this.s0.width,H=this.s0.height,u=o.uniforms;u.d.value=this.a.depthTexture;u.p.value.set(1/this.w,1/this.h);const t=Math.tan(cam.fov*Math.PI/360);u.k.value.set(t*cam.aspect,t,0,0);u.R.value=rad;u.F.value=mu.uniforms.F.value=far;u.n.value=cam.near;u.f.value=cam.far;this.pass(o,this.s0);const b=bl.uniforms;b.t.value=this.s0.texture;b.p.value.set(1/W,0);this.pass(bl,this.s1);b.t.value=this.s1.texture;b.p.value.set(0,1/H);this.pass(bl,this.s0);mu.uniforms.t.value=this.s0.texture;this.pass(mu,this.a);ren.autoClear=A}
  size(smp){const v=this.ren.getDrawingBufferSize(new THREE.Vector2()),w=v.x,h=v.y;if(w===this.w&&h===this.h&&smp===this.smp)return;this.w=w;this.h=h;this.smp=smp;if(this.a&&this.a.depthTexture)this.a.depthTexture.dispose();for(const k of['s0','s1','a','l0','m0','l1','m1','l2','m2'])if(this[k])this[k].dispose();
    const R=(W,H,o={})=>new THREE.WebGLRenderTarget(Math.max(1,W|0),Math.max(1,H|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});const dt=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);this.a=R(w,h,{depthBuffer:true,samples:smp,depthTexture:dt});this.s0=R(w/2,h/2);this.s1=R(w/2,h/2);[4,8,24].forEach((d,i)=>{this['l'+i]=R(w/d,h/d);this['m'+i]=R(w/d,h/d)})}
  pass(m,to){this.q.material=m;this.ren.setRenderTarget(to);this.ren.render(this.sc,this.cam)}
  begin(smp){this.size(smp);this.ren.setRenderTarget(this.a)}
  end(o){const B=this.blur.uniforms,D=this.down.uniforms;let src=this.a;for(let i=0;i<3;i++){const l=this['l'+i],m=this['m'+i];D.t.value=src.texture;D.p.value.set(.9/l.width*.5,.9/l.height*.5);this.pass(this.down,l);for(let k=0;k<(i?2:1);k++){B.t.value=l.texture;B.p.value.set((1+k)/l.width,0);this.pass(this.blur,m);B.t.value=m.texture;B.p.value.set(0,(1+k)/l.height);this.pass(this.blur,l)}src=l}
    const F=this.fin.uniforms;F.t.value=this.a.texture;F.b0.value=this.l0.texture;F.b1.value=this.l1.texture;F.b2.value=this.l2.texture;F.p.value.set(1/this.w,1/this.h);F.asp.value=this.w/this.h;F.ex.value=this.ren.toneMappingExposure;F.ads.value=o.ads||0;F.hurt.value=o.hurt||0;if(o.sun){F.su.value.copy(o.sun);F.suc.value.copy(o.sunC)}else F.su.value.z=0;F.tm.value=(F.tm.value+.37)%7;{const g=o.grade||{};o.grade=g;F.ex.value*=g.ex||1;F.sat.value=o.grade.sat??1.06;F.con.value=o.grade.con??.34;F.lo.value.setRGB(...(o.grade.lo||[.95,.99,1.06]));F.hi.value.setRGB(...(o.grade.hi||[1.035,1.0,.955]))}this.pass(this.fin,null)}
}
