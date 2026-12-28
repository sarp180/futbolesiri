// Boya Savaşı, Kedi Uyurken, Doğru Açı, Penguen Kapışması, Kendinden Kaç: kurallar, gizlilik ve tek başına oyun. node test/yaratici2.test.js
const assert = require('assert'), fs = require('fs'), path = require('path');
require('../mp/core.js'); require('../mp/quiz.js'); ['boya', 'kedi', 'aci', 'penguen', 'klon'].forEach(k => require('../mp/games/' + k + '.js'));
const MP = globalThis.MP;

function kur(game, n, cfg = {}, local = false) {
  const r = new MP.Room({ code: local ? '' : 'K7M2Q', game, cfg, local }), ids = Array.from({ length: n }, (_, i) => r.join({ name: 'Oyuncu ' + (i + 1) }, 0).pid);
  const T = { r, ids, now: 1000, st: () => r.state };
  T.act = (i, m) => r.cmd(ids[i], Object.assign({}, m, local ? { as: ids[i] } : {}), T.now);
  T.next = () => { const d = r.deadline(); assert(d >= T.now, 'süre geriye gitmez'); T.now = d; r.tick(T.now); return T; };
  T.sc = i => r.find(ids[i]).score; T.view = i => JSON.parse(JSON.stringify(r.view(ids[i], T.now)));
  T.bitir = () => { let g = 0; while (r.phase !== 'over') { assert(++g < 4000, game + ' bitmiyor'); T.next(); } return T; };
  r.cmd(ids[0], { t: 'start' }, T.now); r.cmd(ids[0], { t: 'go' }, T.now); return T;
}
const saglam = o => { const s = JSON.stringify(o); assert(s.length < 40000); JSON.parse(s); return s; };

/* ---------------- Boya Savaşı ---------------- */
{
  const B = MP.boya, at = (x, y) => y * B.W + x;
  const T = kur('boya', 2); assert(T.act(0, { t: 'cek', l: [at(6, 9)] }).err, 'sayım bitmeden boyanmaz'); T.next(); const st = T.st(); assert.strictEqual(st.stage, 'play');
  const say = s => B.say(st.z, s); assert.strictEqual(say(0), say(1), 'başlangıç eşit'); const ilk = say(0);
  // ancak kendi rengine değen kare boyanır; sıra önemli
  T.act(0, { t: 'cek', l: [at(18, 9)] }); assert.strictEqual(say(0), ilk, 'uzağa boya atılmaz');
  T.act(0, { t: 'cek', l: [6, 7, 8, 9].map(x => at(x, 9)) }); assert.strictEqual(say(0), ilk + 4); assert(st.depo[T.ids[0]].v <= B.DEPO - 4);
  // depo biter, bekleyince dolar
  const cok = []; for (let y = 0; y < B.H; y++) for (let x = 0; x < 16; x++) cok.push(at(x, y)); const sirali = cok.sort((p, q) => Math.hypot(p % B.W - 6, Math.floor(p / B.W) - 9) - Math.hypot(q % B.W - 6, Math.floor(q / B.W) - 9)).slice(0, 160);
  T.act(0, { t: 'cek', l: sirali }); const n = say(0); assert(n <= ilk + B.DEPO, 'depodan fazla boyanmaz'); T.act(0, { t: 'cek', l: sirali }); assert(say(0) - n <= 1);
  T.now += 2000; T.act(0, { t: 'cek', l: sirali }); assert(say(0) - n > 20 && say(0) - n <= B.DOL * 2 + 1);
  // rakibin kovasının çevresi korunur; kötü mesajlar reddedilir
  const kova = at(...B.TABAN[1].map(Math.round)); const z = st.z.split(''); z[kova - 5] = 'a'; const y = B.cek(z, 0, [kova - 4, kova - 3, kova - 2, kova - 1, kova], 99); assert(!y.includes(kova), 'kova alınmaz');
  [{ t: 'cek' }, { t: 'cek', l: 'x' }, { t: 'cek', l: Array(161).fill(1) }, { t: 'cek', l: [1.5] }, { t: 'x' }].forEach(m => assert(T.act(0, m).err)); T.act(0, { t: 'cek', l: [-1, 99999] });
  // bomba: üstünden geçen çevresini alır, yenisi sonra gelir
  while (!st.bom) T.next(); const b = st.bom; st.z = st.z.split('').map((c, i) => (i === at(b.x - 2, b.y) ? 'b' : c)).join(''); const once = say(1);
  T.now += 1; T.act(1, { t: 'cek', l: [at(b.x - 1, b.y)] }); assert.strictEqual(st.bom, null); assert(say(1) - once > 30, 'bomba geniş alan boyar'); assert.strictEqual(st.stats[T.ids[1]].bom, 1);
  T.bitir(); const top = T.sc(0) + T.sc(1); assert(top > 0 && top <= 101); assert(saglam(T.view(0).result));
}
/* ---------------- Kedi Uyurken ---------------- */
{
  const K = MP.kedi; for (let t = 0; t < 9000; t += 100) assert(K.say(t + 100) >= K.say(t)); assert(K.say(4000) > 2 * K.say(2000), 'bekleyen daha çok alır'); assert.strictEqual(K.say(1e6), 60);
  const T = kur('kedi', 2, { hedef: 60 }); T.next(); const st = T.st(); assert.strictEqual(st.kedi, 'uyku');
  T.act(0, { t: 'bas' }); T.now += 1000; T.act(0, { t: 'birak' }); assert.strictEqual(T.sc(0), K.say(1000)); T.act(0, { t: 'birak' }); assert.strictEqual(T.sc(0), K.say(1000), 'iki kez bırakmak iki kez saymaz');
  // gizlilik: uyanma anı ve kulağın gerçek olup olmadığı görünümde yok
  for (let i = 0; i < 30; i++) { const s = JSON.stringify(T.view(1)); assert(!/gercek|sonra/.test(s)); assert(!('deadline' in T.view(1).g), 'sıradaki an sızmaz'); T.next(); if (st.stage !== 'play') break; }
  // yakalanma: göz açılınca elini çekene pay var, çekmeyen sepetini kaybeder
  const Q = kur('kedi', 2, { hedef: 150 }); Q.next(); const s = Q.st(); Q.act(0, { t: 'bas' }); Q.act(1, { t: 'bas' }); let g = 0;
  while (s.kedi !== 'uyan') { assert(++g < 200); Q.next(); } Q.now += K.TOLERANS - 80; Q.act(0, { t: 'birak' }); assert(Q.sc(0) > 0, 'zamanında çekti'); Q.next(); assert.strictEqual(Q.sc(1), 0); assert.strictEqual(s.P[Q.ids[1]].son.t, 'yak'); assert.strictEqual(s.stats[Q.ids[1]].yak, 1);
  assert(Q.act(1, { t: 'bas' }).err, 'kedi uyanıkken basılmaz'); assert(Q.act(0, { t: 'x' }).err); Q.bitir();
  // tek başına bir dakika sürer
  const Z = kur('kedi', 1); Z.next(); const bas = Z.now; Z.bitir(); assert(Z.now - bas < 64000 && Z.now - bas >= 60000);
}
/* ---------------- Doğru Açı ---------------- */
{
  const A = MP.aci; assert.strictEqual(A.uzak(0, 0), 0); assert(A.uzak(180, 0) < 1e-6, 'arkadan bakış da sayılır'); assert(Math.abs(A.uzak(90, 0) - 90) < 1e-6);
  for (let t = 1; t < 40; t++) for (let i = 0; i < 60; i++) for (let k = 0; k < 4; k++) { const b = A.ilk(t, i, k); assert(A.uzak(b.a, b.b) > 40, 'hiçbir şekil hazır gelmez'); }
  const T = kur('aci', 2, { time: 45 }); T.next(); const st = T.st(); assert.strictEqual(new Set(st.sira).size, A.LOGO.length);
  // her logo logo-data.js'te var, adlar tekrar etmiyor
  globalThis.window = globalThis; require('../logo-data.js'); assert.strictEqual(new Set(A.LOGO).size, A.LOGO.length); A.LOGO.forEach(n => assert(globalThis.LOGOS.some(l => l.n === n), 'logo yok: ' + n)); delete globalThis.window;
  T.now += 3000; assert(!T.act(0, { t: 'bul', i: 0 }).err); T.act(0, { t: 'bul', i: 0 }); assert.strictEqual(T.sc(0), 1, 'aynı şekil iki kez sayılmaz'); T.act(0, { t: 'bul', i: 5 }); assert.strictEqual(T.sc(0), 1);
  for (let i = 1; i < 40; i++) T.act(0, { t: 'bul', i }); assert(T.sc(0) <= 8, 'insan hızından hızlı olamaz'); assert(T.act(0, { t: 'x' }).err); T.bitir(); assert(/logo/.test(JSON.stringify(T.view(0).result)));
  const Z = kur('aci', 1); Z.bitir();
}
/* ---------------- Penguen Kapışması ---------------- */
{
  const P = MP.penguen, d = P.dizi(); assert.strictEqual(d.length, 8); d.forEach(p => { const e = d.find(q => q.s !== p.s && q.y === p.y); assert.strictEqual(e.x, -p.x, 'dizilim simetrik'); });
  const ok = { 0: [60, 5], 5: [-50, 20], 7: [-30, -55] }; assert.deepStrictEqual(P.kaydir(d, ok, 100), P.kaydir(d, ok, 100), 'aynı ok, aynı sonuç'); assert.deepStrictEqual(P.kaydir(d, {}, 100).l.map(p => [p.x, p.y]), d.map(p => [p.x, p.y]));
  const T = kur('penguen', 2, { win: 1 }), st = T.st(); assert.strictEqual(st.stage, 'nisan');
  T.act(0, { t: 'ok', i: 0, x: 40, y: 0 }); assert(T.act(0, { t: 'ok', i: 4, x: 40, y: 0 }).err, 'rakibin pengueni oynatılmaz'); assert(T.act(0, { t: 'ok', i: 0, x: 'a', y: 0 }).err);
  // gizlilik: rakip okun çekildiğini görür, nereye olduğunu görmez
  assert.deepStrictEqual(T.view(0).g.ok[0], [40, 0]); assert.strictEqual(T.view(1).g.ok[0], undefined); assert.strictEqual(T.view(1).g.var[0], 1); assert.strictEqual(T.view(1).g.son, undefined);
  T.act(0, { t: 'ok', i: 1, x: 900, y: 0 }); assert(Math.abs(Math.hypot(...st.ok[1]) - P.EN) < .2, 'ok uzunluğu sınırlı'); T.act(0, { t: 'ok', i: 1, x: 1, y: 1 }); assert.strictEqual(st.ok[1], undefined, 'kısa çekiş oku siler');
  T.act(0, { t: 'hazir' }); assert(T.act(0, { t: 'ok', i: 0, x: 9, y: 9 }).err); assert(st.deadline <= T.now + 10000); assert.strictEqual(st.stage, 'nisan'); T.act(1, { t: 'hazir' }); assert.strictEqual(st.stage, 'kay'); assert.deepStrictEqual(T.view(1).g.ok[0], [40, 0], 'kayarken oklar açılır');
  // kendini denize atan kaybeder
  const Q = kur('penguen', 2, { win: 1 }); [0, 1, 2, 3].forEach(i => Q.act(0, { t: 'ok', i, x: -62, y: 0 })); Q.act(0, { t: 'hazir' }); Q.act(1, { t: 'hazir' }); Q.next(); assert.strictEqual(Q.st().stage, 'el'); assert.strictEqual(Q.sc(1), 1); Q.next(); assert.strictEqual(Q.r.phase, 'over');
  // hiç oynamayan iki kişi de sonsuza kadar sürmez
  kur('penguen', 2, { win: 3 }).bitir();
}
/* ---------------- Kendinden Kaç ---------------- */
{
  const K = MP.klon; for (let t = 1; t < 60; t++) for (let i = 1; i < 30; i++) { const a = K.yer(t, i); assert(a.every(v => v >= 90 && v <= 910)); }
  const T = kur('klon', 2); T.next(); const st = T.st(), [a, b] = T.ids.map(id => st.P[id]); T.now += 6000;
  for (let i = 0; i < 4; i++) T.act(0, { t: 'al', i }); T.act(0, { t: 'al', i: 0 }); assert.strictEqual(T.sc(0), 4); assert.strictEqual(a.k, 4); assert.strictEqual(b.k, 1, 'dördüncü yıldız rakibe klon yollar');
  T.act(0, { t: 'carp', c: 0 }); T.act(0, { t: 'carp', c: 0 }); assert.strictEqual(T.sc(0), 1, 'bir çarpma bir kez cezalandırılır'); assert.strictEqual(a.k, 0); assert(T.act(0, { t: 'x' }).err); T.act(0, { t: 'carp', c: 1 }); assert.strictEqual(T.sc(0), 0, 'puan eksiye düşmez');
  for (let i = 4; i < 200; i++) T.act(0, { t: 'al', i }); assert(T.sc(0) < 60, 'insan hızından hızlı olamaz'); T.bitir();
  const Z = kur('klon', 1); Z.next(); assert(!Z.r.deadline(), 'tek başına süre yok'); Z.now += 5000; Z.act(0, { t: 'al', i: 0 }); Z.act(0, { t: 'carp', c: 0 }); assert.strictEqual(Z.st().stage, 'son'); Z.bitir(); assert.strictEqual(Z.sc(0), 1);
}
/* ---------------- Aynı ekranda iki kişi: hepsi baştan sona biter ---------------- */
['boya', 'kedi', 'aci', 'penguen', 'klon'].forEach(g => { const T = kur(g, 2, {}, true); T.bitir(); assert(T.r.view('L', T.now).result.rows.length === 2, g); });

/* ---------------- Vitrin: her oyunun üç adımlık anlatımı, dolabı ve sunucudaki kuralı var ---------------- */
{
  const oku = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), html = oku('index.html'), reh = oku('rehber.js'), art = oku('art.js'), sunucu = oku('worker/rooms.js');
  const kart = [...html.matchAll(/^\s*\{ no:["']\d+["'].*?icon:["'](\w+)["']/gm)].map(m => m[1]); assert(kart.length >= 39, 'oyun sayısı ' + kart.length); assert.strictEqual(new Set(kart).size, kart.length);
  const ad = k => new RegExp(`(^|[\\s{,])'?${k}'?\\s*:`, 'm'); kart.forEach(k => { assert(ad(k).test(reh), 'anlatımı yok: ' + k); assert(ad(k).test(art), 'dolabı yok: ' + k); });
  [...html.matchAll(/src="(mp\/games\/[\w-]+)\.js/g)].map(m => m[1]).filter(f => !/-ui$/.test(f)).forEach(f => assert(sunucu.includes(f), 'sunucuda yok: ' + f));
}
console.log('yaratıcı oyunlar 2: hepsi geçti');
