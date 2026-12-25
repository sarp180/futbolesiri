// Çakmak Kimde?: sözler, tur akışı, gizlilik (yanan söz kimseye gitmez), süre, bağlantısı kopan oyuncu, aynı ekran, kaydet/yükle. Çalıştır: node test/cakmak.test.js
const assert = require('assert');
for (const f of ['core', 'quiz', 'games/cakmak']) require('../mp/' + f + '.js'); // window yok: sunucudaki gibi
const { MP } = globalThis, { DESTE, sade, kim, UZUN } = MP.cakmak;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = (cfg = {}, n = 5, local = false) => {
  const r = new MP.Room({ code: 'TEST1', game: 'cakmak', cfg, local }, rnd), ids = Array.from({ length: n }, (_, i) => r.join({ name: 'O' + i }, 0).pid);
  return { r, ids, e: r.cmd(ids[0], { t: 'start' }, 0).err || r.cmd(ids[0], { t: 'go' }, 0).err };
};
const reload = r => MP.Room.load(JSON.parse(JSON.stringify(r.save())), rnd);
const T = 1e6; // sayım bitmiş bir an (beraberlikten sonra yeni sayımın sonu)
const oyna = (r, alan, veren) => { const { al, ver, ac } = r.state, t = Math.max(T, ac); assert.ok(!r.cmd(al, { t: 'el', e: alan }, t).err); assert.ok(!r.cmd(ver, { t: 'el', e: veren }, t).err); };
const gec = r => assert.ok(r.tick(r.deadline()));

/* ---- sözler ---- */
const hep = Object.values(DESTE).flat();
assert.ok(hep.length >= 100, 'söz sayısı: ' + hep.length); assert.strictEqual(new Set(hep).size, hep.length, 'aynı söz iki kez yok');
hep.forEach(s => { assert.strictEqual(sade(s), s, s); assert.ok(s.length <= UZUN, s); });
assert.strictEqual(sade('  "En kokuşmuş   kişiye bu çakmağı ver." '), 'En kokuşmuş'); assert.strictEqual(sade('en komik kişi'), 'en komik'); assert.strictEqual(sade('<b>x</b>'), 'b x /b');
assert.strictEqual([...sade('a'.repeat(200))].length, UZUN); assert.strictEqual(sade(null), '');
assert.deepStrictEqual([kim('tas', 'makas'), kim('makas', 'kagit'), kim('kagit', 'tas'), kim('makas', 'tas'), kim('tas', 'tas')], [1, 1, 1, -1, 0]);

/* ---- kişi sayısı ---- */
assert.ok(mk({}, 2).e, 'iki kişiyle oynanmaz'); assert.ok(!mk({}, 3).e); assert.ok(!mk({}, 16).e);
assert.strictEqual(mk({}, 3).r.state.stage, 'ver', 'üç kişide sözü oyun söyler'); assert.strictEqual(mk({ soz: 'oyun' }, 6).r.state.stage, 'ver'); assert.strictEqual(mk({}, 4).r.state.stage, 'soz');

/* ---- tur: alan kazanır, söz açılır ---- */
{
  let { r, ids } = mk({ rounds: 5 }); let s = r.state; const { soy, ver } = s, bos = ids.filter(i => i !== soy && i !== ver);
  assert.notStrictEqual(soy, ver);
  ids.concat('D').forEach(id => { const g = r.view(id, 0).g; assert.strictEqual(!!g.kart, id === soy, 'kartlar sadece fısıldayanda'); assert.ok(!('soz' in g)); });
  assert.strictEqual(r.view(soy, 0).g.kart.length, 3);
  assert.ok(r.cmd(ver, { t: 'kart', i: 0 }, 0).err); assert.ok(r.cmd(soy, { t: 'kart', i: 3 }, 0).err); assert.ok(r.cmd(soy, { t: 'yaz', s: ' a ' }, 0).err); assert.ok(r.cmd(soy, { t: 'sonraki' }, 0).err);
  const eski = r.view(soy, 0).g.kart; r.cmd(soy, { t: 'karistir' }, 0); assert.ok(!r.view(soy, 0).g.kart.some(k => eski.includes(k)), 'başka kartlar');
  assert.ok(!r.cmd(soy, { t: 'yaz', s: 'en GİZLİ kişiye bu çakmağı ver' }, 0).err); r = reload(r); s = r.state;
  assert.strictEqual(s.stage, 'ver');
  ids.concat('D').forEach(id => assert.strictEqual(r.view(id, 0).g.soz, id === ver ? 'en GİZLİ' : undefined, 'söz sadece verende'));
  assert.deepStrictEqual(r.view(ver, 0).g.aday.slice().sort(), bos.slice().sort());
  assert.ok(r.cmd(ver, { t: 'ver', kime: soy }, 0).err, 'fısıldayana verilmez'); assert.ok(r.cmd(ver, { t: 'ver', kime: ver }, 0).err); assert.ok(r.cmd(bos[0], { t: 'ver', kime: bos[1] }, 0).err);
  assert.ok(!r.cmd(ver, { t: 'ver', kime: bos[0] }, 0).err); assert.strictEqual(s.stage, 'al'); assert.ok(r.cmd(ver, { t: 'basla' }, 0).err, 'odada süreyle geçer'); gec(r);
  assert.ok(r.cmd(bos[1], { t: 'el', e: 'tas' }, T).err, 'sadece ikisi oynar'); assert.ok(r.cmd(ver, { t: 'el', e: 'kaya' }, T).err);
  r.cmd(ver, { t: 'el', e: 'tas' }, T); assert.ok(r.cmd(ver, { t: 'el', e: 'kagit' }, T).err, 'el değişmez');
  { const g = r.view(bos[0], 0).g; assert.ok(!('el' in g) && !('ben' in g), 'rakibin eli gizli'); assert.deepStrictEqual(g.hazir, [ver]); assert.strictEqual(r.view(ver, 0).g.ben, 'tas'); }
  r.cmd(bos[0], { t: 'el', e: 'tas' }, T); assert.strictEqual(s.stage, 'el'); assert.strictEqual(s.kaz, null); gec(r); assert.strictEqual(s.stage, 'tkm', 'berabere: tekrar'); assert.strictEqual(s.tekrar, 1);
  oyna(r, 'kagit', 'tas'); ids.forEach(id => assert.ok(!('soz' in r.view(id, 0).g), 'el açılırken söz henüz gitmez')); gec(r);
  assert.strictEqual(s.stage, 'son'); ids.concat('D').forEach(id => assert.strictEqual(r.view(id, 0).g.soz, 'en GİZLİ', 'söz herkese açılır')); gec(r);
  assert.strictEqual(s.round, 2); assert.strictEqual(s.ver, bos[0], 'çakmak kimdeyse o verir');
}

/* ---- alan kaybeder: söz hiçbir yerde kalmaz ---- */
{
  let { r, ids } = mk({ rounds: 5 }); const s = r.state; r.cmd(s.soy, { t: 'yaz', s: 'en SAKLI' }, 0); r.cmd(s.ver, { t: 'ver', kime: r.view(s.ver, 0).g.aday[0] }, 0); gec(r);
  oyna(r, 'tas', 'kagit'); gec(r);
  assert.strictEqual(s.acildi, false); assert.ok(!JSON.stringify(r.save()).includes('SAKLI'), 'odada bile kalmaz');
  ids.concat('D').forEach(id => assert.ok(!JSON.stringify(r.view(id, 0)).includes('SAKLI')));
  while (r.phase === 'play') r.tick(r.deadline());
  assert.ok(!JSON.stringify(r.view(ids[0], 0)).includes('SAKLI'), 'oyun sonunda da çıkmaz');
  assert.strictEqual(r.result.acilan.length + r.result.yanan, 5); assert.strictEqual(r.result.winner, null);
}

/* ---- kimse dokunmasa da oyun biter; herkes sırayla fısıldar ---- */
{
  let { r, ids } = mk({ rounds: 20 }, 6); const fis = {};
  for (let i = 0; i < 2000 && r.phase === 'play'; i++) { if (r.state.stage === 'soz') { const k = r.state.round; fis[k] = r.state.soy; } if (i % 9 === 0) r = reload(r); r.tick(r.deadline()); }
  assert.strictEqual(r.phase, 'over'); const say = ids.map(id => Object.values(fis).filter(x => x === id).length); assert.strictEqual(say.reduce((a, b) => a + b), 20); assert.ok(Math.min(...say) >= 2, 'fısıldama paylaşılır: ' + say);
  ['again', 'start', 'go'].forEach(t => r.cmd(ids[0], { t }, 0)); assert.strictEqual(r.phase, 'play'); assert.strictEqual(r.state.yanan, 0);
}

/* ---- bağlantısı kopan: çakmak ona verilmez, sırası beklenmez ---- */
{
  const { r, ids } = mk({ rounds: 8 }, 6); r.conn(ids[5], false); r.conn(ids[4], false);
  let verdi = 0;
  for (let i = 0; i < 400 && r.phase === 'play'; i++) { const s = r.state; if (s.stage === 'ver') { assert.ok(!r.view(s.ver, 0).g.aday.some(x => x === ids[4] || x === ids[5])); verdi++; } if (s.stage === 'soz' && s.round > 1) assert.ok(![ids[4], ids[5]].includes(s.soy)); r.tick(r.deadline()); }
  assert.ok(verdi >= 8);
}

/* ---- aynı ekran: gizli adımlarda süre yok, sayım bitmeden basılmaz ---- */
{
  const { r } = mk({ rounds: 5 }, 4, true), s = r.state;
  assert.strictEqual(s.stage, 'soz'); assert.strictEqual(r.deadline(), 0); assert.strictEqual(r.view('L', 0).g.kart.length, 3);
  r.cmd('p1', { t: 'kart', i: 1, as: s.soy }, 0); assert.strictEqual(r.deadline(), 0); assert.ok(r.view('L', 0).g.soz);
  r.cmd('p1', { t: 'ver', kime: r.view('L', 0).g.aday[0], as: s.ver }, 0); assert.strictEqual(r.deadline(), 0); assert.ok(!('soz' in r.view('L', 0).g));
  r.cmd('p1', { t: 'basla' }, 1000); assert.ok(r.cmd('p1', { t: 'el', e: 'tas', as: s.al }, 1500).err, 'sayım bitmeden olmaz'); assert.ok(r.deadline() > s.ac);
  r.cmd('p1', { t: 'el', e: 'tas', as: s.al }, 9000); r.cmd('p1', { t: 'el', e: 'makas', as: s.ver }, 9000); r.tick(r.deadline());
  assert.strictEqual(s.stage, 'son'); assert.ok(s.acildi); assert.strictEqual(r.deadline(), 0); r.cmd('p1', { t: 'sonraki' }, 9000); assert.strictEqual(s.round, 2);
  r.cmd('p1', { t: 'end' }, 9000); assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.acilan.length, 1);
}

/* ---- aynı odada sözler tekrar etmez ---- */
{
  const { r, ids } = mk({ rounds: 20, soz: 'oyun' }, 5), cikan = [];
  for (let o = 0; o < 3; o++) { while (r.phase === 'play') { if (r.state.stage === 'ver') cikan.push(r.state.soz); r.tick(r.deadline()); } ['again', 'start', 'go'].forEach(t => r.cmd(ids[0], { t }, 0)); }
  assert.strictEqual(cikan.length, 60); assert.strictEqual(new Set(cikan).size, 60);
  const k = mk({ rounds: 20, soz: 'oyun', deste: 'iyi' }, 5).r; while (k.phase === 'play') { if (k.state.stage === 'ver') assert.ok(DESTE.iyi.includes(k.state.soz)); k.tick(k.deadline()); }
}
console.log('cakmak.test: hepsi geçti (' + hep.length + ' söz)');
