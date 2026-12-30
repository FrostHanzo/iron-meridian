// Playing with friends. One player hosts; everyone else connects straight to them with WebRTC, so no game server is needed.
// The free PeerJS cloud only introduces players to each other: it passes the connection details along and then drops out.
const AB='BCDFGHJKMNPQRSTVWXZ23456789',PRE='ironmeridian-',rnd=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),b=>AB[b%AB.length]).join('');
const SIG=()=>globalThis.__sig||{url:'wss://0.peerjs.com/peerjs',ice:[{urls:['stun:stun.l.google.com:19302','stun:stun.cloudflare.com:3478']},{urls:['turn:eu-0.turn.peerjs.com:3478','turn:us-0.turn.peerjs.com:3478'],username:'peerjs',credential:'peerjsp'}]};
export const MAXP=8,SITE='https://frosthanzo.github.io/iron-meridian/';
export const cleanCode=s=>String(s||'').toUpperCase().replace(/^.*JOIN=/,'').replace(/[^A-Z0-9]/g,'').slice(0,5);
export const cleanName=s=>String(s||'').replace(/[\u0000-\u001f<>\u200b-\u200f\u202a-\u202e]/g,'').replace(/\s+/g,' ').trim().slice(0,14)||'Player';
// the short tag and name colour somebody has earned, checked because it comes from outside
export const cleanTag=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,4);
const okTag=t=>t&&typeof t==='object'?{g:cleanTag(t.g),c:Math.max(0,Math.min(999,Math.floor(+t.c)||0))}:null;
// st: off, opening, host, joining, in. live is true while a shared match is running.
export const NET={on:false,host:false,cl:false,live:false,st:'off',code:'',err:'',name:'Player',tag:null,ver:'1',peers:new Map(),up0:null,lobby:null,split:false,playing:false,
  hooks:{msg(){},bin(){},join(){},leave(){},lost(){},change(){}}};
let ws=null,beat=0,wsId='',tok='',retry=0,gen=0;
const say=(s,e='')=>{NET.st=s;NET.err=e;NET.hooks.change()};
function dial(id,on,fail){const g=gen,S=SIG();wsId=id;let up=false,s;try{s=new WebSocket(`${S.url}?key=peerjs&id=${id}&token=${tok}&version=1.5.4`)}catch(e){fail('net');return}ws=s;
  const t=setTimeout(()=>{if(!up&&g===gen){s.onclose=null;s.close();fail('net')}},12000);
  s.onmessage=e=>{if(g!==gen)return;let m;try{m=JSON.parse(e.data)}catch(_){return}if(m.type==='OPEN'){up=true;retry=0;clearTimeout(t);clearInterval(beat);beat=setInterval(()=>{if(s.readyState===1)s.send('{"type":"HEARTBEAT"}')},5000);on('open')}else if(m.type==='ID-TAKEN'){clearTimeout(t);s.onclose=null;s.close();fail('taken')}else on(m.type,m)};
  s.onclose=()=>{clearTimeout(t);if(g!==gen)return;if(!up)fail('net');else on('closed')}}
const post=(type,dst,payload)=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify({type,payload,dst}))};
// the service only passes on messages laid out exactly the way the PeerJS library writes them
class Peer{constructor(rid,out,cid){this.rid=rid;this.cid=cid||'dc_'+rnd(11).toLowerCase();this.name='Player';this.open=false;this.gone=false;this.cand=[];const pc=this.pc=new RTCPeerConnection({iceServers:SIG().ice});
    // e: ordered messages that must arrive. s: positions, where a late one is worthless.
    this.e=pc.createDataChannel('e',{negotiated:true,id:0});this.s=pc.createDataChannel('s',{negotiated:true,id:1,ordered:false,maxRetransmits:0});this.s.binaryType='arraybuffer';
    pc.onicecandidate=e=>{if(e.candidate&&e.candidate.candidate&&this.told)post('CANDIDATE',rid,{candidate:e.candidate.toJSON(),type:'data',connectionId:this.cid})};pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')this.end()};
    this.e.onopen=()=>{this.open=true;this.onopen&&this.onopen()};this.e.onclose=()=>this.end();this.e.onmessage=e=>{if(this.gone)return;let m;try{m=JSON.parse(e.data)}catch(_){return}try{got(this,m)}catch(x){console.error(x)}};this.s.onmessage=e=>{if(this.gone)return;try{if(typeof e.data==='string')got(this,JSON.parse(e.data));else NET.hooks.bin(this,e.data)}catch(x){console.error(x)}};
    if(out)(async()=>{await pc.setLocalDescription(await pc.createOffer());await this.ways();post('OFFER',rid,{sdp:pc.localDescription.toJSON(),type:'data',connectionId:this.cid,label:this.cid,reliable:true,serialization:'json'})})().catch(()=>this.end())}
  // give the browser a moment to find its addresses, so the first message already holds them; stragglers follow one by one
  ways(){return new Promise(r=>{const pc=this.pc,f=()=>{this.told=1;r()};if(pc.iceGatheringState==='complete')return f();const t=setTimeout(f,1500);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);f()}})})}
  async take(type,p){try{if(p.sdp){await this.pc.setRemoteDescription(p.sdp);this.set=1;for(const c of this.cand.splice(0))await this.pc.addIceCandidate(c);if(type==='OFFER'){await this.pc.setLocalDescription(await this.pc.createAnswer());await this.ways();post('ANSWER',this.rid,{sdp:this.pc.localDescription.toJSON(),type:'data',connectionId:this.cid})}}else if(p.candidate){if(this.set)await this.pc.addIceCandidate(p.candidate);else this.cand.push(p.candidate)}}catch(e){console.warn('connect',e.message)}}
  send(m){if(this.open&&!this.gone)try{this.e.send(JSON.stringify(m))}catch(_){}}
  fast(d){if(!this.gone&&this.s.readyState==='open'&&this.s.bufferedAmount<6e4)try{this.s.send(d)}catch(_){}}
  end(){if(this.gone)return;this.gone=true;this.open=false;try{this.pc.close()}catch(_){}lost(this)}}
function lost(p){if(NET.cl){if(p===NET.up0){const was=NET.st;stop();say('off',was==='in'?'The host left, or the connection dropped.':'Could not connect. One of the two networks may be blocking direct connections.');NET.hooks.lost()}}
  else if(NET.peers.get(p.rid)===p){NET.peers.delete(p.rid);if(p.ok){NET.hooks.leave(p);share()}NET.hooks.change()}}
// the lobby everyone sees
export const people=()=>NET.host?[{name:NET.name,host:1,tg:NET.tag},...friends().map(p=>({name:p.name,rid:p.rid,tg:p.tg}))]:NET.lobby?NET.lobby.people:[];
export const friends=()=>[...NET.peers.values()].filter(p=>p.ok&&!p.gone);
let sel0={};export function share(sel){if(sel)sel0={map:sel.map,mode:sel.mode,rules:sel.rules||{}};if(!NET.host)return;const L=people().map(p=>({name:p.name,host:p.host,tg:p.tg}));friends().forEach((p,i)=>p.send({t:'lob',people:L,you:i+1,split:NET.split,playing:NET.playing,...sel0}))}
function got(p,m){if(NET.host){
    if(m.t==='hi'){if(p.ok)return;if(m.ver!==NET.ver){p.send({t:'no',why:'You have different versions of the game. Both of you reload it, or restart the app, to get the newest one.'});setTimeout(()=>p.end(),600);return}if(friends().length>=MAXP-1){p.send({t:'no',why:'That lobby is full.'});setTimeout(()=>p.end(),600);return}
      let n=cleanName(m.name),k=2;const b=n.slice(0,12);while(people().some(q=>q.name===n))n=b+' '+k++;p.name=n;p.tg=okTag(m.tg);p.ok=true;share();NET.hooks.join(p);NET.hooks.change();return}
    if(!p.ok)return;if(m.t==='tag'){p.tg=okTag(m.tg);share();NET.hooks.change();return}}
  else{if(m.t==='lob'){if(Array.isArray(m.people))for(const q of m.people)q.tg=okTag(q.tg);NET.lobby=m;if(NET.st!=='in')say('in');else NET.hooks.change();return}if(m.t==='no'){const w=m.why;stop();say('off',String(w).slice(0,160));NET.hooks.lost();return}}
  NET.hooks.msg(p,m)}
const CANT='Could not reach the online service. If you are playing inside Claude, use the website or the Windows app instead.';
export function host(name){stop();const g=++gen;NET.name=cleanName(name);NET.on=NET.host=true;tok=rnd(10);let tries=0;const open=()=>{NET.code=rnd(5);dial(PRE+NET.code,on,fail)};
  const fail=w=>{if(g!==gen)return;if(w==='taken'&&NET.st!=='host'&&tries++<4)open();else if(NET.st==='host')again();else{stop();say('off',CANT)}};const again=()=>setTimeout(()=>{if(g===gen)dial(PRE+NET.code,on,fail)},Math.min(15000,1500*++retry));
  const on=(k,m)=>{if(k==='open'){if(NET.st!=='host')say('host')}else if(k==='closed')again();else if(k==='OFFER'){if(NET.peers.size>14||NET.peers.has(m.src))return;const p=new Peer(m.src,0,String(m.payload.connectionId).slice(0,40));NET.peers.set(m.src,p);setTimeout(()=>{if(!p.ok&&!p.gone)p.end()},25000);p.take(k,m.payload)}else if(k==='CANDIDATE'){const p=NET.peers.get(m.src);if(p)p.take(k,m.payload)}};
  say('opening');open()}
export function join(code,name){code=cleanCode(code);if(code.length!==5){say('off','A code is five letters and numbers.');return}stop();const g=++gen;NET.name=cleanName(name);NET.on=NET.cl=true;NET.code=code;tok=rnd(10);const hid=PRE+code;let p=null;
  const fail=()=>{if(g===gen){stop();say('off',CANT)}};say('joining');
  dial('im'+rnd(14),(k,m)=>{if(k==='open'){p=NET.up0=new Peer(hid,1);p.onopen=()=>p.send({t:'hi',name:NET.name,ver:NET.ver,tg:NET.tag});setTimeout(()=>{if(g===gen&&NET.st==='joining')p.end()},22000)}else if(k==='EXPIRE'&&!(p&&p.open)){stop();say('off','No lobby has that code. Check it with your friend, and make sure they are still hosting.')}else if((k==='ANSWER'||k==='CANDIDATE')&&p&&m.src===hid)p.take(k,m.payload)},fail)}
export function setTag(t){if(NET.tag&&NET.tag.g===t.g&&NET.tag.c===t.c)return;NET.tag=t;if(NET.host)share();else if(NET.st==='in'&&NET.up0)NET.up0.send({t:'tag',tg:t})}
export function stop(){gen++;clearInterval(beat);const w=ws;ws=null;if(w){w.onclose=null;try{w.close()}catch(_){}}const P=[...NET.peers.values(),NET.up0].filter(Boolean);NET.peers.clear();NET.up0=null;for(const p of P){p.gone=true;p.open=false;try{p.pc.close()}catch(_){}}NET.on=NET.host=NET.cl=NET.live=NET.playing=false;NET.code='';NET.lobby=null;NET.st='off';NET.err=''}
export const leave=()=>{stop();say('off')};
export const kick=rid=>{const p=NET.peers.get(rid);if(p){p.send({t:'no',why:'The host removed you from the lobby.'});setTimeout(()=>p.end(),300)}};
addEventListener('pagehide',()=>{if(NET.on)stop()});
