// futbolesiri — sosyal katman: küfür filtresi, genel sohbet ve çevrimiçi düellolar (liderlik, profil, yönetim: panel.js)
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
  el.innerHTML = `<div class="cb-list" aria-live="polite"><p class="cb-empty">Yükleniyor…</p></div>
    <form class="cb-form" autocomplete="off"><input maxlength="300" placeholder="Mesaj yaz…" autocomplete="off"><button class="big sm" type="submit">Gönder</button></form>
    <p class="cb-err" hidden></p>`;
  const list = el.querySelector('.cb-list'), form = el.querySelector('form'), inp = form.querySelector('input'), err = el.querySelector('.cb-err');
  inp.addEventListener('keydown', e => e.stopPropagation()); // oyunların klavye dinleyicilerine gitmesin
  let last = 0, stick = true;
  list.addEventListener('scroll', () => { stick = list.scrollHeight - list.scrollTop - list.clientHeight < 60; });
  const unsub = subscribe((msgs, e) => {
    if (!msgs) { list.innerHTML = '<p class="cb-empty">Sohbet açılamadı' + (e && e.code === 'permission-denied' ? '' : '') + '.</p>'; return; }
    // aynı kişinin art arda yazdıkları tek öbek: ad başta, saat sonda bir kez
    const ms = x => (x.at && x.at.toMillis ? x.at.toMillis() : +x.at || 0), same = (a, b) => a && b && a.from === b.from && Math.abs(ms(a) - ms(b)) < 5 * 60000;
    list.innerHTML = msgs.length ? msgs.map((m, i) => `
      <div class="cb-m ${m.from === me ? 'mine' : ''} ${m.pending ? 'pending' : ''} ${same(msgs[i - 1], m) ? 'cont' : ''}">
        ${m.from === me || !window.FE ? '' : FE.avHTML(m.from, m.name, 'sm')}
        ${window.FE ? FE.nameHTML(m.from, m.name).replace('class="un"', 'class="cb-n un"') : `<span class="cb-n">@${Soc.esc(m.name || '?')}</span>`}<p>${Soc.esc(Clean.text(m.text))}</p>${same(m, msgs[i + 1]) ? '' : `<small>${Soc.hhmm(m.at)}</small>`}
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
   Ekranlar: liderlik tablosu, profil, başkasının profili ve yönetim paneli panel.js'te bu nesneye eklenir
   ========================================================= */
const Social = {};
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
  root.innerHTML = `<section class="rm"><div class="top"><button class="back">← Oyunlar</button><span class="crumb">Düello</span><button class="sbtn rm-ct" type="button">Sohbet <i hidden></i></button></div>
    <div class="rm-body"><div class="rm-game" id="rg"><p class="lb-empty">Oda açılıyor…</p></div><aside class="rm-chat"><p class="rm-chat-h">Oda sohbeti <button class="rm-cx" type="button" aria-label="Sohbeti kapat">×</button></p><div id="rc"></div></aside></div></section>`;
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
    const GN = { bomba: 'Futbolcu Bombası', geo: 'Semt 360°', takim5: '5 Takım Avı' };
    function waitRoom(d) {
      const host = d.host === me.uid, n = d.players.length, pending = (d.invited || []).filter(u => !d.players.includes(u));
      const minP = 2;
      $('.crumb', root).textContent = 'Bekleme odası · ' + (GN[d.game] || d.game);
      $('#rg', root).innerHTML = `
        <div class="lw">
          <p class="geo-k">Bekleme alanı · ${Soc.esc(GN[d.game] || d.game)}</p>
          <h2>Oyuncular <small>${n} / 6</small></h2>
          <div class="lw-list">
            ${d.players.map(u => `<div class="lw-p">${fe.avHTML(u, d.names[u])}<span>${u === me.uid ? 'Sen' : fe.nameHTML(u, d.names[u] || '?')}</span>${u === d.host ? '<em>Oda sahibi</em>' : '<em class="ok">Hazır</em>'}</div>`).join('')}
            ${pending.map(() => '<div class="lw-p dim"><i class="av dim">?</i><span>Davet edildi</span><em>Bekleniyor…</em></div>').join('')}
          </div>
          ${host ? `
            <div class="a-btns lw-acts"><button class="big" id="lwGo" ${n < minP ? 'disabled' : ''}>${n < minP ? 'En az ' + minP + ' oyuncu gerekli (' + n + '/' + minP + ')' : 'Oyunu başlat · ' + n + ' kişi'}</button>
              <button class="big ghost" id="lwMore">Daha fazla oyuncu davet et</button></div>
            <p class="geo-sub">Arkadaşlar kabul ettikçe burada görünür. İstersen 2 kişiyle hemen başlat.</p>` : `
            <p class="geo-sub lw-wait">Oda sahibi başlatınca oyun başlar.</p>
            <div class="a-btns lw-acts"><button class="big ghost" id="lwOut">Bekleme alanından çık</button></div>`}
        </div>`;
      fe.paint($('#rg', root));
      if (host) {
        $('#lwMore', root).onclick = () => { fe.openPanel('friends'); fe.toast('Arkadaşının yanındaki "Davet et"e bas, ' + (GN[d.game] || '') + ' seç: aynı bekleme alanına gelir.', 'info', 6000); };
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
      if (!started && d.status === 'over') { $('#rg', root).innerHTML = '<div class="geo-card rm-res"><p class="geo-k">Bekleme alanı</p><p class="geo-big" style="font-size:34px">Oyun iptal edildi</p><div class="a-btns"><button class="big ghost" id="rmHome">← Oyunlar</button></div></div>'; $('#rmHome', root).onclick = () => Home.show('bolumler'); return; }
      if (!started && d.status === 'live' && !d.players.includes(me.uid)) { $('#rg', root).innerHTML = '<p class="lb-empty">Oyun sen katılmadan başladı.</p>'; return; }
      if (!started) {
        started = true;
        const opp = d.players.find(p => p !== me.uid);
        const many = d.players.length > 2;
        $('.crumb', root).textContent = (many ? 'grup · ' : 'düello · ') + ({ bomba: 'futbolcu bombası', arma: 'arma bulmaca', geo: 'semt 360°', ortak: 'ortak oyuncu', auction: 'Açık artırma', gizli: 'gizli futbolcu', takim5: '5 takım avı', yemek: 'lezzet mezatı' }[d.game] || d.game) + (many ? ' · ' + d.players.length + ' oyuncu' : ' · @' + (d.names[opp] || 'rakip'));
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
      <div class="a-btns"><button class="big" id="rmLb">Liderlik tablosu</button><button class="big ghost" id="rmHome">← Oyunlar</button></div>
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
      <div class="cr-stage"><div class="cr-plate"><img id="img" alt="Tahmin edilecek kulüp arması" draggable="false"><span class="cr-wait" id="wait">Yükleniyor…</span></div><div class="cr-pop" id="pop" hidden></div></div>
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
      <div class="bm-last"><p class="bm-k" id="lk">İlk isim</p><p class="bm-name" id="ln"></p><p class="bm-next">Sıradaki harf <b id="lt"></b></p></div>
      <div class="bm-stage" id="stage"><div class="bm-bombwrap" id="bw">${B.BOMB_SVG}</div>
        <div class="bm-freeze" id="fz" hidden><span>Süre durdu · yazıyor</span><i><b id="fzb"></b></i></div><div class="bm-boom" id="boom" hidden></div></div>
      <div class="bm-turn" id="tn"></div>
      <form class="bm-form" id="bf" autocomplete="off"><input id="bi" placeholder="Futbolcu adı" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" enterkeyhint="send"><button type="submit" class="big" id="bs">Gönder</button></form>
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
    q('#tn').innerHTML = mine ? 'Bomba <b>sende</b>' : 'Bomba <b>@' + Soc.esc(names[st.turn] || 'rakip') + '</b> elinde' + (many() ? ' · ' + aliveOf(st).length + ' kişi kaldı' : '');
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
      <div class="a-btns"><button class="big" id="rmLb">Liderlik tablosu</button><button class="big ghost" id="rmHome">← Oyunlar</button></div>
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
        <h2>Fotoğrafı yerleştir</h2>
        <p class="crop-tip">Sürükleyerek kaydır; yakınlaştırmak için kaydırıcıyı, iki parmağını ya da fare tekerini kullan.</p>
        <div class="crop-st" tabindex="0" aria-label="Fotoğrafı kaydır (ok tuşları), yakınlaştır (+ / −)"><canvas></canvas><div class="crop-ring"></div></div>
        <div class="crop-z"><button type="button" data-z="-1" aria-label="Uzaklaştır"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14"/></svg></button><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Yakınlaştır"><button type="button" data-z="1" aria-label="Yakınlaştır"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button></div>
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
