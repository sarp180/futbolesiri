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
    if (Date.now() - last < 2500) { err.hidden = false; err.textContent = 'Biraz yavaş: 2 saniyede bir mesaj.'; return; }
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
      const GAMES = [['all', 'Genel toplam'], ['bomba', 'Futbolcu Bombası'], ['arma', 'Arma Bulmaca'], ['geo', 'Semt 360°'], ['auction', 'Açık Artırma'], ['ortak', 'Ortak Oyuncu'], ['gizli', 'Gizli Futbolcu']];
      const UNIT = { bomba: 'isim', arma: 'puan', geo: 'puan', auction: 'güç', ortak: 'doğru', gizli: 'puan' };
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
        if (['auction', 'ortak', 'gizli'].includes(st.game) && st.mode !== 'duel') { st.mode = 'duel'; seg('tm', [['solo', 'Tek kişilik rekorlar'], ['duel', 'Düellolar']], 'mode'); }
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
      return { T: 15000, lives: { [players[0]]: 3, [players[1]]: 3 }, turn: players[Math.floor(Math.random() * 2)],
        chain: [{ n: seed, who: '' }], used: [key], letter: L.nextLetter(key), left: 15000, frozen: false, seq: 1, ev: null, over: null, why: null };
    }
    throw new Error('Bilinmeyen oyun: ' + game);
  },
  open(rid) { mountScreen(root => mountRoom(root, rid)); },
  active: null, // açık oda: { leave() }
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
  root.innerHTML = `<section class="rm"><div class="top"><button class="back">← bölümler</button><span class="crumb">düello</span><button class="sbtn rm-ct" type="button">Oda sohbeti <i hidden></i></button></div>
    <div class="rm-body"><div class="rm-game" id="rg"><p class="lb-empty">oda açılıyor…</p></div><aside class="rm-chat"><p class="rm-chat-h">Oda sohbeti <button class="rm-cx" type="button" aria-label="Sohbeti kapat">×</button></p><div id="rc"></div></aside></div></section>`;
  const sec = $('.rm', root), badge = $('.rm-ct i', root);
  let seenN = -1;
  const setOpen = on => { if (on) window.FE?.closePanel?.(); sec.classList.toggle('chat-open', on); if (on) { badge.hidden = true; if (matchMedia('(hover:hover)').matches) setTimeout(() => $('#rc input', root)?.focus({ preventScroll: true }), 60); } };
  $('.rm-ct', root).onclick = () => setOpen(!sec.classList.contains('chat-open'));
  $('.rm-cx', root).onclick = () => setOpen(false);
  (async () => {
    const fe = await Soc.fe();
    if (!alive) return;
    const me = fe && fe.user();
    if (!me) { $('#rg', root).innerHTML = '<p class="lb-empty">Düello için giriş yapmalısın.</p>'; return; }
    const room = fe.room(rid);
    off.push(chatBox($('#rc', root), {
      subscribe: cb => room.onMsgs(msgs => {
        cb(msgs);
        if (!msgs) return;
        if (seenN < 0 || sec.classList.contains('chat-open')) seenN = msgs.length;
        const n = msgs.slice(seenN).filter(m => m.from !== me.uid).length;
        badge.hidden = !n; badge.textContent = n;
      }),
      send: t => room.send(t), empty: 'Rakibine iyi şanslar dile.', me: me.uid }));
    let started = false;
    off.push(room.sub((d, e) => {
      if (!alive) return;
      if (!d) { $('#rg', root).innerHTML = '<p class="lb-empty">Oda açılamadı' + (e && e.code === 'permission-denied' ? ' (izin yok)' : '') + '.</p>'; return; }
      if (!started) {
        started = true;
        const opp = d.players.find(p => p !== me.uid);
        $('.crumb', root).textContent = 'düello · ' + ({ bomba: 'futbolcu bombası 1v1', arma: 'arma bulmaca', geo: 'semt 360°', ortak: 'ortak oyuncu', auction: 'açık artırma', gizli: 'gizli futbolcu' }[d.game] || d.game) + ' · @' + (d.names[opp] || 'rakip');
        const ctx = { root: $('#rg', root), room, me: me.uid, opp, names: d.names, fe };
        gameOff = Duel[d.game] ? Duel[d.game].mount(ctx) : d.game === 'bomba' ? bombDuel(ctx) : d.game === 'geo' ? geoDuel(ctx) : crestDuel(ctx);
        $('.back', root).onclick = () => { leaveGame(); Home.show('bolumler'); };
      }
      if (gameOff) gameOff.onState(d);
    }));
  })();
  $('.back', root).onclick = () => Home.show('bolumler');
  // Odadan ayrıl (maçı rakibe bırak). Birden çok kez çağrılabilir; ilk çağrı yazar.
  let leaving = null;
  const leaveGame = () => leaving || (leaving = Promise.resolve(gameOff && gameOff.leave ? gameOff.leave() : null).catch(() => {}));
  Online.active = { leave: leaveGame };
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
      <div class="rm-vs"><div class="${win ? 'w' : ''}"><span>Sen</span><b>${myScore}</b></div><i>vs</i><div class="${!win && !tie ? 'w' : ''}"><span>@${Soc.esc(names[opp] || 'rakip')}</span><b>${oppScore}</b></div></div>
      <p class="geo-sub">${unit}. Sonuç liderlik tablosundaki "Düellolar" sekmesine yazıldı.</p>
      <div class="a-btns"><button class="big" id="rmLb">Liderlik tablosu</button><button class="big ghost" id="rmHome">← bölümler</button></div>
    </div>`;
  $('#rmLb', root).onclick = () => Social.leaderboard();
  $('#rmHome', root).onclick = () => Home.show('bolumler');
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
    const row = (who, p, isMe) => `<div class="rm-pl ${isMe ? 'me' : ''}"><span>${isMe ? 'Sen' : '@' + Soc.esc(names[opp] || 'rakip')}</span>
      <i><b style="width:${(p.i / L.Q) * 100}%"></b></i><em>${p.i}/${L.Q}</em><strong>${p.score.toLocaleString('tr-TR')}</strong></div>`;
    q('#dbar').innerHTML = row('me', { i, score }, true) + row('opp', o, false);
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
      <div class="bm-stall" id="stall" hidden><span>Rakip yanıt vermiyor.</span><button class="big ghost sm" id="claim">Hükmen kazan</button></div>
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
  q('#claim').onclick = () => room.update({ 'state.over': me, 'state.why': 'rakip yanıt vermedi' });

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
    q('#pl').innerHTML = [me, opp].map(u => `<div class="bm-p ${st.turn === u ? 'on' : ''} ${st.lives[u] <= 0 ? 'out' : ''}"><span>${u === me ? 'Sen' : '@' + Soc.esc(names[u] || 'rakip')}</span><em>${'♥'.repeat(Math.max(0, st.lives[u]))}<s>${'♥'.repeat(Math.max(0, 3 - st.lives[u]))}</s></em></div>`).join('');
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
    inp.placeholder = mine ? L + ' ile başlayan bir futbolcu…' : 'rakibin sırası';
    q('#tn').innerHTML = mine ? 'bomba <b>sende</b>' : 'bomba <b>@' + Soc.esc(names[opp] || 'rakip') + '</b> elinde';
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
    if (!IDX.map.has(key)) return reject('Listede yok!');
    if (st.used.includes(key)) return reject('Bu isim zaten söylendi!');
    const i = IDX.map.get(key);
    const display = i >= 0 && B.norm(IDX.all[i]) === key ? IDX.all[i] : raw.replace(/\s+/g, ' ').replace(/(^|[\s-])(\S)/g, (m, s, c) => s + c.toLocaleUpperCase('tr'));
    busy = true; B.sound.chime(); msg('Doğru! Bomba rakibe geçti.', 'ok');
    const used = st.used.concat([key]); if (i >= 0) used.push(B.norm(IDX.all[i]));
    room.update({ 'state.chain': st.chain.concat([{ n: display, who: me }]), 'state.used': [...new Set(used)], 'state.letter': B.nextLetter(key),
      'state.turn': opp, 'state.left': st.T, 'state.frozen': false, 'state.seq': st.seq + 1, 'state.ev': { t: 'ok', by: me } });
  }
  function explode() {
    busy = true;
    const st = S.state, lives = st.lives[me] - 1;
    const patch = { ['state.lives.' + me]: lives, 'state.seq': st.seq + 1, 'state.ev': { t: 'boom', by: me }, 'state.left': st.T, 'state.frozen': false, 'state.turn': opp };
    if (lives <= 0) { patch['state.over'] = opp; patch['state.why'] = ''; }
    else {
      const seed = B.seedName(new Set(st.used)), k = B.norm(seed);
      patch['state.chain'] = st.chain.concat([{ n: seed, who: '' }]); patch['state.used'] = st.used.concat([k]); patch['state.letter'] = B.nextLetter(k);
    }
    room.update(patch);
  }
  function boomFx(byMe) {
    B.sound.boom();
    const bw = q('#bw'), b = q('#boom');
    bw.className = 'bm-bombwrap gone'; b.hidden = false;
    b.innerHTML = '<span class="bm-flash"></span><strong>BOOM!</strong>' + Array.from({ length: 14 }, (_, k) => `<i style="--a:${k * 360 / 14 + Math.random() * 18}deg;--d:${110 + Math.random() * 120}px"></i>`).join('');
    q('#stage').classList.add('shake');
    msg(byMe ? 'Bomba sende patladı! Bir can gitti.' : 'Bomba rakibinde patladı!', byMe ? 'no' : 'ok');
    setTimeout(() => { if (!q('#boom')) return; b.hidden = true; q('#stage').classList.remove('shake'); bw.className = 'bm-bombwrap'; }, 1600);
  }
  function finish() {
    if (ended) return; ended = true; clearInterval(loop);
    const st = S.state, mine = st.chain.filter(c => c.who === me).length, theirs = st.chain.filter(c => c.who === opp).length;
    if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
    duelResult(ctx, { myScore: mine, oppScore: theirs, win: st.over === me, tie: false, why: st.why || '', unit: 'Söylenen isim sayısı', game: 'bomba' });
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
        if (!first && st.ev && st.ev.t === 'boom') boomFx(st.ev.by === me);
        startTurnLocal();
      } else if (!myTurn()) left = st.left; // rakibin bildirdiği güncel süre
      if (st.over) { render(); return setTimeout(finish, st.ev && st.ev.t === 'boom' ? 1700 : 0); }
      render();
    },
    leave() { const p = !ended && S && !S.state.over ? room.update({ 'state.over': opp, 'state.why': 'rakip oyundan ayrıldı' }) : null; ended = true; clearInterval(loop); return p; },
    stop() { ended = true; clearInterval(loop); },
  };
}

/* =========================================================
   Semt 360° düellosu: iki oyuncu da kendi cihazında kendi semtini seçer, 5 tur oynar.
   Skorlar canlı görünür; ikisi de bitirince toplam puanı yüksek olan kazanır.
   ========================================================= */
function geoDuel(ctx) {
  const { root, room, me, opp, names } = ctx;
  let S = null, stop = null, ended = false;
  const mine = { region: '', i: 0, score: 0, done: false, left: false };
  root.classList.add('geo-duel');
  root.innerHTML = '<div class="rm-bar" id="dbar"></div><div class="geo-host" id="gh"></div>';
  const q = s => $(s, root);
  const push = () => room.update({ ['state.p.' + me]: mine }).catch(() => {});
  const bar = () => {
    if (!q('#dbar')) return;
    const o = (S && S.state.p || {})[opp] || { i: 0, score: 0 };
    const row = (p, isMe) => `<div class="rm-pl ${isMe ? 'me' : ''}"><span>${isMe ? 'Sen' : '@' + Soc.esc(names[opp] || 'rakip')}${p.region ? ' · ' + Soc.esc(Geo.name(p.region)) : ' · semt seçiyor'}</span>
      <i><b style="width:${(p.i / 5) * 100}%"></b></i><em>${p.i}/5</em><strong>${(p.score || 0).toLocaleString('tr-TR')}</strong></div>`;
    q('#dbar').innerHTML = row(mine, true) + row(o, false);
  };
  const halt = () => { if (stop) { stop(); stop = null; } };
  function finishMaybe() {
    if (!S || ended) return;
    const o = (S.state.p || {})[opp] || {};
    if (o.left && !o.done) return end('rakip ayrıldı', true);
    if (!mine.done) return;
    if (!o.done) {
      const gh = q('#gh');
      if (gh && !gh.querySelector('.rm-wait')) gh.innerHTML = '<p class="lb-empty rm-wait">Bitirdin! @' + Soc.esc(names[opp] || 'rakip') + ' hâlâ sokaklarda…</p>';
      return;
    }
    end('', mine.score > (o.score || 0));
  }
  function end(why, win) {
    if (ended) return; ended = true; halt();
    const o = (S.state.p || {})[opp] || { score: 0 };
    if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
    const tie = !why && mine.score === (o.score || 0);
    duelResult(ctx, { myScore: mine.score, oppScore: o.score || 0, win: !tie && win, tie, why,
      unit: 'Sen ' + Geo.name(mine.region || 'gaziemir') + ', @' + (names[opp] || 'rakip') + ' ' + (o.region ? Geo.name(o.region) : '—') + ' oynadı',
      game: 'geo', region: mine.region });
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
// Seçilen resmi ortadan kare kesip 160 px JPEG'e küçültür (belgeye sığsın: ~10–20 KB)
async function toPhoto(file) {
  if (!/^image\//.test(file.type)) throw new Error('Bir resim dosyası seç.');
  const img = await createImageBitmap(file);
  const N = 160, c = document.createElement('canvas'), s = Math.min(img.width, img.height);
  c.width = c.height = N;
  c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, N, N);
  const url = c.toDataURL('image/jpeg', 0.82);
  if (url.length > 80000) throw new Error('Resim çok büyük.');
  return url;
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
      const has = f => !f.need || own.has(f.id);
      const frames = fe.FRAMES, worn = me.frame || '';
      const wait = me.nameAt && Date.now() - me.nameAt < fe.renameEvery;
      const prev = f => `<i class="av lg ${ph ? 'ph' : ''} ${f.ring ? 'fr' : ''} ${f.anim ? 'anim' : ''}" style="${ph ? `--ph:url('${ph}');` : ''}${f.ring ? '--ring:' + f.ring : ''}">${ph ? '' : Soc.esc(me.username[0].toUpperCase())}</i>`;
      pw.innerHTML = `
        <div class="pf-card pf-me">
          ${fe.avHTML(me.uid, me.username, 'xl')}
          <div class="pf-info">
            <h1>${fe.nameHTML(me.uid, me.username)}</h1>
            ${fe.isGod(me) ? '<p class="pf-title">Ünvanın: <b class="un god notitle">Semt Allahı</b> · adın her yerde parlayarak yazılır</p>' : ''}
            <p>Fotoğrafın ve çerçeven sohbette, arkadaş listesinde ve liderlik tablosunda görünür.</p>
            <div class="pf-acts">
              <label class="big sm pf-up">Fotoğraf yükle<input type="file" accept="image/*" hidden></label>
              ${ph ? '<button class="big ghost sm" id="rmph" type="button">Fotoğrafı kaldır</button>' : ''}
              <button class="big ghost sm" id="fr" type="button">Arkadaşlar ve mesajlar</button>
            </div>
            <button class="big sm pf-logout" id="out" type="button">Çıkış yap</button>
            <p class="pf-msg" id="pm" role="status"></p>
          </div>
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
        <div class="pf-h"><h2>Çerçeveler</h2><p>${unlocked ? frames.filter(has).length + ' / ' + frames.length + ' açık' : 'kilitler kontrol ediliyor…'} · Şampiyon çerçeveleri haftalık liderlik tablosunda 1. olunca açılır ve sende kalır.</p></div>
        <div class="pf-frames">${frames.map(f => `
          <button class="pf-f ${worn === f.id ? 'on' : ''} ${has(f) ? '' : 'locked'}" data-f="${f.id}" type="button" ${has(f) ? '' : 'disabled'}>
            ${prev(f)}<b>${Soc.esc(f.name)}</b><small>${!has(f) ? 'Kilitli · ' + Soc.esc(f.need) : worn === f.id ? 'Takılı' : f.need ? 'Kazandın · tak' : 'Tak'}</small>
          </button>`).join('')}
        </div>`;
      fe.paint(pw);
      $('.pf-up input', root).onchange = async e => {
        const file = e.target.files[0]; if (!file) return;
        msg('Yükleniyor…');
        try { await fe.saveProfile({ photo: await toPhoto(file) }); draw(); msg('Fotoğraf güncellendi.'); }
        catch (x) { msg(x.message && !x.code ? x.message : 'Fotoğraf kaydedilemedi.', true); }
      };
      const rm = $('#rmph', root);
      if (rm) rm.onclick = async () => { try { await fe.saveProfile({ photo: '' }); draw(); } catch (x) { msg('Kaldırılamadı.', true); } };
      $('#fr', root).onclick = () => fe.openPanel('friends');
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
