// Futbolcu XOX: 3x3 tahta; satır ve sütun başlıkları kulüp ya da milli takım. Bir kareyi almak için
// o satırın VE o sütunun ikisine de uyan bir futbolcu yazılır (ör. Barcelona × Brezilya → Neymar). Üç kare yan yana: tahta senin.
// Strateji: hangi kareyi bildiğin kadar, rakibin hangi kareyi bilemeyeceği de önemli; kullanılan futbolcu o tahtada tekrar yazılamaz.
// Biçimler: "Sırayla" (klasik, hamle süresi var) ve "İlk basan" (iki taraf da Yazmaya Başla'ya basar, hakkı ilk basan alır).
// Kurallar sunucuda (worker/rooms.js) ya da tek ekranda tarayıcıda çalışır; cevap PDB'den doğrulanır.
(function (G) {
  const MP = G.MP, PDB = G.PDB;
  const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  const LV = { kolay: { club: 20, nat: 12, min: 3 }, orta: { club: 10, nat: 8, min: 2 }, zor: { club: 5, nat: 5, min: 1 } };
  const fits = (p, c) => (c.t === 'club' ? p.clubs.includes(c.v) : p.nat === c.v);
  const answers = (r, c) => PDB.all.filter(p => fits(p, r) && fits(p, c)).map(p => p.name);

  // Tahta üret: her karede zorluğa göre en az 1–3 bilinen cevap olsun, en fazla 2 milli takım başlığı
  function grid(level, rnd) {
    const L = LV[level] || LV.orta;
    const natN = new Map();
    PDB.all.forEach(p => p.nat && natN.set(p.nat, (natN.get(p.nat) || 0) + 1));
    const pool = [...PDB.pop].filter(([, n]) => n >= L.club).map(([v]) => ({ t: 'club', v }))
      .concat([...natN].filter(([, n]) => n >= L.nat).map(([v]) => ({ t: 'nat', v })));
    const pick = n => { const a = pool.slice(), o = []; while (o.length < n && a.length) o.push(a.splice(Math.floor(rnd() * a.length), 1)[0]); return o; };
    for (let t = 0; t < 3000; t++) {
      const six = pick(6);
      if (six.filter(c => c.t === 'nat').length > 2) continue;
      const rows = six.slice(0, 3), cols = six.slice(3);
      const ans = [];
      for (const r of rows) for (const c of cols) ans.push(answers(r, c));
      if (ans.every(a => a.length >= L.min)) return { rows, cols, ans };
    }
    return grid('zor', rnd); // olmazsa daha geniş havuz
  }

  const other = s => (s === 'X' ? 'O' : 'X');
  const sideOf = (st, pid) => (st.sides.X.includes(pid) ? 'X' : st.sides.O.includes(pid) ? 'O' : null);
  const lineOf = (cells, s) => LINES.find(l => l.every(i => cells[i] && cells[i].s === s)) || null;
  // Tek son an: sırayla biçimde hamle süresi; ilk basanda tur süresi ya da (daha erkense) 2 sn hazırlık
  const fix = st => { st.deadline = st.stage === 'play' && st.bz.until ? Math.min(st.end, st.bz.until) : st.end; };

  function newBoard(st, ctx) {
    const g = grid(ctx.cfg.level, ctx.rnd);
    Object.assign(st, { rows: g.rows, cols: g.cols, ans: g.ans, cells: Array(9).fill(null), used: [], fails: 0, stage: 'play', line: null, bw: null });
    st.turn = st.board % 2 ? 'X' : 'O'; // tahtaları sırayla X ve O açar
    MP.buzz.reset(st.bz); st.holder = null;
    st.end = ctx.now + ctx.cfg.time * 1000; fix(st);
  }
  function endBoard(st, ctx, w, line) {
    st.stage = 'break'; st.bw = w; st.line = line;
    if (w) st.wins[w]++;
    const need = Math.floor(ctx.cfg.rounds / 2) + 1;
    st.last = st.board >= ctx.cfg.rounds || st.wins.X >= need || st.wins.O >= need;
    MP.buzz.reset(st.bz); st.holder = null;
    st.end = ctx.now + (st.last ? 4000 : 7000); fix(st);
  }
  // Hamle bitti (doğru, yanlış, süre ya da pas): sırayı / yazma hakkını ilerlet
  function next(st, ctx, ok) {
    st.fails = ok ? 0 : st.fails + 1;
    if (st.fails >= 6) return endBoard(st, ctx, null, null); // 6 boş hamle üst üste: tahtada hamle kalmadı, berabere
    if (ctx.cfg.mode === 'sira') { st.turn = other(st.turn); st.end = ctx.now + ctx.cfg.time * 1000; }
    else if (ok) { MP.buzz.reset(st.bz); st.holder = null; st.end = ctx.now + ctx.cfg.time * 1000; }
    fix(st);
  }
  // Hak tek kalan tarafa kendiliğinden geçer; o tarafta tek oyuncu varsa hak doğrudan onun
  const autoPass = (st, now) => { MP.buzz.pass(st.bz, ['X', 'O'], now); st.holder = st.bz.who && st.sides[st.bz.who].length === 1 ? st.sides[st.bz.who][0] : null; };
  const ev = (st, o) => { st.ev = Object.assign({ id: (st.ev ? st.ev.id : 0) + 1 }, o); };

  MP.def({
    id: 'xox', title: 'Futbolcu XOX', min: 2, max: 2, teams: 'opt',
    settings: {
      mode: { label: 'Oyun biçimi', opts: ['sira', 'hiz'], fmt: v => (v === 'sira' ? 'Sırayla' : 'İlk basan'), def: 'sira' },
      rounds: { def: 3, opts: [1, 3, 5] },
      time: { def: 30, opts: [20, 30, 45, 60] },
      level: { def: 'orta' },
      reveal: { def: true },
      teams: { def: false },
    },
    rules: cfg => [
      'Satırda ve sütunda birer kulüp ya da milli takım var. Bir kareyi almak için <b>ikisine de uyan</b> bir futbolcu yaz.',
      cfg.mode === 'sira' ? `Sırayla oynanır. Her hamle için <b>${cfg.time} sn</b> var; yanlış cevap ya da süre dolarsa sıra rakibe geçer.`
        : `Kareyi seç, <b>Yazmaya Başla</b>'ya ilk basan yazar. <b>2 sn</b> içinde yazmaya başlamazsan hak rakibe geçer.`,
      'Yan yana, alt alta ya da çapraz <b>3 kare</b> alan tahtayı kazanır. Aynı futbolcu bir tahtada iki kez kullanılamaz.',
      `${cfg.rounds} tahta oynanır, çok tahta alan kazanır.` + (cfg.reveal ? ' Tahta bitince boş karelerin cevapları gösterilir.' : ''),
    ],
    init(ctx) {
      const ps = ctx.players, teams = ctx.cfg.teams;
      const sides = teams ? { X: ps.filter(p => p.team === 0).map(p => p.id), O: ps.filter(p => p.team === 1).map(p => p.id) }
        : { X: [ps[0].id], O: [ps[1].id] };
      const st = { sides, wins: { X: 0, O: 0 }, board: 1, bz: MP.buzz.make(), holder: null, ev: null, stats: { X: { ok: 0, no: 0, time: 0 }, O: { ok: 0, no: 0, time: 0 } } };
      newBoard(st, ctx);
      return st;
    },
    act(st, ctx, pid, a) {
      const side = sideOf(st, pid), hiz = ctx.cfg.mode === 'hiz';
      if (!side) return { err: 'Bu oyunda oyuncu değilsin' };
      if (st.stage !== 'play') return { err: 'Tahta bitti' };
      if (a.t === 'buzz') {
        if (!hiz) return { err: 'geçersiz' };
        if (!MP.buzz.press(st.bz, side, ctx.now)) return { err: st.bz.who ? 'Hak rakipte' : 'Bu soruda hakkın bitti' };
        st.holder = pid; ev(st, { k: 'buzz', side, pid }); fix(st); return { ok: true };
      }
      if (a.t === 'len') { if (!hiz || st.bz.who !== side || (st.holder && st.holder !== pid)) return { err: 'geçersiz' }; st.holder = pid; MP.buzz.input(st.bz, side, +a.len || 0, ctx.now); fix(st); return { ok: true }; }
      const mine = hiz ? st.bz.who === side && (!st.holder || st.holder === pid) : st.turn === side;
      if (!mine) return { err: hiz ? 'Önce Yazmaya Başla' : 'Sıra rakipte' };
      if (a.t === 'pass') {
        ev(st, { k: 'pass', side, pid });
        if (hiz) { MP.buzz.drop(st.bz, side); autoPass(st, ctx.now); }
        next(st, ctx, false); return { ok: true };
      }
      if (a.t !== 'claim') return { err: 'geçersiz' };
      const i = a.cell, name = String(a.name || '').slice(0, 40);
      if (!(i >= 0 && i < 9) || st.cells[i]) return { err: 'Bu kare dolu' };
      if (!name.trim()) return { err: 'Futbolcu yaz' };
      const r = st.rows[Math.floor(i / 3)], c = st.cols[i % 3];
      const cands = PDB.resolve(name);
      const fit = cands.find(p => fits(p, r) && fits(p, c) && !st.used.includes(p.name));
      if (fit) {
        st.cells[i] = { s: side, name: fit.name }; st.used.push(fit.name); st.stats[side].ok++;
        ev(st, { k: 'claim', side, pid, cell: i, name: fit.name, r: MP.R.OK });
        const line = lineOf(st.cells, side);
        if (line) endBoard(st, ctx, side, line);
        else if (st.cells.every(Boolean)) endBoard(st, ctx, null, null);
        else next(st, ctx, true);
        return { ok: true, r: MP.R.OK };
      }
      // Kullanılmış futbolcu ya da tanınmayan yazım "geçersiz", bilinen ama kareye uymayan futbolcu "yanlış"
      const usedHit = cands.find(p => fits(p, r) && fits(p, c));
      const res = usedHit || !cands.length ? MP.R.BAD : MP.R.NO;
      st.stats[side].no++;
      ev(st, { k: 'claim', side, pid, cell: i, name: usedHit ? usedHit.name : cands[0] ? cands[0].name : name.trim(), r: res, why: usedHit ? 'Bu tahtada kullanıldı' : !cands.length ? 'Futbolcu bulunamadı' : 'Kareye uymuyor' });
      if (hiz) { MP.buzz.drop(st.bz, side); autoPass(st, ctx.now); }
      next(st, ctx, false);
      return { ok: true, r: res };
    },
    tick(st, ctx) {
      if (st.stage === 'break') {
        if (st.last) { st.over = true; st.deadline = 0; return; }
        st.board++; newBoard(st, ctx); return;
      }
      if (ctx.cfg.mode === 'hiz' && st.bz.until && ctx.now >= st.bz.until && ctx.now < st.end) {
        const lost = MP.buzz.expire(st.bz, ctx.now);
        st.stats[lost].time++; ev(st, { k: 'late', side: lost, pid: st.holder, r: MP.R.TIME });
        autoPass(st, ctx.now); fix(st); return;
      }
      // süre doldu: sırayla biçimde sıra geçer; ilk basanda bu tur kimse alamadı, haklar tazelenir
      const s = ctx.cfg.mode === 'sira' ? st.turn : st.bz.who;
      if (s) st.stats[s].time++;
      ev(st, { k: 'time', side: s, r: MP.R.TIME });
      if (ctx.cfg.mode === 'hiz') { MP.buzz.reset(st.bz); st.holder = null; st.end = ctx.now + ctx.cfg.time * 1000; st.fails++; if (st.fails >= 6) return endBoard(st, ctx, null, null); fix(st); }
      else next(st, ctx, false);
    },
    view(st, pid, ctx) {
      const { ans, ...v } = st;
      v.side = sideOf(st, pid);
      // cevaplar sadece tahta bitince ve ayar açıksa (boş kalan kareler için)
      if (st.stage === 'break' && ctx.cfg.reveal) v.ans = ans.map((a, i) => (st.cells[i] ? [] : a.filter(n => !st.used.includes(n)).slice(0, 3)));
      return v;
    },
    done: st => !!st.over,
    result(st) {
      const w = st.wins.X === st.wins.O ? 'tie' : st.wins.X > st.wins.O ? 'X' : 'O';
      return { winner: w, sides: st.sides, score: st.wins, stats: st.stats };
    },
  });
})(globalThis);
