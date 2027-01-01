// Keyboard/mouse with pointer lock (drag-look fallback) and full gamepad support.
export const cfg=Object.assign({sens:5,adsSens:.8,fov:80,vol:80,mus:60,ann:true,unl:'earn',inv:false,toggleAds:false,assist:true,q:'high',rumble:true,layout:'default',sticks:'default',flip:false,dz:.14,glyph:'auto',autoSprint:false,binds:null},load('im_cfg'));
if(!cfg.v2){cfg.v2=1;cfg.pad=4}cfg.pad=Math.max(1,Math.min(14,Math.round(cfg.pad)||4));
export function load(k,d={}){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
export function save(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}
export const inp={dx:0,dy:0,mx:0,mz:0,lx:0,ly:0,keys:{},hit:{},pad:false,locked:false,active:false,fire:false,ads:false,lockFail:false};
const MAP={KeyW:'f',KeyS:'b',KeyA:'l',KeyD:'r',ArrowUp:'f',ArrowDown:'b',ArrowLeft:'l',ArrowRight:'r',ShiftLeft:'sprint',ShiftRight:'sprint',Space:'jump',KeyC:'crouch',KeyX:'prone',KeyZ:'prone',KeyR:'reload',KeyT:'alt',KeyB:'g1',KeyN:'g2',KeyM:'g3',KeyF:'melee',KeyV:'melee',KeyQ:'swap',Digit1:'w1',Digit2:'w2',KeyG:'leth',KeyE:'tac',Digit3:'s1',Digit4:'s2',Digit5:'s3',Digit6:'s4',Tab:'score',Escape:'pause',KeyP:'pause',Enter:'use'};
const K=inp.keys,H=inp.hit;const press=k=>{if(!K[k])H[k]=true;K[k]=true},rel=k=>{K[k]=false};
let cv;const drag={on:false};
export function setup(canvas,onPause){cv=canvas;
  addEventListener('keydown',e=>{const k=MAP[e.code];if(!inp.active)return;if(k){if(k==='pause'){if(!e.repeat)onPause()}else{inp.pad=false;if(!e.repeat)press(k)}e.preventDefault()}});
  addEventListener('keyup',e=>{const k=MAP[e.code];if(k)rel(k)});
  addEventListener('blur',()=>{for(const k in K)K[k]=false;if(inp.active)onPause(true)});
  document.addEventListener('pointerlockchange',()=>{const was=inp.locked;inp.locked=document.pointerLockElement===cv;if(was&&!inp.locked&&inp.active)onPause(true)});
  document.addEventListener('pointerlockerror',()=>{inp.lockFail=true});
  addEventListener('mousemove',e=>{if(!inp.active)return;if(inp.locked||inp.lockFail){if(Math.abs(e.movementX)>400||Math.abs(e.movementY)>400)return;inp.dx+=e.movementX;inp.dy+=e.movementY;inp.pad=false}});
  cv.addEventListener('mousedown',e=>{if(!inp.active)return;if(!inp.locked&&!inp.lockFail){lock();return}inp.pad=false;if(e.button===0)press('fire');if(e.button===2)press('aim');if(e.button===1){press('melee');e.preventDefault()}if(e.button===3)press('melee');if(e.button===4)press('leth')});
  addEventListener('mouseup',e=>{if(e.button===0)rel('fire');if(e.button===2)rel('aim');if(e.button===1||e.button===3)rel('melee');if(e.button===4)rel('leth')});
  addEventListener('contextmenu',e=>{if(inp.active)e.preventDefault()});
  addEventListener('wheel',e=>{if(inp.active&&Math.abs(e.deltaY)>3)H.swap=true},{passive:true});
}
export function lock(){try{const p=cv.requestPointerLock({unadjustedMovement:true});if(p&&p.catch)p.catch(()=>{try{const q=cv.requestPointerLock();if(q&&q.catch)q.catch(()=>{inp.lockFail=true})}catch(e){inp.lockFail=true}})}catch(e){inp.lockFail=true}}
export function unlock(){try{document.exitPointerLock()}catch(e){}}
// ---- controller ----
const BASE={0:'jump',1:'crouch',2:'reload',3:'swap',4:'tac',5:'leth',6:'aim',7:'fire',10:'sprint',11:'melee'};
export const LAYOUTS={default:{n:'Default',d:'The standard layout.',m:BASE},
 tactical:{n:'Tactical',d:'Crouch and knife trade places, so you can drop shot without leaving the right stick.',m:{...BASE,1:'melee',11:'crouch'}},
 lefty:{n:'Lefty',d:'Triggers, bumpers and stick clicks are mirrored.',m:{...BASE,4:'leth',5:'tac',6:'fire',7:'aim',10:'melee',11:'sprint'}},
 nomad:{n:'N0M4D',d:'Jump on the left trigger, aim on the left bumper.',m:{...BASE,0:'melee',4:'aim',6:'jump',11:'tac'}},
 bumper:{n:'Bumper jumper',d:'Jump on the left bumper. Tactical moves to the jump button.',m:{...BASE,4:'jump',0:'tac'}},
 bumpertac:{n:'Bumper jumper tactical',d:'Bumper jumper with crouch on the right stick.',m:{...BASE,4:'jump',0:'tac',1:'melee',11:'crouch'}},
 custom:{n:'Custom',d:'Your own binds. Pick an action below, then press a button.',m:null}};
export const STICKS={default:{n:'Default',d:'Move on the left, look on the right.',l:'Move and strafe',r:'Look'},southpaw:{n:'Southpaw',d:'Move on the right, look on the left.',l:'Look',r:'Move and strafe'},legacy:{n:'Legacy',d:'Left stick moves and turns. Right stick strafes and looks up and down.',l:'Move and turn',r:'Strafe and pitch'},legacysouth:{n:'Legacy southpaw',d:'Legacy with the sticks swapped.',l:'Strafe and pitch',r:'Move and turn'}};
export const ACTIONS={jump:'Jump',crouch:'Crouch',reload:'Reload',swap:'Swap weapon',tac:'Tactical',leth:'Lethal',aim:'Aim',fire:'Fire',sprint:'Sprint',melee:'Knife'};
export function padMap(){let m=cfg.layout==='custom'?(cfg.binds||BASE):(LAYOUTS[cfg.layout]||LAYOUTS.default).m;if(cfg.flip){m={...m};const a=m[4],b=m[5];m[4]=m[6];m[5]=m[7];m[6]=a;m[7]=b}return m}
export function bind(action,btn){const m={...(cfg.binds||BASE)};const old=Object.keys(m).find(k=>m[k]===action);const was=m[btn];m[btn]=action;if(old!==undefined&&+old!==btn){if(was)m[old]=was;else delete m[old]}cfg.binds=m;cfg.layout='custom';save('im_cfg',cfg)}
export const isPS=()=>cfg.glyph==='ps'||cfg.glyph==='auto'&&!!padNow&&/054c|dualsense|dualshock|playstation|sony|wireless controller/i.test(padNow.id);
const GX={0:'A',1:'B',2:'X',3:'Y',4:'LB',5:'RB',6:'LT',7:'RT',8:'View',9:'Menu',10:'Left stick',11:'Right stick'},GP={0:'✕',1:'○',2:'□',3:'△',4:'L1',5:'R1',6:'L2',7:'R2',8:'Create',9:'Options',10:'L3',11:'R3'};
export const btnName=b=>(isPS()?GP:GX)[b]||'?';
export const glyph=action=>{const m=padMap();const k=Object.keys(m).find(k=>m[k]===action);return k===undefined?'unbound':btnName(+k)};
const FIX={8:'score',9:'pause',12:'sUp',13:'sDown',14:'alt',15:'sUse'};const was={},owner={};
const dz=(x,y)=>{const D=cfg.dz,l=Math.hypot(x,y);if(l<D)return[0,0,0];const k=Math.min(1,(l-D)/(.96-D));return[x/l*k,y/l*k,k]};
export let padNow=null;let capture=null,rep={k:null,t:0};export const captureBtn=f=>{capture=f};
export const stickDbg={l:[0,0],r:[0,0]};
export function poll(onPause,menu,dt=.016){let P=null;try{for(const g of navigator.getGamepads())if(g&&g.connected&&g.buttons.length>9){P=g;break}}catch(e){}padNow=P;inp.lx=inp.ly=0;let mx=(K.r?1:0)-(K.l?1:0),mz=(K.f?1:0)-(K.b?1:0);
  if(P){const M=padMap();for(let b=0;b<16;b++){const q=P.buttons[b],d=!!q&&(q.pressed||q.value>.35);if(d&&!was[b]){inp.pad=true;if(capture&&b!==8&&b!==9&&b<12){const f=capture;capture=null;f(b)}else if(capture&&b===9){const f=capture;capture=null;f(-1)}
        else if(menu)menu(b);else{const k=M[b]||FIX[b];if(k==='pause')onPause();else if(k){owner[b]=k;press(k)}}}else if(!d&&was[b]&&owner[b]){rel(owner[b]);owner[b]=null}was[b]=d}
    const L=dz(P.axes[0],P.axes[1]),Rr=dz(P.axes[2],P.axes[3]);stickDbg.l=[P.axes[0],P.axes[1]];stickDbg.r=[P.axes[2],P.axes[3]];
    if(menu){const c=[12,13,14,15].find(b=>was[b]),s=L[2]>.5?(Math.abs(L[0])>Math.abs(L[1])?(L[0]>0?15:14):(L[1]>0?13:12)):undefined,k=s??c;if(k===undefined)rep.k=null;else if(rep.k!==k){rep={k,t:.36};if(s!==undefined)menu(k)}else{rep.t-=dt;if(rep.t<0){rep.t=.095;menu(k)}}if(Rr[2])menu('scroll',Rr[1]*dt*900)}
    else{const S=cfg.sticks,sw=S==='southpaw'||S==='legacysouth',mv=sw?Rr:L,lk=sw?L:Rr,lg=S==='legacy'||S==='legacysouth';const mxx=lg?lk[0]:mv[0],lxx=lg?mv[0]:lk[0];
      if(mv[2]||lk[2])inp.pad=true;if(mxx||mv[1]){mx=mxx;mz=-mv[1]}
      if(lxx||lk[1]){const l=Math.min(1,Math.hypot(lxx,lk[1])),k=Math.pow(l,.45);inp.lx=lxx*k;inp.ly=lk[1]*k}}}
  else for(const b in owner)if(owner[b]){rel(owner[b]);owner[b]=null;was[b]=false}
  const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l}inp.mx=mx;inp.mz=mz}
export function rumble(s,w,ms){if(!cfg.rumble||!inp.pad||!padNow)return;try{padNow.vibrationActuator?.playEffect('dual-rumble',{duration:ms,strongMagnitude:s,weakMagnitude:w})}catch(e){}}
export const took=k=>{const h=H[k];H[k]=false;return!!h};
export function clearHits(){for(const k in H)H[k]=false;inp.dx=inp.dy=0}
