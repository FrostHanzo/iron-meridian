// The voice during a match. Every banner the game shows comes through heard(), which picks the line that goes with it,
// so the host and everyone who joined hear the same calls. watch() adds the ones that have no banner.
// One line at a time: the most urgent waiting line goes next, stale ones are dropped, and only the biggest cut in.
import {STREAKS} from './guns.js';import {speak,hush} from './audio.js';
let Q=[],cur=null,last={},T=0,w={};export const log=[];
const ID={};for(const k in STREAKS)ID[STREAKS[k].n.toLowerCase()]=k;ID['tactical nuke']='nuke';ID.nuke='nuke';ID.emp='emp';
// how urgent (9 cuts in), how long it may wait, and what it replaces while waiting
const SAY=[[/^(win|lose|draw)$/,9,9,'end'],[/_nuke$/,9,9,'nuke'],[/^m_/,5,6,'mode'],[/^r_/,4,7,'ready'],[/^e_/,6,4,'foe'],[/^f_/,3,4,'ours'],[/^(t60|t30|t10|near|far)$/,7,5,'time'],[/^(up|down|sup|sdown|half)/,4,4,'lead'],[/^(inf|last|one|life|train)/,8,5,'inf'],[/^cf/,7,4,'flag'],[/^d[clt]\d|^dall|^dnone/,6,4,'flag'],[/^dw/,5,2.5,'flagw'],[/^hp/,5,3,'hp'],[/^(conf|deny)$/,1,.8,'tag']];
// least seconds between two of the same kind
const GAP={lead:5,tag:3.5,hp:3,flagw:5,foe:1.2,ours:14};
export function call(k,at=T){const r=SAY.find(q=>q[0].test(k))||[0,4,4,k],[,p,wait,g]=r;if(at-(last[g]??-99)<(GAP[g]||0)&&p<9)return;if(g==='lead'||g==='hp'||g==='flagw'||g==='mode')Q=Q.filter(q=>q.g!==g);if(Q.some(q=>q.k===k)||cur&&cur.k===k)return;if(p===9){Q=[];if(cur)hush();cur=null}Q.push({k,p,g,x:T+wait});next()}
function next(){if(cur)return;Q=Q.filter(q=>q.x>T);if(!Q.length)return;Q.sort((a,b)=>b.p-a.p);const q=Q.shift();cur={...q,t:T};last[q.g]=T;log.push(q.k);if(log.length>200)log.shift();const me=cur;speak(q.k,.9,()=>{if(cur===me){cur=null;next()}})}
export function reset(quiet=1){Q=[];cur=null;last={};w={};if(quiet)hush()}
const RULE=[[/^We have taken the lead$/,'up'],[/^We have lost the lead$/,'down'],[/^You have taken the lead$/,'sup'],[/^You have lost the lead$/,'sdown'],[/^Almost there$/,'near'],[/^They are close to winning$/,'far'],[/^One minute left$/,'t60'],[/^Hardpoint moved$/,'hpmove'],
  [/^You have their flag$/,'cf0'],[/^They took our flag$/,'cf1'],[/^We have their flag$/,'cf2'],[/^Our flag was dropped$/,'cf3'],[/^Their flag was dropped$/,'cf4'],[/^Our flag is home$/,'cf5'],[/^Their flag went home$/,'cf6'],[/^They captured our flag$/,'cf7'],[/^(You|We) captured their flag$/,'cf8'],
  [/^Friendly fire$/,'ff'],[/^Infection in 10$/,'inf10'],[/^You are infected$/,'infme'],[/ is infected$/,'inf1'],[/^Last survivor$/,'last'],[/^One survivor left$/,'one'],[/^Out of lives$/,'life0'],[/^1 life left$/,'life1'],[/^Train coming$/,'train'],[/^Tactical nuke on its way$/,'f_nuke']];
export function heard(a,b=''){a=String(a);b=String(b);let m;for(const[r,k]of RULE)if(r.test(a))return call(k);
  if(m=/^(We captured|We lost|They took) ([ABC])$/.exec(a))return call({'We captured':'dc','We lost':'dl','They took':'dt'}[m[1]]+'ABC'.indexOf(m[2]));
  if((m=/^(.+) ready$/.exec(a))&&ID[m[1].toLowerCase()])return call('r_'+ID[m[1].toLowerCase()]);
  if((m=/^(Enemy|Friendly) (.+?)( inbound)?$/.exec(a))&&ID[m[2].toLowerCase()])return call((m[1]==='Enemy'?'e_':'f_')+ID[m[2].toLowerCase()]);
  if(b==='New gun for everyone')return call('swap')}
export const tag=t=>{if(t==='Confirmed')call('conf');else if(t==='Denied')call('deny')};
export function begin(G,base){reset(0);call('m_'+base)}
export function over(r){call(r===0?'win':r<0?'draw':'lose')}
export function watch(dt,G,me,solo){T+=dt;if(cur&&T-cur.t>6)cur=null;next();if(!G||G.phase!=='play'||G.nuke)return;
  const t=Math.ceil(G.t);if(G.mode!=='inf'&&!w.h&&G.md.time>400&&G.t<G.md.time/2){w.h=1;if(!solo&&G.score[0]!==G.score[1])call(G.score[0]>G.score[1]?'half1':'half0')}
  if(t===30&&!w.t30){w.t30=1;call('t30')}if(t===10&&!w.t10){w.t10=1;call('t10')}
  if(G.mode==='hp'){if(G.own!==w.own){w.ot=(w.ot||0)+dt;if(w.ot>.6){w.own=G.own;w.ot=0;if(G.own>=0)call(G.own===2?'hpcon':G.own===me.team?'hpours':'hptheirs')}}else w.ot=0;if(G.hpT<10&&w.hp!==G.hp&&G.t>12){w.hp=G.hp;call('hpsoon')}}
  if(G.flags&&G.flags.length){let a=0,b=0;G.flags.forEach((f,i)=>{if(f.own===me.team)a++;else if(f.own>=0)b++;const k='f'+i;if(f.own===me.team&&f.by!==me.team&&f.prog>.15){if(!w[k]){w[k]=1;call('dw'+i)}}else if(f.prog<.02)w[k]=0});const s=a===3?1:b===3?-1:0;if(s!==w.all){if(s)call(s>0?'dall':'dnone');w.all=s}}}
