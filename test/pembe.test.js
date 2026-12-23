// Kızlara özel oyunlar (podyum.js, bilek.js): defileler çözülebilir ve dengeli, puanlama doğru, sorular düzgün ve tekrarsız.
// Çalıştır: node test/pembe.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
globalThis.window = globalThis;
const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
for (const f of ['kapis.js', 'podyum.js', 'bilek.js']) (0, eval)(fs.readFileSync(path.join(__dirname, '..', f), 'utf8'));
const P = Podyum, B = Bilek, p = (t, s, r, d = 'duz') => ({ t, s, r, d });

/* ---- Podyum: puanlama ---- */
{
  const l = [p('ust', 'gomlek', 'pembe', 'puan'), p('alt', 'klos', 'pembe'), p('ayk', 'bot', 'siyah'), p('aks', 'sapka', 'mavi')];
  const n = q => P.puan(l, q);
  assert.strictEqual(n({ k: 'cok', r: 'pembe' }), 10); assert.strictEqual(n({ k: 'cok', r: 'siyah' }), 6); assert.strictEqual(n({ k: 'cok', r: 'sari' }), 2);
  assert.strictEqual(n({ k: 'yok', r: 'sari' }), 10); assert.strictEqual(n({ k: 'yok', r: 'pembe' }), 1);
  assert.strictEqual(n({ k: 'ayri' }), 6); assert.strictEqual(n({ k: 'az' }), 6);
  assert.strictEqual(n({ k: 'esit', a: 'ust', b: 'ayk' }), 3); assert.strictEqual(n({ k: 'hava', h: 's' }), 7);
  assert.strictEqual(n({ k: 'desen', d: 'puan' }), 10); assert.strictEqual(n({ k: 'desen', d: 'ekose' }), 4); assert.strictEqual(n({ k: 'tekd' }), 10); assert.strictEqual(n({ k: 'duz' }), 5);
  assert.strictEqual(n({ k: 'cift', a: 'etek', b: 'bot' }), 10); assert.strictEqual(n({ k: 'cift', a: 'etek', b: 'spor' }), 6);
  assert.strictEqual(P.eksik(l), 0); assert.strictEqual(P.eksik([]), 4);
  assert.strictEqual(P.eksik([p('ust', 'elbise', 'mor')]), 2, 'elbise üst ve alt yerine geçer');
  assert.strictEqual(P.puan(l.slice(0, 2), { k: 'cok', r: 'pembe' }, 2), 6, 'eksik parça 2 puan götürür');
}

/* ---- Podyum: her defilede 30 puanlık kombin var, ikinciye de iyi kombin kalıyor, rastgele giydiren kazanamıyor ---- */
{
  let son = '', ort = 0; const N = 150, tur = new Set(), dolap = new Set();
  for (let i = 0; i < N; i++) {
    const { w, j } = P.defile(son), k = j.map(q => q.k).join();
    assert.notStrictEqual(k, son, 'aynı istekler arka arkaya gelmez'); son = k; j.forEach(q => tur.add(q.k)); dolap.add(JSON.stringify(w));
    for (const t of Object.keys(P.YER)) { const y = w.filter(x => x.t === t); assert.strictEqual(y.length, 5); assert.strictEqual(new Set(y.map(x => x.s)).size, 5, 'aynı biçim iki kez'); }
    const h = P.kombinler(w), tam = h.filter(l => P.toplam(l, j) === 30); assert.ok(tam.length, 'tam puanlık kombin yok: ' + k);
    assert.ok(tam.some(l => P.kombinler(w.filter(x => !l.includes(x))).some(m => P.toplam(m, j) >= 24)), 'ikinci oyuncuya kombin kalmıyor');
    ort += h.reduce((s, l) => s + P.toplam(l, j), 0) / h.length;
    j.forEach(q => { const t = P.KURAL[q.k].t(q); assert.ok(t.length > 10 && !/undefined|null/.test(t), t); });
  }
  assert.strictEqual(tur.size, Object.keys(P.KURAL).length, 'hiç çıkmayan istek var'); assert.strictEqual(dolap.size, N, 'dolap tekrar etti');
  assert.ok(ort / N < 19, 'rastgele giydirmek fazla puan getiriyor: ' + ort / N);
}

/* ---- Podyum: bütün parçalar çizilir, desen kimlikleri tanımlı ---- */
for (const s of Object.keys(P.PARCA)) for (const d of Object.keys(P.DESEN)) {
  const x = p(P.PARCA[s][0], s, 'mor', d), svg = P.ikon(x) + P.manken(P.model(), { [x.t]: x });
  assert.ok(!/undefined|NaN/.test(svg), s); for (const [, id] of svg.matchAll(/url\(#([\w-]+)\)/g)) assert.ok(P.DEFS.includes(`id="${id}"`), id);
  assert.ok(P.ad(x).startsWith('Mor') && P.TUR[P.PARCA[s][2]], s);
}

/* ---- Kanka Bilekliği: soru bankası ve tekrar etmeme ---- */
assert.ok(B.SORU.length >= 75, 'soru sayısı ' + B.SORU.length); assert.strictEqual(new Set(B.SORU.map(s => s.q)).size, B.SORU.length, 'aynı soru iki kez');
for (const s of B.SORU) { assert.ok(s.q.startsWith('{ad} ') && s.q.endsWith('?'), s.q); assert.ok(s.c.length >= 4 && new Set(s.c).size === s.c.length && s.c.every(c => c && c.length <= 26), s.q); }
{
  const uc = [12, 16, 12, 16].map(n => B.sorular(n).map(s => s.q)); uc.forEach((l, i) => assert.strictEqual(new Set(l).size, [12, 16, 12, 16][i]));
  assert.strictEqual(new Set(uc.flat()).size, 56, 'art arda dört oyunda soru tekrar etti');
  B.sorular(16).forEach(s => assert.strictEqual(new Set(s.c).size, 4));
}
/* ---- Kanka Bilekliği: boncuklar ve bitmiş bileklik ---- */
for (const altin of [false, true]) for (let i = 0; i < 50; i++) { const u = B.uclu(altin); assert.strictEqual(new Set(u.map(x => x.s)).size, 3); u.forEach(x => assert.ok(!/undefined|NaN/.test(B.boncuk(x, 20)))); }
{
  const l = Array.from({ length: 16 }, (_, i) => i % 3 ? B.uclu(false)[0] : { dugum: true }), h = B.halka(['Ayşe<b>', 'İpek Su'], l);
  assert.ok(!/undefined|NaN|<b>/.test(h)); assert.strictEqual((h.match(/<text/g) || []).length, 7 + 6, 'harf boncukları'); assert.ok(h.includes('>İ<'), 'Türkçe büyük harf');
  assert.ok(!/undefined|NaN/.test(B.ip(12, l.slice(0, 5)) + B.ip(8, [])));
}
assert.deepStrictEqual([100, 75, 50, 10].map(B.unvan), ['Ruh ikizi', 'Süper kanka', 'Sağlam arkadaş', 'Daha çok sır paylaşın']);
console.log('pembe testleri geçti');
