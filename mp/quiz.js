// Soru turlu oyunların ortak motoru (Bilgi Arenası, Emoji Futbolcu, X mi Y mi, Takımını Bul, Futbol Haritası).
// Oyun sadece soruyu üretir (pick) ve cevabı denetler (check); süre, puan, seri, kilit, tur sonu ve sonuç burada.
// Cevap biçimleri (spec.mode):
//   all   — herkes bir kez cevaplar; doğru + hızlı = çok puan. Herkes cevaplayınca ya da süre dolunca tur biter.
//   first — herkes deneyebilir, yanlış yapan o soruda kilitlenir; ilk doğru turu bitirir.
//   clue  — ipuçları süre boyunca tek tek açılır; yanlış yapan bir sonraki ipucuna kadar kilitli; az ipucuyla bilen çok puan alır.
// Puan odadaki oyuncu skoruna (room.players[].score) yazılır; bütün oyunlarda skor tablosu aynı yerden gelir.
// Gizlilik: doğru cevap (sol) ve başkalarının cevabı tur bitmeden istemciye gitmez; ayar kapalıysa cevap hiç gitmez.
(function (G) {
  const MP = G.MP, R = MP.R;
  const REV = 5000; // tur sonu ekranı

  MP.shuffle = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  MP.pickOne = (a, rnd) => (a.length ? a[Math.floor(rnd() * a.length)] : null);
  MP.addScore = (ctx, pid, pts) => { const p = ctx.room && ctx.room.find(pid); if (p) p.score += pts; };
  // bütün yeni oyunlarda aynı sonuç: puana göre sıra, kişi başı doğru / yanlış / süre
  MP.ranking = (ctx, stats) => {
    const rows = ctx.players.map(p => Object.assign({ id: p.id, pts: (ctx.room.find(p.id) || {}).score || 0 }, stats[p.id] || {})).sort((a, b) => b.pts - a.pts);
    const tie = rows.length > 1 && rows[0].pts === rows[1].pts;
    return { winner: tie ? 'tie' : rows[0] ? rows[0].id : 'tie', rows };
  };
  MP.stat0 = () => ({ ok: 0, no: 0, time: 0 });
  MP.tally = (st, pid, r) => { const s = st.stats[pid] || (st.stats[pid] = MP.stat0()); s[r === R.OK ? 'ok' : r === R.TIME ? 'time' : 'no']++; };
  MP.evt = (st, o) => { st.ev = Object.assign({ id: (st.ev ? st.ev.id : 0) + 1 }, o); };

  MP.quiz = spec => {
    function ask(st, ctx) {
      const q = spec.pick(ctx, st);
      Object.assign(st, { q, stage: 'q', ans: {}, lock: {}, win: null, last: false });
      st.end = ctx.now + ctx.cfg.time * 1000;
      if (q.clues) { st.clue = 1; st.step = Math.floor(ctx.cfg.time * 1000 / q.clues.length); st.deadline = Math.min(st.end, ctx.now + st.step); }
      else st.deadline = st.end;
    }
    function reveal(st, ctx) {
      st.stage = 'rev'; st.last = st.i + 1 >= st.n;
      st.deadline = st.end = ctx.now + (spec.revMs || REV);
    }
    return MP.def(Object.assign({ min: 1, max: MP.MAXP, teams: 'off' }, spec, {
      init(ctx) {
        const st = { i: 0, n: ctx.cfg.rounds, used: [], stats: {}, streak: {}, ev: null };
        ctx.players.forEach(p => { st.stats[p.id] = MP.stat0(); });
        if (spec.size) st.n = Math.max(1, Math.min(st.n, spec.size(ctx)));
        ask(st, ctx);
        return st;
      },
      act(st, ctx, pid, a) {
        if (a.t !== 'ans') return { err: 'geçersiz' };
        if (!ctx.players.some(p => p.id === pid)) return { err: 'Bu oyunda oyuncu değilsin' };
        if (st.stage !== 'q') return { err: 'Tur bitti' };
        const m = spec.mode;
        if (m === 'all' && st.ans[pid]) return { err: 'Cevabın alındı' };
        if (m === 'first' && st.lock[pid]) return { err: 'Bu soruda hakkın bitti' };
        if (m === 'clue') { if (st.ans[pid]) return { err: 'Bildin, diğerlerini bekle' }; if (st.lock[pid] === st.clue) return { err: 'Yeni ipucunu bekle' }; }
        const c = spec.check(st.q, a.v, ctx, st) || {};
        const r = c.r || R.BAD;
        const total = ctx.cfg.time * 1000, left = Math.max(0, st.end - ctx.now);
        st.streak[pid] = r === R.OK ? (st.streak[pid] || 0) + 1 : 0;
        const pts = c.pts != null ? c.pts : r !== R.OK ? 0 : spec.pts ? spec.pts({ left, total, streak: st.streak[pid], clue: st.clue }) : 500 + Math.round(500 * left / total);
        MP.tally(st, pid, r);
        if (pts) MP.addScore(ctx, pid, pts);
        MP.evt(st, { pid, r, pts, shown: c.shown || '' });
        if (m === 'all' || r === R.OK) st.ans[pid] = { r, pts, shown: c.shown || '', v: c.keep != null ? c.keep : a.v };
        else st.lock[pid] = m === 'clue' ? st.clue : true;
        if (m === 'first' && r === R.OK) { st.win = pid; reveal(st, ctx); }
        else if (ctx.players.every(p => st.ans[p.id] || (m === 'first' && st.lock[p.id]))) reveal(st, ctx);
        return { ok: true, r };
      },
      tick(st, ctx) {
        if (st.stage === 'rev') { if (st.last) { st.over = true; st.deadline = 0; } else { st.i++; ask(st, ctx); } return; }
        if (spec.mode === 'clue' && st.clue < st.q.clues.length && ctx.now < st.end) { st.clue++; st.deadline = Math.min(st.end, st.deadline + st.step); return; }
        // süre doldu: cevap vermeyenler "süre"
        ctx.players.forEach(p => { if (!st.ans[p.id]) { MP.tally(st, p.id, R.TIME); st.streak[p.id] = 0; } });
        reveal(st, ctx);
      },
      view(st, pid, ctx) {
        const rev = st.stage === 'rev', see = rev || pid === 'L';
        const ans = {};
        for (const [id, a] of Object.entries(st.ans)) ans[id] = see || id === pid ? a : { done: true };
        const v = { i: st.i, n: st.n, stage: st.stage, deadline: st.deadline, end: st.end, pub: st.q.pub, ans, lock: st.lock, streak: st.streak,
          // başkasının cevabının sonucu ve adı tur bitene kadar gitmez (yoksa cevap sızar)
          ev: st.ev && (see || st.ev.pid === pid) ? st.ev : st.ev && { id: st.ev.id, pid: st.ev.pid }, win: st.win || null };
        if (spec.mode === 'clue') { v.clues = st.q.clues.slice(0, st.clue); v.nclue = st.q.clues.length; v.clue = st.clue; }
        if (rev && ctx.cfg.reveal !== false) v.sol = st.q.sol;
        return v;
      },
      done: st => !!st.over,
      result: (st, ctx) => MP.ranking(ctx, st.stats),
    }));
  };
})(globalThis);
