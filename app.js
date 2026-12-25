// Iron Meridian: installing, updates, offline play and credits.
{
  const $ = i => document.getElementById(i), web = location.protocol === 'https:', local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), file = location.protocol === 'file:';
  const say = t => { $('appNote').textContent = t; }, standalone = matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: fullscreen)').matches && !document.fullscreenElement || navigator.standalone;
  $('credits').onclick = () => $('about').showModal(); $('aboutDone').onclick = () => $('about').close();
  if ((web || local) && 'serviceWorker' in navigator) {
    $('getIt').hidden = false; let ask = null; const btn = $('install');
    if (standalone) { btn.hidden = $('zip').hidden = true; say('Installed. It plays without the internet, and new versions arrive when you are online.'); }
    addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
    addEventListener('appinstalled', () => { btn.hidden = true; say('Installed. Look for Iron Meridian with your other apps.'); });
    btn.onclick = async () => { if (ask) { ask.prompt(); await ask.userChoice; ask = null; } else say(/iPhone|iPad|Macintosh.*Mobile/.test(navigator.userAgent) ? 'On iPhone or iPad: tap Share, then Add to Home Screen. You need a controller to play there.' : 'In Chrome or Edge, use the install icon in the address bar. In other browsers, use the zip.'); };
    const had = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.register('sw.js').then(r => {
      const ready = w => { if (!navigator.serviceWorker.controller) return; $('update').hidden = false; $('update').onclick = () => w.postMessage('update'); };
      if (r.waiting) ready(r.waiting);
      r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed') ready(w); }); });
      setInterval(() => r.update().catch(() => { }), 36e5);
    }).catch(() => { });
    let once = false; navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !once) { once = true; location.reload(); } });
  } else if (file) say('This is the downloaded copy. It plays without the internet.');
}
