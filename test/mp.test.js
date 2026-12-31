const assert = require('assert');
for (const f of ['pdb-data', 'pdb', 'core', 'games/xox']) require('../mp/' + f + '.js');
const { MP, PDB } = globalThis;

let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const mk = (cfg, n = 2) => {
  const r = new MP.Room({ code: 'TEST1', game: 'xox', cfg }, rnd);
  const ids = Array.from({ length: n }, (_, i) => r.join({ name: 'Oyuncu' + i }, 0).pid);
  assert.ok(!r.cmd(ids[0], { t: 'start' }, 0).err); assert.ok(!r.cmd(ids[0], { t: 'go' }, 0).err);
  return { r, ids };
};
const cellAns = (r, i) => r.state.ans[i].find(n => !r.state.used.includes(n));
const wrongFor = (r, i) => PDB.all.find(p => !r.state.ans[i].includes(p.name)).name;

assert.deepStrictEqual(PDB.suggest('  ÖZİL ').map(p => p.name), ['Mesut Özil']);
assert.ok(PDB.suggest('stur')[0].name === 'Daniel Sturridge');
const s = PDB.suggest('ar'); assert.strictEqual(new Set(s.map(p => p.name)).size, s.length);
assert.deepStrictEqual(PDB.resolve('Lewandowsky').map(p => p.name), ['Robert Lewandowski']);
assert.deepStrictEqual(PDB.resolve('Mesy'), []);

{ const { r } = mk({ level: 'kolay' }); assert.ok(r.state.ans.every(a => a.length >= 3)); }

{
  const { r, ids: [a, b] } = mk({ mode: 'sira', time: 30 });
  const t0 = 1000; r.state.end = r.state.deadline = t0 + 30000;
  assert.strictEqual(r.state.turn, 'X');
  assert.ok(r.cmd(b, { t: 'claim', cell: 0, name: cellAns(r, 0) }, t0).err, 'sırası olmayan oynayamaz');
  const n0 = cellAns(r, 0);
  r.cmd(a, { t: 'claim', cell: 0, name: n0, n: 1 }, t0);
  assert.strictEqual(r.state.cells[0].s, 'X'); assert.strictEqual(r.state.turn, 'O');
  assert.ok(r.cmd(a, { t: 'claim', cell: 1, name: cellAns(r, 1), n: 1 }, t0).dup);
  const dupCell = r.state.ans.findIndex((x, i) => i && x.includes(n0));
  if (dupCell > 0) { r.cmd(b, { t: 'claim', cell: dupCell, name: n0 }, t0); assert.strictEqual(r.state.ev.r, MP.R.BAD); assert.strictEqual(r.state.turn, 'X'); r.cmd(a, { t: 'pass' }, t0); }
  const before = r.state.turn, who = before === 'X' ? a : b;
  r.cmd(who, { t: 'claim', cell: 4, name: wrongFor(r, 4) }, t0);
  assert.strictEqual(r.state.ev.r, MP.R.NO); assert.notStrictEqual(r.state.turn, before);
  const tt = r.state.turn; r.tick(r.state.deadline);
  assert.strictEqual(r.state.ev.r, MP.R.TIME); assert.notStrictEqual(r.state.turn, tt);
}

{
  const { r, ids: [a, b] } = mk({ mode: 'hiz', time: 30 });
  const t0 = 5000; r.state.end = r.state.deadline = t0 + 30000;
  const ra = r.cmd(a, { t: 'buzz' }, t0), rb = r.cmd(b, { t: 'buzz' }, t0);
  assert.ok(ra.ok && rb.err); assert.strictEqual(r.state.bz.who, 'X');
  assert.ok(r.cmd(b, { t: 'claim', cell: 0, name: cellAns(r, 0) }, t0).err, 'kilitli taraf yazamaz');
  assert.strictEqual(r.state.deadline, t0 + 2000, '2 sn hazırlık');
  r.cmd(a, { t: 'len', len: 3 }, t0 + 1500); assert.strictEqual(r.state.deadline, t0 + 30000);
  r.cmd(a, { t: 'len', len: 0 }, t0 + 29000); assert.strictEqual(r.state.deadline, t0 + 30000, 'tur süresi aşılmaz');
  r.cmd(a, { t: 'len', len: 0 }, t0 + 10000); assert.strictEqual(r.state.deadline, t0 + 12000);
  r.tick(t0 + 12000);
  assert.strictEqual(r.state.ev.r, MP.R.TIME); assert.strictEqual(r.state.bz.who, 'O'); assert.strictEqual(r.state.holder, b);
  assert.ok(r.cmd(a, { t: 'buzz' }, t0 + 12100).err, 'hakkını kaybeden bu turda tekrar basamaz');
  r.cmd(b, { t: 'len', len: 2 }, t0 + 12500);
  r.cmd(b, { t: 'claim', cell: 4, name: cellAns(r, 4) }, t0 + 13000);
  assert.strictEqual(r.state.cells[4].s, 'O'); assert.strictEqual(r.state.bz.who, null); assert.deepStrictEqual(r.state.bz.out, []);
  assert.strictEqual(r.state.deadline, t0 + 13000 + 30000);
  r.tick(r.state.deadline); assert.strictEqual(r.state.ev.k, 'time');
}

{
  const { r, ids: [a, b] } = mk({ mode: 'sira', rounds: 1 });
  const play = (pid, i) => r.cmd(pid, { t: 'claim', cell: i, name: cellAns(r, i) }, 1);
  play(a, 0); play(b, 3); play(a, 1); play(b, 4); play(a, 2);
  assert.strictEqual(r.state.stage, 'break'); assert.strictEqual(r.state.bw, 'X'); assert.deepStrictEqual(r.state.line, [0, 1, 2]);
  assert.ok(r.view(a, 1).g.ans); r.cfg.reveal = false; assert.strictEqual(r.view(a, 1).g.ans, undefined); assert.strictEqual(r.view(a, 1).g.ans, undefined);
  r.tick(r.state.deadline);
  assert.strictEqual(r.phase, 'over'); assert.strictEqual(r.result.winner, 'X');
  r.cmd(a, { t: 'again' }, 2);
  assert.strictEqual(r.phase, 'lobby'); assert.strictEqual(r.state, null);
}

{
  const r = new MP.Room({ code: 'TEST2', game: 'xox', cfg: { teams: false } }, rnd);
  const js = Array.from({ length: 12 }, (_, i) => r.join({ name: 'Ali' }, 0));
  assert.strictEqual(new Set(r.players.map(p => p.name)).size, 12, 'aynı isimler ayrışır');
  assert.ok(r.cmd(js[0].pid, { t: 'start' }, 0).err, 'takımsız 12 kişi başlayamaz');
  r.cmd(js[0].pid, { t: 'cfg', cfg: { teams: true } }, 0);
  assert.ok(r.cmd(js[3].pid, { t: 'cfg', cfg: { teams: false } }, 0).err, 'ayarı sadece oda sahibi değiştirir');
  r.cmd(js[0].pid, { t: 'start' }, 0); r.cmd(js[0].pid, { t: 'go' }, 0);
  assert.strictEqual(r.state.sides.X.length + r.state.sides.O.length, 12);
  r.conn(js[5].pid, false);
  assert.strictEqual(r.view(js[0].pid, 0).players.find(p => p.id === js[5].pid).on, false);
  assert.strictEqual(r.join({ token: js[5].token }, 0).pid, js[5].pid, 'aynı jetonla geri döner');
  assert.ok(!JSON.stringify(r.view(js[0].pid, 0)).includes(js[5].token), 'jetonlar başkasına gitmez');
  assert.ok(!('ans' in r.view(js[0].pid, 0).g), 'cevaplar oyun sırasında gitmez');
  const back = MP.Room.load(JSON.parse(JSON.stringify(r.save())), rnd);
  assert.deepStrictEqual(back.view('p1', 0), r.view('p1', 0));
}
console.log('çok oyunculu çekirdek + XOX testleri geçti');
