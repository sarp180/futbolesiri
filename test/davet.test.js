// Tek davet kuralı (firebase.js tekDavet) ve oyuncu simgeleri. node test/davet.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../firebase.js'), 'utf8').replace(/\r\n/g, '\n');
const a = src.indexOf("const DAVET = 'fe.davet'"), b = src.indexOf('function showCalls()'); assert(a > 0 && b > a);
let now = 1e6, haber = 0; const depo = {};
const G = new Function('localStorage', 'Date', 'sentChanged', 'setTimeout', 'INVITE_TTL', 'kim', `let me = { uid: 'ben' }; kim.ol = u => { me = u && { uid: u }; };\n${src.slice(a, b)}\nreturn { davetli, davetYaz, tekDavet };`);
const kim = {}, { davetli, davetYaz, tekDavet } = G({ getItem: k => depo[k] || null, setItem: (k, v) => { depo[k] = v; } }, { now: () => now }, () => { haber++; }, () => 0, 120000, kim);
(async () => {
  let giden = 0; const yolla = () => tekDavet('ali', async () => { giden++; return 'ok'; });
  assert.strictEqual(davetli('ali'), false); assert.strictEqual(await yolla(), 'ok'); assert(davetli('ali') && haber > 0, 'gönderince tuş griye döner');
  await assert.rejects(yolla, /davetli/); await assert.rejects(yolla, /davetli/); assert.strictEqual(giden, 1, 'ikinci davet gitmez');
  assert(!davetli('veli')); await tekDavet('veli', async () => {}); // başka arkadaş etkilenmez
  kim.ol('oteki'); assert(!davetli('ali'), 'aynı tahtadaki başka hesap etkilenmez'); kim.ol('ben');
  now += 119000; assert(davetli('ali')); now += 1001; assert(!davetli('ali'), 'iki dakika sonra yeniden açılır'); await yolla(); assert.strictEqual(giden, 2);
  davetYaz('ali', 0); assert(!davetli('ali'), 'kabul edilince açılır');
  await assert.rejects(tekDavet('ali', async () => { throw new Error('ağ'); }), /ağ/); assert(!davetli('ali'), 'gitmeyen davet tuşu kapatmaz');
  // aynı anda iki basış
  giden = 0; const r = await Promise.allSettled([yolla(), yolla(), yolla()]); assert.strictEqual(giden, 1); assert.strictEqual(r.filter(x => x.status === 'fulfilled').length, 1);
  kim.ol(null); assert(!davetli('ali'));

  // Simgeler: her anahtarın çizimi var, çizimde işaret (emoji) yok, ekrana basan dosyalarda anahtar doğrudan yazılmıyor
  require('../mp/core.js'); require('../mp/simge.js'); const { MP } = globalThis;
  MP.AV.forEach(k => { const s = MP.av(k); assert(s.startsWith('<svg') && s.endsWith('</svg>') && !/\p{Extended_Pictographic}/u.test(s) && !/undefined|NaN/.test(s)); assert(MP.avAd(k)); });
  assert.strictEqual(new Set(MP.AV.map(MP.av)).size, MP.AV.length); assert.strictEqual(MP.av('<b>'), ''); assert.strictEqual(MP.av(undefined), '');
  for (const f of ['mp/ui.js', 'mp/pano.js', 'mp/quiz-ui.js', ...fs.readdirSync(path.join(__dirname, '../mp/games')).map(x => 'mp/games/' + x)]) assert(!/esc\([^)]*\.av\b/.test(fs.readFileSync(path.join(__dirname, '..', f), 'utf8')), f + ': simge MP.av ile basılmalı');
  console.log('davet ve simge testleri geçti');
})();
