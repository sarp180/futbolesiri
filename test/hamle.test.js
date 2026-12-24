// İyimser hamle (hamle.js): ekranda hemen görünür, sunucu kazanır, yazılamazsa geri alınır. Çalıştır: node test/hamle.test.js
const assert = require('assert');
require('../hamle.js');
const wait = ms => new Promise(r => setTimeout(r, ms)), clone = o => JSON.parse(JSON.stringify(o));
// sunucu: yazma ve dinleme 20 ms gecikir
function kur(d) {
  const S = { d, fail: false, writes: 0 }, seen = [];
  S.H = Hamle({ clone, write: async f => {
    await wait(20); if (S.fail) throw new Error('ağ'); const p = f(clone(S.d)); if (!p) return null;
    S.writes++; for (const [k, v] of Object.entries(p)) { const ks = k.split('.'); let o = S.d; ks.slice(0, -1).forEach(x => { o = o[x]; }); o[ks.at(-1)] = v; }
    const s = clone(S.d); setTimeout(() => S.H.server(s), 20); return p;
  } });
  S.H.sub(x => seen.push(x)); S.H.server(clone(d)); S.seen = seen; return S;
}
(async () => {
  const at = me => d => (d.state.turn === me ? { 'state.turn': 1 - me, ['state.sc.' + me]: d.state.sc[me] + 1 } : null);
  let S = kur({ status: 'live', state: { turn: 0, sc: [0, 0] } });
  let p = S.H.tx(at(0)); await null; await null;
  assert.strictEqual(S.seen.length, 2, 'cevap gelmeden ekranda'); assert.deepStrictEqual(S.seen[1].state, { turn: 1, sc: { 0: 1, 1: 0 } });
  assert.strictEqual(S.d.state.turn, 0); await p; await wait(40);
  assert.strictEqual(S.d.state.turn, 1); assert.ok(S.seen.every((x, i) => !i || x.state.turn === 1), 'geri sıçrama yok');

  // rakip önce davrandı: hamle geçersiz, ekran gerçek duruma döner
  S = kur({ status: 'live', state: { res: null } }); const kap = me => d => (d.state.res ? null : { 'state.res': me });
  p = S.H.tx(kap('ben')); await wait(5); assert.strictEqual(S.seen.at(-1).state.res, 'ben');
  S.d.state.res = 'rakip'; assert.strictEqual(await p, null); S.H.server(clone(S.d)); assert.strictEqual(S.seen.at(-1).state.res, 'rakip');

  // bağlantı hatası: geri alınır, hata çağırana gider
  S = kur({ status: 'live', state: { res: null } }); S.fail = true;
  await assert.rejects(S.H.tx(kap('ben'))); assert.strictEqual(S.seen.at(-1).state.res, null);

  // arka arkaya iki hamle sırayla yazılır; rastgele seçim ekranda ne çıktıysa o yazılır
  S = kur({ status: 'live', state: { l: [] } }); const ekle = () => d => ({ 'state.l': d.state.l.concat(Math.random()) });
  const a = S.H.tx(ekle()), b = S.H.tx(ekle()); await wait(2); const l = S.seen.at(-1).state.l; assert.strictEqual(l.length, 2);
  await a; await b; await wait(40); assert.strictEqual(S.d.state.l.length, 2); assert.strictEqual(S.d.state.l[0], l[0]); assert.strictEqual(S.writes, 2);
  assert.deepStrictEqual(S.seen.at(-1).state.l, S.d.state.l);

  // oda silindi
  S.H.server(null); assert.strictEqual(S.seen.at(-1), null);
  console.log('iyimser hamle testleri geçti');
})().catch(e => { console.error(e); process.exit(1); });
