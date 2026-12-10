// Lezzet Mezatı saf mantık testi: veri tablosu, puanlama, açık artırma dağıtımı (DOM yok). Çalıştır: node test/yemek.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const Soc = { shuffle: a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; } };
const api = new Function('Soc', 'FOOTBALLERS', rd('duello.js') + '\n' + rd('yemek.js') + '\nreturn { Duel, YEMEKLER, ymScore, ymPts, auGive, auSettle, ymWinner, clone };')(Soc, []);

// Veri: yüklenirken yanlış yazılmış combo adı zaten hata fırlatır; burada boyut ve tekrar kontrolü
assert(api.YEMEKLER.length >= 40, 'yemek sayısı az: ' + api.YEMEKLER.length);
for (const d of api.YEMEKLER) {
  assert(d.ing.length >= 12, d.n + ': malzeme az');
  assert.equal(new Set(d.ing.map(i => i.n)).size, d.ing.length, d.n + ': aynı malzeme iki kez');
  d.ing.forEach(i => assert(i.p >= 1 && i.p <= 10, d.n + ' / ' + i.n + ': puan 1–10 olmalı'));
  assert(d.combo.length >= 3, d.n + ': combo az');
}
// Puanlama: Hamburger, köfte + cheddar + karamelize soğan → 10 + 8 + 7 + 4 (cheddar+soğan)
const H = api.YEMEKLER.find(d => d.n === 'Hamburger'), ix = n => H.ing.findIndex(i => i.n === n);
assert.deepEqual(api.ymScore(H, [ix('Dana köfte'), ix('Cheddar'), ix('Karamelize soğan')]).total, 29);
assert.equal(api.ymScore(H, []).total, 0);

// 2000 rastgele oyun: para eksiye düşmez, kimse 5'ten fazla malzeme almaz, oyun biter, kazanan doğru
for (let g = 0; g < 2000; g++) {
  const P = ['a', 'b'];
  let s = api.Duel.yemek.init(P), steps = 0;
  while (!s.over) {
    assert(++steps < 500, 'sonsuz döngü');
    const me = s.turn, opp = me === 'a' ? 'b' : 'a';
    s = api.clone(s);
    if (!s.bid) { s.bid = 1; s.lead = me; s.turn = opp; }
    else {
      const inc = [1, 2, 5][Math.floor(Math.random() * 3)];
      if (Math.random() < 0.55 && s.pl[me].m >= s.bid + inc) { s.bid += inc; s.lead = me; s.turn = opp; }
      else { api.auGive(s, s.lead, s.bid, false); api.auSettle(s, api.ymWinner); }
    }
    for (const u of P) { assert(s.pl[u].m >= 0, 'para eksiye düştü'); assert(s.pl[u].c.length <= 5, 'malzeme sınırı aşıldı'); }
  }
  const pa = api.ymPts(s, 'a'), pb = api.ymPts(s, 'b');
  if (pa !== pb) assert.equal(s.over, pa > pb ? 'a' : 'b');
  else assert(['a', 'b', 'tie'].includes(s.over));
}
console.log('lezzet mezatı testleri geçti');
