
if ('serviceWorker' in navigator && location.protocol === 'https:' || location.hostname === '127.0.0.1') navigator.serviceWorker.register('sw.js').catch(() => 0);
{ let ask = null; const b = document.getElementById('install'); addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; b.hidden = false; }); addEventListener('appinstalled', () => { b.hidden = true; }); b.onclick = async () => { if (!ask) return; ask.prompt(); await ask.userChoice; ask = null; b.hidden = true; }; }
{ const MINE = "⟦ver⟧", b = document.getElementById('update'); let last = Date.now();
  const look = async () => { if (Date.now() - last < 60000) return; last = Date.now(); try { const j = await (await fetch('version.json?t=' + last, {cache:'no-store'})).json(); if (typeof j.v === 'string' && j.v !== MINE) b.hidden = false; } catch (e) {} };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') look(); }); setInterval(look, 900000); setTimeout(() => { last = 0; look(); }, 8000); b.onclick = () => { b.textContent = 'Updating…'; location.reload(); }; }
