// Tahtada iki kişi (tek ekran) kuralları: önce basan yazar, satranç saati, sırayla işaretleme. Çalıştır: node test/duo.test.js
const assert = require('assert');
globalThis.window = globalThis;
for (const f of ['../mp/pdb-data', '../mp/pdb', '../mp/core', '../mp/facts', '../mp/career-data', '../mp/quiz', '../mp/games/quiz-games', '../mp/games/kor', '../mp/games/altmis']) require(f + '.js');
const { MP, PDB } = globalThis, R = MP.R;
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = (game, cfg = {}, n = 2, local = true) => {
  const r = new MP.Room({ code: '', game, cfg, local }, rnd);
  const ids = Array.from({ length: n }, (_, i) => r.join({ name: 'O' + i }, 0).pid);
  r.cmd(ids[0], { t: 'start' }, 0); r.cmd(ids[0], { t: 'go' }, 0);
  return { r, ids, send: (as, m, t) => r.cmd(local ? 'L' : as, Object.assign({}, m, local ? { as } : {}), t) };
};
const score = (r, id) => r.find(id).score;

{ // emoji: basan yazar, rakip bekler; yanlışta hak rakibe geçer, süre basıldığı yerden sürer
  const { r, ids: [a, b], send } = mk('emoji', { time: 30 });
  assert.ok(!send(a, { t: 'buzz' }, 5000).err);
  assert.ok(send(b, { t: 'buzz' }, 5100).err); assert.ok(send(b, { t: 'ans', v: r.state.q.sol.text }, 5100).err);
  const wrong = PDB.all.find(p => p.name !== r.state.q.sol.text).name;
  send(a, { t: 'ans', v: wrong }, 9000);
  assert.strictEqual(r.state.stage, 'q'); assert.strictEqual(r.state.buzz, null);
  assert.strictEqual(r.deadline(), 9000 + 25000, 'soru kaldığı süreden devam eder');
  assert.ok(send(a, { t: 'buzz' }, 9100).err, 'yanlış yapan aynı soruda bir daha basamaz');
  send(b, { t: 'buzz' }, 10000); send(b, { t: 'ans', v: r.state.q.sol.text }, 12000);
  assert.strictEqual(r.state.win, b); assert.strictEqual(r.state.stage, 'rev'); assert.ok(score(r, b) >= 500 && score(r, a) === 0);
}
{ // emoji: basıp yazamayan hakkını kaybeder; ikisi de yanarsa tur biter
  const { r, ids: [a, b], send } = mk('emoji', { time: 30 });
  send(a, { t: 'buzz' }, 1000); r.tick(r.deadline()); assert.strictEqual(r.state.lock[a], true);
  send(b, { t: 'buzz' }, 14000); r.tick(r.deadline()); assert.strictEqual(r.state.stage, 'rev');
}
{ // bul: ikisi de geçince yeni ipucu açılır, son ipucunda tur biter
  const { r, ids: [a], send } = mk('bul', {});
  const n = r.state.q.clues.length; let t = 100;
  for (let i = 1; i < n; i++) { send(a, { t: 'skip' }, t); r.tick(t); assert.strictEqual(r.state.clue, i + 1); t += 100; }
  send(a, { t: 'skip' }, t); assert.strictEqual(r.state.stage, 'rev');
}
{ // 60 saniye: doğru cevap sırayı geçirir, yanlış 2 sn götürür, iki saat de bitince tur biter
  const { r, ids: [a, b], send } = mk('altmis', { time: 60, rounds: 1 });
  const c = r.state.cat, fit = PDB.all.filter(p => (c.t === 'club' ? p.clubs.includes(c.v) : p.nat === c.v) && PDB.resolve(p.name)[0].name === p.name);
  assert.ok(send(b, { t: 'say', name: fit[0].name }, 1000).err, 'sıra ilk oyuncuda');
  send(a, { t: 'say', name: 'zzzzqq' }, 5000); assert.strictEqual(r.state.clock[a], 53000); assert.strictEqual(r.state.turn, a);
  send(a, { t: 'say', name: fit[0].name }, 6000); assert.strictEqual(r.state.clock[a], 52000); assert.strictEqual(r.state.turn, b);
  r.tick(r.deadline()); assert.strictEqual(r.state.turn, a, 'saati biten durur, diğeri sürdürür'); assert.strictEqual(r.state.stage, 'play');
  r.tick(r.deadline()); assert.strictEqual(r.state.stage, 'rev');
}
{ // harita: sırayla; ikinci oyuncu bitirince tur biter, sonraki soruda diğeri başlar
  const { r, ids: [a, b], send } = mk('harita', { rounds: 5 });
  assert.strictEqual(r.state.turn, a); assert.ok(send(b, { t: 'ans', v: [41, 29] }, 100).err);
  send(a, { t: 'ans', v: [41, 29] }, 200); assert.strictEqual(r.state.turn, b); assert.strictEqual(r.state.stage, 'q');
  send(b, { t: 'ans', v: [39, 32] }, 300); assert.strictEqual(r.state.stage, 'rev');
  r.tick(r.deadline()); assert.strictEqual(r.state.turn, b);
}
{ // çevrimiçi odada hiçbir şey değişmez: herkes aynı anda, basma yok
  const { r, ids: [a, b], send } = mk('harita', {}, 2, false);
  assert.strictEqual(r.state.turn, null); assert.ok(!send(b, { t: 'ans', v: [41, 29] }, 100).err);
  const e = mk('emoji', {}, 2, false); assert.ok(e.send(e.ids[0], { t: 'buzz' }, 10).err);
  assert.strictEqual(mk('altmis', {}, 2, false).r.state.turn, null);
}
console.log('iki kişilik tahta testleri geçti');
