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
  const REV = MP.REV = 3500; // tur sonu ekranı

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

  // Aynı ekranda birden çok oyuncu (MP.local): tek klavye ve tek harita var, bu yüzden "önce basan yazar" ve "sırayla" kuralları eklenir.
  const shared = ctx => !!(ctx.room && ctx.room.local && ctx.players.length > 1);
  const BUZZ = 12000; // basan oyuncunun yazma süresi
  MP.quiz = spec => {
    function ask(st, ctx) {
      const q = spec.pick(ctx, st);
      Object.assign(st, { q, stage: 'q', ans: {}, lock: {}, win: null, last: false, buzz: null, turn: null });
      if (spec.turns && shared(ctx)) st.turn = nextTurn(st, ctx);
      st.end = ctx.now + ctx.cfg.time * 1000;
      if (q.clues) { st.clue = 1; st.step = Math.floor(ctx.cfg.time * 1000 / q.clues.length); st.deadline = Math.min(st.end, ctx.now + st.step); }
      else st.deadline = st.end;
    }
    // Sıradaki cevap vermemiş oyuncu; her soruda başka biri başlar
    const nextTurn = (st, ctx) => { const n = ctx.players.length; for (let k = 0; k < n; k++) { const p = ctx.players[(st.i + k) % n].id; if (!st.ans[p]) return p; } return null; };
    const pass = (st, ctx) => { st.turn = nextTurn(st, ctx); if (st.turn) st.deadline = st.end = ctx.now + ctx.cfg.time * 1000; else reveal(st, ctx); };
    // Basanın hakkı bitti: soru kaldığı süreden devam eder
    const resume = (st, ctx) => { const b = st.buzz; st.buzz = null; st.end = ctx.now + b.left; st.deadline = ctx.now + b.step; };
    // Aynı ekranda herkesin hakkı bittiyse beklenmez: sıradaki ipucu ya da tur sonu
    function stuck(st, ctx) {
      if (!ctx.players.every(p => (spec.mode === 'first' ? st.lock[p.id] : st.lock[p.id] === st.clue))) return;
      if (spec.mode === 'clue' && st.clue < st.q.clues.length) st.deadline = ctx.now; else reveal(st, ctx);
    }
    function reveal(st, ctx) {
      st.buzz = null; st.turn = null;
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
        const m = spec.mode, own = shared(ctx) && (m === 'first' || m === 'clue');
        if (a.t !== 'ans' && !(own && (a.t === 'buzz' || a.t === 'skip'))) return { err: 'geçersiz' };
        if (!ctx.players.some(p => p.id === pid)) return { err: 'Bu oyunda oyuncu değilsin' };
        if (st.stage !== 'q') return { err: 'Tur bitti' };
        if (st.turn && st.turn !== pid) return { err: 'Sıra rakibinde' };
        if (st.buzz && st.buzz.pid !== pid) return { err: 'Rakibin yazıyor' };
        if (a.t === 'skip') {
          if (st.buzz) return { err: 'Önce cevabını yaz' };
          if (m === 'clue' && st.clue < st.q.clues.length) st.deadline = ctx.now;
          else { ctx.players.forEach(p => MP.tally(st, p.id, R.TIME)); reveal(st, ctx); }
          return { ok: true };
        }
        if (m === 'all' && st.ans[pid]) return { err: 'Cevabın alındı' };
        if (m === 'first' && st.lock[pid]) return { err: 'Bu soruda hakkın bitti' };
        if (m === 'clue') { if (st.ans[pid]) return { err: 'Bildin, diğerlerini bekle' }; if (st.lock[pid] === st.clue) return { err: 'Yeni ipucunu bekle' }; }
        if (a.t === 'buzz') {
          if (st.buzz) return { err: 'Yazabilirsin' };
          st.buzz = { pid, left: Math.max(0, st.end - ctx.now), step: Math.max(0, st.deadline - ctx.now) };
          st.deadline = ctx.now + BUZZ;
          return { ok: true };
        }
        const buzzed = !!st.buzz;
        const c = spec.check(st.q, a.v, ctx, st) || {};
        const r = c.r || R.BAD;
        const total = ctx.cfg.time * 1000, left = buzzed ? st.buzz.left : Math.max(0, st.end - ctx.now);
        st.streak[pid] = r === R.OK ? (st.streak[pid] || 0) + 1 : 0;
        const pts = c.pts != null ? c.pts : r !== R.OK ? 0 : spec.pts ? spec.pts({ left, total, streak: st.streak[pid], clue: st.clue }) : 500 + Math.round(500 * left / total);
        MP.tally(st, pid, r);
        if (pts) MP.addScore(ctx, pid, pts);
        MP.evt(st, { pid, r, pts, shown: c.shown || '' });
        if (m === 'all' || r === R.OK) st.ans[pid] = { r, pts, shown: c.shown || '', v: c.keep != null ? c.keep : a.v };
        else st.lock[pid] = m === 'clue' ? st.clue : true;
        if (buzzed) {
          if (r === R.OK) { st.win = pid; reveal(st, ctx); } else { resume(st, ctx); stuck(st, ctx); }
          return { ok: true, r };
        }
        if (st.turn) { pass(st, ctx); return { ok: true, r }; }
        if (m === 'first' && r === R.OK) { st.win = pid; reveal(st, ctx); }
        else if (ctx.players.every(p => st.ans[p.id] || (m === 'first' && st.lock[p.id]))) reveal(st, ctx);
        return { ok: true, r };
      },
      tick(st, ctx) {
        if (st.stage === 'rev') { if (st.last) { st.over = true; st.deadline = 0; } else { st.i++; ask(st, ctx); } return; }
        if (st.buzz) { // bastı ama yazamadı: hakkı gider
          const pid = st.buzz.pid;
          MP.tally(st, pid, R.TIME); st.streak[pid] = 0; st.lock[pid] = spec.mode === 'clue' ? st.clue : true;
          MP.evt(st, { pid, r: R.TIME, pts: 0, shown: '' });
          resume(st, ctx); stuck(st, ctx); return;
        }
        if (st.turn) { st.ans[st.turn] = { r: R.TIME, pts: 0, shown: '' }; MP.tally(st, st.turn, R.TIME); pass(st, ctx); return; }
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
          ev: st.ev && (see || st.ev.pid === pid) ? st.ev : st.ev && { id: st.ev.id, pid: st.ev.pid }, win: st.win || null, turn: st.turn || null, buzz: st.buzz ? { pid: st.buzz.pid } : null };
        if (spec.mode === 'clue') { v.clues = st.q.clues.slice(0, st.clue); v.nclue = st.q.clues.length; v.clue = st.clue; }
        if (rev && ctx.cfg.reveal !== false) v.sol = st.q.sol;
        return v;
      },
      done: st => !!st.over,
      result: (st, ctx) => MP.ranking(ctx, st.stats),
    }));
  };
})(globalThis);
