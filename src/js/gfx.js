// Graphics options: what each one is, the presets, and the small things that carry them out (frame limit, counter, full screen).
import{cfg,save}from './input.js';
const $=i=>document.getElementById(i),dpr=()=>window.devicePixelRatio||1,cap=c=>Math.max(50,Math.min(100,Math.round(Math.min(dpr(),c)/dpr()*20)*5));
export const app=location.protocol==='app:'; // the Windows app
// High is the look the game was made with
export const PRE={low:()=>({res:cap(.85),aa:'0',ani:2,tex:512,shq:1024,shf:'low',ao:0,bloom:0,shafts:false,dof:false,parts:.5,marks:40,plants:.35}),
 medium:()=>({res:cap(1.15),aa:'2',ani:8,tex:1024,shq:2048,shf:'high',ao:8,bloom:100,shafts:true,dof:true,parts:1,marks:160,plants:1}),
 high:()=>({res:cap(1.5),aa:'4',ani:8,tex:1024,shq:4096,shf:'high',ao:14,bloom:100,shafts:true,dof:true,parts:1,marks:160,plants:1}),
 ultra:()=>({res:100,aa:'8',ani:16,tex:1024,shq:8192,shf:'high',ao:24,bloom:100,shafts:true,dof:true,parts:1,marks:600,plants:1})};
const BASE={dm:'win',vs:true,lim:0,mlim:60,dyn:40,bright:100,contrast:100,cb:'off',perf:'off',sharp:50,mb:0,grain:20,vig:100,ca:0,afov:'aff',wfov:0,cammo:100,invf:false};
export function defaults(){for(const k in BASE)if(cfg[k]===undefined)cfg[k]=BASE[k];if(cfg.res===undefined){if(!PRE[cfg.q])cfg.q='high';Object.assign(cfg,PRE[cfg.q]())}}
defaults();
export const preset=q=>{if(PRE[q])Object.assign(cfg,PRE[q]());cfg.q=q};
export const inPreset=k=>k in PRE.high();
const on=[[false,'Off'],[true,'On']],pc=(a,b,s,z)=>{const o=[];for(let v=a;v<=b;v+=s)o.push([v,v===0&&z?z:v+'%']);return o};
export const GOPT={
 dm:['Display mode',[['full','Full screen'],['win','Window']],()=>app?'The app always starts the way you pick here. F11 or Alt+Enter switches it for now only.':'Fills the whole screen. Esc leaves it. The Windows app starts this way by itself.'],
 vs:['V-sync',[[true,'On'],[false,'Off']],()=>'Off lets the game draw more frames than your screen shows, for a little less delay, but the picture can tear. Starts the next time you open the game.'],
 lim:['Frame rate limit',[[30,'30'],[60,'60'],[90,'90'],[120,'120'],[144,'144'],[165,'165'],[240,'240'],[0,'Unlimited']],()=>'The most frames per second in a match. A steady lower number can feel better than a jumpy high one.'],
 mlim:['Menu frame rate limit',[[30,'30'],[60,'60'],[120,'120'],[0,'Unlimited']],()=>'Keeps your PC cool and quiet while you are in the menus.'],
 dyn:['Dynamic resolution',[[0,'Off'],[40,'Hold 40'],[60,'Hold 60'],[90,'Hold 90'],[120,'Hold 120'],[144,'Hold 144']],()=>'Lowers the resolution by itself when the frame rate falls under this number, and raises it again when there is room.'],
 perf:['Performance counter',[['off','Off'],['fps','Frame rate'],['full','Everything']],()=>'Shows the frame rate in the corner. Everything adds frame time, the slowest 1% and the resolution.'],
 bright:['Brightness',pc(60,150,5),()=>'Raise it if dark rooms are hard to see into.'],contrast:['Contrast',pc(70,130,5),()=>'How far apart light and dark are.'],
 cb:['Color blind mode',[['off','Off'],['deu','Deuteranopia'],['pro','Protanopia'],['tri','Tritanopia']],()=>'Shifts colors that are hard to tell apart, on the picture and on the screen markers. Deuteranopia is green, protanopia red, tritanopia blue.'],
 q:['Graphics preset',[['low','Low'],['medium','Medium'],['high','High'],['ultra','Ultra'],['custom','Custom']],()=>'Sets everything below in one go. Changing any of them makes it Custom.'],
 res:['Render resolution',pc(50,200,5),()=>'How sharp the world is drawn. Under 100% is faster and softer. Over 100% is drawn bigger and shrunk down, and is very heavy.'],
 aa:['Anti-aliasing',[['0','Off'],['fxaa','FXAA'],['2','MSAA 2x'],['4','MSAA 4x'],['8','MSAA 8x']],()=>'Smooths jagged edges. FXAA costs almost nothing but softens the picture. MSAA is cleaner and heavier.'],
 sharp:['Sharpness',pc(0,100,5,'Off'),()=>'Makes fine detail stand out. Helps when the render resolution is low.'],
 tex:['Texture resolution',[[256,'Low'],[512,'Normal'],[1024,'High']],()=>'Detail in walls and ground. Lower uses less graphics memory. Starts the next time you open the game.'],
 ani:['Texture filtering',[[1,'Off'],[2,'2x'],[4,'4x'],[8,'8x'],[16,'16x']],()=>'Keeps the ground sharp when you look along it.'],
 shq:['Shadow quality',[[1024,'Low'],[2048,'Normal'],[4096,'High'],[8192,'Ultra']],()=>'How crisp sun shadows are. One of the heaviest settings. Low also redraws them every other frame.'],
 shf:['Shadow filtering',[['low','Normal'],['high','High']],()=>'High gives shadows softer, smoother edges.'],
 ao:['Ambient occlusion',[[0,'Off'],[8,'Low'],[14,'High'],[24,'Ultra']],()=>'Darkens corners and places where things touch.'],
 bloom:['Bloom',pc(0,150,10,'Off'),()=>'Glow around lamps, fire and bright sky.'],
 shafts:['Sun shafts and lens glow',on,()=>'Rays and glare when you look toward the sun.'],
 parts:['Particles',[[.5,'Low'],[1,'High']],()=>'Dust, sparks and chips from bullets. Smoke grenades stay the same for everyone.'],
 marks:['Bullet marks',[[0,'Off'],[40,'Low'],[160,'Normal'],[600,'High']],()=>'How many bullet holes stay on the walls.'],
 plants:['Grass detail',[[.35,'Low'],[1,'High']],()=>'Small grass and weeds. Bushes you can hide in never change. Starts on the next map you load.'],
 mb:['World motion blur',pc(0,100,10,'Off'),()=>'Blurs the world when you turn fast. Your gun stays sharp.'],
 dof:['Depth of field',on,()=>'Softens the edges of the screen while you aim.'],
 grain:['Film grain',pc(0,100,10,'Off'),()=>'A fine movie-like speckle.'],vig:['Vignette',pc(0,100,10,'Off'),()=>'Darkens the corners of the screen a little.'],
 ca:['Chromatic aberration',pc(0,100,10,'Off'),()=>'Color fringes near the screen edges, like an old lens.'],
 fov:['Field of view',(()=>{const o=[];for(let v=65;v<=120;v++)o.push([v,v]);return o})(),()=>'How much you see to the sides. Higher shows more but makes far things smaller.'],
 afov:['Aiming field of view',[['aff','Affected'],['ind','Independent']],()=>'Affected keeps your wide view while you aim. Independent zooms in the same amount at any field of view.'],
 wfov:['Weapon field of view',[[-6,'Narrow'],[0,'Default'],[10,'Wide']],()=>'Wide pushes your gun further away on the screen.'],
 cammo:['Camera movement',[[0,'Least'],[25,'25%'],[50,'50%'],[75,'75%'],[100,'Default']],()=>'Less head bob and screen shake. Lower it if the game makes you feel sick.'],
 invf:['Inverted flashbang',on,()=>'Flash grenades turn the screen dark instead of white.']};
export const PAGES={disp:['Display',[...(app?['dm','vs']:['dm']),'lim','mlim','dyn','perf','bright','contrast','cb']],qual:['Quality',['q','res','aa','sharp','tex','ani','shq','shf','ao','bloom','shafts','parts','marks','plants','mb','dof','grain','vig','ca']],view:['View',['fov','afov','wfov','cammo','invf']]};
// colour blind help: what the eye loses is moved into colours it still sees
const EYE={pro:[.152286,1.052583,-.204868,.114503,.786281,.099216,-.003882,-.048116,1.051998],deu:[.367322,.860646,-.227968,.280085,.672501,.047413,-.011820,.042940,.968881],tri:[1.255528,-.076749,-.178779,-.078411,.930809,.147602,.004733,.691367,.303900]};
export function cbMat(k=cfg.cb){const S=EYE[k];if(!S)return null;const M=k==='tri'?[1,0,.7,0,1,.7,0,0,0]:[0,0,0,.7,1,0,.7,0,1],o=[];for(let r=0;r<3;r++)for(let c=0;c<3;c++){let v=r===c?1:0;for(let i=0;i<3;i++)v+=M[r*3+i]*((i===c?1:0)-S[i*3+c]);o.push(v)}return o}
export function screen(){const m=cbMat(),h=$('hud');let s=$('cbs');if(m){if(!s){s=document.createElement('div');s.id='cbs';s.style.cssText='position:absolute;width:0;height:0;overflow:hidden';document.body.append(s)}s.innerHTML=`<svg width="0" height="0"><filter id="cbf" color-interpolation-filters="linearRGB"><feColorMatrix values="${[0,1,2].map(r=>[...m.slice(r*3,r*3+3).map(v=>v.toFixed(4)),0,0].join(' ')).join(' ')} 0 0 0 1 0"/></filter></svg>`}h.style.filter=m?'url(#cbf)':'';$('stun').style.background=cfg.invf?'rgba(8,9,10,.93)':'';$('perf').hidden=cfg.perf==='off'}
const win=q=>fetch('/__win'+q).then(r=>r.json());let told=()=>{};
export function display(k){if(k==='vs'){win('?vsync='+(cfg.vs?1:0)).catch(()=>{});return}const f=cfg.dm==='full';if(app){win(`?full=${f?1:0}&keep=1`).catch(()=>{});return}
  if(f)document.documentElement.requestFullscreen?.().catch(()=>{cfg.dm='win';told()});else if(document.fullscreenElement)document.exitFullscreen()}
export const quitApp=()=>win('?quit=1').catch(()=>close());
export function watch(cb){told=cb;const s=()=>{if(app)win('').then(r=>{cfg.dm=r.windowed?'win':'full';cfg.vs=r.vsync;cb()}).catch(()=>{});else{cfg.dm=document.fullscreenElement?'full':'win';cb()}};s();if(!app)addEventListener('fullscreenchange',s)}
// frame limit: wait for the next slot, and keep the slots evenly spaced
let slot=0;export function early(t,inMatch){const l=B?0:inMatch?cfg.lim:cfg.mlim;if(!l){slot=t;return false}const g=1000/l;if(slot>t+g)slot=t-g;if(t<slot+g-1.5)return true;slot=Math.max(slot+g,t-g);return false}
// frame rate counter
const T=[];let pt=0;export function count(dt,w,h){T.push(dt*1000);if(T.length>300)T.shift();pt+=dt;if(pt<.4||cfg.perf==='off')return;pt=0;const n=T.slice(-60),a=n.reduce((x,y)=>x+y,0)/n.length||1,s=[...T].sort((x,y)=>y-x)[Math.floor(T.length/100)]||a;$('perf').textContent=cfg.perf==='fps'?`${Math.round(1000/a)} FPS`:`${Math.round(1000/a)} FPS  ${a.toFixed(1)} ms  1% low ${Math.round(1000/s)}  ${w}×${h}`}
// benchmark: the same 20-second flight through the loaded map every time
export let B=null;export const benchStart=done=>{B={t:0,f:[],done}};
export function benchCam(dt,real,cam,W){B.t+=dt;if(B.t>1)B.f.push(real*1000);const u=Math.min(1,B.t/21),X=(W.x1-W.x0)*.40,Z=(W.z1-W.z0)*.30,a=u*Math.PI*2,x=Math.cos(a)*X,z=Math.sin(a*2)*Z,y=W.H?W.H(x,z):0,q=a+.35,lx=Math.cos(q)*X*.55,lz=Math.sin(q*2)*Z*.55;cam.position.set(x,y+5.2+Math.sin(a*3)*1.6,z);cam.lookAt(lx,(W.H?W.H(lx,lz):0)+1.6,lz);if(B.t<21)return;const f=B.f.sort((p,r)=>r-p),av=f.reduce((p,r)=>p+r,0)/(f.length||1),lo=f.slice(0,Math.max(1,f.length/100|0)),d=B.done;B=null;d({avg:1000/av,low:1000/(lo.reduce((p,r)=>p+r,0)/lo.length),worst:f[0]||0,n:f.length})}
export const benchStop=()=>{B=null};
export const store=()=>save('im_cfg',cfg);
