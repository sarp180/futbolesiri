// futbolesiri — çevrimiçi düellolar: Ortak Oyuncu, Açık Artırma, Gizli Futbolcu
// Her oyun: init(oyuncular) → odanın başlangıç durumu; mount(ctx) → { onState, leave, stop }.
// İki cihaz da aynı oda belgesini dinler. Her hamle room.tx ile ATOMİK yazılır: önce güncel durum okunur,
// hamle hâlâ geçerliyse uygulanır (sıra kimde, teklif ne, cevabı ilk kim verdi). Böylece aynı anda basmalar
// birbirini ezmez ve kimse rakibin adına oynayamaz: tuşlar sadece sırası gelenin ekranında görünür,
// görünse bile sunucudaki durum sırası olmayanın hamlesini kabul etmez.
// Kullanır: index.html (PAIRS, FOOTBALLERS, FB, G4), social.js (Soc, duelResult).

const Duel = {};

/* ---------------- ortak parçalar ---------------- */
const clone = o => JSON.parse(JSON.stringify(o));
const titleCase = t => t.trim().replace(/\s+/g, ' ').replace(/(^|[\s-])(\S)/g, (m, s, c) => s + c.toLocaleUpperCase('tr'));

// Skor şeridi: iki oyuncu yan yana; sırası gelen mavi yanar
function scoreStrip(me, opp, names, S, { score, extra, turn, goal }) {
  const pill = (u, isMe) => `<div class="dz-pl ${isMe ? 'me' : ''} ${turn === u ? 'turn' : ''}">
      ${avx(u, names[u])}<span>${isMe ? 'Sen' : '@' + Soc.esc(names[u] || 'rakip')}</span><b>${score(u)}</b>${extra ? `<em>${extra(u)}</em>` : ''}</div>`;
  return pill(me, true) + (goal ? `<i class="dz-goal">${goal}</i>` : '<i class="dz-goal">vs</i>') + pill(opp, false);
}

// Rakip uzun süre hamle yapmazsa (bağlantısı koptu, sekmeyi kapattı) "hükmen kazan" seçeneği
function stallGuard(ctx, host, waitingOnOpp) {
  let last = Date.now(), shown = false;
  const box = document.createElement('div');
  box.className = 'bm-stall dz-stall'; box.hidden = true;
  box.innerHTML = '<span>Rakip 60 sn\'dir hamle yapmadı.</span><button class="big ghost sm" type="button">Hükmen kazan</button>';
  box.querySelector('button').onclick = () => ctx.room.tx(d => (d.state.over ? null : { 'state.over': ctx.me, 'state.why': 'rakip yanıt vermedi' }));
  host.append(box);
  const t = setInterval(() => {
    const on = waitingOnOpp() && Date.now() - last > 60000;
    if (on !== shown) { shown = on; box.hidden = !on; }
  }, 3000);
  return { seen() { last = Date.now(); if (shown) { shown = false; box.hidden = true; } }, stop() { clearInterval(t); } };
}

// Oyundan çıkan, rakibine hükmen galibiyet bırakır
const leaveRoom = ctx => ctx.room.tx(d => (d.state.over ? null : { 'state.over': ctx.opp, 'state.why': 'rakip oyundan ayrıldı' })).catch(() => {});
// Yazıyı kutusunun genişliğine sığana kadar küçültür (en az 14px)
function fitText(el) {
  el.style.fontSize = '';
  let fs = parseFloat(getComputedStyle(el).fontSize);
  while (el.scrollWidth > el.clientWidth + 1 && fs > 14) { fs -= 1.5; el.style.fontSize = fs + 'px'; }
}
const overOf = (st, me) => ({ win: st.over === me, tie: st.over === 'tie', why: st.why || '' });

/* =========================================================
   ORTAK OYUNCU — iki takım çıkar; ikisinde de oynamış bir futbolcuyu ilk yazan turu alır. 5'e ilk ulaşan kazanır.
   Cevap listesi sadece örnek (çoğu çiftte tek isim): listedeyse anında kabul edilir, değilse rakibe sorulur;
   rakip 8 sn içinde yanıt vermezse cevap kabul sayılır. İkisi de "pas" derse tur geçilir.
   ========================================================= */
const OO_TARGET = 5, OO_ROUNDS = 15, OO_WAIT = 8000, NEXT = 1200; // NEXT: tur sonucu ekranda kalma süresi
function ooMatch(list, typed) {
  const N = FB.norm, t = N(typed);
  if (t.length < 3) return null;
  const keys = n => {
    const p = n.split(' '), k = [N(n)];
    if (p.length > 1) { k.push(N(p[p.length - 1])); k.push(N(p.slice(1).join(' '))); }
    if (FB.OVR[n]) k.push(FB.OVR[n]);
    return k.filter(x => x.length >= 3);
  };
  return list.find(n => keys(n).some(k => k === t || (k.length >= 7 && t.length >= 6 && G4.lev(k, t) <= 1))) || null;
}
Duel.ortak = {
  init(players) {
    const order = Soc.shuffle([...PAIRS.keys()]).slice(0, OO_ROUNDS);
    return { order, flip: order.map(() => Math.random() < 0.5), r: 0, sc: { [players[0]]: 0, [players[1]]: 0 },
      pend: null, res: null, skip: {}, rej: null, over: null, why: '' };
  },
  mount(ctx) {
    const { root, room, me, opp, names } = ctx;
    let S = null, ended = false, nextFor = -1, autoFor = 0, finT = 0, fitFor = -1;
    root.innerHTML = `
      <div class="dz oo">
        <div class="dz-score" id="sc"></div>
        <div class="oo-teams"><span class="oo-t" id="t1"></span><i>×</i><span class="oo-t" id="t2"></span></div>
        <p class="dz-k" id="info"></p>
        <div class="dz-judge" id="judge" hidden></div>
        <form class="dz-form" id="f" autocomplete="off"><input id="in" placeholder="iki takımda da oynamış bir futbolcu…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" enterkeyhint="send"><button class="big" type="submit" id="sb">Gönder</button></form>
        <div class="dz-acts"><button class="big ghost sm" type="button" id="pas">Bilmiyorum, pas</button></div>
        <p class="dz-msg" id="msg" aria-live="polite"></p>
      </div>`;
    const q = s => root.querySelector(s), inp = q('#in');
    inp.addEventListener('keydown', e => e.stopPropagation());
    const msg = (t, k) => { const m = q('#msg'); if (m) { m.innerHTML = t; m.className = 'dz-msg ' + (k || ''); } };
    const guard = stallGuard(ctx, q('.dz'), () => !!(S && S.state.pend && S.state.pend.by === me && !S.state.res));
    const pairOf = st => PAIRS[st.order[st.r]];

    // Rakibin cevabını onayla/reddet (ya da süresi dolunca cevap verenin cihazı kabul eder)
    const award = (st, by, name) => {
      const n = st.sc[by] + 1, p = { 'state.res': { by, name }, ['state.sc.' + by]: n, 'state.pend': null };
      if (n >= OO_TARGET) p['state.over'] = by;
      return p;
    };
    q('#f').onsubmit = e => {
      e.preventDefault();
      const t = inp.value.trim(); if (!S || !t) return;
      const st = S.state, r = st.r, hit = ooMatch(pairOf(st)[2], t);
      if (!hit && FB.norm(t).length < 3) return msg('Biraz daha yaz.', 'no');
      inp.value = '';
      room.tx(d => {
        const s = d.state;
        if (s.over || s.res || s.r !== r) return null;
        if (hit) return award(s, me, hit);
        if (s.pend) return null; // başka bir cevap zaten onayda
        return { 'state.pend': { by: me, name: titleCase(t).slice(0, 40), t: Date.now() }, 'state.rej': null };
      }).then(p => { if (!p) msg('Geç kaldın ya da bir cevap zaten onayda.', 'warn'); }).catch(() => msg('Gönderilemedi.', 'no'));
    };
    q('#pas').onclick = () => {
      const r = S && S.state.r;
      room.tx(d => {
        const s = d.state;
        if (s.over || s.res || s.r !== r || s.skip[me]) return null;
        const skip = Object.assign({}, s.skip, { [me]: true });
        return skip[opp] ? { 'state.skip': skip, 'state.res': { skip: true }, 'state.pend': null } : { 'state.skip': skip };
      }).catch(() => {});
    };
    const judge = ok => {
      const r = S.state.r;
      room.tx(d => {
        const s = d.state, p = s.pend;
        if (!p || p.by === me || s.res || s.over || s.r !== r) return null;
        return ok ? award(s, p.by, p.name) : { 'state.pend': null, 'state.rej': { by: p.by, name: p.name, r: s.r } };
      }).catch(() => {});
    };
    // Tur sonucu 2,6 sn görünür; sonraki tura iki cihaz da geçmeyi dener, ilki yazar (tur numarası kontrolüyle)
    const goNext = r => room.tx(d => {
      const s = d.state;
      if (s.over || !s.res || s.r !== r) return null;
      if (r + 1 >= s.order.length) {
        const a = s.sc[me], b = s.sc[opp];
        return { 'state.over': a === b ? 'tie' : a > b ? me : opp };
      }
      return { 'state.r': r + 1, 'state.res': null, 'state.pend': null, 'state.skip': {}, 'state.rej': null };
    }).catch(() => {});

    function render() {
      const st = S.state, [A, B] = pairOf(st), f = st.flip[st.r];
      setHTML(q('#sc'), scoreStrip(me, opp, names, S, { score: u => st.sc[u] || 0, goal: OO_TARGET + '\'e ulaşan kazanır' }));
      q('#t1').textContent = f ? B : A; q('#t2').textContent = f ? A : B;
      // Uzun takım adı harf ortasından bölünmesin: kutuya sığana kadar yazıyı küçült
      if (fitFor !== st.r) { fitFor = st.r; [q('#t1'), q('#t2')].forEach(fitText); }
      const p = st.pend, res = st.res, j = q('#judge');
      let info = 'Tur ' + (st.r + 1) + ' · ikisinde de oynamış bir futbolcu yaz';
      const lock = !!(res || p || st.over);
      inp.disabled = lock; q('#sb').disabled = lock; q('#pas').disabled = lock || !!st.skip[me];
      q('#pas').textContent = st.skip[me] ? 'Pas dedin · rakip bekleniyor' : st.skip[opp] ? 'Rakip pas dedi · sen de pas' : 'Bilmiyorum, pas';
      j.hidden = true;
      if (res) {
        const ex = pairOf(st)[2].slice(0, 6).map(Soc.esc).join(' · ');
        info = res.skip ? 'İkiniz de pas dediniz.' : (res.by === me ? 'Turu aldın!' : '@' + Soc.esc(names[opp] || 'rakip') + ' turu aldı.');
        msg(res.skip ? 'Örnek cevaplar: <b>' + ex + '</b>' : '<b>' + Soc.esc(res.name) + '</b> · ' + (res.by === me ? 'sen' : '@' + Soc.esc(names[opp] || 'rakip')) + (ex ? '<br><small>örnek cevaplar: ' + ex + '</small>' : ''), res.by === me ? 'ok' : res.skip ? '' : 'warn');
        if (nextFor !== st.r && !st.over) { nextFor = st.r; const r = st.r; setTimeout(() => { if (!ended) goNext(r); }, NEXT); }
      } else if (p && p.by === me) {
        info = 'Cevabın rakibin onayında: ' + Soc.esc(p.name);
        msg('Listede yok; rakibin onaylarsa turu alırsın. 8 sn içinde yanıt gelmezse kabul edilir.', '');
        if (autoFor !== p.t) {
          autoFor = p.t; const t = p.t, r = st.r;
          setTimeout(() => {
            if (ended) return;
            room.tx(d => { const s = d.state; return s.pend && s.pend.t === t && s.pend.by === me && !s.res && !s.over && s.r === r ? award(s, me, s.pend.name) : null; }).catch(() => {});
          }, OO_WAIT);
        }
      } else if (p) {
        info = '@' + Soc.esc(names[opp] || 'rakip') + ' bir cevap verdi';
        j.hidden = false;
        j.innerHTML = `<p><b>${Soc.esc(p.name)}</b> ikisinde de oynadı mı?</p><div class="a-btns"><button class="big" type="button" data-ok="1">Evet, doğru</button><button class="big ghost" type="button" data-ok="0">Hayır</button></div>`;
        j.querySelectorAll('button').forEach(b => b.onclick = () => judge(b.dataset.ok === '1'));
        msg('');
      } else if (st.rej && st.rej.r === st.r) {
        msg(st.rej.by === me ? 'Rakip <b>' + Soc.esc(st.rej.name) + '</b> cevabını kabul etmedi, başka bir isim dene.' : '<b>' + Soc.esc(st.rej.name) + '</b> reddedildi.', st.rej.by === me ? 'no' : '');
      } else msg('');
      q('#info').innerHTML = info;
      if (!lock && document.activeElement !== inp && matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true });
    }
    function finish() {
      if (ended) return; ended = true; guard.stop();
      const st = S.state, o = overOf(st, me);
      if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
      duelResult(ctx, { myScore: st.sc[me] || 0, oppScore: st.sc[opp] || 0, win: o.win || (!!o.why && st.over === me), tie: o.tie, why: o.why, unit: 'Doğru cevap sayısı', game: 'ortak' });
    }
    return {
      onState(d) {
        if (ended) return;
        S = d; guard.seen();
        if (d.state.over) { render(); clearTimeout(finT); finT = setTimeout(finish, d.state.res ? 1000 : 0); return; }
        render();
      },
      leave() { const p = !ended && S && !S.state.over ? leaveRoom(ctx) : null; ended = true; guard.stop(); return p; },
      stop() { ended = true; guard.stop(); clearTimeout(finT); },
    };
  },
};

/* =========================================================
   AÇIK ARTIRMA — iki ayrı cihaz: üstte rakibin bilgi şeridi (tuşsuz), ortada kart, altta SENİN konsolun.
   Teklif/pas tuşları sadece sıra sendeyken ve sadece senin konsolunda görünür.
   Kurallar tek cihazlık oyunla aynı: 20 ₺, açan her kartta değişir, 1 ₺'den açmak zorunlu, en fazla kartların yarısı;
   biri dolunca ya da parası bitince kalan kartlar kendiliğinden dağıtılır (settle).
   ========================================================= */
const AU_N = 10, AU_START = 20;
const auPow = (s, u) => s.pl[u].c.reduce((t, c) => t + FOOTBALLERS[c.f][3], 0);
function auWinner(s) {
  const [a, b] = s.P, pa = auPow(s, a), pb = auPow(s, b);
  if (pa !== pb) return pa > pb ? a : b;
  if (s.pl[a].m !== s.pl[b].m) return s.pl[a].m > s.pl[b].m ? a : b; // güç eşitse kalan parası fazla olan
  return 'tie';
}
function auGive(s, w, price, forced) {
  const f = s.deck[s.i];
  s.pl[w].m -= price; s.pl[w].c.push({ f, p: price, x: forced });
  s.log.push({ f, w, p: price, x: forced });
  s.i++; s.bid = 0; s.lead = null;
}
// Sıradaki kartı hazırla: ikisi de teklif verebiliyorsa açık artırma, veremiyorsa kartı kurala göre kendiliğinden ver.
function auSettle(s, win = auWinner) {
  for (;;) {
    const [a, b] = s.P, need = u => s.cap - s.pl[u].c.length, can = u => need(u) > 0 && s.pl[u].m >= 1;
    if (s.i >= s.N || (need(a) <= 0 && need(b) <= 0)) { s.turn = null; s.over = win(s); return s; }
    const opener = s.P[(s.s0 + s.i) % 2];
    if (can(a) && can(b)) { s.turn = opener; s.bid = 0; s.lead = null; return s; }
    let w, price;
    if (need(a) > 0 && need(b) > 0) {
      if (can(a) || can(b)) { w = can(a) ? a : b; price = 1; }           // diğeri parasız: kart 1 ₺'ye
      else { w = need(a) === need(b) ? opener : need(a) > need(b) ? a : b; price = 0; } // ikisi de parasız: bedava
    } else { w = need(a) > 0 ? a : b; price = 0; }                        // biri doldu: eksik olana bedava
    auGive(s, w, price, true);
  }
}
Duel.auction = {
  init(players) {
    const pool = [...FOOTBALLERS.keys()].filter(i => FOOTBALLERS[i][2] <= 2);
    const s = { deck: Soc.shuffle(pool).slice(0, AU_N), N: AU_N, cap: Math.ceil(AU_N / 2), i: 0, s0: Math.random() < 0.5 ? 0 : 1,
      P: players, turn: null, bid: 0, lead: null, pl: { [players[0]]: { m: AU_START, c: [] }, [players[1]]: { m: AU_START, c: [] } },
      log: [], over: null, why: '' };
    return auSettle(s);
  },
  mount(ctx) {
    const { root, room, me, opp, names } = ctx;
    let S = null, ended = false, shownI = -1, spinT = 0, spinning = false, finT = 0;
    const on = () => '@' + (names[opp] || 'rakip');
    root.innerHTML = `
      <div class="dz au">
        <div class="a-p au-opp" id="op"></div>
        <div class="au-mid">
          <div class="cardwrap"><div class="card blur" id="card">
            <div class="ct"><span id="cno"></span><span class="nat" id="cnat"></span></div>
            <div class="cn"><div class="gn" id="cg" lang="en"></div><div class="s" id="cs" lang="en"></div></div>
            <div class="cf" id="cfoot">Kim bu futbolcu?</div>
          </div></div>
          <p class="a-info" id="info"></p>
        </div>
        <div class="a-p au-me" id="mp"></div>
      </div>`;
    const q = s => root.querySelector(s), card = q('#card');
    const guard = stallGuard(ctx, q('.dz'), () => !!(S && !S.state.over && S.state.turn === opp));
    function setCard(e) {
      const parts = e[0].split(' ');
      q('#cg').textContent = parts.length > 1 ? parts[0] : '';
      q('#cs').textContent = parts.length > 1 ? parts.slice(1).join(' ') : e[0];
      q('#cnat').textContent = e[1];
      const w = card.clientWidth || 300, len = Math.max(q('#cs').textContent.length, 4);
      q('#cs').style.fontSize = Math.min(w * 0.2, (w * 0.86) / (len * 0.7)) + 'px';
    }
    // Yeni kart: 1,2 sn bulanık isimler döner, sonra gerçek kart açılır; bu sırada tuşlar kapalı
    function spin(st) {
      clearTimeout(spinT); spinning = true;
      card.classList.add('blur'); card.classList.remove('pop');
      q('#cno').textContent = '№ ' + String(st.i + 1).padStart(2, '0');
      q('#cfoot').textContent = 'Kim bu futbolcu?';
      const until = Date.now() + 800;
      (function t() {
        if (ended) return;
        if (Date.now() >= until) { reveal(); return; }
        setCard(FOOTBALLERS[Soc.shuffle(S.state.deck)[0]] || FOOTBALLERS[0]);
        spinT = setTimeout(t, 90 + Math.random() * 80);
      })();
    }
    function reveal() {
      spinning = false;
      const st = S.state;
      if (st.i < st.N) { setCard(FOOTBALLERS[st.deck[st.i]]); card.classList.remove('blur'); void card.offsetWidth; card.classList.add('pop'); q('#cfoot').textContent = 'Açık artırma'; }
      render();
    }
    const act = (kind, inc) => room.tx(d => {
      const s = clone(d.state);
      if (s.over || s.turn !== me) return null;               // sıra sende değilse sunucu da kabul etmez
      if (kind === 'open') { if (s.bid) return null; s.bid = 1; s.lead = me; s.turn = opp; }
      else if (kind === 'raise') { if (!s.bid || s.pl[me].m < s.bid + inc) return null; s.bid += inc; s.lead = me; s.turn = opp; }
      else if (kind === 'pass') { if (!s.bid) return null; auGive(s, s.lead, s.bid, false); auSettle(s); }
      return { state: s };
    }).then(p => { if (!p && !ended) render(); }).catch(() => { if (!ended) render(); });
    const chips = c => c.length ? c.map(x => `<span>${Soc.esc(FOOTBALLERS[x.f][0])}</span>`).join('') : '<em>Henüz kart yok</em>';
    function render() {
      const st = S.state, mine = st.turn === me && !spinning && !st.over, theirs = st.turn === opp && !st.over;
      const panel = (u, isMe) => `
        <div class="tags">${st.lead === u && st.bid ? '<i class="hi">Önde</i>' : ''}${st.turn === u && !st.over ? `<i class="go">${isMe ? 'Sıra sende' : 'Sırası'}</i>` : ''}</div>
        <div class="nm">${avx(u, names[u])}${isMe ? 'Sen' : Soc.esc(on())}</div>
        <div class="au-row"><div class="mo">${st.pl[u].m}<small>₺</small></div><div class="kc">${st.pl[u].c.length} / ${st.cap} kart</div></div>
        <div class="cs">${chips(st.pl[u].c)}</div>`;
      const op = q('#op'), mp = q('#mp');
      op.className = 'a-p au-opp' + (theirs ? ' turn' : st.over ? '' : ' wait');
      op.innerHTML = panel(opp, false);
      mp.className = 'a-p au-me' + (st.turn === me && !st.over ? ' turn' : st.over ? '' : ' wait');
      mp.innerHTML = panel(me, true) + '<div class="pb" id="pb"></div>';
      if (window.FE) { FE.paint(op); FE.paint(mp); }
      const pb = q('#pb');
      // basınca tüm tuşlar hemen kilitlenir (sunucu yanıtı gelene kadar çift basış olmasın)
      const add = (txt, cls, fn, dis) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.disabled = !!dis; b.onclick = () => { pb.querySelectorAll('button').forEach(x => x.disabled = true); fn(); }; pb.append(b); };
      // Tuşlar SADECE sıra sendeyken: rakibin adına basılacak bir şey yok
      if (mine) {
        if (!st.bid) add('1 ₺\'den aç', 'big', () => act('open'));
        else { [1, 2, 5].forEach(inc => add('+' + inc, 'rb', () => act('raise', inc), st.pl[me].m < st.bid + inc)); add('Pas', 'rb pas', () => act('pass')); }
      } else {
        const w = document.createElement('p'); w.className = 'pb-wait';
        w.textContent = st.over ? '' : spinning ? 'kart açılıyor…' : on() + ' düşünüyor…';
        pb.append(w);
      }
      const last = st.log[st.log.length - 1];
      const lastTxt = last ? '<b>' + Soc.esc(FOOTBALLERS[last.f][0]) + '</b> → ' + (last.w === me ? 'sana' : Soc.esc(on())) + ' · ' + last.p + ' ₺' + (last.x ? ' (kendiliğinden)' : '') : '';
      q('#info').innerHTML = spinning ? (lastTxt || 'ilk kart açılıyor…')
        : st.over ? 'Açık artırma bitti'
        : (st.bid ? 'Teklif <b>' + st.bid + ' ₺</b> · ' + (st.lead === me ? 'sen öndesin' : Soc.esc(on()) + ' önde') : (st.turn === me ? 'sen açıyorsun · 1 ₺\'den başlamak zorunda' : Soc.esc(on()) + ' açıyor'))
          + (lastTxt ? '<br><small>Son: ' + lastTxt + '</small>' : '');
    }
    function finish() {
      if (ended) return; ended = true; guard.stop(); clearTimeout(spinT);
      const st = S.state, o = overOf(st, me), pm = auPow(st, me), po = auPow(st, opp);
      if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
      duelResult(ctx, { myScore: pm, oppScore: po, win: o.win, tie: o.tie, why: o.why,
        unit: 'Takım gücü · kalan para: sen ' + st.pl[me].m + ' ₺, rakip ' + st.pl[opp].m + ' ₺', game: 'auction' });
      const list = u => st.pl[u].c.slice().sort((x, y) => FOOTBALLERS[y.f][3] - FOOTBALLERS[x.f][3])
        .map(c => `<div><span>${Soc.esc(FOOTBALLERS[c.f][0])}</span><b>${FOOTBALLERS[c.f][3]}</b><i>${c.p} ₺</i></div>`).join('') || '<em class="sub">kart yok</em>';
      root.querySelector('.rm-res .a-btns')?.insertAdjacentHTML('afterend',
        `<div class="au-squads"><div><p class="geo-k">Senin kadron</p><div class="lst">${list(me)}</div></div><div><p class="geo-k">${Soc.esc(on())}</p><div class="lst">${list(opp)}</div></div></div>`);
    }
    return {
      onState(d) {
        if (ended) return;
        S = d; guard.seen();
        const st = d.state;
        if (st.over) { clearTimeout(finT); finT = setTimeout(finish, spinning ? 1300 : 700); render(); return; }
        if (st.i !== shownI) { shownI = st.i; spin(st); }
        render();
      },
      leave() { const p = !ended && S && !S.state.over ? leaveRoom(ctx) : null; ended = true; guard.stop(); clearTimeout(spinT); return p; },
      stop() { ended = true; guard.stop(); clearTimeout(spinT); clearTimeout(finT); },
    };
  },
};

/* =========================================================
   GİZLİ FUTBOLCU — tek cihazlık kurallar: sıran gelince ipucu aç (sıra geçer) ya da tahmin et;
   yanlış tahmin hakkını yakar (turda 2 hak). Ne kadar az ipucuyla bilirsen o kadar puan (5→1). 8 tur.
   İpuçları odayı kuran cihazda bir kez üretilir, iki taraf da aynılarını görür.
   ========================================================= */
const GZ_N = 8;
Duel.gizli = {
  init(players) {
    const pool = [...FB.all.keys()].filter(i => FB.all[i].tier <= 2);
    const deck = Soc.shuffle(pool).slice(0, GZ_N), s0 = Math.random() < 0.5 ? 0 : 1;
    return { deck, lads: deck.map(i => G4.ladder(FB.all[i]).join('\n')), N: GZ_N, i: 0, s0, P: players, turn: players[s0], shown: 1,
      lives: { [players[0]]: G4.LIVES, [players[1]]: G4.LIVES }, sc: { [players[0]]: 0, [players[1]]: 0 }, res: null, wrong: null, over: null, why: '' };
  },
  mount(ctx) {
    const { root, room, me, opp, names } = ctx;
    let S = null, ended = false, nextFor = -1, lastShown = 0, finT = 0;
    const on = () => '@' + (names[opp] || 'rakip');
    root.innerHTML = `
      <div class="dz gz">
        <div class="dz-score" id="sc"></div>
        <div class="q-doc">
          <div class="q-tag"><span id="tag"></span><span id="turnl"></span></div>
          <div class="q-lines" id="lines"></div>
          <div class="q-worth" id="worth"></div>
          <div class="gz-ctl" id="ctl">
            <form class="q-form" id="f" autocomplete="off"><input id="in" placeholder="Futbolcunun adı" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" enterkeyhint="send"><button type="submit" class="big">Tahmin et</button></form>
            <div class="q-acts"><button class="big ghost" id="hint" type="button">İpucu aç</button></div>
          </div>
          <p class="pb-wait" id="wait" hidden></p>
          <div class="q-msg" id="msg"></div>
        </div>
      </div>`;
    const q = s => root.querySelector(s), inp = q('#in');
    inp.addEventListener('keydown', e => e.stopPropagation());
    const guard = stallGuard(ctx, q('.dz'), () => !!(S && !S.state.over && !S.state.res && S.state.turn === opp));
    const flash = cls => { inp.classList.remove('bad', 'good'); void inp.offsetWidth; inp.classList.add(cls); };
    q('#hint').onclick = () => room.tx(d => {
      const s = d.state;
      if (s.over || s.res || s.turn !== me || s.shown >= G4.MAXC) return null;
      return { 'state.shown': s.shown + 1, 'state.turn': s.lives[opp] > 0 ? opp : me, 'state.wrong': null };
    }).catch(() => {});
    q('#f').onsubmit = e => {
      e.preventDefault();
      const t = inp.value.trim(); if (!t || !S) return;
      const i = S.state.i, ok = G4.accepts(FB.all[S.state.deck[i]], t);
      flash(ok ? 'good' : 'bad'); inp.value = '';
      room.tx(d => {
        const s = d.state;
        if (s.over || s.res || s.turn !== me || s.i !== i) return null;
        if (ok) { const pts = Math.max(1, G4.MAXC + 1 - s.shown); return { 'state.res': { who: me, pts }, ['state.sc.' + me]: s.sc[me] + pts, 'state.wrong': null }; }
        const left = s.lives[me] - 1, p = { ['state.lives.' + me]: left, 'state.wrong': { by: me, t: t.slice(0, 40) } };
        if (left <= 0 && s.lives[opp] <= 0) p['state.res'] = { who: null, pts: 0 };
        else p['state.turn'] = s.lives[opp] > 0 ? opp : me;
        return p;
      }).catch(() => {});
    };
    const goNext = i => room.tx(d => {
      const s = d.state;
      if (s.over || !s.res || s.i !== i) return null;
      if (i + 1 >= s.N) { const a = s.sc[me], b = s.sc[opp]; return { 'state.over': a === b ? 'tie' : a > b ? me : opp }; }
      return { 'state.i': i + 1, 'state.turn': s.P[(s.s0 + i + 1) % 2], 'state.shown': 1, 'state.res': null, 'state.wrong': null,
        ['state.lives.' + s.P[0]]: G4.LIVES, ['state.lives.' + s.P[1]]: G4.LIVES };
    }).catch(() => {});
    function render() {
      const st = S.state, f = FB.all[st.deck[st.i]], lad = st.lads[st.i].split('\n'), res = st.res, mine = !res && !st.over && st.turn === me;
      const dots = u => Array.from({ length: G4.LIVES }, (_, j) => `<i class="d${j < st.lives[u] ? '' : ' off'}"></i>`).join('');
      setHTML(q('#sc'), scoreStrip(me, opp, names, S, { score: u => st.sc[u] || 0, extra: dots, turn: res || st.over ? null : st.turn, goal: 'tur ' + (st.i + 1) + ' / ' + st.N }));
      q('#tag').textContent = 'DOSYA Nº ' + String(st.i + 1).padStart(2, '0');
      q('#turnl').textContent = res ? '' : mine ? 'sıra sende' : 'sıra ' + on() + '\'de';
      const all = res && res.who === null;
      q('#lines').innerHTML = Array.from({ length: G4.MAXC }, (_, j) => {
        const vis = j < st.shown || all;
        return `<div class="q-l${vis ? '' : ' off'}${vis && j >= lastShown && lastShown ? ' new' : ''}"><b>${String(j + 1).padStart(2, '0')}</b><span>${vis ? Soc.esc(lad[j] || '—') : 'kapalı'}</span></div>`;
      }).join('');
      lastShown = st.shown;
      q('#worth').textContent = res ? '' : 'şimdi bilen +' + Math.max(1, G4.MAXC + 1 - st.shown) + ' puan alır';
      // Tahmin ve ipucu tuşları SADECE sırası gelenin ekranında
      q('#ctl').hidden = !mine;
      q('#hint').disabled = st.shown >= G4.MAXC; q('#hint').textContent = st.shown >= G4.MAXC ? 'İpucu kalmadı' : 'İpucu aç';
      const w = q('#wait'); w.hidden = mine || !!res || !!st.over;
      w.textContent = st.lives[opp] > 0 ? on() + ' düşünüyor…' : '';
      const m = q('#msg');
      if (res) {
        m.className = 'q-msg ' + (res.who === me ? 'ok' : res.who ? 'no' : 'no');
        m.innerHTML = res.who ? '<b>' + Soc.esc(f.name) + '</b> · ' + (res.who === me ? 'sen' : Soc.esc(on())) + ' +' + res.pts : 'Kimse bilemedi: <b>' + Soc.esc(f.name) + '</b>';
        if (nextFor !== st.i && !st.over) { nextFor = st.i; const i = st.i; setTimeout(() => { if (!ended) goNext(i); }, NEXT); }
      } else if (st.wrong) {
        m.className = 'q-msg no';
        m.innerHTML = (st.wrong.by === me ? 'Yanlış: ' : Soc.esc(on()) + ' yanlış dedi: ') + '<b>' + Soc.esc(st.wrong.t) + '</b>';
      } else { m.className = 'q-msg'; m.textContent = ''; }
      if (mine && document.activeElement !== inp && matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true });
    }
    function finish() {
      if (ended) return; ended = true; guard.stop();
      const st = S.state, o = overOf(st, me);
      if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
      duelResult(ctx, { myScore: st.sc[me] || 0, oppScore: st.sc[opp] || 0, win: o.win, tie: o.tie, why: o.why, unit: 'Puan (az ipucuyla bilen çok alır)', game: 'gizli' });
    }
    return {
      onState(d) {
        if (ended) return;
        S = d; guard.seen();
        render();
        if (d.state.over) { clearTimeout(finT); finT = setTimeout(finish, d.state.res ? 1000 : 0); }
      },
      leave() { const p = !ended && S && !S.state.over ? leaveRoom(ctx) : null; ended = true; guard.stop(); return p; },
      stop() { ended = true; guard.stop(); clearTimeout(finT); },
    };
  },
};
