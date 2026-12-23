// Göz Kararı: her turda başka bir ölçme işi. Cetvel, saat, hesap yok; en yakın tahmin en çok puanı alır.
// On iş var (K): çizgi bölme, açı, alan, nokta sayma, renk hatırlama, süre tutma, uzunluk hatırlama, denge, düşen top, tabloyu düzeltme.
// Tur: göster (show; bazı işlerde) → yap (play) → sonuç (rev). Cevap tek sayıdır; uzaklığı ve puanı burada hesaplanır.
// Gizlilik: s (sadece gösterme anında), sol ve r (sadece sonuçta) istemciye gider; p her zaman görünür.
(function (G) {
  const MP = G.MP, R = MP.R;
  const int = (rnd, a, b) => a + Math.floor(rnd() * (b - a + 1));
  const near = (d, tol) => Math.round(100 * Math.max(0, 1 - Math.max(0, Math.abs(d) - tol * .015) / tol)); // çok küçük fark tam puan sayılır
  // make(rnd) → { p, s?, sol, r? };  d(v, q) → işaretli fark;  tol: puanın sıfırlandığı fark;  say(d) → sonuç yazısı
  const pct = (d, a, b) => (Math.abs(d) < 1 ? 'Tam isabet' : `%${Math.abs(Math.round(d))} ${d > 0 ? a : b}`);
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
    sure: { tol: 2500, make: rnd => { const t = int(rnd, 6, 18) * 500; return { p: { t }, sol: t }; }, d: (v, q) => v - q.sol, say: d => (Math.abs(d) < 40 ? 'Tam isabet' : `${(Math.abs(d) / 1000).toFixed(2).replace('.', ',')} sn ${d > 0 ? 'geç' : 'erken'}`) },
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
  };
  const RANGE = { bol: [0, 1000], aci: [0, 359], alan: [100, 1000], nokta: [0, 200], renk: [0, 359], sure: [1, 60000], boy: [10, 360], denge: [0, 1000], top: [0, 400], tablo: [-900, 900] };
  MP.goz = { K, near, RANGE };

  function deal(st, ctx) {
    // Bütün işler bir kez gelmeden aynısı gelmez
    if (st.kinds.length >= Object.keys(K).length) st.kinds = [];
    const kind = MP.pickOne(Object.keys(K).filter(k => !st.kinds.includes(k)), ctx.rnd), m = K[kind].make(ctx.rnd);
    st.kinds.push(kind);
    Object.assign(st, { kind, q: { p: m.p, s: m.s || null, sol: m.sol, r: m.r || null }, ans: {}, got: {}, best: null });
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
    id: 'goz', title: 'Göz Kararı', min: 1, max: MP.MAXP, yerel: 2, teams: 'off',
    settings: { rounds: { def: 8, opts: [5, 8, 10] }, time: { def: 20, opts: [15, 20, 30] } },
    rules: cfg => [
      'Her turda başka bir iş gelir: çizgiyi böl, açıyı aç, noktaları say, rengi hatırla, süreyi tut.',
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
      if (st.stage === 'show') v.s = st.q.s;
      if (rev) Object.assign(v, { sol: st.q.sol, r: st.q.r, s: st.q.s, ans: st.ans, got: st.got, best: st.best });
      return v;
    },
    done: st => !!st.over,
    result(st, ctx) { const r = MP.ranking(ctx, st.stats); r.rows.forEach(x => { x.alt = `${x.ok} turda en yakın`; }); return r; },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  /* ---------------- çizim: her iş 400×400 alanda ----------------
     draw(q, v, o) → svg içi; q = { p, s, sol, r }; v = oyuncunun değeri (null: dokunmadı); o = { stage, t: 0–1 aşama ilerlemesi }
     move({x,y}, q, d) → yeni değer; d = { x0, y0, v0 } sürüklemenin başı */
  const ME = 'rgb(var(--pc))', OK = '#6fe39b', INK = 'var(--ink)', DIM = 'rgba(253,246,230,.28)';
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
        return `${dots}${text(200, 190, 120, v == null ? '?' : v, v == null ? DIM : ME, o.stage === 'rev' ? 'stroke="#10201d" stroke-width="12" paint-order="stroke"' : '')}${o.stage === 'rev' ? text(200, 262, 46, `Doğrusu ${q.sol}`, OK, 'stroke="#10201d" stroke-width="12" paint-order="stroke"') : ''}${rev ? '' : `${line(30, 320, 370, 320, DIM, 14)}${line(30, 320, x, 320, ME, 14)}<circle cx="${x}" cy="320" r="24" fill="${ME}"/>`}`;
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
      hold: true,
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
        const box = ([p, m]) => { const s = 24 + m * 7, bx = 30 + p * .34; return `<rect x="${bx - s / 2}" y="${222 - s}" width="${s}" height="${s}" rx="6" fill="var(--sun)"/>${text(bx, 222 - s / 2 + 8, 24, m, '#10201d')}`; };
        return `${line(20, 330, 380, 330, DIM, 8)}<g transform="rotate(${a.toFixed(2)} ${x} 236)">${line(30, 230, 370, 230, INK, 14)}${q.p.w.map(box).join('')}${q.sol != null ? line(30 + q.sol * .34, 216, 30 + q.sol * .34, 244, OK, 7) : ''}</g><path d="M${x} 238l34 88h-68z" fill="${v == null ? DIM : ME}"/>`;
      },
    },
    top: {
      ask: () => ['Top nereye düşecek?', 'Yolunu gözünde tamamla, yeri işaretle'],
      move: m => Math.round(cl(m.x, 0, 400)),
      draw(q, v, o) {
        const A = q.p.xy, B = q.r ? q.r.xy : [], n = o.stage === 'show' ? Math.min(A.length - 1, Math.floor(o.t * 1.15 * A.length)) : A.length - 1, k = q.r ? Math.min(B.length - 1, Math.floor(o.t * 6 * B.length)) : -1;
        const dots = (l, c) => l.map(([x, y], i) => (i % 2 ? '' : `<circle cx="${x}" cy="${y}" r="4.5" fill="${c}"/>`)).join(''), [bx, by] = k >= 0 ? B[k] : A[n];
        return `${line(6, 356, 394, 356, INK, 10)}${dots(A.slice(0, n + 1), DIM)}${k >= 0 ? dots(B.slice(0, k + 1), OK) : ''}${v != null ? pinAt(v, 352, ME) : ''}<circle cx="${bx}" cy="${by}" r="15" fill="var(--sun)"/>`;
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
        x.svg.innerHTML = D[g.kind].draw(g, done && !rev ? null : val, { stage: g.stage, t: MP.sakin() && rev ? 1 : t, hold: x.hold });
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
        if (g.stage === 'play' && g.deadline - api.now() < 350 && key !== 'x' + g.round) { key = 'x' + g.round; W.forEach(x => { if (x.view) return; if (x.hold) { x.hold = false; x.val = Math.round(performance.now() - x.t0); } x.give(); }); }
      };
      loop();
      return {
        update(nv) {
          v = nv; const g = v.g, rev = g.stage === 'rev', k = g.round + g.stage;
          if (g.stage !== 'rev' && key !== k && key !== 'x' + g.round) { if (g.stage === 'show' || !MP.goz.K[g.kind].ms) W.forEach(x => { x.val = null; x.hold = false; }); key = k; }
          F.sync(v, rev || !g.done.length, `Tur ${g.round} / ${g.n}`, '', p => (rev ? `<i class="sb-p">${MP.esc((g.got[p.id] || {}).say || '')} +${(g.got[p.id] || {}).pts || 0}</i>` : g.done.includes(p.id) ? '<i class="sb-ok">Hazır</i>' : ''));
          F.clock.set(g.deadline, len(g));
          const [a, b] = D[g.kind].ask(g.p, g.stage), w = rev && g.best && v.players.find(p => p.id === g.best);
          F.$('.pn-ask b').textContent = a; F.$('.pn-ask span').textContent = rev ? (w ? `En yakın: ${w.name}` : v.players.length > 1 ? 'Bu tur eşit' : '') : b;
          W.forEach(paint);
        },
        destroy() { cancelAnimationFrame(raf); F.clock.stop(); },
      };
    },
    result: v => MP.resultHTML(v),
  };
})(globalThis);
