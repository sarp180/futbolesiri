// Kör Sıralama: 5 isim (futbolcu ya da kulüp) tek tek gelir; herkes kendi 5 basamaklı listesine, sıralamanın geri kalanını görmeden yerleştirir.
// Konan isim taşınamaz: erken gelen bir "orta" isim sonradan gelenlere yer bırakmayabilir. Risk burada.
// Puan: doğru sıradaki ikililer (10 ikiliden her biri 100). Ölçütler sabit veri (facts.js): yaş, boy, Şampiyonlar Ligi kupası, kuruluş yılı.
// ara: aynı turdaki iki isim arasında en az bu kadar fark olur; 1903 ile 1905 gibi yazı turaya dönen ikililer gelmez.
(function (G) {
  const MP = G.MP, R = MP.R, F = G.FACTS, esc = MP.esc;
  const N = 5;
  const K = {
    yas: { t: 'Yaşa göre', top: 'en yaşlı', bot: 'en genç', pool: () => F.PEOPLE.map(p => ({ name: p.name, val: p.born })), asc: true, ara: 2, fmt: v => v + ' doğumlu' },
    boy: { t: 'Boya göre', top: 'en uzun', bot: 'en kısa', pool: () => F.BOY, ara: 3, fmt: v => v + ' cm' },
    kupa: { t: 'Şampiyonlar Ligi kupasına göre', top: 'en çok', bot: 'en az', pool: () => F.KUPA, ara: 1, fmt: v => v + ' kupa' },
    kurulus: { t: 'Kuruluş yılına göre', top: 'en eski', bot: 'en yeni', pool: () => F.KURULUS, asc: true, ara: 3, fmt: v => String(v) },
  };
  const KRIT = { karisik: 'Karışık', yas: 'Yaş', boy: 'Boy', kupa: 'Şampiyonlar Ligi kupası', kurulus: 'Kuruluş yılı' };
  const rank = (items, crit) => items.map((x, i) => i).sort((a, b) => (K[crit].asc ? items[a].val - items[b].val : items[b].val - items[a].val)); // basamak → eşya
  // doğru sıradaki ikili sayısı: iki eşyanın listedeki sırası gerçekteki sırasıyla aynıysa +1
  const pairs = (board, truth) => {
    const pos = i => board.indexOf(i), tp = i => truth.indexOf(i);
    let c = 0;
    for (let a = 0; a < N; a++) for (let b = a + 1; b < N; b++) if (pos(a) >= 0 && pos(b) >= 0 && (pos(a) < pos(b)) === (tp(a) < tp(b))) c++;
    return c;
  };
  MP.kor = { pairs, rank };

  function deal(st, ctx) {
    // Karışıkta bütün ölçütler bir kez gelmeden aynısı tekrar etmez
    st.crits = st.crits && st.crits.length < Object.keys(K).length ? st.crits : [];
    const crit = ctx.cfg.kriter === 'karisik' ? MP.pickOne(Object.keys(K).filter(k => !st.crits.includes(k)), ctx.rnd) : ctx.cfg.kriter;
    st.crits.push(crit);
    let items = [];
    const all = MP.shuffle(K[crit].pool(), ctx.rnd), fresh = all.filter(p => !st.used.includes(p.name));
    // Önce bu maçta çıkmamış isimler; yetmezse (kupa listesi kısa) çıkanlar da katılır
    for (const p of fresh.concat(all.filter(p => !fresh.includes(p)))) if (items.every(x => Math.abs(x.val - p.val) >= K[crit].ara)) { items.push(p); if (items.length === N) break; }
    items = MP.shuffle(items, ctx.rnd);
    items.forEach(p => st.used.push(p.name));
    Object.assign(st, { crit, items, k: 0, stage: 'place', boards: {}, got: {} });
    ctx.players.forEach(p => { st.boards[p.id] = Array(N).fill(null); });
    st.deadline = ctx.now + ctx.cfg.time * 1000;
  }
  const placedAll = (st, ctx) => ctx.players.every(p => st.boards[p.id].includes(st.k));
  function advance(st, ctx) {
    st.k++;
    if (st.k < N) { st.deadline = ctx.now + ctx.cfg.time * 1000; return; }
    const truth = rank(st.items, st.crit);
    ctx.players.forEach(p => { const c = pairs(st.boards[p.id], truth); st.got[p.id] = c * 100; MP.addScore(ctx, p.id, c * 100); const hit = st.boards[p.id].filter((x, i) => truth[i] === x).length; st.stats[p.id].ok += hit; st.stats[p.id].no += N - hit; });
    st.truth = truth; st.stage = 'rev'; st.deadline = ctx.now + 8000;
  }

  MP.def({
    id: 'kor', title: 'Kör Sıralama', min: 1, max: MP.MAXP, teams: 'off',
    settings: {
      kriter: { label: 'Ölçüt', opts: Object.keys(KRIT), fmt: k => KRIT[k], def: 'karisik' },
      rounds: { def: 3, opts: [1, 3, 5] }, time: { def: 15, opts: [10, 15, 20] }, reveal: { def: true },
    },
    rules: cfg => [
      `Her turda bir ölçüt (yaş, boy, Şampiyonlar Ligi kupası, kuruluş yılı) ve <b>5 isim</b>. İsimler <b>tek tek</b> gelir.`,
      `Geleni 1–5 arası boş bir basamağa koy. Koyduğun <b>taşınamaz</b>; sonra kimin geleceğini bilmiyorsun. Her yerleştirme için <b>${cfg.time} sn</b>, süre dolarsa rastgele bir boşluğa düşer.`,
      `Puan: sıralaması doğru her ikili için 100 (tur başına en fazla 1000). ${cfg.rounds} tur.` + (cfg.reveal ? ' Tur sonunda gerçek sıra ve değerler gösterilir.' : ''),
    ],
    init(ctx) {
      const st = { round: 1, n: ctx.cfg.rounds, used: [], stats: {}, ev: null };
      ctx.players.forEach(p => { st.stats[p.id] = MP.stat0(); });
      deal(st, ctx);
      return st;
    },
    act(st, ctx, pid, a) {
      if (a.t !== 'place') return { err: 'geçersiz' };
      const b = st.boards[pid];
      if (!b) return { err: 'Bu oyunda oyuncu değilsin' };
      if (st.stage !== 'place') return { err: 'Tur bitti' };
      if (b.includes(st.k)) return { err: 'Bunu yerleştirdin' };
      if (!(a.slot >= 0 && a.slot < N) || b[a.slot] != null) return { err: 'O basamak dolu' };
      b[a.slot] = st.k;
      if (placedAll(st, ctx)) advance(st, ctx);
      return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'rev') {
        if (st.round >= st.n) { st.over = true; st.deadline = 0; return; }
        st.round++; deal(st, ctx); return;
      }
      // süre doldu: yerleştirmeyenin ismi rastgele boşluğa
      ctx.players.forEach(p => {
        const b = st.boards[p.id];
        if (b.includes(st.k)) return;
        const free = b.map((x, i) => (x == null ? i : -1)).filter(i => i >= 0);
        b[MP.pickOne(free, ctx.rnd)] = st.k; st.stats[p.id].time++;
        MP.evt(st, { pid: p.id, r: R.TIME });
      });
      advance(st, ctx);
    },
    view(st, pid, ctx) {
      const rev = st.stage === 'rev', all = rev || pid === 'L';
      const boards = {};
      for (const [id, b] of Object.entries(st.boards)) boards[id] = all || id === pid ? b : b.map(x => (x == null ? null : -1)); // başkasının listesi: sadece dolu/boş
      const v = { round: st.round, n: st.n, crit: st.crit, t: K[st.crit].t, top: K[st.crit].top, bot: K[st.crit].bot, k: st.k, stage: st.stage, deadline: st.deadline,
        names: st.items.slice(0, rev ? N : st.k + 1).map(p => p.name), boards, got: rev ? st.got : {}, ev: st.ev };
      if (rev) { v.truth = st.truth; if (ctx.cfg.reveal) v.vals = st.items.map(p => K[st.crit].fmt(p.val)); }
      return v;
    },
    done: st => !!st.over,
    result: (st, ctx) => MP.ranking(ctx, st.stats),
  });

  if (!MP.whoPick) return; // sunucu: arayüz yok
  MP.ui.kor = {
    mount(el, api) {
      const local = api.role === 'local', display = api.role === 'display';
      el.innerHTML = `<div class="qz qz-kor" data-role="${api.role}">
        <div class="qz-hud"><span class="qz-no"></span><div class="mp-clock" id="kr-clock"><b>–</b></div><span class="qz-tag"></span></div>
        <div class="qz-main"><div class="qz-stage"><div class="kr-card"></div><ol class="kr-list"></ol><div class="qz-rev" hidden></div></div>
          <div class="qz-side">${local ? '<div class="qz-who"></div>' : ''}<ol class="qz-sb"></ol></div></div></div>`;
      const $ = s => el.querySelector(s), clock = MP.clock($('#kr-clock'), api.now);
      let v = null;
      const who = local ? MP.whoPick($('.qz-who'), () => paint()) : null;
      const me = () => (local ? who.cur : v.me);
      const can = pid => v.g.stage === 'place' && !!pid && v.g.boards[pid] && !v.g.boards[pid].includes(v.g.k);
      $('.kr-list').addEventListener('click', e => {
        const b = e.target.closest('[data-s]'); if (!b || b.disabled || display) return;
        const pid = me(); if (!can(pid)) return api.toast(local ? 'Önce kim yerleştiriyor seç' : 'Sıradaki ismi bekle', 'bad');
        api.send(Object.assign({ t: 'place', slot: +b.dataset.s }, local ? { as: pid } : {}));
        if (local) who.clear();
      });
      function paint() {
        const g = v.g, rev = g.stage === 'rev', P = new Map(v.players.map(p => [p.id, p]));
        $('.qz-no').textContent = `Tur ${g.round} / ${g.n}`;
        $('.qz-tag').textContent = g.t;
        clock.set(g.deadline, rev ? 8000 : v.cfg.time * 1000);
        if (who) who.set(v, can);
        const pid = rev && local ? who.cur || (v.players[0] || {}).id : me();
        const board = (pid && g.boards[pid]) || (display ? null : Array(N).fill(null));
        $('.kr-card').innerHTML = rev ? `<span class="mp-k">Tur bitti</span><b>${esc(g.t)}</b>`
          : `<span class="mp-k">${g.k + 1} / ${N}</span><b>${esc(g.names[g.k])}</b><small>${esc(g.t)}: 1 = ${esc(g.top)}, 5 = ${esc(g.bot)}</small>`;
        const ok = can(me());
        $('.kr-list').innerHTML = display && !rev ? `<li class="kr-wait">${v.players.filter(p => !p.spec).map(p => `<span class="${g.boards[p.id] && g.boards[p.id].includes(g.k) ? 'ok' : ''}">${MP.av(p.av)} ${esc(p.name)}</span>`).join('')}</li>`
          : (board || []).map((x, i) => {
            const t = rev && g.truth ? g.truth.indexOf(x) === i : null;
            return `<li><button type="button" data-s="${i}" class="kr-s ${x != null ? 'full' : ''} ${t === true ? 'hit' : t === false ? 'miss' : ''}" ${x != null || !ok ? 'disabled' : ''}>
              <i>${i + 1}</i><b>${x != null && x >= 0 ? esc(g.names[x]) : x === -1 ? 'dolu' : ok ? 'buraya koy' : '—'}</b><small>${i === 0 ? esc(g.top) : i === N - 1 ? esc(g.bot) : ''}</small></button></li>`;
          }).join('');
        const rv = $('.qz-rev'); rv.hidden = !rev;
        if (rev) rv.innerHTML = `<div class="qz-sol"><span class="mp-k">Gerçek sıra</span><ol class="kr-truth">${g.truth.map(i => `<li><b>${esc(g.names[i])}</b>${g.vals ? `<small>${esc(g.vals[i])}</small>` : ''}</li>`).join('')}</ol></div>`
          + (pid && g.got[pid] != null ? `<p class="qz-res ok">${local ? esc((P.get(pid) || {}).name) + ': ' : ''}+${g.got[pid]} puan</p>` : '');
        $('.qz-sb').innerHTML = MP.scoreboard(v, p => (rev ? `<i class="sb-p">+${g.got[p.id] || 0}</i>` : g.boards[p.id] && g.boards[p.id].includes(g.k) ? '<i class="sb-ok">✓</i>' : '<i class="sb-w">…</i>'));
      }
      return { update(nv) { v = nv; paint(); }, destroy() { clock.stop(); } };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
