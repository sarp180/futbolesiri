// Kim Daha Yakın: soru havuzu, puanlama, gizlilik, süre, tekrar etmeme, kaydet/yükle. Çalıştır: node test/yakin.test.js
const assert = require('assert');
for (const f of ['core', 'quiz', 'yakin-data', 'games/yakin']) require('../mp/' + f + '.js'); // window yok: sunucudaki gibi
const { MP, YAKIN: Q } = globalThis;
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = (cfg = {}, n = 2) => {
  const r = new MP.Room({ code: 'TEST1', game: 'yakin', cfg }, rnd), ids = Array.from({ length: n }, (_, i) => r.join({ name: 'O' + i }, 0).pid);
  return { r, ids, e: r.cmd(ids[0], { t: 'start' }, 0).err || r.cmd(ids[0], { t: 'go' }, 0).err };
};
const score = (r, id) => r.find(id).score, say = (r, id, v) => r.cmd(id, { t: 'tahmin', v }, 1000);
const reload = r => MP.Room.load(JSON.parse(JSON.stringify(r.save())), rnd);

/* ---- soru havuzu ---- */
assert.ok(Q.length >= 150, 'havuz: ' + Q.length);
assert.strictEqual(new Set(Q.map(q => q.s)).size, Q.length, 'aynı soru iki kez yok');
Q.forEach(q => {
  assert.ok(Number.isInteger(q.c) && q.c > 0 && String(q.c).length <= MP.yakin.MAX, q.s);
  assert.ok(q.b && q.k && /\?$/.test(q.s) && q.s.length <= 90, q.s);
  assert.ok(!/futbol|kaleci/i.test(q.s), 'futbol sorusu yok: ' + q.s);
  assert.strictEqual(q.y, /hangi yıl/.test(q.s), q.s); if (q.y) assert.ok(q.b === 'yıl' && q.c < 2026, q.s);
});
assert.strictEqual(MP.yakin.yaz(6650), '6.650'); assert.strictEqual(MP.yakin.yaz(1392000), '1.392.000'); assert.strictEqual(MP.yakin.yaz(1789, { y: true }), '1789'); assert.strictEqual(MP.yakin.yaz(88), '88');

/* ---- puanlama, gizlilik ---- */
{
  assert.ok(mk({}, 1).e && mk({}, 3).e, 'tam iki kişiyle oynanır');
  let { r, ids: [a, b] } = mk({ rounds: 5 }); const sol = () => Q[r.state.q].c, next = () => r.tick(r.deadline());
  for (const v of [-1, 1.5, '5', 1e9, NaN, null]) assert.ok(say(r, a, v).err, 'geçersiz tahmin: ' + v);
  assert.ok(!say(r, a, sol() + 3).err); assert.ok(say(r, a, 1).err, 'bir kez');
  r = reload(r);
  const g = r.view(b, 0).g; assert.ok(!('sol' in g) && !('c' in g.q) && !('fark' in g) && !Object.keys(g.ans).length, 'cevap ve rakibin tahmini gizli'); assert.deepStrictEqual(g.done, [a]);
  assert.strictEqual(r.view(a, 0).g.ans[a], sol() + 3); assert.deepStrictEqual(r.view('L', 0).g.ans, {});
  say(r, b, sol() + 4); assert.strictEqual(r.state.stage, 'rev', 'ikisi de verince tur biter'); assert.deepStrictEqual([score(r, a), score(r, b)], [1, 0]); assert.strictEqual(r.view(b, 0).g.sol, sol());
  assert.ok(say(r, b, 5).err); next();
  say(r, a, sol() + 1); say(r, b, sol() - 1); assert.deepStrictEqual([score(r, a), score(r, b)], [2, 1], 'eşit uzaklık: ikisi de'); next();
  say(r, b, 999999999); next(); assert.deepStrictEqual([score(r, a), score(r, b)], [2, 2], 'cevap vermeyen alamaz'); next();
  next(); assert.deepStrictEqual(r.state.best, []); assert.deepStrictEqual([score(r, a), score(r, b)], [2, 2], 'kimse yazmadı'); next();
  say(r, b, sol()); say(r, a, sol() + 1); next();
  assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.winner, b); assert.strictEqual(r.result.rows[0].alt, '1 tam isabet');
}

/* ---- aynı odada yeniden oynanınca sorular tekrar gelmez ---- */
{
  let { r, ids: [a] } = mk({ rounds: 10 }); const seen = [];
  for (let o = 0; o < 6; o++) {
    while (r.phase === 'play') { if (r.state.stage === 'play') seen.push(r.state.q); r.tick(r.deadline()); }
    r = reload(r); ['again', 'start', 'go'].forEach(t => r.cmd(a, { t }, 0));
  }
  assert.strictEqual(seen.length, 60); assert.strictEqual(new Set(seen).size, 60);
  for (let o = 0; o < 40; o++) { while (r.phase === 'play') r.tick(r.deadline()); ['again', 'start', 'go'].forEach(t => r.cmd(a, { t }, 0)); } // havuz bitse de sürer
  assert.ok(Q[r.state.q]);
}
console.log('yakin.test: hepsi geçti (' + Q.length + ' soru)');
