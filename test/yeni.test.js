// Blok Savaşı, Gökdelen, Kasa Soygunu, Ters Köşe: kurallar, gizlilik ve tek başına oyun. node test/yeni.test.js
const assert = require('assert');
require('../mp/core.js'); require('../mp/quiz.js'); ['blok', 'kule', 'kasa', 'ters'].forEach(k => require('../mp/games/' + k + '.js'));
const MP = globalThis.MP;

function kur(game, n, cfg = {}, local = true) {
  const r = new MP.Room({ code: local ? '' : 'K7M2Q', game, cfg, local }), ids = Array.from({ length: n }, (_, i) => r.join({ name: 'Oyuncu ' + (i + 1) }, 0).pid);
  let seq = 0; const T = { r, ids, now: 1000, st: () => r.state };
  T.go = () => { r.cmd(ids[0], { t: 'start' }, T.now); r.cmd(ids[0], { t: 'go' }, T.now); return T; };
  T.act = (i, m) => r.cmd(ids[i], Object.assign({}, m, local ? { as: ids[i] } : {}), T.now);
  T.next = () => { T.now = r.deadline(); r.tick(T.now); return T; };
  T.sc = i => r.find(ids[i]).score; T.view = i => r.view(i < 0 ? 'L' : ids[i], T.now);
  void seq; return T.go();
}
const J = o => JSON.parse(JSON.stringify(o));

/* ---------------- Blok Savaşı ---------------- */
{
  const { SEK, N, koy, sigar, yer } = MP.blok, bos = () => Array(N * N).fill(0), s = t => SEK.findIndex(q => q.w === t[0] && q.h === t[1] && q.k.length === t[0] * t[1]);
  assert.strictEqual(SEK.length, 37); SEK.forEach(q => assert(q.k.every(([x, y]) => x < q.w && y < q.h)));
  let b = bos(); b = koy(b, s([5, 1]), 0, 0).b; let r = koy(b, s([3, 1]), 5, 0); assert.strictEqual(r.sira, 1); assert(r.b.every(c => !c), 'dolan satır silinir');
  assert(!sigar(b, s([5, 1]), 0, 0) && !sigar(bos(), s([5, 1]), 4, 0) && sigar(bos(), s([5, 1]), 3, 0));
  // satır ve sütun aynı anda
  b = bos(); for (let i = 0; i < 7; i++) { b[i + 7 * N] = 1; b[7 + i * N] = 1; } r = koy(b, s([1, 1]), 7, 7); assert.strictEqual(r.sira, 2); assert.strictEqual(r.sil.length, 15); assert(r.b.every(c => !c));

  const T = kur('blok', 2); assert.strictEqual(T.st().stage, 'hazir'); assert(T.act(0, { t: 'koy', i: 0, x: 0, y: 0 }).err, 'sayım bitmeden konmaz');
  T.next(); const [a, c] = T.ids.map(id => T.st().P[id]); assert.deepStrictEqual(a.t, c.t, 'iki oyuncuya aynı parçalar');
  assert(T.act(0, { t: 'koy', i: 3, x: 0, y: 0 }).err && T.act(0, { t: 'koy', i: 0, x: 0.5, y: 0 }).err && T.act(0, { t: 'koy', i: 0, x: 8, y: 0 }).err && T.act(0, { t: 'koy', i: '0', x: 0, y: 0 }).err);
  // iki sıra birden: rakibe moloz
  const tek = s([1, 1]); a.b = bos(); for (let i = 0; i < 7; i++) { a.b[i + 7 * N] = 1; a.b[7 + i * N] = 1; } a.b[0] = 2; a.t = [tek, tek, tek];
  assert(!T.act(0, { t: 'koy', i: 0, x: 7, y: 7 }).err); assert.strictEqual(T.sc(0), 1 + 5 * 2 * 3); assert.strictEqual(c.b.filter(v => v === 9).length, 2, 'iki moloz'); assert.strictEqual(c.gel.n, 2);
  assert(T.act(0, { t: 'koy', i: 0, x: 1, y: 1 }).err, 'aynı parça iki kez konmaz');
  // yer kalmadı: ceza, boş tahta, oyun sürer
  a.b = Array(N * N).fill(0).map((_, i) => ((i + Math.floor(i / N)) % 2 ? 1 : 0)); a.b[0] = 0; a.t = [tek, s([3, 3]), -1]; const once = T.sc(0);
  assert(!T.act(0, { t: 'koy', i: 0, x: 0, y: 0 }).err); assert.strictEqual(a.pat.id, 1); assert(a.b.every(v => !v)); assert.strictEqual(T.sc(0), Math.max(0, once + 1 - 40)); assert.strictEqual(T.st().stage, 'play');
  T.next(); assert.strictEqual(T.st().stage, 'son'); T.next(); assert.strictEqual(T.r.phase, 'over');

  // moloz hiçbir zaman sıra tamamlamaz; rastgele uzun oyunlar kurala uyar
  for (let g = 0; g < 40; g++) {
    const Q = kur('blok', g % 3 ? 2 : 1); Q.next(); let el = 0;
    while (Q.st().stage === 'play' && el++ < 400) {
      const i = el % Q.ids.length, p = Q.st().P[Q.ids[i]], l = []; p.t.forEach((v, j) => { if (v >= 0) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (sigar(p.b, v, x, y)) l.push({ t: 'koy', i: j, x, y }); });
      assert(l.length, 'oynanacak yer hep vardır (yoksa tahta patlamış olmalı)');
      l.sort((x, y) => koy(p.b, p.t[y.i], y.x, y.y).sira - koy(p.b, p.t[x.i], x.x, x.y).sira); const m = koy(p.b, p.t[l[0].i], l[0].x, l[0].y).sira ? l[0] : l[Math.floor(Math.random() * l.length)];
      assert(!Q.act(i, m).err); Q.ids.forEach(id => { const b = Q.st().P[id].b; for (let k = 0; k < N; k++) assert(!Array.from({ length: N }, (_, j) => b[k * N + j]).every(Boolean) && !Array.from({ length: N }, (_, j) => b[j * N + k]).every(Boolean), 'dolu sıra kalmaz'); });
      assert(Q.ids.every((_, k) => Q.sc(k) >= 0));
    }
    if (Q.ids.length === 1) { assert.strictEqual(Q.st().stage, 'son', 'tek başına oyun yer bitince biter'); assert(!Q.st().P[Q.ids[0]].t.some(v => v >= 0 && yer(Q.st().P[Q.ids[0]].b, v))); Q.next(); assert.strictEqual(Q.r.phase, 'over'); assert.strictEqual(Q.r.result.rows.length, 1); }
  }
}

/* ---------------- Gökdelen ---------------- */
{
  const { kay, birak, yeni, A, W0, TAM } = MP.kule;
  for (let n = 0; n < 60; n += 7) for (let t = 0; t < 5; t += .013) assert(Math.abs(kay(t, n)) <= A + 1e-6);
  assert.strictEqual(kay(0, 0), -A); assert.strictEqual(kay(0, 1), A);
  let p = yeni(); birak(p, TAM, false); assert.strictEqual(p.n, 1); assert.strictEqual(p.w, W0); assert.strictEqual(p.x, 0, 'tam oturan ortaya çekilir');
  birak(p, 200, false); assert.strictEqual(p.w, W0 - 200); assert.strictEqual(p.x, 100); assert.strictEqual(p.per, 0);
  const w = p.w; for (let i = 0; i < 3; i++) birak(p, p.x, false); assert.strictEqual(p.w, w + 70, 'üç tam üst üste genişletir');
  const n = p.n; birak(p, 990, false); assert.strictEqual(p.ev.t, 'bos'); assert.strictEqual(p.n, n - 4); assert(p.w >= 520);
  p = yeni(); birak(p, 1000, false); assert.strictEqual(p.n, 0, 'yerden aşağı inmez');

  const T = kur('kule', 2, { hedef: 20 }); assert(T.act(0, { t: 'birak', v: 0, s: 0 }).err); T.next();
  assert(!T.act(0, { t: 'birak', v: 0, s: 0 }).err); assert(T.act(0, { t: 'birak', v: 0, s: 0 }).err, 'aynı kat iki kez inmez'); assert(T.act(0, { t: 'birak', v: 1001, s: 1 }).err && T.act(0, { t: 'birak', v: .5, s: 1 }).err);
  T.act(1, { t: 'birak', v: 990, s: 0 }); assert.strictEqual(T.sc(1), 0);
  for (let i = 1; i < 20; i++) assert(!T.act(0, { t: 'birak', v: 0, s: i }).err);
  assert.strictEqual(T.st().stage, 'son'); assert.strictEqual(T.st().kim, T.ids[0]); assert(T.act(0, { t: 'birak', v: 0, s: 20 }).err); T.next(); assert.strictEqual(T.r.result.winner, T.ids[0]); assert.strictEqual(T.r.result.rows[0].pts, 20);

  const Q = kur('kule', 1); Q.next(); assert(!Q.r.deadline(), 'tek başına süre yok'); for (let i = 0; i < 25; i++) Q.act(0, { t: 'birak', v: 0, s: i }); Q.act(0, { t: 'birak', v: -1000, s: 25 }); assert.strictEqual(Q.st().stage, 'son'); Q.next(); assert.strictEqual(Q.r.result.rows[0].pts, 25);
}

/* ---------------- Kasa Soygunu ---------------- */
{
  const T = kur('kasa', 2, { rounds: 6 }), [a, b] = T.ids; let top = 0, roller = [];
  for (let t = 1; t <= 6; t++) {
    const st = T.st(), h = st.h, i = T.ids.indexOf(h); roller.push(i); assert.strictEqual(st.round, t); assert.strictEqual(st.stage, 'soz'); assert.strictEqual(new Set(st.kasa).size, 5);
    st.sira[a].forEach((v, k) => assert.notStrictEqual(v, st.sira[b][k], 'kasalar iki oyuncuda farklı yerde')); assert.deepStrictEqual(J(st.sira[a]).sort(), J(st.sira[b]).sort());
    assert(T.act(1 - i, { t: 'soz', v: st.kasa[0] }).err, 'bekçi söz veremez'); assert(T.act(i, { t: 'soz', v: 999 }).err); assert(T.act(i, { t: 'sec', v: st.kasa[0] }).err);
    assert(!T.act(i, { t: 'soz', v: t === 2 ? 0 : st.kasa[1] }).err); assert.strictEqual(T.st().stage, 'sec'); assert.strictEqual(T.view(-1).g.soz, t === 2 ? null : st.kasa[1]);
    assert(T.act(i, { t: 'sec', v: st.kasa[2] }).err, 'aynı ekranda 3-2-1 bitmeden basılmaz'); T.now += 3000;
    const ayni = t % 3 === 0, v = st.kasa[t % 5], w = ayni ? v : st.kasa[(t + 1) % 5]; if (t > 4) assert.strictEqual(st.kat, 2);
    assert(!T.act(i, { t: 'sec', v }).err); assert(T.act(i, { t: 'sec', v: w }).err, 'seçim değişmez');
    const g = T.view(-1).g; assert(!g.ans && !g.son && !JSON.stringify(g).includes('"ans"'), 'seçim açılışa kadar gizli'); assert(T.r.deadline() <= T.now + 1000, 'ötekine bir saniye kalır');
    const once = T.ids.map((_, k) => T.sc(k)); assert(!T.act(1 - i, { t: 'sec', v: w }).err); assert.strictEqual(T.st().stage, 'ac'); assert.strictEqual(T.view(-1).g.ans[h], v); top += v;
    assert.strictEqual(T.sc(ayni ? 1 - i : i) - once[ayni ? 1 - i : i], v); assert.strictEqual(T.sc(ayni ? i : 1 - i), once[ayni ? i : 1 - i]); T.next();
  }
  assert.deepStrictEqual(roller, [0, 1, 0, 1, 0, 1]); assert.strictEqual(T.r.phase, 'over'); assert.strictEqual(T.sc(0) + T.sc(1), top);
  // çevrimiçi: rakibin seçtiği belli ama ne seçtiği belli değil; süre biterse seçmeyen kaybeder
  const Q = kur('kasa', 2, {}, false); Q.next(); assert.strictEqual(Q.st().soz, null); const i = Q.ids.indexOf(Q.st().h); assert(!Q.act(1 - i, { t: 'sec', v: Q.st().kasa[4] }).err); const v = Q.view(i).g; assert.deepStrictEqual(v.done, [Q.ids[1 - i]]); assert(!('ans' in v));
  Q.next(); assert.strictEqual(Q.st().stage, 'ac'); assert.strictEqual(Q.st().son.kim, null); assert.strictEqual(Q.sc(0) + Q.sc(1), 0);
}

/* ---------------- Ters Köşe ---------------- */
{
  const { T: TUR, cevap, SERI } = MP.ters, say = {};
  for (const [k, t] of Object.entries(TUR)) for (let i = 0; i < 3000; i++) {
    const q = Object.assign({ t: k }, t.yap(Math.random)), c = t.coz(q); say[k] = (say[k] || 0) + 1;
    if (k === 'dur') { assert.strictEqual(c, -1); continue; }
    assert(c >= 0 && c < t.sik, k); if (q.c) assert.strictEqual(new Set(q.c).size, 4);
    if (k === 'renk' || k === 'sekil') assert.notStrictEqual(q.y, q.b, 'yazı ile renk hep çelişir');
    if (k === 'sayi') { const [a, b] = q.l; assert.notStrictEqual(a, b); if (q.m === 0) assert(q.l[c] === Math.max(a, b)); if (q.m === 1) assert(q.l[c] === Math.min(a, b)); if (q.m === 2) assert.strictEqual(c, q.iri); if (q.m === 3) assert.notStrictEqual(c, q.iri); }
    if (k === 'tane') { assert.notStrictEqual(q.n, q.d); assert.strictEqual(q.c[c], q.m ? q.d : q.n); }
  }
  const T = kur('ters', 2, { time: 45 }); assert(T.act(0, { t: 'cvp', i: 0, l: [0] }).err); T.next(); const st = T.st(), dogru = (n, i) => st.soru.slice(i, i + n).map(q => TUR[q.t].coz(q));
  assert.deepStrictEqual(T.view(-1).g.S[T.ids[0]][0], T.view(-1).g.S[T.ids[1]][0], 'sorular aynı');
  T.now += 5000; assert(!T.act(0, { t: 'cvp', i: 0, l: dogru(7, 0) }).err); assert.strictEqual(st.P[T.ids[0]].i, 7); assert.strictEqual(T.sc(0), 5 * 10 + 2 * 20); assert(st.P[T.ids[1]].ters > T.now, 'yedi doğru rakibi ters çevirir'); assert.strictEqual(SERI, 7);
  assert(!T.act(0, { t: 'cvp', i: 5, l: dogru(4, 5) }).err); assert.strictEqual(st.P[T.ids[0]].i, 9, 'tekrar gelen cevaplar iki kez sayılmaz');
  assert(T.act(0, { t: 'cvp', i: 40, l: [0] }).err && T.act(0, { t: 'cvp', i: 9, l: Array(13).fill(0) }).err && T.act(0, { t: 'cvp', i: 9, l: [7] }).err && T.act(0, { t: 'cvp', i: 9, l: 'x' }).err);
  const q = st.soru[9], y = [0, 1, -1].find(v => v !== TUR[q.t].coz(q)), once = T.sc(0); T.act(0, { t: 'cvp', i: 9, l: [y] }); assert.strictEqual(T.sc(0), once - 5); assert.strictEqual(st.P[T.ids[0]].seri, 0);
  // insan hızından hızlı cevap işlenmez
  const Q = kur('ters', 1, { time: 45 }); Q.next(); for (let k = 0; k < 20; k++) { const p = Q.st().P[Q.ids[0]]; Q.act(0, { t: 'cvp', i: p.i, l: Q.st().soru.slice(p.i, p.i + 12).map(z => TUR[z.t].coz(z)) }); } assert(Q.st().P[Q.ids[0]].i <= 4);
  Q.next(); assert.strictEqual(Q.st().stage, 'son'); Q.next(); assert.strictEqual(Q.r.phase, 'over');
  // dur soruları ne çok ne az, art arda gelmez
  let dur = 0, hep = 0; for (let g = 0; g < 200; g++) { const Z = kur('ters', 1); let once = ''; Z.st().soru.forEach(s => { hep++; if (s.t === 'dur') { dur++; assert.notStrictEqual(once, 'dur'); } once = s.t; }); } assert(dur / hep > .02 && dur / hep < .12, 'dur oranı ' + dur / hep);
  void cevap;
}
console.log('yeni oyunlar: hepsi geçti');
