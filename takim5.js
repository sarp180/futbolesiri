// 5 Takım Avı (Çoklu Kulüp Bulmaca): 5 kulüp çıkar, en çoğunda oynamış futbolcuyu yaz; kaç kulüpte oynadıysa o kadar puan.
// Yerel: aynı tahtada sırayla 1–6 oyuncu. Çevrimiçi: grup odası (Sahte Sözlük ile aynı bekleme alanı), herkes aynı anda yazar.
// Kullanır: futboldb.js (FDB), duello.js (Duel), social.js (Soc, groupResult, setHTML, avx), index.html ($, Home, esc, shuffle).
const T5 = (() => {
  const ROUNDS = 5, N = 5;
  // Tahta: armalı/tanınan kulüplerden 5'i; en az bir futbolcu 3+ tanesinde oynamış olsun (çözümsüz tahta çıkmasın)
  function board() {
    const db = FDB.build();
    const known = c => (db.pop.get(c) || 0) >= 6 || (!!FDB.crest(c) && (db.pop.get(c) || 0) >= 2);
    const seeds = [...db.players.values()].filter(p => [...p.clubs].filter(known).length >= 3);
    const big = [...db.pop.keys()].filter(c => known(c));
    for (let t = 0; t < 40; t++) {
      const p = seeds[Math.floor(Math.random() * seeds.length)];
      const mine = shuffle([...p.clubs].filter(known)).slice(0, 3 + (Math.random() < .4 ? 1 : 0));
      const clubs = shuffle(mine.concat(shuffle(big.filter(c => !mine.includes(c))).slice(0, N - mine.length)));
      const b = best(clubs);
      if (b.k >= 3) return { clubs, best: b };
    }
    return null;
  }
  // Tahtadaki en iyi cevap(lar)
  function best(clubs) {
    let k = 0, names = [];
    for (const p of FDB.build().players.values()) {
      const n = clubs.filter(c => p.clubs.has(c)).length;
      if (n > k) { k = n; names = [p.name]; } else if (n === k && n) names.push(p.name);
    }
    return { k, names: names.slice(0, 4) };
  }
  // Yazılanı değerlendir: aynı soyadlı birden çok futbolcu varsa en çok tutanı say
  function judge(typed, clubs) {
    const ps = FDB.find(typed);
    if (!ps.length) return null;
    let top = null;
    for (const p of ps) { const hit = clubs.map((c, i) => (p.clubs.has(c) ? i : -1)).filter(i => i >= 0); if (!top || hit.length > top.hit.length) top = { name: p.name, hit }; }
    return top;
  }
  const clubHTML = (clubs, hit = []) => `<div class="t5-grid">${clubs.map((c, i) => {
    const src = FDB.crest(c);
    return `<div class="t5-club ${hit.includes(i) ? 'hit' : ''}" style="--d:${i * 70}ms">${src ? `<img src="${src}" alt="" draggable="false">` : `<span class="t5-mono">${Soc.esc(c.slice(0, 2))}</span>`}<b>${Soc.esc(c)}</b><i aria-hidden="true">✓</i></div>`;
  }).join('')}</div>`;
  return { ROUNDS, board, best, judge, clubHTML };
})();

// Bölümler kartı: yerel (sırayla) ya da çevrimiçi oda
const Takim5 = {
  mount(root) {
    let n = (() => { try { return +localStorage.getItem('fe.t5n') || 2; } catch (e) { return 2; } })();
    const toList = () => Home.show('bolumler');
    function setup() {
      root.innerHTML = `
        <section class="a">
          <div class="top"><button class="back">← bölümler</button><span class="crumb">08 / 5 takım avı</span><span></span></div>
          <div class="a-setup">
            <div>
              <div class="a-big">5 TAKIM <br>AVI</div>
              <details class="a-how"><summary>Nasıl oynanır?</summary>
              <p class="a-rules">
                ekrana <b>5 kulüp</b> gelir. bunların mümkün olduğunca çoğunda oynamış <b>tek bir futbolcu</b> yaz.<br>
                futbolcu kaç kulüpte oynadıysa o kadar puan: 4 kulüp <b>+4</b>, 3 kulüp <b>+3</b>, hiçbiri <b>0</b>. tutan kulüpler yeşil tikle yanar.<br>
                sırayla oynanır; aynı turda aynı futbolcu iki kez yazılamaz. ${T5.ROUNDS} tur. soyadı yazmak yeter.
              </p>
              </details>
            </div>
            <div class="a-form">
              <label>oyuncu sayısı (aynı tahtada sırayla)</label>
              <div class="seg" id="sn"></div>
              <div class="a-names" id="nm"></div>
              <button class="big" id="start">başlat</button>
              <button class="big ghost" id="on" type="button">Çevrimiçi oda kur (2–6 kişi)</button>
              <p class="cr-note" id="nt"></p>
            </div>
          </div>
        </section>`;
      $('.back', root).onclick = toList;
      const seg = () => {
        $('#sn', root).innerHTML = [1, 2, 3, 4, 5, 6].map(k => `<button type="button" data-k="${k}" class="${n === k ? 'on' : ''}">${k}</button>`).join('');
        $('#sn', root).querySelectorAll('button').forEach(b => b.onclick = () => { n = +b.dataset.k; try { localStorage.setItem('fe.t5n', n); } catch (e) {} seg(); });
        const old = [...root.querySelectorAll('#nm input')].map(i => i.value);
        $('#nm', root).innerHTML = n > 1 ? Array.from({ length: n }, (_, i) => `<input data-i="${i}" maxlength="14" placeholder="Oyuncu ${i + 1}" autocomplete="off" spellcheck="false" value="${Soc.esc(old[i] || '')}">`).join('') : '';
        root.querySelectorAll('#nm input').forEach(i => i.addEventListener('keydown', e => e.stopPropagation()));
      };
      seg();
      $('#start', root).onclick = () => play([...root.querySelectorAll('#nm input')].map((i, k) => i.value.trim() || 'Oyuncu ' + (k + 1)));
      $('#on', root).onclick = async e => {
        const fe = window.FE, b = e.currentTarget;
        if (!fe) return;
        if (!fe.user()) { fe.openAuth(); $('#nt', root).textContent = 'Çevrimiçi oda için önce giriş yap.'; return; }
        b.disabled = true; b.textContent = 'Oda kuruluyor…';
        try { await fe.createLobby('takim5'); }
        catch (x) { b.disabled = false; b.textContent = 'Çevrimiçi oda kur (2–6 kişi)'; $('#nt', root).textContent = 'Oda kurulamadı: ' + (fe.errText ? fe.errText(x) : x.message); }
      };
    }

    function play(names) {
      const P = names.length ? names : ['Sen'], solo = P.length === 1;
      const S = { r: 0, turn: 0, sc: P.map(() => 0), b: T5.board(), used: [], log: [], done: false };
      root.innerHTML = `
        <section class="t5">
          <div class="top"><button class="back">← bölümler</button><span class="crumb">08 / 5 takım avı</span>
            <div class="cr-hud"><span>Tur <b id="rd"></b></span></div></div>
          <div class="t5-main">
            <div id="bd"></div>
            <p class="t5-turn" id="tn"></p>
            <form class="q-form" id="f" autocomplete="off"><input id="in" placeholder="futbolcunun adı…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" enterkeyhint="send"><button type="submit" class="big">yaz</button></form>
            <div class="tr-acts" id="ac"></div>
            <p class="q-msg" id="msg" aria-live="polite"></p>
            <div class="t5-score" id="sc"></div>
          </div>
        </section>`;
      $('.back', root).onclick = toList;
      const inp = $('#in', root), msg = (t, k) => { const m = $('#msg', root); m.innerHTML = t; m.className = 'q-msg ' + (k || ''); };
      inp.addEventListener('keydown', e => e.stopPropagation());
      const focus = () => { if (matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true }); };
      function draw(hit) {
        $('#rd', root).textContent = (S.r + 1) + '/' + T5.ROUNDS;
        $('#bd', root).innerHTML = T5.clubHTML(S.b.clubs, hit);
        $('#tn', root).innerHTML = S.done ? '' : (solo ? '' : `<b>${Soc.esc(P[S.turn])}</b> · `) + 'bu 5 kulübün en çoğunda oynamış futbolcu?';
        $('#sc', root).innerHTML = solo ? `<span class="me">Puan <b>${S.sc[0]}</b></span>` : P.map((p, i) => `<span class="${i === S.turn && !S.done ? 'me' : ''}">${Soc.esc(p)} <b>${S.sc[i]}</b></span>`).join('');
        const ac = $('#ac', root); ac.innerHTML = '';
        const add = (t, cls, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t; b.onclick = fn; ac.append(b); };
        if (S.done) add(S.r + 1 >= T5.ROUNDS ? 'sonuçlar' : 'sonraki tur', 'big', nextRound);
        else add('pas (0 puan)', 'big ghost', () => answer(null));
        inp.disabled = S.done; $('#f button', root).disabled = S.done;
      }
      function answer(j) {
        const pts = j ? j.hit.length : 0;
        S.sc[S.turn] += pts;
        if (j) S.used.push(j.name);
        S.log.push({ who: P[S.turn], n: j ? j.name : 'pas', pts, r: S.r });
        draw(j ? j.hit : []);
        msg(j ? `<b>${Soc.esc(j.name)}</b> · ${pts ? pts + ' kulüpte oynamış · +' + pts : 'bu kulüplerin hiçbirinde oynamamış · 0'}` : Soc.esc(P[S.turn]) + ' pas geçti', pts ? 'ok' : 'no');
        S.turn++;
        if (S.turn >= P.length) return setTimeout(endRound, 1100);
        setTimeout(() => { if (!S.done) { draw(); focus(); } }, 1100);
      }
      function endRound() {
        S.done = true; draw();
        const b = S.b.best;
        msg(`En iyi cevap: <b>${b.names.map(Soc.esc).join(', ')}</b> · ${b.k} kulüp`, 'ok');
      }
      function nextRound() {
        S.r++;
        if (S.r >= T5.ROUNDS) return finish();
        Object.assign(S, { turn: 0, b: T5.board(), used: [], done: false });
        inp.value = ''; msg(''); draw(); focus();
      }
      $('#f', root).onsubmit = e => {
        e.preventDefault();
        if (S.done || inp.disabled) return;
        const t = inp.value.trim(); if (!t) return;
        const j = T5.judge(t, S.b.clubs);
        if (!j) { inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad'); return msg('Bu futbolcuyu tanımıyoruz, tam adını dene.', 'no'); }
        if (S.used.includes(j.name)) return msg(Soc.esc(j.name) + ' bu turda yazıldı, başka biri.', 'no');
        inp.value = ''; inp.disabled = true;
        answer(j);
      };
      function finish() {
        const rank = P.map((p, i) => ({ p, s: S.sc[i] })).sort((a, b) => b.s - a.s);
        if (window.FE) FE.logScore('takim5', solo ? S.sc[0] : rank[0].s, { mode: 'solo', pb: false });
        root.innerHTML = `
          <section class="cr cr-end">
            <div class="top"><button class="back">← bölümler</button><span class="crumb">08 / 5 takım avı · bitti</span><span></span></div>
            <div class="geo-card wide">
              <p class="geo-k">5 Takım Avı · ${T5.ROUNDS} tur</p>
              <p class="geo-big">${solo ? S.sc[0] + '<small> puan</small>' : Soc.esc(rank[0].p) + (rank[1] && rank[1].s === rank[0].s ? ' · berabere' : ' kazandı')}</p>
              <ol class="geo-log">${solo ? S.log.map(x => `<li><span>${x.r + 1}. ${Soc.esc(x.n)}</span><b>${x.pts ? '✓' : '✗'}</b><i>+${x.pts}</i></li>`).join('')
                : rank.map((x, i) => `<li><span>${i + 1}. ${Soc.esc(x.p)}</span><b></b><i>${x.s}</i></li>`).join('')}</ol>
              <div class="a-btns"><button class="big" id="again">Tekrar oyna</button><button class="big ghost" id="home">Bölümler</button></div>
            </div>
          </section>`;
        $('.back', root).onclick = toList; $('#home', root).onclick = toList; $('#again', root).onclick = () => play(P);
      }
      draw(); focus();
    }
    setup();
  },
};

// Çevrimiçi: herkes aynı anda gizlice yazar; tur ancak herkes yazınca (ya da pas geçince) açılır.
// Oda sahibi sadece süre (WAIT) dolduktan sonra yazmayanı bekletmeden açabilir: kimsenin hakkı yanmaz, oyun da takılı kalmaz.
// Firestore iç içe dizi tutmaz: tahtalar "kulüp|kulüp|…" metni olarak saklanır.
Duel.takim5 = {
  init(players) {
    const bs = Array.from({ length: T5.ROUNDS }, () => T5.board());
    return { boards: bs.map(b => b.clubs.join('|')), bests: bs.map(b => b.best.k + ' · ' + b.best.names.join(', ')), r: 0, R: T5.ROUNDS, phase: 'guess',
      g: {}, order: Soc.shuffle(players), sc: Object.fromEntries(players.map(u => [u, 0])), left: {}, over: null, why: '' };
  },
  mount(ctx) {
    const { root, room, me, names } = ctx;
    const WAIT = 90000;
    let S = null, ended = false, finT = 0, drawn = '', rKey = '', rAt = 0, waitT = 0;
    root.innerHTML = `<div class="dz t5 t5-on"><p class="sz-step" id="step"></p><div id="bd"></div><div id="body"></div><div class="sz-score" id="sc"></div></div>`;
    const q = s => root.querySelector(s);
    const nm = u => u === me ? 'Sen' : '@' + Soc.esc(names[u] || '?');
    const active = st => st.order.filter(u => !(st.left || {})[u]);
    const leader = () => S && (S.host === me || !S.host || (S.state.left || {})[S.host]);
    const clubs = st => st.boards[st.r].split('|');
    const tx = fn => room.tx(d => fn(d.state)).catch(() => {});
    const toReveal = s => {
      const sc = Object.assign({}, s.sc);
      for (const [u, x] of Object.entries(s.g)) sc[u] = (sc[u] || 0) + x.hit.length;
      return { 'state.phase': 'reveal', 'state.sc': sc };
    };
    function send(j) {
      const r = S.state.r, v = j ? { n: j.name, hit: j.hit } : { n: '', hit: [] };
      tx(s => {
        if (s.phase !== 'guess' || s.r !== r || s.g[me] || s.over) return null;
        const g = Object.assign({}, s.g, { [me]: v }), p = { ['state.g.' + me]: v };
        return active(s).every(u => g[u]) ? Object.assign(p, toReveal({ ...s, g })) : p;
      });
    }
    const next = () => {
      const r = S.state.r;
      tx(s => (s.phase !== 'reveal' || s.r !== r ? null
        : r + 1 >= s.R ? { 'state.phase': 'end', 'state.over': true } : { 'state.r': r + 1, 'state.phase': 'guess', 'state.g': {} }));
    };
    function render() {
      const st = S.state, act = active(st), mine = st.g[me];
      setHTML(q('#sc'), st.order.map(u => `<span class="${u === me ? 'me' : ''} ${(st.left || {})[u] ? 'out' : ''}">${avx(u, names[u])}${nm(u)} <b>${st.sc[u] || 0}</b></span>`).join(''));
      if (rKey !== st.r + ':' + st.phase) { rKey = st.r + ':' + st.phase; rAt = Date.now(); } // tur başlangıcı (bu cihazın gördüğü an)
      const key = st.r + ':' + st.phase + ':' + !!mine;
      if (key !== drawn) {
        drawn = key;
        q('#bd').innerHTML = T5.clubHTML(clubs(st), st.phase === 'reveal' && mine ? mine.hit : []);
        const body = q('#body');
        if (st.phase === 'guess' && !mine) {
          q('#step').textContent = 'Tur ' + (st.r + 1) + ' / ' + st.R + ' · Bu 5 kulübün en çoğunda oynamış futbolcuyu gizlice yaz';
          body.innerHTML = `<form class="q-form" id="f" autocomplete="off"><input id="in" placeholder="futbolcunun adı…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" enterkeyhint="send"><button type="submit" class="big">gönder</button></form>
            <div class="tr-acts"><button class="big ghost" type="button" id="ps">pas (0 puan)</button></div><p class="q-msg" id="msg"></p>`;
          const inp = q('#in');
          inp.addEventListener('keydown', e => e.stopPropagation());
          q('#f').onsubmit = e => {
            e.preventDefault();
            const t = inp.value.trim(); if (!t) return;
            const j = T5.judge(t, clubs(st));
            if (!j) { q('#msg').textContent = 'Bu futbolcuyu tanımıyoruz, tam adını dene.'; q('#msg').className = 'q-msg no'; return; }
            inp.disabled = true; send(j);
          };
          q('#ps').onclick = () => send(null);
          if (matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true });
        } else if (st.phase === 'guess') {
          q('#step').textContent = 'Cevabın gizlice gönderildi · diğerleri bekleniyor';
          body.innerHTML = '<div class="sz-wait"><p id="ww"></p><div class="a-btns" id="wa"></div></div>';
        } else if (st.phase === 'reveal') {
          q('#step').textContent = 'Tur ' + (st.r + 1) + ' sonucu · en iyi cevap: ' + st.bests[st.r];
          body.innerHTML = `<ol class="t5-res">${act.map(u => { const x = st.g[u] || { n: '', hit: [] }; return `<li class="${u === me ? 'me' : ''}"><span>${nm(u)}</span><em>${x.n ? Soc.esc(x.n) : 'pas'}</em><b>+${x.hit.length}</b></li>`; }).join('')}</ol>
            <div class="sz-wait"><div class="a-btns" id="wa"></div></div>`;
        }
      }
      const ww = q('#ww'), wa = q('#wa');
      if (st.phase === 'guess' && ww) {
        const done = act.filter(u => st.g[u]);
        const left = Math.ceil((rAt + WAIT - Date.now()) / 1000);
        ww.textContent = done.length + ' / ' + act.length + ' kişi yazdı' + (left > 0 ? ' · herkes yazınca tur açılır' : '');
        clearTimeout(waitT);
        if (left > 0) waitT = setTimeout(() => S && !ended && render(), left * 1000);
        wa.innerHTML = leader() && left <= 0 && done.length < act.length ? '<button class="big ghost sm" type="button" id="fr">Süre doldu · yazmayanı bekleme</button>' : '';
        q('#fr') && (q('#fr').onclick = () => { const r = st.r; tx(s => (s.phase === 'guess' && s.r === r ? toReveal(s) : null)); });
      } else if (st.phase === 'reveal' && wa) {
        wa.innerHTML = leader() ? `<button class="big" type="button" id="nx">${st.r + 1 >= st.R ? 'Sonuçları gör' : 'Sonraki tur'}</button>` : '<p class="sz-msg">Oda sahibi sonraki tura geçirecek…</p>';
        q('#nx') && (q('#nx').onclick = e => { e.currentTarget.disabled = true; next(); });
      }
    }
    function finish() {
      if (ended) return; ended = true;
      const st = S.state;
      if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
      const rank = st.order.map(u => ({ uid: u, score: st.sc[u] || 0, label: (st.left || {})[u] ? 'ayrıldı' : '' })).sort((a, b) => b.score - a.score);
      groupResult(ctx, { rank, why: st.why || '', unit: 'Puan: yazılan futbolcu 5 kulübün kaçında oynadıysa o kadar', game: 'takim5' });
    }
    return {
      onState(d) {
        if (ended) return;
        S = d;
        if (d.state.over) { clearTimeout(finT); finT = setTimeout(finish, 300); return; }
        render();
      },
      leave() {
        const p = !ended && S && !S.state.over ? room.tx(d => {
          const st = d.state; if (st.over) return null;
          const left = Object.assign({}, st.left || {}, { [me]: true });
          const patch = { 'state.left': left };
          if (st.order.filter(u => !left[u]).length < 2) { patch['state.over'] = true; patch['state.phase'] = 'end'; patch['state.why'] = 'rakip ayrıldı'; }
          return patch;
        }) : null;
        ended = true; return p;
      },
      stop() { ended = true; clearTimeout(finT); clearTimeout(waitT); },
    };
  },
};
