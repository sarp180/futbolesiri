// Yeni dokuz oyunun kuralları (sunucu ve tek ekran aynı kodu çalıştırır). Çalıştır: node test/mp-games.test.js
const assert = require('assert');
const fs = require('fs'), vm = require('vm');
globalThis.window = globalThis;
for (const f of ['../mp/pdb-data', '../mp/pdb', '../mp/core', '../mp/facts', '../mp/career-data', '../mp/quiz', '../mp/games/quiz-games', '../mp/games/kor', '../mp/games/altmis', '../mp/games/on1', '../mp/games/zincir', '../bomba-data']) require(f + '.js');
const { MP, PDB, FACTS, CAREER_DATA } = globalThis;
const R = MP.R;

// veri: kariyer kopyası kariyer.js ile aynı; emoji cevapları veritabanında; sorular 4 şıklı ve tekrarsız
{
  const c = {}; vm.createContext(c);
  vm.runInContext(fs.readFileSync(__dirname + '/../kariyer.js', 'utf8') + ';globalThis.__P=Career.lib.P', c);
  assert.deepStrictEqual(JSON.parse(JSON.stringify(c.__P)), CAREER_DATA, 'mp/career-data.js eski: kariyer.js değişmiş, yeniden üret');
}
FACTS.EMOJI.forEach(e => assert.ok(PDB.byName.has(e.a), 'emoji cevabı veritabanında yok: ' + e.a));
FACTS.QUIZ.forEach(q => { assert.strictEqual(q.opts.length, 4, q.q); assert.strictEqual(new Set(q.opts).size, 4, q.q); });
assert.strictEqual(new Set(FACTS.QUIZ.map(q => q.q)).size, FACTS.QUIZ.length);
assert.strictEqual(new Set(FACTS.PEOPLE.map(p => p.name)).size, FACTS.PEOPLE.length);

let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = (game, cfg = {}, n = 2) => {
  const r = new MP.Room({ code: 'TEST1', game, cfg }, rnd);
  const ids = Array.from({ length: n }, (_, i) => r.join({ name: 'O' + i }, 0).pid);
  assert.ok(!r.cmd(ids[0], { t: 'start' }, 0).err); assert.ok(!r.cmd(ids[0], { t: 'go' }, 0).err);
  return { r, ids };
};
const score = (r, id) => r.find(id).score;
// süre sonuna kadar ilerlet
const run = (r, until) => { let t = r.deadline(); while (t && r.phase === 'play' && t <= until) { r.tick(t); t = r.deadline(); } };

/* ---- Bilgi Arenası: herkes bir kez, hızlı doğru çok puan, cevap tur bitmeden sızmaz ---- */
{
  const { r, ids: [a, b] } = mk('arena', { rounds: 5, time: 20 });
  const q = r.state.q;
  assert.strictEqual(r.view(a, 0).g.sol, undefined);
  assert.ok(!JSON.stringify(r.view(a, 0)).includes('"sol"'));
  r.cmd(a, { t: 'ans', v: q.sol.i, n: 1 }, 1000);
  assert.strictEqual(r.cmd(a, { t: 'ans', v: q.sol.i, n: 2 }, 1100).err, 'Cevabın alındı');
  assert.ok(r.cmd(a, { t: 'ans', v: 0, n: 1 }, 1100).dup, 'aynı mesaj iki kez işlenmez');
  assert.deepStrictEqual(r.view(b, 1200).g.ans[a], { done: true }, 'rakibin seçimi görünmez');
  r.cmd(b, { t: 'ans', v: (q.sol.i + 1) % 4 }, 15000);
  assert.strictEqual(r.state.stage, 'rev', 'herkes cevaplayınca tur biter');
  assert.ok(score(r, a) > 900 && score(r, b) === 0);
  assert.strictEqual(r.view(b, 15000).g.sol.i, q.sol.i);
  run(r, 1e9);
  assert.strictEqual(r.phase, 'over');
  assert.strictEqual(new Set(r.state.used).size, 5, 'soru tekrar etmez');
  assert.strictEqual(r.result.winner, a);
}
{ // kategori küçükse soru sayısı kısalır; cevap gösterme kapalı
  const { r, ids: [a] } = mk('arena', { kat: 'efsane', rounds: 15, reveal: false }, 1);
  assert.ok(r.state.n <= FACTS.QUIZ.filter(q => q.kat === 'efsane').length);
  r.cmd(a, { t: 'ans', v: 0 }, 10);
  assert.strictEqual(r.view(a, 10).g.sol, undefined, 'ayar kapalıyken cevap gösterilmez');
}

/* ---- Emoji: ilk doğru alır, yanlış kilitler, süre ---- */
{
  const { r, ids: [a, b] } = mk('emoji', { rounds: 5, time: 30 });
  const ans = r.state.q.sol.text;
  const wrong = PDB.all.find(p => p.name !== ans).name;
  assert.strictEqual(r.cmd(a, { t: 'ans', v: wrong }, 100).r, R.NO);
  assert.ok(r.cmd(a, { t: 'ans', v: ans }, 200).err, 'yanlış yapan kilitli');
  assert.strictEqual(r.cmd(b, { t: 'ans', v: 'Xyzzyq' }, 300).r, R.BAD);
  assert.strictEqual(r.state.stage, 'rev', 'herkes kilitlenince tur biter');
  r.tick(r.deadline());
  const ans2 = r.state.q.sol.text;
  assert.strictEqual(r.cmd(b, { t: 'ans', v: ans2.toLocaleLowerCase('tr') }, r.state.end - 25000).r, R.OK);
  assert.strictEqual(r.state.win, b);
  r.tick(r.deadline()); // üçüncü soru: kimse cevaplamaz
  r.tick(r.deadline());
  assert.strictEqual(r.state.stats[a].time, 1);
}

/* ---- X mi Y mi: seri bonusu ---- */
{
  const { r, ids: [a] } = mk('xy', { rounds: 10 }, 1);
  const pts = [];
  for (let i = 0; i < 4; i++) { const before = score(r, a); r.cmd(a, { t: 'ans', v: r.state.q.sol.i }, r.state.end - 9000); pts.push(score(r, a) - before); r.tick(r.deadline()); }
  assert.deepStrictEqual(pts, [100, 150, 200, 250]);
  r.cmd(a, { t: 'ans', v: 1 - r.state.q.sol.i }, r.state.end - 9000);
  assert.strictEqual(r.state.streak[a], 0, 'yanlış seriyi bozar');
}

/* ---- Takımını Bul: ipucu açıldıkça puan düşer, yanlış bir sonraki ipucuna kadar kilitler ---- */
{
  const { r, ids: [a, b] } = mk('bul', { rounds: 3, time: 45 });
  const row = r.state.q.row;
  assert.strictEqual(r.view(a, 0).g.clues.length, 1);
  assert.strictEqual(r.cmd(a, { t: 'ans', v: 'Xyzzyq' }, 100).r, R.BAD);
  assert.strictEqual(r.cmd(a, { t: 'ans', v: row[0] }, 200).err, 'Yeni ipucunu bekle');
  r.tick(r.deadline());
  assert.strictEqual(r.view(a, 0).g.clues.length, 2);
  assert.strictEqual(r.cmd(a, { t: 'ans', v: row[0].split(' ').pop() }, r.state.deadline - 10).r, R.OK, 'soyadı yeter');
  assert.strictEqual(score(r, a), 850);
  assert.ok(!JSON.stringify(r.view(b, 0)).includes(row[0]), 'cevap rakibe sızmaz');
}

/* ---- Futbol Haritası: uzaklık puanı, geçersiz koordinat ---- */
{
  const { r, ids: [a, b] } = mk('harita', { bolge: 'tr' });
  const s = r.state.q.sol;
  assert.strictEqual(r.cmd(a, { t: 'ans', v: [s.lat + 0.01, s.lng] }, 100).r, R.OK);
  assert.strictEqual(score(r, a), 1000);
  assert.strictEqual(r.cmd(b, { t: 'ans', v: ['x', 1] }, 100).r, R.BAD);
  assert.strictEqual(MP.harita.score(250, 'tr'), 500);
  assert.strictEqual(MP.harita.score(2000, 'eu'), 0);
}

/* ---- Kör Sıralama: tek tek yerleştir, taşınamaz, ikili puanı ---- */
{
  assert.strictEqual(MP.kor.pairs([0, 1, 2, 3, 4], [0, 1, 2, 3, 4]), 10);
  assert.strictEqual(MP.kor.pairs([4, 3, 2, 1, 0], [0, 1, 2, 3, 4]), 0);
  const { r, ids: [a, b] } = mk('kor', { kriter: 'yas', rounds: 1 });
  assert.strictEqual(new Set(r.state.items.map(x => x.val)).size, 5, 'değerler farklı');
  const truth = MP.kor.rank(r.state.items, 'yas');
  assert.strictEqual(r.view(a, 0).g.names.length, 1, 'sıradakiler görünmez');
  for (let k = 0; k < 5; k++) {
    r.cmd(a, { t: 'place', slot: truth.indexOf(k) }, 10 + k);
    assert.ok(r.cmd(a, { t: 'place', slot: truth.indexOf(k) }, 10 + k).err, 'aynı futbolcu iki kez konmaz');
    if (k < 4) { const free = r.state.boards[b].findIndex(x => x == null); assert.ok(r.cmd(b, { t: 'place', slot: (free + 1) % 5 === free ? free : free }, 20 + k).ok); }
  }
  assert.strictEqual(r.state.stage, 'place', 'b son futbolcuyu koymadı');
  r.tick(r.deadline());
  assert.strictEqual(r.state.stage, 'rev');
  assert.strictEqual(r.state.got[a], 1000);
  assert.strictEqual(r.state.stats[b].time, 1);
}

/* ---- 60 Saniye: ortak havuz, tekrar yok, süre ---- */
{
  const { r, ids: [a, b] } = mk('altmis', { rounds: 1, time: 60, level: 'kolay' });
  const c = r.state.cat, fit = PDB.all.filter(p => (c.t === 'club' ? p.clubs.includes(c.v) : p.nat === c.v));
  assert.strictEqual(r.cmd(a, { t: 'say', name: fit[0].name }, 10).r, R.OK);
  assert.strictEqual(r.cmd(b, { t: 'say', name: fit[0].name }, 11).r, R.BAD, 'başkası söylediyse geçersiz');
  assert.strictEqual(r.cmd(b, { t: 'say', name: fit[1].name }, 12).r, R.OK);
  const out = PDB.all.find(p => !fit.includes(p));
  assert.strictEqual(r.cmd(b, { t: 'say', name: out.name }, 13).r, R.NO);
  run(r, 1e9);
  assert.strictEqual(r.phase, 'over');
  assert.strictEqual(score(r, a), 100); assert.strictEqual(score(r, b), 100);
  assert.ok(r.cmd(a, { t: 'say', name: fit[2].name }, 1e9 + 1).err, 'oyun bittikten sonra cevap yok');
}

/* ---- En İyi 11: kategori denetimi, nadirlik puanı, oylama ---- */
{
  const { r, ids } = mk('on1', { puan: 'nadir', level: 'kolay' }, 3);
  const c = r.state.cat, fit = PDB.all.filter(p => (c.t === 'club' ? p.clubs.includes(c.v) : p.nat === c.v)).map(p => p.name);
  assert.ok(fit.length >= 33);
  const out = PDB.all.find(p => !fit.includes(p.name)).name;
  assert.strictEqual(r.cmd(ids[0], { t: 'pick', slot: 0, name: out }, 1).r, R.NO);
  assert.ok(r.cmd(ids[0], { t: 'ready' }, 1).err, '11 tamamlanmadan hazır olunmaz');
  // 0 ve 1 aynı ilk futbolcuyu seçer (50'şer), gerisi kendine özgü (100)
  ids.forEach((id, k) => { for (let s = 0; s < 11; s++) assert.strictEqual(r.cmd(id, { t: 'pick', slot: s, name: s === 0 && k < 2 ? fit[0] : fit[1 + k * 11 + s] }, 2).r, R.OK); });
  assert.strictEqual(r.cmd(ids[0], { t: 'pick', slot: 1, name: fit[0] }, 3).r, R.BAD, 'kadroda iki kez olmaz');
  assert.deepStrictEqual(r.view(ids[1], 3).g.squads[ids[0]].p, undefined, 'kurulurken rakibin kadrosu görünmez');
  ids.forEach(id => r.cmd(id, { t: 'ready' }, 4));
  assert.strictEqual(r.state.stage, 'rev');
  assert.deepStrictEqual(ids.map(id => r.state.got[id]), [1050, 1050, 1100]);
}
{
  const { r, ids } = mk('on1', { puan: 'oy' }, 3);
  r.tick(r.deadline());
  assert.strictEqual(r.state.stage, 'vote');
  assert.ok(r.cmd(ids[0], { t: 'vote', to: ids[0] }, 5).err, 'kendine oy yok');
  r.cmd(ids[0], { t: 'vote', to: ids[2] }, 5); r.cmd(ids[1], { t: 'vote', to: ids[2] }, 5); r.cmd(ids[2], { t: 'vote', to: ids[0] }, 5);
  assert.deepStrictEqual(ids.map(id => r.state.got[id]), [300, 0, 600]);
}

/* ---- Zincir: harf kuralı, tekrar yok, süre can götürür, son kalan kazanır ---- */
{
  const { r, ids } = mk('zincir', { time: 15, can: 1 }, 3);
  const [p1, p2, p3] = r.state.order;
  assert.ok(r.cmd(p2, { t: 'say', name: 'Neymar' }, 1).err, 'sıra dışı oynanmaz');
  assert.strictEqual(r.cmd(p1, { t: 'say', name: 'Cristiano Ronaldo' }, 1).r, R.OK);
  assert.strictEqual(r.state.letter, 'O');
  assert.strictEqual(r.cmd(p2, { t: 'say', name: 'Neymar' }, 2).r, R.NO, 'yanlış harf');
  assert.strictEqual(r.state.turn, p2, 'yanlış denemede sıra geçmez');
  assert.strictEqual(r.cmd(p2, { t: 'say', name: 'Oliver Kahn' }, 3).r, R.OK);
  assert.strictEqual(r.state.letter, 'N');
  assert.strictEqual(r.cmd(p3, { t: 'say', name: 'Cristiano Ronaldo' }, 4).r, R.BAD, 'zincirde var');
  r.tick(r.deadline()); // p3 elenir
  assert.strictEqual(r.state.lives[p3], 0);
  assert.strictEqual(r.state.turn, p1);
  r.tick(r.deadline()); // p1 elenir → p2 kazanır
  assert.strictEqual(r.phase, 'over');
  assert.strictEqual(r.result.winner, p2);
  assert.ok(ids.includes(p2));
}

/* ---- ortak: oyun değişince eski durum kalmaz, kaydet/yükle aynı ---- */
{
  const { r, ids: [a] } = mk('arena', {}, 2);
  r.cmd(a, { t: 'ans', v: r.state.q.sol.i }, 5);
  const copy = MP.Room.load(JSON.parse(JSON.stringify(r.save())), rnd);
  assert.deepStrictEqual(copy.view(a, 6), r.view(a, 6));
  r.cmd(a, { t: 'end' }, 7);
  r.cmd(a, { t: 'again' }, 8);
  assert.strictEqual(r.state, null); assert.strictEqual(r.find(a).score, 0);
}
console.log('yeni oyun testleri geçti');
