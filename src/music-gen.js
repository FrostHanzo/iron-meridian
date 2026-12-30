// Menu music. An original dance track, 128 beats a minute in F minor, built from oscillators and noise, so there is no recording in it.
// It is worked out once in the background (about a minute long) and then loops for as long as the menu is open.
const BPM=128,B=60/BPM,BAR=B*4,BARS=32,LEN=BARS*BAR,hz=m=>440*2**((m-69)/12);
// four chords, two bars each: F minor, D flat, A flat, E flat
const CH=[[53,60,63,68,72],[49,56,60,65,68],[56,60,63,68,72],[51,58,61,67,70]],ROOT=[29,25,32,27];
// sixteenth-note patterns
const STAB='x..x..x...x..x..',BASS='..x...x...x...xx';
const LEAD=[[72,0,0,75,0,0,72,0,68,0,0,70,0,0,72,0],[72,0,0,75,0,0,77,0,75,0,0,72,0,0,70,0],[68,0,0,72,0,0,70,0,68,0,0,65,0,0,68,0],[68,0,0,72,0,0,75,0,72,0,0,70,0,0,68,0],
  [72,0,0,75,0,0,72,0,75,0,0,77,0,0,80,0],[79,0,0,77,0,0,75,0,72,0,0,75,0,0,72,0],[70,0,0,75,0,0,74,0,70,0,0,67,0,0,70,0],[74,0,0,75,0,0,74,0,72,0,70,0,68,0,67,0]];
async function render(sr=44100){const C=new OfflineAudioContext(2,Math.ceil((LEN+3)*sr),sr),mst=C.createGain();mst.gain.value=.5;{const h=C.createBiquadFilter(),m=C.createBiquadFilter();h.type='highshelf';h.frequency.value=3200;h.gain.value=6;m.type='peaking';m.frequency.value=1500;m.Q.value=.6;m.gain.value=2.5;mst.connect(m);m.connect(h);h.connect(C.destination)}
  const G=(v,to)=>{const g=C.createGain();g.gain.value=v;g.connect(to);return g},F=(type,f,q,to)=>{const n=C.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;n.connect(to);return n},pan=(v,to)=>{const p=C.createStereoPanner();p.pan.value=v;p.connect(to);return p};
  const nb=C.createBuffer(1,sr*4,sr),nd=nb.getChannelData(0);let seed=7;for(let i=0;i<nd.length;i++){seed=seed*16807%2147483647;nd[i]=seed/1073741823.5-1}
  // room and echo
  const rv=C.createConvolver(),ib=C.createBuffer(2,sr*2.4|0,sr);for(let c=0;c<2;c++){const d=ib.getChannelData(c);for(let i=0;i<d.length;i++){seed=seed*16807%2147483647;d[i]=(seed/1073741823.5-1)*Math.exp(-i/sr*2.6)}}rv.buffer=ib;rv.connect(G(.16,mst));
  const dl=C.createDelay(1);dl.delayTime.value=B*.75;const fb=G(.36,dl),dh=F('highpass',500,.5,fb);dl.connect(dh);dl.connect(G(.5,mst));
  // everything but the drums ducks under the kick
  const duck=G(1,mst),drums=G(1,mst);const kicks=[];for(let b=8*4;b<BARS*4;b++){if(b>=15*4&&b<16*4)continue;kicks.push(b*B)}
  for(const t of kicks){duck.gain.setValueAtTime(.16,t);duck.gain.linearRampToValueAtTime(1,t+B*.72)}
  const nz=(t,len,v,type,f,q,to,p=0)=>{const s=C.createBufferSource();s.buffer=nb;const g=C.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+len);s.connect(F(type,f,q,g));g.connect(p?pan(p,to):to);s.start(t,(t*1.37)%3);s.stop(t+len+.02)};
  const kick=(t,v=1)=>{const o=C.createOscillator(),g=C.createGain();o.frequency.setValueAtTime(190,t);o.frequency.exponentialRampToValueAtTime(52,t+.075);o.frequency.exponentialRampToValueAtTime(43,t+.3);g.gain.setValueAtTime(v,t);g.gain.setValueAtTime(v,t+.09);g.gain.exponentialRampToValueAtTime(.001,t+.33);o.connect(g);g.connect(drums);o.start(t);o.stop(t+.35);nz(t,.02,v*.35,'highpass',2500,.5,drums)};
  for(const t of kicks)kick(t,t<16*BAR?.5:.66);
  const clap=(t,v)=>{for(const d of[0,.011,.023])nz(t+d,.05,v*.5,'bandpass',1500,.9,drums);nz(t+.03,.19,v*.62,'bandpass',1750,.7,drums);nz(t+.03,.25,v*.2,'highpass',2600,.5,rv)};
  for(let b=16*4;b<BARS*4;b++)if(b%2)clap(b*B,1.05);for(let b=12*4;b<15*4;b++)if(b%2)clap(b*B,.36);
  for(let i=4*8;i<BARS*8;i++){const t=i*B/2,drop=t>=16*BAR;if(i%2)nz(t,drop?.12:.07,drop?.62:.32,'highpass',7800,.6,drums,.18);else if(drop)nz(t+B/4,.035,.26,'highpass',9500,.6,drums,-.3)}
  // the roll and the rise into the drop
  for(let i=0;i<48;i++){const t=(14+i/24)*BAR,s=i<16?2:1;if(i%s===0)nz(t,.09,.08+.30*(i/48)**1.4,'bandpass',1300+i*26,.7,drums)}
  {const s=C.createBufferSource();s.buffer=nb;s.loop=true;const f=C.createBiquadFilter();f.type='bandpass';f.Q.value=1.1;f.frequency.setValueAtTime(300,12*BAR);f.frequency.exponentialRampToValueAtTime(8500,16*BAR);const g=C.createGain();g.gain.setValueAtTime(.0001,12*BAR);g.gain.exponentialRampToValueAtTime(.26,16*BAR-.05);g.gain.linearRampToValueAtTime(0,16*BAR);s.connect(f);f.connect(g);g.connect(mst);s.start(12*BAR);s.stop(16*BAR+.05)}
  for(const t of[16*BAR,24*BAR]){nz(t,2.6,.34,'highpass',5200,.4,mst);nz(t,1.8,.2,'lowpass',240,.5,mst)}
  // wide saw chords: soft and closed at first, chopped and open in the drop
  const cf=F('lowpass',420,.8,duck);cf.connect(G(.55,rv));cf.frequency.setValueAtTime(380,0);cf.frequency.exponentialRampToValueAtTime(1300,8*BAR);cf.frequency.exponentialRampToValueAtTime(5200,15.9*BAR);cf.frequency.setValueAtTime(7600,16*BAR);cf.frequency.setValueAtTime(7600,31*BAR);cf.frequency.exponentialRampToValueAtTime(420,32*BAR);
  for(let s=0;s<BARS/2;s++){const t0=s*2*BAR,t1=t0+2*BAR,c=CH[s%4],drop=s>=8,g=C.createGain();g.connect(cf);
    if(drop){g.gain.setValueAtTime(0,t0);for(let i=0;i<32;i++)if(STAB[i%16]==='x'){const t=t0+i*B/4;g.gain.setValueAtTime(.15,t+.004);g.gain.linearRampToValueAtTime(.095,t+B*.42);g.gain.linearRampToValueAtTime(0,t+B*.62)}}
    else{g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(s<4?.12:.085,t0+.25);g.gain.setValueAtTime(s<4?.12:.085,t1-.2);g.gain.linearRampToValueAtTime(0,t1+.12)}
    for(const n of c)[-13,-5,0,6,12].forEach((d,i)=>{const o=C.createOscillator();o.type='sawtooth';o.frequency.value=hz(n);o.detune.value=d;o.connect(pan((i-2)*.42,g));o.start(t0);o.stop(t1+.15)})}
  // bass: a sub under a growl, off the beat so the kick has room
  const bf=F('lowpass',300,5,duck);for(let i=8*16;i<BARS*16;i++){const drop=i>=16*16;if(i>=15*16&&!drop||BASS[i%16]!=='x')continue;const t=i*B/4,r=ROOT[(i/32|0)%4]+12,g=C.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(drop?.23:.15,t+.006);g.gain.setValueAtTime(drop?.2:.13,t+B*.3);g.gain.linearRampToValueAtTime(0,t+B*.46);g.connect(bf);bf.frequency.setValueAtTime(drop?1500:500,t);bf.frequency.exponentialRampToValueAtTime(190,t+B*.44);
    for(const[ty,m,v]of[['sine',r,1],['sawtooth',r+12,.62],['square',r+12.08,.34]]){const o=C.createOscillator();o.type=ty;o.frequency.value=hz(m);o.connect(G(v,g));o.start(t);o.stop(t+B*.5)}}
  // plucked arpeggio, then the tune over the drop
  const pl=(t,n,len,v,ty,f,to)=>{const g=C.createGain(),q=F('lowpass',f,2,g);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0008,t+len);q.frequency.setValueAtTime(f,t);q.frequency.exponentialRampToValueAtTime(Math.max(300,f*.22),t+len);for(const d of[-7,7]){const o=C.createOscillator();o.type=ty;o.frequency.value=hz(n);o.detune.value=d;o.connect(q);o.start(t);o.stop(t+len+.02)}for(const x of to)g.connect(x)};
  const arp=G(1,duck),as=G(.32,dl),ld=G(1,duck),ls=G(.26,dl),lr=G(.5,rv),AP=[0,2,3,4,2,3,4,1];
  for(let i=0;i<16*16;i++){if(i%2&&i<4*16)continue;if(i>=15.5*16)break;const c=CH[(i/32|0)%4],k=i/256;pl(i*B/4,c[AP[i%8]]+12,.26,.17+.12*k,'sawtooth',900+3800*k,[arp,as])}
  for(let b=16;b<BARS;b++){const L=LEAD[b%8],hi=b>=24;L.forEach((n,i)=>{if(!n)return;const t=b*BAR+i*B/4;pl(t,n,.42,.40,'sawtooth',7800,[ld,ls,lr]);if(hi)pl(t,n+12,.34,.17,'square',7000,[ld,ls])})}
  const R=await C.startRendering();
  // fold the ringing tail back onto the start so the loop has no seam, then level it
  const n=Math.round(LEN*sr),O=new AudioBuffer({numberOfChannels:2,length:n,sampleRate:sr});let pk=0;for(let c=0;c<2;c++){const a=R.getChannelData(c),o=O.getChannelData(c);for(let i=0;i<n;i++){o[i]=Math.tanh((a[i]+(i<a.length-n?a[n+i]:0))*1.25);pk=Math.max(pk,Math.abs(o[i]))}}for(let c=0;c<2;c++){const o=O.getChannelData(c);for(let i=0;i<n;i++)o[i]*=.89/pk}return O}
export{render};
