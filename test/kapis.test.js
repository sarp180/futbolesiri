// Futbol dışı kapışmalar (kapis.js) ve Gerçek Logo (logo.js, logo-data.js): soru üretimi, Dört Taş botu, sahte logolar.
// Çalıştır: node test/kapis.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
for (const f of ['kapis.js', 'logo.js', 'logo-data.js']) (0, eval)(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const { sum, c4 } = Kapis._t;

/* ---- Halat Çekme: işlem doğru, dört farklı şık, biri cevap, eksi sayı yok ---- */
for (const op of ['karisik', 'topla', 'carp']) for (const level of [1, 2, 3]) {
  let last = null;
  for (let i = 0; i < 400; i++) {
    const s = sum({ op, level }, last), [, a, o, b] = s.q.match(/^(\d+) ([+−×÷]) (\d+)$/);
    assert.strictEqual({ '+': +a + +b, '−': a - b, '×': a * b, '÷': a / b }[o], s.a, s.q);
    assert.ok(Number.isInteger(s.a) && s.a >= 0, s.q);
    assert.strictEqual(new Set(s.c).size, 4); assert.ok(s.c.includes(s.a) && s.c.every(x => x >= 0));
    assert.notStrictEqual(s.q, last, 'aynı işlem arka arkaya gelmez'); last = s.q;
  }
}

/* ---- Dört Taş: taş en alta düşer, dörtlü bulunur, bot kazanacağı ve kaybedeceği yeri görür ---- */
{
  const empty = () => Array(42).fill(-1), put = (b, moves) => { moves.forEach(([c, p]) => { b[c4.drop(b, c)] = p; }); return b; };
  const b = put(empty(), [[3, 0]]); assert.strictEqual(b[5 * 7 + 3], 0); assert.strictEqual(c4.line(b), null);
  assert.ok(c4.line(put(empty(), [[0, 0], [1, 0], [2, 0], [3, 0]])), 'yatay');
  assert.ok(c4.line(put(empty(), [[0, 1], [0, 1], [0, 1], [0, 1]])), 'dikey');
  assert.ok(c4.line(put(empty(), [[0, 0], [1, 1], [1, 0], [2, 1], [2, 1], [2, 0], [3, 1], [3, 1], [3, 1], [3, 0]])), 'çapraz');
  assert.strictEqual(c4.search(put(empty(), [[6, 1], [6, 1], [6, 1], [0, 0], [1, 0]]), 1, 4)[1], 6, 'kazanan hamle');
  assert.strictEqual(c4.search(put(empty(), [[2, 0], [2, 0], [2, 0], [5, 1], [0, 1]]), 1, 4)[1], 2, 'rakibi durdurur');
  let win = 0;
  for (let g = 0; g < 12; g++) {
    const t = empty(); let who = g % 2;
    while (!c4.line(t) && t.includes(-1)) { const free = [0, 1, 2, 3, 4, 5, 6].filter(c => t[c] < 0); t[c4.drop(t, who ? c4.search(t, 1, 4)[1] : Kapis.pick(free))] = who; who = 1 - who; }
    const l = c4.line(t); if (l && t[l[0]] === 1) win++;
  }
  assert.ok(win >= 11, 'bot rastgele oynayanı yener: ' + win + '/12');
}

/* ---- Gerçek Logo: her markada yeterince sahte var, dört şık birbirinden farklı, çoğunluktan tahmin edilemez ---- */
{
  const L = window.LOGOS;
  assert.ok(L.length >= 200, 'marka sayısı ' + L.length); assert.strictEqual(new Set(L.map(l => l.n)).size, L.length, 'aynı marka iki kez');
  const topics = Logo.KONU.map(k => k[0]);
  for (const k of topics.slice(1)) assert.ok(L.filter(l => l.k === k).length >= 20, k + ': en uzun oyun 20 logo');
  for (const l of L) {
    assert.ok(topics.includes(l.k) || l.k === 'diger', l.n + ' konusu: ' + l.k);
    assert.ok(Logo.pairs(l).length >= 3, l.n + ' için sahte az: ' + Logo.pairs(l).length);
    for (const [a, b] of Logo.pairs(l)) {
      const svg = [{}, a, b, Logo.merge(a, b)].map(o => Logo.svg(l, o).replace(/lg\d+/g, 'id'));
      assert.strictEqual(new Set(svg).size, 4, l.n + ' ' + JSON.stringify([a, b]));
      assert.ok(!svg.some(s => /NaN|undefined/.test(s)), l.n + ' bozuk çizim ' + JSON.stringify([a, b]));
    }
  }
  const opts = Logo.options(L[0]); assert.strictEqual(opts.length, 4); assert.deepStrictEqual(opts[0], {}, 'ilk şık gerçek logo');
  assert.strictEqual(new Set(Logo.sample(15).map(l => l.n)).size, 15);
}
console.log('kapışma oyunları ve Gerçek Logo testleri geçti');
