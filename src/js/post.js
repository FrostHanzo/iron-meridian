// The finishing pass: glow, film curve, colour grade, vignette, grain, and soft edges while aiming.
import * as THREE from 'three';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const mk=(fs,un)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:fs,uniforms:un,depthTest:false,depthWrite:false,toneMapped:false});
export class Post{
  constructor(ren){this.ren=ren;this.ok=!!ren.extensions.get('EXT_color_buffer_float')||!!ren.extensions.get('EXT_color_buffer_half_float');this.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.sc=new THREE.Scene();this.q=new THREE.Mesh(new THREE.PlaneGeometry(2,2));this.q.frustumCulled=false;this.sc.add(this.q);this.w=this.h=0;this.smp=-1;
    const t=()=>({value:null});
    this.down=mk('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=vec3(0.);for(int y=-1;y<=1;y+=2)for(int x=-1;x<=1;x+=2)c+=min(texture2D(t,u+p*vec2(x,y)).rgb,vec3(12.));gl_FragColor=vec4(c*.25,1.);}',{t:t(),p:{value:new THREE.Vector2()}});
    this.blur=mk('varying vec2 u;uniform sampler2D t;uniform vec2 p;void main(){vec3 c=texture2D(t,u).rgb*.2270;c+=(texture2D(t,u+p*1.3846).rgb+texture2D(t,u-p*1.3846).rgb)*.3162;c+=(texture2D(t,u+p*3.2308).rgb+texture2D(t,u-p*3.2308).rgb)*.0703;gl_FragColor=vec4(c,1.);}',{t:t(),p:{value:new THREE.Vector2()}});
    this.fin=mk(`varying vec2 u;uniform sampler2D t,b0,b1,b2;uniform vec2 p;uniform float ex,ads,tm,asp,hurt,sat,con;uniform vec3 lo,hi;
      vec3 rrt(vec3 v){vec3 a=v*(v+.0245786)-.000090537,b=v*(.983729*v+.4329510)+.238081;return a/b;}
      vec3 aces(vec3 c){const mat3 I=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777),O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602);c*=ex/.6;return clamp(O*rrt(I*c),0.,1.);}
      float hs(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=u-.5;float r=length(d*vec2(asp,1.))*1.15;vec3 c=texture2D(t,u).rgb;
        vec3 n=texture2D(t,u+vec2(p.x,0.)).rgb+texture2D(t,u-vec2(p.x,0.)).rgb+texture2D(t,u+vec2(0.,p.y)).rgb+texture2D(t,u-vec2(0.,p.y)).rgb;vec3 s=c-n*.25;c=max(c+clamp(s*.45,-.12,.12),0.); // a touch of sharpening
        vec3 g0=texture2D(b0,u).rgb,g1=texture2D(b1,u).rgb,g2=texture2D(b2,u).rgb;
        c=mix(c,g0,ads*smoothstep(.36,.95,r)*.85);
        c+=max(g0-1.,0.)*.10+max(g1-.85,0.)*.16+max(g2-.75,0.)*.20;c=mix(c,g2,.018); // glow off bright things, faint haze
        c=aces(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);
        c*=mix(lo,hi,smoothstep(.02,.72,l));c=mix(c,c*c*(3.-2.*c),con);
        c*=1.-.40*smoothstep(.42,1.12,r);c=mix(c,vec3(dot(c,vec3(.33)))*vec3(1.12,.9,.86),hurt);
        c=clamp(c,0.,1.);c=mix(c*12.92,1.055*pow(c,vec3(.41666))-.055,step(.0031308,c));c+=(hs(u*vec2(917.,613.)+tm)-.5)*.022;gl_FragColor=vec4(c,1.);}`,
      {t:t(),b0:t(),b1:t(),b2:t(),p:{value:new THREE.Vector2()},ex:{value:1},ads:{value:0},tm:{value:0},asp:{value:1.78},hurt:{value:0},sat:{value:1.0},con:{value:.42},lo:{value:new THREE.Color(.90,.99,1.10)},hi:{value:new THREE.Color(1.05,1.0,.93)}});
  }
  size(smp){const v=this.ren.getDrawingBufferSize(new THREE.Vector2()),w=v.x,h=v.y;if(w===this.w&&h===this.h&&smp===this.smp)return;this.w=w;this.h=h;this.smp=smp;for(const k of['a','l0','m0','l1','m1','l2','m2'])if(this[k])this[k].dispose();
    const R=(W,H,o={})=>new THREE.WebGLRenderTarget(Math.max(1,W|0),Math.max(1,H|0),{type:THREE.HalfFloatType,depthBuffer:false,...o});this.a=R(w,h,{depthBuffer:true,samples:smp});[4,8,24].forEach((d,i)=>{this['l'+i]=R(w/d,h/d);this['m'+i]=R(w/d,h/d)})}
  pass(m,to){this.q.material=m;this.ren.setRenderTarget(to);this.ren.render(this.sc,this.cam)}
  begin(smp){this.size(smp);this.ren.setRenderTarget(this.a)}
  end(o){const B=this.blur.uniforms,D=this.down.uniforms;let src=this.a;for(let i=0;i<3;i++){const l=this['l'+i],m=this['m'+i];D.t.value=src.texture;D.p.value.set(.9/l.width*.5,.9/l.height*.5);this.pass(this.down,l);for(let k=0;k<(i?2:1);k++){B.t.value=l.texture;B.p.value.set((1+k)/l.width,0);this.pass(this.blur,m);B.t.value=m.texture;B.p.value.set(0,(1+k)/l.height);this.pass(this.blur,l)}src=l}
    const F=this.fin.uniforms;F.t.value=this.a.texture;F.b0.value=this.l0.texture;F.b1.value=this.l1.texture;F.b2.value=this.l2.texture;F.p.value.set(1/this.w,1/this.h);F.asp.value=this.w/this.h;F.ex.value=this.ren.toneMappingExposure;F.ads.value=o.ads||0;F.hurt.value=o.hurt||0;F.tm.value=(F.tm.value+.37)%7;{const g=o.grade||{};o.grade=g;F.sat.value=o.grade.sat??1.0;F.con.value=o.grade.con??.42;F.lo.value.setRGB(...(o.grade.lo||[.90,.99,1.10]));F.hi.value.setRGB(...(o.grade.hi||[1.05,1,.93]))}this.pass(this.fin,null)}
}
