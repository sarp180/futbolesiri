// Göz Kararı, Hafızadan Çiz, Yörünge: puanlama, gizlilik, süre, kaydet/yükle. Çalıştır: node test/yaratici.test.js
const assert = require('assert');
globalThis.window = globalThis;
for (const f of ['../mp/core', '../mp/quiz', '../mp/games/goz', '../mp/games/ciz', '../mp/games/yorunge']) require(f + '.js');
const { MP } = globalThis;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = (game, cfg = {}, n = 2) => {
  const r = new MP.Room({ code: 'TEST1', game, cfg }, rnd), ids = Array.from({ length: n }, (_, i) => r.join({ name: 'O' + i }, 0).pid);
  assert.ok(!r.cmd(ids[0], { t: 'start' }, 0).err); const g = r.cmd(ids[0], { t: 'go' }, 0); assert.ok(!g.err, g.err);
  return { r, ids };
};
const score = (r, id) => r.find(id).score;
const reload = r => MP.Room.load(JSON.parse(JSON.stringify(r.save())), rnd); // sunucu uyuyup uyanınca

/* ---- Göz Kararı ---- */
{
  const { K, RANGE } = MP.goz;
  for (const [k, q] of Object.entries(K)) for (let i = 0; i < 300; i++) {
    const m = q.make(rnd), [lo, hi] = RANGE[k];
    assert.ok(m.sol >= lo && m.sol <= hi, `${k}: cevap ayarlanabilir aralıkta (${m.sol})`);
    assert.strictEqual(MP.goz.near(q.d(m.sol, m), q.tol), 100, k + ': doğru cevap tam puan');
    const far = (k === 'renk' ? [(m.sol + 180) % 360] : [lo, hi]).map(v => MP.goz.near(q.d(v, m), q.tol)); assert.ok(Math.min(...far) < 40, k + ': uzak değer az puan');
    assert.ok(!/NaN|undefined/.test(q.say(q.d(lo, m), m) + q.say(q.d(hi, m), m) + JSON.stringify(m)), k);
  }
  assert.ok(MP.goz.near(20, 100) > MP.goz.near(40, 100) && MP.goz.near(100, 90) === 0);

  let { r, ids: [a, b] } = mk('goz', { rounds: 10, time: 20 }); const seen = new Set();
  for (let i = 0; i < 10; i++) {
    const st = r.state, t = r.deadline(); seen.add(st.kind);
    if (st.stage === 'show') {
      assert.ok(st.kind === 'top' || r.view(a, 0).g.s); assert.ok(r.cmd(a, { t: 'olc', v: st.q.sol }, 0).err, 'gösterirken cevap verilemez');
      r.tick(t);
    }
    const g = r.view(a, 0).g; assert.ok(!('sol' in g) && !('s' in g) && !('ans' in g), 'cevap tur bitmeden gitmez');
    r = reload(r); const now = r.deadline() - 5000, before = score(r, a);
    assert.ok(r.cmd(a, { t: 'olc', v: 1e9 }, now).err); assert.ok(r.cmd(a, { t: 'olc', v: '5' }, now).err);
    assert.ok(!r.cmd(a, { t: 'olc', v: r.state.q.sol }, now).err); assert.ok(r.cmd(a, { t: 'olc', v: 1 }, now).err, 'bir kez');
    if (i % 2) r.cmd(b, { t: 'olc', v: MP.goz.RANGE[r.state.kind][1] }, now); else r.tick(r.deadline()); // biri cevap vermezse süre bitirir
    assert.strictEqual(r.state.stage, 'rev'); assert.strictEqual(score(r, a) - before, 100); assert.strictEqual(r.view(b, now).g.sol, r.state.q.sol);
    r.tick(r.deadline());
  }
  assert.strictEqual(seen.size, 10, 'oyun içinde aynı iş iki kez gelmez'); assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.winner, a);
  // art arda oynanan iki oyunda aynı işler dönmez
  assert.ok(Object.keys(K).length >= 22); const once = new Set(seen); r = reload(r); ['again', 'start', 'go'].forEach(t => assert.ok(!r.cmd(a, { t }, 0).err)); const ikinci = [];
  while (r.phase === 'play') { if (r.state.stage === 'rev') ikinci.push(r.state.kind); r.tick(r.deadline()); }
  assert.strictEqual(new Set(ikinci).size, 10); assert.ok(!ikinci.some(k => once.has(k)), 'ikinci oyunda hepsi yeni iş');
  // neyin sorulduğu ve cevap zamanından önce gitmez
  { const { r: q, ids } = mk('goz', { rounds: 5 }); q.state.kind = 'yer'; const m = K.yer.make(rnd); q.state.q = { p: m.p, s: m.s, sol: m.sol, r: null, a: m.a }; q.state.stage = 'show'; assert.ok(!('a' in q.view(ids[0], 0).g)); q.state.stage = 'play'; const g = q.view(ids[0], 0).g; assert.ok(g.a === m.a && !g.s && !('sol' in g)); }
  assert.strictEqual(K.balon.say(K.balon.d(60000, { p: { k: 40 }, sol: 2000 })), 'Patladı!');
}

/* ---- Hafızadan Çiz ---- */
{
  const { S, strokes, compare, pack, unpack } = MP.ciz, avg = f => S.reduce((s, x, i) => s + f(strokes(x[2]), i), 0) / S.length;
  const shake = (st, amp) => st.map(l => l.map(([x, y]) => [(x + amp * Math.sin(y / 14)) * .8 + 12, (y + amp * Math.sin(x / 14)) * .8 + 5]));
  assert.strictEqual(new Set(S.map(s => s[1])).size, S.length);
  S.forEach(s => {
    const t = strokes(s[2]), p = pack(t);
    assert.ok(t.flat().every(([x, y]) => x >= 0 && x <= 100 && y >= 0 && y <= 100), s[1] + ' kâğıdın içinde');
    assert.ok(p.length <= 1880, s[1]); assert.ok(compare(unpack(p), t) >= 97, s[1] + ': kısa yazı çizimi bozmaz');
  });
  assert.ok(avg(t => compare(shake(t, 1.5), t)) > 88, 'kaymış, küçük ve az titrek çizim yüksek puan');
  assert.ok(avg(t => compare(shake(t, 7), t)) < avg(t => compare(shake(t, 3), t)), 'bozuldukça puan düşer');
  const scr = [Array.from({ length: 400 }, (_, i) => [50 + 45 * Math.sin(i * .37), 50 + 45 * Math.sin(i * .053 + 1)])];
  assert.ok(avg(t => compare(scr, t)) < 3, 'karalamak kazandırmaz');
  assert.ok(avg((t, i) => compare(strokes(S[(i + 7) % S.length][2]), t)) < 15, 'başka şey çizmek kazandırmaz');
  assert.strictEqual(compare([], strokes(S[0][2])), 0); assert.strictEqual(compare([[[50, 50], [50, 50]]], strokes(S[0][2])), 0);

  let { r, ids: [a, b] } = mk('ciz', { rounds: 3, time: 20 }); const used = new Set();
  for (let i = 0; i < 3; i++) {
    const k = r.state.k; used.add(k); assert.strictEqual(r.state.stage, 'show');
    assert.ok(r.cmd(a, { t: 'ciz', d: pack(strokes(S[k][2])) }, 0).err, 'gösterirken çizilemez');
    r.tick(r.deadline()); r = reload(r); const now = r.deadline() - 3000, before = score(r, a);
    assert.ok(r.cmd(a, { t: 'ciz', d: 'x'.repeat(5000) }, now).err); assert.ok(r.cmd(a, { t: 'ciz', d: 5 }, now).err);
    assert.ok(!r.cmd(a, { t: 'ciz', d: pack(strokes(S[k][2])) }, now).err); assert.ok(r.cmd(a, { t: 'ciz', d: '' }, now).err, 'bir kez');
    assert.ok(!JSON.stringify(r.view(b, now).g).includes(pack(strokes(S[k][2]))), 'rakibin çizimi tur bitmeden görünmez');
    r.tick(r.deadline()); assert.strictEqual(r.state.stage, 'rev'); assert.ok(score(r, a) - before >= 97); r.tick(r.deadline());
  }
  assert.strictEqual(used.size, 3); assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.winner, a); assert.strictEqual(score(r, b), 0);
}

/* ---- Yörünge ---- */
{
  const { make, fly, W, H, HR } = MP.yor, all = ['p1', 'p2', 'p3', 'p4'];
  const hitting = (m, id) => { for (let i = 0; i < 20000; i++) { const g = rnd() * 2 * Math.PI, p = 300 + rnd() * 690, s = [Math.round(Math.cos(g) * p), Math.round(Math.sin(g) * p)], z = fly(m, id, s[0], s[1]); if (z.hit && z.hit !== id) return s; } return null; };
  for (const lv of ['kolay', 'orta', 'zor']) for (const n of [2, 3, 4]) for (let i = 0; i < 12; i++) {
    const m = make(all.slice(0, n), lv, rnd), [a, b] = m.homes;
    assert.ok(a.x + b.x === W && a.y + b.y === H, 'iki taraf simetrik');
    m.bodies.forEach(q => assert.ok(m.bodies.some(z => z.x === W - q.x && z.y === H - q.y && z.r === q.r), 'cisimler simetrik'));
    assert.ok(m.hr >= 4.5 && m.hr <= HR); assert.strictEqual(m.ay.length, lv === 'kolay' ? 0 : 2, 'uydular');
    if (m.ay.length) { const [p, q] = m.ay, R = Math.hypot(p.x - 80, p.y - 45); assert.ok(Math.abs(p.x + q.x - W) < 1e-9 && Math.abs(p.y + q.y - H) < 1e-9, 'uydular simetrik'); m.homes.forEach(h => assert.ok(Math.abs(Math.hypot(h.x - 80, h.y - 45) - R) > m.hr + q.r)); m.bodies.forEach(b => { const d = Math.hypot(b.x - 80, b.y - 45); assert.ok(Math.abs(d - R) > b.r + q.r, 'uydu gezegene çarpmaz'); }); }
    m.homes.forEach(h => { assert.ok(h.x > HR && h.x < W - HR && h.y > HR && h.y < H - HR); m.bodies.forEach(q => assert.ok(Math.hypot(q.x - h.x, q.y - h.y) > q.r + HR)); });
    if (n === 2) for (const id of ['p1', 'p2']) assert.ok(hitting(m, id), `${lv}: ${id} vurabilir`);
    const x = fly(m, 'p1', 700, 300), y = fly(JSON.parse(JSON.stringify(m)), 'p1', 700, 300);
    assert.strictEqual(JSON.stringify(x), JSON.stringify(y), 'aynı atış aynı yol'); assert.ok(x.t <= 9 && x.xy.length < 900);
    if (n === 2) { const z = fly(m, 'p2', -700, -300); assert.ok(Math.abs(z.t - x.t) < .02, 'karşı tarafın aynı atışı eş sonuç verir'); }
  }
  // orta ve zorda rastgele atış kolaydan daha az tutar; her haritada gezegenler küçülür
  const pay = lv => { let ok = 0, all = 0; for (let i = 0; i < 25; i++) { const m = make(['p1', 'p2'], lv, rnd); for (let j = 0; j < 90; j++) { const g = rnd() * 2 * Math.PI, p = 600 + rnd() * 390; all++; if (fly(m, 'p1', Math.round(Math.cos(g) * p), Math.round(Math.sin(g) * p), 1 / 60).hit === 'p2') ok++; } } return ok / all; };
  const P = ['kolay', 'orta', 'zor'].map(pay); assert.ok(P[0] > P[1] && P[0] > P[2] && Math.min(...P) > .001, 'zorluk sırası: ' + P.map(x => x.toFixed(3)));
  assert.ok(make(['p1', 'p2'], 'orta', rnd, 9).hr < make(['p1', 'p2'], 'orta', rnd, 1).hr);
  let { r, ids: [a, b] } = mk('yorunge', { hedef: 2, level: 'zor', time: 20 });
  assert.ok(r.cmd(a, { t: 'at', dx: 5000, dy: 0 }, 0).err); assert.ok(r.cmd(a, { t: 'at', dx: .5, dy: 300 }, 0).err); assert.ok(r.cmd(a, { t: 'at', dx: 5, dy: 5 }, 0).err, 'çok zayıf atış');
  for (let i = 0; i < 2; i++) {
    r = reload(r); const now = r.deadline() - 5000, s = hitting(r.state.map, a), no = r.state.mapNo;
    assert.ok(!r.cmd(a, { t: 'at', dx: s[0], dy: s[1] }, now).err); assert.ok(r.cmd(a, { t: 'at', dx: 500, dy: 0 }, now).err, 'bir kez');
    assert.ok(r.view(b, now).g.done.includes(a) && !r.view(b, now).g.shots[a], 'rakibin nişanı görünmez');
    r.tick(r.deadline()); assert.strictEqual(r.state.stage, 'fly'); assert.strictEqual(score(r, a), i + 1); assert.ok(r.cmd(b, { t: 'at', dx: 500, dy: 0 }, now).err);
    r.tick(r.deadline()); if (!i) assert.ok(r.state.mapNo > no && r.state.stage === 'aim', 'isabetten sonra yeni harita');
  }
  assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.winner, a);
  const idle = mk('yorunge', {}).r; for (let i = 0; i < 30 && idle.phase === 'play'; i++) idle.tick(idle.deadline());
  assert.strictEqual(idle.phase, 'over', 'kimse oynamazsa oyun sonsuza kadar sürmez');
  { const { r: q, ids } = mk('yorunge', {}, 3); q.cmd(ids[0], { t: 'at', dx: 600, dy: 0 }, 0); q.leave ? q.leave(ids[2], 0) : 0; for (let i = 0; i < 200 && q.phase === 'play'; i++) { q.cmd(ids[0], { t: 'at', dx: 600, dy: 100 }, 0); q.tick(q.deadline()); } assert.strictEqual(q.phase, 'over', 'oyuncu çıkınca takılmaz'); }
}
console.log('yaratici.test: hepsi geçti');
