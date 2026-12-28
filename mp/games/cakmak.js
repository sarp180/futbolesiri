// Çakmak Kimde?: grupça oynanan sır oyunu (3–16 kişi).
// Tur: soz (fısıldayan, verene bir söz seçer ya da yazar) → ver (veren sözü okur, çakmağı birine verir) → al (çakmak el değiştirir)
//      → tkm (veren ile alan taş kağıt makas oynar) → el (eller açılır, beraberlikte tekrar) → son (alan kazandıysa söz açılır, kaybettiyse yanar).
// Çakmak kimde kaldıysa sonraki turun vereni odur; fısıldayan, en az fısıldamış oyunculardan seçilir ve çakmağı kendisi alamaz.
// Gizlilik: söz sadece fısıldayana ve verene gider. Yanan söz oda durumundan da silinir, kimseye gönderilmez, oyun sonunda da çıkmaz.
// Aynı ekranda (local) gizli adımların önünde perde vardır ve süre işlemez; süre sadece taş kağıt makasta işler.
(function (G) {
  const MP = G.MP, KEY = 'fe.cakmak.son', UZUN = 60;
  const SURE = { soz: 60000, ver: 30000, al: 4500, tkm: 12000, el: 2600, son: 10000 };
  const SAY = 2400, EL_YEREL = 6000; // aynı ekranda "taş, kağıt, makas" sayımı ve ardından seçme süresi
  const TKM = ['tas', 'kagit', 'makas'], YENER = { tas: 'makas', kagit: 'tas', makas: 'kagit' };

  // Her söz "… kişiye bu çakmağı ver" diye tamamlanır. Dış görünüş, aile, para, hastalık gibi can yakacak konular bilerek yok.
  const DESTE = {
    komik: [
      'en kokuşmuş', 'çorabı en çok kokan', 'horlayınca bütün apartmanı uyandıracak', 'komik olmayan şakaya en çok gülen', 'son lokmayı kimseye bırakmayan',
      'aynada kendine en uzun bakan', 'zombi istilasında ilk yakalanacak', 'bir lokma acıyla ağlayacak', 'telefonunu en saçma yere düşürecek', 'kötü şarkı söyleyen ama hiç susmayan',
      'düz yolda takılıp düşen', 'böcek görünce masaya çıkacak', '‘beş dakikaya oradayım’ deyip evden çıkmayan', 'ıssız adada ilk pes edecek', 'korku filminde sesin geldiği yere giden',
      'dans edince pisti boşaltan', 'kendi esprisine en çok gülen', 'mesajı yanlış gruba atan', 'hayalet görse fotoğrafını çekecek', 'patates kızartmasını paylaşmayan',
      'gizlice çizgi film izleyen', 'uykusunda konuşan', 'asansörde kalsa ilk paniğe kapılacak', 'yemek yerken üstüne mutlaka döken', 'saçına en çok vakit harcayan',
      'yapay zekâyla dertleşen', 'alışveriş merkezinde kaybolacak', 'her şeyi en çok abartan', 'bir gün robot olduğu ortaya çıkacak', 'en garip kahkahayı atan',
    ],
    okul: [
      'derste gözü açık uyuyan', '‘hiç çalışmadım’ deyip yüksek alan', 'ödevi teneffüste yapan', 'kantin sırasına kaynak yapan', 'zil çalmadan çantasını toplayan',
      'öğretmene ödevi hatırlatan', 'tahtaya kalkmamak için gözünü kaçıran', 'aldığı kalemi geri vermeyen', 'tuvalet bahanesiyle en uzun gezen', 'kopya çekse ilk yakalanacak',
      'her geç kaldığında yeni bahane bulan', 'sınavdan önce herkesten not isteyen', 'grup ödevinde ortadan kaybolan', 'soruyu kimsenin anlamadığı yoldan çözen', 'defteri en düzenli olan',
      'kendi yazısını okuyamayan', 'müdürün odasının yolunu ezbere bilen', 'öğretmenlerin gözdesi olan', 'beden dersini iple çeken', '‘hocam bir şey soracağım’ diyen',
      'pazartesi sabahı hiç çekilmeyen', 'yemekte ikinci tabağa koşan', 'sınıf sessizken kıkırdayan', 'kitabın arasına telefon saklayan', 'mezuniyette en çok ağlayacak', 'bir gün bu okula müdür olacak',
    ],
    merak: [
      'gizlice birinden hoşlandığını düşündüğün', 'bir şey sakladığına emin olduğun', 'yalan söyleyince hemen belli eden', 'mesajı görüp cevap yazmayan', 'dedikoduyu ilk duyan',
      'sır verilmemesi gereken', 'herkese ‘en iyi arkadaşım’ diyen', 'en çabuk küsen', 'en çabuk affeden', 'eski mesajları okuyup duygulanan',
      'kıskandığını saklayamayan', 'en inatçı', 'kaybetmeyi hiç kaldıramayan', 'âşık olunca en çok değişen', 'dışı sert, içi yumuşacık olan',
      'göründüğünden çok daha utangaç olan', 'hikâyesine kim bakmış diye kontrol eden', 'planı son anda iptal eden', 'olayları en heyecanlı anlatan', 'telefonunu en çok merak ettiğin',
      'rüyana giren', 'on yıl sonra da görüşeceğin', 'bir huyunu değiştirmek istediğin', 'bugün en çok konuşan', 'aklından geçeni en zor okuduğun', 'bir günlüğüne yerine geçmek istediğin',
    ],
    iyi: [
      'en çok güvendiğin', 'gizli bir yeteneği olduğunu düşündüğün', 'gülüşü en güzel olan', 'kötü gününde ilk arayacağın', 'ileride ünlü olacak',
      'en iyi sır tutan', 'en çok şey öğrendiğin', 'yokluğu hemen belli olan', 'ıssız adaya yanında götüreceğin', 'en havalı giyinen',
      'en iyi dinleyen', 'küsleri barıştıran', 'en cesur', 'seni en çok güldüren', 'bir gün çok zengin olacak',
      'harika bir öğretmen olacak', 'en dürüst', 'en yaratıcı fikirleri bulan', 'bu yıl en çok gelişen', 'daha çok konuşmak istediğin',
      'zor anda en sakin kalan', 'doğum günlerini hiç unutmayan', 'paylaşmayı en çok seven', 'girdiği ortamı neşelendiren', 'sana en iyi arkadaş olabilecek', 'hediye seçmeyi en iyi bilen',
    ],
  };
  const HEP = Object.entries(DESTE).flatMap(([d, l]) => l.map(s => ({ d, s })));
  const DAD = { karisik: 'Karışık', komik: 'Komik', okul: 'Okul', merak: 'Merak', iyi: 'İyi sözler' };

  // Yazılan söz: "… kişiye bu çakmağı ver" kalıbı oyundan gelir, oyuncu onu da yazdıysa iki kez çıkmasın
  const sade = s => [...String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^["“'‘](.*)["”'’][.!]?$/, '$1').replace(/[.!]+$/, '').replace(/\s+kişi(ye(\s.*)?)?$/i, '').trim()].slice(0, UZUN).join('').trim();
  // taş makası, makas kağıdı, kağıt taşı yener → 1: a kazanır, -1: b kazanır, 0: berabere
  const kim = (a, b) => (a === b ? 0 : YENER[a] === b ? 1 : -1);

  // Son çıkan sözler yeniden gelmez: oda içinde oyundan oyuna, aynı ekranda sayfa yenilense de
  const depo = {
    al() { try { const l = JSON.parse(G.localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch (e) { return []; } },
    koy(l) { try { G.localStorage.setItem(KEY, JSON.stringify(l)); } catch (e) {} },
  };
  const son = room => room.cakmakSon || (room.cakmakSon = room.local ? depo.al() : []);
  const havuz = d => HEP.map((x, i) => i).filter(i => d === 'karisik' || HEP[i].d === d);
  function cek(ctx, n, olmasin = []) {
    const hep = havuz(ctx.cfg.deste).filter(i => !olmasin.includes(i)), yeni = hep.filter(i => !son(ctx.room).includes(i));
    const l = MP.shuffle(yeni.length >= n ? yeni : hep, ctx.rnd), al = [];
    for (const i of l) if (al.length < n && !al.some(j => HEP[j].d === HEP[i].d)) al.push(i); // karışıkta her kart başka desteden
    for (const i of l) if (al.length < n && !al.includes(i)) al.push(i);
    return al;
  }
  function kullan(ctx, i) {
    const room = ctx.room; room.cakmakSon = son(room).filter(x => x !== i).concat(i).slice(-Math.floor(havuz(ctx.cfg.deste).length * .7));
    if (room.local) depo.koy(room.cakmakSon);
    return HEP[i].s;
  }

  const bagli = (ctx, id) => { const p = ctx.room.find(id); return !!p && p.on !== false; };
  const say = (st, id, k) => { if (st.stats[id]) st.stats[id][k]++; };
  const gec = (st, ctx, stage) => { st.stage = stage; st.deadline = ctx.room.local && stage !== 'el' ? 0 : ctx.now + SURE[stage]; };
  // Çakmağı alabilecekler: veren ve sözü bilen fısıldayan hariç; bağlantısı kopana verilmez (başka kimse kalmadıysa verilir)
  function aday(st, ctx) {
    const l = ctx.players.map(p => p.id).filter(id => id !== st.ver && id !== st.soy), b = l.filter(id => bagli(ctx, id));
    return b.length ? b : l;
  }
  function tur(st, ctx) {
    const ps = ctx.players.map(p => p.id), b = ps.filter(id => bagli(ctx, id)), l = b.length > 1 ? b : ps;
    st.ver = l.includes(st.al) ? st.al : MP.pickOne(l, ctx.rnd);
    Object.assign(st, { al: null, soy: null, soz: null, kart: [], el: {}, kaz: null, tekrar: 0, acildi: false });
    const fis = l.filter(id => id !== st.ver);
    // Üç kişide fısıldayan da olsaydı verene seçecek kimse kalmazdı: sözü oyun söyler
    if (ctx.cfg.soz === 'oyuncu' && ps.length > 3 && fis.length) {
      const az = Math.min(...fis.map(id => st.stats[id].soyledi));
      st.soy = MP.pickOne(fis.filter(id => st.stats[id].soyledi === az), ctx.rnd);
      st.kart = cek(ctx, 3); return gec(st, ctx, 'soz');
    }
    st.soz = kullan(ctx, cek(ctx, 1)[0]); gec(st, ctx, 'ver');
  }
  function fisilda(st, ctx, soz) { st.soz = soz; st.kart = []; say(st, st.soy, 'soyledi'); gec(st, ctx, 'ver'); }
  function verildi(st, ctx, id) { st.al = id; say(st, id, 'aldi'); gec(st, ctx, 'al'); }
  function tkm(st, ctx) {
    st.el = {}; st.kaz = null; gec(st, ctx, 'tkm');
    st.ac = ctx.now + (ctx.room.local ? SAY : 0);
    if (ctx.room.local) st.deadline = st.ac + EL_YEREL;
  }
  function eller(st, ctx) {
    [st.ver, st.al].forEach(id => { if (!st.el[id]) st.el[id] = MP.pickOne(TKM, ctx.rnd); }); // süre doldu: el rastgele
    const k = kim(st.el[st.al], st.el[st.ver]); st.kaz = k > 0 ? st.al : k < 0 ? st.ver : null;
    gec(st, ctx, 'el');
  }
  function bitir(st, ctx) {
    if (!st.kaz) { st.tekrar++; return tkm(st, ctx); }
    st.acildi = st.kaz === st.al; say(st, st.al, st.acildi ? 'acti' : 'yandi');
    if (st.acildi) st.acilan.push({ id: st.al, soz: st.soz }); else { st.yanan++; st.soz = null; }
    gec(st, ctx, 'son');
  }
  function sonraki(st, ctx) { if (st.round >= st.n) { st.over = true; st.deadline = 0; return; } st.round++; tur(st, ctx); }

  MP.cakmak = { DESTE, UZUN, sade, kim };
  MP.def({
    id: 'cakmak', title: 'Çakmak Kimde?', min: 3, max: MP.MAXP, yerel: 8, teams: 'off',
    settings: {
      rounds: { def: 8, opts: [5, 8, 12, 20] },
      deste: { label: 'Kartlar', opts: Object.keys(DAD), fmt: k => DAD[k], def: 'karisik' },
      soz: { label: 'Kim fısıldar?', opts: ['oyuncu', 'oyun'], fmt: k => ({ oyuncu: 'Arkadaşın', oyun: 'Oyun' })[k], def: 'oyuncu' },
    },
    rules: cfg => [
      cfg.soz === 'oyuncu' ? 'Biri, çakmağı tutan kişiye gizlice bir söz <b>fısıldar</b>: “En çok gülen kişiye bu çakmağı ver.” Kart seçer ya da kendi yazar. Üç kişiyseniz sözü oyun söyler.'
        : 'Oyun, çakmağı tutan kişiye gizlice bir söz <b>fısıldar</b>: “En çok gülen kişiye bu çakmağı ver.”',
      'Çakmağı tutan, söze en çok uyduğunu düşündüğü kişiye <b>çakmağı verir</b>. Alan, hakkında ne söylendiğini bilmez.',
      'İkisi <b>taş kağıt makas</b> oynar. Alan kazanırsa söz herkese <b>açılır</b>, kaybederse <b>yanar</b> ve sır olarak kalır.',
      `Çakmak kimde kaldıysa sıradaki turda o verir. ${cfg.rounds} tur.`,
    ],
    init(ctx) {
      const st = { round: 1, n: ctx.cfg.rounds, stats: {}, acilan: [], yanan: 0, al: null };
      ctx.players.forEach(p => { st.stats[p.id] = { soyledi: 0, aldi: 0, acti: 0, yandi: 0 }; });
      tur(st, ctx); return st;
    },
    act(st, ctx, pid, a) {
      const yerel = ctx.room.local;
      switch (a.t) {
        case 'kart': case 'yaz': case 'karistir': {
          if (st.stage !== 'soz' || pid !== st.soy) return { err: 'Fısıldama sırası sende değil' };
          if (a.t === 'karistir') { st.kart = cek(ctx, 3, st.kart); return { ok: true }; }
          if (a.t === 'kart') { if (!Number.isInteger(a.i) || st.kart[a.i] == null) return { err: 'geçersiz' }; fisilda(st, ctx, kullan(ctx, st.kart[a.i])); return { ok: true }; }
          const s = sade(a.s); if (s.length < 3) return { err: 'Biraz daha uzun yaz' };
          fisilda(st, ctx, s); return { ok: true };
        }
        case 'ver':
          if (st.stage !== 'ver' || pid !== st.ver) return { err: 'Çakmak sende değil' };
          if (!aday(st, ctx).includes(a.kime)) return { err: 'Ona veremezsin' };
          verildi(st, ctx, a.kime); return { ok: true };
        case 'el':
          if (st.stage !== 'tkm' || (pid !== st.ver && pid !== st.al)) return { err: 'geçersiz' };
          if (ctx.now < st.ac) return { err: 'Sayım bitsin' };
          if (st.el[pid]) return { err: 'Seçtin' };
          if (!TKM.includes(a.e)) return { err: 'geçersiz' };
          st.el[pid] = a.e; if (st.el[st.ver] && st.el[st.al]) eller(st, ctx);
          return { ok: true };
        // Aynı ekranda bu iki adımı oyuncular geçer (yer değiştirip hazırlanmaları gerekir); odada süreyle geçer
        case 'basla': if (!yerel || st.stage !== 'al') return { err: 'geçersiz' }; tkm(st, ctx); return { ok: true };
        case 'sonraki': if (!yerel || st.stage !== 'son') return { err: 'geçersiz' }; sonraki(st, ctx); return { ok: true };
        default: return { err: 'geçersiz' };
      }
    },
    tick(st, ctx) {
      if (st.stage === 'soz') return fisilda(st, ctx, kullan(ctx, MP.pickOne(st.kart, ctx.rnd)));
      if (st.stage === 'ver') return verildi(st, ctx, MP.pickOne(aday(st, ctx), ctx.rnd));
      if (st.stage === 'al') return tkm(st, ctx);
      if (st.stage === 'tkm') return eller(st, ctx);
      if (st.stage === 'el') return bitir(st, ctx);
      sonraki(st, ctx);
    },
    view(st, pid, ctx) {
      const L = pid === 'L', { round, n, stage, deadline, ac, soy, ver, al, tekrar, yanan } = st;
      const v = { round, n, stage, deadline, ac, soy, ver, al, tekrar, yanan, acik: st.acilan.length, hazir: stage === 'tkm' ? Object.keys(st.el) : [] };
      if (stage === 'soz' && (L || pid === soy)) v.kart = st.kart.map(i => HEP[i].s);
      if (stage === 'ver') { v.aday = aday(st, ctx); if (L || pid === ver) v.soz = st.soz; }
      if (stage === 'tkm' && st.el[pid]) v.ben = st.el[pid];
      if (stage === 'el' || stage === 'son') { v.el = st.el; v.kaz = st.kaz; }
      if (stage === 'son') { v.acildi = st.acildi; if (st.acildi) v.soz = st.soz; }
      return v;
    },
    done: st => !!st.over,
    // Kazanan yok: gecenin adları ve açılan sözler. Yanan sözlerin sadece sayısı görünür.
    result(st, ctx) {
      const enler = [['aldi', 'Çakmak mıknatısı', 'kez çakmak aldı'], ['acti', 'Sır avcısı', 'sır öğrendi'], ['yandi', 'Meraktan çatlayan', 'sırrı yandı']].map(([k, ad, ne]) => {
        const l = ctx.players.map(p => [p.id, (st.stats[p.id] || {})[k] || 0]), m = Math.max(0, ...l.map(x => x[1]));
        return m && { ad, ne, m, ids: l.filter(x => x[1] === m).map(x => x[0]) };
      }).filter(x => x && x.ids.length <= 3);
      return { winner: null, enler, acilan: st.acilan, yanan: st.yanan };
    },
  });

  if (!MP.pano) return; // sunucu: arayüz yok

  const esc = MP.esc, buyuk = s => s.replace(/^([“‘"']?)(\p{L})/u, (m, t, h) => t + h.toLocaleUpperCase('tr'));
  const cumle = s => `“${esc(buyuk(s))} kişiye bu çakmağı ver.”`;
  const AD = { tas: 'Taş', kagit: 'Kağıt', makas: 'Makas' };
  const EL = {
    tas: '<path d="M12 62 20 34 44 16 72 22 88 46 82 74 56 86 26 82Z" fill="#9fb0aa"/><path d="M20 34 44 16 72 22 56 40 34 44Z" fill="#c9d5d0"/><path d="M56 40 72 22 88 46 82 74 62 62Z" fill="#7d8f89"/>',
    kagit: '<path d="M20 10H62L82 30V90H20Z" fill="#fff"/><path d="M62 10 82 30H62Z" fill="#c5d2cd"/><path d="M32 44H70M32 57H70M32 70H56" stroke="#9fb0aa" stroke-width="5" stroke-linecap="round"/>',
    makas: '<path d="M30 10 58 60M70 10 42 60" stroke="#dfe7e2" stroke-width="10" stroke-linecap="round"/><circle cx="50" cy="48" r="4.500" fill="#10201d"/><circle cx="32" cy="74" r="13" fill="none" stroke="#ffc23d" stroke-width="8"/><circle cx="68" cy="74" r="13" fill="none" stroke="#ffc23d" stroke-width="8"/>',
  };
  const elSvg = e => `<svg viewBox="0 0 100 100" aria-hidden="true">${EL[e]}</svg>`;
  const ALEV = '<path class="a1" d="M30 2C33 14 45 20 43 33A13 13 0 0 1 17 33C16 22 28 16 30 2Z" fill="#ff7a1a"/><path class="a2" d="M30 16C32 23 37 27 36 34A6 6 0 0 1 24 34C23 28 29 24 30 16Z" fill="#ffe08a"/>';
  const cakmak = (cls = '') => `<svg class="ck-c ${cls}" viewBox="0 0 60 104" aria-hidden="true"><g class="alev">${ALEV}</g><rect x="17" y="42" width="26" height="15" rx="3" fill="#cfd8d4"/><circle cx="40" cy="45" r="6.500" fill="#5b6a65"/><rect x="10" y="55" width="40" height="46" rx="8" fill="#e23a4a"/><rect x="16" y="61" width="7" height="33" rx="3.500" fill="#ff8f99"/></svg>`;

  MP.ui.cakmak = {
    mount(el, api) {
      const local = api.role === 'local';
      el.innerHTML = `<div class="ck" data-role="${api.role}">
        <div class="ck-ust"><span class="ck-no"></span><div class="mp-clock"><b>–</b></div><span class="ck-say"></span></div>
        <div class="ck-sahne" aria-live="polite"></div>
        <div class="ck-halka"><div class="ck-ks"></div>${cakmak('ucan')}</div></div>`;
      const $ = s => el.querySelector(s), kok = $('.ck'), sahne = $('.ck-sahne'), ks = $('.ck-ks'), ucan = $('.ucan'), clock = MP.clock($('.mp-clock'), api.now);
      let v = null, icerik = '', liste = '', bak = false, yaz = false, asama = '', raf = 0, vurus = -1, cizildi = 0;
      const send = (kimden, m) => api.send(Object.assign(m, local ? { as: kimden } : {}));
      const ad = id => esc((v.players.find(p => p.id === id) || {}).name || '?');
      const benim = id => (local ? bak : v.me === id); // gizli bölümü bu ekranda şimdi görebilir mi
      const oldu = (id, kendi, o) => (!local && v.me === id ? kendi : `${ad(id)} ${o}`); // kendi ekranında "Kazandın", ötekilerde "Ada kazandı"
      const bas = (h, p) => `<h2>${h}</h2>${p ? `<p>${p}</p>` : ''}`;
      const perde = (id, p) => `<div class="ck-perde">${cakmak()}${bas(`${ad(id)}, sıra sende`, p)}<button type="button" class="big" data-b="bak">Sadece ben bakıyorum</button></div>`;
      const bekle = (h, p) => `<div class="ck-perde">${cakmak()}${bas(h, p)}</div>`;

      const S = {
        soz(g) {
          if (local && !bak) return perde(g.soy, `${ad(g.ver)} için bir söz seçeceksin. Diğer herkes arkasını dönsün.`);
          if (!benim(g.soy)) return v.me === g.ver ? bekle('Kulağını aç', `${ad(g.soy)} sana bir şey fısıldıyor.`) : bekle(`${ad(g.soy)} fısıldıyor…`, `${ad(g.ver)} çakmağı kime vereceğini öğrenmek üzere.`);
          if (yaz) return `${bas('Ne fısıldayacaksın?')}<form class="ck-yaz"><label><input type="text" maxlength="${UZUN}" placeholder="en çok gülen" aria-label="Fısıldayacağın söz" autocomplete="off" spellcheck="false"><span>kişiye bu çakmağı ver.</span></label>
            <div class="ck-tus"><button type="button" class="big ghost" data-b="kartlar">Kartlara dön</button><button type="submit" class="big">Fısılda</button></div></form>`;
          return `${bas(`${ad(g.ver)} çakmağı kime versin?`)}<div class="ck-kartlar">${g.kart.map((s, i) => `<button type="button" class="ck-kart" data-b="kart" data-i="${i}"><b>${esc(buyuk(s))}</b><span>kişiye</span></button>`).join('')}</div>
            <div class="ck-tus"><button type="button" class="big ghost" data-b="karistir">Başka kartlar</button><button type="button" class="big ghost" data-b="yaz">Kendim yazayım</button></div>`;
        },
        ver(g) {
          if (local && !bak) return perde(g.ver, 'Kulağına bir söz fısıldanacak. Diğer herkes arkasını dönsün.');
          if (!benim(g.ver)) return bekle(`${ad(g.ver)} düşünüyor…`, v.me === g.soy ? 'Fısıldadın. Bakalım kimi seçecek.' : 'Çakmak kime gidecek?');
          return `<div class="ck-kagit"><b>${cumle(g.soz)}</b></div><p class="ck-ok">Kim olduğuna sen karar ver, adına dokun.</p>`;
        },
        al(g) {
          const p = local || (v.me !== g.al && v.me !== g.ver) ? `${ad(g.al)} kazanırsa söz açılır, kaybederse yanar.` : v.me === g.al ? 'Taş kağıt makasta kazanırsan hakkında ne söylendiğini öğrenirsin.' : 'Taş kağıt makasta kazanırsan söz yanar, sır sende kalır.';
          return `<div class="ck-perde">${cakmak('yan')}${bas(v.me === g.al ? 'Çakmak sana geldi!' : `${ad(g.ver)} verdi, ${ad(g.al)} aldı!`, p)}${local ? `<p class="ck-yer">Herkes dönebilir. ${ad(g.ver)} sola, ${ad(g.al)} sağa geçsin.</p><button type="button" class="big" data-b="basla">Hazırız</button>` : ''}</div>`;
        },
        tkm(g) {
          const yan = (id, s) => {
            const secti = g.hazir.includes(id), me = local || v.me === id;
            return `<section class="ck-y${me ? ' ben' : ''}" data-s="${s}"><h3>${ad(id)}</h3>${secti ? `<div class="ck-el">${g.ben && v.me === id ? elSvg(g.ben) : '<i>✓</i>'}</div><small>Seçti</small>`
              : me ? `<div class="ck-sec">${TKM.map(e => `<button type="button" data-el="${e}" data-kim="${id}">${elSvg(e)}<span>${AD[e]}</span></button>`).join('')}</div>` : '<div class="ck-el"><i>…</i></div><small>Seçiyor</small>'}</section>`;
          };
          return `<div class="ck-vs">${yan(g.ver, 0)}<b class="ck-orta">${local ? '' : g.tekrar ? 'Tekrar!' : 'Seç!'}</b>${yan(g.al, 1)}</div>`;
        },
        el(g) {
          const yan = (id, s) => `<section class="ck-y ${g.kaz ? (g.kaz === id ? 'kaz' : 'kay') : ''}" data-s="${s}"><h3>${ad(id)}</h3><div class="ck-el cik">${elSvg(g.el[id])}</div><small>${AD[g.el[id]]}</small></section>`;
          return `<div class="ck-vs acik">${yan(g.ver, 0)}<b class="ck-orta">${g.kaz ? oldu(g.kaz, 'Kazandın', 'kazandı') + '!' : 'Berabere, tekrar!'}</b>${yan(g.al, 1)}</div>`;
        },
        son(g) {
          const bilen = g.soy ? `${ad(g.soy)} ve ${ad(g.ver)}` : ad(g.ver);
          return (g.acildi ? `${bas(`${oldu(g.al, 'Kazandın', 'kazandı')}, sır açıldı!`)}<div class="ck-kagit ac"><span>${ad(g.ver)} söylüyor:</span><b>${cumle(g.soz)}</b></div>`
            : `${bas(`${oldu(g.al, 'Kaybettin', 'kaybetti')}, sır yandı!`)}<div class="ck-ates"><strong>Yandı</strong><div class="ck-kagit yan" aria-hidden="true"><i></i><i></i><i></i></div><div class="ck-alevler" aria-hidden="true">${Array.from({ length: 7 }, (_, i) => `<svg viewBox="14 0 32 48" style="--i:${i}">${ALEV}</svg>`).join('')}</div></div><p>Ne söylendiğini sadece ${bilen} biliyor.</p>`)
            + (local ? `<div class="ck-tus">${g.round < g.n ? '<button type="button" class="big ghost" data-b="bitir">Oyunu bitir</button>' : ''}<button type="button" class="big" data-b="sonraki">${g.round < g.n ? 'Sıradaki tur' : 'Sonuçları gör'}</button></div>` : '');
        },
      };

      // Oyuncular altta; veren, sözü okurken bu adlara dokunarak seçer
      function halka() {
        const g = v.g, sec = g.stage === 'ver' && benim(g.ver), n = v.players.filter(p => !p.spec).length;
        ks.innerHTML = v.players.filter(p => !p.spec).map(p => {
          const ok = sec && g.aday.includes(p.id), rol = p.id === g.soy ? 'Fısıldayan' : p.id === g.ver ? 'Veren' : p.id === g.al ? 'Alan' : '';
          return `<${ok ? 'button type="button" data-b="ver"' : 'div'} class="ck-k${ok ? ' sec' : ''}${rol ? ' rol' : ''}${p.id === g.ver ? ' ver' : ''}${p.id === g.al ? ' al' : ''}${p.on ? '' : ' off'}" data-k="${p.id}"><span class="mp-av">${MP.av(p.av)}</span><span class="ck-ad"><b>${esc(p.name)}</b>${rol ? `<small>${rol}</small>` : ''}</span></${ok ? 'button' : 'div'}>`;
        }).join('');
        kok.classList.toggle('secim', sec); kok.classList.toggle('n5', n > 4); kok.classList.toggle('n7', n > 6); // küçük ekranda kalabalık oda: sadece o turda işi olanlar görünür (cakmak.css)
        uc();
      }
      // Çakmak, tutan kişinin adının üstünde durur; el değiştirince oradan oraya uçar
      function uc() {
        const k = v && ks.querySelector(`[data-k="${v.g.al || v.g.ver}"]`); if (!k || !k.offsetWidth) return ucan.classList.remove('var');
        ucan.style.transform = `translate(${k.offsetLeft + k.offsetWidth - ucan.clientWidth * .8}px,${k.offsetTop - ucan.clientHeight * .42}px)`;
        ucan.classList.add('var');
      }
      const boy = new ResizeObserver(uc); boy.observe(ks);

      function ciz() {
        // Sadece değişen bölüm yeniden çizilir: başkasının bağlantısı koptu diye yazılan söz silinmesin, animasyon baştan başlamasın
        const g = v.g, i = JSON.stringify([g.round, g.stage, g.tekrar, bak, yaz, g.kart, g.hazir]), l = JSON.stringify([i, g.aday, v.players.map(p => [p.id, p.on, p.spec])]);
        if (i !== icerik) {
          icerik = i; cizildi = performance.now(); vurus = -1;
          kok.dataset.stage = g.stage; sahne.innerHTML = S[g.stage](g);
          const f = sahne.querySelector('.ck-yaz');
          if (f) { f.onsubmit = e => { e.preventDefault(); gonder(f.querySelector('input').value); }; f.querySelector('input').focus(); }
        }
        if (l !== liste) { liste = l; halka(); }
      }
      function gonder(s) {
        if (sade(s).length < 3) return api.toast('Biraz daha uzun yaz', 'bad');
        if (G.Clean && G.Clean.text(s) !== s) return api.toast('Küfürsüz bir söz yaz', 'bad');
        send(v.g.soy, { t: 'yaz', s });
      }
      // Dokunma anında çalışır: aynı ekranda iki kişi aynı anda basabilsin (click ikinci parmakta gelmez)
      MP.dokun(sahne, '[data-el]', b => { if (api.now() >= v.g.ac) send(b.dataset.kim, { t: 'el', e: b.dataset.el }); });
      el.addEventListener('click', e => {
        const b = e.target.closest('[data-b]'); if (!b || !v || performance.now() - cizildi < 350) return; // çift dokunuş, yeni açılan ekrandaki karta basmasın
        const g = v.g;
        switch (b.dataset.b) {
          case 'bak': bak = true; return ciz();
          case 'yaz': yaz = true; return ciz();
          case 'kartlar': yaz = false; return ciz();
          case 'kart': return send(g.soy, { t: 'kart', i: +b.dataset.i });
          case 'karistir': return send(g.soy, { t: 'karistir' });
          case 'ver': return send(g.ver, { t: 'ver', kime: b.dataset.k });
          case 'basla': case 'sonraki': return send(g.ver, { t: b.dataset.b });
          case 'bitir': return api.send({ t: 'end' });
        }
      });
      // Aynı ekranda sayım: Taş… Kağıt… Makas! → tuşlar açılır
      const loop = () => {
        raf = requestAnimationFrame(loop);
        if (!local || !v || v.g.stage !== 'tkm') return;
        const kalan = v.g.ac - api.now(), i = kalan <= 0 ? 3 : 2 - Math.floor(kalan / (SAY / 3));
        if (i === vurus) return; vurus = i;
        const o = sahne.querySelector('.ck-orta'); if (!o) return;
        o.textContent = i > 2 ? 'Bas!' : AD[TKM[Math.max(0, i)]]; o.classList.remove('vur'); void o.offsetWidth; o.classList.add('vur');
        sahne.querySelectorAll('[data-el]').forEach(b => { b.disabled = i < 3; }); $('.mp-clock').hidden = i < 3;
      };
      loop();
      return {
        update(nv) {
          v = nv; const g = v.g, a = g.round + g.stage;
          if (asama !== a) { asama = a; bak = false; yaz = false; }
          $('.ck-no').textContent = `Tur ${g.round} / ${g.n}`;
          $('.ck-say').innerHTML = `<span>${g.acik} açıldı</span><span class="y">${g.yanan} yandı</span>`;
          $('.mp-clock').hidden = !g.deadline || g.stage === 'el' || g.stage === 'al' || (g.stage === 'tkm' && api.now() < g.ac);
          clock.set(g.deadline, local ? EL_YEREL : SURE[g.stage]);
          ciz();
        },
        destroy() { cancelAnimationFrame(raf); boy.disconnect(); clock.stop(); },
      };
    },
    result(v) {
      const r = v.result, ad = id => esc((v.players.find(p => p.id === id) || {}).name || '?');
      return `<div class="ck-bitti"><h2 class="mp-win">${r.acilan.length} sır açıldı, ${r.yanan} sır yandı</h2>
        ${r.enler.length ? `<ul class="ck-enler">${r.enler.map(x => `<li><span>${x.ad}</span><b>${x.ids.map(ad).join(', ')}</b><small>${x.m} ${x.ne}</small></li>`).join('')}</ul>` : ''}
        ${r.acilan.length ? `<ul class="ck-acik">${r.acilan.map(x => `<li><b>${ad(x.id)}</b><span>${esc(buyuk(x.soz))} kişi</span></li>`).join('')}</ul>` : ''}</div>`;
    },
  };
})(globalThis);
