(function (G) {
  const MP = G.MP, Q = G.YAKIN, REV = 6500, KEY = 'fe.yakin.son', N = 6;
  const yaz = (n, q) => (q && q.y ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '.'));

  const depo = {
    al() { try { const l = JSON.parse(G.localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
    koy(l) { try { G.localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} },
  };
  function siklar(q, rnd) {
    const c = q.c, yuz = /yüzde/.test(q.b + q.s), top = q.y ? 2025 : yuz ? 99 : Infinity, dip = /sıfırın altında/.test(q.s) ? 20 : 1, hane = String(c).length, z = 10 ** Math.max(0, Math.min(hane - 2, String(c).match(/0*$/)[0].length));
    const adim = q.y ? (c >= 1900 ? 3 + rnd() * 9 : c >= 1500 ? 8 + rnd() * 25 : 20 + rnd() * 60) : yuz ? 4 + rnd() * 7 : 0, g = 1.14 + rnd() * .3, oy = () => .75 + rnd() * .5;
    const l = [c], alt = Math.floor(rnd() * N);
    const asagi = () => { const p = l[0], v = Math.min(p - z, Math.round((adim ? p - adim * oy() : p / (1 + (g - 1) * oy())) / z) * z); if (v < dip) return false; l.unshift(v); return true; };
    const yukari = () => { const p = l[l.length - 1], v = Math.max(p + z, Math.round((adim ? p + adim * oy() : p * (1 + (g - 1) * oy())) / z) * z); if (v > top) return false; l.push(v); return true; };
    for (let i = 0; i < alt && asagi(); i++);
    while (l.length < N && yukari());
    while (l.length < N && asagi());
    return l;
  }
  function sec(st, ctx) {
    const room = ctx.room, son = room.yakinSon || (room.local ? depo.al() : []);
    const bos = Q.map((_, i) => i).filter(i => !son.includes(i) && !st.used.includes(i));
    const konu = bos.filter(i => !st.used.length || Q[i].k !== Q[st.used[st.used.length - 1]].k);
    const i = MP.pickOne(konu.length ? konu : bos, ctx.rnd), l = siklar(Q[i], ctx.rnd), sik = {};
    room.yakinSon = son.concat(i).slice(-Math.floor(Q.length * .6)); if (room.local) depo.koy(room.yakinSon);
    st.used.push(i);
    ctx.players.forEach((p, k) => { const ilk = k && sik[ctx.players[0].id]; let d, t = 0; do d = MP.shuffle(l, ctx.rnd); while (ilk && d.some((v, j) => v === ilk[j]) && ++t < 60); sik[p.id] = d; });
    Object.assign(st, { q: i, sik, ans: {}, fark: {}, al: {}, best: [], stage: 'play', deadline: ctx.now + ctx.cfg.time * 1000 });
  }
  function reveal(st, ctx) {
    const c = Q[st.q].c;
    ctx.players.forEach(p => { if (st.ans[p.id] != null) st.fark[p.id] = Math.abs(st.ans[p.id] - c); else st.stats[p.id].time++; });
    const l = Object.values(st.fark), min = Math.min(...l);
    st.best = Object.keys(st.fark).filter(id => st.fark[id] === min);
    st.best.forEach(id => { st.al[id] = min ? 1 : 2; MP.addScore(ctx, id, st.al[id]); st.stats[id].ok++; if (!min) st.stats[id].tam++; });
    st.stage = 'rev'; st.deadline = ctx.now + REV;
  }

  MP.yakin = { yaz, siklar, N };
  MP.def({
    id: 'yakin', title: 'Kim Daha Yakın', min: 2, max: 2, teams: 'off',
    settings: { rounds: { def: 10, opts: [5, 7, 10, 15] }, time: { def: 20, opts: [10, 15, 20, 30] } },
    rules: cfg => [
      'Cevabı <b>sayı</b> olan bir soru ve altı şık gelir. Birine bas, seçimin kilitlenir.',
      'Bastığın şık <b>hiçbir yerde görünmez</b> ve şıklar ikinizde farklı sırada durur. Kopya yok.',
      `Tam cevabı bulan <b>2 puan</b> alır. Kimse bulamazsa <b>daha yakın olan 1 puan</b> alır, eşitse ikiniz de alırsınız. ${cfg.rounds} tur, her biri ${cfg.time} saniye.`,
    ],
    init(ctx) {
      const st = { round: 1, n: ctx.cfg.rounds, used: [], stats: {}, ev: null };
      ctx.players.forEach(p => { st.stats[p.id] = Object.assign(MP.stat0(), { tam: 0 }); });
      sec(st, ctx); return st;
    },
    act(st, ctx, pid, a) {
      if (a.t !== 'sec' || !st.stats[pid]) return { err: 'geçersiz' };
      if (st.stage !== 'play') return { err: 'Tur bitti' };
      if (st.ans[pid] != null) return { err: 'Seçimini yaptın' };
      if (!st.sik[pid].includes(a.v)) return { err: 'geçersiz' };
      st.ans[pid] = a.v;
      if (ctx.players.every(p => st.ans[p.id] != null)) reveal(st, ctx);
      return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'play') return reveal(st, ctx);
      if (st.round >= st.n) { st.over = true; st.deadline = 0; return; }
      st.round++; sec(st, ctx);
    },
    view(st) {
      const { k, s, b, y, c } = Q[st.q];
      const v = { round: st.round, n: st.n, stage: st.stage, deadline: st.deadline, q: { k, s, b, y }, sik: st.sik, done: Object.keys(st.ans) };
      if (st.stage === 'rev') Object.assign(v, { sol: c, ans: st.ans, fark: st.fark, best: st.best, al: st.al });
      return v;
    },
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = x.tam ? `${x.tam} tam isabet` : 'Tam isabet yok'; }); return r; },
  });

  const EN = G.DIL && G.DIL.en, OLCU = { km: [.621371, 'miles'], metre: [3.28084, 'feet'], 'km²': [.386102, 'square miles'], 'milyon km²': [.386102, 'million square miles'], 'milyon km': [.621371, 'million miles'], '°C': [1.8, '°F', 32], 'km/saat': [.621371, 'mph'], cm: [.393701, 'inches'], mm: [.0393701, 'inches'], litre: [.264172, 'gallons'], gram: [.00220462, 'pounds'] };
  const OZEL = [[/kara mili/, 3.28154, 'feet'], [/Maraton/, .000621371, 'miles'], [/Davut|çember|file kaç|Masa tenisi/, .0328084, 'feet'], [/sıfırın altında/, 1.8, '°F', -32], [/deniz suyunda/, .133526, 'ounces'], [/ons altın/, 1, 'grams']];
  const olcu = q => { if (!EN || q.y || !OLCU[q.b]) return null; const o = OZEL.find(x => x[0].test(q.s)); return o ? o.slice(1) : OLCU[q.b]; };
  const cevir = (n, q, l) => {
    const o = olcu(q); if (!o) return n;
    const v = Math.max(n * o[0] + (o[2] || 0), 0), z = l && l.length ? 10 ** Math.min(...l.map(x => String(x).match(/0*$/)[0].length)) / 10 : 1;
    return v < 1 ? +v.toFixed(2) : v < 20 ? +v.toFixed(1) : z > 1 ? Math.round(v / z) * z : Math.round(v);
  };
  const goster = (n, q, l) => { if (!EN) return yaz(n, q); const v = cevir(n, q, l); return q.y ? String(v) : v.toLocaleString('en-US'); };
  const fark = (a, c, q, l) => { if (!EN) return yaz(Math.abs(a - c)); return (+Math.abs(cevir(a, q, l) - cevir(c, q, l)).toFixed(2)).toLocaleString('en-US'); };
  const birim = q => (olcu(q) || [0, q.b])[1];
  Object.assign(MP.yakin, { cevir, goster, birim });

  if (!MP.pano) return;

  MP.ui.yakin = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'pn-yak', center: '<div class="pn-ask yk-q"><b></b><span></span></div><div class="yk-r" hidden><small>Doğru cevap</small><strong></strong><div class="yk-cz" aria-hidden="true"></div></div>' });
      let v = null;
      F.P.forEach(x => {
        x.b.innerHTML = '<div class="yk-s"></div>'; x.l = x.b.firstChild; x.no = 0; x.bekle = 0;
        x.sec = i => {
          const g = v && v.g; if (!g || g.stage !== 'play' || !x.id || g.done.includes(x.id) || x.bekle === g.round) return;
          if (F.send(x, { t: 'sec', v: g.sik[x.id][i] }) === false) return; x.bekle = g.round; paint(x);
        };
        MP.dokun(x.l, '[data-i]', b => x.sec(+b.dataset.i));
      });
      const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || !F.P[0] || e.target.closest('input,textarea,select,[contenteditable],.dlg') || !/^[1-6]$/.test(e.key)) return; e.preventDefault(); F.P[0].sec(e.key - 1); };
      if (!F.local) document.addEventListener('keydown', key);

      function paint(x) {
        const g = v.g, rev = g.stage === 'rev', kilit = !rev && (g.done.includes(x.id) || x.bekle === g.round), l = g.sik[x.id];
        x.r.classList.toggle('rev', rev); x.r.classList.toggle('done', kilit); x.r.classList.toggle('on', rev && g.best.includes(x.id));
        if (!l) { x.l.innerHTML = ''; return; }
        if (x.no !== g.round) { x.no = g.round; x.l.innerHTML = l.map((n, i) => `<button type="button" class="yk-t" data-i="${i}">${goster(n, g.q, l)}</button>`).join(''); }
        [...x.l.children].forEach((b, i) => {
          b.disabled = rev || kilit;
          b.className = 'yk-t' + (!rev ? '' : l[i] === g.sol ? ' dogru' : ' sonuk') + (rev && g.ans[x.id] === l[i] ? ' benim' : '');
        });
        if (!rev) return F.st(x, kilit ? 'Seçimin kilitlendi' : '');
        const f = g.fark[x.id], al = g.al[x.id];
        F.st(x, f == null ? 'Seçim yok' : (f ? `${fark(g.ans[x.id], g.sol, g.q, l)} ${birim(g.q)} uzakta` : 'Tam isabet!') + (al ? ' · +' + al : ''), al ? 'ok' : 'no');
      }
      function cizgi() {
        const g = v.g, ps = v.players.filter(p => !p.spec).slice(0, 2), far = Math.max(1, ...Object.values(g.fark));
        const at = n => 50 + (n - g.sol) / far * 44;
        F.$('.yk-cz').innerHTML = ps.map((p, i) => (g.ans[p.id] == null ? '' : `<i data-s="${i}" style="left:${at(g.ans[p.id]).toFixed(1)}%"></i>`)).join('') + '<i class="d" style="left:50%"></i>';
      }
      return {
        update(nv) {
          v = nv; const g = v.g, rev = g.stage === 'rev';
          F.sync(v, true, `Tur ${g.round} / ${g.n}`, g.q.k, p => (rev ? `<i class="sb-p${g.best.includes(p.id) ? '' : ' no'}">${g.ans[p.id] == null ? '–' : goster(g.ans[p.id], g.q, g.sik[p.id])}</i>` : g.done.includes(p.id) ? '<i class="sb-ok">Hazır</i>' : ''));
          F.clock.set(g.deadline, rev ? REV : v.cfg.time * 1000);
          F.$('.yk-q b').textContent = g.q.s; F.$('.yk-q span').textContent = g.q.y ? '' : `Birim: ${birim(g.q)}`; F.$('.yk-q span').hidden = rev || g.q.y;
          F.$('.yk-r').hidden = !rev;
          if (rev) { F.$('.yk-r strong').textContent = goster(g.sol, g.q, Object.values(g.sik)[0]) + (g.q.y ? '' : ' ' + birim(g.q)); cizgi(); }
          F.P.forEach(x => { if (x.id) paint(x); });
        },
        destroy() { document.removeEventListener('keydown', key); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
