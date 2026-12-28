// Resimli anlatım: her oyun üç adım. 1) ne yaparsın 2) ne olur 3) nasıl kazanırsın. Yazılar kısa, resimler kendi çizimimiz.
// Başlangıç ekranında (start.js), "Nasıl oynanır?" penceresinde ve odadaki kurallar ekranında (mp/ui.js) aynı adımlar görünür.
//   Rehber.html(ad) → <ol class="rh">…</ol>; ad: oyunun simgesi (art.js) ya da oda oyununun kimliği. Adımı yoksa boş metin
const Rehber = (() => {
  const K = '#10201d', W = '#fff0cc', Y = '#ffc23d', R = '#ff4f5e', B = '#4a98ff', G = '#35c46a', M = '#7d8f88', D = '#22403a';
  const r = (x, y, w, h, c, q = 6, e = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${q}" fill="${c}" ${e}/>`;
  const o = (x, y, q, c, e = '') => `<circle cx="${x}" cy="${y}" r="${q}" fill="${c}" ${e}/>`;
  const p = (d, c, e = '') => `<path d="${d}" fill="${c}" ${e}/>`;
  const l = (d, c = W, w = 4, e = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${e}/>`;
  const t = (x, y, s, c, m) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="900" text-anchor="middle" fill="${c}">${m}</text>`;
  // işaret eden el: parmak ucu (x, y)
  const el = (x, y, c = 'vur') => `<g transform="translate(${x - 5} ${y + 5})"><g class="rh-${c}">${p('M0 0a5 5 0 0 1 10 0v15l10 2q7 2 6 9l-2 11q-1 6-7 6H7q-4 0-7-4l-9-13q-2-4 2-6t7 2z', W, `stroke="${K}" stroke-width="3" stroke-linejoin="round"`)}</g></g>`;
  const ok = (x, y, w = 22, c = Y) => l(`M${x} ${y}h${w}m-8-7l8 7-8 7`, c, 4.5);
  const yildiz = (x, y, s, c) => p(`M${x} ${y - s}l${s * .3} ${s * .65} ${s * .7} ${s * .08} ${-s * .52} ${s * .48} ${s * .14} ${s * .7}L${x} ${y + s * .57}l${-s * .62} ${s * .34} ${s * .14} ${-s * .7} ${-s * .52} ${-s * .48} ${s * .7} ${-s * .08}z`, c);
  const patla = (x, y, s, c) => p(Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, q = i % 2 ? s * .58 : s; return (i ? 'L' : 'M') + (x + Math.cos(a) * q).toFixed(1) + ' ' + (y + Math.sin(a) * q).toFixed(1); }).join('') + 'z', c);
  const balik = (x, y, s, c = '#8fd3ff') => p(`M${x - s} ${y}q${s * .9} ${-s * .9} ${s * 1.7} 0l${s * .6} ${-s * .5}v${s}l${-s * .6} ${-s * .5}q${-s * .8} ${s * .9} ${-s * 1.7} 0z`, c) + o(x - s * .5, y - s * .1, s * .12, K);
  const penguen = (x, y, s, c) => `<ellipse cx="${x}" cy="${y}" rx="${s * .8}" ry="${s}" fill="#3c5c8f"/><ellipse cx="${x}" cy="${y + s * .22}" rx="${s * .52}" ry="${s * .68}" fill="${W}"/>${o(x - s * .26, y - s * .42, s * .13, W)}${o(x + s * .26, y - s * .42, s * .13, W)}${p(`M${x - s * .2} ${y - s * .22}h${s * .4}l${-s * .2} ${s * .26}z`, Y)}${r(x - s * .7, y - s * 1.12, s * 1.4, s * .34, c, 3)}`;
  const kedi = (x, y, s, acik) => p(`M${x - s} ${y - s * 1.1}l${s * .55} ${s * .4}h${s * .9}l${s * .55} ${-s * .4}v${s * 1.2}q0 ${s * .9} ${-s} ${s * .9}t${-s} ${-s * .9}z`, '#ff9d4d') + (acik ? o(x - s * .42, y, s * .24, W) + o(x + s * .42, y, s * .24, W) + o(x - s * .42, y, s * .11, K) + o(x + s * .42, y, s * .11, K) : l(`M${x - s * .62} ${y}q${s * .2} ${s * .2} ${s * .4} 0M${x + s * .22} ${y}q${s * .2} ${s * .2} ${s * .4} 0`, K, 3)) + p(`M${x - s * .14} ${y + s * .3}h${s * .28}l${-s * .14} ${s * .18}z`, K);
  const kovan = (x, y, c) => p(`M${x - 13} ${y - 10}h26l-3 24h-20z`, W) + `<ellipse cx="${x}" cy="${y - 10}" rx="13" ry="5" fill="${c}"/>` + p(`M${x + 4} ${y - 8}q2 12 7 6v-8z`, c);
  const oyn = (x, y, n) => o(x, y, 12, n === 1 ? R : B) + t(x, y + 6, 17, '#fff', n);

  // Resimler (120×80). Parametreli olanlar "ad:yazı" biçiminde çağrılır
  const C = {
    dokun: () => o(60, 36, 25, 'none', `stroke="${Y}" stroke-width="3" class="rh-hal"`) + r(28, 22, 64, 30, Y, 10) + el(62, 40),
    surukle: () => r(12, 20, 28, 28, D, 6, `stroke="${M}" stroke-width="2.500" stroke-dasharray="5 4"`) + ok(46, 34, 20) + r(76, 16, 32, 32, G, 7) + el(92, 36, 'kay'),
    basili: () => o(60, 34, 24, D) + `<circle cx="60" cy="34" r="24" fill="none" stroke="${Y}" stroke-width="7" stroke-dasharray="151" class="rh-dol"/>` + el(60, 36, 'dur'),
    yaz: x => r(12, 10, 96, 26, W, 7) + t(48, 29, 17, K, x || 'Messi') + r(82, 15, 3, 16, R, 1, 'class="rh-yan"') + [0, 1, 2, 3, 4, 5, 6].map(i => r(14 + i * 13.300, 43, 11, 11, M, 3) + (i < 6 ? r(20 + i * 13.300, 58, 11, 11, M, 3) : '')).join(''),
    soyle: x => p('M14 10h92a8 8 0 0 1 8 8v28a8 8 0 0 1-8 8H52L36 70V54H14a8 8 0 0 1-8-8V18a8 8 0 0 1 8-8z', W) + t(60, 39, x && x.length > 7 ? 17 : 23, K, x || '?'),
    sik: () => r(10, 8, 46, 28, D) + r(64, 8, 46, 28, Y) + r(10, 44, 46, 28, D) + r(64, 44, 46, 28, D) + el(86, 26),
    soru: () => r(18, 6, 84, 24, W, 7) + t(60, 25, 20, K, '?') + [0, 1].map(i => r(18 + i * 44, 36, 40, 16, D, 5) + r(18 + i * 44, 57, 40, 16, D, 5)).join(''),
    ikisi: () => r(8, 24, 44, 40, R, 10) + r(68, 24, 44, 40, B, 10) + p('M64 6L46 38h11l-5 26 22-34H61z', Y, `stroke="${K}" stroke-width="3" stroke-linejoin="round"`),
    saat: x => r(53, 3, 14, 8, W, 3) + o(60, 44, 31, W) + o(60, 44, 24, K) + (x ? t(60, 53, 25, Y, x) : l('M60 44V28M60 44l11 7', Y, 5)),
    kupa: () => p('M40 10h40v18q0 20-20 22-20-2-20-22z', Y) + l('M40 16H26q0 20 18 22M80 16h14q0 20-18 22', Y, 6) + p('M55 48h10v10h12v12H43V58h12z', Y) + l('M50 17v12', W, 5),
    puan: x => o(60, 40, 31, Y) + o(60, 40, 25, 'none', `stroke="${K}" stroke-width="2.500" opacity=".35"`) + t(60, x && x.length > 3 ? 48 : 51, x && x.length > 3 ? 21 : 30, K, x || '+1'),
    goz: () => p('M10 40Q60-6 110 40 60 86 10 40z', W) + o(60, 40, 18, B) + o(60, 40, 9, K) + o(66, 33, 4, W),
    gizli: () => p('M10 40Q60-6 110 40 60 86 10 40z', M) + o(60, 40, 16, K) + l('M26 72L94 8', R, 8),
    kart: () => r(20, 12, 34, 56, B, 7) + o(37, 40, 9, W) + r(66, 12, 34, 56, W, 7) + yildiz(83, 41, 13, R),
    harita: () => p('M8 18l32-9 40 9 32-9v53l-32 9-40-9-32 9z', G) + l('M40 9v53M80 18v53', K, 2, 'opacity=".4"') + l('M10 50q30-22 56-4t44-10', W, 3) + `<g class="rh-vur">${p('M74 48Q56 30 60 20a14 14 0 0 1 28 0q4 10-14 28z', R)}${o(74, 21, 6, W)}</g>`,
    sira: () => oyn(28, 40, 1) + oyn(92, 40, 2) + l('M42 26q18-14 36 0m-2-11l3 12-12 0M78 54q-18 14-36 0m2 11l-3-12 12 0', Y, 4),
    bulanik: () => `<g opacity=".35">${p('M12 14h38v24q-4 20-19 26-15-6-19-26z', B)}</g><g opacity=".3">${p('M8 10h46v28q-4 24-23 32Q12 62 8 38z', B)}</g>` + ok(56, 40, 12) + p('M74 12h38v24q-4 20-19 26-15-6-19-26z', B) + p('M93 12v50q15-6 19-26V12z', R),
    uclu: () => [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => r(25 + (i % 3) * 24, 4 + Math.floor(i / 3) * 25, 22, 22, [0, 4, 8].includes(i) ? R : D, 5)).join('') + l('M32 12l56 56', W, 4),
    basamak: () => [1, 2, 3, 4, 5].map(i => r(6 + (i - 1) * 22, 66 - i * 11, 20, i * 11 + 8, i === 3 ? Y : D, 4) + t(16 + (i - 1) * 22, 70, 13, i === 3 ? K : W, i)).join(''),
    bomba: () => o(54, 46, 27, K, `stroke="${W}" stroke-width="3"`) + r(48, 12, 13, 11, M, 3) + l('M55 12q4-10 18-6', W, 4) + `<g class="rh-yan">${patla(82, 10, 11, Y)}</g>` + l('M38 40q3-10 12-12', W, 4),
    ip: () => l('M4 40h112', '#d9a05b', 8) + r(54, 26, 12, 28, R, 4) + l('M34 16l-20 0m8-8l-8 8 8 8', R, 5) + l('M86 64l20 0m-8-8l8 8-8 8', B, 5),
    islem: () => r(14, 8, 92, 30, W, 7) + t(60, 31, 22, K, '7 × 8 = ?') + [0, 1, 2].map(i => r(14 + i * 32, 46, 28, 26, i === 1 ? Y : D, 6) + t(28 + i * 32, 65, 16, i === 1 ? K : W, [54, 56, 63][i])).join(''),
    isik: () => r(20, 6, 34, 68, K, 10, `stroke="${M}" stroke-width="3"`) + o(37, 24, 11, '#6b2a30') + o(37, 54, 12, G) + el(82, 24) + ok(58, 54, 8, G),
    tuzak: () => o(38, 40, 26, Y) + o(38, 40, 26, 'none', `stroke="${K}" stroke-width="3"`) + el(84, 24, 'dur') + l('M68 14l38 52', R, 8),
    fark: () => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(i => r(8 + (i % 4) * 27, 4 + Math.floor(i / 4) * 25, 24, 22, i === 6 ? '#7fb4ff' : B, 5)).join('') + el(74, 44),
    dort: () => r(4, 8, 112, 64, B, 8) + [0, 1, 2, 3, 4, 5, 6, 7].map(i => o(20 + (i % 4) * 27, 24 + Math.floor(i / 4) * 32, 11, i > 3 ? R : K)).join(''),
    logolar: () => [[12, 6], [66, 6], [12, 44], [66, 44]].map(([x, y], i) => r(x, y, 42, 32, i === 2 ? Y : W, 6) + o(x + 15, y + 16, 8, i === 1 ? B : R) + r(x + 25, y + 11, 11, i === 3 ? 4 : 10, K, 2)).join(''),
    elbise: () => p('M48 8l6 6h12l6-6 8 10-8 8 14 44H34l14-44-8-8z', '#ff8ac4') + r(50, 32, 20, 6, Y, 2) + yildiz(96, 20, 11, Y),
    juri: () => [22, 60, 98].map((x, i) => o(x, 24, 11, [Y, '#ff8ac4', B][i]) + p(`M${x - 16} 52q2-16 16-16t16 16z`, [Y, '#ff8ac4', B][i]) + r(x - 14, 54, 28, 20, W, 4) + t(x, 70, 15, K, [9, 7, 8][i])).join(''),
    boncuk: () => l('M6 24q54 60 108 0', M, 3) + [[18, 35, R], [36, 47, Y], [60, 54, '#ff8ac4'], [84, 47, B], [102, 35, G]].map(([x, y, c]) => o(x, y, 10, c, `stroke="${K}" stroke-width="2"`)).join(''),
    ayni: x => r(6, 18, 46, 44, R, 8) + r(68, 18, 46, 44, B, 8) + t(29, 48, 22, '#fff', x || 'A') + t(91, 48, 22, '#fff', x || 'A') + l('M56 34h8M56 46h8', Y, 5),
    sapan: () => o(24, 46, 16, R) + l('M24 46L74 60', Y, 4, 'stroke-dasharray="7 6"') + el(76, 34, 'kay') + l('M24 46L6 38', W, 4),
    egri: () => o(16, 60, 11, R) + o(104, 58, 11, B) + o(60, 48, 16, '#b48bff') + l('M20 48Q60-18 98 46', Y, 4, 'stroke-dasharray="7 6"'),
    cizim: () => r(8, 6, 74, 68, W, 7) + yildiz(45, 42, 25, 'none') + l('M45 18l7 16 17 2-13 11 4 17-15-9-15 9 4-17-13-11 17-2z', K, 4) + p('M108 14l-9-8-26 36-3 14 12-6z', Y, `stroke="${K}" stroke-width="2.500"`),
    kaybol: () => r(8, 6, 46, 68, W, 7) + yildiz(31, 41, 17, K) + ok(58, 40, 8) + r(70, 6, 46, 68, W, 7) + t(93, 50, 28, M, '?'),
    ortala: () => l('M10 40h100', W, 6) + l('M10 28v24M110 28v24', W, 5) + l('M60 22v36', Y, 6) + el(60, 40, 'kay'),
    isabet: () => o(60, 40, 34, R) + o(60, 40, 23, '#fff') + o(60, 40, 12, R) + o(64, 36, 5, K),
    cekic: () => `<g transform="rotate(-35 56 34)">${r(30, 14, 52, 24, '#c98a4b', 6)}${r(52, 38, 9, 40, '#8a5a2c', 3)}</g>` + r(66, 62, 46, 12, '#8a5a2c', 4),
    yemek: () => p('M22 40h76q0 26-26 28H48q-26-2-26-28z', W) + p('M26 38q6-20 34-20t34 20z', '#e39a4a') + l('M44 14q-4-6 2-10M60 12q-4-6 2-10M76 14q-4-6 2-10', M, 3),
    ipucu: () => r(12, 10, 96, 60, W, 8) + t(34, 50, 34, K, '?') + [0, 1, 2].map(i => r(54, 22 + i * 14, [44, 34, 40][i], 7, i ? M : K, 3)).join(''),
    kuluplar: () => [0, 1, 2, 3, 4].map(i => p(`M${5 + i * 23} 24h18v14q-2 12-9 16-7-4-9-16z`, [R, B, Y, G, '#b48bff'][i])).join('') + l('M14 66h92', W, 4),
    ikitak: () => p('M10 12h38v24q-4 22-19 28-15-6-19-28z', R) + p('M72 12h38v24q-4 22-19 28-15-6-19-28z', B) + l('M54 38h12M60 32v12', W, 5),
    yuz: () => o(38, 40, 25, Y) + o(30, 34, 3.500, K) + o(46, 34, 3.500, K) + l('M28 48q10 9 20 0', K, 4) + p('M92 58q-22-16-16-30 8-10 16 2 8-12 16-2 6 14-16 30z', R),
    kisi: () => o(60, 24, 15, M) + p('M28 74q2-32 32-32t32 32z', M) + t(60, 32, 22, Y, '?'),
    kiyas: () => o(28, 26, 12, R) + p('M8 66q2-26 20-26t20 26z', R) + o(92, 26, 12, B) + p('M72 66q2-26 20-26t20 26z', B) + t(60, 48, 24, Y, '?'),
    cakmak: () => r(48, 32, 24, 42, R, 5) + r(50, 22, 20, 10, M, 2) + `<g class="rh-yan">${p('M60 2q12 12 0 20-12-8 0-20z', Y)}</g>`,
    fisilda: () => o(26, 34, 14, W) + o(94, 34, 14, Y) + p('M8 74q2-22 18-22t18 22zM76 74q2-22 18-22t18 22z', M) + l('M48 26q8 8 0 16M57 21q12 13 0 26', B, 4),
    tkm: () => o(22, 40, 15, W, `stroke="${K}" stroke-width="2"`) + r(46, 22, 28, 36, W, 5) + l('M88 56l22-32M110 56L88 24', W, 5) + o(88, 60, 5, 'none', `stroke="${W}" stroke-width="4"`) + o(110, 60, 5, 'none', `stroke="${W}" stroke-width="4"`),
    sokak: () => p('M46 74L56 34h8l10 40z', M) + r(6, 12, 34, 62, '#c98a4b', 3) + r(80, 20, 34, 54, '#8fb0a5', 3) + [0, 1].map(i => r(12 + i * 13, 22, 8, 12, Y, 1) + r(12 + i * 13, 44, 8, 12, K, 1) + r(86 + i * 13, 30, 8, 12, K, 1)).join('') + l('M60 72v-6M60 58v-5M60 46v-4', W, 2.500),
    sil: () => [0, 1, 2, 3, 4].map(i => r(5 + i * 22.500, 6, 20, 20, D, 4) + r(5 + i * 22.500, 30, 20, 20, i === 2 ? D : G, 4, i === 2 ? '' : '') + r(5 + i * 22.500, 54, 20, 20, Y, 4, 'class="rh-sil"')).join(''),
    moloz: () => r(6, 14, 40, 52, R, 6) + [[60, 34], [72, 24], [80, 42]].map(([x, y]) => r(x, y, 11, 11, M, 2, 'transform="rotate(14 ' + x + ' ' + y + ')"')).join('') + r(94, 14, 22, 52, B, 6),
    kule: () => r(34, 58, 52, 16, R, 3) + r(34, 41, 52, 16, Y, 3) + `<g class="rh-git">${r(34, 14, 52, 16, G, 3)}</g>` + l('M60 32v6', W, 3),
    kes: () => r(24, 56, 52, 18, R, 3) + r(44, 36, 32, 18, Y, 3) + r(82, 44, 20, 18, Y, 3, 'transform="rotate(24 92 53)" opacity=".7"') + l('M78 26v36', W, 3, 'stroke-dasharray="5 5"'),
    tepe: () => [0, 1, 2, 3].map(i => r(36, 62 - i * 14, 34, 13, [R, Y, G, B][i], 2)).join('') + l('M53 20V4', W, 4) + p('M55 3l20 6-20 7z', Y),
    kasa: () => r(26, 6, 62, 62, M, 8) + r(33, 13, 48, 48, K, 5) + o(57, 37, 15, M) + l('M57 25v24M45 37h24', W, 4) + r(32, 68, 10, 7, M, 1) + r(72, 68, 10, 7, M, 1),
    blof: () => p('M12 8h70a8 8 0 0 1 8 8v24a8 8 0 0 1-8 8H44L30 62V48H12a8 8 0 0 1-8-8V16a8 8 0 0 1 8-8z', W) + t(47, 36, 20, K, '“50”') + o(98, 56, 17, '#e8b88a') + r(81, 49, 34, 10, K, 4) + o(92, 54, 2.500, W) + o(104, 54, 2.500, W),
    kelepce: () => o(36, 46, 20, 'none', `stroke="${M}" stroke-width="8"`) + o(84, 46, 20, 'none', `stroke="${M}" stroke-width="8"`) + l('M54 38h12', W, 5) + o(36, 46, 6, R) + o(84, 46, 6, B),
    komut: () => r(10, 6, 100, 24, W, 7) + t(60, 25, 16, K, 'Ne RENK?') + t(60, 66, 32, R, 'MAVİ'),
    donuk: () => `<g transform="rotate(180 60 40)">${r(26, 6, 68, 68, B, 9)}${r(34, 14, 52, 14, W, 4)}${r(34, 36, 23, 28, K, 4)}${r(63, 36, 23, 28, K, 4)}</g>` + l('M12 26q-8 14 0 28m-6-6l6 7 6-7M108 54q8-14 0-28m6 6l-6-7-6 7', Y, 4),
    kova: () => kovan(26, 34, R) + l('M40 26q26-20 52 14', R, 15) + el(92, 38, 'kay'),
    boya: () => r(4, 6, 112, 68, W, 8) + p('M4 14a8 8 0 0 1 8-8h52q-12 18 2 32t-10 36H12a8 8 0 0 1-8-8z', R) + p('M116 14a8 8 0 0 0-8-8H80q12 20-2 32t8 36h22a8 8 0 0 0 8-8z', B),
    uyku: () => kedi(48, 48, 26) + t(92, 34, 24, W, 'z') + t(104, 18, 17, W, 'z') + '',
    uyan: () => kedi(60, 48, 30, true) + l('M14 16l10 9M106 16l-10 9M60 2v9', Y, 5),
    calan: () => balik(34, 26, 15) + balik(78, 20, 12) + balik(56, 48, 14) + p('M20 60h80l-8 16H28z', '#c98a4b'),
    bulut: () => { let a = 7, s = ''; const n = () => (a = (a * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 46; i++) { const q = n() * 6.283, d = Math.sqrt(n()) * 32; s += r((56 + Math.cos(q) * d * 1.150).toFixed(1), (34 + Math.sin(q) * d).toFixed(1), 7, 7, [Y, B, '#ff8ac4', G][i % 4], 1.500); } return s + l('M10 24Q4 40 12 58m-7-5l8 7 5-9M110 24q6 16-2 34m7-5l-8 7-5-9', W, 4); },
    logo: () => ['.##.##.', '#..#..#', '#..#..#', '#..#..#', '#..#..#', '#..#..#'].map((s, y) => [...s].map((c, x) => (c === '#' ? r(25 + x * 10, 11 + y * 10, 9, 9, Y, 1.500) : '')).join('')).join(''),
    sicak: () => r(16, 32, 88, 16, D, 8) + r(16, 32, 26, 16, B, 8) + r(38, 32, 28, 16, Y, 0) + r(62, 32, 42, 16, R, 8) + `<g class="rh-vur">${p('M84 28l-9-14h18z', W)}</g>`,
    penguen: () => penguen(34, 46, 24, R) + l('M56 46h40m-10-10l12 10-12 10', Y, 6),
    dusen: () => `<ellipse cx="44" cy="58" rx="42" ry="14" fill="#dff3ff"/>` + penguen(28, 38, 17, R) + `<g transform="rotate(38 96 44)">${penguen(96, 40, 17, B)}</g>` + l('M80 72q8-6 16 0t16 0', B, 4),
    buz: () => `<ellipse cx="60" cy="42" rx="54" ry="28" fill="${B}" opacity=".35"/><ellipse cx="60" cy="42" rx="36" ry="19" fill="#dff3ff"/>` + l('M10 14l14 9m1-9l0 10-10-1M110 14l-14 9m-1-9l0 10 10-1M10 70l14-9m1 9l0-10-10 1M110 70l-14-9m-1 9l0-10 10 1', Y, 4),
    yildiz: () => o(24, 24, 12, R) + l('M40 26Q58 34 74 30', M, 3, 'stroke-dasharray="5 5"') + yildiz(94, 32, 20, Y) + el(26, 34),
    klon: () => [[18, .25], [38, .4], [58, .6]].map(([x, a]) => o(x, 58 - x * .3, 11, R, `opacity="${a}"`)).join('') + o(92, 26, 13, R) + o(88, 23, 2.500, W) + o(96, 23, 2.500, W),
    carp: () => patla(60, 40, 34, Y) + o(48, 40, 12, R) + o(72, 40, 12, R, 'opacity=".55"'),
    takvim: () => r(18, 10, 84, 64, W, 7) + r(18, 10, 84, 18, R, 7) + [0, 1, 2].map(i => r(28 + i * 24, 40, 18, 22, i ? M : G, 4)).join(''),
    donen: () => p('M18 14h34v22q-4 18-17 24-13-6-17-24zM68 14h34v22q-4 18-17 24-13-6-17-24z', B) + l('M8 70h104m-10-7l10 7-10 7', Y, 4),
    elma: () => `<g>${r(8, 20, 30, 40, G, 6)}${r(45, 20, 30, 40, Y, 6)}${r(82, 20, 30, 40, R, 6)}</g>` + t(23, 47, 18, K, 9) + t(60, 47, 18, K, 6) + t(97, 47, 18, K, 3),
  };

  // Oyunlar: [resim|yazı ×3]
  const A = {
    // futbol
    link: ['donen|İki takım döner, <b>Göster</b>’e bas', 'ikitak|İkisinde de oynamış futbolcuyu <b>yüksek sesle söyle</b>', 'puan:+1|İlk söyleyen <b>Bildim</b>’e basar, puanı alır'],
    gavel: ['kisi|Sıradaki futbolcu <b>satışa çıkar</b>', 'cekic|Sırayla <b>artır</b> ya da <b>pas</b> de', 'elma|Gizli güçler sonda açılır, <b>güçlü takım</b> kazanır'],
    cal: ['takvim|Her gün <b>3 gizli futbolcu</b> var', 'yaz|Soyadını tahmin et, <b>6 hakkın</b> var', 'elma|Yeşil harf <b>doğru yerde</b>, sarı <b>yanlış yerde</b>'],
    ask: ['ipucu|Sıran gelince <b>ipucu aç</b> ya da <b>tahmin et</b>', 'yaz|Futbolcunun <b>soyadını yaz</b>', 'puan:5|Ne kadar az ipucu, o kadar <b>çok puan</b>'],
    shield: ['bulanik|Bulanık arma <b>yavaş yavaş netleşir</b>', 'sik|Dört şıktan <b>doğru kulübü</b> seç', 'puan:+3|Erken bilen <b>çok puan</b> alır'],
    bomb: ['yaz:Ronaldo|Ekrandaki ismin <b>son harfine</b> bak', 'yaz:Osimhen|O harfle başlayan <b>futbolcu yaz</b>', 'bomba|Bomba sende patlarsa <b>can gider</b>'],
    target: ['kuluplar|Ekrana <b>5 kulüp</b> gelir', 'yaz|En çoğunda oynamış <b>tek futbolcuyu</b> yaz', 'puan:+4|Kaçında oynadıysa <b>o kadar puan</b>'],
    grid: ['ikitak|Bir kareye bas: <b>iki takımı</b> var', 'yaz|İkisinde de oynamış <b>futbolcuyu yaz</b>', 'uclu|<b>Üç kareyi</b> yan yana getiren kazanır'],
    sort: ['kisi|İsimler <b>tek tek</b> gelir', 'basamak|Her birini <b>1 ile 5 arasına</b> yerleştir', 'puan|Sıran gerçeğe ne kadar yakınsa <b>o kadar puan</b>'],
    bolt: ['soru|Soruyu oku, <b>dört şık</b> var', 'sik|Doğru şıkka <b>hızlı bas</b>', 'puan:1000|Hızlı ve doğru olan <b>çok puan</b> alır'],
    timer: ['ikitak|Ekrana <b>bir takım</b> gelir', 'yaz|Orada oynamış <b>herkesi yaz</b>', 'saat:60|60 saniyede <b>en çok yazan</b> kazanır'],
    smile: ['yuz|Emojiler <b>bir futbolcuyu</b> anlatır', 'yaz|Kim olduğunu <b>yaz</b>', 'ikisi|<b>İlk bilen</b> puanı alır'],
    scale: ['kiyas|İki futbolcu, <b>bir soru</b>', 'dokun|Doğru olana <b>bas</b>', 'puan:+50|Üst üste bilirsen <b>puan artar</b>'],
    search: ['ipucu|Futbolcunun kulüpleri <b>tek tek açılır</b>', 'yaz|Bilince adını <b>yaz</b>', 'puan:1000|<b>Erken bilen</b> çok puan alır'],
    map: ['ikitak|Bir kulübün <b>adı çıkar</b>', 'harita|Stadının yerine <b>haritada dokun</b>', 'isabet|<b>Yakın olan</b> çok puan alır'],
    // futbol dışı
    blok: ['surukle|Parçayı <b>sürükle</b>, tahtaya bırak', 'sil|Sıra dolunca <b>silinir</b>', 'moloz|Çok sıra silen rakibine <b>moloz yollar</b>'],
    kule: ['kule|Kat kayarken ekrana <b>dokun</b>, kat insin', 'kes|Taşan kısım <b>kesilir</b>, kat daralır', 'tepe|<b>Hedef kata</b> ilk çıkan kazanır'],
    kasa: ['blof|Hırsız bir kasa <b>söyler</b>: doğru ya da <b>yalan</b>', 'kasa|İkiniz de <b>gizlice</b> bir kasaya basarsınız', 'kelepce|Aynı kasaysa para <b>bekçinin</b>, değilse <b>hırsızın</b>'],
    ters: ['komut|Üstteki <b>komutu oku</b>: renk mi, yazı mı?', 'sik|Komuta uyan tuşa <b>hızlı bas</b>', 'donuk|7 doğru üst üste: rakibin ekranı <b>ters döner</b>'],
    boya: ['kova|Kendi renginden <b>başla, sürükle</b>', 'boya|Rakibin rengini de <b>boyayabilirsin</b>', 'saat:45|Süre bitince <b>çok alanı olan</b> kazanır'],
    kedi: ['uyku|Kedi uyurken <b>basılı tut</b>, balık topla', 'uyan|Kulağı oynarsa dikkat: <b>uyanmadan bırak</b>', 'calan|Bırakınca balıklar senin. <b>Hedefe ulaşan</b> kazanır'],
    aci: ['bulut|Küp yığınını <b>parmağınla çevir</b>', 'sicak|Renk ısındıkça <b>yaklaşıyorsun</b>', 'logo|Doğru açıda <b>logo belirir</b>. Çok bulan kazanır'],
    penguen: ['penguen|Kendi pengueninden <b>ok çek</b>, yönü ver', 'dusen|Hepsi <b>aynı anda</b> kayar, rakibi suya it', 'buz|Buz her tur <b>küçülür</b>. Son kalan kazanır'],
    klon: ['yildiz|Topu parmağınla götür, <b>yıldız topla</b>', 'klon|Her yıldızda <b>eski halin</b> peşine takılır', 'carp|Kendine <b>çarpma</b>! Çok yıldızı olan kazanır'],
    cakmak: ['fisilda|Biri çakmağı tutana <b>gizlice fısıldar</b>', 'cakmak|O da çakmağı <b>söze uyan kişiye</b> verir', 'tkm|Taş kağıt makası kazanırsa <b>sırrı öğrenir</b>'],
    pin: ['sokak|Bir İzmir sokağındasın, <b>etrafına bak</b>', 'harita|Nerede olduğunu <b>haritada işaretle</b>', 'isabet|<b>Yakın olan</b> çok puan alır'],
    food: ['yemek|Bir <b>yemek</b> gelir, temeli hazırdır', 'cekic|Malzemeler için <b>artır</b> ya da <b>pas</b> de', 'elma|Yakışan malzeme <b>çok puan</b> getirir'],
    mark: ['logolar|Dört logonun <b>biri gerçek</b>', 'goz|Rengine ve şekline <b>iyi bak</b>', 'dokun|Gerçeğe <b>önce dokunan</b> çok puan alır'],
    rope: ['islem|Kendi <b>işlemini çöz</b>', 'ip|Doğru cevap halatı <b>sana çeker</b>', 'kupa|Çizgiyi <b>geçiren</b> kazanır'],
    react: ['isik|<b>Yeşil</b> yanınca hemen bas', 'tuzak|Başka renkte <b>sakın basma</b>', 'puan|<b>En hızlı</b> olan puanı alır'],
    odd: ['fark|Rengi <b>farklı kareyi</b> bul', 'ikisi|Rakibinden <b>önce dokun</b>', 'goz|Kareler çoğalır, <b>fark azalır</b>'],
    four: ['dokun|Sıran gelince bir <b>sütuna dokun</b>', 'sira|Taş düşer, <b>sıra rakibe</b> geçer', 'dort|<b>Dört taşı</b> yan yana getiren kazanır'],
    cards: ['kart|<b>İki kart</b> aç', 'ayni|Aynıysa <b>senin olur</b>, bir daha oynarsın', 'kupa|<b>Çok çift</b> bulan kazanır'],
    eye: ['ortala|İşi oku: <b>ortala, doldur, durdur</b>', 'dokun|Parmağınla ayarla, <b>Tamam</b>’a bas', 'isabet|Ne kadar <b>yakınsan</b> o kadar puan'],
    pen: ['kaybol|Çizime iyi bak, <b>birazdan kaybolur</b>', 'cizim|Aklında kalanı <b>parmağınla çiz</b>', 'puan:%80|Ne kadar <b>benzerse</b> o kadar puan'],
    orbit: ['sapan|Gezegeninden <b>geri çek</b>, yön ver', 'egri|Gezegenler atışın yolunu <b>büker</b>', 'isabet|Rakibi vuran puan alır, <b>3 puan</b> kazandırır'],
    yakin: ['soru|Cevabı <b>sayı</b> olan bir soru gelir', 'gizli|Altı şıktan birine bas, <b>kimse görmez</b>', 'puan:+2|<b>Doğru bilen</b> 2, en yakın olan 1 puan alır'],
    // kızlara özel
    podyum: ['juri|Üç jürinin <b>ne istediğini oku</b>', 'elbise|Dolaptan <b>kombinini yap</b>', 'puan:27|Jüriden <b>çok puan</b> alan kazanır'],
    bilek: ['soyle:Hangisi?|Soru <b>birinizi</b> anlatır', 'ayni|3, 2, 1: <b>aynı cevaba</b> basmaya çalışın', 'boncuk|Tutturunca bilekliğe <b>boncuk</b> takılır'],
  };
  // Oda oyunlarının kimlikleri → simge adı
  const AD = { xox: 'grid', arena: 'bolt', emoji: 'smile', xy: 'scale', bul: 'search', harita: 'map', kor: 'sort', altmis: 'timer', goz: 'eye', ciz: 'pen', yorunge: 'orbit', dort: 'four', hafiza: 'cards', refleks: 'react', renk: 'odd', halat: 'rope', logo: 'mark', geo: 'pin' };
  const al = ad => A[ad] || A[AD[ad]];
  const html = ad => {
    const s = al(ad); if (!s) return '';
    return `<ol class="rh">${s.map(x => { const [im, ...y] = x.split('|'), [k, m] = im.split(':'); return `<li><svg viewBox="0 0 120 80" aria-hidden="true">${C[k](m)}</svg><span>${y.join('|')}</span></li>`; }).join('')}</ol>`;
  };
  return { html, var: ad => !!al(ad), el, A, C };
})();
if (typeof window !== 'undefined') window.Rehber = Rehber;
if (typeof module !== 'undefined') module.exports = Rehber;
