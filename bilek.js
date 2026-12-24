// Kanka Bilekliği: rakip değil takımsınız. Soru sırayla birinizi anlatır; o kendi cevabına, arkadaşı tahminine AYNI ANDA basar.
// Aynı kafadaysanız ipe bir boncuk dizilir, değilseniz ip düğüm olur. Sonunda ikinizin adını taşıyan bir bileklik kalır. (Kızlara özel; görünüm: pembe.css)
//   sorular(n)      → n soru: { q: '{ad} …', c: [4 cevap] }; son oyunlarda çıkanlar en sona atılır (fe.k.bilek.son)
//   boncuk(b, r)    → 0,0 merkezli SVG parçası; b: { s: biçim, r: renk } | { harf } | { dugum: true }
//   halka(adlar, l) → bitmiş bileklik (SVG)
const Bilek = (() => {
  const { rnd, pick, shuffle, esc } = Kapis;
  const ls = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  // Her satır: soru | cevaplar (oyunda dördü rastgele seçilir). {ad} hep yalın durur, ek almaz.
  const SORU = `
{ad} cumartesi sabahı ne yapar?|Öğlene kadar uyur|Dizi açar|Dışarı çıkar|Odasını toplar|Kahvaltı hazırlar
{ad} hangi süper gücü seçer?|Görünmezlik|Uçmak|Zamanı durdurmak|Zihin okumak|Işınlanmak
{ad} gece acıkınca ne yer?|Makarna|Tost|Cips|Çikolata|Dünkü yemek
{ad} tatilde nereyi seçer?|Deniz kenarı|Kamp|Büyük şehir|Karlı bir dağ|Evde dinlenmek
{ad} en çok neden korkar?|Böcek|Karanlık|Yükseklik|Palyaço|Yılan
{ad} pizzaya ne koyar?|Sucuk|Mantar|Mısır|Zeytin|Sadece peynir
{ad} hangi hayvan olurdu?|Kedi|Köpek|Panda|Kelebek|Yunus|Baykuş
{ad} sınavdan önce ne yapar?|Son dakika çalışır|Not toplar|Hiç takmaz|Günler önce hazırdır|Panik yapar
{ad} bir günde 10.000 ₺ harcasa ne alır?|Kıyafet|Telefon|Konser bileti|Herkese yemek|Harcamaz, saklar
{ad} karaokede ne söyler?|Slow şarkı|Pop|Rap|Türkü|Mikrofona yaklaşmaz
{ad} kaybolsa nerede bulunur?|Kitapçıda|Kafede|Alışveriş merkezinde|Parkta|Yatağında
{ad} telefonda en çok ne açar?|Video|Müzik|Mesajlar|Oyun|Kamera
{ad} sinirlenince ne yapar?|Susar|Söylenir|Ağlar|Müzik açar|Yemek yer
{ad} hangi mevsimi sever?|İlkbahar|Yaz|Sonbahar|Kış
{ad} hangi dondurmayı seçer?|Çikolata|Vanilya|Çilek|Limon|Antep fıstığı|Karamel
{ad} film gecesinde ne açar?|Komedi|Korku|Animasyon|Aksiyon|Dram
{ad} zombiler gelse ne yapar?|Saklanır|Lider olur|İlk ısırılan olur|Çatıya çıkar|Zombiyle arkadaş olur
{ad} hediye olarak ne ister?|Kitap|Takı|Kıyafet|El yapımı bir şey|Sürpriz parti
{ad} okulda hangi dersi sever?|Beden|Resim|Matematik|Edebiyat|Müzik|Fen
{ad} buluşmaya nasıl gelir?|Erkenden|Tam vaktinde|On dakika geç|"Yoldayım" der, evdedir|Günü karıştırır
{ad} ünlü olsa ne olurdu?|Şarkıcı|Oyuncu|Sporcu|Yazar|Yayıncı|Bilim insanı
{ad} bir günlüğüne kimin yerine geçer?|Öğretmen|Kedi|Müdür|En iyi arkadaşı|Bir ünlü
{ad} valize ilk ne koyar?|Şarj aleti|Kulaklık|Fazla kıyafet|Atıştırmalık|Kitap
{ad} kahvaltıda neyi bırakmaz?|Simit|Menemen|Peynir|Krep|Bal kaymak|Sucuklu yumurta
{ad} hangi sporu seçer?|Voleybol|Futbol|Yüzme|Dans|Basketbol|Koltukta oturmak
{ad} kedisine hangi adı koyar?|Pamuk|Boncuk|Limon|Paşa|Fıstık|Karamel
{ad} düğünde ne yapar?|Halay başı olur|Kenarda sallanır|Video çeker|Pastayı bekler|Hiç oturmaz
{ad} sır tutar mı?|Kimseye söylemez|Bir kişiye söyler|Zaten unutur|Yüzünden anlaşılır
{ad} odasını nasıl bırakır?|Pırıl pırıl|Dağınık ama yerini bilir|Sandalye kıyafet dolu|Kapıyı kapatıp kaçar
{ad} parasını en çok neye harcar?|Yemeğe|Kıyafete|Oyuna|Kırtasiyeye|Kahveye
{ad} grup ödevinde kim olur?|Her şeyi yapan|Fikir veren|Sunumu yapan|Ortadan kaybolan|Süslemeyi yapan
{ad} mesaja nasıl cevap verir?|Anında|Üç saat sonra|Sesli mesajla|Çıkartmayla|Okur, unutur
{ad} ıssız adaya ne götürür?|Telefon|Çakı|Yastık|En iyi arkadaşı|Çikolata|Güneş kremi
{ad} zaman makinesiyle nereye gider?|Geleceğe|Çocukluğuna|Dinozorlara|Saraya|Dün akşama
{ad} en çok neye güler?|Kötü esprilere|Kedi videolarına|Kendi esprisine|Sınıfta olanlara|Her şeye
{ad} yağmurda ne yapar?|Islana ıslana yürür|Şemsiye açar|Eve koşar|Pencereden izler|Su birikintisine basar
{ad} nasıl bir doğum günü ister?|Kalabalık parti|En yakınlarla yemek|Sürpriz|Sakin bir gün|Konser
{ad} hangi içeceği seçer?|Ayran|Limonata|Sıcak çikolata|Soğuk kahve|Çay|Portakal suyu
{ad} alarm çalınca ne yapar?|İlk seferde kalkar|Beş kez erteler|Duymaz|Kapatıp uyur|Alarmdan önce uyanır
{ad} hangi dili öğrenir?|İspanyolca|Korece|Fransızca|Japonca|İtalyanca
{ad} hangi şehirde yaşar?|Paris|Tokyo|New York|İzmir|İstanbul|Barselona
{ad} yerde cüzdan bulsa ne yapar?|Sahibini arar|Görevliye verir|Yanındakine sorar|Başında bekler
{ad} lunaparkta ilk nereye koşar?|Hız treni|Dönme dolap|Çarpışan araba|Korku tüneli|Pamuk şeker
{ad} yemek yarışmasında ne yapar?|Birinci olur|Mutfağı yakar|Tatlıyla kazanır|Jüriyi güldürür|Tarifi unutur
{ad} en çok hangi emojiyi kullanır?|😂|😭|🥰|💀|👍|🙄
{ad} en çok hangi rengi giyer?|Siyah|Pembe|Mavi|Beyaz|Yeşil|Mor
{ad} uzaya kimi götürür?|En iyi arkadaşını|Annesini|Kedisini|Kimseyi|Öğretmenini
{ad} sınıfta nereye oturur?|En öne|Cam kenarına|En arkaya|Kapının yanına|Arkadaşının yanına
{ad} okul gezisinde ne yapar?|Şarkı söyletir|Uyur|Fotoğraf çeker|Atıştırmalık dağıtır|Kaybolur
{ad} yarışmada hangi jokeri kullanır?|Seyirciye sorar|Arkadaşını arar|Yarı yarıya|Hiçbirini
{ad} bir şeyi kırsa ne der?|"Ben yapmadım"|"Çok özür dilerim"|"Yapıştırırım"|"Kedi yaptı"|"Zaten kırıktı"
{ad} hangi tatlıyı seçer?|Baklava|Künefe|Sütlaç|Cheesecake|Profiterol|Magnolia
{ad} sokakta kedi görünce ne yapar?|Durup sever|Fotoğrafını çeker|Ona isim koyar|Uzaktan bakar|Mama arar
{ad} müdür olsa ilk hangi kuralı koyar?|Dersler 10'da başlar|Telefon serbest|Kantin bedava|Haftada üç gün okul|Ödev yok
{ad} en çok neyi kaybeder?|Kalem|Anahtar|Telefon|Kulaklık|Çorap teki
{ad} hangi kitabı açar?|Polisiye|Fantastik|Şiir|Çizgi roman|Macera
{ad} hangi çalgıyı çalar?|Gitar|Piyano|Davul|Keman|Bağlama
{ad} kötü bir günde ne ister?|Sarılmak|Yalnız kalmak|Dondurma|Yürüyüş|Dertleşmek
{ad} kamp ateşinde ne yapar?|Korku hikâyesi anlatır|Gitar çalar|Patates közler|İlk o uyur|Yıldızları izler
{ad} dükkân açsa ne satar?|Kıyafet|Kitap|Çiçek|Pasta|Oyuncak
{ad} hangi uygulamadan vazgeçemez?|Kamera|Harita|Müzik|Mesaj|Video
{ad} asansörde kalsa ne yapar?|Sakin kalır|Panikler|Şarkı söyler|Herkesi güldürür|Fotoğraf çeker
{ad} en çok neyi izlemek ister?|Kutup ışıkları|Gün batımı|Kar yağışı|Yıldız kayması|Gökkuşağı
{ad} dolabına en çok ne doldurur?|Tişört|Kazak|Ayakkabı|Eşofman|Hiç giymediği şeyler
{ad} uyanınca ilk ne yapar?|Telefona bakar|Su içer|Yatağını toplar|"Beş dakika daha" der|Müzik açar
{ad} film olsa ne filmi olur?|Komedi|Dram|Macera|Bilim kurgu|Müzikal
{ad} herkesten iyi neyi yapar?|Taklit yapmak|Islık çalmak|Hızlı yemek|Herkesi güldürmek|Her yerde uyumak
{ad} kantinden ilk ne alır?|Tost|Simit|Ayran|Çikolata|Meyve suyu
{ad} sürpriz partiyi anlasa ne yapar?|Şaşırmış gibi yapar|Hemen söyler|Ağlar|Kendi pastasını seçer
{ad} takımda hangi görevi alır?|Kaptan|Moral veren|Taktikçi|Golcü|Yedek ama mutlu
{ad} masal kahramanı olsa kim olur?|Peri|Ejderha|Cadı|Şövalye|Konuşan kedi
{ad} ekmek almaya gitse nasıl döner?|Sadece ekmekle|Üç poşetle|Ekmeksiz|Çikolatayla|Bir arkadaşıyla
{ad} otobüste ne yapar?|Müzik dinler|Camdan bakar|Uyur|Telefonla oynar|Yanındakiyle konuşur
{ad} saçına ne yapar?|Uzatır|Kısacık keser|Rengini değiştirir|Örer|Hiç dokunmaz
{ad} hangi yemeğe hayır demez?|Mantı|Lahmacun|Hamburger|Dolma|Köfte|Makarna
{ad} evde tek kalınca ne yapar?|Müziği sonuna açar|Dans eder|Uyur|Mutfağı dağıtır|Bütün ışıkları yakar
{ad} fotoğrafta nasıl durur?|Hep güler|Gözü kapalı çıkar|Komik surat yapar|Kaçar|Hep aynı poz
{ad} en iyi neyi saklar?|Çikolatayı|Hediyeyi|Sınav notunu|Şaşkınlığını|Hiçbir şeyi
{ad} robot alsa ona ne yaptırır?|Ödev|Temizlik|Yemek|Masaj|Sohbet`.trim().split('\n').map(l => { const [q, ...c] = l.split('|'); return { q, c }; });

  function sorular(n) {
    const son = ls.get('fe.k.bilek.son', []), yas = i => son.lastIndexOf(i); // -1: hiç çıkmadı ya da çok oldu
    const l = shuffle([...SORU.keys()]).sort((a, b) => yas(a) - yas(b)).slice(0, n);
    ls.set('fe.k.bilek.son', son.concat(l).slice(-60));
    return shuffle(l).map(i => ({ q: SORU[i].q, c: shuffle(SORU[i].c).slice(0, 4) }));
  }

  /* ---------- boncuklar ---------- */
  const RENK = ['#ff5fa2', '#ff9ac6', '#b07cff', '#7cc4ff', '#5fd6b4', '#ffd24a', '#ff8a5c', '#fff4ee'], ALTIN = '#ffc93d';
  const BICIM = {
    top: '<circle r="20"/>', kalp: '<path d="M0 19C-26 2-22-19-9-18Q-2-17 0-9Q2-17 9-18C22-19 26 2 0 19Z"/>',
    yildiz: '<path d="M0-21L6-7 21-6 10 4 13 19 0 11-13 19-10 4-21-6-6-7Z"/>',
    cicek: '<path d="M0-8C-8-24 14-25 8-6 24-12 24 11 8 6 12 24-12 24-8 6-24 11-24-12-8-6-14-25 8-24 0-8Z"/>',
    kup: '<rect x="-17" y="-17" width="34" height="34" rx="8"/>', damla: '<path d="M0-22Q19 0 14 11A15 15 0 0 1-14 11Q-19 0 0-22Z"/>',
    tac: '<path d="M-20 15L-20-11-10 0 0-18 10 0 20-11 20 15Z"/>',
  };
  const AD = { top: 'Yuvarlak', kalp: 'Kalp', yildiz: 'Yıldız', cicek: 'Çiçek', kup: 'Küp', damla: 'Damla', tac: 'Taç' };
  function boncuk(b, r = 20) {
    if (b.dugum) return `<g transform="scale(${r / 20})"><path d="M-9-5Q0 9 9-5M-9 5Q0-9 9 5" fill="none" stroke="#c98aa9" stroke-width="5" stroke-linecap="round"/></g>`;
    if (b.harf) return `<g transform="scale(${r / 20})"><rect x="-18" y="-18" width="36" height="36" rx="9" fill="#fffaf5" stroke="#b32e6e" stroke-width="2.5"/><text y="9.5" font-size="27" font-weight="800" font-family="Arial,Helvetica,sans-serif" text-anchor="middle" fill="#7a1650">${esc(b.harf)}</text></g>`;
    const parlak = b.s === 'tac' ? '' : '<ellipse cx="-7" cy="-9" rx="5" ry="3.2" transform="rotate(-35 -7 -9)" fill="#fff" opacity=".75"/>';
    return `<g transform="scale(${r / 20})"><g fill="${b.r}" stroke="${b.r === ALTIN ? '#a86a00' : '#5e1338'}" stroke-opacity="${b.r === ALTIN ? .9 : .45}" stroke-width="2.4" stroke-linejoin="round">${BICIM[b.s]}</g>${b.s === 'cicek' ? '<circle r="5.5" fill="#fff6cf"/>' : parlak}</g>`;
  }
  // seçilecek üç boncuk: üst üste üç doğru yapınca altın olanlar gelir
  const uclu = altin => { const s = shuffle(altin ? ['kalp', 'yildiz', 'tac', 'cicek'] : ['top', 'kalp', 'yildiz', 'cicek', 'kup', 'damla']).slice(0, 3), r = shuffle(RENK); return s.map((x, i) => ({ s: x, r: altin ? ALTIN : r[i] })); };

  // oyundaki ip: iki ucu yukarıda sarkan ip, soldan sağa dolar
  const ip = (n, l) => {
    const X = i => 40 + (i + .5) * 720 / n, Y = x => 34 + 78 * Math.sin((x - 20) / 760 * Math.PI), r = Math.min(34, 340 / n);
    return `<svg class="bl-ip" viewBox="0 0 800 150" role="img" aria-label="${n} boncukluk ip, ${l.filter(b => !b.dugum).length} boncuk dizildi"><path d="${Array.from({ length: 41 }, (_, i) => { const x = 20 + i * 19; return (i ? 'L' : 'M') + x + ' ' + Y(x).toFixed(1); }).join('')}" fill="none" stroke="#ff9ac6" stroke-width="5" stroke-linecap="round"/>${Array.from({ length: n }, (_, i) => `<g transform="translate(${X(i).toFixed(1)} ${Y(X(i)).toFixed(1)})">${l[i] ? `<g class="${i === l.length - 1 ? 'bl-yeni' : ''}">${boncuk(l[i], r)}</g>` : `<circle r="7" fill="#561d3c" stroke="#ff9ac6" stroke-width="2.5"/>`}</g>`).join('')}</svg>`;
  };
  function halka(adlar, l) {
    const h = s => [...s.toLocaleUpperCase('tr').replace(/\s+/g, '')].slice(0, 9).map(harf => ({ harf })), kalp = { s: 'kalp', r: '#ff5fa2' };
    const alt = [...h(adlar[0]), kalp, ...h(adlar[1])], hepsi = [...alt, ...l], n = hepsi.length, R = 200, r = Math.min(27, Math.PI * R / n * .94);
    // adlar halkanın altında ortalanır ve soldan sağa okunur
    return `<svg class="bl-halka" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" role="img" aria-label="${esc(adlar.join(' ve '))} bilekliği"><circle cx="250" cy="250" r="${R}" fill="none" stroke="#ff9ac6" stroke-width="6"/>${hepsi.map((b, i) => { const a = Math.PI / 2 - (i - (alt.length - 1) / 2) * 2 * Math.PI / n; return `<g transform="translate(${(250 + R * Math.cos(a)).toFixed(1)} ${(250 + R * Math.sin(a)).toFixed(1)}) rotate(${(a * 180 / Math.PI - 90).toFixed(1)})">${boncuk(b, r)}</g>`; }).join('')}</svg>`;
  }
  const UNVAN = [[90, 'Ruh ikizi'], [70, 'Süper kanka'], [45, 'Sağlam arkadaş'], [0, 'Daha çok sır paylaşın']];
  const unvan = y => UNVAN.find(u => y >= u[0])[1];

  // Bilekliği resim olarak indir (1200 × 1200)
  async function kaydet(adlar, l, y) {
    const ic = halka(adlar, l).replace(/^<svg[^>]*>|<\/svg>$/g, ''), s = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1200" viewBox="0 0 500 500"><rect width="500" height="500" fill="#3d1429"/>${ic}<g font-family="Arial,Helvetica,sans-serif" font-weight="800" text-anchor="middle"><text x="250" y="252" font-size="74" fill="#ff7ab6">%${y}</text><text x="250" y="288" font-size="${unvan(y).length > 15 ? 17 : 24}" fill="#ffe4f0">${unvan(y)}</text></g></svg>`;
    const u = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' })), im = new Image();
    await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = u; });
    const c = document.createElement('canvas'); c.width = c.height = 1200; c.getContext('2d').drawImage(im, 0, 0, 1200, 1200); URL.revokeObjectURL(u);
    const b = await new Promise(ok => c.toBlob(ok, 'image/png')), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'kanka-bilekligi.png'; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // Sonuç: bileklik, uyum yüzdesi, kim kaç bildi (tek ekran ve çevrimiçi oyunda ortak)
  const yuzde = l => Math.round(l.filter(b => !b.dugum).length / l.length * 100);
  function bitis(iki, l, bildi, sordu) {
    const N = l.length, n = l.filter(b => !b.dugum).length, y = yuzde(l);
    return `<div class="bl-bit"><div class="bl-hk">${halka(iki, l)}<div class="bl-yz"><strong>%${y}</strong><span>${unvan(y)}</span></div></div><div class="bl-bs"><h2 class="mp-win">${esc(iki[0])} ve ${esc(iki[1])}</h2><p class="bl-oz">${N} sorunun ${n} tanesinde aynı şeyi düşündünüz.</p><div class="bl-ks">${[0, 1].map(i => `<div data-s="${i}"><b>${esc(iki[i])}</b><span>arkadaşını ${bildi[i]} / ${sordu[i]} bildi</span></div>`).join('')}</div><button type="button" class="big ghost" data-png>Bilekliği resim olarak kaydet</button></div></div>`;
  }
  const kaydetTusu = (b, iki, l) => { b.onclick = async () => { b.disabled = true; try { await kaydet(iki, l, yuzde(l)); b.textContent = 'Kaydedildi'; } catch (e) { b.textContent = 'Kaydedilemedi, tekrar dene'; } b.disabled = false; }; };

  /* ---------- oyun ---------- */
  const oyun = Kapis.game({
    id: 'bilek', oda: { id: 'bilek' }, no: '28', icon: 'bilek', title: 'Kanka Bilekliği', line: 'Birbirinizi ne kadar tanıyorsunuz? Aynı anda basın, bilekliğinizi dizin.', list: 'pembe', modes: ['two'], cls: 'kp-bilek',
    cfg: { n: 12, dusun: 6 },
    opts: () => [['n', 'Kaç boncuk', [[8, '8 boncuk'], [12, '12 boncuk'], [16, '16 boncuk']]], ['dusun', 'Düşünme süresi', [[4, '4 sn'], [6, '6 sn'], [9, '9 sn']]]],
    rules: () => ['Bu oyunda <b>rakip yok, takımsınız</b>. Her soru sırayla birinizi anlatır.', 'Soru kiminse o <b>kendi cevabını</b> seçer, arkadaşı <b>onun ne diyeceğini</b> tahmin eder.', '<b>3, 2, 1, BAS!</b> İkiniz aynı anda basın. Biri basınca ötekinin bir buçuk saniyesi kalır, kopya çekmek yok.', 'Cevaplar aynıysa tahmin eden bir <b>boncuk</b> seçer. Farklıysa ipe düğüm atılır. Üst üste üç tutturunca <b>altın boncuk</b> gelir.', 'İp dolunca adlarınızı taşıyan bileklik hazır olur, resmini kaydedebilirsiniz.'],
    center: () => '<div class="bl-s"><h2></h2><div class="bl-go" aria-live="assertive"></div><div class="bl-tel"></div></div>',
    run(S, cfg) {
      const N = cfg.n, l = [], soru = sorular(N), bildi = [0, 0], sordu = [0, 0], ilk = rnd(2); let r = -1, kim, bas, acik = false, sure = null, seri = 0, sec = null;
      const go = (t, c = '') => { const e = S.$('.bl-go'); e.className = 'bl-go ' + c; e.textContent = t; }, tel = () => { S.$('.bl-tel').innerHTML = ip(N, l); };
      const isim = i => S.names[i];

      function yeni() {
        if (++r >= N) return S.after(500, sonuc);
        const s = soru[r]; kim = (ilk + r) % 2; bas = [null, null]; acik = false; sec = null; sordu[1 - kim]++;
        S.hud(`${r + 1} / ${N}`, seri > 1 ? `${seri} kez üst üste` : ''); S.$('.bl-s h2').textContent = s.q.replace('{ad}', isim(kim)); go('Düşünün'); S.turn(kim);
        // cevapların sırası iki tarafta farklı: arkadaşının elinin yerine bakmak işe yaramaz
        S.P.forEach((P, i) => { P.r.classList.remove('done'); P.b.innerHTML = `<p class="bl-rol">${i === kim ? 'Kendi cevabını seç' : `<b>${esc(isim(kim))}</b> ne der?`}</p>` + shuffle(s.c).map(c => `<button type="button" class="qz-c" disabled>${esc(c)}</button>`).join(''); S.st(i, ''); });
        S.clock(cfg.dusun * 1000);
        [3, 2, 1].forEach(k => S.after((cfg.dusun - k) * 1000, () => go(k, 'say')));
        S.after(cfg.dusun * 1000, () => { acik = true; go('BAS!', 'bas'); S.clock(0); S.P.forEach(P => P.b.querySelectorAll('.qz-c').forEach(b => { b.disabled = false; })); sure = S.after(6000, goster); });
      }
      function sectir(i, b) {
        if (sec && i === 1 - kim && b.dataset.b) return diz(+b.dataset.b);
        if (!acik || bas[i] !== null) return;
        bas[i] = b.textContent; S.P[i].b.querySelectorAll('.qz-c').forEach(x => { x.disabled = true; }); S.P[i].r.classList.add('done'); S.st(i, 'Bastın!'); S.cancel(sure);
        if (bas[1 - i] !== null) return S.after(250, goster);
        S.clock(1500); sure = S.after(1500, goster);
      }
      function goster() {
        if (!acik) return; acik = false; S.clock(0);
        const ayni = bas[0] !== null && bas[0] === bas[1], bos = [0, 1].filter(i => bas[i] === null);
        S.P.forEach((P, i) => { P.r.classList.remove('done'); S.st(i, ''); P.b.querySelectorAll('.qz-c').forEach(b => { const t = b.textContent; b.disabled = true; b.classList.add(ayni && t === bas[i] ? 'good' : t === bas[kim] ? 'dogru' : t === bas[i] ? 'bad' : 'sol'); }); });
        if (ayni) {
          bildi[1 - kim]++; seri++; S.score(1 - kim, bildi[1 - kim]); go('Aynı kafa!', 'ok');
          S.after(1300, () => {
            sec = uclu(seri % 3 === 0); go(seri % 3 === 0 ? 'Altın boncuk!' : 'Boncuğunu seç', 'ok'); S.turn(1 - kim);
            S.P[1 - kim].b.innerHTML = `<p class="bl-rol">Bir boncuk seç</p><div class="bl-uc">${sec.map((b, i) => `<button type="button" data-b="${i}" aria-label="${AD[b.s]} boncuk"><svg viewBox="-27 -27 54 54" aria-hidden="true">${boncuk(b)}</svg></button>`).join('')}</div>`;
            S.P[kim].b.innerHTML = `<p class="bl-rol"><b>${esc(isim(1 - kim))}</b> boncuk seçiyor</p>`;
            sure = S.after(7000, () => diz(rnd(3)));
          });
        } else {
          seri = 0; l.push({ dugum: true }); go(bos.length ? (bos.length === 2 ? 'Kimse basmadı' : `${isim(bos[0])} geç kaldı`) : 'Tutmadı', 'no');
          S.after(700, tel); S.after(3000, yeni);
        }
      }
      function diz(i) { if (!sec) return; S.cancel(sure); l.push(sec[i]); sec = null; S.P.forEach(P => { P.b.innerHTML = ''; }); tel(); go(''); S.after(1300, yeni); }
      function sonuc() {
        const iki = [0, 1].map(isim); S.end({ html: bitis(iki, l, bildi, sordu) }); kaydetTusu(S.$('[data-png]'), iki, l);
      }
      S.P.forEach((P, i) => Kapis.dokun(S, P.b, 'button', b => sectir(i, b)));
      tel(); yeni();
    },
  });

  return { oyun, bitis, kaydetTusu, AD, SORU, sorular, boncuk, uclu, ip, halka, unvan, kaydet };
})();
globalThis.Bilek = Bilek;
