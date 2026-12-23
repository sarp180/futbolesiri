// Oyuncu çerçeveleri: her çerçeve avatarın çevresine oturan tek bir vektör çizim (SVG). Kim hangi çerçeveyi açar: firebase.js FRAMES.
// Çizim alanı −60…60; avatar yarıçapı 40, yani çerçeve avatardan her yana %25 taşar (panel.css .av.fr::before).
// Çizimler bir kez stil dosyası olarak eklenir (.av[data-ce="kimlik"]), avatar başına tekrar yazılmaz.
(function () {
  const rad = a => a * Math.PI / 180, f = n => +n.toFixed(2);
  const at = (a, r) => [f(r * Math.sin(rad(a))), f(-r * Math.cos(rad(a)))]; // 0° = üst, saat yönünde
  const put = (a, r, s, k = 1, turn = 0) => { const [x, y] = at(a, r); return `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${s}</g>`; };
  const rep = (n, s, from = 0, to = 360) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${f(from + (to - from) / (to - from === 360 ? n : n - 1) * i)})">${typeof s === 'function' ? s(i) : s}</g>`).join('');
  const arc = (r, a, b, c, w, more = '') => { const p = at(a, r), q = at(b, r); return `<path d="M${p}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${q}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${more}/>`; };
  const ci = (x, y, r, c, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" ${more}/>`;
  const p = (d, c, more = '') => `<path d="${d}" fill="${c}" ${more}/>`;
  const both = s => s + `<g transform="scale(-1 1)">${s}</g>`;
  const star = (r, c, n = 5, k = .42, more = '') => p('M' + Array.from({ length: n * 2 }, (_, i) => at(i * 180 / n, i % 2 ? r * k : r)).join('L') + 'Z', c, more);
  // metal: açık, orta, koyu tonlardan pahlı yüzey
  const metal = (id, [a, b, c], turn = 45) => `<linearGradient id="${id}" gradientTransform="rotate(${turn} .5 .5)"><stop offset="0" stop-color="${a}"/><stop offset=".3" stop-color="${b}"/><stop offset=".48" stop-color="${a}"/><stop offset=".72" stop-color="${c}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
  // halka: iç kenarda gölge, dış kenarda ışık; r2 = dış yarıçap
  const ring = (fill, r2 = 48, r1 = 39.5) => `<circle r="${(r1 + r2) / 2}" fill="none" stroke="${fill}" stroke-width="${r2 - r1}"/><circle r="${r1 + .7}" fill="none" stroke="#000" stroke-opacity=".38" stroke-width="1.4"/><circle r="${r2 - .5}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".9"/><circle r="${r2 + .4}" fill="none" stroke="#000" stroke-opacity=".35" stroke-width=".8"/>`;
  const line = (r, c, w, more = '') => `<circle r="${r}" fill="none" stroke="${c}" stroke-width="${w}" ${more}/>`;
  const GOLD = ['#fff3c0', '#eab13c', '#9a5f12'], SILVER = ['#fafcff', '#a9b6c5', '#66758a'], EDGE = 'stroke="#000" stroke-opacity=".45" stroke-width=".9" stroke-linejoin="round"';
  const shield = c => p('M-11 -10Q0 -14 11 -10V1C11 9 5 13 0 15C-5 13 -11 9 -11 1Z', c, EDGE);
  const flower = (c1, c2) => rep(5, `<ellipse cy="-4.6" rx="3.5" ry="4.8" fill="${c1}" stroke="#7a1f50" stroke-opacity=".35" stroke-width=".6"/>`) + ci(0, 0, 2.5, c2);
  // defne dalı: üstten alta uzanan sap ve üst üste binen yapraklar
  const laurel = c => both(arc(51, 50, 168, c, 1.4) + rep(10, `<g transform="translate(0 -51) rotate(-52)">${p('M0 0C-3.6 -3 -3.4 -8 0 -11.5C3.4 -8 3.6 -3 0 0Z', c, 'stroke="#5d3b0a" stroke-opacity=".55" stroke-width=".7"')}</g>`, 54, 166));
  const pin = c => p('M0 12C-5 4 -9.5 0 -9.5 -5.5A9.5 9.5 0 0 1 9.5 -5.5C9.5 0 5 4 0 12Z', c, EDGE) + ci(0, -5.5, 3.7, '#fff');
  // semt renkleri: harita iğnesi ve Semt Allahı'nın taşları
  const HUE = ['#e8483f', '#f08a24', '#2f9e5b', '#3b82d6', '#8b5cd6', '#e2517f', '#14a3a8', '#7a9a2b', '#4f66e0', '#c9862b', '#a34fb8', '#5b7480'];
  const regs = () => (typeof Geo !== 'undefined' ? Geo.REGIONS : []);

  const D = {
    // giriş ödülleri
    cam: () => line(44, '#fff', 8, 'stroke-opacity=".2"') + line(40.4, '#fff', 1, 'stroke-opacity=".7"') + line(48, '#fff', 1, 'stroke-opacity=".55"') + arc(44.2, -68, 8, '#fff', 3.2) + arc(44.2, 20, 26, '#fff', 3.2) + arc(44.2, 138, 176, '#fff', 2.4, 'stroke-opacity=".7"'),
    kurbaga: () => `<defs>${metal('m', ['#c9f7b4', '#4fb84a', '#1e6b2b'])}</defs>${ring('url(#m)')}${both(ci(17, -47, 9, '#4fb84a', EDGE) + ci(17, -47.6, 6, '#fff') + ci(17.8, -47, 3.2, '#10240f') + ci(16.4, -48.6, 1.2, '#fff'))}${put(180, 47, p('M0 0L9 -6A11 11 0 1 0 11 2Z', '#2f8f3a', EDGE) + `<g transform="translate(-2 -1) scale(.62)">${flower('#ffc2dc', '#ffd766')}</g>`)}`,
    cicek: () => `<defs>${metal('m', ['#ffe3f0', '#e98ab8', '#9d4a86'])}</defs>${ring('url(#m)', 45.5)}${[[-88, .8, 1], [-22, .72, 0], [150, .72, 1]].map(([a, k, o]) => put(a, 46, p('M0 0C4 -7 12 -8 16 -4C12 2 5 3 0 0Z', '#5fae5a', EDGE), k, o ? a - 40 : a + 10)).join('')}${put(-64, 47, flower('#f7a8cf', '#ffe08a'), .95)}${put(-42, 48, flower('#fff', '#ffcf5c'), 1.25, 20)}${put(-18, 48, flower('#d9a6f2', '#ffe08a'), .8)}${put(122, 47, flower('#d9a6f2', '#ffe08a'), .8)}${put(142, 48, flower('#f7a8cf', '#ffe08a'), 1.1, 30)}`,
    hayalet: () => `<defs>${metal('m', ['#ffffff', '#cdd8e6', '#8e9db3'])}</defs>${rep(18, ci(0, -47, 5, '#dbe4ef', 'stroke="#5f6f86" stroke-opacity=".4" stroke-width=".7"'))}${ring('url(#m)', 47)}${put(0, 48, p('M-10 11V-1C-10 -15 10 -15 10 -1V11L6.7 8L3.3 11L0 8L-3.3 11L-6.7 8Z', '#fff', EDGE) + `<ellipse cx="-3.6" cy="-2" rx="1.7" ry="2.6" fill="#26324a"/><ellipse cx="3.6" cy="-2" rx="1.7" ry="2.6" fill="#26324a"/>`)}`,
    gumus: () => `<defs>${metal('m', SILVER)}</defs>${ring('url(#m)', 49.5)}${line(44.4, '#3f4c5e', .8, 'stroke-opacity=".5"')}${rep(4, p('M0 -54L5 -44.5L0 -38L-5 -44.5Z', 'url(#m)', EDGE) + p('M0 -54L5 -44.5H0Z', '#fff', 'fill-opacity=".45"'), 0, 360)}`,
    ninja: () => `<defs>${metal('m', ['#7d8ca3', '#2b3648', '#0c1220'])}</defs>${ring('url(#m)', 49)}${line(42.6, '#e5383b', 1.8)}${rep(24, '<path d="M0 -48V-45.6" stroke="#aab6c8" stroke-opacity=".6" stroke-width="1"/>')}${[[42, 1], [222, .74]].map(([a, k]) => put(a, 47, star(14, '#dfe6ef', 4, .32, EDGE) + star(14, '#8492a8', 4, .32, 'fill-opacity=".55" transform="rotate(8) scale(.72)"') + ci(0, 0, 2.6, '#0c1220'), k, 18)).join('')}`,
    ejderha: () => `<defs>${metal('m', ['#ff9a6b', '#c62828', '#5a0f14'])}${metal('g', GOLD, 80)}</defs>${rep(9, p('M-5 -46L0 -56L5 -46Z', '#8f1a1d', EDGE), 72, 288)}${ring('url(#m)', 49)}${rep(24, p('M-5 -47.5Q0 -39 5 -47.5', 'none', 'stroke="#ffc873" stroke-opacity=".65" stroke-width="1"'))}${both(p('M10 -46C16 -57 28 -59 38 -57C31 -53 28 -46 25 -40Z', 'url(#g)', EDGE))}${put(0, 48, p('M0 -10L8 0L0 11L-8 0Z', 'url(#g)', EDGE) + p('M0 -6L5 0L0 7L-5 0Z', '#ff4d3d') + p('M0 -6L5 0H0Z', '#ffd0b0'))}`,
    kurt: () => `<defs>${metal('m', ['#eef8ff', '#7fb2d9', '#254a75'])}</defs>${both(p('M8 -44L29 -59.5L37 -31Z', '#5d86ad', EDGE) + p('M17 -45L27.5 -53L31.5 -38Z', '#d8ecfb'))}${ring('url(#m)')}${rep(20, i => p(`M-1.6 -48L0 -${i % 2 ? 43 : 41.6}L1.6 -48Z`, '#fff', 'fill-opacity=".7"'), 60, 300)}${both(p('M4 44L9.5 58L15 42Z', '#fff', EDGE))}`,
    // oyun ve galibiyet ödülleri
    mavi: () => `<defs>${metal('m', ['#8fb4f5', '#2450b8', '#0d1c4d'])}</defs>${ring('url(#m)')}${[[-70, 1.6], [-48, 1], [-30, 1.5], [88, 1.3], [112, 1], [150, 1.6], [190, 1], [214, 1.5], [250, 1.1]].map(([a, k]) => put(a, 44, star(2, '#fff', 4, .36), k)).join('')}${put(36, 48, p('M5 -10A11 11 0 1 0 9 7A9 9 0 0 1 5 -10Z', '#ffe08a', EDGE))}`,
    ates: () => `<defs><linearGradient id="a" x2="0" y1="1" y2="0"><stop offset="0" stop-color="#ffb52e"/><stop offset="1" stop-color="#e0331f"/></linearGradient>${metal('m', ['#ffd37a', '#e8541f', '#7c1710'])}</defs>${rep(12, i => p(i % 2 ? 'M-9 -42C-12 -51 -4 -52 -3 -59.5C4 -55 10 -50 9 -42Z' : 'M-8 -42C-9 -48 -3 -49 0 -54C2 -50 8 -48 8 -42Z', 'url(#a)', 'stroke="#7c1710" stroke-opacity=".5" stroke-width=".7"'))}${rep(12, i => p(i % 2 ? 'M-4 -43C-5 -48 0 -49 0 -53C4 -50 5 -47 4 -43Z' : '', '#ffe27a'))}${ring('url(#m)', 45.5)}`,
    buz: () => `<defs>${metal('m', ['#ffffff', '#9ad8f5', '#3d8fbf'])}</defs>${rep(16, i => { const h = [59, 51, 55, 50][i % 4]; return p(`M-5 -43L0 -${h}L5 -43Z`, '#d7f2ff', EDGE) + p(`M0 -${h}L5 -43H0Z`, '#6fb9de'); })}${ring('url(#m)', 46)}`,
    yildirim: () => `<defs>${metal('m', ['#5b6780', '#28324a', '#0e1424'])}</defs>${ring('url(#m)', 49)}${line(42.4, '#ffd43b', 1.6)}${line(46.8, '#ffd43b', .9, 'stroke-dasharray="3 5"')}${[[52, 1.35], [232, 1.35]].map(([a, k]) => put(a, 47, p('M4 -13L-8 2H-1L-4 13L8 -3H1Z', '#ffd43b', EDGE) + p('M4 -13L-8 2H-4L3 -8Z', '#fff7c2'), k, 12)).join('')}`,
    siber: () => `${line(44.5, '#0a1020', 10, 'stroke-opacity=".85"')}${[[-62, 28, '#22e0ef'], [40, 118, '#f45fd0'], [130, 206, '#22e0ef'], [218, 286, '#f45fd0']].map(([a, b, c]) => `<g stroke-linecap="butt">${arc(43.6, a, b, c, 5.4).replace('round', 'butt')}${arc(50.6, a + 10, b - 16, c, 1.8).replace('round', 'butt')}</g>`).join('')}${rep(36, '<path d="M0 -49.4V-47.6" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>')}${put(34, 45, '<rect x="-3" y="-8" width="6" height="16" rx="1" fill="#c8ff4d"/>', 1, 34)}${put(212, 45, '<rect x="-3" y="-8" width="6" height="16" rx="1" fill="#c8ff4d"/>', 1, 212)}`,
    sovalye: () => `<defs>${metal('m', SILVER)}</defs>${ring('url(#m)', 49.5)}${rep(11, ci(0, -44.6, 1.9, '#eef3f8', EDGE), 36, 324)}<g>${both(`<g transform="translate(0 46) rotate(58)"><rect x="-1.7" y="-25" width="3.4" height="24" fill="#e6edf5" ${EDGE}/><rect x="-5.5" y="-4" width="11" height="2.8" rx="1" fill="#c99531" ${EDGE}/></g>`)}</g>${put(180, 45, shield('#2f5fb3') + p('M-2.4 -11.5H2.4V13.5L0 14.6L-2.4 13.5ZM-10.6 -4H10.6V.8H-10.6Z', '#f4f7fb'), 1.02, 0)}`,
    kartal: () => `<defs>${metal('m', GOLD)}${metal('g', GOLD, 95)}</defs>${both([[22, 0], [11, 1], [0, 2], [-12, 3]].map(([y, i]) => p(`M43 ${y + 6}C48 ${y + 4} 55 ${y - 4} 59.5 ${y - 20 - i * 2}C52 ${y - 17} 45 ${y - 14} 43 ${y - 8}Z`, 'url(#g)', EDGE)).join(''))}${ring('url(#m)')}${put(0, 48, star(11, '#fff3c0', 5, .42, EDGE))}`,
    kopekbaligi: () => `<defs>${metal('m', ['#cdeeff', '#3c93c9', '#0f3f66'])}</defs>${put(14, 44, p('M-20 5C-10 1 -5 -8 -1 -17C8 -14 14 -5 14 5Z', '#5f7f99', EDGE) + p('M-1 -17C8 -14 14 -5 14 5H8C8 -4 4 -11 -1 -17Z', '#3d5a72'), 1, 14)}${ring('url(#m)', 49)}${rep(11, p('M-4.6 -46L0 -36.5L4.6 -46Z', '#fff', EDGE), 118, 242)}${rep(3, p('M-6 -45.5Q-3 -48.4 0 -45.5T6 -45.5', 'none', 'stroke="#fff" stroke-opacity=".75" stroke-width="1.2"'), 262, 306)}`,
    buyucu: () => `<defs>${metal('m', ['#d9c2ff', '#7d4fd0', '#33176e'])}</defs>${ring('url(#m)', 49)}${rep(16, i => (i % 2 ? '<path d="M0 -47V-42" stroke="#ffd766" stroke-width="1.3" stroke-linecap="round"/>' : ci(0, -44.5, 1.3, '#ffd766')))}${put(-28, 47, `<path d="M-11 0C-5 -4 -5 -13 5 -20C4 -12 9 -5 11 0Z" fill="#4a249c" ${EDGE}/><path d="M-10 -1.4C-3 .8 4 .8 10.4 -1.4L9 -4.6C4 -2.8 -3 -2.8 -8 -4.6Z" fill="#ffc23d"/><ellipse cy="1" rx="16" ry="3.6" fill="#5a30b8" ${EDGE}/><g transform="translate(1.5 -10)">${star(2.6, '#ffe08a')}</g>`, 1.1, -26)}${put(132, 48, star(8, '#ffe08a', 4, .3, EDGE))}${put(156, 50, star(4.4, '#fff', 4, .3))}`,
    // haftalık liderlik
    galaksi: () => `<defs>${metal('m', ['#d6a8ff', '#5a37b8', '#150f42'])}<linearGradient id="g"><stop stop-color="#ffcf8a"/><stop offset="1" stop-color="#d8572a"/></linearGradient></defs>${ring('url(#m)', 48)}${[[-80, 1.2], [-52, .8], [-12, 1.2], [8, .7], [96, 1], [124, .7], [172, 1.2], [246, .8]].map(([a, k]) => put(a, 44 + k, star(2.4, '#fff', 4, .34), k)).join('')}${line(54, '#cdb6ff', .9, 'stroke-opacity=".75" stroke-dasharray="46 5"')}${put(46, 53, `<ellipse rx="12" ry="3.4" transform="rotate(-24)" fill="none" stroke="#ffe3b0" stroke-width="1.6"/>` + ci(0, 0, 6.6, 'url(#g)', EDGE) + `<path d="M-11 4.9A12 3.4 -24 0 0 11 -4.9" fill="none" stroke="#ffe3b0" stroke-width="1.8"/>`, .92)}${put(214, 54, ci(0, 0, 4.6, '#53d1e8', EDGE) + ci(-1.4, -1.4, 1.3, '#d6f7ff'))}${put(-38, 53, star(7, '#fff', 4, .24))}`,
    ucl: () => `<defs>${metal('m', ['#7fa2ea', '#1c3f9e', '#0a1746'])}${metal('g', SILVER)}</defs>${ring('url(#m)', 51)}${line(41.2, 'url(#g)', 1.8)}${line(50.2, 'url(#g)', 1.6)}${rep(9, i => (i ? put(0, 45.8, star(4.7, '#fff')) : ''))}${put(0, 48, star(12, 'url(#g)', 5, .45, EDGE) + star(6.4, '#fff', 5, .45))}`,
    altintop: () => `<defs>${metal('m', GOLD)}${metal('g', GOLD, 100)}</defs>${laurel('url(#g)')}${ring('url(#m)', 47.5)}${put(0, 48, ci(0, 0, 11, 'url(#g)', EDGE) + star(4.4, '#7a4a0c', 5, .809) + rep(5, '<path d="M0 -4.4V-7.6M-4 -9.8L0 -7.6L4 -9.8" fill="none" stroke="#7a4a0c" stroke-width="1.2" stroke-linejoin="round"/>'))}`,
    tac: () => `<defs>${metal('m', GOLD)}${metal('g', GOLD, 85)}</defs>${ring('url(#m)', 49.5)}${rep(9, i => p('M0 -48.4L3.6 -44.5L0 -40.6L-3.6 -44.5Z', i % 2 ? '#d92f3a' : '#2f63d0', EDGE) + p('M0 -48.4L3.6 -44.5H0Z', '#fff', 'fill-opacity=".45"'), 50, 310)}${p('M-19 -39L-23 -56L-11 -48.5L0 -59L11 -48.5L23 -56L19 -39Q0 -45 -19 -39Z', 'url(#g)', EDGE)}${ci(0, -50, 2.8, '#d92f3a', EDGE)}${both(ci(12, -45.6, 2, '#2f63d0', EDGE) + ci(23, -56, 1.9, '#fff3c0', EDGE))}`,
    // oyun şampiyonları
    mezat: () => `<defs>${metal('m', ['#bdf0c4', '#2e9455', '#0f4526'])}${metal('g', GOLD, 90)}</defs>${ring('url(#m)', 48)}${line(48.6, '#ffd766', 1.4)}${line(40.8, '#ffd766', 1.2)}${put(38, 47, `<rect x="-2" y="3" width="4" height="18" rx="1.6" fill="#8a5426" ${EDGE}/><rect x="-11" y="-7" width="22" height="11" rx="2" fill="#b06f35" ${EDGE}/><rect x="-13" y="-8" width="4.6" height="13" rx="1.4" fill="url(#g)" ${EDGE}/><rect x="8.4" y="-8" width="4.6" height="13" rx="1.4" fill="url(#g)" ${EDGE}/>`, .95, 40)}${[196, 178, 160].map(a => put(a, 48, ci(0, 0, 8, 'url(#g)', EDGE) + ci(0, 0, 5.2, 'none', 'stroke="#7a4a0c" stroke-width="1"') + star(3, '#7a4a0c'))).join('')}`,
    fitil: () => `<defs>${metal('m', ['#e0b97c', '#a87439', '#5b3716'])}<radialGradient id="b" cx=".35" cy=".3"><stop stop-color="#7b8798"/><stop offset=".5" stop-color="#2b3340"/><stop offset="1" stop-color="#0c1016"/></radialGradient></defs>${ring('url(#m)', 47)}${rep(38, '<path d="M-2 -46.4L2 -40.4" stroke="#4a2b10" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/>')}${put(214, 47, ci(0, 0, 11.5, 'url(#b)', EDGE) + '<rect x="-3.6" y="-14.6" width="7.2" height="4.6" rx="1.2" fill="#5d6a7b"/>', 1, 34)}${put(40, 46, star(14, '#ff7a1f', 9, .5, EDGE) + star(9.4, '#ffd43b', 9, .5) + ci(0, 0, 3, '#fff'))}`,
    arma: () => `<defs>${metal('m', ['#b9f3e4', '#1f9e8c', '#0a4a44'])}${metal('g', GOLD, 90)}</defs>${ring('url(#m)', 48.5)}${line(44.2, '#e4fff8', .9, 'stroke-opacity=".6" stroke-dasharray="5 4"')}${put(180, 43, `<g transform="scale(1.1)">${shield('url(#g)')}</g>` + `<g transform="scale(.86)">${p('M-11 -10Q0 -14 11 -10V1C11 9 5 13 0 15C-5 13 -11 9 -11 1Z', '#f4f7fb')}${p('M-11 -10Q-7.4 -11.4 -3.7 -11.8V13.4C-7.6 11 -11 7.6 -11 1ZM3.7 -11.8Q7.4 -11.4 11 -10V1C11 7.6 7.6 11 3.7 13.4Z', '#1f6fb8')}</g>`)}${[-20, 0, 20].map(a => put(a, 48, star(a ? 6 : 8.4, 'url(#g)', 5, .44, EDGE))).join('')}`,
    'semt-allahi': () => `<defs>${metal('m', ['#ffffff', '#f3dc9a', '#b98326'])}${metal('g', GOLD, 90)}</defs>${laurel('url(#g)')}${ring('url(#m)', 48.5)}${regs().map((_, i, l) => put(38 + 284 / Math.max(1, l.length - 1) * i, 44, ci(0, 0, 2.9, HUE[i % HUE.length], EDGE) + ci(-.8, -.9, .8, '#fff'))).join('')}${p('M-17 -40L-20 -53L-9.5 -47L0 -56L9.5 -47L20 -53L17 -40Q0 -46 -17 -40Z', 'url(#g)', EDGE)}${ci(0, -47.5, 3, '#4aa3e8', EDGE)}<ellipse cy="-56" rx="17" ry="3.4" fill="none" stroke="#fff3c0" stroke-width="1.7"/>`,
  };
  // semt şampiyonları: altın halka, semtin renginde harita iğnesi, altta adı
  const semt = (r, i) => {
    const t = r.name.toLocaleUpperCase('tr'), w = Math.max(34, t.length * 5.5 + 9), h = w / 2;
    return `<defs>${metal('m', GOLD)}</defs>${ring('url(#m)', 48.5)}${line(44, '#7a4a0c', .9, 'stroke-opacity=".55" stroke-dasharray="1.5 4"')}${put(0, 46, pin(HUE[i % HUE.length]), .9)}${both(p(`M${h - 5} 45H${h + 5}L${h + 1} 51L${h + 5} 57H${h - 5}Z`, '#8d2027', EDGE))}<rect x="${-h}" y="41" width="${w}" height="13" rx="2" fill="#c8323b" ${EDGE}/><text y="50.9" text-anchor="middle" font-family="'Arial Narrow',Arial,sans-serif" font-weight="700" font-size="8.6" fill="#fff" textLength="${w - 7}" lengthAdjust="spacingAndGlyphs">${t}</text>`;
  };

  // fotoğrafsız avatarın zemini kişiye göre değişir (yazı kontrastı ≥ 4,5)
  const RENK = [['#b5463c', '#7d2a2a'], ['#a35a14', '#6d3a0c'], ['#2d7a48', '#17502f'], ['#1f7480', '#0f4a55'], ['#3565b8', '#1f3f80'], ['#6a4bb5', '#432c80'], ['#a13f7c', '#6b2553'], ['#56676e', '#354248']];
  const renk = id => { let h = 0; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h % RENK.length; };

  const url = s => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-60 -60 120 120">${s}</svg>`).replace(/'/g, '%27')}")`;
  const ids = () => Object.keys(D).concat(regs().map(r => 'semt-' + r.id));
  const svg = id => (D[id] ? D[id]() : (() => { const l = regs(), i = l.findIndex(r => 'semt-' + r.id === id); return i < 0 ? '' : semt(l[i], i); })());
  const st = document.createElement('style');
  st.textContent = ids().map(id => `.av[data-ce="${id}"]{--ce:${url(svg(id))}}`).join('\n') + RENK.map(([a, b], i) => `.av[data-r="${i}"]:not(.ph){--avbg:linear-gradient(160deg,${a},${b})}`).join('');
  document.head.append(st);
  const known = new Set(ids());

  window.Cerceve = {
    ids, svg, renk,
    // avatara fotoğrafı ve çerçeveyi giydir. photo: doğrulanmış veri adresi ya da ''; anim: ışık halkanın üstünde döner
    giy(node, { photo, frame, anim } = {}) {
      node.classList.toggle('ph', !!photo);
      if (photo) node.style.setProperty('--ph', `url("${photo}")`); else node.style.removeProperty('--ph');
      const on = known.has(frame);
      node.classList.toggle('fr', on); node.classList.toggle('anim', on && !!anim);
      if (on) node.dataset.ce = frame; else delete node.dataset.ce;
    },
  };
})();
