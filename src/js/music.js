// Menu music: an original dance track, 128 beats a minute in F minor. It only plays while a menu page is open.
// The file holds a second of the loop on either end, so the loop points sit inside the sound and there is no gap.
let ctx=null,gain=null,src=null,buf=null,busy=false,want=false,lvl=.5;const LEN=60;
async function get(){const d=(await import('./music-data.js')).default,s=atob(d),b=new Uint8Array(s.length);for(let i=0;i<s.length;i++)b[i]=s.charCodeAt(i);return ctx.decodeAudioData(b.buffer)}
function apply(){if(!ctx)return;const on=want&&lvl>0&&!document.hidden,t=ctx.currentTime;if(on&&!buf){if(!busy){busy=true;get().then(b=>{buf=b;apply()}).catch(e=>console.warn('music',e))}return}
  if(on&&!src){src=ctx.createBufferSource();src.buffer=buf;src.loop=true;src.loopStart=1;src.loopEnd=1+LEN;src.connect(gain);src.start(0,1)}
  gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(on?lvl*.6:0,t,on?.35:.15);if(!on&&src){const s=src;src=null;try{s.stop(t+1)}catch(e){}}}
export const music={use(c,out){if(ctx)return;ctx=c;gain=c.createGain();gain.gain.value=0;gain.connect(out);apply()},menu(on){if(on!==want){want=on;apply()}},level(v){lvl=v;apply()},get on(){return!!src}};
document.addEventListener('visibilitychange',apply);
