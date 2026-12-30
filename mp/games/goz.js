// Göz Kararı: her turda başka bir ölçme işi. Cetvel, saat, hesap yok; en yakın tahmin en çok puanı alır.
// 22 iş var (K): çizgi bölme, açı, alan, nokta sayma, renk hatırlama, süre tutma, uzunluk hatırlama, denge, düşen top, tabloyu düzeltme,
//   eşit kesme, yer hatırlama, ayna, yayın merkezi, ip, bardak, yüzde, tek kollu saat, bant, tünel, ritim, balon.
// Son oyunlarda çıkan işler geri plana atılır (room.gozSon; aynı ekranda sayfa yenilense de hatırlanır).
// Tur: göster (show; bazı işlerde) → yap (play) → sonuç (rev). Cevap tek sayıdır; uzaklığı ve puanı burada hesaplanır.
// Gizlilik: s (sadece gösterme anında), a (gösterme bitince: ne sorulduğu), sol ve r (sadece sonuçta) istemciye gider; p her zaman görünür.
// Süre tutulan işlerde (D[iş].gizli) ortadaki saatin rakamı bulanıktır: oradan sayılıp kopya çekilmesin.
(function (G) {
  const MP = G.MP, R = MP.R;
  const int = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
  const near = (d, tol) => Math.round(100 * Math.max(0, 1 - Math.max(0, Math.abs(d) - tol * .015) / tol)); // çok küçük fark tam puan sayılır
  // make(rnd) → { p, s?, sol, r? };  d(v, q) → işaretli fark;  tol: puanın sıfırlandığı fark;  say(d) → sonuç yazısı
  const pct = (d, a, b) => (Math.abs(d) < 1 ? 'Tam isabet' : `%${Math.abs(Math.round(d))} ${d > 0 ? a : b}`);
  // İki sayılı cevaplar (yer, ayna, merkez) tek sayıda taşınır: x + y·1000
  const enc = (x, y) => Math.round(x) + Math.round(y) * 1000, dec = v => [v % 1000, Math.floor(v / 1000)];
  const uzak = (v, q) => { const a = dec(v), b = dec(q.sol); return Math.hypot(a[0] - b[0], a[1] - b[1]); }, adim = d => (d < 5 ? 'Tam isabet' : `${Math.max(1, Math.round(d / 4))} adım uzakta`);
  const sn = d => (Math.abs(d) < 40 ? 'Tam isabet' : `${(Math.abs(d) / 1000).toFixed(2).replace('.', ',')} sn ${d > 0 ? 'geç' : 'erken'}`);
  // Çokgenin x doğrusunun solunda kalan alanı (yüzde)
  const sol100 = (g, x) => {
    const alan = l => Math.abs(l.reduce((s, [a, b], i) => { const [c, d] = l[(i + 1) % l.length]; return s + a * d - c * b; }, 0)) / 2, k = [];
    g.forEach((p, i) => { const q = g[(i + 1) % g.length]; if (p[0] <= x) k.push(p); if ((p[0] <= x) !== (q[0] <= x)) k.push([x, p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0])]); });
    return k.length < 3 ? 0 : alan(k) / alan(g) * 100;
  };
  const kap = (p, h) => p.b * h + (p.t - p.b) * h * h / 520; // yamuk bardakta h yüksekliğindeki su (bardak 260 yüksek)
  const sis = (p, ms) => 22 + p.k * ms / 1000, PAT = 188; // balonun yarıçapı; PAT'ta patlar
  const K = {
    bol: { tol: 130, make: rnd => ({ p: { t: MP.pickOne([500, 250, 750, 333, 667, 100, 900, 0, 0, 0], rnd) || int(rnd, 12, 88) * 10, a: int(rnd, -32, 32) }, get sol() { return this.p.t; } }), d: (v, q) => v - q.sol, say: d => pct(d / 10, 'sağda', 'solda') },
    aci: { tol: 40, make: rnd => { let t; do t = int(rnd, 5, 66) * 5; while (t % 90 === 0); return { p: { t, b: int(rnd, 0, 11) * 30 }, sol: t }; }, d: (v, q) => v - q.sol, say: d => (d ? `${Math.abs(d)}° ${d > 0 ? 'fazla' : 'az'}` : 'Tam isabet') },
    alan: {
      tol: 55,
      make: rnd => { const k = MP.pickOne(['kare', 'ucgen', 'dik'], rnd), a = int(rnd, 80, 140), b = k === 'dik' ? int(rnd, 40, 70) : a, A = k === 'ucgen' ? Math.sqrt(3) / 4 * a * a : a * b; return { p: { k, a, b }, sol: Math.round(Math.sqrt(A / Math.PI) * 10) }; },
      d: (v, q) => (v * v / (q.sol * q.sol) - 1) * 100, say: d => pct(d, 'büyük', 'küçük'),
    },
    nokta: {
      ms: 3000, tol: 60,
      // titretilmiş ızgara: noktalar üst üste binmez
      make: rnd => { const n = int(rnd, 24, 130), c = Math.ceil(Math.sqrt(n * 1.35)), cell = 360 / c; const xy = MP.shuffle(Array.from({ length: c * c }, (_, i) => i), rnd).slice(0, n).map(i => [Math.round(20 + (i % c + .5 + (rnd() - .5) * .5) * cell), Math.round(20 + (Math.floor(i / c) + .5 + (rnd() - .5) * .5) * cell)]); return { p: {}, s: { xy, r: Math.round(cell * .22 * 10) / 10 }, sol: n }; },
      d: (v, q) => (v / q.sol - 1) * 100, say: (d, q) => (Math.abs(d) < .5 ? 'Tam isabet' : `${Math.abs(Math.round(d / 100 * q.sol))} ${d > 0 ? 'fazla' : 'eksik'}`),
    },
    renk: { ms: 2500, tol: 55, make: rnd => { const h = int(rnd, 0, 359); return { p: {}, s: { h }, sol: h }; }, d: (v, q) => ((v - q.sol + 540) % 360) - 180, say: d => (Math.abs(d) < 3 ? 'Tam isabet' : Math.abs(d) < 12 ? 'Çok yakın ton' : Math.abs(d) < 35 ? 'Yakın ton' : 'Başka renk') },
    sure: { tol: 2500, make: rnd => { const t = int(rnd, 6, 18) * 500; return { p: { t }, sol: t }; }, d: (v, q) => v - q.sol, say: sn },
    boy: { ms: 2500, tol: 45, make: rnd => { const L = int(rnd, 90, 310); return { p: {}, s: { L, x: int(rnd, 120, 280) }, sol: L }; }, d: (v, q) => (v / q.sol - 1) * 100, say: d => pct(d, 'uzun', 'kısa') },
    denge: {
      tol: 220,
      make: rnd => { let w, sol; do { const at = MP.shuffle([80, 240, 400, 560, 720, 880], rnd).slice(0, int(rnd, 2, 4)).sort((a, b) => a - b); w = at.map(x => [x, int(rnd, 1, 6)]); sol = Math.round(w.reduce((s, [x, m]) => s + x * m, 0) / w.reduce((s, [, m]) => s + m, 0)); } while (Math.abs(sol - 500) < 40); return { p: { w }, sol }; },
      d: (v, q) => v - q.sol, say: d => (Math.abs(d) < 8 ? 'Dengede' : pct(d / 10, 'sağda', 'solda')),
    },
    top: {
      ms: 1700, tol: 110,
      // yolun ilk yarısı görünür; kalanı sonuçta tamamlanır
      make: rnd => { const x0 = int(rnd, 18, 40), y0 = int(rnd, 190, 330), sol = int(rnd, 230, 385), top = int(rnd, 40, 120), g = 340 - top, a = Math.sqrt(y0 - top), T = a / (a + Math.sqrt(g)), at = u => { const z = (u - T) / (1 - T); return [Math.round(x0 + (sol - x0) * u), Math.round((top + (340 - top) * z * z) * 10) / 10]; }, N = 40, cut = Math.round(N * (T + (1 - T) * (.12 + rnd() * .18))), all = Array.from({ length: N + 1 }, (_, i) => at(i / N)); return { p: { xy: all.slice(0, cut + 1) }, sol, r: { xy: all.slice(cut) } }; },
      d: (v, q) => v - q.sol, say: d => (Math.abs(d) < 4 ? 'Tam isabet' : `${Math.abs(Math.round(d / 4))} adım ${d > 0 ? 'ileride' : 'geride'}`),
    },
    tablo: { tol: 140, make: rnd => ({ p: { v0: (rnd() < .5 ? -1 : 1) * int(rnd, 160, 380), w: (rnd() < .5 ? -1 : 1) * int(rnd, 4, 11) }, sol: 0 }), d: v => v, say: d => (Math.abs(d) < 5 ? 'Dümdüz' : `${(Math.abs(d) / 10).toFixed(1).replace('.', ',')}° eğik`) },
    kes: {
      tol: 22,
      make: rnd => { let g, sol; do { const n = int(rnd, 7, 10); g = Array.from({ length: n }, (_, i) => { const a = (i + rnd() * .6) / n * 2 * Math.PI, r = int(rnd, 70, 172); return [Math.round(200 + r * Math.cos(a)), Math.round(200 + r * Math.sin(a))]; }); let lo = 20, hi = 380; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (sol100(g, m) < 50) lo = m; else hi = m; } sol = Math.round(lo * 10); const xs = g.map(p => p[0]); if (Math.abs(sol / 10 - (Math.min(...xs) + Math.max(...xs)) / 2) >= 12) break; } while (true); return { p: { g }, sol }; },
      d: (v, q) => sol100(q.p.g, v / 10) - 50, say: d => (Math.abs(d) < .5 ? 'Tam ortadan' : `Sol %${Math.round(50 + d)}, sağ %${100 - Math.round(50 + d)}`),
    },
    yer: {
      ms: 2800, tol: 130,
      make: rnd => { const l = []; while (l.length < 4) { const p = [int(rnd, 50, 350), int(rnd, 50, 350)]; if (l.every(q => Math.hypot(p[0] - q[0], p[1] - q[1]) > 95)) l.push(p); } const a = int(rnd, 0, 3); return { p: {}, s: { l }, a, sol: enc(...l[a]) }; },
      d: uzak, say: adim,
    },
    ayna: {
      tol: 100,
      make: rnd => { for (;;) { const m = int(rnd, 1, 35) * 5, x = int(rnd, 45, 355), y = int(rnd, 45, 355), a = m * Math.PI / 180, dx = x - 200, dy = y - 200, u = dx * Math.cos(a) + dy * Math.sin(a), w = -dx * Math.sin(a) + dy * Math.cos(a), X = 200 + u * Math.cos(a) + w * Math.sin(a), Y = 200 + u * Math.sin(a) - w * Math.cos(a); if (m % 90 && Math.abs(w) > 55 && [X, Y].every(q => q > 40 && q < 360)) return { p: { m, x, y }, sol: enc(X, Y) }; } },
      d: uzak, say: adim,
    },
    merkez: {
      tol: 90,
      make: rnd => { for (;;) { const r = int(rnd, 95, 165), x = int(rnd, 70, 330), y = int(rnd, 70, 330), a = rnd() * 2 * Math.PI, w = (60 + rnd() * 55) * Math.PI / 180, at = t => [Math.round((x + r * Math.cos(t)) * 10) / 10, Math.round((y + r * Math.sin(t)) * 10) / 10], l = [at(a), at(a + w / 2), at(a + w)]; if (l.flat().every(q => q > 16 && q < 384)) return { p: { r, a: l[0], b: l[2] }, sol: enc(x, y) }; } },
      d: uzak, say: adim,
    },
    ip: {
      tol: 45,
      make: rnd => { for (;;) { const L = int(rnd, 170, 345), N = 48, t0 = rnd() * 6.28, A = 1 + rnd() * 1.1, B = .6 + rnd() * .9, f = 1 + rnd() * 1.4, h = 2.4 + rnd() * 1.6, c = rnd() * 6.28, xy = [[0, 0]]; for (let i = 0; i < N; i++) { const u = i / N * 2 * Math.PI, t = t0 + A * Math.sin(u * f + c) + B * Math.sin(u * h), [x, y] = xy[i]; xy.push([x + Math.cos(t) * L / N, y + Math.sin(t) * L / N]); } const X = xy.map(p => p[0]), Y = xy.map(p => p[1]), w = Math.max(...X) - Math.min(...X), e = Math.max(...Y) - Math.min(...Y); if (w > 330 || e > 210 || Math.max(w, e) > L * .8 || Math.max(w, e) < L * .5) continue; const ox = 200 - (Math.max(...X) + Math.min(...X)) / 2, oy = 145 - (Math.max(...Y) + Math.min(...Y)) / 2; return { p: { xy: xy.map(([x, y]) => [Math.round((x + ox) * 10) / 10, Math.round((y + oy) * 10) / 10]) }, sol: L }; } },
      d: (v, q) => (v / q.sol - 1) * 100, say: d => pct(d, 'uzun', 'kısa'),
    },
    bardak: {
      tol: 55,
      make: rnd => { for (;;) { const b = int(rnd, 24, 60), t = int(rnd, 120, 165), y = int(rnd, 90, 230), w = int(rnd, 60, 120), h = Math.round(kap({ b, t }, y) / w); if (h > 60 && h < 245 && Math.abs(h - y) > 25) { const A = w * h; let lo = 0, hi = 260; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (kap({ b, t }, m) < A) lo = m; else hi = m; } return { p: { w, h, b, t }, sol: Math.round(lo * 10) }; } } },
      d: (v, q) => (kap(q.p, v / 10) / (q.p.w * q.p.h) - 1) * 100, say: d => pct(d, 'fazla', 'eksik'),
    },
    dolu: {
      ms: 2500, tol: 38,
      // rastgele birkaç tepe; en yüksek n kare boyanır, böylece göl gibi toplu bir leke çıkar
      make: rnd => { const n = int(rnd, 16, 128), T = Array.from({ length: 5 }, () => [rnd() * 12, rnd() * 12, 2 + rnd() * 4]), c = Array.from({ length: 144 }, (_, i) => [i, T.reduce((s, [x, y, r]) => s + Math.exp(-((i % 12 - x) ** 2 + (Math.floor(i / 12) - y) ** 2) / (r * r)), 0) + rnd() * .18]).sort((a, b) => b[1] - a[1]).slice(0, n).map(q => q[0]); return { p: {}, s: { c }, sol: Math.round(n / 1.44) }; },
      d: (v, q) => v - q.sol, say: d => (d ? `${Math.abs(d)} puan ${d > 0 ? 'fazla' : 'eksik'}` : 'Tam isabet'),
    },
    saat: {
      tol: 60,
      make: rnd => { let t; do t = int(rnd, 19, 125) * 5; while (t % 60 === 0); return { p: { t, h: Math.floor(t / 60) + (rnd() < .5 ? 12 : 0) }, sol: t }; },
      d: (v, q) => ((v - q.sol + 1080) % 720) - 360, say: d => (Math.abs(d) < 2 ? 'Tam isabet' : `${Math.abs(d)} dakika ${d > 0 ? 'ileri' : 'geri'}`),
    },
    bant: {
      tol: 110,
      make: rnd => { const x0 = int(rnd, 45, 130), y0 = int(rnd, 200, 300), e = int(rnd, 245, 370), k = (e - x0) / (y0 - 40 + 300), f = rnd() < .5, X = x => Math.round((f ? 400 - x : x) * 10) / 10, y1 = y0 - (y0 - 40) * .5; return { p: { x0: X(x0), y0, x1: X(x0 + k * (y0 - y1)), y1 }, sol: f ? 400 - e : e, r: { xb: X(x0 + k * (y0 - 40)) } }; },
      d: (v, q) => v - q.sol, say: d => (Math.abs(d) < 4 ? 'Tam isabet' : `${Math.abs(Math.round(d / 4))} adım ${d > 0 ? 'sağda' : 'solda'}`),
    },
    tunel: { tol: 1100, make: rnd => { const t = int(rnd, 19, 42) * 100; return { p: { t, e: int(rnd, 32, 48) / 100 }, sol: t }; }, d: (v, q) => v - q.sol, say: sn },
    ritim: { tol: 170, make: rnd => { const T = int(rnd, 10, 18) * 50, k = int(rnd, 3, 4), n = k + int(rnd, 3, 4); return { p: { T, k, n }, sol: T * n }; }, d: (v, q) => (v - q.sol) / q.p.T * 100, say: d => (Math.abs(d) < 6 ? 'Tam vuruşta' : `${(Math.abs(d) / 100).toFixed(1).replace('.', ',')} vuruş ${d > 0 ? 'geç' : 'erken'}`) },
    balon: {
      ms: 2000, tol: 40,
      make: rnd => { const k = int(rnd, 30, 55), r = int(rnd, 70, 150); return { p: { k }, s: { r }, sol: Math.round((r - 22) / k * 1000) }; },
      d: (v, q) => (sis(q.p, v) >= PAT ? 999 : (sis(q.p, v) / sis(q.p, q.sol) - 1) * 100), say: d => (d === 999 ? 'Patladı!' : pct(d, 'büyük', 'küçük')),
    },
  };
  const RANGE = { bol: [0, 1000], aci: [0, 359], alan: [100, 1000], nokta: [0, 200], renk: [0, 359], sure: [1, 60000], boy: [10, 360], denge: [0, 1000], top: [0, 400], tablo: [-900, 900], kes: [0, 4000], yer: [0, 400400], ayna: [0, 400400], merkez: [0, 400400], ip: [10, 360], bardak: [0, 2600], dolu: [0, 100], saat: [0, 719], bant: [0, 400], tunel: [1, 60000], ritim: [1, 60000], balon: [1, 60000] };
  MP.goz = { K, near, RANGE, dec };

  // Son oyunlarda çıkan işler: oda içinde oyundan oyuna, aynı ekranda sayfa yenilense de
  const KEY = 'fe.goz.son', SON = 19;
  const depo = {
    al() { try { const l = JSON.parse(G.localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
    koy(l) { try { G.localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} },
  };

  function deal(st, ctx) {
    // Bütün işler bir kez gelmeden aynısı gelmez
    if (st.kinds.length >= Object.keys(K).length) st.kinds = [];
    const room = ctx.room, son = room.gozSon || (room.local ? depo.al() : []), bos = Object.keys(K).filter(k => !st.kinds.includes(k)), yeni = bos.filter(k => !son.includes(k));
    const kind = MP.pickOne(yeni.length ? yeni : bos, ctx.rnd), m = K[kind].make(ctx.rnd);
    room.gozSon = son.filter(k => k !== kind).concat(kind).slice(-SON); if (room.local) depo.koy(room.gozSon);
    st.kinds.push(kind);
    Object.assign(st, { kind, q: { p: m.p, s: m.s || null, sol: m.sol, r: m.r || null, a: m.a }, ans: {}, got: {}, best: null });
    if (K[kind].ms) { st.stage = 'show'; st.deadline = ctx.now + K[kind].ms; } else play(st, ctx);
  }
  const play = (st, ctx) => { st.stage = 'play'; st.deadline = ctx.now + ctx.cfg.time * 1000; };
  function reveal(st, ctx) {
    let top = -1, best = [];
    ctx.players.forEach(p => {
      const v = st.ans[p.id], s = st.stats[p.id];
      if (v == null) { st.got[p.id] = { pts: 0, say: 'Cevap yok' }; s.time++; return; }
      const d = K[st.kind].d(v, st.q), pts = near(d, K[st.kind].tol);
      st.got[p.id] = { pts, say: K[st.kind].say(d, st.q) }; MP.addScore(ctx, p.id, pts);
      if (pts > top) { top = pts; best = [p.id]; } else if (pts === top) best.push(p.id);
    });
    if (best.length === 1 && top > 0) { st.best = best[0]; st.stats[best[0]].ok++; }
    st.stage = 'rev'; st.deadline = ctx.now + 5500;
  }

  MP.def({
    id: 'goz', title: 'Göz Kararı', min: 1, max: MP.MAXP, yerel: 2, tek: true, rk: c => c.rounds, teams: 'off',
    settings: { rounds: { def: 8, opts: [5, 8, 10, 15] }, time: { def: 20, opts: [15, 20, 30] } },
    rules: cfg => [
      `Her turda başka bir iş gelir. Toplam <b>${Object.keys(K).length} iş</b> var: çizgiyi böl, balonu şişir, ritmi tut, suyu eşitle.`,
      'Cetvel ve hesap yok. <b>Gözüne güven</b>, parmağınla ayarla, <b>Tamam</b>\'a bas.',
      `Tam isabet <b>100 puan</b>, uzaklaştıkça azalır. ${cfg.rounds} tur, her biri ${cfg.time} saniye.`,
    ],
    init(ctx) {
      const st = { round: 1, n: ctx.cfg.rounds, kinds: [], stats: {}, ev: null };
      ctx.players.forEach(p => { st.stats[p.id] = MP.stat0(); });
      deal(st, ctx); return st;
    },
    act(st, ctx, pid, a) {
      if (a.t !== 'olc' || !st.stats[pid]) return { err: 'geçersiz' };
      if (st.stage !== 'play') return { err: 'Tur bitti' };
      if (st.ans[pid] != null) return { err: 'Cevabını verdin' };
      const [lo, hi] = RANGE[st.kind];
      if (typeof a.v !== 'number' || !(a.v >= lo && a.v <= hi)) return { err: 'geçersiz' };
      st.ans[pid] = a.v;
      if (ctx.players.every(p => st.ans[p.id] != null)) reveal(st, ctx);
      return { ok: true };
    },
    tick(st, ctx) {
      if (st.stage === 'show') return play(st, ctx);
      if (st.stage === 'play') return reveal(st, ctx);
      if (st.round >= st.n) { st.over = true; st.deadline = 0; return; }
      st.round++; deal(st, ctx);
    },
    view(st, pid) {
      const rev = st.stage === 'rev', v = { round: st.round, n: st.n, kind: st.kind, p: st.q.p, stage: st.stage, deadline: st.deadline, done: Object.keys(st.ans) };
      if (st.stage === 'show') v.s = st.q.s; else if (st.q.a != null) v.a = st.q.a;
      if (rev) Object.assign(v, { sol: st.q.sol, r: st.q.r, s: st.q.s, ans: st.ans, got: st.got, best: st.best });
      return v;
    },
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = `${x.ok} turda en yakın`; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- çizim: her iş 400×400 alanda ----------------
     draw(q, v, o) → svg içi; q = { p, s, a, sol, r }; v = oyuncunun değeri (null: dokunmadı); o = { stage, t: 0–1 aşama ilerlemesi, hold, ms: kaç ms'dir basılı }
     hold: basılı tutulan süre cevaptır; canli: basılıyken her karede çizilir; bitti(q, ms): basış kendiliğinden biter; gizli: saatin rakamı bulanık
     move({x,y}, q, d) → yeni değer; d = { x0, y0, v0 } sürüklemenin başı */
  const ME = 'rgb(var(--pc))', OK = 'var(--dogru,#6fe39b)', INK = 'var(--ink)', DIM = 'var(--soluk,rgba(253,246,230,.28))';
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), rad = a => a * Math.PI / 180;
  const line = (x1, y1, x2, y2, c, w = 8, more = '') => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none" ${more}/>`;
  const text = (x, y, s, t, c = INK, more = '') => `<text x="${x}" y="${y}" font-size="${s}" font-weight="800" text-anchor="middle" fill="${c}" ${more}>${t}</text>`;
  const pinAt = (x, y, c) => `<path d="M${x} ${y}l-17-30a20 20 0 1 1 34 0z" fill="${c}"/><circle cx="${x}" cy="${y - 41}" r="8" fill="#10201d"/>`;
  const ink = h => `hsl(${h} 78% 56%)`;
  const D = {
    bol: {
      ask: p => ['Çizgiyi böl', p.t === 500 ? 'Tam ortasını işaretle' : p.t === 333 ? 'Soldan üçte birini işaretle' : p.t === 250 ? 'Soldan dörtte birini işaretle' : p.t === 750 ? 'Soldan dörtte üçünü işaretle' : p.t === 667 ? 'Soldan üçte ikisini işaretle' : `Soldan %${p.t / 10} noktasını işaretle`],
      move: (m, q) => { const a = rad(-q.p.a), x = 200 + (m.x - 200) * Math.cos(a) - (m.y - 200) * Math.sin(a); return Math.round(cl((x - 30) / 340 * 1000, 0, 1000)); },
      draw(q, v) {
        const mark = (t, c, up) => `<g transform="translate(${30 + t * .34} 200)">${line(0, up ? -34 : -26, 0, up ? 34 : 26, c, up ? 6 : 9)}${up ? '' : `<circle r="19" cy="44" fill="${c}"/>`}</g>`;
        return `<g transform="rotate(${q.p.a} 200 200)">${line(30, 200, 370, 200, INK, 12)}${line(30, 182, 30, 218, INK, 8)}${line(370, 182, 370, 218, INK, 8)}${v != null ? mark(v, ME) : ''}${q.sol != null ? mark(q.sol, OK, 1) : ''}</g>`;
      },
    },
    aci: {
      ask: p => ['Açıyı aç', `Kolu ${p.t} dereceye getir`],
      move: (m, q) => { const a = Math.atan2(200 - m.y, m.x - 200) * 180 / Math.PI; return (Math.round(a - q.p.b) + 720) % 360; },
      draw(q, v) {
        const at = (a, r) => [200 + r * Math.cos(rad(a + q.p.b)), 200 - r * Math.sin(rad(a + q.p.b))].map(x => x.toFixed(1)), arm = (a, c, w, more) => line(200, 200, ...at(a, 165), c, w, more);
        const arc = v == null ? '' : `<path d="M200 200L${at(0, 70)}A70 70 0 ${v > 180 ? 1 : 0} 0 ${at(v, 70)}Z" fill="${ME}" opacity=".35"/>`;
        return `<circle cx="200" cy="200" r="178" fill="none" stroke="${DIM}" stroke-width="3"/>${arc}${arm(0, INK, 12)}${v != null ? arm(v, ME, 14) + `<circle cx="${at(v, 165)[0]}" cy="${at(v, 165)[1]}" r="20" fill="${ME}"/>` : `<circle cx="${at(0, 165)[0]}" cy="${at(0, 165)[1]}" r="20" fill="${ME}"/>`}${q.sol != null ? arm(q.sol, OK, 6, 'stroke-dasharray="4 14"') : ''}<circle cx="200" cy="200" r="13" fill="${INK}"/>`;
      },
    },
    alan: {
      ask: p => ['Alanı eşitle', `Daireyi ${p.k === 'kare' ? 'kareyle' : p.k === 'ucgen' ? 'üçgenle' : 'dikdörtgenle'} aynı büyüklükte yap`],
      move: m => Math.round(cl(Math.hypot(m.x - 292, m.y - 200), 10, 100) * 10),
      draw(q, v) {
        const { k, a, b } = q.p, h = a * .866, r = (v == null ? 160 : v) / 10;
        const s = k === 'ucgen' ? `<path d="M${95 - a / 2} ${200 + h / 2}h${a}L95 ${200 - h / 2}z" fill="${INK}"/>` : `<rect x="${95 - (k === 'dik' ? b : a) / 2}" y="${200 - a / 2}" width="${k === 'dik' ? b : a}" height="${a}" fill="${INK}"/>`;
        return `${s}<circle cx="292" cy="200" r="${r}" fill="${ME}"/>${q.sol != null ? `<circle cx="292" cy="200" r="${q.sol / 10}" fill="none" stroke="${OK}" stroke-width="6" stroke-dasharray="4 13" stroke-linecap="round"/>` : `<path d="M${292 + r * .707 - 5} ${200 + r * .707 - 5}l26 26m0-17v17h-17" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`}`;
      },
    },
    nokta: {
      ask: (p, s) => (s === 'show' ? ['Kaç nokta var?', 'Saymaya yetişemezsin, tahmin et'] : ['Kaç nokta vardı?', 'Sayıyı çubukta ayarla']),
      move: m => Math.round(cl((m.x - 30) / 340, 0, 1) * 200),
      draw(q, v, o) {
        const dots = q.s ? q.s.xy.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${q.s.r}" fill="${o.stage === 'rev' ? DIM : INK}"/>`).join('') : '';
        if (o.stage === 'show') return dots;
        const n = v == null ? 100 : v, x = 30 + n * 1.7, rev = o.stage === 'rev';
        return `${dots}${text(200, 190, 120, v == null ? '?' : v, v == null ? DIM : ME, o.stage === 'rev' ? 'stroke="var(--kon,#10201d)" stroke-width="12" paint-order="stroke"' : '')}${o.stage === 'rev' ? text(200, 262, 46, `Doğrusu ${q.sol}`, OK, 'stroke="var(--kon,#10201d)" stroke-width="12" paint-order="stroke"') : ''}${rev ? '' : `${line(30, 320, 370, 320, DIM, 14)}${line(30, 320, x, 320, ME, 14)}<circle cx="${x}" cy="320" r="24" fill="${ME}"/>`}`;
      },
    },
    renk: {
      ask: (p, s) => (s === 'show' ? ['Rengi aklında tut', 'Birazdan kaybolacak'] : ['Aynı rengi bul', 'Parmağını renk çubuğunda kaydır']),
      move: m => Math.round(cl((m.x - 20) / 360, 0, 1) * 359),
      draw(q, v, o) {
        if (o.stage === 'show') return `<rect x="50" y="50" width="300" height="300" rx="34" fill="${ink(q.s.h)}"/>`;
        const strip = Array.from({ length: 60 }, (_, i) => `<rect x="${20 + i * 6}" y="300" width="6.6" height="64" fill="${ink(i * 6.08)}"/>`).join(''), x = 20 + (v || 0) / 359 * 360;
        const box = q.sol != null ? `<path d="M84 30h116v232H84a34 34 0 0 1-34-34V64a34 34 0 0 1 34-34z" fill="${v == null ? DIM : ink(v)}"/><path d="M200 30h116a34 34 0 0 1 34 34v164a34 34 0 0 1-34 34H200z" fill="${ink(q.sol)}"/>${text(125, 160, 28, v == null ? '' : 'Senin', '#fff0cc', 'stroke="#10201d" stroke-width="8" paint-order="stroke"')}${text(275, 160, 28, 'Doğrusu', '#fff0cc', 'stroke="#10201d" stroke-width="8" paint-order="stroke"')}` : `<rect x="50" y="30" width="300" height="232" rx="34" fill="${v == null ? 'none' : ink(v)}" stroke="${v == null ? DIM : 'none'}" stroke-width="6" stroke-dasharray="4 16" stroke-linecap="round"/>${v == null ? text(200, 170, 80, '?', DIM) : ''}`;
        return `${box}${strip}${v != null ? `<rect x="${x - 11}" y="288" width="22" height="88" rx="9" fill="none" stroke="${INK}" stroke-width="7"/>` : ''}${q.sol != null ? `<path d="M${20 + q.sol / 359 * 360} 296l-13-20h26z" fill="${OK}"/>` : ''}`;
      },
    },
    sure: {
      ask: p => ['Süreyi içinden say', `Düğmeyi tam ${String(p.t / 1000).replace('.', ',')} saniye basılı tut`],
      hold: true, gizli: true,
      draw(q, v, o) {
        if (q.sol != null) { const M = Math.max(12000, (v || 0) + 500), X = t => 30 + t / M * 340; return `${text(200, 150, 84, v == null ? '–' : (v / 1000).toFixed(2).replace('.', ','), ME)}${line(30, 250, 370, 250, DIM, 14)}${v != null ? line(30, 250, X(Math.min(v, M)), 250, ME, 14) : ''}<path d="M${X(q.sol)} 232l-13-22h26z" fill="${OK}"/>${line(X(q.sol), 238, X(q.sol), 264, OK, 6)}${text(X(q.sol), 306, 34, String(q.sol / 1000).replace('.', ',') + ' sn', OK)}`; }
        return `<circle cx="200" cy="${o.hold ? 206 : 212}" r="150" fill="color-mix(in srgb,${ME} 45%,#000)"/><circle cx="200" cy="${o.hold ? 204 : 190}" r="150" fill="${ME}"/>${text(200, o.hold ? 218 : 204, 40, o.hold ? 'Say…' : v != null ? 'Tamam' : 'BASILI TUT', '#10201d')}`;
      },
    },
    boy: {
      ask: (p, s) => (s === 'show' ? ['Boyunu aklında tut', 'Birazdan kaybolacak'] : ['Aynı boyda çiz', 'Çizgiyi sağa doğru uzat']),
      move: m => Math.round(cl(m.x - 24, 10, 360)),
      draw(q, v, o) {
        if (o.stage === 'show') return line(q.s.x, 200 - q.s.L / 2, q.s.x, 200 + q.s.L / 2, INK, 16);
        const L = v == null ? 34 : v;
        return `${line(24, 200, 24 + L, 200, ME, 16)}<circle cx="${24 + L}" cy="200" r="22" fill="${ME}"/>${q.sol != null ? line(24, 252, 24 + q.sol, 252, OK, 16) + text(24 + q.sol / 2, 304, 34, 'Doğrusu', OK) : ''}`;
      },
    },
    denge: {
      ask: () => ['Tahtayı dengele', 'Desteği, tahtanın devrilmeyeceği yere koy'],
      move: m => Math.round(cl((m.x - 30) / 340 * 1000, 0, 1000)),
      draw(q, v, o) {
        const x = 30 + (v == null ? 500 : v) * .34, d = q.sol != null && v != null ? q.sol - v : 0, a = Math.abs(d) < 8 ? 0 : Math.sign(d) * Math.min(16, 3 + Math.abs(d) / 14) * (1 - Math.pow(1 - Math.min(1, o.t * 5), 3));
        const box = ([p, m]) => { const s = 24 + m * 7, bx = 30 + p * .34; return `<rect x="${bx - s / 2}" y="${222 - s}" width="${s}" height="${s}" rx="6" fill="var(--nokta,#ffc23d)"/>${text(bx, 222 - s / 2 + 8, 24, m, '#10201d')}`; };
        return `${line(20, 330, 380, 330, DIM, 8)}<g transform="rotate(${a.toFixed(2)} ${x} 236)">${line(30, 230, 370, 230, INK, 14)}${q.p.w.map(box).join('')}${q.sol != null ? line(30 + q.sol * .34, 216, 30 + q.sol * .34, 244, OK, 7) : ''}</g><path d="M${x} 238l34 88h-68z" fill="${v == null ? DIM : ME}"/>`;
      },
    },
    top: {
      ask: () => ['Top nereye düşecek?', 'Yolunu gözünde tamamla, yeri işaretle'],
      move: m => Math.round(cl(m.x, 0, 400)),
      draw(q, v, o) {
        const A = q.p.xy, B = q.r ? q.r.xy : [], n = o.stage === 'show' ? Math.min(A.length - 1, Math.floor(o.t * 1.15 * A.length)) : A.length - 1, k = q.r ? Math.min(B.length - 1, Math.floor(o.t * 6 * B.length)) : -1;
        const dots = (l, c) => l.map(([x, y], i) => (i % 2 ? '' : `<circle cx="${x}" cy="${y}" r="4.5" fill="${c}"/>`)).join(''), [bx, by] = k >= 0 ? B[k] : A[n];
        return `${line(6, 356, 394, 356, INK, 10)}${dots(A.slice(0, n + 1), DIM)}${k >= 0 ? dots(B.slice(0, k + 1), OK) : ''}${v != null ? pinAt(v, 352, ME) : ''}<circle cx="${bx}" cy="${by}" r="15" fill="var(--nokta,#ffc23d)"/>`;
      },
      anim: true,
    },
    tablo: {
      ask: () => ['Tabloyu düzelt', 'Duvar yamuk, ona güvenme'],
      start: p => p.v0,
      move: (m, q, d) => { const a = Math.atan2(m.y - 200, m.x - 200) - Math.atan2(d.y0 - 200, d.x0 - 200); let v = d.v0 + a * 1800 / Math.PI; v = ((v + 1800) % 3600 + 3600) % 3600 - 1800; return Math.round(cl(v, -900, 900)); },
      draw(q, v) {
        const a = (v == null ? q.p.v0 : v) / 10;
        return `<g transform="rotate(${q.p.w} 200 200)">${[-2, -1, 0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${i * 80 - 10}" y="-120" width="38" height="640" fill="rgba(253,246,230,.07)"/>`).join('')}</g><g transform="rotate(${a} 200 200)"><rect x="72" y="108" width="256" height="184" rx="8" fill="${ME}"/><rect x="92" y="128" width="216" height="144" fill="#fff0cc"/><circle cx="258" cy="164" r="17" fill="#ffc23d"/><path d="M92 272l62-84 44 52 30-34 80 66z" fill="#23745f"/></g>${q.sol != null ? line(40, 200, 360, 200, OK, 5, 'stroke-dasharray="3 13"') : ''}`;
      },
    },
  };
  /* sonradan eklenen işler */
  const at2 = (m, a = 0, b = 400) => enc(cl(m.x, a, b), cl(m.y, a, b));
  const halka = (v, c) => { const [x, y] = dec(v); return `<circle cx="${x}" cy="${y}" r="25" fill="none" stroke="${c}" stroke-width="7"/><circle cx="${x}" cy="${y}" r="6" fill="${c}"/>`; };
  const ikisi = (q, v) => (q.sol != null && v != null ? `<path d="M${dec(v).join(' ')}L${dec(q.sol).join(' ')}" stroke="${INK}" stroke-width="4" stroke-dasharray="3 11" stroke-linecap="round"/>` : '') + (v != null ? halka(v, ME) : '') + (q.sol != null ? halka(q.sol, OK) : '');
  const cubuk = (v, n, yaz, dogru) => { const x = 30 + v / n * 340, ko = 'stroke="var(--kon,#10201d)" stroke-width="12" paint-order="stroke"'; return dogru ? text(200, 190, 110, yaz, ME, ko) + text(200, 262, 46, dogru, OK, ko) : text(200, 190, 120, yaz, yaz === '?' ? DIM : ME) + line(30, 320, 370, 320, DIM, 14) + line(30, 320, x, 320, ME, 14) + `<circle cx="${x}" cy="320" r="24" fill="${ME}"/>`; };
  const SEK = [['Yıldız', (x, y, c) => `<path transform="translate(${x} ${y})" d="M0-34l10 21 23 3-17 16 4 23L0 18l-20 11 4-23-17-16 23-3z" fill="${c}"/>`], ['Kare', (x, y, c) => `<rect x="${x - 25}" y="${y - 25}" width="50" height="50" rx="5" fill="${c}"/>`], ['Üçgen', (x, y, c) => `<path d="M${x} ${y - 30}l32 54h-64z" fill="${c}"/>`], ['Daire', (x, y, c) => `<circle cx="${x}" cy="${y}" r="28" fill="${c}"/>`]];
  const SRK = ['#ffc23d', '#6fe3d2', '#ff8f6b', '#c4a2ff'];
  const araba = (x, c, o = 1) => `<g transform="translate(${x} 262)" opacity="${o}"><path d="M-34 0v-16l12-3 9-15h24l12 15 12 4v15z" fill="${c}"/><circle cx="-17" cy="1" r="9" fill="#10201d" stroke="${INK}" stroke-width="4"/><circle cx="18" cy="1" r="9" fill="#10201d" stroke="${INK}" stroke-width="4"/></g>`;
  Object.assign(D, {
    kes: {
      ask: () => ['İki eşit parçaya böl', 'Kesiği kaydır, iki yanın alanı aynı olsun'],
      move: m => Math.round(cl(m.x, 0, 400) * 10),
      draw(q, v) { const X = v == null ? 200 : v / 10; return `<path d="M${q.p.g.map(p => p.join(' ')).join('L')}z" fill="${INK}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>${line(X, 14, X, 386, v == null ? DIM : ME, 8, v == null ? 'stroke-dasharray="4 16"' : '')}${q.sol != null ? line(q.sol / 10, 14, q.sol / 10, 386, OK, 6, 'stroke-dasharray="4 14"') : ''}`; },
    },
    yer: {
      ask: (p, s, g) => (s === 'show' ? ['Yerlerini aklında tut', 'Dört şekil birazdan kaybolacak, birini soracağız'] : [`${SEK[g.a][0]} neredeydi?`, 'Tam yerine dokun']),
      move: m => at2(m),
      draw(q, v, o) { return (q.s ? q.s.l.map(([x, y], i) => `<g opacity="${o.stage === 'rev' && i !== q.a ? .25 : 1}">${SEK[i][1](x, y, SRK[i])}</g>`).join('') : v == null ? SEK[q.a][1](200, 200, 'none').replace('fill="none"', `fill="none" stroke="${DIM}" stroke-width="6" stroke-dasharray="4 13" stroke-linecap="round"`) : '') + ikisi(q, v); },
    },
    ayna: {
      ask: () => ['Aynadaki yerini bul', 'Çizgi ayna: sarı noktanın görüntüsü nereye düşer?'],
      move: m => at2(m),
      draw(q, v) { const { m, x, y } = q.p; return `<g transform="rotate(${m} 200 200)">${line(-40, 200, 440, 200, INK, 9)}${line(-40, 209, 440, 209, 'rgba(253,246,230,.18)', 9)}</g><circle cx="${x}" cy="${y}" r="17" fill="var(--nokta,#ffc23d)"/>${ikisi(q, v)}`; },
    },
    merkez: {
      ask: () => ['Merkezi bul', 'Bu yay bir dairenin parçası. Dairenin ortası nerede?'],
      move: m => at2(m),
      draw(q, v) { const { r, a, b } = q.p, c = q.sol != null && dec(q.sol); return `${c ? `<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="none" stroke="${DIM}" stroke-width="5" stroke-dasharray="3 13" stroke-linecap="round"/>` : ''}<path d="M${a.join(' ')}A${r} ${r} 0 0 1 ${b.join(' ')}" fill="none" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>${ikisi(q, v)}`; },
    },
    ip: {
      ask: () => ['İpi düzelt', 'Kıvrımlı ip gerilse ne kadar uzun olur?'],
      move: m => Math.round(cl(m.x - 20, 10, 360)),
      draw(q, v) { const L = v == null ? 34 : v; return `<path d="M${q.p.xy.map(p => p.join(' ')).join('L')}" fill="none" stroke="${INK}" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>${line(20, 312, 20 + L, 312, ME, 13)}<circle cx="${20 + L}" cy="312" r="21" fill="${ME}"/>${q.sol != null ? line(20, 362, 20 + q.sol, 362, OK, 13) : ''}`; },
    },
    bardak: {
      ask: () => ['Suyu eşitle', 'Sağdaki bardağa soldaki kadar su koy'],
      move: m => Math.round(cl(340 - m.y, 0, 260) * 10),
      draw(q, v) {
        const { w, h, b, t } = q.p, y = (v == null ? 0 : v) / 10, en = z => b / 2 + (t - b) * z / 520, C = 292, su = z => `M${C - b / 2} 340L${C - en(z)} ${340 - z}h${2 * en(z)}L${C + b / 2} 340z`;
        return `<rect x="${98 - w / 2}" y="${340 - h}" width="${w}" height="${h}" fill="#5cb8ff"/><path d="M${98 - w / 2} 76v264h${w}v-264" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><path d="${su(y)}" fill="${ME}"/>${v == null ? `<path d="M${C} 300v-90m-24 26l24-26 24 26" fill="none" stroke="${DIM}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>` : ''}<path d="M${C - t / 2} 80L${C - b / 2} 340h${b}L${C + t / 2} 80" fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/>${q.sol != null ? line(C - en(q.sol / 10) - 16, 340 - q.sol / 10, C + en(q.sol / 10) + 16, 340 - q.sol / 10, OK, 7) : ''}`;
      },
    },
    dolu: {
      ask: (p, s) => (s === 'show' ? ['Ne kadarı dolu?', 'Boyalı yerin yüzdesini tahmin et'] : ['Yüzde kaçı doluydu?', 'Yüzdeyi çubukta ayarla']),
      move: m => Math.round(cl((m.x - 30) / 340, 0, 1) * 100),
      draw(q, v, o) {
        const rev = o.stage === 'rev', kare = q.s ? `<rect x="20" y="20" width="360" height="360" rx="10" fill="var(--saat,rgba(253,246,230,.12))"/>${q.s.c.map(i => `<rect x="${20 + i % 12 * 30}" y="${20 + Math.floor(i / 12) * 30}" width="30.5" height="30.5" fill="${rev ? 'rgba(92,184,255,.35)' : '#5cb8ff'}"/>`).join('')}` : '';
        return o.stage === 'show' ? kare : kare + cubuk(v == null ? 50 : v, 100, v == null ? '?' : '%' + v, rev ? `Doğrusu %${q.sol}` : '');
      },
    },
    saat: {
      ask: p => ['Tek kollu saat', `Akrebi tam ${String(p.h).padStart(2, '0')}.${String(p.t % 60).padStart(2, '0')} yerine getir`],
      move: m => Math.round((Math.atan2(m.x - 200, 200 - m.y) / (2 * Math.PI) * 720 + 720) % 720) % 720,
      draw(q, v) { const kol = (t, c, w, more = '') => `<g transform="rotate(${t / 2} 200 200)">${line(200, 200, 200, 84, c, w, more)}</g>`; return `<circle cx="200" cy="200" r="176" fill="var(--saat,rgba(253,246,230,.08))" stroke="${INK}" stroke-width="9"/>${text(200, 66, 34, '12')}${v == null ? kol(0, DIM, 15) : kol(v, ME, 17)}${q.sol != null ? kol(q.sol, OK, 7, 'stroke-dasharray="4 13"') : ''}<circle cx="200" cy="200" r="13" fill="${INK}"/>`; },
    },
    bant: {
      ask: () => ['Banttan sekecek', 'Top üst banda çarpıp aşağı iner. Alt çizgide nereye gelir?'],
      move: m => Math.round(cl(m.x, 0, 400)),
      anim: true,
      draw(q, v, o) {
        const { x0, y0, x1, y1 } = q.p, u = q.r ? Math.min(1, o.t * 5) : 0, tam = q.r ? y0 - 40 + 300 : 1, yol = q.r ? y0 - y1 + u * (tam - (y0 - y1)) : y0 - y1, ust = yol <= y0 - 40;
        const bx = !q.r ? x1 : ust ? x0 + (q.r.xb - x0) * yol / (y0 - 40) : q.r.xb + (q.sol - q.r.xb) * (yol - (y0 - 40)) / 300, by = !q.r ? y1 : ust ? y0 - yol : 40 + yol - (y0 - 40);
        return `<rect x="6" y="40" width="388" height="300" fill="rgba(47,174,102,.22)"/>${line(6, 34, 394, 34, 'var(--nokta,#ffc23d)', 13)}${line(6, 340, 394, 340, INK, 8)}<path d="M${x0} ${y0}L${q.r && !ust ? `${q.r.xb} 40L` : ''}${bx} ${by}" fill="none" stroke="${q.r ? OK : INK}" stroke-width="6" stroke-dasharray="3 14" stroke-linecap="round"/>${v != null ? pinAt(v, 338, ME) : ''}<circle cx="${bx}" cy="${by}" r="14" fill="#fff"/>`;
      },
    },
    tunel: {
      ask: () => ['Tünelden ne zaman çıkar?', 'Basılı tut, araba gitsin. Çıkacağı an bırak'],
      hold: true, canli: true, gizli: true,
      draw(q, v, o) {
        const { t, e } = q.p, X = u => 40 + 320 * u, rev = q.sol != null, u = rev ? (v == null ? 0 : Math.min(1.07, v / t)) : o.hold ? o.ms / t : 0;
        return `<circle cx="330" cy="70" r="26" fill="var(--nokta,#ffc23d)" opacity=".9"/>${line(6, 276, 394, 276, INK, 10)}${rev || u < e ? araba(X(u), ME) : ''}<path d="M${X(e) + 6} 272v-66q0-44 44-44H${X(1) - 10}v110z" fill="${rev ? 'rgba(143,99,192,.4)' : '#8f63c0'}"/><path d="M${X(1) - 10} 156v116" stroke="${rev ? OK : INK}" stroke-width="9" stroke-linecap="round"/>${rev ? '' : text(200, 350, 34, o.hold ? 'Çıkacağı an bırak' : 'BASILI TUT', o.hold ? INK : ME)}`;
      },
    },
    ritim: {
      ask: p => ['Ritmi sürdür', `Işık ${p.k} kez yanar, sonra söner. ${p.n}. vuruşta bırak`],
      hold: true, canli: true, gizli: true,
      draw(q, v, o) {
        const { T, k, n } = q.p, rev = q.sol != null, i = o.hold ? Math.floor(o.ms / T) : 0, yan = o.hold && i >= 1 && i <= k && o.ms - i * T < 190, X = j => 200 + (j - (n + 1) / 2) * 44;
        const son = rev ? n : Math.min(i, k), top = Array.from({ length: n }, (_, j) => `<circle cx="${X(j + 1)}" cy="320" r="${j + 1 === n ? 16 : 12}" fill="${!rev && j < son ? ME : j + 1 === n ? (rev ? OK : 'none') : DIM}" stroke="${j + 1 === n ? (rev ? OK : 'var(--nokta,#ffc23d)') : 'none'}" stroke-width="6"/>`).join('');
        return `<circle cx="200" cy="150" r="${yan ? 112 : 100}" fill="${yan ? ME : 'var(--saat,rgba(253,246,230,.12))'}" stroke="${ME}" stroke-width="8"/>${rev ? text(200, 168, 54, v == null ? '–' : (v / T).toFixed(1).replace('.', ','), ME) : o.hold ? text(200, 176, 80, yan ? i : i > k ? '?' : '', '#10201d', i > k ? `style="fill:${INK}"` : '') : text(200, 162, 32, 'BASILI TUT')}${top}${rev && v != null ? `<path d="M${X(cl(v / T, .4, n + .7))} 346l-12 24h24z" fill="${ME}"/>` : ''}`;
      },
    },
    balon: {
      ask: (p, s) => (s === 'show' ? ['Balonun boyunu ezberle', 'Birazdan sönecek'] : ['Aynı boya kadar şişir', 'Basılı tut, tam boyunda bırak. Fazlası patlar']),
      hold: true, canli: true, bitti: (q, ms) => sis(q.p, ms) >= PAT,
      draw(q, v, o) {
        const rev = o.stage === 'rev', r = o.stage === 'show' ? q.s.r : rev ? (v == null ? 0 : sis(q.p, v)) : o.hold ? Math.min(PAT, sis(q.p, o.ms)) : 22, c = o.stage === 'show' ? '#ff8f6b' : ME, pat = r >= PAT;
        const b = !r ? '' : pat ? Array.from({ length: 10 }, (_, i) => `<g transform="rotate(${i * 36} 200 196)">${line(200, 120, 200, 58, c, 12)}</g>`).join('') + text(200, 214, 60, 'PAT!') : `<circle cx="200" cy="196" r="${r}" fill="${c}"/><ellipse cx="${200 - r * .36}" cy="${196 - r * .42}" rx="${r * .16}" ry="${r * .24}" fill="rgba(255,255,255,.5)" transform="rotate(35 ${200 - r * .36} ${196 - r * .42})"/><path d="M200 ${194 + r}l-9 16h18z" fill="${c}"/>`;
        return `${b}${rev ? `<circle cx="200" cy="196" r="${q.s.r}" fill="none" stroke="${OK}" stroke-width="6" stroke-dasharray="4 14" stroke-linecap="round"/>` : o.stage === 'play' && !o.hold ? text(200, 300, 38, 'BASILI TUT', ME) : ''}`;
      },
    },
  });
  D.denge.anim = true;
  MP.goz.D = D;

  MP.ui.goz = {
    mount(el, api) {
      const F = MP.pano(el, api, { cls: 'pn-goz', center: '<div class="pn-ask"><b></b><span></span></div>' });
      let v = null, key = '', raf = 0;
      const W = F.display ? [{ b: F.$('.pn-ask'), i: 0, view: true }] : F.P;
      W.forEach(x => {
        const box = document.createElement('div'); box.className = 'pn-a';
        box.innerHTML = `<svg viewBox="0 0 400 400" role="img" aria-label="Oyun alanı"></svg>${x.view ? '' : '<button type="button" class="big pn-ok">Tamam</button>'}`;
        if (x.view) x.b.after(box); else x.b.append(box);
        x.svg = box.firstChild; x.ok = box.querySelector('.pn-ok'); x.val = null;
        if (x.view) return;
        x.free = () => v && v.g.stage === 'play' && x.id && !v.g.done.includes(x.id);
        x.give = () => { if (x.free() && x.val != null) F.send(x, { t: 'olc', v: x.val }); };
        x.ok.onclick = x.give;
        MP.surukle(x.svg, 400, 400, {
          down(m) { if (!x.free()) return false; const q = D[v.g.kind]; if (q.hold) { x.t0 = performance.now(); x.hold = true; } else { x.d = { x0: m.x, y0: m.y, v0: x.val == null && q.start ? q.start(v.g.p) : x.val }; x.val = q.move(m, v.g, x.d); } paint(x); },
          move(m) { if (x.hold || !x.free()) return; x.val = D[v.g.kind].move(m, v.g, x.d); paint(x); },
          up() { if (x.hold) { x.hold = false; const t = Math.round(performance.now() - x.t0); if (t >= 250) { x.val = t; x.give(); } } paint(x); },
        });
      });
      const len = g => (g.stage === 'rev' ? 5500 : g.stage === 'show' ? MP.goz.K[g.kind].ms : v.cfg.time * 1000);
      function paint(x) {
        const g = v.g, rev = g.stage === 'rev', t = cl(1 - (g.deadline - api.now()) / len(g), 0, 1), done = !x.view && g.done.includes(x.id);
        const val = x.view ? (rev ? (g.best ? g.ans[g.best] : g.sol) : null) /* tahta: en yakın tahmin, doğrusunun yanında */ : rev ? (x.id && g.ans[x.id] != null ? g.ans[x.id] : null) : x.val;
        // cevap verilince işaret gizlenir: rakip bakıp kopyalayamasın
        x.svg.innerHTML = D[g.kind].draw(g, done && !rev ? null : val, { stage: g.stage, t: MP.sakin() && rev ? 1 : t, hold: x.hold, ms: x.hold ? performance.now() - x.t0 : 0 });
        if (x.view) return;
        x.ok.hidden = !!D[g.kind].hold || g.stage !== 'play'; x.ok.disabled = done || x.val == null;
        x.r.classList.toggle('done', done && !rev); x.r.classList.toggle('on', rev && g.best === x.id);
        if (rev) { const r = g.got[x.id]; r ? F.st(x, `${r.say} · +${r.pts}`, r.pts >= 50 ? 'ok' : 'no') : F.st(x, ''); }
        else F.st(x, done ? 'Cevabın alındı' : '');
      }
      // süre bitmeden az önce, ayarlanmış ama onaylanmamış değer kendiliğinden gönderilir
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (!v) return;
        const g = v.g;
        if (D[g.kind].anim && g.stage !== 'play') W.forEach(paint);
        if (D[g.kind].canli) W.forEach(x => { if (!x.hold) return; const ms = performance.now() - x.t0; if (D[g.kind].bitti && D[g.kind].bitti(g, ms)) { x.hold = false; x.val = Math.round(ms); x.give(); } paint(x); });
        if (g.stage === 'play' && g.deadline - api.now() < 350 && key !== 'x' + g.round) { key = 'x' + g.round; W.forEach(x => { if (x.view) return; if (x.hold) { x.hold = false; x.val = Math.round(performance.now() - x.t0); } x.give(); }); }
      };
      loop();
      return {
        update(nv) {
          v = nv; const g = v.g, rev = g.stage === 'rev', k = g.round + g.stage;
          if (g.stage !== 'rev' && key !== k && key !== 'x' + g.round) { if (g.stage === 'show' || !MP.goz.K[g.kind].ms) W.forEach(x => { x.val = null; x.hold = false; }); key = k; }
          F.sync(v, rev || !g.done.length, `Tur ${g.round} / ${g.n}`, '', p => (rev ? `<i class="sb-p">${MP.esc((g.got[p.id] || {}).say || '')} +${(g.got[p.id] || {}).pts || 0}</i>` : g.done.includes(p.id) ? '<i class="sb-ok">Hazır</i>' : ''));
          F.clock.set(g.deadline, len(g)); F.clock.gizle(g.stage === 'play' && D[g.kind].gizli);
          const [a, b] = D[g.kind].ask(g.p, g.stage, g), w = rev && g.best && v.players.find(p => p.id === g.best);
          F.$('.pn-ask b').textContent = a; F.$('.pn-ask span').textContent = rev ? (w ? `En yakın: ${w.name}` : v.players.length > 1 ? 'Bu tur eşit' : '') : b;
          W.forEach(paint);
        },
        destroy() { cancelAnimationFrame(raf); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
