// Ortak oda arayüzü: bütün yeni oyunlar aynı ekranlardan geçer.
//   kurulum (oynama biçimi + oyunun desteklediği ayarlar) → bekleme odası (kod, QR, oyuncular, takımlar)
//   → kurallar → oyun (oyunun kendi arayüzü, MP.ui[oyun]) → sonuç (kazanan, fark, istatistik) → tekrar / çık.
// Oynama biçimleri: tek ekran (tahtada, MP.local), telefon kumandası (tahta ekran olur, telefonlar QR ile katılır), çevrimiçi oda.
// Ortak parçalar: MP.ac (futbolcu otomatik önerisi), MP.clock (sunucu saatine göre geri sayım).
// Kullanır: mp/core.js, mp/net.js, mp/qr.js, mp/pdb.js; index.html ($, Home), social.js (Soc.esc), firebase.js (FE.user, varsa).
(function (G) {
  const MP = G.MP;
  MP.ui = MP.ui || {};
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  MP.esc = esc;
  const MODES = {
    board: { t: 'Tek ekran', d: 'Akıllı tahtada ya da bilgisayarda. Herkes ekrandaki kendi alanını kullanır; aynı anda iki dokunuş gerekmez.' },
    phone: { t: 'Telefon kumandası', d: 'Tahta oyunun ekranı olur. Oyuncular QR ile telefonlarından katılır, cevaplar telefondan verilir.' },
    online: { t: 'Çevrimiçi oda', d: 'Herkes kendi cihazından katılır. Oda kodunu ya da bağlantıyı arkadaşlarına gönder.' },
  };
  const myName = () => { try { return (G.FE && FE.user && FE.user() && FE.user().username) || localStorage.getItem('fe.mp.name') || ''; } catch (e) { return ''; } };
  const joinURL = code => location.origin + location.pathname + '?oda=' + code;

  /* ---------------- futbolcu otomatik önerisi ----------------
     input'un altına liste açar; her harfte güncellenir. ↑/↓ ile seçilir, Enter seçiliyi (yoksa yazılanı) gönderir,
     dokununca o isimle gönderir. exclude: bu oyunda kullanılmış isimler (önerilmez). Ekran klavyesi (vk.js) de input olayı üretir. */
  MP.ac = (input, { submit, exclude = () => new Set(), filter } = {}) => {
    const box = document.createElement('ul');
    box.className = 'mp-ac'; box.hidden = true; box.setAttribute('role', 'listbox');
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('autocomplete', 'off');
    input.after(box);
    let items = [], hi = -1;
    const paint = () => {
      box.innerHTML = items.map((p, i) => `<li role="option" data-i="${i}" class="${i === hi ? 'on' : ''}" aria-selected="${i === hi}"><b>${esc(p.name)}</b><small>${esc([p.nat, ...p.clubs.slice(0, 2)].filter(Boolean).join(' · '))}</small></li>`).join('');
      box.hidden = !items.length;
    };
    const update = () => { const ex = exclude(); items = G.PDB.suggest(input.value, { filter: p => !ex.has(p.name) && (!filter || filter(p)), limit: 6 }); hi = -1; paint(); };
    input.addEventListener('input', update);
    input.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!items.length) return; e.preventDefault(); hi = (hi + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; paint(); }
      else if (e.key === 'Escape') { items = []; paint(); }
      else if (e.key === 'Enter') { e.preventDefault(); const v = hi >= 0 ? items[hi].name : input.value.trim(); if (v) submit(v); }
    });
    box.addEventListener('pointerdown', e => { const li = e.target.closest('li'); if (!li) return; e.preventDefault(); submit(items[+li.dataset.i].name); });
    input.addEventListener('blur', () => setTimeout(() => { items = []; paint(); }, 150));
    return { clear() { input.value = ''; items = []; paint(); }, refresh: update };
  };

  // Geri sayım: son an (sunucu saati) ve şimdiki sunucu saati → kalan sn; çubuk ve yazı her karede güncellenir
  MP.clock = (el, now) => {
    let dl = 0, total = 1, raf = 0;
    const loop = () => {
      const left = Math.max(0, dl - now());
      el.style.setProperty('--p', dl ? (left / total).toFixed(3) : 0);
      const s = el.querySelector('b'); if (s) s.textContent = dl ? Math.ceil(left / 1000) : '–';
      el.classList.toggle('low', dl && left < 5000);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return { set(d, span) { if (d !== dl) { dl = d; total = span || Math.max(1000, d - now()); } }, stop() { cancelAnimationFrame(raf); } };
  };

  // Oyunun büyük veri dosyası (ör. Zincir için bomba-data.js) sadece o oyun açılınca yüklenir
  const loaded = {};
  MP.need = srcs => Promise.all((srcs || []).map(src => loaded[src] || (loaded[src] = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok;
    s.onerror = () => { delete loaded[src]; no(new Error('Oyun verisi yüklenemedi, bağlantını kontrol et')); };
    document.head.append(s);
  }))));

  /* ---------------- giriş: oyun kartından ---------------- */
  // MP.open(root, oyun, künye) → temizleme fonksiyonu (Home ekran değişince çağırır)
  MP.open = (root, gid, meta) => {
    const g = MP.games[gid];
    let cleanup = () => {};
    const KEY = 'fe.mp.' + gid;
    const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
    let mode = MODES[saved.mode] ? saved.mode : 'board', cfg = MP.cfg(g, saved.cfg);
    const back = () => Home.show(meta.list || 'bolumler');
    function setup(msg) {
      cleanup(); cleanup = () => {};
      const keys = Object.keys(g.settings).filter(k => !(k === 'teams' && mode === 'board'));
      const n = Math.max(2, Math.min(g.max, saved.n || 2));
      root.innerHTML = `
        <section class="a mp">
          <div class="top"><button class="back" type="button">← ${meta.list === 'diger' ? 'diğer oyunlar' : 'bölümler'}</button><span class="crumb">${esc(meta.no)} / ${esc(g.title.toLocaleLowerCase('tr'))}</span><span></span></div>
          <div class="a-setup">
            <div>
              <div class="a-big">${esc(meta.big || g.title)}</div>
              <p class="mp-tag">${esc(meta.desc || '')}</p>
              <ol class="mp-rules">${g.rules(cfg).map(r => `<li>${r}</li>`).join('')}</ol>
            </div>
            <div class="a-form">
              <label>nasıl oynanacak?</label>
              <div class="seg mp-modes">${Object.entries(MODES).map(([k, m]) => `<button type="button" data-mode="${k}" class="${k === mode ? 'on' : ''}">${m.t}</button>`).join('')}</div>
              <p class="mp-d">${MODES[mode].d}</p>
              ${keys.map(k => setRow(g, k, cfg[k])).join('')}
              ${mode === 'board' ? `<label>oyuncular</label><div class="a-names">${Array.from({ length: n }, (_, i) => `<input data-i="${i}" maxlength="16" placeholder="Oyuncu ${i + 1}" autocomplete="off" spellcheck="false" value="${esc((saved.names || [])[i] || '')}">`).join('')}</div>` : ''}
              <button class="big" id="mp-go" type="button">${mode === 'board' ? 'Başlat' : mode === 'phone' ? 'Ekranı hazırla' : 'Oda kur'}</button>
              <form class="mp-join" id="mp-join"><input name="c" maxlength="5" placeholder="ODA KODU" aria-label="Oda kodu" autocomplete="off" autocapitalize="characters" spellcheck="false" inputmode="text"><button class="big ghost" type="submit">Odaya katıl</button></form>
              <p class="mp-err" role="alert">${esc(msg || '')}</p>
            </div>
          </div>
        </section>`;
      $('.back', root).onclick = back;
      const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ mode, cfg, n, names: [...root.querySelectorAll('.a-names input')].map(i => i.value.trim()) })); } catch (e) {} };
      root.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; save(); Object.assign(saved, { mode }); setup(); });
      wireSet(root, g, (k, v) => { cfg[k] = v; saved.cfg = cfg; save(); setup(); });
      const err = m => { $('.mp-err', root).textContent = m; };
      $('#mp-go', root).onclick = async () => {
        save();
        if (mode === 'board') {
          try { await MP.need(g.need); } catch (e) { return err(e.message); }
          const names = [...root.querySelectorAll('.a-names input')].map((i, k) => i.value.trim() || 'Oyuncu ' + (k + 1));
          const c = MP.local(gid, cfg, names);
          c.send({ t: 'start', as: c.ids[0] });
          return room(c);
        }
        const b = $('#mp-go', root); b.disabled = true; b.textContent = 'Oda kuruluyor…';
        try {
          const code = await MP.create(gid, cfg, mode === 'phone');
          if (mode === 'phone') room(MP.connect(code, { role: 'display' }));
          else nameForm(code);
        } catch (e) { err(e.message); b.disabled = false; b.textContent = mode === 'phone' ? 'Ekranı hazırla' : 'Oda kur'; }
      };
      $('#mp-join', root).onsubmit = e => { e.preventDefault(); const c = e.target.c.value.trim().toUpperCase(); if (!MP.isCode(c)) return err('Oda kodu 5 karakter (ör. K7M2Q)'); nameForm(c); };
    }
    // Katılmadan önce isim ve simge
    function nameForm(code) {
      MP.join(root, code, { back: setup, onRoom: room });
    }
    function room(conn) { cleanup(); cleanup = MP.shell(root, conn, { back: () => setup() }); }
    setup();
    return () => cleanup();
  };

  const setRow = (g, k, v) => {
    const s = Object.assign({}, MP.SET[k], g.settings[k]);
    const opts = s.opts || MP.SET[k].opts, fmt = s.fmt || (MP.SET[k] && MP.SET[k].fmt) || String;
    return `<label>${esc(s.label.toLocaleLowerCase('tr'))}</label><div class="seg mp-set" data-k="${k}">${opts.map((o, i) => `<button type="button" data-i="${i}" class="${o === v ? 'on' : ''}">${esc(fmt(o))}</button>`).join('')}</div>`;
  };
  const wireSet = (root, g, on) => root.querySelectorAll('.mp-set').forEach(seg => {
    const k = seg.dataset.k, opts = g.settings[k].opts || MP.SET[k].opts;
    seg.querySelectorAll('button').forEach(b => b.onclick = () => on(k, opts[+b.dataset.i]));
  });

  /* ---------------- katılma: kod → isim → oda ---------------- */
  MP.join = async (root, code, { back, onRoom }) => {
    root.innerHTML = `<section class="a mp"><div class="top"><button class="back" type="button">← geri</button><span class="crumb">oda ${esc(code)}</span><span></span></div><div class="mp-center"><p class="mp-d">Oda aranıyor…</p></div></section>`;
    $('.back', root).onclick = () => back();
    let info;
    try { info = await MP.info(code); } catch (e) { $('.mp-center', root).innerHTML = `<p class="mp-err">${esc(e.message)}</p>`; return; }
    const g = MP.games[info.game];
    if (!g) { $('.mp-center', root).innerHTML = '<p class="mp-err">Bu oyun bu sürümde yok. Sayfayı yenile.</p>'; return; }
    let av = (() => { try { return localStorage.getItem('fe.mp.av'); } catch (e) { return ''; } })() || MP.AV[Math.floor(Math.random() * MP.AV.length)];
    $('.mp-center', root).innerHTML = `
      <form class="mp-card mp-name" id="mp-nf">
        <span class="mp-k">${esc(g.title)} · oda ${esc(code)}</span>
        <h2>Odaya katıl</h2>
        <label for="mp-nm">adın</label>
        <input id="mp-nm" maxlength="16" placeholder="Oyuncu adı" autocomplete="nickname" spellcheck="false" value="${esc(myName())}" required>
        <label>simgen</label>
        <div class="mp-avs">${MP.AV.map(a => `<button type="button" data-av="${a}" class="${a === av ? 'on' : ''}" aria-label="${a}">${a}</button>`).join('')}</div>
        <button class="big" type="submit">Katıl</button>
        ${info.phase !== 'lobby' ? '<p class="mp-d">Oyun başlamış: bu turu izleyerek katılırsın, yeni oyunda oynarsın.</p>' : ''}
      </form>`;
    root.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { av = b.dataset.av; root.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('on', x === b)); });
    $('#mp-nf', root).onsubmit = e => {
      e.preventDefault();
      const name = $('#mp-nm', root).value.trim();
      try { localStorage.setItem('fe.mp.name', name); localStorage.setItem('fe.mp.av', av); } catch (x) {}
      onRoom(MP.connect(code, { name, av }));
    };
  };

  /* ---------------- oda kabuğu ---------------- */
  MP.shell = (root, conn, { back }) => {
    let view = null, inst = null, gid = null, clock = null, phase = '';
    root.innerHTML = `<section class="a mp mp-room"><div class="top"><button class="back" type="button">← ayrıl</button><span class="crumb" id="mp-cr"></span><span class="mp-net" id="mp-net" hidden>Bağlantı koptu, yeniden bağlanılıyor…</span></div><div class="mp-body" id="mp-body"></div><div class="mp-toast" id="mp-toast" role="status" aria-live="polite"></div></section>`;
    const body = $('#mp-body', root);
    let tt = 0;
    const toast = (m, kind) => { const t = $('#mp-toast', root); t.textContent = m; t.className = 'mp-toast on ' + (kind || ''); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); };
    const send = m => conn.send(m);
    const api = { send, toast, now: () => conn.now(), local: conn.local };
    const leave = () => { stop(); conn.close(true); back(); };
    $('.back', root).onclick = () => { if (!view || view.phase === 'lobby' || view.phase === 'over' || confirm('Oyundan ayrılmak istiyor musun?')) leave(); };
    function stop() { if (inst) { inst.destroy && inst.destroy(); inst = null; } if (clock) clock.stop(); }
    conn.on(o => {
      if (o.net) { $('#mp-net', root).hidden = o.net === 'on'; return; }
      if (o.err) { if (o.fatal) { stop(); body.innerHTML = `<div class="mp-center"><p class="mp-err">${esc(o.err)}</p><button class="big ghost" type="button" id="mp-bk">Geri dön</button></div>`; $('#mp-bk', root).onclick = leave; } else toast(o.err, 'bad'); return; }
      if (o.view) render(o.view);
    });
    function render(v) {
      view = v; gid = v.game;
      const g = MP.games[v.game], host = v.local || v.host === v.me, role = v.local ? 'local' : v.me === 'D' ? 'display' : 'player';
      $('#mp-cr', root).textContent = g.title.toLocaleLowerCase('tr') + (v.code ? ' · oda ' + v.code : ' · tek ekran');
      root.firstElementChild.dataset.role = role; root.firstElementChild.dataset.phase = v.phase;
      if (v.phase !== 'play' && inst) { inst.destroy && inst.destroy(); inst = null; }
      if (v.phase === 'play') {
        if (!inst || phase !== 'play') { body.innerHTML = ''; inst = MP.ui[v.game].mount(body, Object.assign({ role }, api)); }
        inst.update(v);
      } else if (v.phase === 'lobby') lobby(v, g, host, role);
      else if (v.phase === 'rules') rules(v, g, host);
      else if (v.phase === 'over') over(v, g, host);
      phase = v.phase;
    }
    function lobby(v, g, host, role) {
      const teams = g.teams === 'need' || (g.teams === 'opt' && v.cfg.teams);
      const err = host ? canStart(v, g) : '';
      const pl = p => `<li class="${p.on ? '' : 'off'}"><span class="mp-av">${esc(p.av)}</span><b>${esc(p.name)}</b>${p.id === v.host ? '<em>oda sahibi</em>' : ''}${p.id === v.me ? '<em>sen</em>' : ''}${!p.on ? '<em>bağlantı yok</em>' : ''}
        ${teams && (host || p.id === v.me) ? `<button type="button" class="sbtn" data-team="${p.id}" aria-label="Takım değiştir">⇄</button>` : ''}${host && p.id !== v.host && !v.local ? `<button type="button" class="sbtn" data-kick="${p.id}" aria-label="Çıkar">×</button>` : ''}</li>`;
      const list = teams ? [0, 1].map(t => `<div class="mp-team"><h3>${t ? 'Takım O' : 'Takım X'}</h3><ul class="mp-pl">${v.players.filter(p => p.team === t).map(pl).join('') || '<li class="sk">Boş</li>'}</ul></div>`).join('')
        : `<ul class="mp-pl">${v.players.map(pl).join('') || '<li class="sk">Henüz kimse yok</li>'}</ul>`;
      body.innerHTML = `<div class="mp-lobby ${role === 'display' ? 'big-screen' : ''}">
        ${v.code ? `<div class="mp-card mp-code">
          <span class="mp-k">Katılmak için</span>
          ${MP.qr.svg(joinURL(v.code))}
          <p>QR'ı okut ya da <b>${esc(location.host + location.pathname.replace(/index\.html$/, ''))}</b> → <b>Odaya katıl</b></p>
          <div class="mp-bigcode" aria-label="Oda kodu ${esc(v.code.split('').join(' '))}">${esc(v.code)}</div>
          <button type="button" class="sbtn" id="mp-copy">Bağlantıyı kopyala</button>
        </div>` : ''}
        <div class="mp-card mp-who">
          <div class="mp-row"><h2>Oyuncular <small>${v.players.length}/${MP.MAXP}</small></h2>${v.display ? `<span class="mp-pill ${v.screen ? 'on' : ''}">Ekran bağlı</span>` : ''}</div>
          ${list}
          ${host ? `<div class="mp-sets">${Object.keys(g.settings).filter(k => !(k === 'teams' && v.local)).map(k => setRow(g, k, v.cfg[k])).join('')}</div>
            <button class="big" type="button" id="mp-start" ${err ? 'disabled' : ''}>Oyunu başlat</button>${err ? `<p class="mp-d">${esc(err)}</p>` : ''}`
          : `<p class="mp-wait">Oda sahibi oyunu başlatınca ekranın kendiliğinden açılır.</p>`}
        </div></div>`;
      if (host) {
        wireSet(body, g, (k, val) => send({ t: 'cfg', cfg: { [k]: val } }));
        const s = $('#mp-start', body); if (s) s.onclick = () => send({ t: 'start' });
      }
      body.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => send({ t: 'kick', pid: b.dataset.kick }));
      body.querySelectorAll('[data-team]').forEach(b => b.onclick = () => { const p = v.players.find(x => x.id === b.dataset.team); send({ t: 'team', pid: p.id, team: p.team ? 0 : 1 }); });
      const cp = $('#mp-copy', body);
      if (cp) cp.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(joinURL(v.code)).then(() => toast('Bağlantı kopyalandı'), () => toast(joinURL(v.code))); };
    }
    function rules(v, g, host) {
      body.innerHTML = `<div class="mp-center"><div class="mp-card mp-rulecard">
        <span class="mp-k">Kurallar</span><h2>${esc(g.title)}</h2>
        <ol class="mp-rules">${g.rules(v.cfg).map(r => `<li>${r}</li>`).join('')}</ol>
        ${host ? '<button class="big" type="button" id="mp-gogo">Anladık, başla</button>' : '<p class="mp-wait">Oda sahibi başlatınca oyun açılır.</p>'}
      </div></div>`;
      const b = $('#mp-gogo', body); if (b) { b.onclick = () => send({ t: 'go' }); b.focus(); }
    }
    function over(v, g, host) {
      const ui = MP.ui[v.game];
      body.innerHTML = `<div class="mp-center"><div class="mp-card mp-result">${ui.result(v)}
        <div class="mp-row">${host ? '<button class="big" type="button" id="mp-again">Tekrar oyna</button>' : '<p class="mp-wait">Oda sahibi yeni oyunu başlatabilir.</p>'}<button class="big ghost" type="button" id="mp-out">Çık</button></div></div></div>`;
      const a = $('#mp-again', body); if (a) a.onclick = () => send({ t: 'again' });
      $('#mp-out', body).onclick = leave;
    }
    return () => { stop(); conn.close(true); };
  };
  function canStart(v, g) {
    const ps = v.players.filter(p => !p.spec), teams = g.teams === 'need' || (g.teams === 'opt' && v.cfg.teams);
    if (ps.length < g.min) return `En az ${g.min} oyuncu gerekli (${ps.length} katıldı)`;
    if (!teams && ps.length > g.max) return `En fazla ${g.max} oyuncu: takım modunu aç`;
    if (teams && [0, 1].some(t => !ps.some(p => p.team === t))) return 'İki takımda da en az bir oyuncu olmalı';
    return '';
  }

  // ?oda=KOD bağlantısıyla gelen doğrudan katılma ekranına düşer
  MP.route = () => {
    const c = new URLSearchParams(location.search).get('oda');
    if (!c || !MP.isCode(c.toUpperCase())) return false;
    history.replaceState(null, '', location.pathname);
    window.mountScreen(app => {
      let cl = () => {};
      MP.join(app, c.toUpperCase(), { back: () => Home.show(), onRoom: conn => { cl = MP.shell(app, conn, { back: () => Home.show() }); } });
      return () => cl();
    });
    return true;
  };
})(globalThis);
