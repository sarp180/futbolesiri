// duello.js saf mantık testi: açık artırma dağıtımı + ortak oyuncu eşleşmesi (DOM yok)
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(require('path').join(__dirname, '..', 'duello.js'), 'utf8'); // çalıştır: node test/duello.test.js
const norm = x => x.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/İ/g, 'I').replace(/[^A-Za-z]/g, '').toUpperCase();
const ctx = {
  FOOTBALLERS: Array.from({ length: 40 }, (_, i) => ['Oyuncu ' + i, 'X', 1 + (i % 3), 60 + (i * 7) % 35]),
  PAIRS: [['A', 'B', ['Cristiano Ronaldo', 'David Beckham', 'Kaká']]],
  FB: { norm, OVR: {}, all: [] },
  G4: { lev: (a, b) => { const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]); for (let j = 1; j <= n; j++) d[0][j] = j; for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); return d[m][n]; } },
  Soc: { shuffle: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; } },
};
const api = new Function(...Object.keys(ctx), src + '\nreturn { Duel, auSettle, auGive, ooMatch, clone };')(...Object.values(ctx));

// ooMatch
assert.equal(api.ooMatch(ctx.PAIRS[0][2], 'ronaldo'), 'Cristiano Ronaldo');
assert.equal(api.ooMatch(ctx.PAIRS[0][2], 'Cristiano Ronaldo'), 'Cristiano Ronaldo');
assert.equal(api.ooMatch(ctx.PAIRS[0][2], 'beckam'), 'David Beckham');  // tek harf yazım hatası affedilir
assert.equal(api.ooMatch(ctx.PAIRS[0][2], 'bekam'), null);            // 6 harften kısa: af yok
assert.equal(api.ooMatch(ctx.PAIRS[0][2], 'kaka'), 'Kaká');
assert.equal(api.ooMatch(ctx.PAIRS[0][2], 'messi'), null);
assert.equal(api.ooMatch(ctx.PAIRS[0][2], 'ro'), null);

// Açık artırma: 2000 rastgele oyun; kurallar hiç bozulmamalı
for (let g = 0; g < 2000; g++) {
  const P = ['a', 'b'];
  let s = api.Duel.auction.init(P), steps = 0;
  while (!s.over) {
    assert(++steps < 500, 'sonsuz döngü');
    const me = s.turn, opp = me === 'a' ? 'b' : 'a';
    assert(P.includes(me), 'sıra geçersiz');
    s = api.clone(s);
    if (!s.bid) { s.bid = 1; s.lead = me; s.turn = opp; }
    else {
      const r = Math.random(), inc = [1, 2, 5][Math.floor(Math.random() * 3)];
      if (r < 0.55 && s.pl[me].m >= s.bid + inc) { s.bid += inc; s.lead = me; s.turn = opp; }
      else { api.auGive(s, s.lead, s.bid, false); api.auSettle(s); }
    }
    for (const u of P) { assert(s.pl[u].m >= 0, 'para eksiye düştü'); assert(s.pl[u].c.length <= s.cap, 'kadro sınırı aşıldı'); }
  }
  const total = s.pl.a.c.length + s.pl.b.c.length;
  assert(total === s.N || (s.pl.a.c.length === s.cap && s.pl.b.c.length === s.cap), 'kartlar dağıtılmadı: ' + total);
  assert(['a', 'b', 'tie'].includes(s.over));
}
console.log('duello mantık testleri geçti');
