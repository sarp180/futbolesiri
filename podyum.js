// Podyum: iki modacı, tek dolap. Üç jürinin isteğini oku, mankenini giydir, defileye çıkar. (Kızlara özel bölümü; görünüm: pembe.css)
// Hazır kıyafet resmi ya da soru listesi yok: 19 parça, 9 renk ve 5 desen her defilede yeniden karıştırılır.
//   dolap()        → 20 parça: { t: yer, s: biçim, r: renk, d: desen }   yer: ust | alt | ayk | aks (elbise hem üst hem alt sayılır)
//   puan(parçalar, istek, eksik) → 0–10; jürinin isteği bir nesnedir: { k: tür, … } (bak: KURAL)
//   defile()       → { w: dolap, j: üç istek }: 30 tam puan veren bir kombin mutlaka vardır, ikinci oyuncuya da en az 24'lük kombin kalır
const Podyum = (() => {
  const { rnd, pick, shuffle, esc } = Kapis;

  /* ---------- renkler, desenler, parçalar ---------- */
  // [ad, renk, koyusu (gölge ve desen), sıcak / soğuk / nötr]
  const RENK = {
    pembe: ['Pembe', '#ff7ab8', '#c43478', 's'], kirmizi: ['Kırmızı', '#dd2b3c', '#8f1220', 's'], turuncu: ['Turuncu', '#ff9238', '#bd5506', 's'],
    sari: ['Sarı', '#ffd640', '#b98500', 's'], yesil: ['Yeşil', '#36b36b', '#176a3a', 'g'], mavi: ['Mavi', '#3f8cff', '#1a4fa8', 'g'],
    mor: ['Mor', '#8f5fe0', '#54309b', 'g'], siyah: ['Siyah', '#2b2630', '#77707f', 'n'], beyaz: ['Beyaz', '#fbf8f4', '#9a8f98', 'n'],
  };
  const DESEN = { duz: 'Düz', cizgi: 'Çizgili', puan: 'Puantiyeli', ekose: 'Ekose', cicek: 'Çiçekli' };
  const YER = { ust: 'Üst', alt: 'Alt', ayk: 'Ayakkabı', aks: 'Aksesuar' };
  // [yer, ad, tür (jürinin söylediği söz), dolaptaki kırpma]
  const PARCA = {
    tisort: ['ust', 'tişört', 'tisort', '40 72 120 128'], gomlek: ['ust', 'gömlek', 'gomlek', '32 68 136 136'], kazak: ['ust', 'kazak', 'kazak', '30 64 140 142'],
    ceket: ['ust', 'ceket', 'ceket', '30 68 140 144'], bluz: ['ust', 'bluz', 'bluz', '40 72 120 142'],
    elbise: ['ust', 'elbise', 'elbise', '22 74 156 226'], abiye: ['ust', 'uzun elbise', 'elbise', '4 76 192 324'],
    klos: ['alt', 'etek', 'etek', '38 158 124 122'], pilili: ['alt', 'pilili etek', 'etek', '48 158 104 108'], uzun: ['alt', 'uzun etek', 'etek', '20 158 160 220'],
    pantolon: ['alt', 'pantolon', 'pantolon', '10 160 180 232'], paca: ['alt', 'İspanyol paça', 'pantolon', '10 160 180 236'], sort: ['alt', 'şort', 'sort', '50 160 100 110'],
    bot: ['ayk', 'bot', 'bot', '46 332 108 82'], cizme: ['ayk', 'çizme', 'cizme', '30 284 140 128'], spor: ['ayk', 'spor ayakkabı', 'spor', '48 360 104 58'],
    topuklu: ['ayk', 'topuklu', 'topuklu', '48 360 104 58'], babet: ['ayk', 'babet', 'babet', '48 362 104 56'],
    sapka: ['aks', 'şapka', 'sapka', '50 -8 100 56'], bere: ['aks', 'bere', 'bere', '62 -12 76 62'], gozluk: ['aks', 'gözlük', 'gozluk', '70 28 60 40'],
    canta: ['aks', 'çanta', 'canta', '20 186 70 88'], kolye: ['aks', 'kolye', 'kolye', '72 70 56 60'], fiyonk: ['aks', 'fiyonk', 'fiyonk', '92 -4 60 52'], atki: ['aks', 'atkı', 'atki', '64 66 72 104'],
  };
  const TUR = { tisort: 'Tişört', gomlek: 'Gömlek', kazak: 'Kazak', ceket: 'Ceket', bluz: 'Bluz', elbise: 'Elbise', etek: 'Etek', pantolon: 'Pantolon', sort: 'Şort', bot: 'Bot', cizme: 'Çizme', spor: 'Spor ayakkabı', topuklu: 'Topuklu', babet: 'Babet', sapka: 'Şapka', bere: 'Bere', gozluk: 'Gözlük', canta: 'Çanta', kolye: 'Kolye', fiyonk: 'Fiyonk', atki: 'Atkı' };
  const tur = p => PARCA[p.s][2], elbise = p => !!p && tur(p) === 'elbise';
  const ad = p => `${RENK[p.r][0]}${p.d === 'duz' ? '' : ' ' + DESEN[p.d].toLocaleLowerCase('tr')} ${PARCA[p.s][1]}`;

  /* ---------- çizim (manken 200 × 420) ---------- */
  const DIS = 'stroke="#2a0c1c" stroke-opacity=".5" stroke-width="1.8" stroke-linejoin="round"';
  const iki = g => g + `<g transform="matrix(-1 0 0 1 200 0)">${g}</g>`;
  // Desenler sayfaya bir kez konur, bütün çizimler kimliğiyle kullanır
  const DEFS = `<svg class="pd-defs" width="0" height="0" aria-hidden="true"><defs>${Object.entries(RENK).map(([k, [, a, b, t]]) => {
    const c = t === 'n' || k === 'sari' ? b : '#fff', p = (d, w, h, g) => `<pattern id="pd-${k}-${d}" width="${w}" height="${h}" patternUnits="userSpaceOnUse"><rect width="${w}" height="${h}" fill="${a}"/>${g}</pattern>`;
    return p('cizgi', 12, 12, `<rect width="12" height="5" fill="${c}"/>`)
      + p('puan', 15, 15, `<circle cx="4" cy="4" r="2.9" fill="${c}"/><circle cx="11.5" cy="11.5" r="2.9" fill="${c}"/>`)
      + p('ekose', 18, 18, `<path d="M0 5H18M5 0V18" stroke="${b}" stroke-width="6" opacity=".6"/><path d="M0 13.5H18M13.5 0V18" stroke="${c}" stroke-width="1.6"/>`)
      + p('cicek', 24, 24, [[7, 7], [19, 18]].map(([x, y]) => `<g fill="${c}">${[0, 72, 144, 216, 288].map(r => `<circle cx="${x}" cy="${y - 3.4}" r="2.5" transform="rotate(${r} ${x} ${y})"/>`).join('')}</g><circle cx="${x}" cy="${y}" r="2" fill="${k === 'sari' ? '#fff' : '#ffc23d'}"/>`).join(''));
  }).join('')}</defs></svg>`;
  const boya = p => p.d === 'duz' ? RENK[p.r][1] : `url(#pd-${p.r}-${p.d})`;

  // Kollar: soldaki (çanta tutan) aşağıda, sağdaki belde. Kol uzunluğu yüzde olarak verilir (pathLength).
  const KOL = ['M75 101Q61 138 59 172Q57 192 55 208', 'M125 101Q146 130 149 147Q147 162 127 178'];
  const kol = (len, w, f) => KOL.map(d => `<path d="${d}" pathLength="100" stroke-dasharray="${len + 1} 300" stroke="#5c3a4b" stroke-width="${w + 3}" fill="none"/><path d="${d}" pathLength="100" stroke-dasharray="${len} 300" stroke="${f}" stroke-width="${w}" fill="none"/>`).join('');
  const govde = (h, f = 0, yaka = 97) => `M70 95Q82 87 90 84Q100 ${yaka} 110 84Q118 87 130 95L127 132Q121 156 ${125 + f} ${h}Q100 ${h + 5} ${75 - f} ${h}Q79 156 73 132Z`;
  const yol = (d, f, x = DIS) => `<path d="${d}" fill="${f}" ${x}/>`;
  const cizgi = (d, c, w = 2) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;

  // her biçim: (boya, koyu, açık) → [gövdedeki parça, kollar / en üstte duran]
  const CIZ = {
    tisort: (f, k) => [yol(govde(194, 3), f) + cizgi('M90 84Q100 98 110 84', k, 3), kol(30, 20, f)],
    gomlek: (f, k) => [yol(govde(192, 3, 90), f) + cizgi('M100 92V193', k, 1.6) + [108, 128, 148, 168].map(y => `<circle cx="100" cy="${y}" r="2.4" fill="${k}"/>`).join('') + yol('M88 80L100 94L90 106L82 88Z', '#fff') + yol('M112 80L100 94L110 106L118 88Z', '#fff'), kol(82, 17, f)],
    kazak: (f, k) => [yol(govde(200, 6), f) + `<path d="M70 193Q100 204 130 193L131 201Q100 211 69 201Z" fill="${k}" opacity=".85"/>` + yol('M88 72H112L114 90Q100 98 86 90Z', f) + cizgi('M88 80H112', k, 2), kol(90, 21, f)],
    ceket: (f, k) => [yol(govde(188, 0), '#fff') + iki(yol('M70 95Q82 87 90 84L99 130L95 206L68 204Q79 156 73 132Z', f) + yol('M90 84L99 130L84 118L80 90Z', k)) + `<circle cx="93" cy="150" r="2.6" fill="${k}"/><circle cx="92" cy="170" r="2.6" fill="${k}"/>`, kol(88, 20, f)],
    bluz: (f, k) => [yol('M79 164Q64 186 58 202Q79 212 100 204Q121 212 142 202Q136 186 121 164Z', f) + yol(govde(170, 0, 112), f) + `<path d="M78 162H122V171H78Z" fill="${k}"/>` + cizgi('M100 166L92 190M100 166L109 188', k, 3), `<g fill="${f}" ${DIS}><ellipse cx="69" cy="108" rx="15" ry="17"/><ellipse cx="131" cy="108" rx="15" ry="17"/></g>`],
    elbise: (f, k) => [yol('M79 164H121Q142 222 162 284Q146 296 131 287Q116 299 100 289Q84 299 69 287Q54 296 38 284Q58 222 79 164Z', f) + yol(govde(170, 0, 106), f) + `<path d="M78 161H122V170H78Z" fill="${k}"/>`, kol(20, 21, f)],
    abiye: (f, k) => [yol('M79 164H121Q136 260 168 384Q134 396 100 391Q66 396 32 384Q64 260 79 164Z', f) + cizgi('M88 180Q80 290 66 386M112 180Q120 290 134 386', k, 1.6) + yol(govde(170, 0, 114), f) + `<path d="M78 161H122V170H78Z" fill="${k}"/><path d="M100 159l6 6-6 6-6-6z" fill="#ffd640"/>`, `<g fill="${f}" ${DIS}><ellipse cx="70" cy="106" rx="13" ry="14"/><ellipse cx="130" cy="106" rx="13" ry="14"/></g>`],
    klos: (f, k) => [yol('M77 168H123Q138 212 154 264Q140 275 127 266Q114 276 100 267Q86 276 73 266Q60 275 46 264Q62 212 77 168Z', f) + cizgi('M88 180Q82 224 74 262M112 180Q118 224 126 262', k, 1.4) + `<path d="M77 166H123V175H77Z" fill="${k}"/>`, ''],
    pilili: (f, k) => [yol('M77 168H123L144 256H56Z', f) + cizgi('M84 175L68 254M92 175L84 254M100 175V254M108 175L116 254M116 175L132 254', k, 2) + `<path d="M77 166H123V175H77Z" fill="${k}"/>`, ''],
    uzun: (f, k) => [yol('M77 168H123Q134 250 150 360Q100 376 50 360Q66 250 77 168Z', f) + cizgi('M65 262Q100 274 135 262', k, 2.4) + `<path d="M77 166H123V175H77Z" fill="${k}"/>`, ''],
    pantolon: (f, k) => [yol('M77 168H123Q133 188 132 216L129 386H106L101 226H99L94 386H71L68 216Q67 188 77 168Z', f) + cizgi('M100 176V222M80 180Q80 194 71 198M120 180Q120 194 129 198', k, 2), ''],
    paca: (f, k) => [yol('M77 168H123Q133 188 131 216L127 300L144 390H102L101 226H99L98 390H56L73 300L69 216Q67 188 77 168Z', f) + cizgi('M100 176V222M66 366L64 386M136 366L138 386', k, 2), ''],
    sort: (f, k) => [yol('M77 168H123Q133 188 133 216L136 262H104L101 224H99L96 262H64L67 216Q67 188 77 168Z', f) + cizgi('M100 176V220M66 253H95M105 253H134', k, 2), ''],
    bot: (f, k) => [iki(yol('M72 340H96V396Q96 402 90 402H60Q54 402 56 394Q60 385 72 382Z', f) + yol('M54 400H97V407H54Z', k) + cizgi('M75 354H88M75 364H88M75 374H88', k, 2.4)), ''],
    cizme: (f, k) => [iki(yol('M69 292Q84 298 99 292L96 396Q96 402 90 402H60Q54 402 56 394Q60 385 72 382Z', f) + yol('M84 400H96V408H86ZM54 400H82V405H54Z', k) + cizgi('M70 302Q84 308 98 302', k, 2.6)), ''],
    spor: (f, k) => [iki(yol('M74 376H95V397H56Q54 386 64 384Q72 382 74 376Z', f) + yol('M53 396H97V406H56Q52 402 53 396Z', '#fff') + cizgi('M68 385L74 391M75 381L80 388', '#fff', 2.6) + cizgi('M58 401H94', k, 1.4)), ''],
    topuklu: (f, k) => [iki(yol('M80 376Q86 386 95 380Q97 392 90 394Q80 396 72 405Q62 409 54 404Q56 396 64 392Q76 386 80 376Z', f) + yol('M88 392L95 390L93 408H90Z', k)), ''],
    babet: (f, k) => [iki(yol('M95 386Q99 402 90 405H62Q53 405 55 397Q62 390 74 390Q84 398 95 386Z', f) + `<path d="M66 395l-7-4v8zM66 395l7-4v8z" fill="${k}"/>`), ''],
    sapka: (f, k) => ['', yol('M77 28Q75 0 88 0Q100 6 112 0Q125 0 123 28Z', f) + `<path d="M77 20Q100 28 123 20V28Q100 36 77 28Z" fill="${k}"/>` + `<ellipse cx="100" cy="29" rx="45" ry="8.5" fill="${f}" ${DIS}/>` + cizgi('M80 25Q100 32 120 25', k, 5)],
    bere: (f, k) => ['', yol('M74 38Q70 4 100 4Q130 4 126 38Z', f) + yol('M72 30Q100 22 128 30V41Q100 33 72 41Z', k) + `<circle cx="100" cy="1" r="9" fill="${k}" ${DIS}/>`],
    gozluk: (f, k) => ['', `<g fill="${f}" ${DIS}><path d="M77 40Q88 36 98 41Q98 58 88 58Q77 57 77 40Z"/><path d="M123 40Q112 36 102 41Q102 58 112 58Q123 57 123 40Z"/></g>` + cizgi('M97 43Q100 41 103 43', k, 3) + cizgi('M82 45L87 52M107 45L112 52', '#fff', 2)],
    canta: (f, k) => ['', cizgi('M43 226Q46 200 55 200Q64 200 67 226', k, 4) + yol('M35 224H75L80 262Q55 269 30 262Z', f) + `<path d="M34 224H76L74 238Q55 246 36 238Z" fill="${k}" opacity=".55"/><rect x="50" y="236" width="10" height="9" rx="2" fill="#ffd640"/>`],
    kolye: (f, k) => ['', cizgi('M87 86Q100 116 113 86', k, 2) + [[88, 90], [92, 98], [108, 98], [112, 90]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.2" fill="${f}" ${DIS}/>`).join('') + yol('M100 122C90 114 89 104 95 103Q99 102 100 107Q101 102 105 103C111 104 110 114 100 122Z', f)],
    fiyonk: (f, k) => ['', yol('M121 20Q100 4 99 18Q98 34 121 24Z', f) + yol('M121 20Q142 4 144 18Q145 34 121 24Z', f) + yol('M118 24L108 42L117 40L121 28ZM124 24L134 42L125 40L121 28Z', f) + `<circle cx="121" cy="22" r="5.5" fill="${k}"/>`],
    atki: (f, k) => ['', yol('M104 94L120 92L126 152H108Z', f) + cizgi('M110 152V160M115 152V161M120 152V160M125 152V159', k, 2) + yol('M82 78Q100 92 118 78Q126 88 116 97Q100 107 84 97Q74 88 82 78Z', f)],
  };
  const katman = p => CIZ[p.s](boya(p), RENK[p.r][2]);
  const ikon = p => { const [a, b] = katman(p); return `<svg viewBox="${PARCA[p.s][3]}" aria-hidden="true"><g stroke-linecap="butt">${a}${b}</g></svg>`; };

  const TEN = ['#f6d3b8', '#eabb95', '#cf946a', '#96603f'], SAC = ['#2e1c1a', '#5b3422', '#a5652f', '#e3b562', '#7b2f24'];
  const BAS = 'M75 48Q71 15 100 15Q129 15 125 48Q121 33 104 31Q92 39 80 36Q77 41 75 48Z';
  const MODEL = [
    ['M74 44Q68 13 100 13Q132 13 126 44L134 116Q118 128 100 120Q82 128 66 116Z', ''],                                                                  // uzun düz
    ['M73 44Q70 13 100 13Q130 13 127 44L131 76Q116 84 100 80Q84 84 69 76Z', ''],                                                                       // küt
    ['M114 18Q152 16 146 70Q143 104 126 120Q134 80 118 44ZM74 44Q70 13 100 13Q130 13 126 44L120 60H80Z', ''],                                           // at kuyruğu
    ['M74 44Q70 13 100 13Q130 13 126 44L120 60H80Z', '<circle cx="100" cy="7" r="13"/>'],                                                              // topuz
    ['M74 44Q70 13 100 13Q130 13 126 44L120 60H80Z', '<g><circle cx="78" cy="30" r="13"/><circle cx="72" cy="48" r="12"/><circle cx="70" cy="66" r="12"/><circle cx="122" cy="30" r="13"/><circle cx="128" cy="48" r="12"/><circle cx="130" cy="66" r="12"/><circle cx="90" cy="18" r="12"/><circle cx="110" cy="18" r="12"/></g>'], // kıvırcık
  ];
  const TASLAK = 'fill="#dca3bf" stroke="#7a1650" stroke-width="1.8" stroke-dasharray="5 4"';
  const model = () => ({ t: pick(TEN), s: pick(SAC), m: rnd(MODEL.length) });
  // giy: { ust, alt, ayk, aks } → parça ya da boş. Boş yerde kesik çizgili taslak (tişört + tayt) durur; beyaz kıyafetle karışmaz.
  function manken(m, giy = {}, cls = '') {
    const { ust, alt, ayk, aks } = giy, K = p => p ? katman(p) : ['', ''], U = K(ust), A = K(alt), Y = K(ayk), X = K(aks), dress = elbise(ust);
    const sapkali = aks && (aks.s === 'sapka' || aks.s === 'bere'), [arka, ek] = MODEL[m.m], g = (k, x) => x ? `<g class="pd-g" data-y="${k}">${x}</g>` : '';
    return `<svg class="pd-doll ${cls}" viewBox="0 -14 200 428" aria-hidden="true"><ellipse cx="100" cy="406" rx="62" ry="6" fill="#000" opacity=".22"/>
      <g fill="${m.s}"><path d="${arka}"/>${sapkali && m.m === 3 ? '' : ek}</g>
      <g stroke="${m.t}" stroke-linecap="round" fill="none"><path d="M85 206L84 300L84 386" stroke-width="19"/><path d="M115 206L116 300L116 386" stroke-width="19"/></g>
      ${ayk ? '' : iki(`<path d="M93 384Q95 402 84 402H66Q59 402 62 395Q68 390 75 386Z" fill="${m.t}"/>`)}
      ${alt || dress ? '' : `<path d="M78 170H122Q131 188 130 214L127 372H107L101 226H99L93 372H73L70 214Q69 188 78 170Z" ${TASLAK}/>`}
      ${g('ayk', Y[0])}${g('alt', A[0])}
      <path d="M92 62H108V88Q100 98 92 88Z" fill="${m.t}"/><path d="${govde(150, -3, 116)}" fill="${m.t}"/>
      ${ust ? '' : `<path d="${govde(182, 0, 106)}" ${TASLAK}/>`}
      ${ust ? `<g class="pd-g" data-y="ust">${U[0]}</g>` : ''}
      <g stroke="${m.t}" stroke-width="12.5" stroke-linecap="round" fill="none">${KOL.map(d => `<path d="${d}" pathLength="100" stroke-dasharray="84 200" stroke-dashoffset="-16"/>`).join('')}</g>${ust ? U[1] : ''}
      <ellipse cx="100" cy="46" rx="21" ry="25" fill="${m.t}"/><g fill="#ff5c8d" opacity=".32"><circle cx="86" cy="56" r="5"/><circle cx="114" cy="56" r="5"/></g>
      <g fill="none" stroke="#2a1418" stroke-width="2.4" stroke-linecap="round"><path d="M85 47Q90 52 95 47M105 47Q110 52 115 47M85 47L82 50M115 47L118 50"/><path d="M85 40Q90 37 95 39M105 39Q110 37 115 40" stroke-width="1.8" opacity=".7"/></g>
      <path d="M94 60Q97 58 100 60Q103 58 106 60Q100 67 94 60Z" fill="#c22e63"/><path d="${BAS}" fill="${m.s}"/>${g('aks', X[1])}</svg>`;
  }

  /* ---------- jüri ---------- */
  const yuz = g => `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="40" fill="#ffc4de"/>${g}</svg>`;
  const gz = '<g fill="none" stroke="#2a1418" stroke-width="2.6" stroke-linecap="round"><path d="M27 42q4 3 8 0M45 42q4 3 8 0"/></g>';
  const JURI = [
    { n: 'Madam Fuşya', y: yuz(`<path d="M13 60Q8 11 40 11Q72 11 67 60Q56 66 54 50H26Q24 66 13 60Z" fill="#d6247f"/><path d="M12 80Q16 64 40 64Q64 64 68 80Z" fill="#7a1650"/><ellipse cx="40" cy="42" rx="18" ry="22" fill="#f6d3b8"/><path d="M19 40Q20 17 40 17Q60 17 61 40Q56 33 50 33L48 28 44 33 40 28 36 33 32 28 30 33Q24 33 19 40Z" fill="#d6247f"/><g fill="#fff" stroke="#2a1418" stroke-width="3"><circle cx="31" cy="42" r="8"/><circle cx="49" cy="42" r="8"/></g><path d="M26 43q5 4 10 0M44 43q5 4 10 0" fill="none" stroke="#2a1418" stroke-width="2.6" stroke-linecap="round"/><path d="M34 56q6 5 12 0z" fill="#c22e63"/>`) },
    { n: 'Mösyö Ekose', y: yuz(`<path d="M10 80Q14 62 40 62Q66 62 70 80Z" fill="#2b2630"/><path d="M34 62L40 72L46 62Z" fill="#fff"/><ellipse cx="40" cy="42" rx="18" ry="21" fill="#eabb95"/><path d="M16 28Q20 8 46 10Q68 12 64 28Q40 20 16 28Z" fill="#54309b"/><circle cx="42" cy="9" r="3.5" fill="#54309b"/>${gz}<path d="M40 52Q32 47 24 54Q34 58 40 54Q46 58 56 54Q48 47 40 52Z" fill="#2e1c1a"/>`) },
    { n: 'Bayan Fiyonk', y: yuz(`<path d="M16 60Q10 14 40 14Q70 14 64 60Z" fill="#2e1c1a"/><path d="M12 80Q16 63 40 63Q64 63 68 80Z" fill="#3f8cff"/><ellipse cx="40" cy="43" rx="18" ry="21" fill="#cf946a"/><path d="M20 40Q22 20 40 20Q58 20 60 40Q50 28 40 30Q30 28 20 40Z" fill="#2e1c1a"/>${gz}<path d="M34 55q6 5 12 0z" fill="#c22e63"/><path d="M40 14Q24 0 22 12Q22 24 40 17ZM40 14Q56 0 58 12Q58 24 40 17Z" fill="#ffd640"/><circle cx="40" cy="15" r="4" fill="#b98500"/>`) },
  ];
  const renkSoz = r => `<b class="pd-w1"><i class="pd-chip" style="--k:${RENK[r][1]}"></i>${RENK[r][0].toLocaleLowerCase('tr')}</b>`;
  const desenSoz = d => `<b class="pd-w1"><svg class="pd-chip" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" fill="url(#pd-pembe-${d})"/></svg>${DESEN[d].toLocaleLowerCase('tr')}</b>`;
  const bol = (n, l) => l[Math.min(n, l.length - 1)];
  // t: jürinin cümlesi, p: puanı (parçalar → 0–10)
  const KURAL = {
    cok:   { t: q => `En az iki parça ${renkSoz(q.r)} olsun.`, p: (l, q) => bol(l.filter(x => x.r === q.r).length, [2, 6, 10]) },
    yok:   { t: q => `Hiç ${renkSoz(q.r)} görmek istemiyorum.`, p: (l, q) => bol(l.filter(x => x.r === q.r).length, [10, 5, 1]) },
    ayri:  { t: () => 'Her parça <b>başka renk</b> olsun.', p: l => bol(l.length - new Set(l.map(x => x.r)).size, [10, 6, 3, 1]) },
    az:    { t: () => 'En çok <b>iki renk</b> kullan.', p: l => bol(new Set(l.map(x => x.r)).size - 1, [10, 10, 6, 2]) },
    esit:  { t: q => `<b>${YER[q.a]}</b> ile <b>${YER[q.b].toLocaleLowerCase('tr')}</b> aynı renk olsun.`, p: (l, q) => { const f = k => l.find(x => x.t === k); return f(q.a) && f(q.b) && f(q.a).r === f(q.b).r ? 10 : 3; } },
    hava:  { t: q => q.h === 's' ? '<b>Sıcak</b> renkler: en az üç parça pembe, kırmızı, turuncu ya da sarı.' : '<b>Soğuk</b> renkler: en az üç parça mavi, yeşil ya da mor.', p: (l, q) => bol(l.filter(x => RENK[x.r][3] === q.h).length, [1, 4, 7, 10]) },
    desen: { t: q => `Bir parça ${desenSoz(q.d)} olsun.`, p: (l, q) => l.some(x => x.d === q.d) ? 10 : l.some(x => x.d !== 'duz') ? 4 : 2 },
    duz:   { t: () => 'Desen istemem, <b>hepsi düz</b> olsun.', p: l => bol(l.filter(x => x.d !== 'duz').length, [10, 5, 2, 1]) },
    ikid:  { t: () => '<b>İki farklı desen</b> bir arada olsun.', p: l => bol(new Set(l.map(x => x.d).filter(d => d !== 'duz')).size, [1, 5, 10]) },
    tekd:  { t: () => '<b>Tek parça desenli</b>, gerisi düz olsun.', p: l => bol(l.filter(x => x.d !== 'duz').length, [4, 10, 4, 2]) },
    cift:  { t: q => `<b>${TUR[q.a]}</b> ile <b>${TUR[q.b].toLocaleLowerCase('tr')}</b> bir arada olsun.`, p: (l, q) => [2, 6, 10][(l.some(x => tur(x) === q.a) ? 1 : 0) + (l.some(x => tur(x) === q.b) ? 1 : 0)] },
  };
  const puan = (l, q, eksik = 0) => Math.max(0, KURAL[q.k].p(l, q) - 2 * eksik);
  const eksik = l => { const v = new Set(l.map(p => p.t)); if (l.some(elbise)) v.add('alt'); return 4 - v.size; };

  /* ---------- defile: dolap + istekler ---------- */
  const N = 5; // her yerden kaç parça
  function dolap() {
    const renkler = shuffle(Object.keys(RENK)).slice(0, 5), torba = [], renk = () => { if (!torba.length) torba.push(...shuffle(renkler)); return torba.pop(); };
    const w = [];
    for (const t of Object.keys(YER)) {
      const s = shuffle(Object.keys(PARCA).filter(k => PARCA[k][0] === t)).slice(0, N), sans = { ust: .6, alt: .5, ayk: 0, aks: 0 }[t];
      s.forEach(x => w.push({ t, s: x, r: renk(), d: Math.random() < (/^(canta|atki|fiyonk)$/.test(x) ? .4 : sans) ? pick(['cizgi', 'puan', 'ekose', 'cicek']) : 'duz' }));
    }
    return w;
  }
  // Dolaptan (ya da kalan parçalardan) çıkan bütün tam kombinler
  function kombinler(w) {
    const y = t => w.filter(p => p.t === t), r = [];
    for (const u of y('ust')) for (const a of elbise(u) ? [null] : y('alt')) for (const s of y('ayk')) for (const x of y('aks')) r.push(a ? [u, a, s, x] : [u, s, x]);
    return r;
  }
  function istekler(w) {
    const var_ = f => [...new Set(w.map(f))], renkler = var_(p => p.r), desenler = var_(p => p.d).filter(d => d !== 'duz');
    const a = pick([{ k: 'cok', r: pick(renkler) }, { k: 'cok', r: pick(renkler) }, { k: 'yok', r: pick(renkler) }, { k: 'ayri' }, { k: 'az' }, { k: 'esit', ...pick([{ a: 'ust', b: 'ayk' }, { a: 'ust', b: 'aks' }, { a: 'ayk', b: 'aks' }]) }, { k: 'hava', h: pick(['s', 'g']) }]);
    const b = pick([{ k: 'desen', d: pick(desenler.length ? desenler : ['puan']) }, { k: 'desen', d: pick(desenler.length ? desenler : ['puan']) }, { k: 'duz' }, { k: 'ikid' }, { k: 'tekd' }]);
    const [p, q] = (() => { for (;;) { const x = pick(w), y = pick(w); if (x.t !== y.t && !(elbise(x) && y.t === 'alt') && !(elbise(y) && x.t === 'alt')) return [x, y].sort((m, n) => Object.keys(YER).indexOf(m.t) - Object.keys(YER).indexOf(n.t)); } })();
    return [a, b, { k: 'cift', a: tur(p), b: tur(q) }];
  }
  const toplam = (l, j) => j.reduce((s, q) => s + puan(l, q), 0);
  function defile(son = '') {
    let yedek = null;
    for (let i = 0; i < 400; i++) {
      const w = dolap(), j = istekler(w); if (j.map(q => q.k).join() === son) continue;
      const hepsi = kombinler(w), tam = hepsi.filter(l => toplam(l, j) === 30); if (!tam.length) continue;
      yedek = yedek || { w, j };
      const ort = hepsi.reduce((s, l) => s + toplam(l, j), 0) / hepsi.length;
      if (tam.length > 14 || ort > 19) continue; // rastgele giydiren yüksek puan alamasın
      if (tam.some(l => kombinler(w.filter(p => !l.includes(p))).some(m => toplam(m, j) >= 24))) return { w, j };
    }
    return yedek || defile();
  }

  /* ---------- oyun ---------- */
  const SOZ = { iyi: ['Bayıldım!', 'Kusursuz!', 'İşte bu!', 'Ayakta alkışlıyorum!'], orta: ['Fena değil.', 'Yaklaştın.', 'Bir şey eksik.'], kotu: ['Ben başka şey istedim.', 'Olmamış.', 'Bu ne şimdi?'] };
  const soz = n => pick(n >= 9 ? SOZ.iyi : n >= 5 ? SOZ.orta : SOZ.kotu);
  // Defile ekranı: iki yanda mankenler, ortada jüriler. m: iki model, g: iki kombin ({ yer: parça })
  function sahne(adlar, m, g) {
    const el = document.createElement('div'); el.className = 'pd-show';
    const yan = i => `<div class="pd-y" data-s="${i}"><div class="pd-yb"><b>${esc(adlar[i])}</b><strong>0</strong></div>${manken(m[i], g[i], 'yuru')}</div>`;
    el.innerHTML = `<i class="pd-isik a"></i><i class="pd-isik b"></i>${'<i class="pd-flas"></i>'.repeat(9)}${yan(0)}<div class="pd-o">${JURI.map((x, k) => `<div class="pd-or" data-k="${k}"><b class="pd-kart" data-s="0"></b><div class="pd-of">${x.y}<small>${x.n}</small><em></em></div><b class="pd-kart" data-s="1"></b></div>`).join('')}<p class="pd-son" aria-live="polite"></p><button type="button" class="big pd-dv" hidden></button></div>${yan(1)}`;
    el.querySelectorAll('.pd-flas').forEach((f, k) => { f.style.cssText = `left:${4 + (k * 37) % 92}%;top:${6 + (k * 23) % 56}%;--d:${(k * .27 % 1.9).toFixed(2)}s`; });
    return el;
  }
  // k. jüri puanını kaldırır. sk[i][k]: i. oyuncunun k. jüriden aldığı
  function puanAc(el, k, sk, adlar) {
    const q = s => el.querySelector(s), [a, b] = [sk[0][k], sk[1][k]], z = soz(Math.max(a, b));
    [0, 1].forEach(i => { const c = q(`[data-k="${k}"] .pd-kart[data-s="${i}"]`); c.textContent = sk[i][k]; c.classList.add('ac'); q(`.pd-y[data-s="${i}"] strong`).textContent = sk[i].slice(0, k + 1).reduce((x, y) => x + y, 0); });
    q(`[data-k="${k}"] em`).textContent = a === b ? z : `${adlar[a > b ? 0 : 1]}, ${z[0].toLocaleLowerCase('tr')}${z.slice(1)}`; // söz kime, belli olsun
    q(`[data-k="${k}"]`).classList.add('ac');
  }
  const gece = (svg, ad, t) => `<div class="pd-gece">${DEFS}${svg}<p><small>Gecenin kombini</small><b>${esc(ad)}</b><span>${t} / 30 puan</span></p></div>`;
  const oyun = Kapis.game({
    id: 'podyum', oda: { id: 'podyum' }, no: '27', icon: 'podyum', title: 'Podyum', line: 'Jürinin isteğini çöz, mankenini giydir, defileye çıkar.', list: 'pembe', modes: ['two', 'bot'], cls: 'kp-podyum',
    cfg: { tur: 3, sure: 60, level: 2 },
    opts: () => [['tur', 'Kaç defile', [[3, '3 defile'], [5, '5 defile'], [7, '7 defile']]], ['sure', 'Giyinme süresi', [[40, '40 sn'], [60, '60 sn'], [90, '90 sn']]], ['level', 'Bot', [[1, 'Kolay'], [2, 'Orta'], [3, 'Zor']], ['bot']]],
    rules: () => ['Ortadaki <b>üç jüri</b> ne görmek istediğini söyler. Üçünü birden memnun etmeye çalış.', 'Dolap <b>ortaktır</b>: aldığın parçayı rakibin giyemez. Üst, alt, ayakkabı ve aksesuar seç. Elbise üst ve alt yerine geçer. Desenli parçada <b>zemin rengi</b> sayılır.', 'Her defilede <b>bir kez</b> rakibinin üstündeki parçayı kapabilirsin. <b>Hazırım</b> diyenin kombini kilitlenir, artık kapılamaz.', 'Biri hazır olunca ötekine <b>15 saniye</b> kalır. Eksik parça her jüriden 2 puan götürür.', 'Defilede her jüri 10 üzerinden puan verir. Toplamı yüksek olan kazanır.'],
    center: () => `${DEFS}<div class="pd-j">${JURI.map((x, i) => `<div class="pd-jr" data-j="${i}">${x.y}<p><small>${x.n}</small><span></span></p></div>`).join('')}</div>`,
    run(S, cfg, mode) {
      const bot = mode === 'bot', pts = [0, 0], al = [0, 0]; let r = 0, w, j, giy, kilit, kap, acik = false, son = 0, bitis = null, m, eniyi = null, sonIstek = '';
      const sahip = i => giy.findIndex(g => Object.values(g).includes(w[i])), liste = i => Object.values(giy[i]).filter(Boolean);
      const cell = (p, i) => `<button type="button" class="pd-c" data-i="${i}" aria-label="${esc(ad(p))}">${ikon(p)}</button>`;

      function kur() {
        r++; ({ w, j } = defile(sonIstek)); sonIstek = j.map(q => q.k).join(); giy = [{}, {}]; kilit = [false, false]; kap = [1, 1]; m = [model(), model()]; acik = true;
        w = Object.keys(YER).flatMap(t => shuffle(w.filter(p => p.t === t)));
        S.$('.pd-j').querySelectorAll('span').forEach((e, i) => { e.innerHTML = KURAL[j[i].k].t(j[i]); });
        S.P.forEach((P, i) => {
          const ben = !(bot && i);
          P.b.innerHTML = `<div class="pd-w${ben ? '' : ' tek'}">${ben ? `<div class="pd-d">${Object.entries(YER).map(([t, n]) => `<div class="pd-k"><small>${n}</small>${w.map((p, k) => p.t === t ? cell(p, k) : '').join('')}</div>`).join('')}</div>` : ''}<div class="pd-m"></div></div>${ben ? '<button type="button" class="big pd-ok" disabled></button>' : ''}`;
          P.r.classList.remove('kilit');
        });
        S.hud(`${r}. defile / ${cfg.tur}`, ''); saat(cfg.sure); [0, 1].forEach(i => S.st(i, '')); ciz(0); ciz(1); durum();
        if (bot) S.after(2200, botOyna);
      }
      const saat = sn => { if (bitis) S.cancel(bitis); son = Date.now() + sn * 1000; S.clock(sn * 1000); bitis = S.after(sn * 1000, bitir); };
      const ciz = (i, y) => { const e = S.P[i].b.querySelector('.pd-m'); e.innerHTML = manken(m[i], giy[i]); if (y) e.querySelectorAll(`[data-y="${y}"]`).forEach(g => g.classList.add('yeni')); };
      function durum() {
        S.P.forEach((P, i) => {
          P.b.querySelectorAll('.pd-c').forEach(b => {
            const o = sahip(+b.dataset.i); b.classList.toggle('ben', o === i); b.classList.toggle('o', o === 1 - i); b.classList.toggle('al', o === 1 - i && kap[i] > 0 && !kilit[1 - i] && !kilit[i]);
            b.setAttribute('aria-pressed', o === i); b.disabled = kilit[i] || (o === 1 - i && (!kap[i] || kilit[1 - i]));
          });
          const ok = P.b.querySelector('.pd-ok'), e = eksik(liste(i));
          if (ok) { ok.disabled = e > 0 || kilit[i]; ok.textContent = kilit[i] ? 'Kombin kilitli' : e ? `${e} parça kaldı` : 'Hazırım'; }
        });
      }
      function sec(i, k) {
        const p = w[k], o = sahip(k); if (!acik || kilit[i]) return;
        if (o === i) { delete giy[i][p.t]; ciz(i); return durum(); }
        if (o >= 0) {
          if (!kap[i] || kilit[o]) return;
          kap[i]--; delete giy[o][p.t]; ciz(o); S.st(o, `${ad(p)} kapıldı!`, 'no'); S.st(i, 'Kaptın!', 'ok');
          S.P[o].r.classList.remove('sars'); void S.P[o].r.offsetWidth; S.P[o].r.classList.add('sars');
        } else S.st(i, '');
        if (elbise(p)) delete giy[i].alt;
        if (p.t === 'alt' && elbise(giy[i].ust)) delete giy[i].ust;
        giy[i][p.t] = p; ciz(i, p.t); durum();
      }
      function hazir(i) {
        if (!acik || kilit[i] || eksik(liste(i))) return;
        kilit[i] = true; S.P[i].r.classList.add('kilit'); S.st(i, 'Hazır!', 'ok'); durum();
        if (kilit[1 - i]) return bitir();
        if (son - Date.now() > 15000) { saat(15); S.st(1 - i, 'Son 15 saniye!', 'no'); }
      }
      function bitir() { if (!acik) return; acik = false; if (bitis) S.cancel(bitis); S.clock(0); kilit = [true, true]; durum(); S.after(500, defileyeCik); }

      /* bot: seviyesine göre bir kombin seçer, parçaları teker teker alır; hedefi kapılırsa yeniden düşünür */
      function botOyna() {
        if (!acik || kilit[1]) return;
        const bos = w.filter((p, i) => sahip(i) !== 0), hedef = [17, 23, 30][cfg.level - 1], l = kombinler(bos).map(x => [x, Math.abs(toplam(x, j) - hedef) - x.filter(p => liste(1).includes(p)).length * .4]).sort((a, b) => a[1] - b[1]);
        const plan = l.length ? l[0][0] : [], yeni = plan.find(p => !liste(1).includes(p));
        if (yeni) { sec(1, w.indexOf(yeni)); return S.after(1700 + rnd(2600), botOyna); }
        if (!eksik(liste(1))) { if (son - Date.now() < cfg.sure * 450 || kilit[0]) return hazir(1); }
        S.after(1500, botOyna);
      }

      /* defile: ışıklar söner, mankenler yürür, jüriler sırayla puan kaldırır */
      function defileyeCik() {
        const l = [0, 1].map(liste), sk = [0, 1].map(i => j.map(q => puan(l[i], q, eksik(l[i])))), t = sk.map(x => x.reduce((a, b) => a + b, 0)), g = giy;
        const el = sahne(S.names, m, g), q = s => el.querySelector(s); S.$('.kp-b').append(el);
        [0, 1, 2].forEach(k => S.after(2500 + k * 1500, () => puanAc(el, k, sk, S.names)));
        S.after(7300, () => {
          const k = t[0] === t[1] ? -1 : t[0] > t[1] ? 0 : 1; [0, 1].forEach(i => { pts[i] += t[i]; S.score(i, pts[i]); if (t[i] > (eniyi ? eniyi.t : 0)) eniyi = { t: t[i], i, svg: manken(m[i], g[i]) }; });
          if (k >= 0) { al[k]++; q(`.pd-y[data-s="${k}"]`).classList.add('w'); }
          q('.pd-son').textContent = k < 0 ? 'Bu defile berabere!' : `Alkışlar ${S.names[k]} için!`;
          const b = q('.pd-dv'); b.hidden = false; b.textContent = r < cfg.tur ? 'Sıradaki defile' : 'Sonuçları gör'; b.onclick = () => { b.disabled = true; if (r < cfg.tur) { el.remove(); kur(); } else sonuc(); }; b.focus({ preventScroll: true });
        });
      }
      const sonuc = () => S.end({ win: pts[0] === pts[1] ? -1 : pts[0] > pts[1] ? 0 : 1, scores: pts, subs: al.map(n => n ? `${n} defile kazandı` : 'puan'), extra: eniyi ? gece(eniyi.svg, S.names[eniyi.i], eniyi.t) : '' });

      S.P.forEach((P, i) => { if (bot && i) return; Kapis.dokun(S, P.b, '.pd-c,.pd-ok', b => b.classList.contains('pd-ok') ? hazir(i) : sec(i, +b.dataset.i)); });
      kur();
    },
  });

  return { oyun, sahne, puanAc, gece, elbise, defile, dolap, kombinler, puan, toplam, eksik, KURAL, PARCA, RENK, DESEN, YER, TUR, ad, ikon, manken, model, DEFS, JURI };
})();
globalThis.Podyum = Podyum;
