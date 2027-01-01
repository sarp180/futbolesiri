
const Pn = (() => {
  const P = {
    back: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', x: 'M6 6l12 12M18 6L6 18', check: 'M5 12.5l4.5 4.5L19 7',
    search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20', again: 'M20 12a8 8 0 1 1-2.4-5.7M20 3.5v5h-5',
    lock: 'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3', photo: 'M4 7h4l1.5-2.5h5L16 7h4v12H4zM12 9.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z',
    move: 'M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3', trash: 'M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5M14 11v5',
    chat: 'M4 5h16v11H10l-5 4v-4H4z', shield: 'M12 3l7 3v5c0 4.6-3 8.3-7 10-4-1.7-7-5.4-7-10V6z', out: 'M10 4H5v16h5M14 8l4 4-4 4M18 12H9',
    user: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4.5 20.5c.6-4 3.6-6 7.5-6s6.9 2 7.5 6', ban: 'M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM6 6l12 12',
    ring: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z', plus: 'M12 5v14M5 12h14',
  };
  const ic = k => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;
  const n = v => Number(v || 0).toLocaleString('tr-TR');
  const none = (t, more = '') => `<div class="pn-none"><p>${t}</p>${more}</div>`;
  const wait = (k = 8) => `<div class="pn-sk" role="status" aria-label="Yükleniyor">${'<i></i>'.repeat(k)}</div>`;
  const top = title => `<div class="top"><button class="back" type="button">${ic('back')}Ana sayfa</button><span class="crumb">${title}</span><span></span></div>`;
  const seg = (el, opts, cur, pick) => {
    el.innerHTML = opts.map(([v, t]) => `<button type="button" data-v="${v}" class="${v === cur ? 'on' : ''}" aria-pressed="${v === cur}">${t}</button>`).join('');
    el.querySelectorAll('button').forEach(b => b.onclick = () => pick(b.dataset.v));
  };
  const layer = (cls, html, label) => {
    const from = document.activeElement, ov = document.createElement('div');
    ov.className = cls;
    ov.innerHTML = html;
    const box = ov.firstElementChild;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', label); box.tabIndex = -1;
    const close = () => { if (ov.inert) return; Pencere.kaldir(ov); document.removeEventListener('keydown', esc, true); if (from && from.isConnected) from.focus({ preventScroll: true }); };
    const esc = e => {
      if (!ov.isConnected) return document.removeEventListener('keydown', esc, true);
      if (e.key === 'Escape' && [...document.querySelectorAll('.dlg,.yn-ov,.zoom')].filter(p => !p.inert).pop() === ov) { e.stopPropagation(); close(); }
    };
    ov.addEventListener('keydown', e => e.stopPropagation());
    ov.onclick = e => { if (e.target === ov) close(); };
    document.addEventListener('keydown', esc, true);
    document.body.append(ov); box.focus({ preventScroll: true });
    return { ov, box, close };
  };
  return { ic, n, none, wait, top, seg, layer, err: e => Soc.esc(e.code || e.message || String(e)) };
})();

const GAME_NAMES = { yemek: 'Lezzet Mezatı', takim5: '5 Takım Avı', sozluk: 'Sahte Sözlük', kariyer: 'Transfer Geçmişi', bomba: 'Futbolcu Bombası', arma: 'Arma Bulmaca', geo: 'Semt 360°', auction: 'Açık Artırma', ortak: 'Ortak Oyuncu', gizli: 'Gizli Futbolcu' };

Social.leaderboard = function () {
  mountScreen(root => {
    const { ic, n, none, wait } = Pn;
    let alive = true, token = 0;
    const st = Object.assign({ game: 'all', mode: 'solo', scope: 'all', period: 'all', region: 'all' }, (() => { try { return JSON.parse(localStorage.getItem('fe.lbf')) || {}; } catch (e) { return {}; } })());
    const GAMES = [['all', 'Genel toplam', '', 'puan'], ['bomba', 'Futbolcu Bombası', 'bomb', 'isim'], ['arma', 'Arma Bulmaca', 'shield', 'puan'], ['geo', 'Semt 360°', 'pin', 'puan'], ['auction', 'Açık Artırma', 'gavel', 'güç'],
      ['ortak', 'Ortak Oyuncu', 'link', 'doğru'], ['gizli', 'Gizli Futbolcu', 'ask', 'puan'], ['takim5', '5 Takım Avı', 'target', 'puan'], ['yemek', 'Lezzet Mezatı', 'food', 'puan']];
    const DUEL = ['auction', 'ortak', 'gizli', 'yemek'];
    const REGIONS = Geo.REGIONS, regOf = r => r.region || 'gaziemir';
    const grOf = id => (REGIONS.find(r => r.id === id) || REGIONS[0]).g;
    const bolge = () => st.region === 'all' ? '' : st.region.startsWith('g:') ? st.region.slice(2) : grOf(st.region);
    if (!GAMES.some(g => g[0] === st.game)) st.game = 'all';
    if (st.region !== 'all' && !REGIONS.some(r => r.id === st.region || 'g:' + r.g === st.region)) st.region = 'all';
    root.innerHTML = `<section class="pn sr">${Pn.top('Liderlik tablosu')}
      <div class="sr-w">
        <nav class="sr-g" id="tg" aria-label="Oyun seç"></nav>
        <div class="sr-m">
          <div class="sr-h"><h1 id="th"></h1><div class="sr-f">
            <div class="sg" id="tm" role="group" aria-label="Oyun türü"></div><div class="sg" id="tp" role="group" aria-label="Zaman"></div><div class="sg" id="ts" role="group" aria-label="Kimler"></div></div></div>
          <div class="sg sr-r" id="tb1" role="group" aria-label="Bölge"></div><div class="sg sr-r" id="tr" role="group" aria-label="Semt"></div>
          <div id="tb" aria-live="polite">${wait()}</div>
          <p class="sr-n" id="tn"></p>
          <section class="sr-c" id="ch" hidden></section>
        </div>
      </div></section>`;
    $('.back', root).onclick = () => Home.show();
    const pick = key => v => {
      st[key] = v;
      try { localStorage.setItem('fe.lbf', JSON.stringify(st)); } catch (e) {}
      draw(); load();
    };
    function draw() {
      if (DUEL.includes(st.game)) st.mode = 'duel';
      const tg = $('#tg', root), left = tg.scrollLeft;
      tg.innerHTML = GAMES.map(([id, t, k]) => `<button type="button" data-v="${id}" data-c="${k ? Art.group(k) : 'all'}" class="${st.game === id ? 'on' : ''}" aria-pressed="${st.game === id}">
        <i>${k && window.Sahne && Sahne.acik() ? `<img src="${Sahne.kucuk(k)}" alt="" loading="lazy">` : k ? Art.pic(k) : '<svg viewBox="0 0 240 150"><path d="M85 40h70v110H85z" fill="#ffc23d"/><path d="M15 80h66v70H15z" fill="#d5dedb"/><path d="M159 98h66v52h-66z" fill="#d08a52"/></svg>'}</i><span>${t}</span></button>`).join('');
      tg.scrollLeft = left;
      tg.querySelectorAll('button').forEach(b => b.onclick = () => pick('game')(b.dataset.v));
      const on = tg.querySelector('.on');
      if (tg.scrollWidth > tg.clientWidth) tg.scrollTo({ left: on.offsetLeft - (tg.clientWidth - on.offsetWidth) / 2 });
      $('#th', root).textContent = GAMES.find(g => g[0] === st.game)[1];
      $('#tm', root).hidden = DUEL.includes(st.game);
      Pn.seg($('#tm', root), [['solo', 'Tek kişilik'], ['duel', 'Düello']], st.mode, pick('mode'));
      Pn.seg($('#tp', root), [['day', 'Bugün'], ['week', 'Bu hafta'], ['all', 'Tüm zamanlar']], st.period, pick('period'));
      Pn.seg($('#ts', root), [['all', 'Herkes'], ['friends', 'Arkadaşlar']], st.scope, pick('scope'));
      const gr = bolge();
      $('#tb1', root).hidden = st.game !== 'geo'; $('#tr', root).hidden = st.game !== 'geo' || !gr;
      Pn.seg($('#tb1', root), [['all', 'Bütün semtler']].concat(Geo.GROUPS.map(g => ['g:' + g.id, g.name])), gr ? 'g:' + gr : 'all', pick('region'));
      if (gr) {
        const tr = $('#tr', root), l = REGIONS.filter(r => r.g === gr); tr.innerHTML = '';
        Pn.seg(tr, [['g:' + gr, 'Hepsi']].concat(l.map(r => [r.id, r.name])), st.region, pick('region'));
        l.forEach((r, i) => { if (!i || l[i - 1].e !== r.e) tr.children[tr.children.length - l.length + i].before(Object.assign(document.createElement('h3'), { className: 'sx-ey', textContent: r.e })); });
      }
    }
    async function champs(fe, my) {
      const el = $('#ch', root);
      if (st.game !== 'geo') { el.hidden = true; return; }
      const rows = await fe.scores({ game: 'geo', period: 'week' }).catch(() => []);
      if (!alive || my !== token) return;
      el.innerHTML = `<h2>Bu haftanın semt birincileri</h2><p>Semtinde birinci olan o semtin çerçevesini, bütün İzmir semtlerinde birinci olan Semt Allahı ünvanını kazanır.</p>${Geo.GROUPS.filter(g => !bolge() || g.id === bolge()).map(g => `<h3>${g.name}</h3>${[...new Set(REGIONS.filter(r => r.g === g.id).map(r => r.e))].map(e => `<h4>${e}</h4><ul>${REGIONS.filter(r => r.g === g.id && r.e === e).map(r => {
        const best = rows.filter(x => x.mode === 'solo' && regOf(x) === r.id).sort((a, b) => b.score - a.score)[0];
        return `<li><span>${Soc.esc(r.name)}</span>${best ? `${fe.avHTML(best.uid, best.username)}<b>${fe.nameHTML(best.uid, best.username)}</b><em>${n(best.score)}</em>` : '<b class="no">Henüz birinci yok</b>'}</li>`;
      }).join('')}</ul>`).join('')}`).join('')}`;
      el.hidden = false; fe.paint(el);
    }
    async function load() {
      const my = ++token, tb = $('#tb', root), tn = $('#tn', root), stale = () => !alive || my !== token;
      tb.innerHTML = wait(); tn.textContent = '';
      const fail = t => { tb.innerHTML = none(t, `<button class="big ghost" type="button">${ic('again')}Tekrar dene</button>`); tb.querySelector('button').onclick = load; };
      const fe = await Soc.fe();
      if (stale()) return;
      if (!fe) return fail('Bağlantı kurulamadı.');
      const me = fe.user();
      let rows;
      try { rows = await fe.scores({ game: st.game, period: st.period }); }
      catch (e) { if (!stale()) fail(e.code === 'permission-denied' ? 'Tablo açılamadı: Firestore kuralları yayınlanmamış olabilir.' : 'Tablo açılamadı.'); return; }
      if (stale()) return;
      rows = rows.filter(r => r.mode === st.mode);
      if (st.game === 'geo' && st.region !== 'all') rows = rows.filter(r => (st.region.startsWith('g:') ? 'g:' + grOf(regOf(r)) : regOf(r)) === st.region);
      champs(fe, my);
      if (st.scope === 'friends') {
        if (!me) { tb.innerHTML = none('Arkadaşlarını görmek için giriş yap.', '<button class="big" type="button">Giriş yap</button>'); tb.querySelector('button').onclick = () => fe.openAuth(); return; }
        const allow = new Set(fe.friends().map(f => f.uid).concat(me.uid));
        rows = rows.filter(r => allow.has(r.uid));
      }
      const by = new Map();
      for (const r of rows) {
        const a = by.get(r.uid) || { uid: r.uid, username: r.username, best: 0, pts: 0, wins: 0, pb: 0, games: 0 };
        a.best = Math.max(a.best, r.score); a.pts += r.pts || 0; a.wins += r.win ? 1 : 0; a.pb += r.pb ? 1 : 0; a.games++;
        by.set(r.uid, a);
      }
      const isAll = st.game === 'all', duel = st.mode === 'duel';
      const list = [...by.values()].sort(duel ? (a, b) => b.wins - a.wins || b.pts - a.pts : isAll ? (a, b) => b.pts - a.pts : (a, b) => b.best - a.best || b.pts - a.pts);
      if (!list.length) {
        tb.innerHTML = none('Burada henüz skor yok.', st.period !== 'all' ? '<button class="big ghost" type="button">Tüm zamanlara bak</button>' : '');
        const b = tb.querySelector('button'); if (b) b.onclick = () => pick('period')('all');
        return;
      }
      const unit = GAMES.find(g => g[0] === st.game)[3];
      const main = duel ? [a => a.wins, 'galibiyet'] : isAll ? [a => a.pts, 'puan'] : [a => a.best, unit];
      const COLS = (duel ? [['Puan', a => a.pts], ['Düello', a => a.games]] : [...(isAll ? [] : [['Toplam puan', a => a.pts]]), ['Rekor', a => a.pb], ['Oyun', a => a.games]]);
      const who = a => fe.avHTML(a.uid, a.username).replace('</i>', (fe.online(a.uid) ? '<em class="pres on"></em>' : '') + '</i>') + fe.nameHTML(a.uid, a.username);
      const mine = a => me && a.uid === me.uid;
      const row = (a, i) => `<tr class="${mine(a) ? 'me' : ''}"><td class="r">${i + 1}</td><th scope="row"><div>${who(a)}${mine(a) ? '<small>Sen</small>' : ''}</div></th><td class="m">${n(main[0](a))}</td>${COLS.map(c => `<td class="o">${n(c[1](a))}</td>`).join('')}</tr>`;
      const at = me ? list.findIndex(mine) : -1, rest = list.slice(3, 50);
      const head = main[1][0].toLocaleUpperCase('tr') + main[1].slice(1);
      tb.innerHTML = `<ol class="sr-p">${list.slice(0, 3).map((a, i) => `<li class="p${i + 1} ${mine(a) ? 'me' : ''}">
          ${fe.avHTML(a.uid, a.username, i ? 'lg' : 'xl')}<b>${fe.nameHTML(a.uid, a.username)}</b><div><strong>${n(main[0](a))}</strong><small>${main[1]}</small><i>${i + 1}</i></div></li>`).join('')}</ol>
        ${rest.length ? `<table class="sr-t"><thead><tr><th class="r" scope="col">Sıra</th><th scope="col">Oyuncu</th><th class="m" scope="col">${head}</th>${COLS.map(c => `<th class="o" scope="col">${c[0]}</th>`).join('')}</tr></thead>
          <tbody>${rest.map((a, i) => row(a, i + 3)).join('')}${at >= 50 ? '<tr class="gap" aria-hidden="true"><td colspan="6"></td></tr>' + row(list[at], at) : ''}</tbody></table>` : ''}`;
      tn.textContent = me ? (at < 0 ? 'Bu tabloda henüz skorun yok. Skorlar oyun bitince hesabına yazılır.' : '') : 'Skorunun tabloya girmesi için giriş yapmalısın.';
      fe.paint(tb);
    }
    draw(); load();
    return () => { alive = false; };
  });
};

Social.profile = function () {
  mountScreen(root => {
    const { ic, n } = Pn, esc = Soc.esc;
    let alive = true, fe = null, unlocked = null, tab = 'frames', note = null;
    root.innerHTML = `<section class="pn pr">${Pn.top('Profil')}<div class="pr-w" id="pw">${Pn.wait(5)}</div></section>`;
    $('.back', root).onclick = () => Home.show();
    const pw = $('#pw', root);
    const say = (id, t, bad) => { const m = $(id, root); if (m) { m.innerHTML = t; m.className = 'pn-msg' + (bad ? ' bad' : ''); } };
    const msg = (t, bad) => { note = [t, bad]; say('#pm', esc(t), bad); };

    const TABS = [['frames', 'Çerçeveler'], ['info', 'Bilgilerim'], ['acc', 'Hesap']];
    function draw() {
      const me = fe.me();
      if (!alive || !me) return;
      const ph = fe.okPhoto(me.photo) ? me.photo : '', st = fe.stats && fe.stats();
      pw.innerHTML = `
        <aside class="pr-me">
          <button class="pr-av" type="button" ${ph ? 'aria-label="Fotoğrafı büyüt"' : 'aria-label="Fotoğraf yükle"'}>${fe.avHTML(me.uid, me.username, 'xl')}</button>
          <h1>${fe.nameHTML(me.uid, me.username).replace('class="un"', 'class="un notitle"')}</h1>
          ${fe.isGod(me) ? '<p class="pr-ti">Semt Allahı</p>' : ''}
          <div class="pr-ph"><button class="big" id="up" type="button">${ic('photo')}Fotoğraf yükle</button>${ph ? `<button class="big ghost" id="repos" type="button">${ic('move')}Konumu ayarla</button><button class="big ghost" id="rmph" type="button">${ic('trash')}Kaldır</button>` : ''}</div>
          <input id="file" type="file" accept="image/*" hidden>
          <p class="pn-msg" id="pm" role="status"></p>
          ${st ? `<dl class="pr-st"><div><dt>Oyun</dt><dd>${n(st.games)}</dd></div><div><dt>Galibiyet</dt><dd>${n(st.wins)}</dd></div><div><dt>Giriş günü</dt><dd>${n(st.logins)}</dd></div><div><dt>Üst üste gün</dt><dd>${n(st.streak)}</dd></div></dl>` : ''}
          <div class="pr-go">
            <button class="big ghost" id="fr" type="button">${ic('chat')}Arkadaşlar ve mesajlar</button>
            ${(fe.isAdmin && fe.isAdmin()) || (fe.isMod && fe.isMod()) ? `<button class="big ghost" id="admo" type="button">${ic('shield')}Yönetim paneli</button>` : ''}
            <button class="big ghost" id="out" type="button">${ic('out')}<span>Çıkış yap</span></button>
          </div>
        </aside>
        <div class="pr-m"><div class="sg pr-tabs" id="pt" role="group" aria-label="Profil bölümü"></div><div id="pb"></div></div>`;
      if (note) say('#pm', esc(note[0]), note[1]);
      Pn.seg($('#pt', root), TABS, tab, v => { tab = v; draw(); });
      ({ frames, info, acc })[tab]($('#pb', root), me, ph, st);
      fe.paint(pw);
      const place = async src => {
        try {
          const url = await cropPhoto(src);
          if (!url) return msg('');
          msg('Yükleniyor…');
          await fe.saveProfile({ photo: url }); msg('Fotoğraf güncellendi.'); draw();
        } catch (x) { msg(x.message && !x.code ? x.message : 'Fotoğraf kaydedilemedi.', true); }
      };
      const file = $('#file', root);
      file.onchange = () => { const f = file.files[0]; file.value = ''; if (f) place(f); };
      $('#up', root).onclick = () => file.click();
      $('.pr-av', root).onclick = e => { e.stopPropagation(); if (ph) zoomPhoto(ph, me.username); else file.click(); };
      if (ph) {
        $('#repos', root).onclick = () => place(ph);
        $('#rmph', root).onclick = async () => { try { await fe.saveProfile({ photo: '' }); msg('Fotoğraf kaldırıldı.'); draw(); } catch (x) { msg('Kaldırılamadı.', true); } };
        const t = new Image();
        t.onload = () => { if (alive && t.naturalWidth < 600 && !note) msg('Fotoğrafın düşük çözünürlüklü. Keskin görünmesi için yeniden yükle.'); };
        t.src = ph;
      }
      $('#fr', root).onclick = () => fe.openPanel('friends');
      const admo = $('#admo', root); if (admo) admo.onclick = () => (fe.isAdmin() ? Social.admin() : Social.ozet());
      leave('#out', () => fe.signOut());
    }
    function leave(id, fn) {
      $(id, root).onclick = async e => {
        const b = e.currentTarget, t = b.querySelector('span'), old = t.textContent;
        b.disabled = true; t.textContent = 'Çıkılıyor…';
        try { await fn(); Home.show(); } catch (x) { b.disabled = false; t.textContent = old; }
      };
    }
    function frames(el, me, ph, st) {
      const all = fe.FRAMES, worn = me.frame || '', open = new Set(unlocked || me.unlocked || []);
      const has = f => !f.need || open.has(f.id);
      const CATS = [['seri', 'Giriş serisi'], ['giris', 'Giriş ödülleri'], ['oyun', 'Oyun ve galibiyet'], ['hafta', 'Haftanın en iyileri'], ['sampiyon', 'Oyun şampiyonları'], ['semt', 'Semt şampiyonları'], ['ozel', 'Özel ödüller']];
      const cat = f => (f.region ? 'semt' : f.cat || 'giris');
      const card = f => {
        const got = st && f.req && st[f.req.k] !== undefined ? Math.min(st[f.req.k], f.req.n) : null;
        return `<li class="${worn === f.id ? 'on' : ''} ${has(f) ? '' : 'no'}">
          <i class="av lg" data-f="${f.id}" data-r="${Cerceve.renk(me.uid)}">${ph ? '' : esc(me.username[0].toUpperCase())}</i>
          <b>${esc(f.name)}</b>
          ${has(f) ? `<button class="big ${worn === f.id ? '' : 'ghost'}" type="button" data-f="${f.id}" ${worn === f.id ? 'disabled' : ''}>${worn === f.id ? ic('check') + 'Takılı' : 'Tak'}</button>`
            : `<p>${ic('lock')}${esc(f.need)}</p>${got === null ? '' : `<span class="pg" role="img" aria-label="${got} / ${f.req.n}"><i style="width:${got / f.req.n * 100}%"></i></span><small>${n(got)} / ${n(f.req.n)}</small>`}`}</li>`;
      };
      const gun = (st || me).streak || 0, sira = all.find(f => f.req && f.req.k === 'streak' && f.req.n > gun && !has(f));
      const kart = `<section class="sk-k">${sira ? `<i class="av xl" data-f="${sira.id}" data-r="${Cerceve.renk(me.uid)}">${ph ? '' : esc(me.username[0].toUpperCase())}</i>` : ''}
        <div><h2>${gun > 1 ? gun + ' gündür üst üste buradasın' : 'Giriş serin başladı'}</h2>
        <p>${sira ? `${sira.req.n - gun} gün daha gel, <b>${esc(sira.name)}</b> çerçevesi senin olsun. Bir gün atlarsan seri baştan başlar.` : 'Seri çerçevelerinin hepsi senin.'}</p>
        ${sira ? `<span class="pg" role="img" aria-label="${gun} / ${sira.req.n} gün"><i style="width:${gun / sira.req.n * 100}%"></i></span><small>${gun} / ${sira.req.n} gün</small>` : ''}</div></section>`;
      el.innerHTML = kart + `<p class="pr-ct"><b>${all.filter(has).length}</b> / ${all.length} çerçeve açık. Takılı çerçeve sohbette ve liderlikte görünür.</p>`
        + CATS.map(([c, t]) => `<h2>${t}</h2><ul class="pr-f">${all.filter(f => cat(f) === c).map(card).join('')}</ul>`).join('');
      el.querySelectorAll('.av[data-f]').forEach(i => Cerceve.giy(i, { photo: ph, frame: i.dataset.f }));
      el.querySelectorAll('button[data-f]').forEach(b => b.onclick = async () => {
        b.disabled = true;
        try { await fe.saveProfile({ frame: b.dataset.f }); msg(b.dataset.f ? 'Çerçeve takıldı.' : 'Çerçeve çıkarıldı.'); draw(); } catch (x) { b.disabled = false; msg('Çerçeve takılamadı.', true); }
      });
    }
    function info(el, me) {
      const wait = me.nameAt && Date.now() - me.nameAt < fe.renameEvery;
      el.innerHTML = `
        <form class="pr-s" id="bf"><label for="bio">Hakkımda</label><p>Profiline girenler görür. En fazla 160 karakter.</p>
          <textarea id="bio" maxlength="160" rows="3" placeholder="Hangi takımı tutuyorsun, en sevdiğin futbolcu kim?">${esc(me.bio || '')}</textarea>
          <label class="pr-tg"><input type="checkbox" id="zoom" ${me.noZoom ? '' : 'checked'}><span>Başkaları profil fotoğrafımı büyütebilsin</span></label>
          <div class="pr-a"><button class="big" type="submit">Kaydet</button><button class="big ghost" id="mine" type="button">Başkası nasıl görüyor?</button></div>
          <p class="pn-msg" id="bm" role="status"></p></form>
        <form class="pr-s" id="nf" autocomplete="off"><label for="nn">Kullanıcı adı</label>
          <p>7 günde bir değiştirebilirsin. Eski adın kilitlenir; sen dahil kimse bir daha alamaz.</p>
          <div class="pr-i"><span>@</span><input id="nn" maxlength="21" placeholder="${esc(me.username)}" autocapitalize="off" autocorrect="off" spellcheck="false" ${wait ? 'disabled' : ''}><button class="big" type="submit" id="nb" ${wait ? 'disabled' : ''}>Değiştir</button></div>
          <p class="pn-msg" id="nm" role="status">${wait ? 'Bir sonraki değişiklik: <b>' + new Date(me.nameAt + fe.renameEvery).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + '</b>' : ''}</p></form>`;
      const zoom = $('#zoom', root), save = p => fe.saveProfile(p).then(() => say('#bm', 'Kaydedildi.'), () => say('#bm', 'Kaydedilemedi.', true));
      el.querySelectorAll('textarea,#nn').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
      $('#bf', root).onsubmit = e => { e.preventDefault(); save({ bio: $('#bio', root).value.replace(/\s+/g, ' ').trim().slice(0, 160), noZoom: !zoom.checked }); };
      zoom.onchange = () => save({ noZoom: !zoom.checked });
      $('#mine', root).onclick = () => Social.user(me.uid);
      let armed = '';
      const nn = $('#nn', root), nb = $('#nb', root);
      nn.oninput = () => { armed = ''; nb.textContent = 'Değiştir'; say('#nm', ''); };
      $('#nf', root).onsubmit = async e => {
        e.preventDefault();
        const u = nn.value.trim().toLowerCase().replace(/^@/, '');
        if (!/^[a-z0-9_.]{3,20}$/.test(u)) return say('#nm', fe.errText({ message: 'badname' }), true);
        if (u === me.username) return say('#nm', fe.errText({ message: 'same' }), true);
        if (armed !== u) {
          armed = u; nb.textContent = 'Eminim, değiştir';
          return say('#nm', `Adın <b>@${esc(u)}</b> olacak. <b>@${esc(me.username)}</b> kilitlenecek ve bir daha kullanılamayacak. Onaylamak için tekrar bas.`);
        }
        nb.disabled = true; say('#nm', 'Kaydediliyor…');
        try { await fe.rename(u); draw(); say('#nm', `Yeni adın <b>@${esc(u)}</b>.`); }
        catch (x) { nb.disabled = false; armed = ''; nb.textContent = 'Değiştir'; say('#nm', fe.errText(x), true); }
      };
    }
    function acc(el, me) {
      el.innerHTML = `<div class="pr-s"><b>Giriş yapılan hesap</b><p class="pr-mail">${esc(fe.email() || '@' + me.username)}</p>
        <p>Ortak tahtada sıra başkasına geçince buradan onun hesabına geç.</p><div class="pr-a"><button class="big" id="sw" type="button">${ic('user')}<span>Başka hesaba geç</span></button></div></div>`;
      leave('#sw', () => fe.switchAccount());
    }
    (async () => {
      fe = await Soc.fe();
      if (!alive) return;
      if (!fe || !fe.me()) {
        pw.innerHTML = Pn.none('Profilini düzenlemek için giriş yap.', '<button class="big" type="button">Giriş yap</button>');
        pw.querySelector('button').onclick = () => fe && fe.openAuth();
        return;
      }
      draw();
      unlocked = await fe.checkUnlocks().catch(() => fe.me() && fe.me().unlocked || []);
      if (tab === 'frames') draw();
    })();
    return () => { alive = false; };
  });
};

function zoomPhoto(src, name) {
  if (!window.FE || !FE.okPhoto(src)) return;
  document.querySelector('.zoom')?.remove();
  const l = Pn.layer('zoom', `<div class="zoom-b"><img alt="@${Soc.esc(name)} profil fotoğrafı" src="${src}"><button class="pn-x" type="button" aria-label="Kapat">${Pn.ic('x')}</button></div>`, '@' + name + ' profil fotoğrafı');
  l.ov.onclick = l.close;
}
Social.user = async function (uid) {
  const fe = await Soc.fe();
  if (!fe) return;
  if (!fe.user()) return fe.openAuth();
  document.querySelector('.uvd')?.remove();
  const { ic, n, none } = Pn, esc = Soc.esc;
  const { ov, box, close } = Pn.layer('dlg uvd', `<div class="dlg-b uk">${Pn.wait(4)}</div>`, 'Oyuncu profili');
  const X = `<button class="pn-x" type="button" aria-label="Kapat">${ic('x')}</button>`;
  const fail = t => { box.innerHTML = X + none(t); box.querySelector('.pn-x').onclick = close; };
  let u, rows = [];
  try { [u, rows] = await Promise.all([fe.loadUser(uid), fe.userScores(uid).catch(() => [])]); }
  catch (e) { return fail('Profil açılamadı.'); }
  if (!ov.isConnected) return;
  if (!u) return fail('Kullanıcı bulunamadı.');
  const state = fe.friendState(uid), self = state === 'self', ph = fe.okPhoto(u.photo) ? u.photo : '';
  const canZoom = !!ph && (self || !u.noZoom);
  const won = fe.FRAMES.filter(f => f.need && (u.unlocked || []).includes(f.id)).sort((a, b) => (b.title ? 1 : 0) - (a.title ? 1 : 0));
  const by = {};
  let wins = 0, duels = 0;
  for (const r of rows) {
    const g = by[r.game] = by[r.game] || { best: 0, n: 0 };
    g.best = Math.max(g.best, r.score || 0); g.n++;
    if (r.mode === 'duel') { duels++; if (r.win) wins++; }
  }
  const games = Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 6);
  const online = !self && state === 'friend' && fe.online(uid);
  box.innerHTML = `${X}
    <div class="uk-h"><button class="uk-av" type="button" ${canZoom ? 'aria-label="Fotoğrafı büyüt"' : 'disabled aria-label="Profil fotoğrafı"'}>${fe.avHTML(uid, u.username, 'xl')}</button>
      <div><h2>${fe.nameHTML(uid, u.username)}</h2><p>${online ? '<em class="pres on"></em>Çevrimiçi' : state === 'friend' ? 'Arkadaşın' : self ? 'Bu sensin' : 'Oyuncu'}</p></div></div>
    ${u.bio ? `<p class="uk-b">${esc(Clean.text(u.bio))}</p>` : ''}
    <dl class="pr-st uk-st"><div><dt>Oyun</dt><dd>${n(rows.length)}</dd></div><div><dt>Düello</dt><dd>${n(duels)}</dd></div><div><dt>Galibiyet</dt><dd>${n(wins)}</dd></div></dl>
    ${games.length ? `<table class="uk-t"><thead><tr><th scope="col">Oyun</th><th scope="col">En iyi</th><th scope="col">Oynama</th></tr></thead><tbody>${games.map(([g, v]) => `<tr><th scope="row">${esc(GAME_NAMES[g] || g)}</th><td><b>${n(v.best)}</b></td><td>${n(v.n)}</td></tr>`).join('')}</tbody></table>` : ''}
    ${won.length ? `<h3>Kazandığı çerçeveler</h3><ul class="uk-f">${won.map(f => `<li><i class="av" data-f="${f.id}" data-r="${Cerceve.renk(uid)}"></i>${esc(f.name)}</li>`).join('')}</ul>` : ''}
    <div class="uk-a" id="uva"></div><p class="pn-msg" id="uvm" role="status"></p>`;
  box.querySelectorAll('.av[data-f]').forEach(i => Cerceve.giy(i, { photo: ph, frame: i.dataset.f }));
  fe.paint(box);
  box.querySelector('.pn-x').onclick = close;
  box.querySelector('.uk-av').onclick = e => { e.stopPropagation(); if (canZoom) zoomPhoto(ph, u.username); };
  const acts = box.querySelector('#uva'), msg = t => { box.querySelector('#uvm').textContent = t; };
  const btn = (icon, txt, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.innerHTML = ic(icon) + `<span>${txt}</span>`; b.onclick = fn; acts.append(b); return b; };
  if (self) btn('user', 'Profilini düzenle', 'big', () => { close(); Social.profile(); });
  else if (state === 'friend') btn('chat', 'Mesaj gönder', 'big', () => { close(); fe.dm(uid); });
  else if (state === 'out') btn('check', 'Arkadaşlık isteği gönderildi', 'big ghost', () => {}).disabled = true;
  else {
    const b = btn('plus', state === 'in' ? 'İsteği kabul et' : 'Arkadaş ekle', 'big', async () => {
      b.disabled = true;
      try { await fe.requestFriend(uid); b.querySelector('span').textContent = state === 'in' ? 'Artık arkadaşsınız' : 'İstek gönderildi'; msg(state === 'in' ? 'Artık özel mesaj gönderebilirsin.' : 'Kabul edince özel mesaj gönderebilirsin.'); }
      catch (x) { b.disabled = false; msg('Gönderilemedi. Tekrar dene.'); }
    });
    msg('Mesajlaşmak için önce arkadaş ekle.');
  }
};
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('.av[data-uid], .un[data-nuid]');
  if (!t || t.closest('.uk, .pr, .yn, .yn-ov, .acct-pill, .zoom') || (t.matches('.un') && t.closest('.fx-open'))) return;
  const uid = t.dataset.uid || t.dataset.nuid;
  if (!uid) return;
  e.preventDefault(); e.stopPropagation();
  Social.user(uid);
}, true);

const Yn = (() => {
  const { n } = Pn, esc = s => Soc.esc(s);
  const ms = t => t?.toMillis?.() || 0;
  const date = t => (t ? new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Bilinmiyor');
  const when = t => (t ? new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'Bilinmiyor');
  const ad = g => esc(GAME_NAMES[g] || g);
  const gore = rows => {
    const per = new Map();
    for (const r of rows) {
      const a = per.get(r.game) || { game: r.game, n: 0, d: 0, w: 0, best: 0 };
      a.n++; if (r.mode === 'duel') { a.d++; if (r.win) a.w++; }
      a.best = Math.max(a.best, r.score || 0); per.set(r.game, a);
    }
    return [...per.values()].sort((x, y) => y.n - x.n);
  };
  const tablo = list => `<table class="uk-t"><thead><tr><th scope="col">Oyun</th><th scope="col">En iyi</th><th scope="col">Oynama</th><th scope="col">Düello</th></tr></thead><tbody>${list.map(a => `<tr><th scope="row">${ad(a.game)}</th><td><b>${n(a.best)}</b></td><td>${n(a.n)}</td><td>${a.d ? n(a.w) + ' / ' + n(a.d) : '–'}</td></tr>`).join('')}</tbody></table>`;
  const gecmis = (list, zaman) => `<table class="uk-t"><thead><tr><th scope="col">Oyun</th><th scope="col">Skor</th><th scope="col">Sonuç</th><th scope="col">Zaman</th></tr></thead><tbody>${list.slice(0, 300).map(r => `<tr><th scope="row">${ad(r.game)}${r.region ? ', ' + esc((Geo.REGIONS.find(x => x.id === r.region) || { name: r.region }).name) : ''}</th><td><b>${n(r.score)}</b></td>
    <td>${r.mode === 'duel' ? (r.win ? '<b class="ok">Kazandı</b>' : 'Kaybetti') : r.pb ? '<b class="ok">Rekor</b>' : 'Tek kişilik'}</td><td>${zaman(ms(r.at))}</td></tr>`).join('')}</tbody></table>${list.length > 300 ? '<p class="yn-mt">En yeni 300 oyun gösteriliyor.</p>' : ''}`;
  function days(scores) {
    const start = new Date(); start.setHours(0, 0, 0, 0);
    const out = Array.from({ length: 14 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() - 13 + i); return { d, n: 0 }; });
    const key = d => d.getFullYear() * 1e4 + d.getMonth() * 100 + d.getDate(), at = new Map(out.map(x => [key(x.d), x]));
    for (const r of scores) { const x = at.get(key(new Date(ms(r.at)))); if (x) x.n++; }
    return out;
  }
  function chart(list) {
    const max = Math.max(1, ...list.map(x => x.n)), step = [1, 2, 5].flatMap(k => [k, k * 10, k * 100, k * 1000]).sort((a, b) => a - b).find(s => s * 4 >= max) || 5000;
    const lines = Math.ceil(max / step), top = lines * step, peak = list.findIndex(x => x.n === max);
    const name = (d, i) => (i === 13 ? 'Bugün' : d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }));
    return `<div class="yn-ch" style="--k:${lines}"><div class="yn-y" aria-hidden="true">${Array.from({ length: lines + 1 }, (_, i) => `<span>${n(top - i * step)}</span>`).join('')}</div>
      <ul>${list.map((x, i) => `<li tabindex="0" aria-label="${name(x.d, i)}: ${x.n} oyun"><i style="height:${x.n / top * 100}%"></i>${x.n && (i === peak || i === 13) ? `<b style="bottom:${x.n / top * 100}%">${n(x.n)}</b>` : ''}
        <em>${n(x.n)} oyun<small>${x.d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', weekday: 'long' })}</small></em><span class="${i % 3 === 1 ? '' : 'l'}">${name(x.d, i)}</span></li>`).join('')}</ul></div>`;
  }
  return { ms, date, when, ad, gore, tablo, gecmis, days, chart };
})();

Social.admin = function () {
  mountScreen(root => {
    const { ic, n, none } = Pn, { ms, date, when, chart, days } = Yn, esc = Soc.esc, DAY = 864e5;
    let alive = true, fe = null, users = [], bans = new Map(), byUser = new Map(), scores = [], fails = [];
    const st = { q: '', show: 'all', sort: 'seen', dir: -1 };
    root.innerHTML = `<section class="pn yn">${Pn.top('Yönetim paneli')}<div class="yn-w" id="aw">${Pn.wait()}</div></section>`;
    $('.back', root).onclick = () => Home.show();
    const aw = $('#aw', root);
    const ago = t => {
      if (!t) return 'Hiç';
      const m = Math.round((Date.now() - t) / 60000);
      return m < 1 ? 'Az önce' : m < 60 ? m + ' dk önce' : m < 1440 ? Math.round(m / 60) + ' sa önce' : Math.round(m / 1440) + ' gün önce';
    };
    const online = u => u.state === 'online' && Date.now() - ms(u.lastSeen) < 90000;
    const sum = u => u._s || (u._s = (byUser.get(u.uid) || []).reduce((a, r) => { a.n++; if (r.mode === 'duel') { a.d++; if (r.win) a.w++; } return a; }, { n: 0, d: 0, w: 0 }));

    async function load() {
      fe = await Soc.fe();
      if (!alive) return;
      if (!fe || !fe.isAdmin || !fe.isAdmin()) { aw.innerHTML = none('Bu sayfa sadece yöneticiye açık.'); return; }
      fails = [];
      const part = (name, p) => p.catch(e => { console.error('Yönetim: ' + name, e); fails.push(name + ' (' + (e.code || e.message) + ')'); return null; });
      const [u, sc, b] = await Promise.all([part('kullanıcılar', fe.admin.users()), part('skorlar', fe.admin.scores()), part('engeller', fe.admin.bans())]);
      if (!alive) return;
      users = (u || []).map(x => ({ ...x })); scores = sc || []; bans = b || new Map(); byUser = new Map();
      for (const r of scores) { if (!byUser.has(r.uid)) byUser.set(r.uid, []); byUser.get(r.uid).push(r); }
      draw();
    }
    function draw() {
      const cur = fe.admin.current(), live = !!(cur && cur.on), list = days(scores);
      aw.innerHTML = `
        ${fails.length ? `<p class="yn-er" role="alert">Yüklenemeyen bölüm: ${esc(fails.join(', '))}</p>` : ''}
        <dl class="yn-st">
          <div><dt>Kullanıcı</dt><dd>${n(users.length)}</dd></div><div><dt>Şu an çevrimiçi</dt><dd>${n(users.filter(online).length)}</dd></div>
          <div><dt>Son 24 saatte aktif</dt><dd>${n(users.filter(u => ms(u.lastSeen) > Date.now() - DAY).length)}</dd></div>
          <div><dt>Bugün oynanan</dt><dd>${n(list[13].n)}</dd></div><div><dt>Toplam oyun</dt><dd>${n(scores.length)}${scores.length >= 10000 ? '+' : ''}</dd></div><div><dt>Düello</dt><dd>${n(scores.filter(r => r.mode === 'duel').length)}</dd></div>
        </dl>
        <section class="yn-c"><h2>Son 14 günde oynanan oyun</h2>${chart(list)}</section>
        <section class="yn-an"><h2>Duyuru</h2><p>Sitenin üstünde herkese görünür. Kapatan kişiye aynı duyuru bir daha çıkmaz.</p>
          <textarea id="annT" maxlength="280" rows="3" aria-label="Duyuru metni" placeholder="Örn. Bu akşam 20.00'de Semt 360 turnuvası var!">${esc(live ? cur.text : '')}</textarea>
          <div class="pr-a"><button class="big" id="annGo" type="button">Yayınla</button><button class="big ghost" id="annOff" type="button" ${live ? '' : 'disabled'}>Kaldır</button></div>
          <p class="pn-msg" id="annM" role="status">${live ? 'Şu an yayında.' : 'Yayında duyuru yok.'}</p></section>
        <section class="yn-u"><div class="yn-uh"><h2>Kullanıcılar</h2><div class="sg" id="us" role="group" aria-label="Süz"></div>
            <label class="yn-q">${ic('search')}<input id="q" type="search" placeholder="Kullanıcı ara" aria-label="Kullanıcı ara" autocomplete="off" autocapitalize="off" spellcheck="false" value="${esc(st.q)}"></label>
            <button class="big ghost" id="re" type="button">${ic('again')}Yenile</button></div>
          <div id="ul"></div></section>`;
      const say = (x, bad) => { const m = $('#annM', root); m.textContent = x; m.className = 'pn-msg' + (bad ? ' bad' : ''); };
      const annT = $('#annT', root), off = $('#annOff', root), q = $('#q', root);
      const send = async (text, ok, no) => {
        try { await fe.admin.announce(text); say(ok); off.disabled = !text; if (!text) annT.value = ''; } catch (e) { say(no + ': ' + (e.code || e.message), true); }
      };
      $('#annGo', root).onclick = () => (annT.value.trim() ? send(annT.value.trim(), 'Yayınlandı: herkesin ekranında.', 'Yayınlanamadı') : say('Önce duyuru metnini yaz.', true));
      off.onclick = () => send('', 'Duyuru kaldırıldı.', 'Kaldırılamadı');
      [annT, q].forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
      q.oninput = () => { st.q = q.value.trim().toLowerCase(); table(); };
      $('#re', root).onclick = e => { e.currentTarget.disabled = true; load(); };
      table();
    }
    const COLS = [['name', 'Kullanıcı', u => String(u.username || '')], ['seen', 'Son görülme', u => ms(u.lastSeen)], ['made', 'Kayıt', u => ms(u.createdAt)], ['games', 'Oyun', u => sum(u).n], ['wins', 'Düello galibiyeti', u => sum(u).w]];
    function table() {
      const me = fe.user(), F = { all: () => true, on: online, ban: u => bans.has(u.uid) };
      Pn.seg($('#us', root), [['all', 'Hepsi'], ['on', 'Çevrimiçi'], ['ban', 'Engelli']].map(([v, t]) => [v, `${t} <small>${users.filter(F[v]).length}</small>`]), st.show, v => { st.show = v; table(); });
      const val = COLS.find(c => c[0] === st.sort)[2];
      const rows = users.filter(u => F[st.show](u) && (!st.q || String(u.username || '').includes(st.q)))
        .sort((a, b) => st.dir * (typeof val(a) === 'string' ? val(a).localeCompare(val(b), 'tr') : val(a) - val(b)));
      const ul = $('#ul', root);
      ul.innerHTML = `<table class="yn-t"><thead><tr>${COLS.map(([k, t]) => `<th scope="col" class="c-${k}" aria-sort="${st.sort === k ? (st.dir > 0 ? 'ascending' : 'descending') : 'none'}"><button type="button" data-k="${k}">${t}<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg></button></th>`).join('')}<th class="c-go"></th></tr></thead><tbody>${rows.map(u => {
        const s = sum(u);
        return `<tr data-u="${esc(u.uid)}"><th scope="row"><div>${fe.avHTML(u.uid, u.username)}<button type="button">@${esc(u.username || '?')}</button>${me && u.uid === me.uid ? '<small>Sen</small>' : ''}${bans.has(u.uid) ? '<small class="bad">Engelli</small>' : ''}</div></th>
          <td class="c-seen">${online(u) ? '<em class="pres on"></em>Çevrimiçi' : ago(ms(u.lastSeen))}</td><td class="c-made">${date(ms(u.createdAt))}</td><td class="c-games">${n(s.n)}</td><td class="c-wins">${n(s.w)} / ${n(s.d)}</td><td class="c-go">${ic('next')}</td></tr>`;
      }).join('')}</tbody></table>${rows.length ? '' : none(st.q ? `"${esc(st.q)}" ile eşleşen kullanıcı yok.` : 'Bu grupta kullanıcı yok.')}`;
      fe.paint(ul);
      ul.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; st.dir = st.sort === k ? -st.dir : k === 'name' ? 1 : -1; st.sort = k; table(); $(`[data-k="${k}"]`, root).focus(); });
      ul.querySelectorAll('tbody tr').forEach(r => r.onclick = () => { r.querySelector('button').focus({ preventScroll: true }); person(users.find(u => u.uid === r.dataset.u)); });
    }
    function person(u) {
      const rows = (byUser.get(u.uid) || []).slice().sort((x, y) => ms(y.at) - ms(x.at)), s = sum(u), per = Yn.gore(rows);
      const { box, close } = Pn.layer('yn-ov', '<aside class="yn-dr"></aside>', '@' + u.username + ' ayrıntıları');
      const self = fe.user() && fe.user().uid === u.uid;
      function paint(open) {
        const ban = bans.get(u.uid), worn = fe.FRAMES.find(f => f.id === (u.frame || ''));
        box.innerHTML = `<button class="pn-x" type="button" aria-label="Kapat">${ic('x')}</button>
          <div class="uk-h">${fe.avHTML(u.uid, u.username, 'xl')}<div><h2>@${esc(u.username || '?')}</h2><p>${online(u) ? '<em class="pres on"></em>Çevrimiçi' : 'Son görülme: ' + ago(ms(u.lastSeen)).toLocaleLowerCase('tr')}</p></div></div>
          ${ban ? `<p class="yn-er">Bu hesap engelli${ban.reason ? '. Sebep: ' + esc(ban.reason) : '.'}</p>` : ''}
          ${u.bio ? `<p class="uk-b">${esc(u.bio)}</p>` : ''}
          <div class="yn-ac"><button class="big ghost" data-a="view" type="button">${ic('user')}Profili gör</button><button class="big ghost" data-a="grant" type="button">${ic('ring')}Çerçeve ver</button><button class="big ghost" data-a="take" type="button">${ic('x')}Kaldır</button>
            ${self ? '' : `<button class="big ghost" data-a="ban" type="button">${ic('ban')}${ban ? 'Engeli kaldır' : 'Engelle'}</button><button class="big ghost del" data-a="wipe" type="button">${ic('trash')}Sil</button>`}</div>
          <div id="ya"></div>
          <dl class="pr-st yn-in"><div><dt>Oyun</dt><dd>${n(s.n)}</dd></div><div><dt>Düello galibiyeti</dt><dd>${n(s.w)} / ${n(s.d)}</dd></div><div><dt>Oynadığı gün</dt><dd>${n(new Set(rows.map(r => r.day)).size)}</dd></div>
            <div><dt>Giriş günü</dt><dd>${n(u.logins)}</dd></div><div><dt>Üst üste gün</dt><dd>${n(u.streak)}</dd></div><div><dt>Açık çerçeve</dt><dd>${n((u.unlocked || []).length)}</dd></div></dl>
          <p class="yn-mt">Kayıt: ${date(ms(u.createdAt))}. Takılı çerçeve: ${worn && worn.id ? esc(worn.name) : 'yok'}.</p>
          ${rows.length ? `<h3>Oyunlara göre</h3>${Yn.tablo(per)}
          <div class="yn-hh"><h3>Oyun geçmişi</h3>${per.length > 1 ? `<select id="dg" aria-label="Oyuna göre süz"><option value="">Bütün oyunlar</option>${per.map(a => `<option value="${esc(a.game)}">${Yn.ad(a.game)}</option>`).join('')}</select>` : ''}</div><div id="dh"></div>` : none('Hiç oyun kaydı yok.')}`;
        fe.paint(box);
        box.querySelector('.pn-x').onclick = close;
        const hist = g => { $('#dh', box).innerHTML = Yn.gecmis(rows.filter(r => !g || r.game === g), when); };
        if (rows.length) hist('');
        const sel = $('#dg', box); if (sel) sel.onchange = () => hist(sel.value);
        box.querySelectorAll('[data-a]').forEach(b => b.onclick = () => (b.dataset.a === 'view' ? Social.user(u.uid) : ACT[b.dataset.a]()));
        if (open) say(open);
      }
      const say = (t, bad) => { $('#ya', box).innerHTML = `<p class="pn-msg ${bad ? 'bad' : ''}" role="status">${esc(t)}</p>`; };
      function ask(html, yes, go, danger) {
        const el = $('#ya', box);
        el.innerHTML = `<form class="yn-fo ${danger ? 'del' : ''}">${html}<div class="pr-a"><button class="big" type="submit">${yes}</button><button class="big ghost" type="button">Vazgeç</button></div><p class="pn-msg bad" role="alert"></p></form>`;
        const fo = el.firstElementChild, [ok, no] = fo.querySelectorAll('.pr-a button');
        no.onclick = () => { el.innerHTML = ''; };
        fo.onsubmit = async e => {
          e.preventDefault(); ok.disabled = true; ok.textContent = 'Bekle…';
          try { await go(fo); } catch (x) { console.error('Yönetim işlemi', x); ok.disabled = false; ok.textContent = yes; fo.querySelector('.pn-msg').textContent = 'Yapılamadı: ' + (x.code || x.message); }
        };
        const first = fo.querySelector('input,button'); first.focus({ preventScroll: true }); fo.scrollIntoView({ block: 'nearest' });
        return fo;
      }
      const ACT = {
        grant() {
          const own = new Set(u.unlocked || []), opts = fe.FRAMES.filter(f => f.id && !own.has(f.id));
          if (!opts.length) return say('Bu kullanıcı bütün çerçevelere sahip.');
          const ph = fe.okPhoto(u.photo) ? u.photo : '';
          const fo = ask(`<fieldset><legend>Hangi çerçeve verilsin?</legend><div class="yn-gr">${opts.map((f, i) => `<label><input type="radio" name="f" value="${f.id}" ${i ? '' : 'checked'}><i class="av lg" data-f="${f.id}" data-r="${Cerceve.renk(u.uid)}"></i><span>${esc(f.name)}</span></label>`).join('')}</div></fieldset>`, 'Çerçeveyi ver', async f => {
            const id = new FormData(f).get('f');
            await fe.admin.grant(u.uid, id); u.unlocked = [...own, id]; u.alinan = (u.alinan || []).filter(x => x !== id);
            paint(fe.FRAMES.find(x => x.id === id).name + ' çerçevesi verildi.');
          });
          fo.querySelectorAll('.av').forEach(i => Cerceve.giy(i, { photo: ph, frame: i.dataset.f }));
        },
        take() {
          const own = new Set(u.unlocked || []), list = fe.FRAMES.filter(f => f.id && own.has(f.id)).sort((a, b) => (b.title ? 1 : 0) - (a.title ? 1 : 0));
          const ph = fe.okPhoto(u.photo) ? u.photo : '', ek = [[ph, 'photo', 'Profil fotoğrafı'], [u.bio, 'bio', 'Hakkında yazısı']].filter(x => x[0]);
          if (!list.length && !ek.length) return say('Kaldırılacak bir şey yok.');
          const fo = ask(`${list.length ? `<fieldset><legend>Hangileri kaldırılsın?</legend><div class="yn-gr">${list.map(f => `<label><input type="checkbox" name="f" value="${f.id}"><i class="av lg" data-f="${f.id}" data-r="${Cerceve.renk(u.uid)}"></i><span>${esc(f.name)}${f.title ? '<small>Ünvan</small>' : f.id === u.frame ? '<small>Takılı</small>' : ''}</span></label>`).join('')}</div></fieldset>
              <button class="yn-hp" type="button" data-hep>Hepsini seç</button>` : ''}
            ${ek.map(([, k, t]) => `<label class="yn-ek"><input type="checkbox" name="${k}"><span>${t}</span></label>`).join('')}
            <p>Kaldırılan çerçeve kendiliğinden geri gelmez; istersen "Çerçeve ver" ile yeniden verirsin.${ek.length ? ' Silinen fotoğraf ve yazı geri alınamaz.' : ''}</p>`, 'Seçilenleri kaldır', async f => {
            const d = new FormData(f), frames = d.getAll('f'), photo = d.has('photo'), bio = d.has('bio'), k = frames.length + photo + bio;
            if (!k) throw new Error('önce kaldırılacakları seç');
            Object.assign(u, await fe.admin.take(u.uid, { frames, photo, bio }));
            table(); paint(k === 1 && frames.length ? fe.FRAMES.find(x => x.id === frames[0]).name + ' kaldırıldı.' : k + ' öğe kaldırıldı.');
          }, true);
          fo.querySelectorAll('.av').forEach(i => Cerceve.giy(i, { photo: ph, frame: i.dataset.f }));
          const hep = fo.querySelector('[data-hep]'), kutu = [...fo.querySelectorAll('[name="f"]')];
          const yaz = () => { hep.textContent = kutu.every(x => x.checked) ? 'Seçimi temizle' : 'Hepsini seç'; };
          if (hep) { hep.onclick = () => { const v = !kutu.every(x => x.checked); kutu.forEach(x => { x.checked = v; }); yaz(); }; kutu.forEach(x => { x.onchange = yaz; }); }
        },
        ban() {
          if (bans.has(u.uid)) return ask(`<p>@${esc(u.username)} siteyi yeniden kullanabilsin mi?</p>`, 'Engeli kaldır', async () => { await fe.admin.unban(u.uid); bans.delete(u.uid); table(); paint('Engel kaldırıldı.'); });
          ask(`<label for="br">Sebep (isteğe bağlı, kullanıcıya gösterilir)</label><input id="br" maxlength="200" autocomplete="off"><p>Engellenen hesap hiçbir şey okuyamaz ve yazamaz. İstediğin zaman geri alabilirsin.</p>`, 'Engelle', async f => {
            const reason = f.querySelector('input').value.trim();
            await fe.admin.ban(u.uid, u.username, reason); bans.set(u.uid, { reason }); table(); paint('Hesap engellendi.');
          });
        },
        wipe() {
          ask(`<p><b>@${esc(u.username)} kalıcı olarak silinsin mi?</b> Profili, arkadaşlıkları ve ${n(s.n)} oyun kaydı silinir, hesap engellenir. Bu işlem geri alınamaz.</p>`, 'Evet, kalıcı olarak sil', async () => {
            const k = await fe.admin.wipe(u.uid, u.username);
            users = users.filter(x => x.uid !== u.uid); bans.set(u.uid, { reason: 'Hesap silindi' }); byUser.delete(u.uid); scores = scores.filter(r => r.uid !== u.uid);
            close(); draw();
            fe.toast('@' + u.username + ' silindi (' + k + ' kayıt) ve engellendi. Giriş hesabını Firebase Console, Authentication bölümünden silebilirsin.', 'info', 7000);
          }, true);
        },
      };
      paint();
    }
    load();
    return () => { alive = false; document.querySelector('.yn-ov')?.remove(); };
  });
};

Social.ozet = function () {
  mountScreen(root => {
    const { ic, n, none } = Pn, { ms, date } = Yn, esc = Soc.esc;
    let alive = true, fe = null, scores = [], kisi = [], sira = 0, bekle = 0;
    root.innerHTML = `<section class="pn yn yo">${Pn.top('Yönetim paneli')}<div class="yn-w" id="aw">${Pn.wait()}</div></section>`;
    $('.back', root).onclick = () => Home.show();
    const aw = $('#aw', root);

    async function load() {
      fe = await Soc.fe();
      if (!alive) return;
      if (!fe || !fe.isMod || !fe.isMod()) { aw.innerHTML = none('Bu sayfa sana açık değil.'); return; }
      try { scores = await fe.admin.scores(); }
      catch (e) { if (alive) aw.innerHTML = none('Veriler yüklenemedi.'); return; }
      if (!alive) return;
      const by = new Map();
      for (const r of scores) { const k = by.get(r.uid); if (k) k.n++; else by.set(r.uid, { uid: r.uid, username: String(r.username || ''), n: 1 }); }
      kisi = [...by.values()].sort((a, b) => b.n - a.n);
      draw();
    }
    function draw() {
      const list = Yn.days(scores), hafta = list.slice(-7).reduce((a, x) => a + x.n, 0);
      aw.innerHTML = `
        <dl class="yn-st">
          <div><dt>Toplam oyun</dt><dd>${n(scores.length)}${scores.length >= 10000 ? '+' : ''}</dd></div><div><dt>Bugün oynanan</dt><dd>${n(list[13].n)}</dd></div>
          <div><dt>Son 7 günde oynanan</dt><dd>${n(hafta)}</dd></div><div><dt>Düello</dt><dd>${n(scores.filter(r => r.mode === 'duel').length)}</dd></div>
        </dl>
        <section class="yn-u"><div class="yn-uh"><h2>Oyuncu ara</h2><label class="yn-q">${ic('search')}<input id="q" type="search" maxlength="21" placeholder="Oyuncu adı yaz" aria-label="Oyuncu ara" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div>
          <div id="ul" aria-live="polite"></div></section>
        <section><h2>Son 14 günde oynanan oyun</h2>${Yn.chart(list)}</section>
        <section><h2>Oyunlara göre</h2><table class="uk-t"><thead><tr><th scope="col">Oyun</th><th scope="col">Oynama</th><th scope="col">Düello</th></tr></thead><tbody>${Yn.gore(scores).map(a => `<tr><th scope="row">${Yn.ad(a.game)}</th><td><b>${n(a.n)}</b></td><td>${n(a.d)}</td></tr>`).join('')}</tbody></table></section>`;
      const q = $('#q', root);
      q.addEventListener('keydown', e => e.stopPropagation());
      q.oninput = () => { clearTimeout(bekle); const no = ++sira; bekle = setTimeout(() => ara(q.value.trim().replace(/^@/, '').toLowerCase(), no), 300); };
    }
    async function ara(s, no) {
      const ul = $('#ul', root);
      if (!s) { ul.innerHTML = ''; return; }
      if (s.length < 2) { ul.innerHTML = none('En az 2 harf yaz.'); return; }
      let list = kisi.filter(k => k.username.includes(s)).sort((a, b) => (b.username === s) - (a.username === s) || b.username.startsWith(s) - a.username.startsWith(s) || b.n - a.n).slice(0, 8);
      if (!list.some(k => k.username === s)) {
        let tam = null, hata = false;
        try { tam = await fe.bul(s); } catch (e) { hata = true; }
        if (!alive || no !== sira) return;
        if (tam) list = [{ n: 0, ...kisi.find(k => k.uid === tam.uid), ...tam }, ...list.filter(k => k.uid !== tam.uid)];
        else if (hata && !list.length) { ul.innerHTML = none('Arama yapılamadı.'); return; }
      }
      if (!list.length) { ul.innerHTML = none('Bu isimde oyuncu yok.'); return; }
      ul.innerHTML = `<ul class="yo-l">${list.map(k => `<li><button type="button" data-u="${esc(k.uid)}">${fe.avHTML(k.uid, k.username)}<b translate="no">@${esc(k.username)}</b><small>${n(k.n)} oyun</small></button></li>`).join('')}</ul>`;
      fe.paint(ul);
      ul.querySelectorAll('[data-u]').forEach(b => b.onclick = () => kart(list.find(k => k.uid === b.dataset.u)));
    }
    async function kart(k) {
      const { ov, box, close } = Pn.layer('yn-ov', `<aside class="yn-dr">${Pn.wait(4)}</aside>`, '@' + k.username + ' ayrıntıları');
      const X = `<button class="pn-x" type="button" aria-label="Kapat">${ic('x')}</button>`;
      let u = null;
      try { u = await fe.loadUser(k.uid); } catch (e) {}
      if (!ov.isConnected) return;
      if (!u) { box.innerHTML = X + none('Oyuncu bulunamadı.'); box.querySelector('.pn-x').onclick = close; return; }
      const rows = scores.filter(r => r.uid === k.uid).sort((a, b) => ms(b.at) - ms(a.at)), d = rows.filter(r => r.mode === 'duel');
      box.innerHTML = `${X}<div class="uk-h">${fe.avHTML(k.uid, u.username, 'xl')}<div><h2 translate="no">@${esc(u.username || k.username)}</h2><p>Kayıt: ${date(ms(u.createdAt))}</p></div></div>
        <dl class="pr-st yn-in yo-uc"><div><dt>Oyun</dt><dd>${n(rows.length)}</dd></div><div><dt>Düello galibiyeti</dt><dd>${n(d.filter(r => r.win).length)} / ${n(d.length)}</dd></div><div><dt>Oynadığı gün</dt><dd>${n(new Set(rows.map(r => r.day)).size)}</dd></div></dl>
        ${rows.length ? `<h3>Oyunlara göre</h3>${Yn.tablo(Yn.gore(rows))}<h3>Oyun geçmişi</h3>${Yn.gecmis(rows, date)}` : none('Hiç oyun kaydı yok.')}`;
      fe.paint(box);
      box.querySelector('.pn-x').onclick = close;
    }
    load().catch(e => { console.error('Özet', e); if (alive) aw.innerHTML = none('Veriler yüklenemedi.'); });
    return () => { alive = false; clearTimeout(bekle); document.querySelector('.yn-ov')?.remove(); };
  });
};
