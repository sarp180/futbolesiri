// Kim Daha Yakın: cevabı sayı olan genel kültür sorusu, altı şık. Tam cevabı bulan 2 puan, bulamayanlardan gerçeğe yakın olan 1 puan alır.
// Tur: seçim (play) → sonuç (rev). Uzaklık |seçilen − cevap|; eşit uzaklıkta iki oyuncu da puan alır, cevap vermeyen alamaz.
// Kopya önlemi: şıklar iki oyuncuda farklı sırada durur; basılan şık hiçbir ekranda işaretlenmez, bütün şıklar birden kapanır.
// Gizlilik: doğru cevap ve seçimler (kendi seçimin de) tur bitmeden istemciye gitmez.
// Sorular: mp/yakin-data.js; yanlış şıklar siklar() ile her seferinde yeniden üretilir.
(function (G) {
  const MP = G.MP, Q = G.YAKIN, REV = 6500, KEY = 'fe.yakin.son', N = 6;
  const yaz = (n, q) => (q && q.y ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '.'));

  // Son çıkan sorular yeniden gelmez: oda içinde oyundan oyuna, aynı ekranda sayfa yenilense de
  const depo = {
    al() { try { const l = JSON.parse(G.localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
    koy(l) { try { G.localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} },
  };
  // Altı farklı şık, küçükten büyüğe; doğru cevap rastgele bir sırada durur. Yuvarlaklık doğru cevapla aynıdır (6.650 → 5.380, 8.020 gibi): son haneye bakıp anlaşılmasın.
  function siklar(q, rnd) {
    const c = q.c, yuz = /yüzde/.test(q.b + q.s), top = q.y ? 2025 : yuz ? 99 : Infinity, hane = String(c).length, z = 10 ** Math.max(0, Math.min(hane - 2, String(c).match(/0*$/)[0].length));
    const adim = q.y ? (c >= 1900 ? 3 + rnd() * 9 : c >= 1500 ? 8 + rnd() * 25 : 20 + rnd() * 60) : yuz ? 4 + rnd() * 7 : 0, g = 1.14 + rnd() * .3, oy = () => .75 + rnd() * .5;
    const l = [c], alt = Math.floor(rnd() * N);
    const asagi = () => { const p = l[0], v = Math.min(p - z, Math.round((adim ? p - adim * oy() : p / (1 + (g - 1) * oy())) / z) * z); if (v < 1) return false; l.unshift(v); return true; };
    const yukari = () => { const p = l[l.length - 1], v = Math.max(p + z, Math.round((adim ? p + adim * oy() : p * (1 + (g - 1) * oy())) / z) * z); if (v > top) return false; l.push(v); return true; };
    for (let i = 0; i < alt && asagi(); i++);
    while (l.length < N && yukari());
    while (l.length < N && asagi());
    return l;
  }
  function sec(st, ctx) {
    const room = ctx.room, son = room.yakinSon || (room.local ? depo.al() : []);
    const bos = Q.map((_, i) => i).filter(i => !son.includes(i) && !st.used.includes(i));
    const konu = bos.filter(i => !st.used.length || Q[i].k !== Q[st.used[st.used.length - 1]].k); // art arda aynı konu gelmesin
    const i = MP.pickOne(konu.length ? konu : bos, ctx.rnd), l = siklar(Q[i], ctx.rnd), sik = {};
    room.yakinSon = son.concat(i).slice(-Math.floor(Q.length * .6)); if (room.local) depo.koy(room.yakinSon);
    st.used.push(i);
    // her oyuncunun sırası başka: iki kişide aynı yerde duran şık olmasın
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

  if (!MP.pano) return; // sunucu: arayüz yok

  MP.ui.yakin = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'pn-yak', center: '<div class="pn-ask yk-q"><b></b><span></span></div><div class="yk-r" hidden><small>Doğru cevap</small><strong></strong><div class="yk-cz" aria-hidden="true"></div></div>' });
      let v = null;
      F.P.forEach(x => {
        x.b.innerHTML = '<div class="yk-s"></div>'; x.l = x.b.firstChild; x.no = 0; x.bekle = 0;
        x.sec = i => {
          const g = v && v.g; if (!g || g.stage !== 'play' || !x.id || g.done.includes(x.id) || x.bekle === g.round) return;
          if (F.send(x, { t: 'sec', v: g.sik[x.id][i] }) === false) return; x.bekle = g.round; paint(x); // bütün şıklar aynı anda kapanır: hangisine basıldığı belli olmaz
        };
        MP.dokun(x.l, '[data-i]', b => x.sec(+b.dataset.i));
      });
      // Çevrimiçi ve telefonda tek oyuncu var: klavyedeki 1–6 da çalışır (sohbet kutusuna yazarken karışmaz)
      const key = e => { if (e.ctrlKey || e.metaKey || e.altKey || !F.P[0] || e.target.closest('input,textarea,select,[contenteditable],.dlg') || !/^[1-6]$/.test(e.key)) return; e.preventDefault(); F.P[0].sec(e.key - 1); };
      if (!F.local) document.addEventListener('keydown', key);

      function paint(x) {
        const g = v.g, rev = g.stage === 'rev', kilit = !rev && (g.done.includes(x.id) || x.bekle === g.round), l = g.sik[x.id];
        x.r.classList.toggle('rev', rev); x.r.classList.toggle('done', kilit); x.r.classList.toggle('on', rev && g.best.includes(x.id));
        if (!l) { x.l.innerHTML = ''; return; }
        if (x.no !== g.round) { x.no = g.round; x.l.innerHTML = l.map((n, i) => `<button type="button" class="yk-t" data-i="${i}">${yaz(n, g.q)}</button>`).join(''); }
        [...x.l.children].forEach((b, i) => {
          b.disabled = rev || kilit;
          b.className = 'yk-t' + (!rev ? '' : l[i] === g.sol ? ' dogru' : ' sonuk') + (rev && g.ans[x.id] === l[i] ? ' benim' : '');
        });
        if (!rev) return F.st(x, kilit ? 'Seçimin kilitlendi' : '');
        const f = g.fark[x.id], al = g.al[x.id];
        F.st(x, f == null ? 'Seçim yok' : (f ? `${yaz(f)} ${g.q.b} uzakta` : 'Tam isabet!') + (al ? ' · +' + al : ''), al ? 'ok' : 'no');
      }
      // Sayı çizgisi: doğru cevap ortada yeşil, seçimler oyuncu renginde; hangisinin yakın olduğu bir bakışta görünür
      function cizgi() {
        const g = v.g, ps = v.players.filter(p => !p.spec).slice(0, 2), far = Math.max(1, ...Object.values(g.fark));
        const at = n => 50 + (n - g.sol) / far * 44;
        F.$('.yk-cz').innerHTML = ps.map((p, i) => (g.ans[p.id] == null ? '' : `<i data-s="${i}" style="left:${at(g.ans[p.id]).toFixed(1)}%"></i>`)).join('') + '<i class="d" style="left:50%"></i>';
      }
      return {
        update(nv) {
          v = nv; const g = v.g, rev = g.stage === 'rev';
          F.sync(v, true, `Tur ${g.round} / ${g.n}`, g.q.k, p => (rev ? `<i class="sb-p${g.best.includes(p.id) ? '' : ' no'}">${g.ans[p.id] == null ? '–' : yaz(g.ans[p.id], g.q)}</i>` : g.done.includes(p.id) ? '<i class="sb-ok">Hazır</i>' : ''));
          F.clock.set(g.deadline, rev ? REV : v.cfg.time * 1000);
          F.$('.yk-q b').textContent = g.q.s; F.$('.yk-q span').textContent = g.q.y ? '' : `Birim: ${g.q.b}`; F.$('.yk-q span').hidden = rev || g.q.y;
          F.$('.yk-r').hidden = !rev;
          if (rev) { F.$('.yk-r strong').textContent = yaz(g.sol, g.q) + (g.q.y ? '' : ' ' + g.q.b); cizgi(); }
          F.P.forEach(x => { if (x.id) paint(x); });
        },
        destroy() { document.removeEventListener('keydown', key); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
