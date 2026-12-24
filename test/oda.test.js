// Çevrimiçi oda oyunları (mp/games/kapis-oda.js, pembe-oda.js): kurallar, gizlilik, süre, kaydet/yükle, sunucuda çalışma.
// Çalıştır: node test/oda.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
for (const f of ['mp/core', 'mp/quiz', 'kapis', 'logo', 'podyum', 'bilek', 'mp/games/kapis-oda', 'mp/games/pembe-oda']) require('../' + f + '.js'); // window yok: sunucudaki gibi
const { MP } = globalThis, P = globalThis.Podyum;
let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = (game, cfg = {}, n = 2) => {
  const r = new MP.Room({ code: 'TEST1', game, cfg }, rnd), ids = Array.from({ length: n }, (_, i) => r.join({ name: 'O' + i }, 0).pid);
  assert.ok(!r.cmd(ids[0], { t: 'start' }, 0).err); const g = r.cmd(ids[0], { t: 'go' }, 0); assert.ok(!g.err, g.err); return { r, ids };
};
const score = (r, id) => r.find(id).score, reload = r => MP.Room.load(JSON.parse(JSON.stringify(r.save())), rnd), nx = r => r.tick(r.deadline());
const small = (r, id) => assert.ok(JSON.stringify(r.view(id, 0)).length < 12000, r.game + ': görünüm küçük kalır');

/* ---- ayarlar tek ekrandaki oyunla aynı ---- */
for (const [id, o] of [['dort', Kapis.dort], ['hafiza', Kapis.hafiza]]) assert.ok(o.mount && MP.games[id]);
for (const g of Object.values(MP.games)) { assert.ok(g.title && g.max >= 2); assert.ok(g.rules(MP.cfg(g)).every(s => s && !/undefined/.test(s)), g.id); for (const [k, s] of Object.entries(g.settings)) assert.ok((s.opts || MP.SET[k].opts).includes(s.def), g.id + '.' + k); }

/* ---- Dört Taş ---- */
{
  let { r, ids } = mk('dort', { win: 2 }); let now = 1000, g = 0;
  while (r.phase === 'play') {
    assert.ok(++g < 4); const w = r.state.P[r.state.turn], l = ids.find(x => x !== w), a = r.state.turn;
    assert.ok(r.cmd(l, { t: 'at', c: 0 }, now).err, 'sıra dışı'); assert.ok(r.cmd(w, { t: 'at', c: 9 }, now).err); assert.ok(r.cmd(w, { t: 'at', c: 1.5 }, now).err);
    for (let i = 0; i < 4; i++) { assert.ok(!r.cmd(w, { t: 'at', c: 1 }, now).err); r = reload(r); if (i < 3) r.cmd(l, { t: 'at', c: 5 }, now); }
    assert.strictEqual(r.state.stage, 'rev'); assert.strictEqual(r.state.line.length, 4); assert.strictEqual(r.state.b[r.state.last], a); assert.ok(r.cmd(l, { t: 'at', c: 3 }, now).err);
    now = r.deadline(); r.tick(now);
  }
  assert.strictEqual(r.phase, 'over'); assert.ok(r.result.rows.length === 2);
  ({ r, ids } = mk('dort', { win: 1 })); const t = r.state.turn; nx(r); assert.strictEqual(r.state.turn, 1 - t, 'süre dolunca taş kendiliğinden düşer'); assert.strictEqual(r.state.b.filter(x => x >= 0).length, 1);
  while (r.phase === 'play') nx(r); // hiç dokunulmasa da biter
}

/* ---- Hafıza: kapalı kart kimseye gitmez ---- */
{
  let { r, ids } = mk('hafiza', { n: 20 }, 3); const all = [...new Set(r.state.deck)]; assert.strictEqual(all.length, 10); let now = 10;
  assert.ok(all.every(i => Logo.SIRA[i] !== Logo.SIRA[i].toLowerCase()), 'kareye yakın logolar');
  const v = r.view(ids[0], 0).g; assert.deepStrictEqual(v.up, {}); assert.ok(!JSON.stringify(v).includes('deck')); small(r, ids[0]);
  let p = r.state.P[r.state.turn]; const d = r.state.deck, pair = i => d.findIndex((x, j) => j !== i && x === d[i]), other = i => d.findIndex(x => x !== d[i]);
  assert.ok(r.cmd(ids.find(x => x !== p), { t: 'ac', i: 0 }, now).err);
  r.cmd(p, { t: 'ac', i: 0 }, now); assert.ok(r.cmd(p, { t: 'ac', i: 0 }, now).err, 'aynı kart iki kez açılmaz'); r = reload(r);
  assert.deepStrictEqual(r.view(ids[1], 0).g.up, { 0: d[0] }, 'açılan kartı herkes görür');
  r.cmd(p, { t: 'ac', i: other(0) }, now); assert.strictEqual(r.state.stage, 'show'); assert.ok(r.cmd(p, { t: 'ac', i: 5 }, now).err); nx(r);
  assert.notStrictEqual(r.state.P[r.state.turn], p); assert.deepStrictEqual(r.view(p, 0).g.up, {});
  p = r.state.P[r.state.turn]; r.cmd(p, { t: 'ac', i: 0 }, now); r.cmd(p, { t: 'ac', i: pair(0) }, now); assert.strictEqual(score(r, p), 1); assert.strictEqual(r.state.P[r.state.turn], p, 'bulan yine oynar');
  for (let i = 0; i < 20; i++) if (!(i in r.state.found)) { r.cmd(p, { t: 'ac', i }, now); r.cmd(p, { t: 'ac', i: pair(i) }, now); }
  nx(r); assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.winner, p); assert.strictEqual(score(r, p), 10);
  ({ r } = mk('hafiza')); let n = 0; while (r.phase === 'play') { nx(r); assert.ok(++n < 20, 'herkes bırakınca biter'); }
}

/* ---- Refleks: cihazda ölçülen süre, internet hızı sonucu değiştirmez ---- */
{
  let { r, ids: [a, b] } = mk('refleks', { win: 3, trap: true }); let g = r.state.go; assert.ok(g >= 2000 && r.deadline() > g);
  assert.ok(r.cmd(a, { t: 'bas', ms: 0 }, g).err); assert.ok(r.cmd(a, { t: 'bas', ms: 1.5 }, g).err); assert.ok(r.cmd(a, { t: 'bas', ms: 9999 }, g).err);
  r.cmd(a, { t: 'bas', ms: 300 }, g + 320); assert.strictEqual(r.state.stage, 'wait'); assert.ok(!(a in r.view(b, 0).g.res), 'rakibin süresi tur bitmeden gitmez'); assert.deepStrictEqual(r.view(b, 0).g.done, [a]);
  r = reload(r); r.cmd(b, { t: 'bas', ms: 250 }, g + 700); assert.strictEqual(r.state.win, b, 'geç ulaşsa da hızlı basan alır'); assert.strictEqual(score(r, b), 1); nx(r);
  g = r.state.go; r.cmd(a, { t: 'bas', ms: -1 }, g - 500); assert.strictEqual(r.state.win, b, 'erken basan kaybeder'); nx(r);
  g = r.state.go; r.cmd(a, { t: 'bas', ms: 200 }, g - 3000); assert.strictEqual(r.state.res[a], -1, 'yeşilden önce süre bildirilemez'); assert.strictEqual(score(r, b), 3); nx(r); assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.winner, b);
  ({ r, ids: [a, b] } = mk('refleks', { win: 3 }, 5)); g = r.state.go; r.cmd(a, { t: 'bas', ms: 200 }, g + 200); assert.strictEqual(r.deadline(), g + 900, 'basan olunca kalanlar uzun beklenmez'); nx(r); assert.strictEqual(r.state.win, a);
  let n = 0; while (r.phase === 'play') { nx(r); assert.ok(++n < 30); }
}

/* ---- Renk Avı ---- */
{
  let { r, ids: [a, b] } = mk('renk', { win: 5 }, 3); let now = 10;
  for (let i = 0; i < 5; i++) {
    const { t, round } = r.state; assert.ok(t.odd < t.n * t.n); assert.ok(!r.cmd(b, { t: 'bul', k: (t.odd + 1) % (t.n * t.n), r: round }, now).err);
    r.cmd(b, { t: 'bul', k: t.odd, r: round }, now + 500); assert.strictEqual(r.state.stage, 'play', 'yanlış dokunan bekler'); r = reload(r);
    r.cmd(a, { t: 'bul', k: t.odd, r: round - 1 }, now); assert.strictEqual(r.state.stage, 'play', 'önceki turun dokunuşu sayılmaz');
    r.cmd(a, { t: 'bul', k: t.odd, r: round }, now); assert.strictEqual(r.state.win, a); r.cmd(b, { t: 'bul', k: t.odd, r: round }, now + 2000); assert.strictEqual(score(r, b), 0); now = r.deadline(); r.tick(now);
  }
  assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.winner, a); assert.ok(r.cmd(a, { t: 'bul', k: 1, r: 1 }, now).err);
}

/* ---- Halat Çekme ---- */
{
  let { r, ids: [a, b] } = mk('halat', { time: 60 }); const dogru = p => r.state.q[p].c.indexOf(r.state.q[p].a);
  assert.ok(!('a' in r.view(a, 0).g.q), 'cevap gitmez'); assert.notStrictEqual(JSON.stringify(r.view(a, 0).g.q), JSON.stringify(r.view(b, 0).g.q));
  r.cmd(b, { t: 'cvp', k: dogru(b), no: 0 }, 1); assert.strictEqual(r.state.pos, 1); r.cmd(b, { t: 'cvp', k: 0, no: 0 }, 1); assert.strictEqual(r.state.pos, 1, 'aynı soruya bir cevap');
  const y = (dogru(a) + 1) % 4; r.cmd(a, { t: 'cvp', k: y, no: 0 }, 1); assert.strictEqual(r.state.pos, 2, 'yanlış rakibe çektirir'); assert.strictEqual(r.state.last[a].ok, false);
  r.cmd(a, { t: 'cvp', k: dogru(a), no: 1 }, 300); assert.strictEqual(r.state.pos, 2, 'yanlıştan sonra kısa bekleme');
  r = reload(r); for (let i = 1; r.state.stage === 'play'; i++) assert.ok(!r.cmd(b, { t: 'cvp', k: dogru(b), no: i }, 2000 + i * 900).err);
  assert.strictEqual(r.state.pos, 7); nx(r); assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.winner, b);
  ({ r, ids: [a, b] } = mk('halat')); r.cmd(a, { t: 'cvp', k: r.state.q[a].c.indexOf(r.state.q[a].a), no: 0 }, 1); nx(r); nx(r); assert.strictEqual(r.result.winner, a, 'süre bitince halat kimdeyse');
}

/* ---- Gerçek Logo: logolar sırasıyla seçilir, veri dosyasıyla aynı kalmalı ---- */
{
  globalThis.window = globalThis; (0, eval)(fs.readFileSync(path.join(__dirname, '../logo-data.js'), 'utf8')); delete globalThis.window;
  const h = { araba: 'a', giyim: 'g', yemek: 'y', teknoloji: 't', uygulama: 'u', oyun: 'o', diger: 'd' };
  assert.strictEqual(LOGOS.map(l => (l.w / l.h < 2.4 && l.h / l.w < 2 ? h[l.k].toUpperCase() : h[l.k])).join(''), Logo.SIRA, 'logo-data.js değişti: logo.js SIRA güncellenmeli');
  for (let i = 0; i < LOGOS.length; i++) for (const s of [0, 1, 777]) { const l = Logo.secenek(LOGOS[i], s); assert.strictEqual(new Set(l.map(x => Logo.svg(LOGOS[i], x))).size, 4, LOGOS[i].n); assert.strictEqual(JSON.stringify(l), JSON.stringify(Logo.secenek(LOGOS[i], s)), 'iki cihazda aynı'); }
  let { r, ids: [a, b] } = mk('logo', { konu: 'araba', rounds: 5 });
  const seen = new Set();
  while (r.phase === 'play') {
    const q = r.state.q; assert.strictEqual(LOGOS[q.pub.l].k, 'araba'); seen.add(q.pub.l); assert.deepStrictEqual(q.pub.o.slice().sort(), [0, 1, 2, 3]);
    assert.ok(!r.view(a, 0).g.sol); const t = r.deadline() - 9000; r.cmd(a, { t: 'ans', v: q.sol.i }, t); r = reload(r); r.cmd(b, { t: 'ans', v: (q.sol.i + 1) % 4 }, t); assert.strictEqual(r.state.stage, 'rev'); nx(r);
  }
  assert.strictEqual(seen.size, 5); assert.strictEqual(r.result.winner, a); assert.strictEqual(score(r, b), 0);
}

/* ---- Podyum ---- */
{
  let { r, ids: [a, b] } = mk('podyum', { tur: 3 }); let now = 1; small(r, a);
  const bul = (t, f = () => true) => r.state.w.findIndex((p, k) => p.t === t && !P.elbise(p) && f(p, k) && !r.state.giy.some(g => Object.values(g).includes(k)));
  const giy = (p, k, al = true) => r.cmd(p, { t: 'sec', k, al }, now), g = p => r.state.giy[r.state.P.indexOf(p)];
  for (let d = 0; d < 3; d++) {
    assert.ok(r.cmd(a, { t: 'hazir' }, now).err, 'eksik kombinle hazır olunmaz');
    for (const p of [a, b]) for (const t of Object.keys(P.YER)) assert.ok(!giy(p, bul(t)).err);
    const k = g(b).ust; assert.ok(!giy(a, k).err); assert.strictEqual(g(a).ust, k, 'kaptı'); assert.ok(!('ust' in g(b))); assert.ok(giy(a, g(b).alt).err, 'tek kapma hakkı'); assert.strictEqual(r.state.ev.by, a);
    giy(b, k, false); assert.strictEqual(g(a).ust, k, 'eski ekrana göre gelen istek bir şey bozmaz');
    r = reload(r); giy(b, bul('ust')); assert.ok(!r.cmd(b, { t: 'hazir' }, now).err); assert.strictEqual(r.deadline(), now + 15000); giy(b, bul('alt')); assert.strictEqual(r.state.kilit[1], true);
    r.cmd(a, { t: 'hazir' }, now); assert.strictEqual(r.state.stage, 'show'); assert.ok(r.state.sk.flat().every(x => x >= 0 && x <= 10));
    r.cmd(a, { t: 'gec' }, now + 1000); assert.strictEqual(r.view(a, 0).g.gec.length, 0, 'gösteri bitmeden geçilmez');
    now += 8000; r.cmd(a, { t: 'gec' }, now); r.cmd(b, { t: 'gec' }, now); assert.strictEqual(r.deadline(), now); r.tick(now);
  }
  assert.strictEqual(r.phase, 'over'); assert.ok(r.result.eniyi.t > 0 && r.result.eniyi.g.ust); assert.strictEqual(r.result.rows.reduce((s, x) => s + x.pts, 0), score(r, a) + score(r, b));
  ({ r, ids: [a, b] } = mk('podyum')); now = 1; const e = r.state.w.findIndex(p => P.elbise(p)); if (e >= 0) { giy(a, bul('alt')); giy(a, e); assert.ok(!('alt' in g(a)), 'elbise altı çıkarır'); giy(a, bul('alt')); assert.ok(!('ust' in g(a)), 'alt giyince elbise çıkar'); }
  let n = 0; while (r.phase === 'play') { nx(r); assert.ok(++n < 20); }
}

/* ---- Kanka Bilekliği ---- */
{
  let { r, ids: [a, b] } = mk('bilek', { n: 8, dusun: 4 }); const qs = new Set();
  for (let i = 0; i < 8; i++) {
    const g = r.view(a, 0).g; assert.strictEqual(g.r, i); assert.strictEqual(g.c.length, 4); qs.add(g.q); const t = r.deadline(), tahmin = r.state.P[1 - r.state.kim], sahip = r.state.P[r.state.kim];
    r.cmd(a, { t: 'bas', k: 0, r: i }, t - 2000); assert.deepStrictEqual(r.state.bas, {}, 'BAS demeden basılmaz'); r.tick(t);
    r.cmd(sahip, { t: 'bas', k: 2, r: i }, t + 100); assert.deepStrictEqual(r.view(tahmin, 0).g.bas, {}, 'arkadaşının cevabı gitmez'); assert.deepStrictEqual(r.view(tahmin, 0).g.done, [sahip]); r = reload(r);
    if (i === 6) nx(r); else r.cmd(tahmin, { t: 'bas', k: i === 7 ? 1 : 2, r: i }, t + 300);
    assert.strictEqual(r.state.stage, 'cevap'); nx(r);
    if (i < 6) { assert.strictEqual(r.state.stage, 'sec'); r.cmd(sahip, { t: 'boncuk', i: 0 }, t); assert.strictEqual(r.state.stage, 'sec', 'boncuğu tahmin eden seçer'); if (i % 2) r.cmd(tahmin, { t: 'boncuk', i: 1 }, t); else nx(r); assert.strictEqual(r.state.stage, 'ara'); nx(r); }
    small(r, a);
  }
  assert.strictEqual(r.phase, 'over'); assert.strictEqual(qs.size, 8); assert.strictEqual(r.result.l.filter(x => x.dugum).length, 2); assert.strictEqual(r.result.bildi[0] + r.result.bildi[1], 6); assert.deepStrictEqual(r.result.sordu, [4, 4]);
}

/* ---- oda sunucusu bütün oyunları tanır ---- */
import('../worker/rooms.js').then(() => {
  const ui = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8'), all = [...ui.matchAll(/MP\.open\(root, '(\w+)'/g)].map(m => m[1]).concat(['logo', 'halat', 'refleks', 'renk', 'dort', 'hafiza', 'podyum', 'bilek']);
  all.forEach(id => assert.ok(MP.games[id], id)); assert.ok(all.length >= 19);
  console.log('çevrimiçi oda oyunları testleri geçti (' + all.length + ' oyun)');
}).catch(e => { console.error(e); process.exit(1); });
