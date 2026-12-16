// futbolesiri — sosyal katman: küfür filtresi, liderlik tablosu, genel sohbet ve çevrimiçi düellolar
// Firestore işlerini firebase.js'in window.FE arayüzü yapar; burası ekranları çizer.
// index.html içindeki $, Home, mountScreen ile Bomb.lib ve Crest.lib'i kullanır.

/* =========================================================
   Küfür / argo filtresi
   Kelime Türkçe karakterlerden, rakamlı yazımlardan (4=a, 1=i, 0=o…) ve harf uzatmalardan
   arındırılıp listeyle karşılaştırılır; eşleşen kelimenin ilk harfi kalır, gerisi * olur.
   ========================================================= */
const Clean = (() => {
  // Kelimenin tamamı eşleşmeli (kısa olduğu için başka kelimelerin içinde geçebilenler)
  const EXACT = new Set(['aq', 'amk', 'amq', 'mk', 'oc', 'sg', 'pic', 'got', 'ibne', 'ass', 'dick', 'fag', 'mal']);
  // Kelime bununla başlıyorsa (ekli halleri de yakalansın)
  const PREFIX = ['amina', 'aminako', 'amcik', 'orospu', 'orosbu', 'oruspu', 'siktir', 'sikerim', 'sikeyim', 'sikiyim', 'sikik', 'yarrak',
    'yarak', 'yavsak', 'gotveren', 'gotos', 'godos', 'ibneler', 'kahpe', 'pezevenk', 'kaltak', 'surtuk', 'serefsiz', 'gerizekali',
    'dangalak', 'pust', 'salak', 'aptal', 'hiyar', 'fuck', 'shit', 'bitch', 'asshole', 'motherf', 'cunt', 'bastard', 'whore', 'slut',
    'nigg', 'fagg', 'dickhead', 'wanker', 'twat'];
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' };
  const base = w => w.toLocaleLowerCase('tr')
    .replace(/[013457@$!]/g, c => LEET[c])
    .replace(/ı/g, 'i').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/ğ/g, 'g').replace(/ü/g, 'u').replace(/ö/g, 'o')
    .normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z]/g, '')
    .replace(/(.)\1+/g, '$1'); // siiiiktir → siktir
  const bad = w => { const b = base(w); if (!b) return false; if (EXACT.has(b)) return true; return PREFIX.some(p => b.startsWith(p.replace(/(.)\1+/g, '$1'))); };
  return {
    bad,
    text: t => String(t).replace(/[\p{L}\p{N}@$!]+/gu, w => (bad(w) ? w[0] + '*'.repeat(Math.max(2, w.length - 1)) : w)),
  };
})();
window.Clean = Clean;

/* ---------------- ortak yardımcılar ---------------- */
// Oyun içi skor kartlarında oyuncu avatarı (fotoğraf + seçtiği çerçeve, animasyonlu olanlar dahil)
const avx = (u, name, cls = 'sm') => (window.FE && FE.avHTML ? FE.avHTML(u, name || '?', cls) : '');
// İçerik gerçekten değiştiyse yeniden çiz (yoksa çerçeve animasyonları her güncellemede baştan başlardı)
function setHTML(el, html) {
  if (!el || el._h === html) return;
  el.innerHTML = html; el._h = html;
  if (window.FE && FE.paint) FE.paint(el);
}
const Soc = {
  esc: s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
  hhmm: d => (d && d.toDate ? d.toDate() : d instanceof Date ? d : null)?.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) || '',
  // firebase.js bir modül; sayfadan sonra yüklenir. Hazır olmasını bekle (en fazla 8 sn).
  fe: () => new Promise(ok => {
    const t0 = Date.now();
    const f = () => { if (window.FE) return window.FE.ready().then(() => ok(window.FE)); if (Date.now() - t0 > 8000) return ok(null); setTimeout(f, 150); };
    f();
  }),
  shuffle: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
};

/* =========================================================
   Sohbet kutusu (genel sohbet ve oda içi sohbet aynı bileşeni kullanır)
   ========================================================= */
function chatBox(el, { subscribe, send, empty, me }) {
  el.classList.add('cb');
  el.innerHTML = `<div class="cb-list" aria-live="polite"><p class="cb-empty">yükleniyor…</p></div>
    <form class="cb-form" autocomplete="off"><input maxlength="300" placeholder="Mesaj yaz…" autocomplete="off"><button class="big sm" type="submit">Gönder</button></form>
    <p class="cb-err" hidden></p>`;
  const list = el.querySelector('.cb-list'), form = el.querySelector('form'), inp = form.querySelector('input'), err = el.querySelector('.cb-err');
  inp.addEventListener('keydown', e => e.stopPropagation()); // oyunların klavye dinleyicilerine gitmesin
  let last = 0, stick = true;
  list.addEventListener('scroll', () => { stick = list.scrollHeight - list.scrollTop - list.clientHeight < 60; });
  const unsub = subscribe((msgs, e) => {
    if (!msgs) { list.innerHTML = '<p class="cb-empty">Sohbet açılamadı' + (e && e.code === 'permission-denied' ? ' (Firestore kuralları yayınlanmamış olabilir)' : '') + '.</p>'; return; }
    list.innerHTML = msgs.length ? msgs.map(m => `
      <div class="cb-m ${m.from === me ? 'mine' : ''} ${m.pending ? 'pending' : ''}">
        ${m.from === me || !window.FE ? '' : FE.avHTML(m.from, m.name, 'sm')}
        ${window.FE ? FE.nameHTML(m.from, m.name).replace('class="un"', 'class="cb-n un"') : `<span class="cb-n">@${Soc.esc(m.name || '?')}</span>`}<p>${Soc.esc(Clean.text(m.text))}</p><small>${Soc.hhmm(m.at)}</small>
      </div>`).join('') : `<p class="cb-empty">${empty}</p>`;
    if (window.FE) FE.paint(list);
    if (stick) list.scrollTop = list.scrollHeight;
  });
  form.onsubmit = async e => {
    e.preventDefault();
    const t = inp.value.trim();
    if (!t) return;
    if (Date.now() - last < 800) { err.hidden = false; err.textContent = 'Biraz yavaş.'; return; }
    last = Date.now(); err.hidden = true; inp.value = ''; stick = true;
    try { await send(t); } catch (x) { err.hidden = false; err.textContent = 'Mesaj gönderilemedi.'; inp.value = t; }
  };
  return () => unsub && unsub();
}

/* =========================================================
   Ekranlar: liderlik tablosu, profil (genel sohbet çekmecede, firebase.js)
   ========================================================= */
const Social = {
  /* =========================================================
     Liderlik tablosu
     ========================================================= */
  leaderboard() {
    mountScreen(root => {
      let alive = true;
      const st = Object.assign({ game: 'all', mode: 'solo', scope: 'all', period: 'all', region: 'all' }, (() => { try { return JSON.parse(localStorage.getItem('fe.lbf')) || {}; } catch (e) { return {}; } })());
      const GAMES = [['all', 'Genel toplam'], ['bomba', 'Futbolcu Bombası'], ['arma', 'Arma Bulmaca'], ['geo', 'Semt 360°'], ['auction', 'Açık Artırma'], ['ortak', 'Ortak Oyuncu'], ['gizli', 'Gizli Futbolcu'], ['kariyer', 'Transfer Geçmişi'], ['sozluk', 'Sahte Sözlük'], ['takim5', '5 Takım Avı'], ['yemek', 'Lezzet Mezatı']];
      const UNIT = { bomba: 'isim', arma: 'puan', geo: 'puan', auction: 'güç', ortak: 'doğru', gizli: 'puan', kariyer: 'puan', sozluk: 'puan', takim5: 'puan', yemek: 'puan' };
      const REGIONS = Geo.REGIONS;
      const regOf = r => r.region || 'gaziemir'; // bölge alanı gelmeden önceki kayıtlar Gaziemir'di
      root.innerHTML = `
        <section class="lb">
          <div class="top"><button class="back">← ana sayfa</button><span class="crumb">liderlik tablosu</span><span></span></div>
          <div class="lb-wrap">
            <div class="lb-head"><h1>Liderlik</h1><p>Kim kaç puan topladı, kaç rekor kırdı, kaç düello kazandı.</p></div>
            <div class="lb-tabs" id="tg" role="tablist"></div>
            <div class="lb-filters">
              <div class="seg" id="tm"></div><div class="seg" id="ts"></div><div class="seg" id="tp"></div>
            </div>
            <div class="seg lb-reg" id="tr"></div>
            <div class="lb-champs" id="ch" hidden></div>
            <div class="lb-card" id="tb"><p class="lb-empty">yükleniyor…</p></div>
            <p class="lb-note" id="tn"></p>
          </div>
        </section>`;
      $('.back', root).onclick = () => Home.show();
      const seg = (id, opts, key) => {
        const el = $('#' + id, root);
        el.innerHTML = opts.map(([v, t]) => `<button data-v="${v}" class="${st[key] === v ? 'on' : ''}" role="${id === 'tg' ? 'tab' : 'button'}">${t}</button>`).join('');
        el.querySelectorAll('button').forEach(b => b.onclick = () => { st[key] = b.dataset.v; try { localStorage.setItem('fe.lbf', JSON.stringify(st)); } catch (e) {} draw(); load(); });
      };
      const draw = () => {
        seg('tg', GAMES, 'game');
        seg('tm', [['solo', 'Tek kişilik rekorlar'], ['duel', 'Düellolar']], 'mode');
        seg('ts', [['all', 'Tüm okul'], ['friends', 'Arkadaşlar']], 'scope');
        seg('tp', [['day', 'Bugün'], ['week', 'Bu hafta'], ['all', 'Tüm zamanlar']], 'period');
        const geo = st.game === 'geo';
        $('#tr', root).hidden = !geo;
        if (geo) seg('tr', [['all', 'Tüm semtler']].concat(REGIONS.map(r => [r.id, r.name])), 'region');
        // Bu oyunlar sadece düello olarak kaydedilir
        if (['auction', 'ortak', 'gizli', 'sozluk', 'yemek'].includes(st.game) && st.mode !== 'duel') { st.mode = 'duel'; seg('tm', [['solo', 'Tek kişilik rekorlar'], ['duel', 'Düellolar']], 'mode'); }
      };
      // Semt 360°: her semtin bu haftaki 1.si (tek kişilik en iyi skor) — "kim kendi semtini daha iyi biliyor"
      async function champs(fe, my) {
        const el = $('#ch', root);
        if (st.game !== 'geo') { el.hidden = true; return; }
        let rows = [];
        try { rows = await fe.scores({ game: 'geo', period: 'week' }); } catch (e) {}
        if (!alive || my !== token) return;
        const cells = REGIONS.map(r => {
          const best = rows.filter(x => x.mode === 'solo' && regOf(x) === r.id).sort((a, b) => b.score - a.score)[0];
          return `<div class="lb-champ ${best ? '' : 'none'}"><span>${Soc.esc(r.name)}</span>${best
            ? `<b>${fe.avHTML(best.uid, best.username, 'sm')}${fe.nameHTML(best.uid, best.username)}</b><em>${best.score.toLocaleString('tr-TR')}</em>`
            : '<b>henüz yok</b><em>ilk sen ol</em>'}</div>`;
        });
        el.innerHTML = '<p class="lb-champs-h">Bu haftanın semt birincileri · 1. olan o semtin şampiyon çerçevesini, hepsinde 1. olan <b>Semt Allahı</b> ünvanını kazanır</p><div>' + cells.join('') + '</div>';
        el.hidden = false; fe.paint(el);
      }
      let token = 0;
      async function load() {
        const my = ++token, tb = $('#tb', root), tn = $('#tn', root);
        tb.innerHTML = '<p class="lb-empty">yükleniyor…</p>';
        const fe = await Soc.fe();
        if (!alive || my !== token) return;
        if (!fe) { tb.innerHTML = '<p class="lb-empty">Bağlantı kurulamadı.</p>'; return; }
        const me = fe.user();
        tn.textContent = me ? 'Skorlar oyun bitince hesabına yazılır.' : 'Skorunun tabloya girmesi için giriş yapmalısın.';
        let rows;
        try { rows = await fe.scores({ game: st.game, period: st.period }); }
        catch (e) { if (my === token) tb.innerHTML = '<p class="lb-empty">Liderlik tablosu açılamadı' + (e.code === 'permission-denied' ? ': Firestore kuralları yayınlanmamış olabilir.' : '.') + '</p>'; return; }
        if (!alive || my !== token) return;
        rows = rows.filter(r => r.mode === st.mode);
        if (st.game === 'geo' && st.region !== 'all') rows = rows.filter(r => regOf(r) === st.region);
        champs(fe, my);
        let allow = null;
        if (st.scope === 'friends') {
          if (!me) { tb.innerHTML = '<p class="lb-empty">Arkadaş sıralaması için giriş yap.</p>'; return; }
          allow = new Set(fe.friends().map(f => f.uid).concat(me.uid));
          rows = rows.filter(r => allow.has(r.uid));
        }
        // kişi başına topla
        const by = new Map();
        for (const r of rows) {
          const a = by.get(r.uid) || { uid: r.uid, username: r.username, best: 0, pts: 0, wins: 0, pb: 0, games: 0, per: {} };
          a.best = Math.max(a.best, r.score); a.pts += r.pts || 0; a.wins += r.win ? 1 : 0; a.pb += r.pb ? 1 : 0; a.games++;
          a.per[r.game] = Math.max(a.per[r.game] || 0, r.score);
          by.set(r.uid, a);
        }
        const isAll = st.game === 'all';
        const list = [...by.values()].sort(st.mode === 'duel' ? (a, b) => b.wins - a.wins || b.pts - a.pts : isAll ? (a, b) => b.pts - a.pts : (a, b) => b.best - a.best || b.pts - a.pts).slice(0, 50);
        if (!list.length) { tb.innerHTML = '<p class="lb-empty">Bu filtrede henüz skor yok.' + (st.period !== 'all' ? ' Zamanı "Tüm zamanlar" yapmayı dene.' : '') + '</p>'; return; }
        const n = v => v.toLocaleString('tr-TR');
        // Sütunlar görünüme göre: ilk sütun sıralama ölçütü (büyük yazı), tekrar eden bilgi gösterilmez
        const COLS = st.mode === 'duel'
          ? [['Galibiyet', a => n(a.wins)], ['Puan', a => n(a.pts)], ['Düello', a => n(a.games)]]
          : isAll
            ? [['Toplam puan', a => n(a.pts)], ['Rekor', a => n(a.pb)], ['Oyun', a => n(a.games)]]
            : [['En iyi', a => n(a.best) + ' <small>' + UNIT[st.game] + '</small>'], ['Puan', a => n(a.pts)], ['Rekor', a => n(a.pb)], ['Oyun', a => n(a.games)]];
        tb.dataset.cols = COLS.length;
        tb.innerHTML = `
          <div class="lb-row lb-th"><span>#</span><span>Oyuncu</span>${COLS.map(c => `<span>${c[0]}</span>`).join('')}</div>
          ${list.map((a, i) => `
            <div class="lb-row ${i < 3 ? 'p' + (i + 1) : ''} ${me && a.uid === me.uid ? 'me' : ''}">
              <span class="lb-rank">${i + 1}</span>
              <span class="lb-who">${fe.avHTML(a.uid, a.username).replace('</i>', (fe.online(a.uid) ? '<em class="pres on"></em>' : '') + '</i>')}${fe.nameHTML(a.uid, a.username)}</span>
              ${COLS.map((c, k) => `<span class="${k === 0 ? 'lb-main' : ''}">${c[1](a)}</span>`).join('')}
            </div>`).join('')}`;
        fe.paint(tb);
      }
      draw(); load();
      return () => { alive = false; };
    });
  },
};
window.Social = Social;

/* =========================================================
   Çevrimiçi düellolar (oyun odaları)
   rooms/{id} = { game, players:[a,b], names:{uid:ad}, state, status }
   ========================================================= */
const Online = {
  // Davet kabul edilince odayı kuran tarafın hazırladığı başlangıç durumu
  async initState(game, players) {
    if (game === 'arma') {
      const C = Crest.lib.CLUBS, idx = Soc.shuffle([...C.keys()]).slice(0, Crest.lib.Q);
      const qs = idx.map(ci => {
        const c = C[ci];
        const same = Soc.shuffle([...C.keys()].filter(j => j !== ci && C[j][1] === c[1])).slice(0, 2);
        const rest = Soc.shuffle([...C.keys()].filter(j => j !== ci && !same.includes(j))).slice(0, 3 - same.length);
        return [ci].concat(Soc.shuffle([ci, ...same, ...rest]));
      });
      return { qs: qs.map(q => q.join(',')), p: {} };
    }
    if (game === 'geo') return { p: {} }; // herkes kendi semtini odada seçer
    if (Duel[game]) return Duel[game].init(players); // ortak, auction, gizli (duello.js)
    if (game === 'bomba') {
      const L = Bomb.lib;
      await L.loadData();
      const seed = L.seedName(new Set()), key = L.norm(seed);
      // 2–6 oyuncu: sıra karıştırılmış oyuncu listesinde döner, canı biten atlanır, son kalan kazanır
      const order = Soc.shuffle(players);
      return { T: 15000, order, lives: Object.fromEntries(players.map(u => [u, 3])), turn: order[0],
        chain: [{ n: seed, who: '' }], used: [key], letter: L.nextLetter(key), left: 15000, frozen: false, seq: 1, ev: null, over: null, why: null };
    }
    throw new Error('Bilinmeyen oyun: ' + game);
  },
  open(rid) { mountScreen(root => mountRoom(root, rid)); },
  active: null, // açık oda: { leave(), rid, info: { game, status, host } }
  lobbyFor(game) {
    const a = Online.active, me = window.FE && FE.user();
    return a && a.info && me && a.info.status === 'wait' && a.info.game === game && a.info.host === me.uid ? a.rid : null;
  },
  // Çıkış yapılırken: açık maç varsa rakibe hükmen bırakılır (en fazla 2,5 sn beklenir, sonra yine de çıkılır)
  leaveActive() {
    const a = Online.active;
    if (!a) return Promise.resolve();
    return Promise.race([a.leave(), new Promise(r => setTimeout(r, 2500))]);
  },
};
window.Online = Online;

function mountRoom(root, rid) {
  let alive = true, off = [], gameOff = null;
  // Telefonda oda sohbeti oyunu kapatmasın: üst çubuktaki küçük tuşla alttan açılır, okunmamış sayısı tuşta görünür.
  root.innerHTML = `<section class="rm"><div class="top"><button class="back">← bölümler</button><span class="crumb">düello</span><button class="sbtn rm-ct" type="button">Sohbet <i hidden></i></button></div>
    <div class="rm-body"><div class="rm-game" id="rg"><p class="lb-empty">oda açılıyor…</p></div><aside class="rm-chat"><p class="rm-chat-h">Oda sohbeti <button class="rm-cx" type="button" aria-label="Sohbeti kapat">×</button></p><div id="rc"></div></aside></div></section>`;
  const sec = $('.rm', root), badge = $('.rm-ct i', root);
  let seenN = -1, lastSeenMsg = null;
  // Oda sohbeti oyunun üstünde sağda küçük bir pencere: geniş ekranda açık başlar, telefonda kapalı; tercih saklanır.
  // focus: sadece kullanıcı açınca imleç sohbete gider (açılışta oyunun yazı kutusundan çalmasın)
  const setOpen = (on, focus = true) => {
    if (on && focus) window.FE?.closePanel?.();
    sec.classList.toggle('chat-open', on);
    if (on) { badge.hidden = true; if (focus && matchMedia('(hover:hover)').matches) setTimeout(() => $('#rc input', root)?.focus({ preventScroll: true }), 60); }
  };
  const remember = on => { try { localStorage.setItem('fe.roomChat', on ? '1' : '0'); } catch (e) {} };
  $('.rm-ct', root).onclick = () => { const on = !sec.classList.contains('chat-open'); setOpen(on); remember(on); };
  $('.rm-cx', root).onclick = () => { setOpen(false); remember(false); };
  setOpen((() => { try { const v = localStorage.getItem('fe.roomChat'); if (v) return v === '1'; } catch (e) {} return matchMedia('(min-width:861px)').matches; })(), false);
  (async () => {
    const fe = await Soc.fe();
    if (!alive) return;
    const me = fe && fe.user();
    if (!me) { $('#rg', root).innerHTML = '<p class="lb-empty">Düello için giriş yapmalısın.</p>'; return; }
    const room = fe.room(rid);
    // ---- bekleme alanı (grup oyunu, oda sahibi başlatana kadar) ----
    const GN = { bomba: 'Futbolcu Bombası', geo: 'Semt 360°', sozluk: 'Sahte Sözlük', takim5: '5 Takım Avı' };
    function waitRoom(d) {
      const host = d.host === me.uid, n = d.players.length, pending = (d.invited || []).filter(u => !d.players.includes(u));
      const minP = d.game === 'sozluk' ? 3 : 2; // Sahte Sözlük 2 kişiyle anlamsız: en az 3
      $('.crumb', root).textContent = 'bekleme alanı · ' + (GN[d.game] || d.game);
      $('#rg', root).innerHTML = `
        <div class="lw">
          <p class="geo-k">Bekleme alanı · ${Soc.esc(GN[d.game] || d.game)}</p>
          <h2>Oyuncular <small>${n} / 6</small></h2>
          <div class="lw-list">
            ${d.players.map(u => `<div class="lw-p">${fe.avHTML(u, d.names[u])}<span>${u === me.uid ? 'Sen' : fe.nameHTML(u, d.names[u] || '?')}</span>${u === d.host ? '<em>oda sahibi</em>' : '<em class="ok">hazır</em>'}</div>`).join('')}
            ${pending.map(() => '<div class="lw-p dim"><i class="av dim">?</i><span>davet edildi</span><em>bekleniyor…</em></div>').join('')}
          </div>
          ${host ? `
            <div class="a-btns lw-acts"><button class="big" id="lwGo" ${n < minP ? 'disabled' : ''}>${n < minP ? 'En az ' + minP + ' oyuncu gerekli (' + n + '/' + minP + ')' : 'Oyunu başlat · ' + n + ' kişi'}</button>
              <button class="big ghost" id="lwMore">Daha fazla oyuncu davet et</button></div>
            <p class="geo-sub">Arkadaşlar kabul ettikçe burada görünür. ${minP === 2 ? 'İstersen 2 kişiyle hemen başlat.' : 'Sahte Sözlük en az 3 kişiyle oynanır.'}</p>` : `
            <p class="geo-sub lw-wait">Oda sahibi başlatınca oyun başlar.</p>
            <div class="a-btns lw-acts"><button class="big ghost" id="lwOut">Bekleme alanından çık</button></div>`}
        </div>`;
      fe.paint($('#rg', root));
      if (host) {
        $('#lwMore', root).onclick = () => { fe.openPanel('friends'); fe.toast('Arkadaşının yanındaki "Davet"e bas, ' + (GN[d.game] || '') + ' seç: aynı bekleme alanına gelir.', 'info', 6000); };
        $('#lwGo', root).onclick = async e => {
          const b = e.currentTarget; b.disabled = true; b.textContent = 'Başlatılıyor…';
          try {
            const players = d.players.slice(), state = await Online.initState(d.game, players);
            const ok = await room.tx(r => (r.status === 'wait' && r.players.length >= minP && r.players.length === players.length && r.players.every((u, i) => u === players[i]) ? { state, status: 'live' } : null));
            if (!ok) { b.disabled = false; b.textContent = 'Oyuncular değişti, tekrar bas'; }
          } catch (x) { b.disabled = false; b.textContent = 'Başlatılamadı, tekrar dene'; }
        };
      } else $('#lwOut', root).onclick = () => { leaveGame(); Home.show('bolumler'); };
    }
    off.push(chatBox($('#rc', root), {
      subscribe: cb => room.onMsgs(msgs => {
        cb(msgs);
        if (!msgs) return;
        if (seenN < 0 || sec.classList.contains('chat-open')) seenN = msgs.length;
        const n = msgs.slice(seenN).filter(m => m.from !== me.uid).length;
        badge.hidden = !n; badge.textContent = n;
        // oyun oynarken oda sohbetine yazılınca kısa bildirim (sohbet görünmüyorsa: telefonda kapalı sheet)
        const lastM = msgs[msgs.length - 1];
        if (lastM && lastM.id !== lastSeenMsg) {
          if (lastSeenMsg !== null && lastM.from !== me.uid && getComputedStyle($('.rm-chat', root)).display === 'none' && fe.notifyChat)
            fe.notifyChat('@' + (lastM.name || '?') + ' oda sohbetinde', lastM.text, () => setOpen(true));
          else if (lastSeenMsg !== null && lastM.from !== me.uid) { const c = $('.rm-chat', root); c.classList.remove('ping'); void c.offsetWidth; c.classList.add('ping'); }
          lastSeenMsg = lastM.id;
        }
      }),
      send: t => room.send(t), empty: 'Rakibine iyi şanslar dile.', me: me.uid }));
    let started = false;
    off.push(room.sub((d, e) => {
      if (!alive) return;
      if (!d) { $('#rg', root).innerHTML = '<p class="lb-empty">Oda açılamadı' + (e && e.code === 'permission-denied' ? ' (izin yok)' : '') + '.</p>'; return; }
      Online.active && (Online.active.info = { game: d.game, status: d.status, host: d.host || '' });
      if (!started && d.status === 'wait') return waitRoom(d);
      if (!started && d.status === 'over') { $('#rg', root).innerHTML = '<div class="geo-card rm-res"><p class="geo-k">Bekleme alanı</p><p class="geo-big" style="font-size:34px">Oyun iptal edildi</p><div class="a-btns"><button class="big ghost" id="rmHome">← bölümler</button></div></div>'; $('#rmHome', root).onclick = () => Home.show('bolumler'); return; }
      if (!started && d.status === 'live' && !d.players.includes(me.uid)) { $('#rg', root).innerHTML = '<p class="lb-empty">Oyun sen katılmadan başladı.</p>'; return; }
      if (!started) {
        started = true;
        const opp = d.players.find(p => p !== me.uid);
        const many = d.players.length > 2;
        $('.crumb', root).textContent = (many ? 'grup · ' : 'düello · ') + ({ bomba: 'futbolcu bombası', arma: 'arma bulmaca', geo: 'semt 360°', ortak: 'ortak oyuncu', auction: 'açık artırma', gizli: 'gizli futbolcu', sozluk: 'sahte sözlük', takim5: '5 takım avı', yemek: 'lezzet mezatı' }[d.game] || d.game) + (many ? ' · ' + d.players.length + ' oyuncu' : ' · @' + (d.names[opp] || 'rakip'));
        const ctx = { root: $('#rg', root), room, me: me.uid, opp, players: d.players.slice(), names: d.names, fe };
        fe.notifyGame?.((GAME_NAMES[d.game] || d.game) + ' (çevrimiçi)');
        gameOff = Duel[d.game] ? Duel[d.game].mount(ctx) : d.game === 'bomba' ? bombDuel(ctx) : d.game === 'geo' ? geoDuel(ctx) : crestDuel(ctx);
        $('.back', root).onclick = () => { leaveGame(); Home.show('bolumler'); };
      }
      if (gameOff) gameOff.onState(d);
    }));
  })();
  $('.back', root).onclick = () => Home.show('bolumler');
  // Odadan ayrıl (maçı rakibe bırak). Birden çok kez çağrılabilir; ilk çağrı yazar.
  let leaving = null;
  const leaveGame = () => leaving || (leaving = Promise.resolve(
    gameOff && gameOff.leave ? gameOff.leave()
      : window.FE && FE.user() ? FE.room(rid).tx(r => {
          if (r.status !== 'wait') return null;
          const me = FE.user().uid;
          if (r.host === me) return { status: 'over' };                     // sahip çıkarsa bekleme alanı kapanır
          if (!r.players.includes(me)) return null;
          const names = Object.assign({}, r.names); delete names[me];
          return { players: r.players.filter(u => u !== me), names };
        }) : null).catch(() => {}));
  Online.active = { leave: leaveGame, rid, info: null };
  return () => {
    alive = false; off.forEach(f => f && f());
    leaveGame(); // ekran hangi yolla kapanırsa kapansın (profil, başka oda, çıkış) bitmemiş maç rakibe bırakılır: hayalet maç kalmaz
    if (gameOff && gameOff.stop) gameOff.stop(); // sayaçlar/zamanlayıcılar durur: ekran kapanınca odaya yazmaya devam etmesin
    if (Online.active && Online.active.leave === leaveGame) Online.active = null;
  };
}

/* ---------- ortak sonuç kartı ---------- */
function duelResult(ctx, { myScore, oppScore, win, tie, why, unit, game, region }) {
  const { root, names, opp } = ctx;
  root.classList.remove('geo-duel');
  root.innerHTML = `<div class="geo-card wide rm-res">
      <p class="geo-k">Düello bitti${why ? ' · ' + why : ''}</p>
      <p class="geo-big">${tie ? 'Berabere' : win ? 'Kazandın!' : 'Kaybettin'}</p>
      <div class="rm-vs"><div class="${win ? 'w' : ''}">${avx(ctx.me, names[ctx.me], 'lg')}<span>Sen</span><b>${myScore}</b></div><i>vs</i><div class="${!win && !tie ? 'w' : ''}">${avx(opp, names[opp], 'lg')}<span>@${Soc.esc(names[opp] || 'rakip')}</span><b>${oppScore}</b></div></div>
      <p class="geo-sub">${unit}. Sonuç liderlik tablosundaki "Düellolar" sekmesine yazıldı.</p>
      <div class="a-btns"><button class="big" id="rmLb">Liderlik tablosu</button><button class="big ghost" id="rmHome">← bölümler</button></div>
    </div>`;
  $('#rmLb', root).onclick = () => Social.leaderboard();
  $('#rmHome', root).onclick = () => Home.show('bolumler');
  if (window.FE) FE.paint(root);
  ctx.fe.logScore(game, myScore, { mode: 'duel', win, region });
}

/* =========================================================
   Arma Bulmaca düellosu: ikisi de aynı 10 armayı kendi hızında çözer, rakibin ilerlemesi canlı görünür.
   ========================================================= */
function crestDuel(ctx) {
  const { root, room, me, opp, names } = ctx, L = Crest.lib;
  let S = null, qs = null, i = 0, score = 0, streak = 0, right = 0, lv = 0, done = false, answered = false, ended = false, left = false;
  root.innerHTML = `
    <div class="rm-bar" id="dbar"></div>
    <div class="cr-main">
      <div class="cr-stage"><div class="cr-plate"><img id="img" alt="Tahmin edilecek kulüp arması" draggable="false"><span class="cr-wait" id="wait">yükleniyor…</span></div><div class="cr-pop" id="pop" hidden></div></div>
      <div class="cr-row"><span class="cr-worth" id="worth"></span><button class="big ghost" id="hint">İpucu al</button></div>
      <div class="cr-opts" id="opts"></div>
      <p class="cr-msg" id="msg" aria-live="polite"></p>
    </div>`;
  const q = s => $(s, root);
  const push = () => room.update({ ['state.p.' + me]: { i, score, right, streak, done, left } });
  const bar = () => {
    if (!S || !q('#dbar')) return; // sonuç ekranına geçildiyse çizme
    const o = (S.state.p || {})[opp] || { i: 0, score: 0 };
    const row = (who, p, isMe) => `<div class="rm-pl ${isMe ? 'me' : ''}"><span>${avx(isMe ? me : opp, names[isMe ? me : opp])}${isMe ? 'Sen' : '@' + Soc.esc(names[opp] || 'rakip')}</span>
      <i><b style="width:${(p.i / L.Q) * 100}%"></b></i><em>${p.i}/${L.Q}</em><strong>${p.score.toLocaleString('tr-TR')}</strong></div>`;
    setHTML(q('#dbar'), row('me', { i, score }, true) + row('opp', o, false));
  };
  async function next() {
    if (i >= L.Q) { done = true; push(); finishMaybe(); return; }
    answered = false; lv = 0;
    const [ci, ...opts] = qs[i];
    const c = L.CLUBS[ci], img = q('#img');
    img.className = 'lv0'; img.removeAttribute('src'); q('#wait').hidden = false;
    q('#opts').innerHTML = ''; q('#msg').textContent = ''; q('#pop').hidden = true;
    await L.preload(c);
    if (ended) return;
    img.src = L.url(c); q('#wait').hidden = true;
    q('#opts').innerHTML = opts.map((o, k) => `<button class="cr-opt" data-k="${k}"><i>${k + 1}</i>${Soc.esc(L.CLUBS[o][0])}</button>`).join('');
    q('#opts').querySelectorAll('button').forEach(b => b.onclick = () => answer(+b.dataset.k));
    paint();
  }
  function paint() {
    const m = L.mult(streak + 1);
    q('#worth').innerHTML = answered ? '' : `Bu soru: <b>${Math.round(L.BASE[lv] * m).toLocaleString('tr-TR')}</b> puan · ${L.LEVELS[lv]}`;
    const hb = q('#hint'); hb.hidden = answered; hb.disabled = lv >= 2; hb.textContent = lv === 0 ? 'İpucu al: bulanık göster' : lv === 1 ? 'İpucu al: net göster' : 'İpucu kalmadı';
    q('#img').className = 'lv' + (answered ? 2 : lv);
    bar();
  }
  q('#hint').onclick = () => { if (!answered && lv < 2) { lv++; paint(); } };
  function answer(k) {
    if (answered || ended) return;
    answered = true;
    const [ci, ...opts] = qs[i], ok = opts[k] === ci;
    let pts = 0;
    if (ok) { streak++; right++; pts = Math.round(L.BASE[lv] * L.mult(streak)); score += pts; } else streak = 0;
    q('#opts').querySelectorAll('button').forEach((b, j) => { b.disabled = true; b.classList.add(opts[j] === ci ? 'ok' : j === k ? 'no' : 'dim'); });
    const pop = q('#pop'); pop.className = 'cr-pop ' + (ok ? 'ok' : 'no'); pop.textContent = ok ? '+' + pts.toLocaleString('tr-TR') : 'olmadı'; pop.hidden = false;
    i++; push(); paint();
    q('#msg').innerHTML = '<span>' + (ok ? 'Doğru! ' : 'Doğru cevap: ') + '<b>' + Soc.esc(L.CLUBS[ci][0]) + '</b></span>';
    setTimeout(() => { if (!ended) next(); }, 1100);
  }
  function finishMaybe() {
    if (!S || ended) return;
    const o = (S.state.p || {})[opp] || {};
    if (o.left) return end('rakip ayrıldı', true);
    if (!done) return;
    const main = root.querySelector('.cr-main');
    if (!o.done) { if (main) main.innerHTML = '<p class="lb-empty">Bitirdin! Rakibin son armalarda…</p>'; bar(); return; }
    end('', score > (o.score || 0));
  }
  function end(why, win) {
    if (ended) return; ended = true;
    const o = (S.state.p || {})[opp] || { score: 0 };
    if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
    const tie = !why && score === (o.score || 0);
    duelResult(ctx, { myScore: score, oppScore: o.score || 0, win: !tie && win, tie, why, unit: right + '/' + L.Q + ' doğru', game: 'arma' });
  }
  return {
    onState(d) {
      if (ended && !q('#dbar')) return;
      S = d;
      if (!qs) { qs = d.state.qs.map(s => s.split(',').map(Number)); push(); next(); }
      bar(); finishMaybe();
    },
    leave() { if (ended) return; left = true; ended = true; return push(); },
    stop() { ended = true; },
  };
}

/* =========================================================
   Futbolcu Bombası 1v1: sırası gelen oyuncunun tarayıcısı süreyi yönetir ve odaya yazar;
   rakip aynı bombayı canlı izler. Yazarken süre durur (en fazla 4 sn), yanlış isim kutuyu sallar.
   ========================================================= */
function bombDuel(ctx) {
  const { root, room, me, opp, names } = ctx, B = Bomb.lib;
  // Oyuncu sırası (eski 2 kişilik odalarda 'order' yok: oyuncu listesi kullanılır)
  const orderOf = st => st.order || ctx.players || [me, opp];
  const aliveOf = st => orderOf(st).filter(u => st.lives[u] > 0);
  // from'dan sonra sırası gelen, canı olan oyuncu (from hariç); kimse yoksa from
  const nextAlive = (st, from) => { const o = orderOf(st), i = o.indexOf(from); for (let k = 1; k <= o.length; k++) { const u = o[(i + k) % o.length]; if (u !== from && st.lives[u] > 0) return u; } return from; };
  const nm = u => u === me ? 'sen' : '@' + (names[u] || '?');
  const many = () => S && orderOf(S.state).length > 2;
  const TYPE_MAX = 4000;
  let S = null, ended = false, seq = 0, loop = 0, left = 0, last = 0, frozen = false, typeUsed = 0, lastKey = 0, nextBeat = 0, lastPush = 0, busy = false;
  let seenAt = Date.now(), stallShown = false;
  root.innerHTML = `
    <div class="bm-players" id="pl"></div>
    <div class="bm-main">
      <div class="bm-last"><p class="bm-k" id="lk">ilk isim</p><p class="bm-name" id="ln"></p><p class="bm-next">sıradaki harf <b id="lt"></b></p></div>
      <div class="bm-stage" id="stage"><div class="bm-bombwrap" id="bw">${B.BOMB_SVG}</div>
        <div class="bm-freeze" id="fz" hidden><span>süre durdu · yazıyor</span><i><b id="fzb"></b></i></div><div class="bm-boom" id="boom" hidden></div></div>
      <div class="bm-turn" id="tn"></div>
      <form class="bm-form" id="bf" autocomplete="off"><input id="bi" placeholder="futbolcu adı…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" enterkeyhint="send"><button type="submit" class="big" id="bs">Gönder</button></form>
      <p class="bm-msg" id="bmm" aria-live="polite"></p>
      <div class="bm-stall" id="stall" hidden><span id="stallT">Rakip yanıt vermiyor.</span><button class="big ghost sm" id="claim">Hükmen kazan</button></div>
      <div class="bm-chain" id="bc"></div>
    </div>`;
  const q = s => $(s, root);
  const myTurn = () => S && S.state.turn === me && !S.state.over;
  const msg = (t, k) => { const m = q('#bmm'); m.textContent = t; m.className = 'bm-msg ' + (k || ''); };
  const inp = q('#bi');
  inp.addEventListener('keydown', e => e.stopPropagation());
  inp.addEventListener('input', () => {
    if (!myTurn() || busy) return;
    lastKey = performance.now(); inp.classList.remove('bad');
    const was = frozen;
    if (!inp.value.trim()) frozen = false; else if (typeUsed < TYPE_MAX) frozen = true;
    if (was !== frozen) pushTick(true);
  });
  q('#bf').onsubmit = e => { e.preventDefault(); submit(); };
  // Sırası gelen yanıt vermiyorsa (bağlantısı koptu) diğerleri onu eler; tek kişi kalırsa oyun biter
  q('#claim').onclick = () => room.tx(d => {
    const st = d.state, t = st.turn;
    if (st.over || t === me || st.lives[t] <= 0) return null;
    const lives = Object.assign({}, st.lives, { [t]: 0 }), rest = orderOf(st).filter(u => lives[u] > 0);
    const p = { 'state.lives': lives, 'state.seq': st.seq + 1, 'state.ev': { t: 'boom', by: t }, 'state.left': st.T, 'state.frozen': false, 'state.turn': nextAlive({ ...st, lives }, t) };
    if (rest.length <= 1) { p['state.over'] = rest[0] || me; p['state.why'] = 'yanıt vermeyen elendi'; }
    return p;
  }).catch(() => {});

  function paintBomb(lf) {
    const T = S.state.T, f = Math.max(0, Math.min(1, lf / T)), heat = 1 - f;
    const fuse = q('#bmFuse'); if (!fuse) return;
    fuse.style.strokeDasharray = (f * 100) + ' 100';
    const pt = fuse.getPointAtLength(fuse.getTotalLength() * f);
    q('#bmSparkG').setAttribute('transform', `translate(${pt.x} ${pt.y})`);
    q('#bmS0').setAttribute('stop-color', B.mix('5b6b8c', 'fca5a5', heat));
    q('#bmS1').setAttribute('stop-color', B.mix('1e2638', 'dc2626', Math.pow(heat, 1.4)));
    q('#bmS2').setAttribute('stop-color', B.mix('070a12', '450a0a', heat));
    q('#bmNum').textContent = Math.ceil(lf / 1000);
    const bw = q('#bw');
    bw.style.setProperty('--heat', heat.toFixed(3));
    bw.style.setProperty('--amp', (heat > 0.55 ? (heat - 0.55) * 14 : 0).toFixed(2) + 'px');
    const fz = myTurn() ? frozen : S.state.frozen;
    bw.classList.toggle('hot', heat > 0.55 && !fz);
    bw.classList.toggle('frozen', !!fz);
    q('#fz').hidden = !fz;
    if (fz && myTurn()) q('#fzb').style.width = Math.max(0, 100 - typeUsed / TYPE_MAX * 100) + '%';
  }
  function pushTick(force) {
    const now = performance.now();
    if (!force && now - lastPush < 1000) return;
    lastPush = now;
    room.update({ 'state.left': Math.max(0, Math.round(left)), 'state.frozen': frozen });
  }
  function tick() {
    if (ended || busy) return;
    const now = performance.now(), dt = Math.min(1000, now - last); last = now;
    if (myTurn()) {
      if (frozen) {
        typeUsed += dt;
        if (typeUsed >= TYPE_MAX || now - lastKey >= TYPE_MAX) { frozen = false; typeUsed = TYPE_MAX; msg('Yazma süresi doldu, bomba yeniden yanıyor!', 'warn'); pushTick(true); }
      } else {
        left -= dt;
        if (now >= nextBeat) { const f = Math.max(0, left / S.state.T); B.sound.beat(1 - f); nextBeat = now + B.lerp(240, 1000, f); }
      }
      pushTick(false);
      paintBomb(left);
      if (left <= 0) explode();
    } else if (S) {
      // rakibin sırası: son bildirilen süreden geriye say
      if (!S.state.frozen) left = Math.max(0, left - dt);
      paintBomb(left);
      // 25 sn boyunca odadan haber gelmezse "hükmen kazan" seçeneği
      const quiet = Date.now() - seenAt > 25000;
      if (quiet !== stallShown) { stallShown = quiet; q('#stall').hidden = !quiet; }
    }
  }
  function render() {
    const st = S.state;
    setHTML(q('#pl'), orderOf(st).map(u => `<div class="bm-p ${st.turn === u ? 'on' : ''} ${st.lives[u] <= 0 ? 'out' : ''}">${avx(u, names[u])}<span>${u === me ? 'Sen' : '@' + Soc.esc(names[u] || 'rakip')}</span><em>${'♥'.repeat(Math.max(0, st.lives[u]))}<s>${'♥'.repeat(Math.max(0, 3 - st.lives[u]))}</s></em></div>`).join(''));
    const lastN = st.chain[st.chain.length - 1];
    const L = st.letter, d = lastN.n; let pos = -1;
    for (let k = d.length - 1; k >= 0; k--) if (B.norm(d[k]) === L) { pos = k; break; }
    const ln = q('#ln');
    ln.innerHTML = pos >= 0 ? Soc.esc(d.slice(0, pos)) + '<mark>' + Soc.esc(d[pos]) + '</mark>' + Soc.esc(d.slice(pos + 1)) : Soc.esc(d);
    q('#lk').textContent = !lastN.who ? (st.chain.length > 1 ? 'yeni isim' : 'ilk isim') : (lastN.who === me ? 'sen dedin' : '@' + (names[lastN.who] || 'rakip') + ' dedi');
    q('#lt').textContent = L;
    q('#bc').innerHTML = st.chain.slice(-9).map(c => `<span class="${c.who ? '' : 'seed'}">${Soc.esc(c.n)}</span>`).join('');
    const mine = myTurn();
    inp.disabled = !mine; q('#bs').disabled = !mine;
    const out = st.lives[me] <= 0;
    inp.placeholder = mine ? L + ' ile başlayan bir futbolcu…' : out ? 'elendin · izliyorsun' : '@' + (names[st.turn] || 'rakip') + ' yazıyor';
    q('#tn').innerHTML = mine ? 'bomba <b>sende</b>' : 'bomba <b>@' + Soc.esc(names[st.turn] || 'rakip') + '</b> elinde' + (many() ? ' · ' + aliveOf(st).length + ' kişi kaldı' : '');
    q('#stallT').textContent = '@' + (names[st.turn] || 'rakip') + ' yanıt vermiyor.';
    q('#claim').textContent = many() ? 'Onu ele' : 'Hükmen kazan';
  }
  function startTurnLocal() {
    left = S.state.left || S.state.T; frozen = false; typeUsed = 0; busy = false;
    inp.value = ''; inp.className = '';
    if (myTurn()) { inp.focus({ preventScroll: true }); msg('', ''); }
  }
  function reject(t) {
    inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad');
    msg(t, 'no'); B.sound.buzz();
    inp.value = ''; frozen = false; typeUsed = 0; pushTick(true);
    inp.focus({ preventScroll: true });
  }
  function submit() {
    if (!myTurn() || busy) return;
    const raw = inp.value.trim(); if (!raw) return;
    const key = B.norm(raw), IDX = B.idx(), st = S.state;
    if (key.length < 2) return reject('Biraz daha yaz.');
    if (key[0] !== st.letter) return reject(st.letter + ' ile başlamalı!');
    if (!IDX.map.has(key)) return reject(IDX.givenName(key) ? 'Sadece ön isim olmaz, soyadını da yaz!' : 'Listede yok!');
    if (st.used.includes(key)) return reject('Bu isim zaten söylendi!');
    const i = IDX.map.get(key);
    const display = i >= 0 && B.norm(IDX.all[i]) === key ? IDX.all[i] : raw.replace(/\s+/g, ' ').replace(/(^|[\s-])(\S)/g, (m, s, c) => s + c.toLocaleUpperCase('tr'));
    const to = nextAlive(st, me);
    busy = true; B.sound.chime(); msg('Doğru! Bomba ' + nm(to) + (to === me ? '' : '\'e') + ' geçti.', 'ok');
    const used = st.used.concat([key]); if (i >= 0) used.push(B.norm(IDX.all[i]));
    room.update({ 'state.chain': st.chain.concat([{ n: display, who: me }]), 'state.used': [...new Set(used)], 'state.letter': B.nextLetter(key),
      'state.turn': to, 'state.left': st.T, 'state.frozen': false, 'state.seq': st.seq + 1, 'state.ev': { t: 'ok', by: me } });
  }
  function explode() {
    busy = true;
    const st = S.state, lives = st.lives[me] - 1, after = Object.assign({}, st.lives, { [me]: lives });
    const rest = orderOf(st).filter(u => after[u] > 0);
    const patch = { ['state.lives.' + me]: lives, 'state.seq': st.seq + 1, 'state.ev': { t: 'boom', by: me }, 'state.left': st.T, 'state.frozen': false, 'state.turn': nextAlive({ ...st, lives: after }, me) };
    if (rest.length <= 1) { patch['state.over'] = rest[0] || opp; patch['state.why'] = ''; }   // son kalan kazanır
    else {
      const seed = B.seedName(new Set(st.used)), k = B.norm(seed);
      patch['state.chain'] = st.chain.concat([{ n: seed, who: '' }]); patch['state.used'] = st.used.concat([k]); patch['state.letter'] = B.nextLetter(k);
    }
    room.update(patch);
  }
  function boomFx(byMe, by) {
    B.sound.boom();
    const bw = q('#bw'), b = q('#boom');
    bw.className = 'bm-bombwrap gone'; b.hidden = false;
    b.innerHTML = '<span class="bm-flash"></span><strong>BOOM!</strong>' + Array.from({ length: 14 }, (_, k) => `<i style="--a:${k * 360 / 14 + Math.random() * 18}deg;--d:${110 + Math.random() * 120}px"></i>`).join('');
    q('#stage').classList.add('shake');
    msg(byMe ? 'Bomba sende patladı! Bir can gitti.' : 'Bomba @' + (names[by] || 'rakip') + ' elinde patladı!', byMe ? 'no' : 'ok');
    setTimeout(() => { if (!q('#boom')) return; b.hidden = true; q('#stage').classList.remove('shake'); bw.className = 'bm-bombwrap'; }, 1600);
  }
  function finish() {
    if (ended) return; ended = true; clearInterval(loop);
    const st = S.state, said = u => st.chain.filter(c => c.who === u).length;
    if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
    if (orderOf(st).length <= 2) return duelResult(ctx, { myScore: said(me), oppScore: said(opp), win: st.over === me, tie: false, why: st.why || '', unit: 'Söylenen isim sayısı', game: 'bomba' });
    // grup: son kalan 1., diğerleri söylediği isim sayısına göre
    const rank = orderOf(st).map(u => ({ uid: u, score: said(u), label: u === st.over ? 'son kalan' : st.lives[u] > 0 ? '' : 'elendi' }))
      .sort((a, b) => (b.uid === st.over) - (a.uid === st.over) || b.score - a.score);
    groupResult(ctx, { rank, winner: st.over, why: st.why || '', unit: 'Sayılar: söylenen isim', game: 'bomba' });
  }
  B.loadData().then(() => { if (!ended) { last = performance.now(); loop = setInterval(tick, 50); } });
  return {
    onState(d) {
      if (ended && !q('#pl')) return; // sonuç ekranındayken gelen güncellemeler
      S = d; seenAt = Date.now();
      if (stallShown) { stallShown = false; q('#stall').hidden = true; }
      if (!B.idx()) { B.loadData().then(() => { if (!ended) this.onState(S); }); return; }
      const st = d.state;
      if (st.seq !== seq) {
        const first = seq === 0; seq = st.seq;
        if (!first && st.ev && st.ev.t === 'boom') boomFx(st.ev.by === me, st.ev.by);
        startTurnLocal();
      } else if (!myTurn()) left = st.left; // rakibin bildirdiği güncel süre
      if (st.over) { render(); return setTimeout(finish, st.ev && st.ev.t === 'boom' ? 1700 : 0); }
      render();
    },
    // Ayrılan elenir; sıra ondaysa sıradakine geçer; tek kişi kalırsa o kazanır
    leave() {
      const p = !ended && S && !S.state.over ? room.tx(d => {
        const st = d.state;
        if (st.over || st.lives[me] <= 0) return null;
        const lives = Object.assign({}, st.lives, { [me]: 0 }), rest = orderOf(st).filter(u => lives[u] > 0);
        const patch = { 'state.lives': lives };
        if (rest.length <= 1) { patch['state.over'] = rest[0] || opp; patch['state.why'] = 'rakip oyundan ayrıldı'; }
        else if (st.turn === me) Object.assign(patch, { 'state.turn': nextAlive({ ...st, lives }, me), 'state.seq': st.seq + 1, 'state.left': st.T, 'state.frozen': false, 'state.ev': null });
        return patch;
      }) : null;
      ended = true; clearInterval(loop); return p;
    },
    stop() { ended = true; clearInterval(loop); },
  };
}

/* =========================================================
   Semt 360° düellosu: iki oyuncu da kendi cihazında kendi semtini seçer, 5 tur oynar.
   Skorlar canlı görünür; ikisi de bitirince toplam puanı yüksek olan kazanır.
   ========================================================= */
// Çok oyunculu sonuç: sıralama listesi. rank: [{ uid, score, label }] (en iyi önce)
function groupResult(ctx, { rank, why, unit, game, region, winner }) {
  const { root, names, me } = ctx;
  root.classList.remove('geo-duel');
  const pos = rank.findIndex(r => r.uid === me) + 1, top = rank[0], tieTop = rank.length > 1 && rank[1].score === top.score;
  const win = winner !== undefined ? winner === me : pos === 1 && !tieTop;
  root.innerHTML = `<div class="geo-card wide rm-res">
      <p class="geo-k">Oyun bitti${why ? ' · ' + why : ''} · ${rank.length} oyuncu</p>
      <p class="geo-big">${win ? 'Kazandın!' : pos === 1 ? 'Berabere 1.' : pos + '. oldun'}</p>
      <ol class="rm-rank">${rank.map((r, i) => `<li class="${r.uid === me ? 'me' : ''} ${i === 0 ? 'p1' : ''}"><i>${i + 1}</i><span>${avx(r.uid, names[r.uid])}${r.uid === me ? 'Sen' : '@' + Soc.esc(names[r.uid] || '?')}</span><em>${Soc.esc(r.label || '')}</em><b>${r.score.toLocaleString('tr-TR')}</b></li>`).join('')}</ol>
      <p class="geo-sub">${unit}. Sonuç liderlik tablosundaki "Düellolar" sekmesine yazıldı.</p>
      <div class="a-btns"><button class="big" id="rmLb">Liderlik tablosu</button><button class="big ghost" id="rmHome">← bölümler</button></div>
    </div>`;
  $('#rmLb', root).onclick = () => Social.leaderboard();
  $('#rmHome', root).onclick = () => Home.show('bolumler');
  if (window.FE) FE.paint(root);
  const mine = rank.find(r => r.uid === me);
  ctx.fe.logScore(game, mine ? mine.score : 0, { mode: 'duel', win, region });
}

function geoDuel(ctx) {
  const { root, room, me, opp, names } = ctx;
  const others = (ctx.players || [me, opp]).filter(u => u !== me);
  let S = null, stop = null, ended = false;
  const mine = { region: '', i: 0, score: 0, done: false, left: false };
  root.classList.add('geo-duel');
  root.innerHTML = '<div class="rm-bar" id="dbar"></div><div class="geo-host" id="gh"></div>';
  const q = s => $(s, root);
  const push = () => room.update({ ['state.p.' + me]: mine }).catch(() => {});
  const P = u => (S && S.state.p || {})[u] || { i: 0, score: 0 };
  const bar = () => {
    if (!q('#dbar')) return;
    const row = (u, p, isMe) => `<div class="rm-pl ${isMe ? 'me' : ''} ${p.left ? 'out' : ''}"><span>${avx(u, names[u])}${isMe ? 'Sen' : '@' + Soc.esc(names[u] || 'rakip')}${p.left ? ' · ayrıldı' : p.region ? ' · ' + Soc.esc(Geo.name(p.region)) : ' · semt seçiyor'}</span>
      <i><b style="width:${((p.i || 0) / 5) * 100}%"></b></i><em>${p.i || 0}/5</em><strong>${(p.score || 0).toLocaleString('tr-TR')}</strong></div>`;
    q('#dbar').classList.toggle('many', others.length > 1);
    setHTML(q('#dbar'), row(me, mine, true) + others.map(u => row(u, P(u), false)).join(''));
  };
  const halt = () => { if (stop) { stop(); stop = null; } };
  function finishMaybe() {
    if (!S || ended) return;
    const active = others.filter(u => !P(u).left);
    if (!active.length && !mine.done) return end(others.length > 1 ? 'rakipler ayrıldı' : 'rakip ayrıldı', true);
    if (!mine.done) return;
    const waiting = active.filter(u => !P(u).done);
    if (waiting.length) {
      const gh = q('#gh'), t = 'Bitirdin! ' + (waiting.length === 1 ? '@' + Soc.esc(names[waiting[0]] || 'rakip') : waiting.length + ' oyuncu') + ' hâlâ sokaklarda…';
      if (gh) { const w = gh.querySelector('.rm-wait'); if (w) w.textContent = t; else gh.innerHTML = '<p class="lb-empty rm-wait">' + t + '</p>'; }
      return;
    }
    end('', true);
  }
  function end(why, soloWin) {
    if (ended) return; ended = true; halt();
    if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
    if (others.length === 1) {
      const o = P(opp), tie = !why && mine.score === (o.score || 0);
      return duelResult(ctx, { myScore: mine.score, oppScore: o.score || 0, win: !tie && (why ? soloWin : mine.score > (o.score || 0)), tie, why,
        unit: 'Sen ' + Geo.name(mine.region || 'gaziemir') + ', @' + (names[opp] || 'rakip') + ' ' + (o.region ? Geo.name(o.region) : '—') + ' oynadı',
        game: 'geo', region: mine.region });
    }
    // grup: herkes kendi semtinde; puana göre sıralama (ayrılanlar sonda)
    const rank = [{ uid: me, score: mine.score, label: Geo.name(mine.region || 'gaziemir') }]
      .concat(others.map(u => { const p = P(u); return { uid: u, score: p.score || 0, label: p.left && !p.done ? 'ayrıldı' : p.region ? Geo.name(p.region) : '' }; }))
      .sort((x, y) => (x.label === 'ayrıldı') - (y.label === 'ayrıldı') || y.score - x.score);
    groupResult(ctx, { rank, why, unit: 'Herkes kendi semtinde 5 tur oynadı', game: 'geo', region: mine.region });
  }
  stop = Geo.mount(q('#gh'), {
    onPick: id => { mine.region = id; push(); bar(); },
    duel: {
      progress: (i, total) => { mine.i = i; mine.score = total; push(); bar(); },
      done: total => { mine.score = total; mine.done = true; halt(); push(); bar(); finishMaybe(); },
    },
  });
  bar();
  return {
    onState(d) { if (ended && !q('#dbar')) return; S = d; bar(); finishMaybe(); },
    leave() { if (ended) return; mine.left = true; ended = true; halt(); return push(); },
    stop() { ended = true; halt(); },
  };
}

/* =========================================================
   Profil: fotoğraf, çerçeve. Kilitli çerçeveler haftalık 1.liklerle açılır.
   ========================================================= */
// Profil fotoğrafı yerleştirme: resmi sürükleyerek kaydır, kaydırıcı / iki parmak / fare tekeriyle yakınlaştır.
// Resim çerçeveyi her zaman doldurur (boşluk kalmaz). Kaydet → 320 px JPEG (belge sınırına sığana kadar kalite düşer).
// Vazgeçilirse null döner.
function cropPhoto(src) {
  return new Promise(async (resolve, reject) => {
    if (src instanceof Blob && !/^image\//.test(src.type)) return reject(new Error('Bir resim dosyası seç.'));
    let img;
    try { img = await createImageBitmap(src instanceof Blob ? src : await (await fetch(src)).blob()); }
    catch (e) { return reject(new Error('Resim açılamadı.')); }
    const ov = document.createElement('div');
    ov.className = 'dlg crop';
    ov.innerHTML = `<div class="dlg-b crop-b" role="dialog" aria-label="Profil fotoğrafını yerleştir">
        <p class="geo-k">Profil fotoğrafı</p><h2>Yerleştir</h2>
        <p class="crop-tip">Sürükleyerek kaydır; yakınlaştırmak için kaydırıcıyı, iki parmağını ya da fare tekerini kullan.</p>
        <div class="crop-st" tabindex="0" aria-label="Fotoğrafı kaydır (ok tuşları), yakınlaştır (+ / −)"><canvas></canvas><div class="crop-ring"></div></div>
        <div class="crop-z"><button type="button" data-z="-1" aria-label="Uzaklaştır">−</button><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Yakınlaştır"><button type="button" data-z="1" aria-label="Yakınlaştır">+</button></div>
        <div class="a-btns"><button class="big ghost" type="button" data-x>Vazgeç</button><button class="big" type="button" data-ok>Kaydet</button></div>
      </div>`;
    document.body.append(ov);
    const cv = ov.querySelector('canvas'), st = ov.querySelector('.crop-st'), rng = ov.querySelector('input[type=range]');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let S = 300, z = 1, ox = 0, oy = 0;                          // ox/oy: resmin merkezinin çerçeve merkezine uzaklığı (css px)
    const cover = () => Math.max(S / img.width, S / img.height);  // z=1: resim çerçeveyi tam doldurur
    const clamp = () => {
      const sc = cover() * z, mx = (img.width * sc - S) / 2, my = (img.height * sc - S) / 2;
      ox = Math.max(-mx, Math.min(mx, ox)); oy = Math.max(-my, Math.min(my, oy));
    };
    const draw = () => {
      const g = cv.getContext('2d'), sc = cover() * z, w = img.width * sc, h = img.height * sc;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S, S);
      g.imageSmoothingQuality = 'high';
      g.drawImage(img, S / 2 + ox - w / 2, S / 2 + oy - h / 2, w, h);
    };
    const size = () => {
      const k = S; S = st.clientWidth || 300;
      ox *= S / k; oy *= S / k;
      cv.width = cv.height = Math.round(S * dpr); cv.style.width = cv.style.height = S + 'px';
      clamp(); draw();
    };
    // (cx, cy) noktası sabit kalacak şekilde yakınlaştır: parmakların / imlecin altındaki yer kaymaz
    const setZ = (nz, cx = S / 2, cy = S / 2) => {
      nz = Math.max(1, Math.min(4, nz));
      const k = nz / z;
      ox = (ox - (cx - S / 2)) * k + (cx - S / 2); oy = (oy - (cy - S / 2)) * k + (cy - S / 2);
      z = nz; rng.value = z; clamp(); draw();
    };
    const pts = new Map(); let pinch = null;
    st.addEventListener('pointerdown', e => {
      try { st.setPointerCapture(e.pointerId); } catch (_) {} pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z }; }
      st.classList.add('drag');
    });
    st.addEventListener('pointermove', e => {
      const p = pts.get(e.pointerId); if (!p) return;
      if (pts.size === 1) { ox += e.clientX - p.x; oy += e.clientY - p.y; clamp(); draw(); }
      p.x = e.clientX; p.y = e.clientY;
      if (pts.size === 2 && pinch) {
        const [a, b] = [...pts.values()], r = st.getBoundingClientRect();
        setZ(pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
      }
    });
    const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; if (!pts.size) st.classList.remove('drag'); };
    st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    st.addEventListener('wheel', e => { e.preventDefault(); const r = st.getBoundingClientRect(); setZ(z * Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    rng.oninput = () => setZ(+rng.value);
    ov.querySelectorAll('[data-z]').forEach(b => b.onclick = () => setZ(z + 0.25 * b.dataset.z));
    // klavye: ok tuşları kaydırır, + / − yakınlaştırır, Esc vazgeçer, Enter kaydeder
    const key = e => {
      e.stopPropagation();
      const k = { ArrowLeft: [10, 0], ArrowRight: [-10, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[e.key];
      if (k && document.activeElement === st) { e.preventDefault(); ox += k[0]; oy += k[1]; clamp(); draw(); }
      else if ((e.key === '+' || e.key === '=') && document.activeElement !== rng) setZ(z + 0.1);
      else if (e.key === '-' && document.activeElement !== rng) setZ(z - 0.1);
      else if (e.key === 'Escape') finish(null);
      else if (e.key === 'Enter' && document.activeElement !== ov.querySelector('[data-x]')) save();
    };
    ov.addEventListener('keydown', key);
    const finish = v => { ov.remove(); window.removeEventListener('resize', size); img.close && img.close(); resolve(v); };
    const save = () => {
      const N = 640, out = document.createElement('canvas'), k = N / S, sc = cover() * z * k, w = img.width * sc, h = img.height * sc;
      out.width = out.height = N;
      // Büyük fotoğrafı tek adımda küçültmek ayrıntıyı bulanıklaştırır: hedefe yaklaşana kadar yarıya yarıya küçült
      let src = img, sw = img.width, sh = img.height;
      while (sw / 2 >= w && sh / 2 >= h) {
        const c = document.createElement('canvas'); c.width = Math.round(sw / 2); c.height = Math.round(sh / 2);
        const cg = c.getContext('2d'); cg.imageSmoothingQuality = 'high'; cg.drawImage(src, 0, 0, c.width, c.height);
        src = c; sw = c.width; sh = c.height;
      }
      const g = out.getContext('2d'); g.imageSmoothingQuality = 'high';
      g.drawImage(src, N / 2 + ox * k - w / 2, N / 2 + oy * k - h / 2, w, h);
      // 640 px: büyütme penceresinde bile keskin kalır; belge sınırı için kalite gerekirse kademeli düşer
      for (const q of [0.92, 0.88, 0.82, 0.75, 0.65, 0.55]) { const url = out.toDataURL('image/jpeg', q); if (url.length <= 240000) return finish(url); }
      ov.remove(); reject(new Error('Resim çok büyük.'));
    };
    ov.querySelector('[data-x]').onclick = () => finish(null);
    ov.querySelector('[data-ok]').onclick = save;
    window.addEventListener('resize', size);
    requestAnimationFrame(() => { size(); st.focus({ preventScroll: true }); });
  });
}
Social.profile = function () {
  mountScreen(root => {
    let alive = true, fe = null, unlocked = null;
    root.innerHTML = `<section class="pf"><div class="top"><button class="back">← ana sayfa</button><span class="crumb">profil</span><span></span></div>
      <div class="pf-wrap" id="pw"><p class="lb-empty">yükleniyor…</p></div></section>`;
    $('.back', root).onclick = () => Home.show();
    const pw = $('#pw', root);
    const msg = (t, bad) => { const m = $('#pm', root); if (m) { m.textContent = t; m.className = 'pf-msg' + (bad ? ' bad' : ''); } };
    function draw() {
      const me = fe.me(); if (!me || !alive) return;
      const own = new Set(unlocked || me.unlocked || []), ph = fe.okPhoto(me.photo) ? me.photo : '';
      const has = f => !f.id || own.has(f.id);
      const st = fe.stats && fe.stats();
      const LOCK = '<span class="lk" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z"/></svg></span>';
      const prog = f => (st && f.req && st[f.req.k] !== undefined ? `<span class="pg" title="${Math.min(st[f.req.k], f.req.n)} / ${f.req.n}"><i style="width:${Math.min(100, st[f.req.k] / f.req.n * 100)}%"></i></span><small>${Math.min(st[f.req.k], f.req.n)} / ${f.req.n}</small>` : '');
      const CATS = [['', 'Varsayılan'], ['giris', 'Giriş ödülleri'], ['oyun', 'Oyun ve galibiyet ödülleri'], ['hafta', 'Haftalık liderlik · efsanevi'], ['sampiyon', 'Oyun şampiyonları']];
      const card = f => `
          <button class="pf-f ${worn === f.id ? 'on' : ''} ${has(f) ? '' : 'locked'}" data-f="${f.id}" type="button" ${has(f) ? '' : 'disabled'} title="${f.need ? 'Nasıl açılır? ' + Soc.esc(f.need) : ''}">
            ${has(f) ? '' : LOCK}${prev(f)}<b>${Soc.esc(f.name)}</b>
            ${has(f) ? `<small>${worn === f.id ? 'Takılı' : 'Tak'}</small>` : `<span class="how"><b>Nasıl açılır?</b> ${Soc.esc(f.need)}</span>${prog(f)}`}
          </button>`;
      const frames = fe.FRAMES, worn = me.frame || '';
      const wait = me.nameAt && Date.now() - me.nameAt < fe.renameEvery;
      const prev = f => `<i class="av lg ${ph ? 'ph' : ''} ${f.ring ? 'fr' : ''} ${f.anim ? 'anim' : ''}" ${f.fx ? `data-fx="${f.fx}"` : ''} style="${ph ? `--ph:url('${ph}');` : ''}${f.ring ? '--ring:' + f.ring : ''}">${ph ? '' : Soc.esc(me.username[0].toUpperCase())}</i>`;
      pw.innerHTML = `
        <div class="pf-card pf-me">
          ${fe.avHTML(me.uid, me.username, 'xl')}
          <div class="pf-info">
            <h1>${fe.nameHTML(me.uid, me.username)}</h1>
            ${fe.isGod(me) ? '<p class="pf-title">Ünvanın: <b class="un god notitle">Semt Allahı</b> · adın her yerde parlayarak yazılır</p>' : ''}
            <p>Fotoğrafın ve çerçeven sohbette, arkadaş listesinde ve liderlik tablosunda görünür.</p>
            <div class="pf-acts">
              <label class="big sm pf-up">Fotoğraf yükle<input type="file" accept="image/*" hidden></label>
              ${ph ? '<button class="big ghost sm" id="repos" type="button">Konumu ayarla</button><button class="big ghost sm" id="rmph" type="button">Fotoğrafı kaldır</button>' : ''}
              <button class="big ghost sm" id="fr" type="button">Arkadaşlar ve mesajlar</button>
              ${fe.isAdmin && fe.isAdmin() ? '<button class="big ghost sm adm-open" id="admo" type="button">Yönetim paneli</button>' : ''}
            </div>
            <button class="big sm pf-logout" id="out" type="button">Çıkış yap</button>
            <p class="pf-msg" id="pm" role="status"></p>
          </div>
        </div>
        <div class="pf-card pf-about">
          <div class="pf-nh"><b>Hakkımda</b><small>Profiline girenler görür. En fazla 160 karakter.</small></div>
          <textarea id="bio" maxlength="160" rows="3" placeholder="Hangi takımı tutuyorsun, en sevdiğin futbolcu kim?">${Soc.esc(me.bio || '')}</textarea>
          <label class="pf-tog"><input type="checkbox" id="zoom" ${me.noZoom ? '' : 'checked'}><span>Başkaları profil fotoğrafımı büyütebilsin</span></label>
          <div class="pf-acts"><button class="big sm" id="bios" type="button">Kaydet</button><button class="big ghost sm" id="mine" type="button">Profilimi başkası gibi gör</button></div>
          <p class="pf-msg" id="bm" role="status"></p>
        </div>
        <div class="pf-card pf-name">
          <div class="pf-nh"><b>Kullanıcı adı</b><small>Her kullanıcı adı bir kez kullanılır: değiştirince eski adın kilitlenir, kimseye (sana da) bir daha verilmez. 7 günde bir değiştirebilirsin.</small></div>
          <form class="pf-nf" id="nf" autocomplete="off">
            <span class="pf-at">@</span><input id="nn" maxlength="21" placeholder="${Soc.esc(me.username)}" autocapitalize="off" autocorrect="off" spellcheck="false" ${wait ? 'disabled' : ''}>
            <button class="big sm" type="submit" id="nb" ${wait ? 'disabled' : ''}>Değiştir</button>
          </form>
          <p class="pf-msg" id="nm" role="status">${wait ? 'Bir sonraki değişiklik: <b>' + new Date(me.nameAt + fe.renameEvery).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) + '</b>' : ''}</p>
        </div>
        <div class="pf-card pf-acc">
          <div class="pf-nh"><b>Hesap</b><small>Giriş yapılan hesap: <span class="pf-mail">${Soc.esc(fe.email() || '@' + me.username)}</span><br>Ortak tahtada sıra başkasına geçince buradan onun hesabına geç; çıkış tuşu fotoğrafının altında.</small></div>
          <div class="pf-acts">
            <button class="big sm" id="sw" type="button">Başka hesaba geç</button>
          </div>
        </div>
        <div class="pf-h"><h2>Çerçeveler</h2><p>${unlocked ? frames.filter(has).length + ' / ' + frames.length + ' açık' : 'kilitler kontrol ediliyor…'}${st ? ' · ' + st.logins + ' gün giriş, ' + st.streak + ' gün seri, ' + st.games + ' oyun, ' + st.wins + ' galibiyet' : ''} · Açılan çerçeve sende kalır.</p></div>
        <div class="pf-frames">${CATS.map(([c, t]) => `<p class="pf-cat">${t}</p>` + frames.filter(f => (f.cat || '') === c).map(card).join('')).join('')}
        </div>`;
      fe.paint(pw);
      // Fotoğraf seç → yerleştir (kaydır/yakınlaştır) → kaydet. Mevcut fotoğraf da yeniden yerleştirilebilir.
      const place = async src => {
        try {
          const url = await cropPhoto(src);
          if (!url) return msg('');
          msg('Yükleniyor…');
          await fe.saveProfile({ photo: url }); draw(); msg('Fotoğraf güncellendi.');
        } catch (x) { msg(x.message && !x.code ? x.message : 'Fotoğraf kaydedilemedi.', true); }
      };
      $('.pf-up input', root).onchange = e => { const file = e.target.files[0]; e.target.value = ''; if (file) place(file); };
      // Eski sürümde yüklenen fotoğraflar 160–320 px saklandı; büyütünce bulanık görünür → yeniden yüklemesini söyle
      if (ph) { const t = new Image(); t.onload = () => { if (alive && t.naturalWidth < 600 && !$('#pm', root).textContent) msg('Fotoğrafın eski, düşük çözünürlüklü sürümle yüklenmiş (' + t.naturalWidth + ' px). Keskin görünmesi için "Fotoğraf yükle" ile orijinal dosyayı yeniden seç; "Konumu ayarla" eski küçük kopyayı kullanır.'); }; t.src = ph; }
      const rp = $('#repos', root);
      if (rp) rp.onclick = () => place(ph);
      const rm = $('#rmph', root);
      if (rm) rm.onclick = async () => { try { await fe.saveProfile({ photo: '' }); draw(); } catch (x) { msg('Kaldırılamadı.', true); } };
      $('#fr', root).onclick = () => fe.openPanel('friends');
      const admo = $('#admo', root); if (admo) admo.onclick = () => Social.admin();
      const bm = (t, k) => { const m = $('#bm', root); m.textContent = t; m.className = 'pf-msg' + (k ? ' bad' : ''); };
      $('#bio', root).addEventListener('keydown', e => e.stopPropagation());
      $('#bios', root).onclick = async () => {
        const bio = $('#bio', root).value.replace(/\s+/g, ' ').trim().slice(0, 160);
        try { await fe.saveProfile({ bio, noZoom: !$('#zoom', root).checked }); bm('Kaydedildi.'); }
        catch (x) { bm('Kaydedilemedi.', true); }
      };
      $('#zoom', root).onchange = () => fe.saveProfile({ noZoom: !$('#zoom', root).checked }).then(() => bm('Kaydedildi.')).catch(() => bm('Kaydedilemedi.', true));
      $('#mine', root).onclick = () => Social.user(me.uid);
      // kendi fotoğrafına dokununca büyür
      const myAv = pw.querySelector('.pf-me .av');
      if (myAv) myAv.onclick = e => { e.stopPropagation(); if (ph) zoomPhoto(ph, me.username); };
      // Çıkış: oyun verisi önce hesaba yazılır (doSignOut), sonra ana sayfaya dönülür
      // Çıkış / hesap değiştir: oyun verisi önce hesaba yazılır, sonra çıkılır
      const leave = (id, label, fn) => $(id, root).onclick = async e => {
        const b = e.currentTarget; // await sonrası currentTarget boşalır
        b.disabled = true; b.textContent = 'Çıkılıyor…';
        try { await fn(); Home.show(); } catch (x) { b.disabled = false; b.textContent = label; }
      };
      leave('#out', 'Çıkış yap', () => fe.signOut());
      leave('#sw', 'Başka hesaba geç', () => fe.switchAccount());
      // Ad değiştirme: geri alınamaz, bu yüzden ikinci basışta onay
      let armed = '';
      const nm = (t, k) => { const m = $('#nm', root); m.innerHTML = t; m.className = 'pf-msg' + (k === true ? ' bad' : k ? ' ' + k : ''); };
      const nn = $('#nn', root);
      nn.addEventListener('keydown', e => e.stopPropagation());
      nn.oninput = () => { armed = ''; $('#nb', root).textContent = 'Değiştir'; nm(''); };
      $('#nf', root).onsubmit = async e => {
        e.preventDefault();
        const u = nn.value.trim().toLowerCase().replace(/^@/, '');
        if (!/^[a-z0-9_.]{3,20}$/.test(u)) return nm(fe.errText({ message: 'badname' }), true);
        if (u === me.username) return nm(fe.errText({ message: 'same' }), true);
        if (armed !== u) {
          armed = u; $('#nb', root).textContent = 'Eminim, değiştir';
          return nm('Adın <b>@' + Soc.esc(u) + '</b> olacak; <b>@' + Soc.esc(me.username) + '</b> kilitlenecek ve bir daha kullanılamayacak. Onaylamak için tekrar bas.', 'warn');
        }
        $('#nb', root).disabled = true; nm('Kaydediliyor…');
        try { await fe.rename(u); draw(); $('#nm', root) && nm('Yeni adın <b>@' + Soc.esc(u) + '</b>.'); }
        catch (x) { $('#nb', root).disabled = false; armed = ''; $('#nb', root).textContent = 'Değiştir'; nm(fe.errText(x), true); }
      };
      pw.querySelectorAll('.pf-f:not(.locked)').forEach(b => b.onclick = async () => {
        try { await fe.saveProfile({ frame: b.dataset.f }); draw(); } catch (x) { msg('Çerçeve takılamadı.', true); }
      });
    }
    (async () => {
      fe = await Soc.fe();
      if (!alive) return;
      if (!fe || !fe.me()) {
        pw.innerHTML = '<div class="pf-card"><p class="lb-empty">Profilini düzenlemek için giriş yap.</p><button class="big" type="button">Giriş yap</button></div>';
        pw.querySelector('button').onclick = () => fe && fe.openAuth();
        return;
      }
      draw();
      unlocked = await fe.checkUnlocks().catch(() => fe.me().unlocked || []);
      draw();
    })();
    return () => { alive = false; };
  });
};

/* =========================================================
   Başkasının profili (açılır pencere — düello ekranını kapatmaz) ve fotoğraf büyütme.
   Sohbette, liderlikte, arkadaş listesinde, semt birincilerinde bir avatara ya da ada dokununca açılır.
   ========================================================= */
const GAME_NAMES = { yemek: 'Lezzet Mezatı', takim5: '5 Takım Avı', sozluk: 'Sahte Sözlük', kariyer: 'Transfer Geçmişi', bomba: 'Futbolcu Bombası', arma: 'Arma Bulmaca', geo: 'Semt 360°', auction: 'Açık Artırma', ortak: 'Ortak Oyuncu', gizli: 'Gizli Futbolcu' };
function zoomPhoto(src, name) {
  if (!window.FE || !FE.okPhoto(src)) return;
  document.querySelector('.zoom')?.remove();
  const ov = document.createElement('div');
  ov.className = 'zoom'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '@' + name + ' profil fotoğrafı');
  ov.innerHTML = `<img alt="@${Soc.esc(name)} profil fotoğrafı" src="${src}"><button class="fx-x zoom-x" type="button" aria-label="Kapat">×</button>`;
  const close = () => { ov.remove(); document.removeEventListener('keydown', esc, true); };
  const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  ov.onclick = close;
  document.addEventListener('keydown', esc, true);
  document.body.append(ov);
}
Social.user = async function (uid) {
  const fe = await Soc.fe();
  if (!fe) return;
  if (!fe.user()) return fe.openAuth(); // profiller giriş yapanlara açık
  document.querySelector('.uvd')?.remove();
  const ov = document.createElement('div');
  ov.className = 'dlg uvd';
  ov.innerHTML = '<div class="dlg-b uv"><p class="lb-empty">yükleniyor…</p></div>';
  const close = () => { ov.remove(); document.removeEventListener('keydown', esc, true); };
  const esc = e => { if (e.key === 'Escape' && !document.querySelector('.zoom')) { e.stopPropagation(); close(); } };
  ov.addEventListener('keydown', e => e.stopPropagation());
  ov.onclick = e => { if (e.target === ov) close(); };
  document.addEventListener('keydown', esc, true);
  document.body.append(ov);
  const box = ov.querySelector('.uv');
  let u, rows = [];
  try { [u, rows] = await Promise.all([fe.loadUser(uid), fe.userScores(uid).catch(() => [])]); }
  catch (e) { box.innerHTML = '<p class="lb-empty">Profil açılamadı.</p>'; return; }
  if (!ov.isConnected) return;
  if (!u) { box.innerHTML = '<p class="lb-empty">Kullanıcı bulunamadı.</p>'; return; }
  const state = fe.friendState(uid), self = state === 'self', ph = fe.okPhoto(u.photo) ? u.photo : '';
  const canZoom = !!ph && (self || !u.noZoom);
  // ünvanlar: kazanılmış (kilitli) çerçeveler; en üstte Semt Allahı
  const won = fe.FRAMES.filter(f => f.need && (u.unlocked || []).includes(f.id)).sort((a, b) => (b.title ? 1 : 0) - (a.title ? 1 : 0));
  // istatistik
  const by = {};
  let wins = 0, duels = 0;
  for (const r of rows) {
    const g = by[r.game] = by[r.game] || { best: 0, n: 0 };
    g.best = Math.max(g.best, r.score || 0); g.n++;
    if (r.mode === 'duel') { duels++; if (r.win) wins++; }
  }
  const stat = Object.entries(by).sort((a, b) => b[1].n - a[1].n).slice(0, 6)
    .map(([g, v]) => `<div><span>${Soc.esc(GAME_NAMES[g] || g)}</span><b>${v.best.toLocaleString('tr-TR')}</b><small>${v.n} oyun</small></div>`).join('');
  const online = !self && state === 'friend' && fe.online(uid);
  box.innerHTML = `
    <button class="auth-x uv-x" type="button" aria-label="Kapat">×</button>
    <div class="uv-head">
      <button class="uv-av ${canZoom ? 'can' : ''}" type="button" aria-label="${canZoom ? 'Fotoğrafı büyüt' : 'Profil fotoğrafı'}" ${canZoom ? '' : 'tabindex="-1"'}>${fe.avHTML(uid, u.username, 'xl')}</button>
      <div class="uv-id">
        <h2>${fe.nameHTML(uid, u.username)}</h2>
        <p class="uv-st">${online ? '<em class="pres on"></em> çevrimiçi' : state === 'friend' ? 'arkadaşın' : self ? 'bu sensin' : ''}${ph && !canZoom ? ' · fotoğraf büyütmesi kapalı' : ''}</p>
      </div>
    </div>
    <p class="uv-bio">${u.bio ? Soc.esc(Clean.text(u.bio)) : '<span>Henüz kendini anlatmamış.</span>'}</p>
    ${won.length ? `<div class="uv-sec"><p class="geo-k">Ünvanlar</p><div class="uv-chips">${won.map(f => `<span class="${f.title ? 'god' : ''}">${Soc.esc(f.name)}</span>`).join('')}</div></div>` : ''}
    <div class="uv-sec"><p class="geo-k">Oyunlar · ${rows.length} kayıt${duels ? ' · ' + wins + '/' + duels + ' düello galibiyeti' : ''}</p>
      ${stat ? `<div class="uv-stats">${stat}</div>` : '<p class="uv-none">Henüz skor kaydı yok.</p>'}</div>
    <div class="a-btns uv-acts" id="uva"></div>
    <p class="pf-msg" id="uvm" role="status"></p>`;
  fe.paint(box);
  box.querySelector('.uv-x').onclick = close;
  box.querySelector('.uv-av').onclick = e => { e.stopPropagation(); if (canZoom) zoomPhoto(ph, u.username); };
  const acts = box.querySelector('#uva'), msg = t => { box.querySelector('#uvm').textContent = t; };
  const btn = (txt, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.onclick = fn; acts.append(b); return b; };
  if (self) btn('Profilini düzenle', 'big sm', () => { close(); Social.profile(); });
  else if (state === 'friend') btn('Özel mesaj gönder', 'big sm', () => { close(); fe.dm(uid); });
  else if (state === 'out') btn('Arkadaşlık isteği gönderildi', 'big ghost sm', () => {}).disabled = true;
  else {
    const b = btn(state === 'in' ? 'İsteği kabul et' : 'Arkadaş ekle', 'big sm', async () => {
      b.disabled = true;
      try { await fe.requestFriend(uid); b.textContent = state === 'in' ? 'Artık arkadaşsınız' : 'İstek gönderildi'; msg(state === 'in' ? 'Artık özel mesaj gönderebilirsin.' : 'Kabul edince özel mesaj gönderebilirsin.'); }
      catch (x) { b.disabled = false; msg('Gönderilemedi.'); }
    });
    msg('Özel mesaj sadece arkadaşlar arasında: önce arkadaş ekle.');
  }
};
// Bir avatara ya da ada dokununca o kişinin profili açılır (arkadaş satırında ada dokunmak sohbeti açar, avatara dokunmak profili)
document.addEventListener('click', e => {
  const t = e.target.closest && e.target.closest('.av[data-uid], .un[data-nuid]');
  if (!t || t.closest('.uv, .pf, .pf-f, .acct-pill, .zoom') || (t.matches('.un') && t.closest('.fx-open'))) return;
  const uid = t.dataset.uid || t.dataset.nuid;
  if (!uid) return;
  e.preventDefault(); e.stopPropagation();
  Social.user(uid);
}, true);

/* =========================================================
   Yönetim paneli (sadece yönetici hesabında görünür; yetkiyi Firestore kuralları sunucuda denetler)
   Kullanıcılar, son görülme, oyun istatistikleri, engelleme / silme, sistem duyurusu.
   ========================================================= */
Social.admin = function () {
  mountScreen(root => {
    let alive = true, fe = null, users = [], stats = new Map(), bans = new Map(), filter = '', byUser = new Map();
    root.innerHTML = `<section class="pf adm"><div class="top"><button class="back">← ana sayfa</button><span class="crumb">yönetim paneli</span><span></span></div>
      <div class="pf-wrap" id="aw"><p class="lb-empty">yükleniyor…</p></div></section>`;
    $('.back', root).onclick = () => Home.show();
    const aw = $('#aw', root);
    const ms = t => t?.toMillis?.() || 0;
    const ago = t => {
      if (!t) return '—';
      const m = Math.round((Date.now() - t) / 60000);
      return m < 1 ? 'az önce' : m < 60 ? m + ' dk önce' : m < 1440 ? Math.round(m / 60) + ' sa önce' : Math.round(m / 1440) + ' gün önce';
    };
    const date = t => (t ? new Date(t).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
    const online = u => u.state === 'online' && Date.now() - ms(u.lastSeen) < 90000;

    async function load() {
      fe = await Soc.fe();
      if (!alive) return;
      if (!fe || !fe.isAdmin || !fe.isAdmin()) { aw.innerHTML = '<p class="lb-empty">Bu sayfa sadece yöneticiye açık.</p>'; return; }
      // Üç kaynak ayrı yüklenir: biri hata verirse panel yine açılır, hangisinin neden olmadığı yazılır
      const part = (name, p) => p.catch(e => { console.error('Yönetim: ' + name, e); fails.push(name + ': ' + (e.code || e.message)); return null; });
      const fails = [];
      try {
        const [u, sc0, b] = await Promise.all([part('kullanıcılar', fe.admin.users()), part('skorlar', fe.admin.scores()), part('engeller', fe.admin.bans())]);
        if (!alive) return;
        const sc = sc0 || [];
        users = u || []; bans = b || new Map(); stats = new Map(); byUser = new Map();
        const today = new Date().toISOString().slice(0, 10);
        let duels = 0, todayN = 0;
        for (const r of sc) {
          const a = stats.get(r.uid) || { n: 0, d: 0, w: 0, last: 0 };
          a.n++; if (r.mode === 'duel') { a.d++; if (r.win) a.w++; }
          a.last = Math.max(a.last, ms(r.at));
          stats.set(r.uid, a);
          if (!byUser.has(r.uid)) byUser.set(r.uid, []); byUser.get(r.uid).push(r);
          if (r.mode === 'duel') duels++;
          if (r.day === today) todayN++;
        }
        draw({ total: sc.length, duels, todayN });
        if (fails.length) aw.insertAdjacentHTML('afterbegin', '<p class="pf-msg bad adm-err">Bir kısmı yüklenemedi · ' + Soc.esc(fails.join(' · ')) + '</p>');
      } catch (e) {
        console.error('Yönetim', e);
        aw.innerHTML = '<p class="lb-empty">Yüklenemedi: ' + Soc.esc(e.code || e.message || String(e)) + '</p>';
      }
    }
    function draw(t) {
      const day = Date.now() - 864e5;
      const cur = fe.admin.current();
      aw.innerHTML = `
        <div class="lb-head"><h1>Yönetim</h1><p>Bu sayfa ve tuşu sadece senin hesabında görünür.</p></div>
        <div class="adm-stats">
          <div><span>Kullanıcı</span><b>${users.length}</b></div>
          <div><span>Şu an çevrimiçi</span><b>${users.filter(online).length}</b></div>
          <div><span>Son 24 saat aktif</span><b>${users.filter(u => ms(u.lastSeen) > day).length}</b></div>
          <div><span>Toplam oyun kaydı</span><b>${t.total.toLocaleString('tr-TR')}</b></div>
          <div><span>Bugün oynanan</span><b>${t.todayN.toLocaleString('tr-TR')}</b></div>
          <div><span>Düello</span><b>${t.duels.toLocaleString('tr-TR')}</b></div>
        </div>
        <div class="pf-card adm-ann">
          <div class="pf-nh"><b>Sistem duyurusu</b><small>Yayınlayınca herkesin ekranının üstünde görünür (giriş yapmayanlar dahil). Kişi kapatırsa o duyuru ona bir daha çıkmaz.</small></div>
          <textarea id="annT" maxlength="280" rows="2" placeholder="Örn. Bu akşam 20.00'de Semt 360 turnuvası var!">${Soc.esc(cur && cur.on ? cur.text : '')}</textarea>
          <div class="pf-acts"><button class="big sm" id="annGo" type="button">Yayınla</button><button class="big ghost sm" id="annOff" type="button" ${cur && cur.on ? '' : 'disabled'}>Duyuruyu kaldır</button></div>
          <p class="pf-msg" id="annM">${cur && cur.on ? 'Şu an yayında.' : 'Yayında duyuru yok.'}</p>
        </div>
        <div class="pf-card adm-users">
          <div class="adm-uh"><div class="pf-nh"><b>Kullanıcılar</b><small>Son görülmeye göre sıralı. Engellenen hesap hiçbir şey okuyamaz ve yazamaz. "Sil" verileri siler ve hesabı engeller; giriş hesabı Firebase Console › Authentication'dan silinir.</small></div>
            <input id="q" placeholder="kullanıcı ara…" autocomplete="off" autocapitalize="off" spellcheck="false" value="${Soc.esc(filter)}"></div>
          <div class="adm-list" id="ul"></div>
        </div>`;
      const annM = (x, bad) => { const m = $('#annM', root); m.textContent = x; m.className = 'pf-msg' + (bad ? ' bad' : ''); };
      $('#annT', root).addEventListener('keydown', e => e.stopPropagation());
      $('#annGo', root).onclick = async () => {
        const v = $('#annT', root).value.trim();
        if (!v) return annM('Önce duyuru metnini yaz.', true);
        try { await fe.admin.announce(v); annM('Yayınlandı: herkesin ekranında.'); $('#annOff', root).disabled = false; } catch (e) { annM('Yayınlanamadı.', true); }
      };
      $('#annOff', root).onclick = async () => { try { await fe.admin.announce(''); annM('Duyuru kaldırıldı.'); $('#annOff', root).disabled = true; $('#annT', root).value = ''; } catch (e) { annM('Kaldırılamadı.', true); } };
      const q = $('#q', root);
      q.addEventListener('keydown', e => e.stopPropagation());
      q.oninput = () => { filter = q.value.trim().toLowerCase(); list(); };
      list();
    }
    function list() {
      const ul = $('#ul', root);
      const me = fe.user();
      const rows = users.filter(u => !filter || String(u.username || '').includes(filter))
        .sort((a, b) => ms(b.lastSeen) - ms(a.lastSeen));
      ul.innerHTML = rows.length ? '<div class="adm-row adm-head" aria-hidden="true"><span></span><span>Kullanıcı · son görülme · kayıt</span><span>Oyun</span><span>Düello G/O</span><span>İşlemler</span></div>' + rows.map(u => {
        const st = stats.get(u.uid) || { n: 0, d: 0, w: 0 }, ban = bans.get(u.uid), self = me && u.uid === me.uid;
        return `<div class="adm-row ${ban ? 'banned' : ''}" data-u="${Soc.esc(u.uid)}">
          ${fe.avHTML(u.uid, u.username)}
          <div class="adm-who"><b>@${Soc.esc(u.username || '?')}${self ? ' <em>sen</em>' : ''}${ban ? ' <em class="bad">engelli</em>' : ''}</b>
            <small>${online(u) ? '<i class="pres on"></i>çevrimiçi' : 'son görülme ' + ago(ms(u.lastSeen))} · kayıt ${date(ms(u.createdAt))}</small></div>
          <div class="adm-num"><b>${st.n}</b><small>oyun</small></div>
          <div class="adm-num"><b>${st.w}/${st.d}</b><small>düello</small></div>
          <div class="adm-acts">
            <button class="big sm" data-a="i" type="button">Detay</button>
            <button class="big ghost sm" data-a="p" type="button">Profil</button>
            <button class="big ghost sm" data-a="g" type="button">Çerçeve ver</button>
            ${self ? '' : `<button class="big ghost sm" data-a="b" type="button">${ban ? 'Engeli kaldır' : 'Engelle'}</button><button class="big ghost sm adm-del" data-a="d" type="button">Sil</button>`}
          </div></div>`;
      }).join('') : '<p class="lb-empty">Eşleşen kullanıcı yok.</p>';
      fe.paint(ul);
      ul.querySelectorAll('[data-a]').forEach(b => b.onclick = () => act(b));
    }
    async function act(b) {
      const row = b.closest('.adm-row'), uid = row.dataset.u, u = users.find(x => x.uid === uid), a = b.dataset.a;
      if (a === 'p') return Social.user(uid);
      if (a === 'i') return detail(u);
      if (a === 'g') {
        // satırın altında: henüz açık olmayan çerçevelerden seç, ver
        row.querySelector('.adm-grant')?.remove();
        const own = new Set(u.unlocked || []), opts = fe.FRAMES.filter(f => f.id && !own.has(f.id));
        if (!opts.length) return fe.toast('@' + u.username + ' bütün çerçevelere sahip.', 'info', 3000);
        row.insertAdjacentHTML('beforeend', `<div class="adm-grant"><select>${opts.map(f => `<option value="${f.id}">${Soc.esc(f.name)}</option>`).join('')}</select><button class="big sm" type="button">Ver</button><button class="big ghost sm" type="button">Vazgeç</button></div>`);
        const g = row.querySelector('.adm-grant'), [ok, no] = g.querySelectorAll('button');
        no.onclick = () => g.remove();
        ok.onclick = async () => {
          const fid = g.querySelector('select').value; ok.disabled = true;
          try { await fe.admin.grant(uid, fid); u.unlocked = [...own, fid]; g.remove(); fe.toast('@' + u.username + ' için açıldı: ' + fe.FRAMES.find(f => f.id === fid).name, 'info', 3500); }
          catch (e) { ok.disabled = false; console.error('Çerçeve verme', e); alert('Verilemedi: ' + (e.code || e.message)); }
        };
        return;
      }
      if (a === 'b') {
        b.disabled = true;
        try {
          if (bans.has(uid)) { await fe.admin.unban(uid); bans.delete(uid); }
          else {
            const reason = prompt('@' + u.username + ' neden engelleniyor? (isteğe bağlı, kullanıcıya gösterilir)', '') ;
            if (reason === null) { b.disabled = false; return; }
            await fe.admin.ban(uid, u.username, reason); bans.set(uid, { reason });
          }
          list();
        } catch (e) { b.disabled = false; alert('İşlem yapılamadı: ' + (e.code || e.message)); }
        return;
      }
      if (a === 'd') {
        // geri alınamaz: iki aşamalı onay
        if (b.dataset.armed !== '1') { b.dataset.armed = '1'; b.textContent = 'Emin misin? Tekrar bas'; b.classList.add('warn'); return; }
        b.disabled = true; b.textContent = 'Siliniyor…';
        try {
          const n = await fe.admin.wipe(uid, u.username);
          users = users.filter(x => x.uid !== uid); bans.set(uid, { reason: 'Hesap silindi' }); stats.delete(uid);
          list();
          fe.toast('@' + u.username + ' silindi (' + n + ' kayıt) ve engellendi. Giriş hesabını Firebase Console › Authentication\'dan silebilirsin.', 'info', 7000);
        } catch (e) { b.disabled = false; b.textContent = 'Sil'; alert('Silinemedi: ' + (e.code || e.message)); }
      }
    }
    // Kullanıcı detayı: hesap bilgileri, oyun oyun özet, tarih-saatli oyun geçmişi (panelin yüklediği skorlardan; ek okuma yok)
    function detail(u) {
      const rows = (byUser.get(u.uid) || []).slice().sort((x, y) => ms(y.at) - ms(x.at));
      const GN = g => GAME_NAMES[g] || g;
      const when = t => (t ? new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—');
      const per = new Map();
      for (const r of rows) {
        const a = per.get(r.game) || { n: 0, d: 0, w: 0, best: 0, last: 0 };
        a.n++; if (r.mode === 'duel') { a.d++; if (r.win) a.w++; }
        a.best = Math.max(a.best, r.score || 0); a.last = Math.max(a.last, ms(r.at));
        per.set(r.game, a);
      }
      const days = new Set(rows.map(r => r.day)).size, ban = bans.get(u.uid);
      const frameName = (fe.FRAMES.find(f => f.id === (u.frame || '')) || {}).name || '—';
      const ov = document.createElement('div');
      ov.className = 'dlg adm-dlg';
      ov.innerHTML = `<div class="dlg-b adm-det" role="dialog" aria-label="@${Soc.esc(u.username)} ayrıntıları">
        <button class="adm-x" type="button" aria-label="Kapat">×</button>
        <div class="adm-dh">${fe.avHTML(u.uid, u.username, 'lg')}<div><h2>@${Soc.esc(u.username || '?')}${ban ? ' <em>engelli</em>' : ''}</h2>
          <small>${online(u) ? 'şu an çevrimiçi' : 'son görülme ' + when(ms(u.lastSeen))} · kayıt ${when(ms(u.createdAt))}</small>
          ${u.bio ? `<p class="adm-bio">${Soc.esc(u.bio)}</p>` : ''}</div></div>
        <div class="adm-stats adm-mini">
          <div><span>Oyun</span><b>${rows.length}</b></div>
          <div><span>Düello G/O</span><b>${rows.filter(r => r.mode === 'duel' && r.win).length}/${rows.filter(r => r.mode === 'duel').length}</b></div>
          <div><span>Oynadığı gün</span><b>${days}</b></div>
          <div><span>Giriş günü · seri</span><b>${u.logins || 0} · ${u.streak || 0}</b></div>
          <div><span>Açık çerçeve</span><b>${(u.unlocked || []).length}</b></div>
          <div><span>Takılı çerçeve</span><b class="sm">${Soc.esc(frameName)}</b></div>
        </div>
        <h3>Oyunlara göre</h3>
        ${per.size ? `<div class="adm-tw"><table class="adm-t"><thead><tr><th>Oyun</th><th>Oynama</th><th>Düello G/O</th><th>En iyi</th><th>Son oynama</th></tr></thead><tbody>
          ${[...per.entries()].sort((x, y) => y[1].n - x[1].n).map(([g, a]) => `<tr><td>${Soc.esc(GN(g))}</td><td>${a.n}</td><td>${a.w}/${a.d}</td><td>${a.best.toLocaleString('tr-TR')}</td><td>${when(a.last)}</td></tr>`).join('')}
        </tbody></table></div>` : '<p class="lb-empty">Hiç oyun kaydı yok.</p>'}
        <div class="adm-hh"><h3>Oyun geçmişi</h3>${per.size > 1 ? `<select id="dg"><option value="">Bütün oyunlar</option>${[...per.keys()].map(g => `<option value="${Soc.esc(g)}">${Soc.esc(GN(g))}</option>`).join('')}</select>` : ''}</div>
        <div class="adm-tw adm-hist" id="dh"></div>
      </div>`;
      document.body.append(ov);
      fe.paint(ov);
      const hist = g => {
        const list = rows.filter(r => !g || r.game === g);
        ov.querySelector('#dh').innerHTML = list.length ? `<table class="adm-t"><thead><tr><th>Ne zaman</th><th>Oyun</th><th>Mod</th><th>Skor</th><th>Sonuç</th></tr></thead><tbody>
          ${list.slice(0, 300).map(r => `<tr><td>${when(ms(r.at))}</td><td>${Soc.esc(GN(r.game))}${r.region ? ' · ' + Soc.esc(r.region) : ''}</td><td>${r.mode === 'duel' ? 'Düello' : 'Tek kişilik'}</td><td>${(r.score || 0).toLocaleString('tr-TR')}</td><td>${r.mode === 'duel' ? (r.win ? '<b class="ok">Kazandı</b>' : '<span class="no">Kaybetti</span>') : r.pb ? '<b class="ok">Rekor</b>' : '—'}</td></tr>`).join('')}
          </tbody></table>${list.length > 300 ? '<p class="lb-empty">Son 300 oyun gösteriliyor.</p>' : ''}` : '<p class="lb-empty">Kayıt yok.</p>';
      };
      hist('');
      const sel = ov.querySelector('#dg'); if (sel) sel.onchange = () => hist(sel.value);
      const esc = e => { if (e.key === 'Escape') close(); };
      const close = () => { ov.remove(); document.removeEventListener('keydown', esc); };
      document.addEventListener('keydown', esc);
      ov.onclick = e => { if (e.target === ov) close(); };
      ov.querySelector('.adm-x').onclick = close;
    }
    load();
    return () => { alive = false; document.querySelector('.adm-dlg')?.remove(); };
  });
};
