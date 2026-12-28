// Kim Daha Yakın: soru havuzu, puanlama, gizlilik, süre, tekrar etmeme, kaydet/yükle. Çalıştır: node test/yakin.test.js
const assert = require('assert');
for (const f of ['core', 'quiz', 'yakin-data', 'games/yakin']) require('../mp/' + f + '.js'); // window yok: sunucudaki gibi
const { MP, YAKIN: Q } = globalThis;
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = (cfg = {}, n = 2) => {
  const r = new MP.Room({ code: 'TEST1', game: 'yakin', cfg }, rnd), ids = Array.from({ length: n }, (_, i) => r.join({ name: 'O' + i }, 0).pid);
  return { r, ids, e: r.cmd(ids[0], { t: 'start' }, 0).err || r.cmd(ids[0], { t: 'go' }, 0).err };
};
const score = (r, id) => r.find(id).score, say = (r, id, v) => r.cmd(id, { t: 'sec', v }, 1000);
const reload = r => MP.Room.load(JSON.parse(JSON.stringify(r.save())), rnd);

/* ---- soru havuzu ---- */
assert.ok(Q.length >= 150, 'havuz: ' + Q.length);
assert.strictEqual(new Set(Q.map(q => q.s)).size, Q.length, 'aynı soru iki kez yok');
Q.forEach(q => {
  assert.ok(Number.isInteger(q.c) && q.c > 0 && String(q.c).length <= 9, q.s);
  assert.ok(q.b && q.k && /\?$/.test(q.s) && q.s.length <= 90, q.s);
  assert.ok(!/futbol|kaleci/i.test(q.s), 'futbol sorusu yok: ' + q.s);
  assert.strictEqual(q.y, /hangi yıl/.test(q.s), q.s); if (q.y) assert.ok(q.b === 'yıl' && q.c < 2026, q.s);
});
assert.strictEqual(MP.yakin.yaz(6650), '6.650'); assert.strictEqual(MP.yakin.yaz(1392000), '1.392.000'); assert.strictEqual(MP.yakin.yaz(1789, { y: true }), '1789'); assert.strictEqual(MP.yakin.yaz(88), '88');

/* ---- şıklar ---- */
{
  const { siklar, N } = MP.yakin, yer = Array(N).fill(0);
  Q.forEach(q => { for (let i = 0; i < 40; i++) {
    const l = siklar(q, rnd); assert.ok(l.length === N && new Set(l).size === N && l.includes(q.c), q.s + ' ' + l);
    l.forEach((v, k) => assert.ok(Number.isInteger(v) && v >= 1 && (!k || v > l[k - 1]) && (!q.y || v <= 2025) && (!/yüzde/.test(q.b + q.s) || v < 100), q.s + ' ' + l));
    if (q.c >= 100 && q.c % 10 === 0) assert.ok(l.every(v => v % 10 === 0), 'yuvarlaklık ele vermez: ' + l);
    yer[l.indexOf(q.c)]++;
  } });
  const top = yer.reduce((a, b) => a + b); assert.ok(Math.min(...yer) > top * .1, 'doğru cevap her sıraya düşer: ' + yer);
}

/* ---- puanlama, gizlilik ---- */
{
  assert.ok(mk({}, 1).e && mk({}, 3).e, 'tam iki kişiyle oynanır');
  let { r, ids: [a, b] } = mk({ rounds: 5 }); const sol = () => Q[r.state.q].c, next = () => r.tick(r.deadline());
  // doğruya uzaklığına göre k. sıradaki şık (0: doğrusu)
  const uz = k => r.state.sik[a].slice().sort((x, y) => Math.abs(x - sol()) - Math.abs(y - sol()))[k], pts = () => [score(r, a), score(r, b)];
  assert.ok(r.state.sik[a].every((v, i) => v !== r.state.sik[b][i]), 'iki oyuncuda aynı yerde aynı şık yok'); assert.deepStrictEqual(r.state.sik[a].slice().sort(), r.state.sik[b].slice().sort());
  for (const v of [-1, 1.5, '5', 987654321, NaN, null]) assert.ok(say(r, a, v).err, 'şıklarda yok: ' + v);
  assert.ok(!say(r, a, sol()).err); assert.ok(say(r, a, uz(1)).err, 'bir kez');
  r = reload(r);
  for (const kim of [a, b, 'L', 'D']) { const g = r.view(kim, 0).g; assert.ok(!('sol' in g) && !('c' in g.q) && !('fark' in g) && !('ans' in g) && !('al' in g), 'seçim kimseye gitmez, kendine bile'); assert.deepStrictEqual(g.done, [a]); }
  say(r, b, uz(1)); assert.strictEqual(r.state.stage, 'rev', 'ikisi de seçince tur biter'); assert.deepStrictEqual(pts(), [2, 0], 'tam cevap 2 puan'); assert.strictEqual(r.view(b, 0).g.sol, sol()); assert.strictEqual(r.view(b, 0).g.ans[a], sol());
  assert.ok(say(r, b, uz(0)).err); next();
  say(r, a, uz(2)); say(r, b, uz(2)); assert.deepStrictEqual(pts(), [3, 1], 'aynı yanlış şık: ikisine de 1'); next();
  say(r, b, uz(5)); next(); assert.deepStrictEqual(pts(), [3, 2], 'cevap vermeyen alamaz'); next();
  next(); assert.deepStrictEqual(r.state.best, []); assert.deepStrictEqual(pts(), [3, 2], 'kimse seçmedi'); next();
  say(r, b, uz(0)); say(r, a, uz(1)); next();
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
