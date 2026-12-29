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
  const myName = () => { try { return (G.FE && FE.user && FE.user() && FE.user().username) || localStorage.getItem('fe.mp.name') || ''; } catch (e) { return ''; } };
  const joinURL = code => location.origin + location.pathname + '?oda=' + code;

  /* ---------------- futbolcu otomatik önerisi ----------------
     input'un altına liste açar; her harfte güncellenir. ↑/↓ ile seçilir, Enter seçiliyi (yoksa yazılanı) gönderir,
     dokununca o isimle gönderir. exclude: bu oyunda kullanılmış isimler (önerilmez). Ekran klavyesi (vk.js) de input olayı üretir. */
  MP.ac = (input, { submit, exclude = () => new Set(), filter } = {}) => {
    const box = document.createElement('ul');
    box.className = 'mp-ac'; box.hidden = true; box.setAttribute('role', 'listbox');
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('autocomplete', 'off');
    box._in = input;
    input.after(box);
    let items = [], hi = -1;
    const paint = () => {
      box.innerHTML = items.map((p, i) => `<li role="option" data-i="${i}" class="${i === hi ? 'on' : ''}" aria-selected="${i === hi}"><b>${esc(p.name)}</b><small>${esc([p.nat, ...p.clubs.slice(0, 2)].filter(Boolean).join(' · '))}</small></li>`).join('');
      box.hidden = !items.length;
      // sitenin klavyesi açıksa öneriler onun üst şeridinde, değilse kutunun altında durur
      const slot = typeof VK !== 'undefined' && VK.slot;
      if (slot ? box.parentNode !== slot : box.previousElementSibling !== input) { if (slot) slot.append(box); else input.after(box); }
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
    let dl = 0, total = 1, raf = 0, gz = false;
    // gizle(true): süre tutmaca oyunlarında saat kopya vermesin. Rakam bulanık ve sabit (saniyede bir değişmez), halka döner ama düzgün hızda değil.
    const egri = u => u + .045 * Math.sin(u * 6 * Math.PI);
    const loop = () => {
      const left = Math.max(0, dl - now()), u = left / total;
      el.style.setProperty('--p', dl ? (gz ? egri(u) : u).toFixed(3) : 0);
      const s = el.querySelector('b'), t = !dl ? '–' : gz ? '00' : String(Math.ceil(left / 1000)); if (s && s.textContent !== t) s.textContent = t;
      el.classList.toggle('low', !!dl && !gz && left < 5000);
      raf = requestAnimationFrame(loop);
    };
    loop();
    return { set(d, span) { if (d !== dl) { dl = d; total = span || Math.max(1000, d - now()); } }, gizle(on) { gz = !!on; el.classList.toggle('gizli', gz); }, stop() { cancelAnimationFrame(raf); } };
  };

  // Tek başına oynanan oyunların rekoru bu cihazda durur. Anahtar: oyun + (varsa) zorluk/süre gibi ayar (g.rk)
  MP.rekor = {
    ad: (gid, cfg) => 'fe.rekor.' + gid + (MP.games[gid].rk ? '.' + MP.games[gid].rk(cfg) : ''),
    al(k) { try { return +localStorage.getItem(k) || 0; } catch (e) { return 0; } },
    koy(k, n) { try { localStorage.setItem(k, n); } catch (e) {} },
  };

  // Oyunun büyük veri dosyası (ör. Zincir için bomba-data.js) sadece o oyun açılınca yüklenir
  const loaded = {};
  MP.need = srcs => Promise.all((srcs || []).map(src => loaded[src] || (loaded[src] = new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.onload = ok;
    s.onerror = () => { delete loaded[src]; no(new Error('Oyun verisi yüklenemedi, bağlantını kontrol et')); };
    document.head.append(s);
  }))));

  /* ---------------- çevrimiçi oda: kur, katıl ---------------- */
  // Oda kur (son kullanılan ayarlarla) → kod
  MP.kur = (gid, cfg, phone) => MP.create(gid, cfg || MP.cfg(MP.games[gid], (() => { try { return JSON.parse(localStorage.getItem('fe.mp.' + gid)).cfg; } catch (e) { return {}; } })()), !!phone);
  // Odaya gir. ad verilirse (odayı kuran, daveti kabul eden) isim formu sorulmadan bekleme odası açılır. → temizleme fonksiyonu
  MP.gir = (root, code, { back, ad, display }) => {
    let off = () => {};
    const room = conn => { off(); off = MP.shell(root, conn, { back }); };
    if (display) room(MP.connect(code, { role: 'display' }));
    else if (ad) { let av = ''; try { localStorage.setItem('fe.mp.name', ad); av = localStorage.getItem('fe.mp.av') || ''; } catch (e) {} room(MP.connect(code, { name: ad, av })); }
    else MP.join(root, code, { back, onRoom: room });
    return () => off();
  };
  // Başka bir ekrandan (davet, sohbet) doğrudan odaya
  MP.git = code => window.mountScreen(app => MP.gir(app, code, { back: () => Home.show(), ad: myName() }));

  /* ---------------- giriş: oyun kartından ---------------- */
  // MP.open(root, oyun, künye) → temizleme fonksiyonu (Home ekran değişince çağırır)
  MP.open = (root, gid, meta) => {
    const g = MP.games[gid];
    let cleanup = () => {};
    const KEY = 'fe.mp.' + gid;
    const saved = (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })();
    const cfg = MP.cfg(g, saved.cfg);
    // Kurulum bütün oyunlarla ortak ekrandan (start.js); burada sadece bu oyunun ayarları ve kuralları verilir
    function setup(msg) {
      cleanup(); cleanup = () => {};
      const save = () => { try { localStorage.setItem(KEY, JSON.stringify({ cfg })); } catch (e) {} };
      cleanup = Start.mount(root, {
        icon: meta.icon, title: g.title, line: meta.line, list: meta.list, err: typeof msg === 'string' ? msg : '',
        modes: g.tek ? ['two', 'solo', 'phone', 'online'] : ['two', 'phone', 'online'], min: Math.max(2, g.min), max: g.yerel || g.max, // yerel: aynı ekrana sığan oyuncu
        rules: m => (m === 'two' && MP.duoRules && MP.duoRules[gid] ? MP.duoRules[gid] : g.rules)(cfg),
        opts: Object.keys(g.settings).map(k => {
          const s = Object.assign({}, MP.SET[k], g.settings[k]), fmt = k === 'rounds' ? v => v + ' tur' : s.fmt || (MP.SET[k] && MP.SET[k].fmt) || String;
          return { label: s.label, vals: s.opts.map(v => [v, String(fmt(v))]), val: cfg[k], set: v => { cfg[k] = v; save(); }, only: k === 'teams' ? ['phone', 'online'] : null };
        }),
        note: m => { const r = m === 'solo' && MP.rekor.al(MP.rekor.ad(gid, cfg)); return r ? `Rekorun: <b>${r.toLocaleString('tr-TR')}</b>` : ''; },
        join: c => { if (!MP.isCode(c)) return 'Oda kodu 5 karakterdir, örnek: K7M2Q'; gir(c, {}); },
        async go({ mode, names }) {
          if (mode === 'two' || mode === 'solo') {
            await MP.need(g.need);
            const c = MP.local(gid, cfg, names);
            c.send({ t: 'start', as: c.ids[0] });
            c.send({ t: 'go', as: c.ids[0] }); // kurallar zaten "Nasıl oynanır?"da: tahtada ikinci bir ekran açılmaz
            return room(c);
          }
          gir(await MP.kur(gid, cfg, mode === 'phone'), mode === 'phone' ? { display: true } : { ad: myName() || names[0] });
        },
      });
    }
    const gir = (code, o) => { cleanup(); cleanup = MP.gir(root, code, Object.assign({ back: () => setup() }, o)); };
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
    root.innerHTML = `<section class="a mp"><div class="top"><button class="back" type="button">← Çık</button><span class="crumb">Oda ${esc(code)}</span><span></span></div><div class="mp-center"><p class="mp-d">Oda aranıyor…</p></div></section>`;
    $('.back', root).onclick = () => back();
    let info;
    try { info = await MP.info(code); } catch (e) { $('.mp-center', root).innerHTML = `<p class="mp-err">${esc(e.message)}</p>`; return; }
    const g = MP.games[info.game];
    if (!g) { $('.mp-center', root).innerHTML = '<p class="mp-err">Bu oyun bu sürümde yok. Sayfayı yenile.</p>'; return; }
    let av = (() => { try { return localStorage.getItem('fe.mp.av'); } catch (e) { return ''; } })() || MP.AV[Math.floor(Math.random() * MP.AV.length)];
    $('.mp-center', root).innerHTML = `
      <form class="mp-card mp-name" id="mp-nf">
        <span class="mp-k">${esc(g.title)} · Oda ${esc(code)}</span>
        <h2>Odaya katıl</h2>
        <label for="mp-nm">Adın</label>
        <input id="mp-nm" maxlength="16" placeholder="Oyuncu adı" autocomplete="nickname" spellcheck="false" value="${esc(myName())}" required>
        <label>Simgen</label>
        <div class="mp-avs">${MP.AV.map(a => `<button type="button" data-av="${a}" class="${a === av ? 'on' : ''}" aria-label="${MP.avAd(a)}">${MP.av(a)}</button>`).join('')}</div>
        <button class="big" type="submit" data-tam>Katıl</button>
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
    let view = null, inst = null, gid = null, clock = null, phase = '', setsOpen = false;
    const kok = document.documentElement, pembe = kok.classList.contains('pembe'); // kızlara özel oyunun odası da pembe olur, çıkınca eski hali döner
    root.innerHTML = `<section class="a mp mp-room"><div class="top"><button class="back" type="button">← Çık</button><span class="crumb" id="mp-cr"></span><span class="mp-net" id="mp-net" hidden>Bağlantı koptu, yeniden bağlanılıyor…</span>${Tam.dugme}</div><div class="mp-body" id="mp-body"></div><div class="mp-toast" id="mp-toast" role="status" aria-live="polite"></div></section>`;
    const body = $('#mp-body', root);
    let tt = 0;
    const toast = (m, kind) => { const t = $('#mp-toast', root); t.textContent = m; t.className = 'mp-toast on ' + (kind || ''); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2200); };
    const send = m => conn.send(m);
    const api = { send, toast, now: () => conn.now(), local: conn.local };
    const leave = () => { stop(); conn.close(true); back(); };
    $('.back', root).onclick = async () => { if (!view || view.phase !== 'play' || await Start.ask('Oyundan çıkılsın mı?', 'Puanlar silinir.', 'Çık')) leave(); };
    function stop() { kok.classList.toggle('pembe', pembe); Tam.uyanik(false); if (inst) { inst.destroy && inst.destroy(); inst = null; } if (clock) clock.stop(); }
    conn.on(o => {
      if (o.net) { $('#mp-net', root).hidden = o.net === 'on'; return; }
      if (o.err) { if (o.fatal) { stop(); body.innerHTML = `<div class="mp-center"><p class="mp-err">${esc(o.err)}</p><button class="big ghost" type="button" id="mp-bk">Geri dön</button></div>`; $('#mp-bk', root).onclick = leave; } else toast(o.err, 'bad'); return; }
      if (o.view) render(o.view);
    });
    function render(v) {
      view = v; gid = v.game;
      const g = MP.games[v.game], host = v.local || v.host === v.me, role = v.me === 'L' ? 'local' : v.me === 'D' ? 'display' : 'player'; // tek başına: kendi alanı olan tek oyuncu
      $('#mp-cr', root).textContent = g.title; kok.classList.toggle('pembe', !!g.pembe); if (window.Sahne) Sahne.oda(v.game);
      root.firstElementChild.dataset.role = role; root.firstElementChild.dataset.phase = v.phase;
      if (v.phase !== 'play' && inst) { inst.destroy && inst.destroy(); inst = null; }
      if (v.phase === 'play') {
        if (!inst || phase !== 'play') { body.innerHTML = ''; const duo = role === 'local' && v.players.length === 2 && MP.duo && MP.duo[v.game]; inst = (duo || MP.ui[v.game].mount)(body, Object.assign({ role }, api)); }
        inst.update(v);
      } else if (v.phase === 'lobby') lobby(v, g, host, role);
      else if (v.phase === 'rules') rules(v, g, host);
      else if (v.phase === 'over') over(v, g, host);
      phase = v.phase; Tam.uyanik(v.phase === 'play');
    }
    function lobby(v, g, host, role) {
      const teams = g.teams === 'need' || (g.teams === 'opt' && v.cfg.teams);
      const err = host ? canStart(v, g) : '';
      const pl = p => `<li class="${p.on ? '' : 'off'}"><span class="mp-av">${MP.av(p.av)}</span><b>${esc(p.name)}</b>${p.id === v.host ? '<em>Oda sahibi</em>' : ''}${p.id === v.me ? '<em>Sen</em>' : ''}${!p.on ? '<em>Bağlantı yok</em>' : ''}
        ${teams && (host || p.id === v.me) ? `<button type="button" class="sbtn" data-team="${p.id}" aria-label="Takım değiştir">⇄</button>` : ''}${host && p.id !== v.host && !v.local ? `<button type="button" class="sbtn" data-kick="${p.id}" aria-label="Çıkar">×</button>` : ''}</li>`;
      const list = teams ? [0, 1].map(t => `<div class="mp-team"><h3>${t ? 'Takım O' : 'Takım X'}</h3><ul class="mp-pl">${v.players.filter(p => p.team === t).map(pl).join('') || '<li class="sk">Boş</li>'}</ul></div>`).join('')
        : `<ul class="mp-pl">${v.players.map(pl).join('') || '<li class="sk">Henüz kimse yok</li>'}</ul>`;
      body.innerHTML = `<div class="mp-lobby ${role === 'display' ? 'big-screen' : 'own'}">
        ${v.code ? `<div class="mp-card mp-code">
          <h2>Katılmak için okut</h2>
          ${MP.qr.svg(joinURL(v.code))}
          <p>Ya da <b>${esc(location.host)}</b> adresinde bu kodu yaz</p>
          <div class="mp-bigcode" aria-label="Oda kodu ${esc(v.code.split('').join(' '))}">${esc(v.code)}</div>
          <div class="mp-cb">${G.FE && FE.user && FE.user() && role === 'player' ? '<button type="button" class="big" id="mp-call">Arkadaş çağır</button>' : ''}<button type="button" class="sbtn" id="mp-copy">Bağlantıyı kopyala</button></div>
        </div>` : ''}
        <div class="mp-card mp-who">
          <div class="mp-row"><h2>Oyuncular <small>${v.players.length}/${MP.MAXP}</small></h2>${v.display ? (v.screen ? '' : '<span class="mp-pill">Ekran bağlı değil</span>') : ''}</div>
          ${list}
          ${host ? `<details class="mp-more" ${setsOpen ? 'open' : ''}><summary>Ayarlar</summary><div class="mp-sets">${Object.keys(g.settings).filter(k => !(k === 'teams' && v.local)).map(k => setRow(g, k, v.cfg[k])).join('')}</div></details>
            <button class="big" type="button" id="mp-start" data-tam ${err ? 'disabled' : ''}>${err || 'Oyunu başlat'}</button>`
          : `<p class="mp-wait">Oda sahibi oyunu başlatınca ekranın kendiliğinden açılır.</p>`}
        </div></div>`;
      const more = $('.mp-more', body); if (more) more.ontoggle = () => { setsOpen = more.open; };
      if (host) {
        wireSet(body, g, (k, val) => send({ t: 'cfg', cfg: { [k]: val } }));
        const s = $('#mp-start', body); if (s) s.onclick = () => send({ t: 'start' });
      }
      body.querySelectorAll('[data-kick]').forEach(b => b.onclick = () => send({ t: 'kick', pid: b.dataset.kick }));
      body.querySelectorAll('[data-team]').forEach(b => b.onclick = () => { const p = v.players.find(x => x.id === b.dataset.team); send({ t: 'team', pid: p.id, team: p.team ? 0 : 1 }); });
      const ca = $('#mp-call', body); if (ca) ca.onclick = () => cagir(g, v.code, toast);
      const cp = $('#mp-copy', body);
      if (cp) cp.onclick = () => { navigator.clipboard && navigator.clipboard.writeText(joinURL(v.code)).then(() => toast('Bağlantı kopyalandı'), () => toast(joinURL(v.code))); };
    }
    function rules(v, g, host) {
      body.innerHTML = `<div class="mp-center"><div class="mp-card mp-rulecard">
        <span class="mp-k">Nasıl oynanır?</span><h2>${esc(g.title)}</h2>
        ${G.Rehber && Rehber.var(v.game) ? `${Rehber.html(v.game)}<details class="rh-d"><summary>Bütün kurallar</summary><ol class="mp-rules">${g.rules(v.cfg).map(r => `<li>${r}</li>`).join('')}</ol></details>` : `<ol class="mp-rules">${g.rules(v.cfg).map(r => `<li>${r}</li>`).join('')}</ol>`}
        ${host ? '<button class="big" type="button" id="mp-gogo" data-tam>Anladık, başla</button>' : '<p class="mp-wait">Oda sahibi başlatınca oyun açılır.</p>'}
      </div></div>`;
      const b = $('#mp-gogo', body); if (b) { b.onclick = () => send({ t: 'go' }); b.focus(); }
    }
    function over(v, g, host) {
      const ui = MP.ui[v.game];
      body.innerHTML = `<div class="mp-center"><div class="mp-card mp-result">${ui.result(v)}
        <div class="mp-row">${host ? '<button class="big" type="button" id="mp-again">Tekrar oyna</button>' + (v.local ? '' : '<button class="big ghost" type="button" id="mp-oda">Odaya dön</button>') : '<p class="mp-wait">Oda sahibi yeni oyunu başlatabilir.</p>'}<button class="big ghost" type="button" id="mp-out">Başka oyun seç</button></div></div></div>`;
      if (ui.after) ui.after(v, body);
      const a = $('#mp-again', body); if (a) a.onclick = () => { a.disabled = true; send({ t: 'again' }); send({ t: 'start' }); send({ t: 'go' }); }; // kurallar okundu: doğrudan yeni oyun. Oyuncu eksikse bekleme odasında kalınır
      const od = $('#mp-oda', body); if (od) od.onclick = () => send({ t: 'again' });
      $('#mp-out', body).onclick = () => { stop(); conn.close(true); Home.show(); };
    }
    return () => { stop(); conn.close(true); };
  };
  // Bekleme odasından arkadaş çağırma: arkadaşa oda kodlu mesaj gider (firebase.js callRoom), bildirimdeki "Katıl" ile gelir
  function cagir(g, code, toast) {
    const ov = document.createElement('div'), l = FE.friends().sort((a, b) => b.online - a.online || a.username.localeCompare(b.username, 'tr'));
    ov.className = 'dlg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Arkadaş çağır');
    ov.innerHTML = `<div class="dlg-b mp-cag"><div class="dlg-t">Arkadaş çağır</div>${l.length ? `<ul>${l.map(f => `<li class="${f.online ? 'on' : ''}"><span class="sx-dot"></span><span class="sx-fn"><b>${esc(f.username)}</b><small>${f.online ? 'Çevrimiçi' : esc(f.seen || 'Çevrimdışı')}</small></span><button type="button" class="big sm" data-u="${esc(f.uid)}" ${FE.davetli(f.uid) ? 'disabled>Davet edildi' : '>Davet et'}</button></li>`).join('')}</ul>` : '<p>Listende arkadaş yok. Arkadaşlar panelinden kullanıcı adıyla ekleyebilirsin.</p>'}<div class="dlg-a"><button class="big ghost" type="button" data-x>Kapat</button></div></div>`;
    const end = () => { Pencere.kaldir(ov); document.removeEventListener('keydown', key, true); }, key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(); } };
    document.addEventListener('keydown', key, true); ov.onclick = e => { if (e.target === ov || e.target.closest('[data-x]')) end(); };
    ov.querySelectorAll('[data-u]').forEach(b => { b.onclick = async () => { b.disabled = true; b.textContent = 'Gönderiliyor…'; try { await FE.callRoom(b.dataset.u, g.title, code); b.textContent = 'Davet edildi'; } catch (e) { b.disabled = false; b.textContent = 'Tekrar dene'; toast('Gönderilemedi: ' + FE.errText(e), 'bad'); } }; });
    document.body.append(ov); ov.querySelector('[data-x]').focus();
  }
  function canStart(v, g) {
    const ps = v.players.filter(p => !p.spec), teams = g.teams === 'need' || (g.teams === 'opt' && v.cfg.teams);
    if (ps.length < g.min) return ps.length ? `${g.min - ps.length} oyuncu daha bekleniyor` : 'Oyuncular bekleniyor';
    if (!teams && ps.length > g.max) return g.teams === 'opt' ? `En fazla ${g.max} oyuncu: takım modunu aç` : `En fazla ${g.max} oyuncu oynayabilir`;
    if (teams && [0, 1].some(t => !ps.some(p => p.team === t))) return 'İki takımda da en az bir oyuncu olmalı';
    return '';
  }

  // ?oda=KOD bağlantısıyla gelen doğrudan katılma ekranına düşer
  MP.route = () => {
    const c = new URLSearchParams(location.search).get('oda');
    if (!c || !MP.isCode(c.toUpperCase())) return false;
    history.replaceState(null, '', location.pathname);
    window.mountScreen(app => MP.gir(app, c.toUpperCase(), { back: () => Home.show() }));
    return true;
  };
})(globalThis);
