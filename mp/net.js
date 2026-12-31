(function (G) {
  const MP = G.MP;
  const LOCAL = /^(127\.0\.0\.1|localhost)$/.test(location.hostname);
  MP.SERVER = LOCAL ? 'http://127.0.0.1:8787' : 'https://fe-rooms.futbolesiri.workers.dev';
  const WS = MP.SERVER.replace(/^http/, 'ws');

  async function call(path, body) {
    let r;
    try { r = await fetch(MP.SERVER + path, body ? { method: 'POST', body: JSON.stringify(body) } : {}); }
    catch (e) { throw new Error('Oyun sunucusuna ulaşılamadı. İnternet bağlantını kontrol et.'); }
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.err || 'Sunucu hatası');
    return j;
  }
  MP.create = (game, cfg, display) => call('/room', { game, cfg, display }).then(j => j.code);
  MP.info = code => call('/room/' + code);

  MP.connect = (code, hello) => {
    const KEY = 'fe.mp.' + code;
    let token = (() => { try { return sessionStorage.getItem(KEY) || ''; } catch (e) { return ''; } })();
    let ws = null, cb = () => {}, n = 0, closed = false, tries = 0, timer = 0, off = 0, last = null, best = Infinity, heard = 0, asked = [], dead = 0;
    const emit = o => cb(o);
    const ping = () => {
      if (!ws || ws.readyState !== 1) return;
      const w = ws, t = performance.now(); asked.push(t); w.send('{"t":"ping"}');
      clearTimeout(dead); dead = setTimeout(() => { if (ws === w && heard < t && !closed) { w.onclose = w.onmessage = null; try { w.close(); } catch (e) {} emit({ net: 'off' }); tries = 0; open(); } }, 4000);
    };
    const beat = setInterval(() => { if (!document.hidden) ping(); }, 15000);
    function open() {
      if (closed) return;
      ws = new WebSocket(`${WS}/room/${code}/ws`);
      ws.onopen = () => { tries = 0; best = Infinity; asked = []; ws.send(JSON.stringify({ t: 'hello', ...hello, token })); [0, 250, 700].forEach(ms => setTimeout(ping, ms)); };
      ws.onmessage = e => {
        heard = performance.now();
        let m; try { m = JSON.parse(e.data); } catch (x) { return; }
        if (m.t === 'you') { token = m.token; try { sessionStorage.setItem(KEY, token); } catch (x) {} emit({ net: 'on' }); }
        else if (m.t === 'pong') { const rtt = heard - asked.shift(); if (rtt <= best) { best = rtt; off = m.now + rtt / 2 - Date.now(); } else best += 5; }
        else if (m.t === 'view') { if (best === Infinity) off = m.now - Date.now(); last = m; emit({ view: m }); }
        else if (m.t === 'err') { emit({ err: m.msg, fatal: m.fatal }); if (m.fatal) closed = true; }
      };
      ws.onclose = () => {
        if (closed) return;
        emit({ net: 'off' });
        timer = setTimeout(open, Math.min(8000, 200 * 2 ** tries++));
      };
    }
    const wake = () => { if (closed || document.hidden || !ws) return; if (ws.readyState > 1) { clearTimeout(timer); tries = 0; open(); } else ping(); };
    addEventListener('online', wake); document.addEventListener('visibilitychange', wake);
    open();
    return {
      local: false, code,
      on(f) { cb = f; if (last) f({ view: last }); },
      send(m) {
        if (!ws || ws.readyState !== 1) { emit({ err: 'Bağlantı yok, yeniden bağlanılıyor…' }); return false; }
        ws.send(JSON.stringify({ ...m, n: ++n }));
      },
      now: () => Date.now() + off,
      close(leave) {
        closed = true; clearTimeout(timer); clearTimeout(dead); clearInterval(beat);
        removeEventListener('online', wake); document.removeEventListener('visibilitychange', wake);
        try { if (leave && ws.readyState === 1) ws.send(JSON.stringify({ t: 'leave' })); ws.close(); } catch (e) {}
        try { sessionStorage.removeItem(KEY); } catch (e) {}
      },
    };
  };

  MP.local = (game, cfg, names) => {
    const room = new MP.Room({ code: '', game, cfg, local: true });
    const ids = names.map(nm => room.join({ name: nm }, Date.now()).pid);
    let cb = () => {}, t = 0, dead = false;
    const ben = ids.length === 1 ? ids[0] : 'L';
    const push = () => { if (!dead) cb({ view: room.view(ben, Date.now()) }); };
    const arm = () => {
      clearTimeout(t);
      const dl = room.deadline();
      if (dl) t = setTimeout(() => { room.tick(Date.now()); push(); arm(); }, Math.max(0, dl - Date.now()) + 5);
    };
    return {
      local: true, ids, room,
      on(f) { cb = f; push(); },
      send(m) { const r = room.cmd(m.as || ids[0], m, Date.now()); if (r.err) cb({ err: r.err }); push(); arm(); },
      now: () => Date.now(),
      close() { dead = true; clearTimeout(t); },
    };
  };
})(globalThis);
