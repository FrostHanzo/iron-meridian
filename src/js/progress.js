// Levels, unlock tokens, weapon levels, camo challenges, prestige and calling cards. Nothing here touches the match itself.
import {GUNS,ATTS,PERKS,WILD,LETH,TACT,STREAKS,CAMOS,canAtt,baseOf,varsOf,TIERS} from './guns.js';
import {WEAR,ALLW,SLOTS,DEFW,packW} from './outfit.js';import {cfg,load,save} from './input.js';

// ---- player level ----
const xp=load('im_xp',{x:0});if(typeof xp.x!=='number'||!(xp.x>=0))xp.x=0;
export const MAXL=55,MAXP=10,need=l=>l<MAXL?800+(l-1)*150:5000; // XP from level l to the next
export const TOP=Array.from({length:MAXL-1},(_,i)=>need(i+1)).reduce((a,b)=>a+b,0);
// after the last prestige there is no top level any more
export const rankOf=(x,on=S.pr>=MAXP)=>{let l=1;while((on||l<MAXL)&&x>=need(l)){x-=need(l);l++}const max=!on&&l>=MAXL;return{l,max,p:max?1:x/need(l),in:x,of:need(l)}};
const NEW=()=>({v:0,open:{},perm:{},pt:0,pr:0,sp:0,g:{},s:{},ch:{},card:'',seen:0,tc:null,vr:{},dr:2,ad:0,ik:10,kt:0,dt:0,bx:0,bf:0,cs:'',it:{},eq:{...DEFW,gest:['salute','thumb','wave'],emote:['cheer','clap','salute']}}),S=Object.assign(NEW(),load('im_prog'));
export const total=()=>xp.x,rank=()=>rankOf(xp.x),prestige=()=>S.pr,stats=()=>S.s,everything=()=>cfg.unl==='all';
let dirty=0;export const flush=()=>{dirty=0;save('im_prog',S);save('im_xp',xp)};
addEventListener('pagehide',()=>{if(dirty)flush()});

// ---- what opens when. Anything not listed is yours from the start ----
export const REQ={
 g:{hornet:4,kestrel:4,longbow:5,tempest:6,krait:7,falcon:9,jian:10,anvil:12,lynx:13,outrider:14,ranger:15,drover:16,halberd:18,shrike:20,dragon:21,archer:22,condor:23,ural:25,judge:26,bison:28,locust:29,whisper:30,kolkov:31,lancer:34,patriot:35,union:36,hammer:37,arbiter:38,dingo:40,mistral:43,cossack:44,mink:47,vesper:49,falkner:50,rail:52,volkov:55,warden:2,liberty:3,meister:6,garrison:8,osprey:11,comet:14,bastion:17,sirocco:19,steppe:22,talon:24,sahara:27,mule:28,cobalt:32,chopper:33,taiga:39,jackal:41,monarch:45,wolfram:46,spring:48},
 p:{steady:8,stalk:14,reach:18,mask:20,scav:26,aware:32,blind:23,wired:29,eng:35,dead:38,ghost:55},
 w:{greed1:4,greed2:10,greed3:13,over:16,gun2:19,gun1:22,tact:25,danger:28},
 l:{axe:17,betty:7,c4:12,claymore:21},t:{shock:11,smoke:3,sensor:9,empg:15,trophy:24,ti:30},
 k:{rc:5,sentry:9,lode:12,guard:15,vtol:18,heli:21,storm:24,agr:27,hog:30,cuav:33,mini:36,emp:39,vsat:42,gl:45,escort:48,dogs:51,swarm:54,dragon:35}};
const SRC={g:GUNS,p:PERKS,w:WILD,l:LETH,t:TACT,k:STREAKS},WHAT={g:'Weapon',p:'Perk',w:'Wildcard',l:'Lethal',t:'Tactical',k:'Scorestreak'};
export const nameOf=(k,id)=>SRC[k][id].name||SRC[k][id].n,whatOf=k=>WHAT[k];
export const reqOf=(k,id)=>REQ[k]&&REQ[k][k==='g'?baseOf(id):id]||0,key=(k,id)=>k+':'+id;
export const hasVar=id=>!id.includes('.')||everything()||!!S.vr[id];
export const has=(k,id)=>k==='g'&&id.includes('.')?hasVar(id)&&has(k,baseOf(id)):everything()||!reqOf(k,id)||!!S.open[key(k,id)]||!!S.perm[key(k,id)];
const START=3;const left=()=>Object.keys(REQ).reduce((n,k)=>n+Object.keys(REQ[k]).filter(id=>!S.open[key(k,id)]&&!S.perm[key(k,id)]).length,0);
// never more tokens than there are things left to spend them on
export const tokens=()=>Math.max(0,Math.min(START+rank().l-1-S.sp,left()));
export const locked=()=>Object.keys(REQ).flatMap(k=>Object.keys(REQ[k]).map(id=>[k,id,REQ[k][id]])).sort((a,b)=>a[2]-b[2]);
export function buy(k,id){if(has(k,id)||rank().l<reqOf(k,id)||tokens()<1)return false;S.open[key(k,id)]=1;S.sp++;flush();return true}
export function keep(k,id){if(S.pt<1||S.perm[key(k,id)])return false;S.perm[key(k,id)]=1;S.pt--;flush();return true}
export const permOf=(k,id)=>!!S.perm[key(k,id)],permLeft=()=>S.pt;
export const master=()=>S.pr>=MAXP;
// ---- name colours: one at master level 100 and another every 100 levels after it, without end ----
const HUE=['#ffd24a','#7cf08a','#6aa8ff','#c79bff','#ff8ad0','#ffa04a','#3ff0d0','#ff6a6a','#f4f7ff'],HN=['Gold','Green','Blue','Violet','Pink','Orange','Turquoise','Red','Silver'];
export const tier=()=>master()?Math.floor(rank().l/100):0;
export const colorOf=t=>{if(!t)return null;if(t<=9)return{n:HN[t-1],c:HUE[t-1]};if(t===10)return{n:'Rainbow',g:'linear-gradient(90deg,#ff6a6a,#ffa04a,#ffd24a,#7cf08a,#6aa8ff,#c79bff)'};const i=t-11,a=i%9,b=(a+1+Math.floor(i/9)%8)%9;return{n:`${HN[a]} and ${HN[b].toLowerCase()}`,g:`linear-gradient(90deg,${HUE[a]} 20%,${HUE[b]} 80%)`}};
export const color=()=>{const t=tier();return S.tc===null||S.tc===undefined?t:Math.min(t,S.tc)},setColor=t=>{S.tc=t===tier()?null:t;flush()};
// ---- starting over. The old save is kept so it can be brought back ----
export function reset(P){save('im_reset',{xp:xp.x,S:JSON.parse(JSON.stringify(S)),P:JSON.parse(JSON.stringify(P))});for(const k in S)delete S[k];Object.assign(S,NEW());xp.x=0;news=[];flush()}
export const oldSave=()=>{const o=load('im_reset',null);return o&&o.S&&o.P?o:null};
export function undoReset(){const o=oldSave();if(!o)return null;for(const k in S)delete S[k];Object.assign(S,NEW(),o.S);xp.x=o.xp;flush();try{localStorage.removeItem('im_reset')}catch(e){}return o.P}
export const canPrestige=()=>rank().l>=MAXL&&S.pr<MAXP;
export function doPrestige(){if(!canPrestige())return false;S.pr++;S.pt++;S.ad++;S.sp=0;xp.x=0;for(const k in S.open)if(/^[gpwltk]:/.test(k))delete S.open[k];flush();return true}

// ---- weapon levels: every gun works through its own list of attachments ----
const G0=()=>({x:0,k:0,h:0,o:0,l:0,d:0,na:0,np:0,ob:0});
export const gun=id=>Object.assign(G0(),S.g[baseOf(id)]);
const ORD=['reflex','quick','grip','supp','holo','brake','tknife','stock','fast','cpu','vzoom','acog','gl','laser','bipod','ext','long','hybrid','fmj','taped','rapid','key','hcal','tf','dual','dw','mms','sel'];
export const attsOf=id=>ORD.filter(k=>canAtt(k,baseOf(id)));
const wx=l=>300*(l-1)+60*(l-1)*(l-1),wmax=id=>attsOf(id).length+1;
const wl=(id,x)=>{const m=wmax(id);let l=1;while(l<m&&x>=wx(l+1))l++;return l};
export const wlevel=id=>{const x=gun(id).x,m=wmax(id),l=wl(id,x);return{l,m,p:l>=m?1:(x-wx(l))/(wx(l+1)-wx(l))}};
// the attachment lists grew: whatever a gun had already earned stays open even though its place in the list moved
if((S.v||0)<2){const O=['reflex','quick','grip','supp','holo','stock','fast','cpu','acog','laser','ext','long','fmj','rapid','tf','sel'];for(const id in S.g)if(GUNS[id]){const A=O.filter(k=>canAtt(k,id)&&!(k==='acog'&&GUNS[id].cls==='Sniper')),x=gun(id).x;let l=1;while(l<A.length+1&&x>=wx(l+1))l++;for(let i=0;i<l-1;i++)S.open[`a:${id}:${A[i]}`]=1}if(S.v)S.v=2}
// the railgun gained a fast mag, which moved the attachments after it down by one
if((S.v||0)<3){if(S.g.rail){const A=attsOf('rail').filter(k=>k!=='fast'),x=gun('rail').x;let l=1;while(l<A.length+1&&x>=wx(l+1))l++;for(let i=0;i<l-1;i++)S.open['a:rail:'+A[i]]=1}if(S.v)S.v=3}
export const attReq=(id,a)=>attsOf(id).indexOf(a)+2;
export const hasAtt=(id,a)=>everything()||!!S.open[`a:${baseOf(id)}:${a}`]||wlevel(id).l>=attReq(id,a);

// ---- camos ----
const T=(f,n,t)=>({f,n,t});
export function camoReq(id,c){const cl=GUNS[id].cls,i=['desert','wood','arctic','tiger'].indexOf(c),sn=cl==='Sniper';
  if(i>=0)return (cl==='Launcher'||cl==='Special')?T('k',[3,8,15,25][i],'kills'):cl==='Shotgun'?T('k',[10,25,45,75][i],'kills'):sn?T('o',[5,15,30,50][i],'one-shot kills'):T('h',[5,15,30,50][i],'headshots');
  if(c==='carbon')return cl==='Assault rifle'||cl==='LMG'||sn?T('l',10,'longshots'):T('d',(cl==='Launcher'||cl==='Special')?3:10,'double kills');
  if(c==='cherry')return (cl==='Launcher'||cl==='Special')?T('np',15,'kills with no perks on'):T('na',sn?25:50,'kills with no attachments');
  return null}
const BASE=['desert','wood','arctic','tiger','carbon','cherry'];
const earned=(id,c)=>{const q=camoReq(id,c);return!!q&&gun(id)[q.f]>=q.n};
const golds=id=>BASE.every(c=>earned(id,c));
const sibs=id=>Object.keys(GUNS).filter(k=>!GUNS[k].streak&&GUNS[k].cls===GUNS[id].cls);
// the mastery camos come after gold: the whole class, then every gun there is, and one just for sticking with it
const PLAT=250,OBS=300,ALLG=()=>Object.keys(GUNS).filter(k=>!GUNS[k].streak);export const MAST=['gold','diamond','platinum','damascus','obsidian'];
export const hasCamo=(id,c)=>!c||c==='none'||everything()||!!S.open[`c:${baseOf(id)}:${c}`]||(c==='gold'?golds(id):c==='diamond'?sibs(id).every(golds):c==='platinum'?sibs(id).every(golds)&&gun(id).k>=PLAT:c==='damascus'?ALLG().every(golds):c==='obsidian'?golds(id)&&gun(id).ob>=OBS:earned(id,c));
export function camoText(id,c){if(c==='none')return'';if(c==='gold')return`${BASE.filter(b=>earned(id,b)).length} of ${BASE.length} other camos on this gun`;if(c==='platinum'){const L=sibs(id);return`Gold on ${L.filter(golds).length} of ${L.length} ${plural(GUNS[id].cls)}, ${Math.min(PLAT,gun(id).k)} of ${PLAT} kills`}if(c==='damascus')return`Gold on ${ALLG().filter(golds).length} of ${ALLG().length} guns`;if(c==='obsidian')return`${Math.min(OBS,gun(id).ob)} of ${OBS} kills after gold`;if(c==='diamond'){const L=sibs(id);return`Gold on ${L.filter(golds).length} of ${L.length} ${plural(GUNS[id].cls)}`}const q=camoReq(id,c);return`${Math.min(q.n,gun(id)[q.f])} of ${q.n} ${q.t}`}
export const plural=c=>({'Assault rifle':'assault rifles',SMG:'SMGs',LMG:'LMGs',Shotgun:'shotguns',Sniper:'snipers',Pistol:'pistols',Launcher:'launchers',Special:'specials'}[c]||c);
export const camoDone=id=>[...BASE,...MAST].filter(c=>hasCamo(id,c)).length;

// ---- challenges, each with three tiers. The first tier also earns a calling card ----
export const CH=[['k','Marksman','Get kills',[50,300,1500]],['h','Clean cut','Get headshots',[20,100,500]],['l','Reach out','Get longshots',[10,60,300]],['o','One and done','Get one-shot sniper kills',[20,100,400]],['w','Through and through','Kill through cover',[5,30,150]],['m','Up close','Get knife or axe kills',[10,60,300]],['b','Loud exit','Get explosive kills',[10,60,300]],['d','Back to back','Get double kills',[10,60,300]],['s5','Bloodthirsty','Get five kills without dying',[3,20,100]],['s10','Merciless','Get ten kills without dying',[1,8,40]],['ks','Air support','Get kills with scorestreaks',[10,75,400]],['c','On the line','Call in scorestreaks',[10,60,300]],['t','Show-off','Land trickshots',[3,20,100]],['i','Outbreak','Get kills as the infected',[10,60,300]],['win','Winner','Win matches',[3,20,100]],['g','Goldsmith','Earn gold camos',[1,5,20]]].map(([id,n,d,t])=>({id,n,d,t}));
const CXP=[750,2000,5000],TIER=['I','II','III'];
export const chTier=c=>S.ch[c.id]||0,chAt=c=>S.s[c.id]||0,tierName=i=>TIER[i],tierXp=i=>CXP[i];
export const card=()=>S.card,setCard=id=>{S.card=id;flush()},hasCard=id=>!id||everything()||(S.ch[id]||0)>0;

// ---- telling the player ----
let say=()=>{};export const onNews=f=>{say=f};export let news=[];
const tell=(kind,a,b,ic)=>{news.push({kind,a,b,ic});say({kind,a,b,ic})};
export function add(n){if(!(n>0))return;const a=rank().l;xp.x=master()?xp.x+Math.round(n):Math.min(TOP,xp.x+Math.round(n));dirty=1;const b=rank().l;for(let l=a+1;l<=b;l++){keys(2);if(l===20||l===30||l===40){S.ad++;tell('drop','Advanced supply drop','Three items. Open it in Barracks')}const L=locked().filter(q=>q[2]===l&&!has(q[0],q[1])).map(q=>nameOf(q[0],q[1]));tell('lvl',`Level ${l}`,everything()||!left()?'':L.length?`1 unlock token. New: ${L.join(', ')}`:'1 unlock token',l);if(master()&&l%100===0)tell('tag',`${colorOf(l/100).n} name tag`,`Master level ${l}. It is on your name now`,l/100)}if(b>a){if(b===MAXL&&S.pr<MAXP)tell('pr','Prestige ready','Open Barracks to start over with a new badge');flush()}}
function count(id,n=1){S.s[id]=(S.s[id]||0)+n;const c=CH.find(q=>q.id===id);if(!c)return;for(let t=S.ch[id]||0;t<3&&S.s[id]>=c.t[t];t=S.ch[id]){S.ch[id]=t+1;tell('ch',`${c.n} ${TIER[t]}`,`+${CXP[t].toLocaleString()} XP${t?'':' and a calling card'}`);add(CXP[t])}}

// ---- supply drops ----
// Earned by playing and nothing else. Every one holds three different items, at least one of them a weapon variant. An advanced one has better odds and at least one Professional or Elite item.
export const EVERY=480;
// Iron Keys: one for every minute and a half in a match, more for seeing it through, for winning, for levelling up and for
// items you had already. They buy drops. There is no other way to get them and nothing else to spend them on.
export const KEYT=90,COST={n:10,a:30};const DKEY=[1,2,5];let mt=0,mk=0;const keys=n=>{S.ik+=n;mk+=n;dirty=1};
export const wallet=()=>({k:S.ik,p:S.kt/KEYT,left:KEYT-S.kt});
export function buyDrop(t){if(S.ik<COST[t])return false;S.ik-=COST[t];t==='a'?S.ad++:S.dr++;flush();return true}
const RAR=[[.62,.29,.09],[.44,.41,.15]],DUP=[500,1000,2500];
export const drops=()=>({n:S.dr,a:S.ad,p:S.dt/EVERY,left:EVERY-S.dt,xp:S.bx,fast:S.bf,cs:S.cs}),varN=b=>varsOf(b).filter(hasVar).length,varAll=()=>Object.keys(S.vr).length;
// ---- what you wear and do ----
{const E=NEW().eq;S.eq={...E,...S.eq};for(const k in WEAR){const ok=q=>Object.hasOwn(WEAR[k],q);if(k==='gest'||k==='emote'){const a=Array.isArray(S.eq[k])?S.eq[k]:[];S.eq[k]=[0,1,2].map(i=>ok(a[i])?a[i]:E[k][i])}else if(!ok(S.eq[k]))S.eq[k]=E[k]}}
export const hasW=(s,k)=>WEAR[s][k].free||everything()||!!S.it[s+':'+k],eq=()=>S.eq,wearN=()=>Object.keys(S.it).length;
const on=(s,k)=>hasW(s,k)?k:Object.keys(WEAR[s])[0];
export const look=()=>packW({head:on('head',S.eq.head),face:on('face',S.eq.face),fit:on('fit',S.eq.fit),glove:on('glove',S.eq.glove),back:on('back',S.eq.back),em:on('emote',S.eq.emote[0])});
export const moves=s=>S.eq[s].map(k=>on(s,k));
export function putW(s,k,i=0){if(!hasW(s,k))return false;if(s==='gest'||s==='emote'){const L=S.eq[s],j=L.indexOf(k);if(j>=0)L[j]=L[i];L[i]=k}else S.eq[s]=k;flush();return true}
const roll=W=>{let q=Math.random();for(let i=0;i<3;i++)if((q-=W[i])<0)return i;return 0},one=L=>L[Math.random()*L.length|0];
export function openDrop(adv){if(adv?S.ad<1:S.dr<1)return null;adv?S.ad--:S.dr--;const n=3,out=[],B=Object.keys(GUNS).filter(k=>!GUNS[k].streak),mine=B.filter(k=>has('g',k)),got=new Set();
  for(let i=0;i<n;i++){let t=roll(RAR[adv?1:0]);if(adv&&i===n-1&&!out.some(o=>o.t>0))t=Math.max(1,t);
    let z=Math.random();if(z>=.85&&got.has('boost'))z=Math.random()*.85;if(i&&z>=.45&&z<.85){let id;for(let k=0;k<40;k++){id=one(ALLW.filter(q=>{const[s,w]=q.split(':');return WEAR[s][w].t===t}));if(!got.has(id)&&(k>3||!S.it[id]))break}const dup=!!S.it[id];got.add(id);if(dup){add(DUP[t]);keys(DKEY[t])}else S.it[id]=1;out.push({k:'wear',t,id,dup,ik:dup?DKEY[t]:0,xp:dup?DUP[t]:0})}
    else if(!i||z<.45){let id;for(let k=0;k<40;k++){const b=one(Math.random()<.6?mine:B);id=one(varsOf(b).filter(v=>GUNS[v].tier===t));if(!got.has(id)&&(k>3||!S.vr[id]))break}const dup=!!S.vr[id];got.add(id);if(dup){add(DUP[t]);keys(DKEY[t])}else S.vr[id]=1;out.push({k:'var',t,id,dup,ik:dup?DKEY[t]:0,xp:dup?DUP[t]:0,open:has('g',baseOf(id))})}
    else{got.add('boost');const m=[15,30,45][t],r=Math.random();if(r<.4){S.bx+=m*60;out.push({k:'xp',t,m})}else if(r<.75){S.bf+=m*60;out.push({k:'fast',t,m})}else{S.cs=one([['uav','seek','rc'],['cuav','sentry','care'],['strike','guard','heli']][t]);out.push({k:'streak',t,id:S.cs})}}}
  flush();return out}
// a scorestreak from a drop waits for the next match that allows them
export function takeStreak(){const s=S.cs;if(s){S.cs='';flush()}return s}

// ---- the match ----
let hw=0,run=0,last=-9,t0=0,got=0;
export function begin(){mt=mk=0;hw=0;run=0;last=-9;got=0;news=[]}
export function tick(sc,dt){if(sc>hw){const d=sc-hw;hw=sc;got+=d;add(d*(S.bx>0?2:1))}
  mt+=dt;S.kt+=dt;if(S.kt>=KEYT){S.kt-=KEYT;keys(1)}
  // a drop comes with time played, twice as fast under Rapid supply
  if(S.bx>0)S.bx=Math.max(0,S.bx-dt);S.dt+=dt*(S.bf>0?2:1);if(S.bf>0)S.bf=Math.max(0,S.bf-dt);if(S.dt>=EVERY){S.dt-=EVERY;S.dr++;dirty=1;tell('drop','Supply drop earned','Three items. Open it in Barracks')}dirty=1;t0+=dt;if(t0>6){t0=0;if(dirty)flush()}}
export const died=()=>{run=0;count('dth')},called=()=>count('c');
// one of the player's own kills. o: what did it. party: the mode handed out the gun, so it earns no weapon progress
export function kill(o,w,perks,time,party,foe){o={...o,gun:baseOf(o.gun||'')};dirty=1;count('k');run++;const dbl=time-last<4.2;last=time;if(dbl)count('d');if(run===5)count('s5');if(run===10)count('s10');if(o.wall)count('w');if(o.tn)count('t');if(foe)count('i');
  if(o.gun==='knife'||o.gun==='axe')count('m');else if(o.streak)count('ks');else if(o.gun==='frag'||o.gun==='semtex'||o.gun==='harpoon'||['comet','talon','betty','c4','claymore','ugl'].includes(o.gun))count('b');
  const g=GUNS[o.gun];if(!g||g.streak)return;if(o.head)count('h');if(o.dist>32)count('l');if(g.cls==='Sniper'&&o.full)count('o');if(party)return;
  const id=o.gun,s=S.g[id]=gun(id),l0=wlevel(id).l,c0=Object.keys(CAMOS).filter(c=>hasCamo(id,c)),was=golds(id);
  s.k++;if(was)s.ob++;s.x+=100+(o.head?25:0);if(o.head)s.h++;if(o.full)s.o++;if(o.dist>32)s.l++;if(dbl)s.d++;if(!w||!w.atts.length)s.na++;if(!perks)s.np++;
  if(!everything()){const l1=wlevel(id).l;for(let l=l0+1;l<=l1;l++)tell('gun',`${g.name} level ${l}`,`${ATTS[attsOf(id)[l-2]].name} unlocked`,attsOf(id)[l-2]);for(const c in CAMOS)if(!c0.includes(c)&&hasCamo(id,c))tell('camo',`${CAMOS[c]} camo`,`Unlocked for the ${g.name}`,c)}
  if(!was&&golds(id))count('g')}
export function finish(win,sc){const b=Math.round(Math.max(0,sc)*(win?.25:.1));count('mt');if(win)count('win');if(mt>=90)keys(win?3:1);add(b);const k=mk;flush();return{got:got+b,bonus:b,keys:k}}

// ---- classes ----
// what a player already has on when this starts stays theirs, attachments and camos included
export function grandfather(P){if(S.v)return;S.v=3;const o=S.open;for(const c of P.cls){for(const l of[c.p,c.s])if(l){if(reqOf('g',l.id))o['g:'+l.id]=1;for(const a of l.atts||[])o[`a:${l.id}:${a}`]=1;if(l.camo&&l.camo!=='none')o[`c:${l.id}:${l.camo}`]=1}for(const p of c.perks)if(reqOf('p',p))o['p:'+p]=1;for(const w of c.wild)if(reqOf('w',w))o['w:'+w]=1;if(c.leth&&reqOf('l',c.leth))o['l:'+c.leth]=1;if(c.tac&&reqOf('t',c.tac))o['t:'+c.tac]=1}for(const k of P.streaks)if(reqOf('k',k))o['k:'+k]=1;flush()}
// take off anything that is not unlocked
export function fit(P){for(const c of P.cls){for(const w of['p','s']){const l=c[w];if(!l)continue;if(l.id.includes('.')&&!has('g',l.id))l.id=baseOf(l.id);if(!has('g',l.id)){c[w]={id:w==='p'?'mako':'viper',atts:[],camo:'none'};continue}l.atts=(l.atts||[]).filter(a=>hasAtt(l.id,a));if(!hasCamo(l.id,l.camo))l.camo='none'}c.perks=c.perks.filter(p=>has('p',p));c.wild=c.wild.filter(w=>has('w',w));if(c.leth&&!has('l',c.leth))c.leth='frag';if(c.tac&&!has('t',c.tac))c.tac='stun'}
  P.streaks=P.streaks.filter(k=>has('k',k));for(const k of['uav','seek','care','strike'])if(P.streaks.length<3&&!P.streaks.includes(k))P.streaks.push(k)}
export const debug={S,xp,flush};
