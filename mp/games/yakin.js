// Kim Daha Yakın: cevabı sayı olan genel kültür sorusu, iki tahmin. Gerçek cevaba yakın olan 1 puan alır.
// Tur: tahmin (play) → sonuç (rev). Uzaklık |tahmin − cevap|; eşit uzaklıkta iki oyuncu da puan alır, cevap vermeyen alamaz.
// Gizlilik: doğru cevap ve rakibin tahmini tur bitmeden istemciye gitmez. Aynı ekranda yazılan rakamlar noktayla örtülür.
// Sorular: mp/yakin-data.js. Rakamlar oyunun kendi tuşlarıyla girilir (iki kişi aynı anda yazabilsin diye), site klavyesi gerekmez.
(function (G) {
  const MP = G.MP, Q = G.YAKIN, MAX = 9, REV = 7000, KEY = 'fe.yakin.son';
  const yaz = (n, q) => (q && q.y ? String(n) : String(n).replace(/\B(?=(\d{3})+$)/g, '.'));

  // Son çıkan sorular yeniden gelmez: oda içinde oyundan oyuna, aynı ekranda sayfa yenilense de
  const depo = {
    al() { try { const l = JSON.parse(G.localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
    koy(l) { try { G.localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} },
  };
  function sec(st, ctx) {
    const room = ctx.room, son = room.yakinSon || (room.local ? depo.al() : []);
    const bos = Q.map((_, i) => i).filter(i => !son.includes(i) && !st.used.includes(i));
    const konu = bos.filter(i => !st.used.length || Q[i].k !== Q[st.used[st.used.length - 1]].k); // art arda aynı konu gelmesin
    const i = MP.pickOne(konu.length ? konu : bos, ctx.rnd);
    room.yakinSon = son.concat(i).slice(-Math.floor(Q.length * .6)); if (room.local) depo.koy(room.yakinSon);
    st.used.push(i);
    Object.assign(st, { q: i, ans: {}, fark: {}, best: [], stage: 'play', deadline: ctx.now + ctx.cfg.time * 1000 });
  }
  function reveal(st, ctx) {
    const c = Q[st.q].c;
    ctx.players.forEach(p => { if (st.ans[p.id] != null) st.fark[p.id] = Math.abs(st.ans[p.id] - c); else st.stats[p.id].time++; });
    const l = Object.values(st.fark), min = Math.min(...l);
    st.best = Object.keys(st.fark).filter(id => st.fark[id] === min);
    st.best.forEach(id => { MP.addScore(ctx, id, 1); st.stats[id].ok++; if (!min) st.stats[id].tam++; });
    st.stage = 'rev'; st.deadline = ctx.now + REV;
  }

  MP.yakin = { yaz, MAX };
  MP.def({
    id: 'yakin', title: 'Kim Daha Yakın', min: 2, max: 2, teams: 'off',
    settings: { rounds: { def: 7, opts: [5, 7, 10] }, time: { def: 30, opts: [20, 30, 45] } },
    rules: cfg => [
      'Cevabı <b>sayı</b> olan bir soru gelir. Birimi sorunun altında yazar.',
      'İkiniz de tahminini yazıp <b>Tamam</b>\'a basar. Rakibin tahmini tur bitince görünür.',
      `Gerçek cevaba <b>daha yakın olan 1 puan</b> alır, eşitse ikiniz de alırsınız. ${cfg.rounds} tur, her biri ${cfg.time} saniye.`,
    ],
    init(ctx) {
      const st = { round: 1, n: ctx.cfg.rounds, used: [], stats: {}, ev: null };
      ctx.players.forEach(p => { st.stats[p.id] = Object.assign(MP.stat0(), { tam: 0 }); });
      sec(st, ctx); return st;
    },
    act(st, ctx, pid, a) {
      if (a.t !== 'tahmin' || !st.stats[pid]) return { err: 'geçersiz' };
      if (st.stage !== 'play') return { err: 'Tur bitti' };
      if (st.ans[pid] != null) return { err: 'Tahminini verdin' };
      if (!Number.isInteger(a.v) || a.v < 0 || a.v >= 10 ** MAX) return { err: 'geçersiz' };
      st.ans[pid] = a.v;
      if (ctx.players.every(p => st.ans[p.id] != null)) reveal(st, ctx);
      return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'play') return reveal(st, ctx);
      if (st.round >= st.n) { st.over = true; st.deadline = 0; return; }
      st.round++; sec(st, ctx);
    },
    view(st, pid) {
      const { k, s, b, y, c } = Q[st.q];
      const v = { round: st.round, n: st.n, stage: st.stage, deadline: st.deadline, q: { k, s, b, y }, done: Object.keys(st.ans), ans: {} };
      if (st.ans[pid] != null) v.ans[pid] = st.ans[pid]; // kendi tahminim: sayfa yenilense de görünür
      if (st.stage === 'rev') Object.assign(v, { sol: c, ans: st.ans, fark: st.fark, best: st.best });
      return v;
    },
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = x.tam ? `${x.tam} tam isabet` : 'Tam isabet yok'; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  const SIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5h11v14H9l-6-7zM12.5 9.5l5 5M17.5 9.5l-5 5"/></svg>';
  const GOZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
  const tus = (k, t, ad) => `<button type="button" class="yk-t" data-k="${k}"${ad ? ` aria-label="${ad}"` : ''}>${t}</button>`;

  MP.ui.yakin = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'pn-yak', center: '<div class="pn-ask yk-q"><b></b><span></span></div><div class="yk-r" hidden><small>Doğru cevap</small><strong></strong><div class="yk-cz" aria-hidden="true"></div></div>' });
      let v = null, tur = 0, sent = 0, raf = 0;
      F.P.forEach(x => {
        x.val = ''; x.son = 0; x.goz = false;
        x.b.innerHTML = `<div class="yk-v"><b></b><small></small></div><div class="yk-k">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(k => tus(k, k)).join('')}${tus('sil', SIL, 'Sil')}${tus(0, 0)}${F.local ? tus('goz', GOZ, 'Basılı tut, yazdığını gör') : ''}</div><button type="button" class="big pn-ok" data-k="ok">Tamam</button>`;
        x.v = x.b.querySelector('.yk-v b'); x.u = x.b.querySelector('.yk-v small'); x.ok = x.b.querySelector('.pn-ok');
        x.free = () => v && v.g.stage === 'play' && x.id && !v.g.done.includes(x.id);
        x.give = () => { if (x.free() && x.val) F.send(x, { t: 'tahmin', v: +x.val }); };
        x.bas = k => {
          if (!x.free()) return;
          if (k === 'ok') return x.give();
          if (k === 'goz') x.goz = true;
          else if (k === 'sil') { x.val = x.val.slice(0, -1); x.son = 0; }
          else if (x.val.length < MAX) { x.val = x.val === '0' ? k : x.val + k; x.son = performance.now(); clearTimeout(x.tm); x.tm = setTimeout(() => v && paint(x), 720); }
          paint(x);
        };
        MP.dokun(x.b, '[data-k]', b => x.bas(b.dataset.k));
        const kapat = () => { if (x.goz) { x.goz = false; paint(x); } }, g = x.b.querySelector('[data-k="goz"]');
        if (g) ['pointerup', 'pointercancel', 'pointerleave', 'blur'].forEach(t => g.addEventListener(t, kapat));
      });
      // Çevrimiçi ve telefonda tek oyuncu var: cihazın klavyesindeki rakamlar da çalışır (sohbet kutusuna yazarken karışmaz)
      const key = e => {
        if (e.ctrlKey || e.metaKey || e.altKey || !F.P[0] || e.target.closest('input,textarea,select,[contenteditable],.dlg')) return;
        const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'sil' : e.key === 'Enter' && !e.target.closest('button') ? 'ok' : '';
        if (k && F.P[0].free()) { e.preventDefault(); F.P[0].bas(k); }
      };
      if (!F.local) document.addEventListener('keydown', key);

      // Aynı ekranda rakip bakıp kopyalamasın: sadece son basılan rakam kısa süre görünür, göz tuşu basılıyken hepsi
      const ortulu = x => { const acik = performance.now() - x.son < 700 ? 1 : 0, n = x.val.length - acik; return '•'.repeat(n) + x.val.slice(n); };
      function paint(x) {
        const g = v.g, rev = g.stage === 'rev', done = g.done.includes(x.id), mine = g.ans[x.id];
        x.r.classList.toggle('rev', rev); x.r.classList.toggle('done', done && !rev); x.r.classList.toggle('on', rev && g.best.includes(x.id));
        x.v.textContent = rev ? (mine != null ? yaz(mine, g.q) : '–') : done ? (F.local ? '✓' : yaz(mine, g.q)) : !x.val ? '?' : F.local && !x.goz ? ortulu(x) : yaz(x.val, g.q);
        x.v.classList.toggle('bos', !rev && !done && !x.val); x.u.textContent = g.q.b;
        x.b.querySelectorAll('.yk-t').forEach(b => { b.disabled = rev || done; }); x.ok.disabled = rev || done || !x.val;
        if (!rev) return F.st(x, done ? 'Tahminin alındı' : '');
        const f = g.fark[x.id], w = g.best.includes(x.id);
        F.st(x, f == null ? 'Tahmin yok' : (f ? `${yaz(f)} ${g.q.b} uzakta` : 'Tam isabet!') + (w ? ' · +1' : ''), w ? 'ok' : 'no');
      }
      // Sayı çizgisi: doğru cevap ortada yeşil, tahminler oyuncu renginde; hangisinin yakın olduğu bir bakışta görünür
      function cizgi() {
        const g = v.g, ps = v.players.filter(p => !p.spec).slice(0, 2), far = Math.max(1, ...Object.values(g.fark));
        const at = n => 50 + (n - g.sol) / far * 44;
        F.$('.yk-cz').innerHTML = ps.map((p, i) => (g.ans[p.id] == null ? '' : `<i data-s="${i}" style="left:${at(g.ans[p.id]).toFixed(1)}%"></i>`)).join('') + '<i class="d" style="left:50%"></i>';
      }
      // Süre bitmeden az önce, yazılmış ama onaylanmamış tahmin kendiliğinden gönderilir
      const loop = () => { raf = requestAnimationFrame(loop); if (v && v.g.stage === 'play' && v.g.deadline - api.now() < 350 && sent !== v.g.round) { sent = v.g.round; F.P.forEach(x => x.give()); } };
      loop();
      return {
        update(nv) {
          v = nv; const g = v.g, rev = g.stage === 'rev';
          if (tur !== g.round) { tur = g.round; F.P.forEach(x => { x.val = ''; x.son = 0; x.goz = false; }); }
          F.sync(v, true, `Tur ${g.round} / ${g.n}`, g.q.k, p => (rev ? `<i class="sb-p${g.best.includes(p.id) ? '' : ' no'}">${g.ans[p.id] == null ? '–' : yaz(g.ans[p.id], g.q)}</i>` : g.done.includes(p.id) ? '<i class="sb-ok">Hazır</i>' : ''));
          F.clock.set(g.deadline, rev ? REV : v.cfg.time * 1000);
          F.$('.yk-q b').textContent = g.q.s; F.$('.yk-q span').textContent = `Birim: ${g.q.b}`; F.$('.yk-q span').hidden = rev;
          F.$('.yk-r').hidden = !rev;
          if (rev) { F.$('.yk-r strong').textContent = yaz(g.sol, g.q) + (g.q.y ? '' : ' ' + g.q.b); cizgi(); }
          F.P.forEach(x => { if (x.id) paint(x); });
        },
        destroy() { cancelAnimationFrame(raf); F.P.forEach(x => clearTimeout(x.tm)); document.removeEventListener('keydown', key); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
