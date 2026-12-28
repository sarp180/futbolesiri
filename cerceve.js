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
    gumus: () => `<defs>${metal('m', SILVER)}</defs>${ring('url(#m)', 49.5)}${line(44.4, '#3f4c5e', .8, 'stroke-opacity=".5"')}${rep(4, p('M0 -54L5 -44.5L0 -38L-5 -44.5Z', 'url(#m)', EDGE) + p('M0 -54L5 -44.5H0Z', '#fff', 'fill-opacity=".45"'), 0, 360)}`,
    ninja: () => `<defs>${metal('m', ['#7d8ca3', '#2b3648', '#0c1220'])}</defs>${ring('url(#m)', 49)}${line(42.6, '#e5383b', 1.8)}${rep(24, '<path d="M0 -48V-45.6" stroke="#aab6c8" stroke-opacity=".6" stroke-width="1"/>')}${[[42, 1], [222, .74]].map(([a, k]) => put(a, 47, star(14, '#dfe6ef', 4, .32, EDGE) + star(14, '#8492a8', 4, .32, 'fill-opacity=".55" transform="rotate(8) scale(.72)"') + ci(0, 0, 2.6, '#0c1220'), k, 18)).join('')}`,
    ejderha: () => `<defs>${metal('m', ['#ff9a6b', '#c62828', '#5a0f14'])}${metal('g', GOLD, 80)}</defs>${rep(9, p('M-5 -46L0 -56L5 -46Z', '#8f1a1d', EDGE), 72, 288)}${ring('url(#m)', 49)}${rep(24, p('M-5 -47.5Q0 -39 5 -47.5', 'none', 'stroke="#ffc873" stroke-opacity=".65" stroke-width="1"'))}${both(p('M10 -46C16 -57 28 -59 38 -57C31 -53 28 -46 25 -40Z', 'url(#g)', EDGE))}${put(0, 48, p('M0 -10L8 0L0 11L-8 0Z', 'url(#g)', EDGE) + p('M0 -6L5 0L0 7L-5 0Z', '#ff4d3d') + p('M0 -6L5 0H0Z', '#ffd0b0'))}`,
    kurt: () => `<defs>${metal('m', ['#eef8ff', '#7fb2d9', '#254a75'])}</defs>${both(p('M8 -44L29 -59.5L37 -31Z', '#5d86ad', EDGE) + p('M17 -45L27.5 -53L31.5 -38Z', '#d8ecfb'))}${ring('url(#m)')}${rep(20, i => p(`M-1.6 -48L0 -${i % 2 ? 43 : 41.6}L1.6 -48Z`, '#fff', 'fill-opacity=".7"'), 60, 300)}${both(p('M4 44L9.5 58L15 42Z', '#fff', EDGE))}`,
    // oyun ve galibiyet ödülleri
    mavi: () => `<defs>${metal('m', ['#8fb4f5', '#2450b8', '#0d1c4d'])}</defs>${ring('url(#m)')}${[[-70, 1.6], [-48, 1], [-30, 1.5], [88, 1.3], [112, 1], [150, 1.6], [190, 1], [214, 1.5], [250, 1.1]].map(([a, k]) => put(a, 44, star(2, '#fff', 4, .36), k)).join('')}${put(36, 48, p('M5 -10A11 11 0 1 0 9 7A9 9 0 0 1 5 -10Z', '#ffe08a', EDGE))}`,
    buz: () => `<defs>${metal('m', ['#ffffff', '#9ad8f5', '#3d8fbf'])}</defs>${rep(16, i => { const h = [59, 51, 55, 50][i % 4]; return p(`M-5 -43L0 -${h}L5 -43Z`, '#d7f2ff', EDGE) + p(`M0 -${h}L5 -43H0Z`, '#6fb9de'); })}${ring('url(#m)', 46)}`,
    sovalye: () => `<defs>${metal('m', SILVER)}</defs>${ring('url(#m)', 49.5)}${rep(11, ci(0, -44.6, 1.9, '#eef3f8', EDGE), 36, 324)}<g>${both(`<g transform="translate(0 46) rotate(58)"><rect x="-1.7" y="-25" width="3.4" height="24" fill="#e6edf5" ${EDGE}/><rect x="-5.5" y="-4" width="11" height="2.8" rx="1" fill="#c99531" ${EDGE}/></g>`)}</g>${put(180, 45, shield('#2f5fb3') + p('M-2.4 -11.5H2.4V13.5L0 14.6L-2.4 13.5ZM-10.6 -4H10.6V.8H-10.6Z', '#f4f7fb'), 1.02, 0)}`,
    kartal: () => `<defs>${metal('m', GOLD)}${metal('g', GOLD, 95)}</defs>${both([[22, 0], [11, 1], [0, 2], [-12, 3]].map(([y, i]) => p(`M43 ${y + 6}C48 ${y + 4} 55 ${y - 4} 59.5 ${y - 20 - i * 2}C52 ${y - 17} 45 ${y - 14} 43 ${y - 8}Z`, 'url(#g)', EDGE)).join(''))}${ring('url(#m)')}${put(0, 48, star(11, '#fff3c0', 5, .42, EDGE))}`,
    kopekbaligi: () => `<defs>${metal('m', ['#cdeeff', '#3c93c9', '#0f3f66'])}</defs>${put(14, 44, p('M-20 5C-10 1 -5 -8 -1 -17C8 -14 14 -5 14 5Z', '#5f7f99', EDGE) + p('M-1 -17C8 -14 14 -5 14 5H8C8 -4 4 -11 -1 -17Z', '#3d5a72'), 1, 14)}${ring('url(#m)', 49)}${rep(11, p('M-4.6 -46L0 -36.5L4.6 -46Z', '#fff', EDGE), 118, 242)}${rep(3, p('M-6 -45.5Q-3 -48.4 0 -45.5T6 -45.5', 'none', 'stroke="#fff" stroke-opacity=".75" stroke-width="1.2"'), 262, 306)}`,
    buyucu: () => `<defs>${metal('m', ['#d9c2ff', '#7d4fd0', '#33176e'])}</defs>${ring('url(#m)', 49)}${rep(16, i => (i % 2 ? '<path d="M0 -47V-42" stroke="#ffd766" stroke-width="1.3" stroke-linecap="round"/>' : ci(0, -44.5, 1.3, '#ffd766')))}${put(-28, 47, `<path d="M-11 0C-5 -4 -5 -13 5 -20C4 -12 9 -5 11 0Z" fill="#4a249c" ${EDGE}/><path d="M-10 -1.4C-3 .8 4 .8 10.4 -1.4L9 -4.6C4 -2.8 -3 -2.8 -8 -4.6Z" fill="#ffd23f"/><ellipse cy="1" rx="16" ry="3.6" fill="#5a30b8" ${EDGE}/><g transform="translate(1.5 -10)">${star(2.6, '#ffe08a')}</g>`, 1.1, -26)}${put(132, 48, star(8, '#ffe08a', 4, .3, EDGE))}${put(156, 50, star(4.4, '#fff', 4, .3))}`,
    // haftalık liderlik
    altintop: () => `<defs>${metal('m', GOLD)}${metal('g', GOLD, 100)}</defs>${laurel('url(#g)')}${ring('url(#m)', 47.5)}${put(0, 48, ci(0, 0, 11, 'url(#g)', EDGE) + star(4.4, '#7a4a0c', 5, .809) + rep(5, '<path d="M0 -4.4V-7.6M-4 -9.8L0 -7.6L4 -9.8" fill="none" stroke="#7a4a0c" stroke-width="1.2" stroke-linejoin="round"/>'))}`,
    tac: () => `<defs>${metal('m', GOLD)}${metal('g', GOLD, 85)}</defs>${ring('url(#m)', 49.5)}${rep(9, i => p('M0 -48.4L3.6 -44.5L0 -40.6L-3.6 -44.5Z', i % 2 ? '#d92f3a' : '#2f63d0', EDGE) + p('M0 -48.4L3.6 -44.5H0Z', '#fff', 'fill-opacity=".45"'), 50, 310)}${p('M-19 -39L-23 -56L-11 -48.5L0 -59L11 -48.5L23 -56L19 -39Q0 -45 -19 -39Z', 'url(#g)', EDGE)}${ci(0, -50, 2.8, '#d92f3a', EDGE)}${both(ci(12, -45.6, 2, '#2f63d0', EDGE) + ci(23, -56, 1.9, '#fff3c0', EDGE))}`,
    // oyun şampiyonları
    mezat: () => `<defs>${metal('m', ['#bdf0c4', '#2e9455', '#0f4526'])}${metal('g', GOLD, 90)}</defs>${ring('url(#m)', 48)}${line(48.6, '#ffd766', 1.4)}${line(40.8, '#ffd766', 1.2)}${put(38, 47, `<rect x="-2" y="3" width="4" height="18" rx="1.6" fill="#8a5426" ${EDGE}/><rect x="-11" y="-7" width="22" height="11" rx="2" fill="#b06f35" ${EDGE}/><rect x="-13" y="-8" width="4.6" height="13" rx="1.4" fill="url(#g)" ${EDGE}/><rect x="8.4" y="-8" width="4.6" height="13" rx="1.4" fill="url(#g)" ${EDGE}/>`, .95, 40)}${[196, 178, 160].map(a => put(a, 48, ci(0, 0, 8, 'url(#g)', EDGE) + ci(0, 0, 5.2, 'none', 'stroke="#7a4a0c" stroke-width="1"') + star(3, '#7a4a0c'))).join('')}`,
    fitil: () => `<defs>${metal('m', ['#e0b97c', '#a87439', '#5b3716'])}<radialGradient id="b" cx=".35" cy=".3"><stop stop-color="#7b8798"/><stop offset=".5" stop-color="#2b3340"/><stop offset="1" stop-color="#0c1016"/></radialGradient></defs>${ring('url(#m)', 47)}${rep(38, '<path d="M-2 -46.4L2 -40.4" stroke="#4a2b10" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/>')}${put(214, 47, ci(0, 0, 11.5, 'url(#b)', EDGE) + '<rect x="-3.6" y="-14.6" width="7.2" height="4.6" rx="1.2" fill="#5d6a7b"/>', 1, 34)}${put(40, 46, star(14, '#ff7a1f', 9, .5, EDGE) + star(9.4, '#ffd43b', 9, .5) + ci(0, 0, 3, '#fff'))}`,
    arma: () => `<defs>${metal('m', ['#b9f3e4', '#1f9e8c', '#0a4a44'])}${metal('g', GOLD, 90)}</defs>${ring('url(#m)', 48.5)}${line(44.2, '#e4fff8', .9, 'stroke-opacity=".6" stroke-dasharray="5 4"')}${put(180, 43, `<g transform="scale(1.1)">${shield('url(#g)')}</g>` + `<g transform="scale(.86)">${p('M-11 -10Q0 -14 11 -10V1C11 9 5 13 0 15C-5 13 -11 9 -11 1Z', '#f4f7fb')}${p('M-11 -10Q-7.4 -11.4 -3.7 -11.8V13.4C-7.6 11 -11 7.6 -11 1ZM3.7 -11.8Q7.4 -11.4 11 -10V1C11 7.6 7.6 11 3.7 13.4Z', '#1f6fb8')}</g>`)}${[-20, 0, 20].map(a => put(a, 48, star(a ? 6 : 8.4, 'url(#g)', 5, .44, EDGE))).join('')}`,
    'semt-allahi': () => `<defs>${metal('m', ['#ffffff', '#f3dc9a', '#b98326'])}${metal('g', GOLD, 90)}</defs>${laurel('url(#g)')}${ring('url(#m)', 48.5)}${regs().map((_, i, l) => put(38 + 284 / Math.max(1, l.length - 1) * i, 44, ci(0, 0, 2.9, HUE[i % HUE.length], EDGE) + ci(-.8, -.9, .8, '#fff'))).join('')}${p('M-17 -40L-20 -53L-9.5 -47L0 -56L9.5 -47L20 -53L17 -40Q0 -46 -17 -40Z', 'url(#g)', EDGE)}${ci(0, -47.5, 3, '#4aa3e8', EDGE)}<ellipse cy="-56" rx="17" ry="3.4" fill="none" stroke="#fff3c0" stroke-width="1.7"/>`,
  };
  /* ---------------- hareketli çerçeveler: üst üste binen katmanlar ----------------
     Her katman [çizim, hareket, ek stil]; hareketler panel.css'te (ce-*), sadece transform/opacity oynar, yani tahtada da akıcı.
     Katmanların toplamı aynı zamanda duran resimdir (svg()). Bir çerçevedeki katmanların gradyan kimlikleri farklı olmalı. */
  const rs = i => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); }; // sabit "rastgele": çizim her açılışta aynı
  const BUGU = (id, s) => `<filter id="${id}" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="${s}"/></filter>`;
  const isik = (id, s, b) => `<g filter="url(#${id})">${s}</g>${b === false ? '' : s}`; // çizimin altına kendi bulanığı: parlama
  const kuyruk = (r, a, boy, c, w) => Array.from({ length: 14 }, (_, j) => arc(r, a - boy + boy * j / 14, a - boy + boy * (j + 1) / 14 + .5, c, f(w * (.12 + .88 * j / 13)), `stroke-opacity="${f((j + 1) / 14)}"`)).join('');
  const poli = (pts, c, more = '') => p('M' + pts.map(q => q.map(f).join(' ')).join('L') + 'Z', c, more);
  // çember boyunca kalınlığı değişen gövde: a0→a1 açıları, r(t) yarıçap, w(t) kalınlık (t: 0–1)
  const govde = (a0, a1, r, w, c, more = '', n = 44) => { const d = [], i = []; for (let j = 0; j <= n; j++) { const t = j / n, a = a0 + (a1 - a0) * t; d.push(at(a, r(t) + w(t) / 2)); i.unshift(at(a, r(t) - w(t) / 2)); } return poli(d.concat(i), c, more); };
  const cark = (r1, r2, n, c, more = '') => { const q = [], k = 360 / n; for (let i = 0; i < n; i++) q.push(at(i * k - k * .3, r1), at(i * k - k * .19, r2), at(i * k + k * .19, r2), at(i * k + k * .3, r1)); return p('M' + q.map(v => v.map(f).join(' ')).join('L') + 'Z' + (r1 > 41 ? 'M0 -41.5A41.5 41.5 0 1 0 .01 -41.5Z' : ''), c, 'fill-rule="evenodd" ' + more); };
  const alev = (a, k, c, r = 43) => `<g transform="rotate(${f(a)}) translate(0 ${-r}) scale(${k})">${p('M-6.5 2C-9.5 -5 -3.5 -7 -3 -15.5C2.5 -11 8.5 -5 6 2Z', c)}</g>`;
  const simsek = (a, k, c = '#fff') => {
    const boy = 58 * k, q = Array.from({ length: 9 }, (_, i) => [a + boy * i / 8 + (i % 2 ? 2.5 : -2.5), 50.5 + (i % 2 ? 4.6 : -4.2) + (rs(a + i) - .5) * 3]), kol = (i, u, v) => [at(...q[i]), at(q[i][0] + u * .55, q[i][1] + 1.5), at(q[i][0] + u * .5, q[i][1] + 5), at(q[i][0] + u, Math.min(59, q[i][1] + v))];
    const yol = (n, w) => `<path d="M${n.map(v => v.join(' ')).join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="miter" stroke-linecap="round"/>`;
    return yol(q.slice(0, 6).map(v => at(...v)), 2.3) + yol(q.slice(5).map(v => at(...v)), 1.3) + yol(kol(3, 13, 6), 1) + yol(kol(5, -12, 7), .9);
  };

  const K = {
    // üst üste giriş ödülleri: gün arttıkça büyür
    kivilcim: () => [
      [`<defs>${metal('a', ['#7d8194', '#2c2e3c', '#0c0d14'])}${BUGU('ab', 1.6)}</defs>${ring('url(#a)', 49)}${isik('ab', rep(13, i => { const q = rs(i) * 4; return `<path d="M-2 -41.5L${f(1 + q * .4)} -43.6L-1.2 -45.4L${f(2.2 - q * .3)} -47.6" fill="none" stroke="#ff7a1c" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`; }))}`, ''],
      [`<defs>${BUGU('b', 2.2)}</defs>${rep(3, isik('b', kuyruk(49, 0, 78, '#ff8a1e', 5.5) + kuyruk(49, 0, 46, '#ffe27a', 3)) + ci(0, -49, 3.6, '#fff8dc'))}`, 'don 2.6s linear infinite'],
      [`<defs>${BUGU('c', 1)}</defs>${isik('c', rep(16, i => ci(f(rs(i) * 3), -52 - rs(i + 40) * 6.5, f(.7 + rs(i + 9) * 1.3), i % 3 ? '#ffb03a' : '#fff1b0')))}`, 'don 6s linear infinite reverse,titre .9s ease-in-out infinite alternate'],
    ],
    neon: () => [
      [`${line(45.5, '#160b2e', 12)}${line(51.3, '#4a2a8a', 1)}${line(39.8, '#4a2a8a', 1)}${rep(8, `<rect x="-1.6" y="-51.5" width="3.2" height="12" rx="1" fill="#3a2170"/>`)}`, ''],
      [`<defs>${BUGU('a', 2.4)}</defs>${isik('a', rep(4, arc(48.3, 6, 84, '#ff3d9a', 2.6)))}${rep(4, arc(48.3, 6, 84, '#ffd0e6', 1))}`, 'neon 3.4s linear infinite'],
      [`<defs>${BUGU('b', 2.2)}</defs>${isik('b', rep(4, arc(42.7, -39, 39, '#19d9ff', 2.4)))}${rep(4, arc(42.7, -39, 39, '#d6fbff', .9))}`, 'neon 2.7s linear -1.3s infinite'],
      [`<defs>${BUGU('c', 1.4)}</defs>${isik('c', rep(12, ci(0, -55.5, 2, '#ffe14d')))}`, 'yanson 1s steps(1) infinite'],
      [`<defs>${BUGU('d', 1.4)}</defs>${isik('d', rep(12, ci(0, -55.5, 2, '#ffe14d'), 15, 375))}`, 'yanson 1s steps(1) -.5s infinite'],
    ],
    firtina: () => [
      [`<defs>${metal('a', ['#8fa3cf', '#2d3c6b', '#0b1130'])}</defs>${rep(15, i => ci(0, -48 - rs(i) * 2, f(5 + rs(i + 5) * 3.4), i % 2 ? '#3a4a7e' : '#536499', 'stroke="#121a3e" stroke-opacity=".5" stroke-width=".8"'))}${ring('url(#a)', 47)}`, ''],
      [rep(5, i => kuyruk(50 + (i % 2) * 5, 0, 44, '#d3e2ff', 1.7)), 'don 3.6s linear infinite'],
      [`<defs>${BUGU('b', 2)}</defs>${isik('b', simsek(20, 1, '#8fd4ff') + simsek(142, 1, '#8fd4ff') + simsek(262, 1, '#8fd4ff'))}${simsek(20, 1) + simsek(142, 1) + simsek(262, 1)}`, 'cak 1.9s linear infinite'],
      [`<defs>${BUGU('c', 2)}</defs>${isik('c', simsek(76, 1, '#c9a6ff') + simsek(206, 1, '#c9a6ff') + simsek(322, 1, '#c9a6ff'))}${simsek(76, 1) + simsek(206, 1) + simsek(322, 1)}`, 'cak 2.3s linear -.8s infinite'],
      [`<defs>${BUGU('d', 1.6)}</defs>${isik('d', line(41.3, '#7fd0ff', 2.2))}`, 'cak 1.9s linear infinite'],
    ],
    lav: () => [
      [`<defs><linearGradient id="a" x2="0" y1="1" y2="0"><stop stop-color="#ff3b0a"/><stop offset="1" stop-color="#ffb12e"/></linearGradient>${BUGU('ab', 1.4)}</defs>${isik('ab', rep(14, i => alev(0, f(.86 + rs(i) * .34), 'url(#a)')))}`, 'alev .62s ease-in-out infinite alternate'],
      [`<defs><linearGradient id="b" x2="0" y1="1" y2="0"><stop stop-color="#ff8a14"/><stop offset="1" stop-color="#fff0a0"/></linearGradient></defs>${rep(14, i => alev(0, f(.5 + rs(i + 30) * .3), 'url(#b)'), 13, 373)}`, 'alev .47s ease-in-out -.2s infinite alternate-reverse'],
      [`<defs>${BUGU('c', 2.2)}</defs>${line(44, '#ff4d0c', 9)}${isik('c', line(44, '#ffc13a', 4))}`, 'nabiz 1.6s ease-in-out infinite alternate'],
      [rep(15, i => { const a = 9 + rs(i) * 2.4, u = -47.6 - rs(i + 3) * 1.8, d = -40.2 + rs(i + 7); return poli([[-a * .42, u + 1.5], [-a * .1, u], [a * .44, u + 1], [a * .5, -44], [a * .3, d], [-a * .22, d + .6], [-a * .5, -43]].map(([x, y]) => [x * 1.5, y]), i % 2 ? '#2a1713' : '#3b221b', 'stroke="#120806" stroke-width=".9" stroke-linejoin="round"') + `<path d="M${f(-a * .4)} ${f(u + 2.2)}L${f(a * .4)} ${f(u + 1.8)}" stroke="#8a5546" stroke-width="1" stroke-linecap="round"/>`; }), ''],
    ],
    karadelik: () => [
      [`<defs>${BUGU('a', 3)}</defs>${isik('a', rep(3, govde(0, 150, t => 43 + 15 * t, t => 11 * (1 - t) + .3, '#7b2ff2')), false)}${rep(3, govde(0, 142, t => 43 + 14 * t, t => 7 * (1 - t) + .3, '#c45bff'))}`, 'don 5s linear infinite'],
      [`<defs>${BUGU('b', 1.5)}</defs>${isik('b', rep(3, govde(60, 178, t => 42.5 + 12 * t, t => 5 * (1 - t) + .2, '#ff8a3c')))}${rep(3, govde(60, 150, t => 42.3 + 9 * t, t => 2.2 * (1 - t) + .2, '#ffe3b0'))}`, 'don 2.8s linear infinite'],
      [rep(26, i => ci(0, -46 - rs(i) * 13, f(.5 + rs(i + 60) * 1.1), i % 4 ? '#ffffff' : '#9fe8ff', `opacity="${f(.5 + rs(i + 13) * .5)}"`)), 'don 14s linear infinite reverse'],
      [`<defs>${BUGU('c', 1.2)}</defs>${line(39.8, '#05020d', 3)}${isik('c', line(41.6, '#ffd9a0', 1.7))}`, 'nabiz 1.4s ease-in-out infinite alternate'],
    ],
    anka: () => {
      const tuy = [0, 1, 2, 3, 4, 5, 6].map(i => { const b = 166 - i * 17, c = ['#8f0f1c', '#b81a1a', '#dc3512', '#f05a10', '#fb8414', '#ffab22', '#ffd447'][i]; return p(`M${at(b, 43)}Q${at(b - 6, 57)} ${at(b - 37 - i, 59.5)}Q${at(b - 22, 52)} ${at(b - 21, 43)}Z`, c, 'stroke="#5e0a0a" stroke-opacity=".45" stroke-width=".8" stroke-linejoin="round"') + `<path d="M${at(b - 7, 47)}Q${at(b - 13, 54)} ${at(b - 32 - i, 57.5)}" fill="none" stroke="#fff3b8" stroke-opacity=".75" stroke-width=".9" stroke-linecap="round"/>`; }).join('');
      return [
        [`<defs><linearGradient id="a" x2="0" y1="1" y2="0"><stop stop-color="#ff5a0f"/><stop offset="1" stop-color="#ffd84a"/></linearGradient>${BUGU('ab', 2.4)}</defs>${isik('ab', [-46, -30, -15, 0, 15, 30, 46].map((a, i) => alev(180 + a, [.55, .75, .95, 1.1, .95, .75, .55][i], 'url(#a)', 44)).join(''))}`, 'alev .55s ease-in-out infinite alternate'],
        [tuy, 'kanat 1.5s ease-in-out infinite alternate', 'transform-origin:78% 82%'],
        [`<g transform="scale(-1 1)">${tuy}</g>`, 'kanat2 1.5s ease-in-out infinite alternate', 'transform-origin:22% 82%'],
        [`<defs>${metal('b', ['#fff6c9', '#f5a623', '#a83a0a'])}</defs>${ring('url(#b)', 47)}${line(43.4, '#8f1a0a', .8, 'stroke-opacity=".6"')}${[-34, -17, 0, 17, 34].map((a, i) => put(a, 45, p('M0 3C-4.5 -2 -3.5 -8 0 -13.5C3.5 -8 4.5 -2 0 3Z', ['#e8421a', '#fb8414', '#ffd447', '#fb8414', '#e8421a'][i], EDGE), [.7, .88, 1.05, .88, .7][i], a)).join('')}${put(0, 45.5, ci(0, 0, 4.6, '#e3182d', EDGE) + ci(-1.3, -1.5, 1.3, '#fff', 'fill-opacity=".9"'))}`, ''],
        [`<defs>${BUGU('c', .9)}</defs>${isik('c', rep(12, i => ci(0, -51 - rs(i) * 7, f(.6 + rs(i + 20) * 1.1), '#ffe58a')))}`, 'don 9s linear infinite,titre .8s ease-in-out infinite alternate'],
      ];
    },
    kraken: () => {
      const kol = (a, yon) => { const s = govde(0, 62, t => 45 + 10.5 * Math.sin(t * 2.7), t => 9.5 * (1 - t) ** .8 + 1, '#7a2fb5', 'stroke="#2d0a52" stroke-width="1.1" stroke-linejoin="round"') + govde(4, 56, t => 43.6 + 10.4 * Math.sin(t * 2.7), t => 3 * (1 - t) + .2, '#d58cf0') + [6, 14, 22, 30, 38].map((k, i) => ci(...at(k, 43.8 + 10.3 * Math.sin(k / 62 * 2.7)), f(1.5 - i * .2), '#ffe1fb', 'stroke="#7a2fb5" stroke-width=".5"')).join(''); return `<g transform="rotate(${a}) scale(${yon} 1)">${s}</g>`; };
      return [
        [kol(28, 1) + kol(-28, -1) + kol(150, 1), 'salin 2.2s ease-in-out infinite alternate'],
        [`<defs>${metal('a', ['#8ef0e2', '#12808c', '#07323f'])}</defs>${ring('url(#a)', 48.5)}${rep(22, ci(0, -44, 1.5, '#063a45', 'stroke="#8ef0e2" stroke-opacity=".5" stroke-width=".6"'))}`, ''],
        [kol(86, 1) + kol(-86, -1) + kol(-150, -1), 'salin 1.9s ease-in-out -.7s infinite alternate-reverse'],
        [put(0, 46.5, `<ellipse rx="13" ry="9.5" fill="#5b1c92" ${EDGE}/><ellipse rx="10" ry="6.8" fill="#ffdf3d"/><ellipse rx="2.3" ry="6.4" fill="#180726"/>${ci(-3.6, -2.6, 1.5, '#fff')}`), 'kirp 3.6s linear infinite', 'transform-origin:50% 11.2%'],
        [rep(11, i => ci(0, -51 - rs(i) * 7, f(.9 + rs(i + 4) * 1.6), 'none', 'stroke="#c8fff7" stroke-width=".9"')), 'don 11s linear infinite reverse'],
      ];
    },
    zaman: () => {
      const dis = (r, n, id) => `${cark(r - 2.2, r + 1.3, n, `url(#${id})`, EDGE)}${ci(0, 0, r - 4.4, '#3c2308')}${ci(0, 0, r - 5.8, `url(#${id})`)}${ci(0, 0, 1.8, '#2a1604')}`;
      return [
        [`<defs>${metal('a', ['#ffe9ae', '#c98522', '#5f3408'])}</defs>${cark(50, 55.5, 30, 'url(#a)', EDGE)}${line(45, '#2a1604', 6)}`, 'don 18s linear infinite'],
        [`<defs>${metal('b', ['#e8edf2', '#8e9aa8', '#3f4a58'])}</defs>${cark(45, 48.5, 48, 'url(#b)', 'stroke="#1d2530" stroke-opacity=".5" stroke-width=".6"')}${line(41.5, '#20140a', 2)}`, 'don 12s linear infinite reverse'],
        [`<defs>${metal('c', ['#ffd9a8', '#b8662a', '#5a2a0c'])}</defs>${ring('url(#c)', 43.5)}${rep(12, i => `<path d="M0 -43V-40.5" stroke="#2a1604" stroke-width="${i % 3 ? 1 : 2}"/>`)}`, ''],
        [`<g transform="translate(37 -34)"><defs>${metal('d', ['#fff0c0', '#dba02e', '#7a450d'])}</defs>${dis(12.5, 10, 'd')}</g>`, 'don 5s linear infinite', 'transform-origin:80.83% 21.67%'],
        [`<g transform="translate(-38 33)"><defs>${metal('e', ['#ffe0c4', '#c77a3c', '#6b3412'])}</defs>${dis(14, 12, 'e')}</g>`, 'don 6s linear infinite reverse', 'transform-origin:18.33% 77.5%'],
        [`<defs>${BUGU('g', 1.2)}</defs>${isik('g', `<path d="M0 -41V-58" stroke="#38e8ff" stroke-width="2.2" stroke-linecap="round"/>` + ci(0, -58, 1.9, '#c9fbff'))}`, 'don 6s steps(12) infinite'],
      ];
    },
    sonsuz: () => {
      const r = t => 46.5 + Math.sin(t * 25) * 1.1, w = t => 1 + 10.5 * Math.min(1, t * 1.5) ** .8;
      const pul = Array.from({ length: 34 }, (_, i) => { const t = .1 + i / 34 * .88, a = -150 + 300 * t; return put(a, r(t) + w(t) * .16, `<path d="M-2.5 ${f(-w(t) * .28)}Q2.2 0 -2.5 ${f(w(t) * .28)}" fill="none" stroke="#ffe48a" stroke-opacity=".85" stroke-width=".9"/>`, 1, a); }).join('');
      const diken = Array.from({ length: 21 }, (_, i) => { const t = .12 + i / 21 * .84, a = -150 + 300 * t, k = w(t) / 11.5; return put(a, r(t) + w(t) / 2 - .6, p('M-3.6 1L-4.5 -6.5L3.2 1Z', '#ffb21f', EDGE), f(k), a); }).join('');
      const kafa = `${p('M-6 -5C-11 -13 -18 -14 -24 -11C-17 -10 -13 -6 -10 -1Z', '#ffe9a8', EDGE)}${p('M-1 -7C-4 -14 -10 -17 -16 -16.5C-10 -14 -7 -10 -5 -5Z', '#ffd45c', EDGE)}${p('M-11 -6C-5 -10 4 -9.5 10 -6C16 -6 20.5 -3.5 21 -.5L13 1L19.5 3.8C14 7.5 6 7.5 -2 7C-8 6.5 -12 3 -11 -6Z', '#d3152a', EDGE)}${p('M9 1.2L11 4L12.7 .8L14.7 3.6L16.2 .6Z', '#fff')}${p('M0 -6.4L9 -3.4L1 -1Z', '#2a0508')}${ci(4, -3.7, 1.9, '#ffe14d')}${ci(4.6, -3.7, .8, '#2a0508')}${ci(17.5, -3, .8, '#2a0508')}<path d="M16 -5C22 -10 25 -8 27 -12M14 5C20 9 22 8 26 11" fill="none" stroke="#ffd45c" stroke-width="1.2" stroke-linecap="round"/>`;
      return [
        [`<defs>${metal('a', GOLD)}${BUGU('ab', 2)}</defs>${isik('ab', line(41, '#ff9d1e', 2.5))}${line(41, 'url(#a)', 3)}`, 'nabiz 1.5s ease-in-out infinite alternate'],
        [`<defs>${BUGU('b', 1.8)}</defs>${isik('b', govde(172, 214, t => 46.5 + 2.5 * Math.sin(t * 9), t => 3 + 9 * Math.sin(Math.min(1, t * 1.1) * 2.9), '#ff7a14'))}${govde(174, 204, t => 46.5, t => 1 + 4.5 * Math.sin(t * 3), '#fff0a0')}`, 'don 6.5s linear infinite,titre .22s ease-in-out infinite alternate'],
        [`<defs><linearGradient id="c" x2="1" y2="1"><stop stop-color="#ff5a3c"/><stop offset=".5" stop-color="#d3152a"/><stop offset="1" stop-color="#7d0815"/></linearGradient></defs>${diken}${govde(-150, 152, r, w, 'url(#c)', 'stroke="#3d0208" stroke-width="1.1" stroke-linejoin="round"', 90)}${govde(-120, 150, t => r(.1 + t * .9) - w(.1 + t * .9) * .34, t => w(.1 + t * .9) * .24, '#ffcf6b', '', 80)}${pul}${put(158, 46.5, kafa, 1.05, 158)}`, 'don 6.5s linear infinite'],
      ];
    },
    holo: () => [
      ['', 'don 4s linear infinite', 'inset:8.5%;border-radius:50%;background:conic-gradient(#ff5fa2,#ffd23f,#4dffb0,#3fc6ff,#a66bff,#ff5fa2);-webkit-mask:radial-gradient(closest-side,transparent 78.5%,#000 80%);mask:radial-gradient(closest-side,transparent 78.5%,#000 80%)'],
      [`${line(48.8, '#fff', 1.2, 'stroke-opacity=".85"')}${line(40.3, '#fff', 1.2, 'stroke-opacity=".85"')}${rep(24, '<path d="M-3 -40.5L3 -48.5" stroke="#fff" stroke-opacity=".3" stroke-width="1.4"/>')}`, ''],
      [`<defs>${BUGU('b', 1.2)}</defs>${isik('b', [[-52, 1.5], [38, 1.1], [118, 1.4], [205, 1]].map(([a, k]) => put(a, 47.5, star(5.5, '#fff', 4, .22), k)).join(''))}`, 'isilti 1.7s ease-in-out infinite alternate'],
      [`<defs>${BUGU('c', 1.2)}</defs>${isik('c', [[-10, 1.2], [78, 1.5], [162, 1], [255, 1.3]].map(([a, k]) => put(a, 47.5, star(5.5, '#fff', 4, .22), k)).join(''))}`, 'isilti 1.7s ease-in-out -.9s infinite alternate-reverse'],
    ],
    // ---- ikinci takım ----
    atesbocegi: () => [
      [`<defs>${metal('m', ['#4f7a4a', '#1d3a2a', '#0a1a14'])}</defs>${rep(22, i => p(`M-4 -46C-3 -${f(51 + rs(i) * 6)} 1 -${f(53 + rs(i) * 6)} ${f(rs(i + 3) * 6 - 3)} -${f(54 + rs(i) * 5)}C2 -51 4 -49 4 -46Z`, i % 2 ? '#1f4a30' : '#2f6a3c'))}${ring('url(#m)', 47)}`, ''],
      ...[0, 1, 2].map(k => [`<defs>${BUGU('b' + k, 1.8)}</defs>${isik('b' + k, rep(5, i => ci(f(rs(i + k * 9) * 12 - 6), f(-46 - rs(i + k * 5) * 11), f(1.5 + rs(i + k) * 1.1), '#eaff5a')))}`, `isilti ${1.1 + k * .35}s ease-in-out -${k * .6}s infinite alternate,don ${26 + k * 9}s linear infinite${k === 1 ? ' reverse' : ''}`]),
    ],
    kozmos: () => [
      [`<defs>${BUGU('a', 4)}</defs>${isik('a', rep(14, i => ci(0, -47, f(6 + rs(i) * 3), ['#ff4fa3', '#7a3cff', '#2f7bff', '#19d3ff', '#7a3cff', '#ff7a4f', '#c23cff'][i % 7])), false)}`, 'don 16s linear infinite,nabiz 2.4s ease-in-out infinite alternate'],
      [rep(40, i => ci(0, f(-42 - rs(i) * 17), f(.4 + rs(i + 50) * 1.1), i % 5 ? '#fff' : '#9fe8ff')), 'don 30s linear infinite reverse'],
      [`<defs>${BUGU('b', 1.6)}</defs>${isik('b', kuyruk(52, 0, 110, '#bfe9ff', 5) + ci(0, -52, 3.4, '#fff'))}`, 'don 4.4s linear infinite'],
      [`<defs>${BUGU('c', 1.4)}</defs>${isik('c', kuyruk(46, 180, 80, '#ffc2f0', 3.4) + ci(0, 46, 2.4, '#fff'))}`, 'don 3.1s linear infinite'],
      [`${line(40.6, '#0b0626', 2.6)}${line(42.4, '#e9dcff', .9)}`, ''],
    ],
    olumsuz: () => {
      const tuy = [0, 1, 2, 3, 4, 5].map(i => { const b = 150 - i * 19; return p(`M${at(b, 43)}Q${at(b - 6, 58)} ${at(b - 40 - i, 59.5)}Q${at(b - 24, 52)} ${at(b - 23, 43)}Z`, ['#c98a1c', '#e2a92f', '#f3c552', '#fbdc82', '#fff0b8', '#fffbe6'][i], 'stroke="#6b4206" stroke-opacity=".5" stroke-width=".8" stroke-linejoin="round"'); }).join('');
      return [
        [`<defs>${BUGU('a', 3)}</defs>${isik('a', line(49, '#ffd34d', 6), false)}`, 'nabiz 1.2s ease-in-out infinite alternate'],
        [tuy, 'kanat 1.7s ease-in-out infinite alternate', 'transform-origin:78% 78%'],
        [`<g transform="scale(-1 1)">${tuy}</g>`, 'kanat2 1.7s ease-in-out infinite alternate', 'transform-origin:22% 78%'],
        [`<defs>${metal('b', ['#ffffff', '#ffe28a', '#b97a10'])}</defs>${ring('url(#b)', 47.5)}${rep(24, i => `<path d="${['M-1.6 -46V-42M1.4 -46L-1.6 -44L1.4 -42', 'M-1.6 -42V-46L1.4 -42V-46', 'M0 -46V-42M-1.6 -44.6H1.6', 'M-1.6 -46L1.6 -42M1.6 -46L-1.6 -42'][i % 4]}" fill="none" stroke="#7a4a06" stroke-width=".9" stroke-linecap="round"/>`)}`, 'don 22s linear infinite'],
        [`<defs>${BUGU('c', 1.8)}</defs>${isik('c', simsek(-24, .85, '#ffe27a') + simsek(156, .85, '#ffe27a'))}${simsek(-24, .85) + simsek(156, .85)}`, 'cak 1.6s linear infinite'],
        [`<defs>${metal('d', GOLD, 90)}${BUGU('e', 1.4)}</defs>${isik('e', put(0, 50, star(10, '#fff', 8, .4)), false)}${put(0, 50, star(9.5, 'url(#d)', 8, .5, EDGE) + ci(0, 0, 3, '#fff'))}`, 'atis 1.4s ease-in-out infinite', 'transform-origin:50% 8.3%'],
      ];
    },
    ucak: () => {
      const u = (c, d) => p('M-10 6L10 0L-10 -6L-6 0Z', c, EDGE) + p('M-10 6L10 0L-6 0Z', d);
      return [
        [`<defs>${metal('m', ['#ffffff', '#8fd0ff', '#2f7fd0'])}</defs>${ring('url(#m)', 46.5)}${[20, 150, 265].map(a => put(a, 53, ci(-5, 0, 3.4, '#fff') + ci(0, -1.6, 4.6, '#fff') + ci(5.4, 0, 3.4, '#fff'))).join('')}`, ''],
        [`${arc(53, -96, -14, '#fff', 1.4, 'stroke-dasharray="3 4" stroke-opacity=".85"')}${put(0, 53, u('#ff5a5f', '#b92f3a'), 1.05)}`, 'don 4.6s linear infinite'],
        [`${arc(50.5, 194, 262, '#fff', 1.2, 'stroke-dasharray="2.5 4" stroke-opacity=".7"')}${put(180, 50.5, `<g transform="scale(-1 1)">${u('#ffd23f', '#c98a10')}</g>`, .8, 180)}`, 'don 7s linear infinite reverse'],
      ];
    },
    yaprak: () => {
      const y = c => p('M0 -9C7 -6 7 4 0 9C-7 4 -7 -6 0 -9Z', c, EDGE) + '<path d="M0 -7V12M0 -1L3.4 -4M0 3L-3.4 0" stroke="#5a2408" stroke-opacity=".7" stroke-width=".9" fill="none" stroke-linecap="round"/>', C = ['#e8501f', '#f6a11d', '#b8322a', '#f7c948', '#d9731a'];
      return [
        [`<defs>${metal('m', ['#d99a5b', '#8a4b1f', '#43200a'])}</defs>${ring('url(#m)', 47)}${rep(26, '<path d="M-2 -45.5Q0 -43 2 -45.5" fill="none" stroke="#3a1a06" stroke-opacity=".5" stroke-width=".9"/>')}`, ''],
        [rep(8, i => put(0, f(49 + rs(i) * 4), y(C[i % 5]), f(.62 + rs(i + 2) * .3), f(rs(i + 7) * 300))), 'don 13s linear infinite'],
        [rep(6, i => put(0, f(50 + rs(i + 20) * 4), y(C[(i + 2) % 5]), f(.5 + rs(i + 22) * .25), f(rs(i + 27) * 300)), 24, 384), 'don 8s linear infinite reverse'],
      ];
    },
    akvaryum: () => {
      const b = (c, d) => p('M-6 0L-13 -5.5Q-10.500 0 -13 5.5Z', d, EDGE) + `<ellipse rx="8.6" ry="5.4" fill="${c}" ${EDGE}/>` + p('M-1 -5.2Q2 0 -1 5.2Q-3.500 0 -1 -5.2Z', '#fff', 'fill-opacity=".8"') + ci(5, -1.2, 1.3, '#0a1830');
      return [
        [`<defs>${metal('m', ['#aef3ff', '#1f9fc4', '#0a4a72'])}</defs>${ring('url(#m)', 48)}${line(44, '#d9fbff', 1, 'stroke-opacity=".5"')}`, ''],
        [[166, 180, 193].map((a, i) => put(a, 44, `<path d="M0 6C-5 0 4 -4 0 -${11 + i % 2 * 5}" fill="none" stroke="#38c172" stroke-width="3.4" stroke-linecap="round"/>`, 1, a)).join(''), 'salin 2.4s ease-in-out infinite alternate', 'transform-origin:50% 88%'],
        [put(0, 51, b('#ff7a2f', '#e0531a')) + put(118, 50, b('#ffd23f', '#e0a010'), .8, 118) + put(236, 52, b('#ff5fa2', '#c92f78'), .72, 236), 'don 9s linear infinite'],
        [put(60, 53, `<g transform="scale(-1 1)">${b('#7a5cff', '#4a2fd0')}</g>`, .62, 60) + put(200, 53, `<g transform="scale(-1 1)">${b('#2fd6b4', '#149a80')}</g>`, .7, 200), 'don 13s linear infinite reverse'],
        [rep(14, i => ci(f(rs(i) * 6), f(-50 - rs(i + 4) * 8), f(.8 + rs(i + 6) * 1.5), 'none', 'stroke="#e6fdff" stroke-width=".9"')), 'don 17s linear infinite,titre 1s ease-in-out infinite alternate'],
      ];
    },
    kar: () => {
      const k = r => `<g fill="none" stroke="#fff" stroke-width="1.5" stroke-linecap="round">${rep(6, `<path d="M0 0V-${r}M-${f(r * .3)} -${f(r * .82)}L0 -${f(r * .56)}L${f(r * .3)} -${f(r * .82)}"/>`)}</g>`;
      return [
        [`<defs>${metal('m', ['#ffffff', '#a9dcff', '#4a86c9'])}</defs>${ring('url(#m)', 47)}${rep(20, i => p(`M-3 -40.5L0 -${f(36.5 + rs(i) * 2)}L3 -40.5Z`, '#fff', 'fill-opacity=".9"'), 100, 260)}`, ''],
        [`<defs>${BUGU('a', 1.2)}</defs>${isik('a', rep(6, i => put(0, 52, k(f(5.4 + rs(i) * 2)))))}`, 'don 12s linear infinite'],
        [rep(9, i => put(0, f(48 + rs(i + 5) * 9), k(3.2), 1, f(rs(i) * 60)), 20, 380), 'don 8s linear infinite reverse'],
        [rep(16, i => ci(f(rs(i) * 5), f(-46 - rs(i + 8) * 12), 1.1, '#fff')), 'isilti 1.2s ease-in-out infinite alternate'],
      ];
    },
    ari: () => {
      const b = `<g fill="#e8f6ff" fill-opacity=".9" stroke="#4a5a6a" stroke-width=".6"><ellipse cx="-2.6" cy="-6.4" rx="3" ry="4.8" transform="rotate(-20)"/><ellipse cx="2.4" cy="-6.4" rx="3" ry="4.8" transform="rotate(16)"/></g><ellipse rx="8" ry="5.2" fill="#ffcf2e" ${EDGE}/><path d="M-3 -4.8V4.8M1.4 -5.1V5.1" stroke="#241a08" stroke-width="2.3"/>${ci(5.4, -1, 1.1, '#241a08')}`;
      return [
        [`${rep(18, i => p('M-6.500 -47L-3.300 -52.500H3.300L6.500 -47L3.300 -41.500H-3.300Z', ['#ffb400', '#ffcf3f', '#f09a00'][i % 3], 'stroke="#8a4b00" stroke-width="1.3" stroke-linejoin="round"'))}${line(40.6, '#8a4b00', 1.6)}`, ''],
        [`${put(150, 44, p('M-5 0Q-4 11 0 13Q4 11 5 0Z', '#ffb400', EDGE), 1, 150)}${put(205, 44, p('M-4 0Q-3 8 0 9.500Q3 8 4 0Z', '#ffc93a', EDGE), 1, 205)}`, 'nabiz 1.4s ease-in-out infinite alternate'],
        [`${arc(54, -70, -14, '#4a3208', 1.1, 'stroke-dasharray="1.500 3.500"')}${put(0, 54, b)}${put(190, 53, b, .8, 190)}`, 'don 5s linear infinite'],
        [put(95, 54, `<g transform="scale(-1 1)">${b}</g>`, .7, 95), 'don 6.6s linear infinite reverse'],
      ];
    },
    kalp: () => {
      const h = 'M0 9C-13 0 -11 -10 -5.500 -10C-2 -10 0 -7 0 -5.500C0 -7 2 -10 5.500 -10C11 -10 13 0 0 9Z', e = [...[-58, -50, -42, -34].map(a => [a, 0]), [-29, 3], [-24, -3], [-18, 9], [-12, -5], [-7, 2], ...[0, 9, 18, 27, 36, 44].map(a => [a, 0])].map(([a, d]) => at(a, 50.5 + d * .85)).join('L');
      return [
        [`<defs>${metal('m', ['#ff9ab0', '#c4163f', '#4a0618'])}</defs>${ring('url(#m)', 46.5)}`, ''],
        [`<defs>${BUGU('a', 1.8)}</defs>${isik('a', rep(3, `<path d="M${e}" fill="none" stroke="#ff5078" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"/>`))}`, 'don 5s linear infinite'],
        [`<defs>${BUGU('b', 2.6)}</defs>${isik('b', put(0, 47, p(h, '#ff2d55')), false)}${put(0, 47, p(h, '#ff2d55', EDGE) + ci(-5, -5, 2, '#fff', 'fill-opacity=".8"'), 1.15)}`, 'atis 1s ease-in-out infinite', 'transform-origin:50% 10.8%'],
        [`${put(140, 47, p(h, '#ff6f91', EDGE), .62)}${put(220, 47, p(h, '#ff6f91', EDGE), .62)}`, 'atis 1s ease-in-out -.35s infinite', 'transform-origin:50% 80%'],
      ];
    },
    stadyum: () => [
      [`${rep(20, i => arc(44.5, 0, 18.6, i % 2 ? '#1f9a4a' : '#28b85c', 9).replace('round', 'butt'))}${line(40.6, '#fff', 1.2)}${line(48.6, '#fff', 1.2)}${rep(4, '<path d="M0 -48.600V-40.600" stroke="#fff" stroke-width="1.200"/>')}`, ''],
      [`<defs><linearGradient id="g" x2="0" y1="0" y2="1"><stop stop-color="#fffbd6" stop-opacity=".95"/><stop offset="1" stop-color="#fffbd6" stop-opacity="0"/></linearGradient></defs>${[45, 135, 225, 315].map(a => put(a, 55, p('M-3 0L-13 24H13L3 0Z', 'url(#g)'), 1, a)).join('')}`, 'neon 3s linear infinite'],
      [[45, 135, 225, 315].map(a => put(a, 55.5, `<rect x="-7" y="-3.600" width="14" height="6.600" rx="1.500" fill="#20283a" ${EDGE}/>` + [-4.4, 0, 4.4].map(x => ci(x, -.3, 1.7, '#fffbd6')).join(''), 1, a)).join(''), ''],
      [`${kuyruk(53, 0, 40, '#ffffff', 3)}${put(0, 53, ci(0, 0, 5.6, '#fff', EDGE) + p('M0 -2.800L2.700 -.900L1.700 2.300H-1.700L-2.700 -.900Z', '#161a2c') + rep(5, '<path d="M0 -2.800V-5.300" stroke="#161a2c" stroke-width="1"/>'))}`, 'don 3.4s linear infinite'],
    ],
    konfeti: () => {
      const C = ['#ff4d6d', '#ffd23f', '#3ddc97', '#3fa9ff', '#b96bff', '#ff8c42'], t = (n, o) => rep(n, i => { const q = i + o; return put(0, f(46 + rs(q) * 12), i % 3 ? `<rect x="-2.600" y="-1.500" width="5.200" height="3" rx=".6" fill="${C[q % 6]}"/>` : `<path d="M-3.500 0Q-1.700 -3.500 0 0T3.500 0" fill="none" stroke="${C[q % 6]}" stroke-width="1.700" stroke-linecap="round"/>`, f(.8 + rs(q + 3) * .6), f(rs(q + 5) * 360)); }, o * 5, 360 + o * 5);
      return [
        [rep(12, i => arc(43.6, 0, 30.5, C[i % 6], 7.4).replace('round', 'butt')) + line(40.4, '#fff', 1.1) + line(47, '#fff', 1.1), 'don 24s linear infinite'],
        [t(16, 0), 'don 9s linear infinite,titre .7s ease-in-out infinite alternate'], [t(14, 30), 'don 14s linear infinite reverse'], [t(12, 60), 'sac 1.9s ease-out infinite'],
      ];
    },
    dalga: () => {
      const C = ['#e8333f', '#ffd23f', '#e8333f', '#fff'], k = i => p('M-3.400 3C-3.400 -2 3.400 -2 3.400 3Z', C[i % 4], EDGE) + `<path d="M-2.600 0L-5 -7M2.600 0L5 -7" stroke="#e9b48c" stroke-width="1.700" stroke-linecap="round"/>` + ci(0, -4, 2.7, '#f0c09a', EDGE);
      return [
        [`<defs>${metal('m', ['#7f93b8', '#33456e', '#111b38'])}</defs>${ring('url(#m)', 47)}${rep(32, '<path d="M0 -46V-41" stroke="#0c1430" stroke-opacity=".5" stroke-width=".8"/>')}`, ''],
        ...[0, 1, 2, 3].map(g => [[0, 1, 2, 3, 4, 5].map(j => put(g * 15 + j * 60, 50, k(g + j), .95, g * 15 + j * 60)).join(''), `zipla .56s ease-in-out -${f(g * .28)}s infinite alternate`]),
      ];
    },
    disko: () => {
      const kare = (r1, r2, n, sec) => rep(n, i => (sec(i) ? poli([at(-180 / n + .7, r1), at(-180 / n + .7, r2), at(180 / n - .7, r2), at(180 / n - .7, r1)], sec(i)) : ''));
      return [
        ['', 'don 5s linear infinite', 'inset:1%;border-radius:50%;background:conic-gradient(#ff2f8e66,#0000 12%,#29d3ff66 25%,#0000 37%,#ffe14d66 50%,#0000 62%,#8a5cff66 75%,#0000 87%,#ff2f8e66);-webkit-mask:radial-gradient(closest-side,transparent 70%,#000 74%,transparent 100%);mask:radial-gradient(closest-side,transparent 70%,#000 74%,transparent 100%)'],
        [`${line(45.5, '#1a1e33', 12)}${kare(40.4, 45, 30, i => ['#8792b8', '#c3cbe6', '#5f6a94', '#a7b1d4'][Math.floor(rs(i) * 4)])}${kare(46, 51, 30, i => ['#5f6a94', '#a7b1d4', '#dfe5f7', '#8792b8'][Math.floor(rs(i + 40) * 4)])}`, ''],
        [kare(40.4, 45, 30, i => (rs(i + 80) > .7 ? '#fff' : '')) + kare(46, 51, 30, i => (rs(i + 120) > .74 ? '#ff9ad0' : '')), 'yanson .9s steps(1) infinite'],
        [kare(40.4, 45, 30, i => (rs(i + 180) > .7 ? '#8df0ff' : '')) + kare(46, 51, 30, i => (rs(i + 220) > .74 ? '#fff' : '')), 'yanson .9s steps(1) -.45s infinite'],
        [`<defs>${BUGU('b', 1.1)}</defs>${isik('b', [[-40, 1.3], [35, 1], [130, 1.5], [230, 1.1]].map(([a, k]) => put(a, 48, star(6.5, '#fff', 4, .16), k)).join(''))}`, 'isilti .8s ease-in-out infinite alternate'],
      ];
    },
    atari: () => {
      const hay = c => p('M-5.400 6V-1C-5.400 -8 5.400 -8 5.400 -1V6L2.700 4L0 6L-2.700 4Z', c, EDGE) + ci(-1, -1.6, 1.7, '#fff') + ci(3, -1.6, 1.7, '#fff') + ci(-.4, -1.6, .8, '#1a2a8a') + ci(3.6, -1.6, .8, '#1a2a8a');
      return [
        [`${line(48.5, '#0a0a1c', 17)}${line(56.4, '#2b4bff', 1.6)}${line(41, '#2b4bff', 1.6)}${rep(24, i => ci(0, -48.7, i % 6 ? 1.2 : 2.7, '#ffd9a8'))}`, ''],
        [put(0, 48.7, p('M0 0L6.600 -3.600A7.500 7.500 0 1 0 6.600 3.600Z', '#ffe100')), 'don 5.4s linear infinite,yanson2 .36s steps(1) infinite'],
        [put(0, 48.7, ci(0, 0, 7.5, '#ffe100') + '<path d="M0 0H7.400" stroke="#0a0a1c" stroke-width="1"/>'), 'don 5.4s linear infinite,yanson2 .36s steps(1) -.18s infinite'],
        [[[-32, '#ff3b3b'], [-52, '#ff8fd0'], [-72, '#2fe0f0'], [-92, '#ff9a2f']].map(([a, c]) => put(a, 48.7, hay(c), .95, a)).join(''), 'don 5.4s linear infinite'],
      ];
    },
    matris: () => {
      const t = (n, r, o, c) => rep(n, i => `<text y="-${r}" text-anchor="middle" font-family="Consolas,monospace" font-weight="700" font-size="6.4" fill="${rs(i + o) > .8 ? '#eaffea' : c}">${'01[]{}$#%?*+=ZK/7X9'[Math.floor(rs(i + o + 3) * 18)]}</text>`);
      return [
        [`${line(47.5, '#03140a', 16)}${line(55.5, '#0d5a2b', 1)}${line(39.8, '#0d5a2b', 1)}`, ''],
        [t(34, 41.2, 0, '#1fbf5a'), 'don 26s linear infinite'], [t(38, 46.6, 40, '#35ff7d'), 'don 17s linear infinite reverse,titre .5s steps(3) infinite alternate'], [t(42, 51.4, 90, '#1fbf5a'), 'don 32s linear infinite'],
        [`<defs>${BUGU('a', 2.4)}</defs>${isik('a', kuyruk(47.5, 0, 60, '#4dff91', 7) + kuyruk(47.5, 180, 60, '#4dff91', 7), false)}`, 'don 2.8s linear infinite'],
      ];
    },
    atom: () => {
      const e = (c, d, a) => `<defs>${BUGU(d, 1.7)}</defs>${isik(d, `<ellipse rx="57" ry="45.500" transform="rotate(${a})" fill="none" stroke="${c}" stroke-width="1.700"/>`)}${put(a + 90, 57, ci(0, 0, 3.6, '#fff', `stroke="${c}" stroke-width="1.800"`))}`;
      return [
        [`<defs>${metal('m', ['#5a6590', '#1d2444', '#080b1c'])}</defs>${ring('url(#m)', 45)}`, ''],
        [e('#ff3df0', 'a', 0), 'don 3.2s linear infinite'], [e('#26e6ff', 'b', 60), 'don 4.1s linear infinite reverse'], [e('#9dff3d', 'c', 120), 'don 5.3s linear infinite'],
      ];
    },
    roket: () => [
      [`<defs>${metal('m', ['#8f7bff', '#3a2a9a', '#120a3c'])}</defs>${ring('url(#m)', 47)}${rep(16, i => put(0, f(41.6 + rs(i) * 4), star(1.6, '#fff', 4, .4)))}`, ''],
      [rep(9, i => put(0, f(50 + rs(i) * 7), star(f(2 + rs(i + 5) * 2), '#ffe9a0', 4, .3))), 'isilti 1s ease-in-out infinite alternate'],
      [put(205, 52, ci(0, 0, 7, '#ff8a5c', EDGE) + '<ellipse rx="11.500" ry="3" fill="none" stroke="#ffe0b8" stroke-width="1.500" transform="rotate(-18)"/>') + put(80, 53, ci(0, 0, 4.4, '#d5dcf0', EDGE) + ci(-1.4, -1, 1, '#9aa5c4') + ci(1.4, 1.2, .8, '#9aa5c4')), 'don 22s linear infinite reverse'],
      [`<defs>${BUGU('b', 1.6)}</defs>${isik('b', kuyruk(53, -12, 60, '#ff7a1c', 6.5) + kuyruk(53, -12, 34, '#fff0a0', 3.4))}${put(0, 53, p('M-10 -4.500L-15 -8.500L-13.500 0L-15 8.500L-10 4.500Z', '#ff3b52', EDGE) + p('M-12 -5C-3 -7.500 8 -5.500 14 0C8 5.500 -3 7.500 -12 5Z', '#f4f7ff', EDGE) + p('M7 -4.200Q11.500 -2.600 14 0Q11.500 2.600 7 4.200Z', '#ff3b52') + ci(1.5, 0, 2.5, '#39b7ff', EDGE))}`, 'don 3.8s linear infinite'],
    ],
    elmas: () => {
      const g = (c1, c2, c3) => p('M-6.500 -3L-3.500 -7H3.500L6.500 -3L0 7Z', c2, EDGE) + p('M-6.500 -3L-3.500 -7L-2 -3Z', c1) + p('M3.500 -7L6.500 -3H2Z', c3) + p('M-2 -3H2L0 7Z', c1) + p('M-3.500 -7H3.500L2 -3H-2Z', '#fff', 'fill-opacity=".75"');
      return [
        [`<defs>${metal('m', SILVER)}</defs>${ring('url(#m)', 47)}${rep(14, i => put(0, 48.5, i % 2 ? g('#d9f6ff', '#6fd0ff', '#2f8fe0') : g('#fff', '#c9e6ff', '#86b8ea'), i % 2 ? .86 : 1.1))}`, 'don 30s linear infinite'],
        ['', 'don 3.6s linear infinite', 'inset:3%;border-radius:50%;mix-blend-mode:screen;background:conic-gradient(#0000 0 62%,#fff9 74%,#0000 84%);-webkit-mask:radial-gradient(closest-side,transparent 69%,#000 72%,#000 96%,transparent);mask:radial-gradient(closest-side,transparent 69%,#000 72%,#000 96%,transparent)'],
        ...[0, 1, 2].map(k => [`<defs>${BUGU('b' + k, 1.1)}</defs>${isik('b' + k, [k * 40 + 8, k * 40 + 128, k * 40 + 248].map((a, i) => put(a, 50, star(8, '#fff', 4, .13), f(.8 + rs(i + k) * .6))).join(''))}`, `isilti .9s ease-in-out -${f(k * .5)}s infinite alternate`]),
      ];
    },
    samuray: () => {
      // iki katana halkanın arkasında çapraz: sadece uçları ve kabzaları dışarı taşar, yüzü kesmez
      const kl = `<g transform="rotate(45)"><path d="M-3.4 -42V-54Q-2 -59 3.4 -59.8V-42Z" fill="#eef3fa" ${EDGE}/><path d="M1 -58V-42" stroke="#8fa0b5" stroke-width="1"/><rect x="-7" y="45.500" width="14" height="4" rx="1.800" fill="#e2b13c" ${EDGE}/><path d="M-3.200 49H3.200V59.600H-3.200Z" fill="#8e1524" ${EDGE}/><path d="M-3.200 51.500L3.200 54.500M-3.200 55.500L3.200 58.500" stroke="#f3dfae" stroke-width="1.200"/></g>`;
      return [
        [both(kl), ''],
        [`<defs>${metal('m', ['#ff6b5a', '#b3121f', '#45060c'])}</defs>${ring('url(#m)', 48)}${line(44, '#ffd89a', .9)}${rep(16, i => `<path d="M-3 -44Q0 -47 3 -44" fill="none" stroke="#ffd89a" stroke-opacity=".7" stroke-width=".9"/>`)}`, ''],
        [rep(9, i => put(0, f(50 + rs(i) * 7), p('M0 -3.600Q3.600 -2 1.400 3.200L0 2L-1.400 3.200Q-3.600 -2 0 -3.600Z', i % 2 ? '#ffb7d2' : '#ffdbe8'), 1.1, f(rs(i + 3) * 360))), 'don 7s linear infinite'],
        [`<defs>${BUGU('b', 1.4)}</defs>${isik('b', govde(-80, 10, t => 52, t => 5 * Math.sin(t * 3.1) + .2, '#fff'))}`, 'cak 2.4s linear infinite'],
        [`<defs>${BUGU('c', 1.4)}</defs>${isik('c', govde(100, 190, t => 52, t => 5 * Math.sin(t * 3.1) + .2, '#fff'))}`, 'cak 2.4s linear -1.2s infinite'],
      ];
    },
    nisanci: () => [
      [`${line(45, '#1a0a0c', 9, 'stroke-opacity=".9"')}${rep(48, i => `<path d="M0 -49V-${i % 4 ? 46.8 : 44}" stroke="#ff5a4d" stroke-width="${i % 4 ? .8 : 1.5}"/>`)}`, 'don 40s linear infinite'],
      [`<defs>${BUGU('a', 1.4)}</defs>${isik('a', rep(4, arc(53, 14, 76, '#ff3b30', 2.4)))}`, 'don 6s linear infinite'],
      [rep(3, arc(57.5, 10, 70, '#ffb0a8', 1.2)), 'don 4s linear infinite reverse'],
      [rep(4, p('M-5 -58L0 -47L5 -58L0 -55Z', '#fff', EDGE)), 'zipla .7s ease-in-out infinite alternate'],
      [`<defs>${BUGU('b', 1.6)}</defs>${isik('b', rep(4, ci(0, -43, 1.8, '#ff3b30'), 45, 405))}`, 'yanson .8s steps(1) infinite'],
    ],
    nakavt: () => {
      const e = p('M-9 -8C-3 -14 10 -12 11 -2C12 7 4 11 -4 10L-9 9Z', '#e3202f', EDGE) + p('M-6 -3C-5 -9 2 -9 3 -4C3 0 -3 2 -6 -3Z', '#ff5a62', EDGE) + `<rect x="-15" y="-8.500" width="7" height="18" rx="2" fill="#fff" ${EDGE}/><path d="M-11.500 -8V9" stroke="#e3202f" stroke-width="1.600"/>`;
      return [
        [`${line(48.5, '#e3202f', 2.8)}${line(45, '#fff', 2.8)}${line(41.5, '#2f63d0', 2.8)}${rep(4, `<rect x="-3.400" y="-51.500" width="6.800" height="13" rx="2" fill="#20283a" ${EDGE}/><rect x="-1.600" y="-50" width="3.200" height="10" rx="1" fill="#e9eef6"/>`, 45, 405)}`, ''],
        [`<g transform="translate(-44 6) rotate(-14)">${e}</g>`, 'yumruk 1.5s ease-in infinite'],
        [`<g transform="translate(44 6) scale(-1 1) rotate(-14)">${e}</g>`, 'yumruk2 1.5s ease-in -.75s infinite'],
        [`<defs>${BUGU('a', 1.1)}</defs>${isik('a', put(-38, 51, star(8, '#ffe14d', 8, .5)) + put(6, 53, star(5.5, '#fff', 8, .5)))}`, 'cak 1.5s linear -.3s infinite'],
        [`<defs>${BUGU('b', 1.1)}</defs>${isik('b', put(40, 51, star(8, '#ffe14d', 8, .5)) + put(176, 52, star(6, '#fff', 8, .5)))}`, 'cak 1.5s linear -1.05s infinite'],
      ];
    },
    zehir: () => [
      [`<defs>${BUGU('a', 3)}</defs>${isik('a', line(47, '#7dff2a', 7), false)}`, 'nabiz 1.1s ease-in-out infinite alternate'],
      [`<defs>${metal('m', ['#d8ff7a', '#5fc41a', '#1d5a0a'])}</defs>${line(45, '#6fd61f', 9)}${rep(16, i => ci(0, f(-48 - rs(i) * 2.4), f(3.6 + rs(i + 4) * 3), '#6fd61f'))}${[128, 150, 170, 192, 214, 236].map((a, i) => put(a, 47, p(`M-4 -3Q-3 ${6 + i % 3 * 3} 0 ${8 + i % 3 * 3}Q3 ${6 + i % 3 * 3} 4 -3Z`, '#6fd61f'), 1, a > 180 ? a - 180 - 180 : a - 180)).join('')}${line(41, '#e8ffb0', 1.2, 'stroke-opacity=".8"')}${rep(12, i => ci(-1, f(-49 - rs(i) * 2), 1.2, '#f3ffd0'))}`, ''],
      [rep(9, i => ci(0, f(-52 - rs(i) * 5), f(1.6 + rs(i + 7) * 2), '#b8ff5a', 'stroke="#2f7a0c" stroke-width=".8"')), 'sac 1.8s ease-out infinite'],
      [rep(7, i => ci(0, f(-51 - rs(i + 12) * 6), f(1.4 + rs(i + 17) * 1.8), '#d9ff8a', 'stroke="#2f7a0c" stroke-width=".8"'), 22, 382), 'sac 1.8s ease-out -.9s infinite'],
      [put(0, 47, p('M-10 1C-11 -13 11 -13 10 1C10 4 7 5 6.500 9H-6.500C-7 5 -10 4 -10 1Z', '#f4ffe0', EDGE) + '<ellipse cx="-4" cy="-1" rx="2.700" ry="3.200" fill="#1a3a08"/><ellipse cx="4" cy="-1" rx="2.700" ry="3.200" fill="#1a3a08"/><path d="M-2.400 5.500V9M0 5.500V9M2.400 5.500V9" stroke="#1a3a08" stroke-width="1"/>'), 'salin 1.6s ease-in-out infinite alternate'],
    ],
    korsan: () => [
      [`<defs>${metal('m', ['#d79a5a', '#8a4a1c', '#3a1a06'])}${metal('g', GOLD)}</defs>${rep(8, `<path d="M-2 -47L-2.600 -54Q0 -60.500 2.600 -54L2 -47Z" fill="url(#m)" ${EDGE}/>`)}${ring('url(#m)', 50)}${line(45, 'url(#g)', 1.8)}${rep(16, ci(0, -47.8, .9, '#ffe08a'))}`, 'don 11s linear infinite'],
      [rep(3, i => p('M-7 -38Q-3 -43.500 2 -39.500Q6 -43 9 -38Z', '#2fb4e0', 'fill-opacity=".9"'), 158, 202), 'salin 1.7s ease-in-out infinite alternate'],
      [put(0, 46, `<path d="M-13 9L13 -7M13 9L-13 -7" stroke="#f4efe0" stroke-width="3.400" stroke-linecap="round"/>` + p('M-9.500 1C-10.500 -12 10.500 -12 9.500 1C9.500 4 6.500 5 6 8.500H-6C-6.500 5 -9.500 4 -9.500 1Z', '#fffaf0', EDGE) + p('M-10 -3C-10 -13 10 -13 10 -3Q0 -6.500 -10 -3Z', '#c81e2c', EDGE) + ci(-3.8, .6, 2.5, '#1a1414') + p('M1 -3.200H7V2.500Q4 4.500 1 2.500Z', '#1a1414') + ci(-6, -7, 1, '#fff') + ci(0, -8.4, 1, '#fff') + ci(5.6, -7, 1, '#fff'), 1.1), 'salin 2.2s ease-in-out infinite alternate'],
    ],
    melek: () => {
      const tuy = [0, 1, 2, 3, 4, 5, 6].map(i => { const b = 146 - i * 15; return p(`M${at(b, 42)}Q${at(b - 5, 57)} ${at(b - 34 - i, 59.5)}Q${at(b - 20, 51)} ${at(b - 19, 42)}Z`, i % 2 ? '#ffffff' : '#e3efff', 'stroke="#6f8fc4" stroke-opacity=".6" stroke-width=".9" stroke-linejoin="round"'); }).join('');
      return [
        [`<defs>${BUGU('a', 3.2)}</defs>${isik('a', line(47, '#fff3c2', 6), false)}`, 'nabiz 1.7s ease-in-out infinite alternate'],
        [tuy, 'kanat 1.3s ease-in-out infinite alternate', 'transform-origin:78% 78%'], [`<g transform="scale(-1 1)">${tuy}</g>`, 'kanat2 1.3s ease-in-out infinite alternate', 'transform-origin:22% 78%'],
        [`<defs>${metal('m', ['#ffffff', '#ffe9b0', '#d6a23c'])}</defs>${ring('url(#m)', 45.5)}`, ''],
        [`<defs>${BUGU('b', 1.8)}</defs>${isik('b', '<ellipse cy="-51.500" rx="20" ry="5.500" fill="none" stroke="#ffd84a" stroke-width="3"/>')}<ellipse cy="-51.500" rx="20" ry="5.500" fill="none" stroke="#fff8d8" stroke-width="1"/>`, 'yuzer 1.5s ease-in-out infinite alternate'],
        [rep(8, i => ci(f(rs(i) * 10), f(-50 - rs(i + 2) * 8), 1.1, '#fff')), 'don 12s linear infinite,titre .9s ease-in-out infinite alternate'],
      ];
    },
    seytan: () => {
      const kn = p(`M${at(132, 42)}L${at(104, 59.5)}Q${at(100, 53)} ${at(92, 55)}Q${at(86, 51)} ${at(74, 59.5)}Q${at(74, 51)} ${at(66, 51)}Q${at(58, 50)} ${at(48, 58)}Q${at(54, 47)} ${at(62, 42)}A42 42 0 0 1 ${at(132, 42)}Z`, '#5a0f5e', 'stroke="#1d021f" stroke-width="1.200" stroke-linejoin="round"') + `<path d="M${at(118, 44)}L${at(104, 58)}M${at(98, 44)}L${at(76, 58)}M${at(80, 44)}L${at(50, 57)}" stroke="#a83bb0" stroke-width="1.100" fill="none"/>`;
      return [
        [kn, 'kanat 1.1s ease-in-out infinite alternate', 'transform-origin:76% 72%'], [`<g transform="scale(-1 1)">${kn}</g>`, 'kanat2 1.1s ease-in-out infinite alternate', 'transform-origin:24% 72%'],
        [`<defs><linearGradient id="a" x2="0" y1="1" y2="0"><stop stop-color="#ff2d55"/><stop offset="1" stop-color="#c04dff"/></linearGradient>${BUGU('ab', 1.8)}</defs>${isik('ab', [-52, -35, -18, 0, 18, 35, 52].map((a, i) => alev(180 + a, [.5, .75, .9, 1.05, .9, .75, .5][i], 'url(#a)', 44)).join(''))}`, 'alev .5s ease-in-out infinite alternate'],
        [`<defs>${metal('m', ['#ff7a8a', '#a8102f', '#2f0312'])}${metal('b', ['#ffdfe3', '#d81e3f', '#5a0416'])}</defs>${ring('url(#m)', 47.5)}${both(p('M8 -44C9 -52 14 -57 23 -59.500C21 -52 23 -46 20 -39Z', 'url(#b)', EDGE) + '<path d="M11.500 -47L19 -45M14 -52L20 -50" stroke="#5a0416" stroke-opacity=".7" stroke-width="1"/>')}`, ''],
        [`<defs>${BUGU('c', 1.2)}</defs>${isik('c', rep(10, i => ci(0, f(-50 - rs(i) * 8), f(.7 + rs(i + 5)), '#ff8ab0')))}`, 'don 8s linear infinite reverse,titre .6s ease-in-out infinite alternate'],
      ];
    },
    havai: () => {
      const pt = (a, c, d) => { const [x, y] = at(a, 48); return [`<g transform="translate(${x} ${y})">${rep(12, i => `<path d="M0 -4V-${i % 2 ? 10 : 13.5}" stroke="${i % 2 ? '#fff' : c}" stroke-width="1.700" stroke-linecap="round"/>${ci(0, i % 2 ? -12 : -15.6, 1.1, i % 2 ? c : '#fff')}`)}</g>`, `patla ${1.7}s ease-out -${d}s infinite`, `transform-origin:${f((x + 60) / 1.2)}% ${f((y + 60) / 1.2)}%`]; };
      return [
        [`<defs>${metal('m', ['#5a6cc4', '#1f2a6e', '#080c2c'])}${metal('g', GOLD)}</defs>${ring('url(#m)', 47)}${line(47.6, 'url(#g)', 1.4)}${line(40.6, 'url(#g)', 1.4)}${rep(18, i => put(0, 44, star(1.5, '#ffe9a0', 4, .4)))}`, ''],
        pt(-42, '#ff4d6d', 0), pt(48, '#ffd23f', .5), pt(140, '#3ddc97', 1), pt(222, '#4fb4ff', 1.35), pt(4, '#c77bff', .8),
      ];
    },
    tutulma: () => [
      [`<defs>${BUGU('a', 3)}</defs>${isik('a', rep(18, i => p(`M-6 -43L0 -${f(52 + rs(i) * 7)}L6 -43Z`, '#ff7a1c')), false)}`, 'don 14s linear infinite'],
      [`<defs>${BUGU('b', 1.8)}</defs>${isik('b', rep(24, i => p(`M-3.400 -43L0 -${f(48 + rs(i + 9) * 9)}L3.400 -43Z`, '#ffd25a')), false)}`, 'don 9s linear infinite reverse,titre .5s ease-in-out infinite alternate'],
      [`<defs>${BUGU('c', 1.2)}</defs>${isik('c', line(43.4, '#fff4d0', 2.4))}${line(40.6, '#07050c', 3.2)}`, 'nabiz 1.2s ease-in-out infinite alternate'],
      [`<defs>${BUGU('d', 2.4)}</defs>${isik('d', put(40, 43, ci(0, 0, 4.6, '#fff') + star(16, '#fff', 4, .1) + star(9, '#fff', 4, .14, 'transform="rotate(45)"')))}`, 'don 7s linear infinite'],
    ],
    efsane: () => {
      const top = ci(0, 0, 6.2, 'url(#t)', EDGE) + star(2.7, '#7a4a0c', 5, .809) + rep(5, '<path d="M0 -2.700V-5.800" stroke="#7a4a0c" stroke-width=".9"/>');
      return [
        ['', 'don 4s linear infinite', 'inset:0;border-radius:50%;background:repeating-conic-gradient(#ffd84a88 0 7deg,#0000 7deg 22.5deg);-webkit-mask:radial-gradient(closest-side,transparent 70%,#000 74%,transparent 99%);mask:radial-gradient(closest-side,transparent 70%,#000 74%,transparent 99%)'],
        [`<defs>${metal('m', GOLD)}${metal('g', GOLD, 100)}</defs>${laurel('url(#g)')}${ring('url(#m)', 47.5)}${rep(20, i => ci(0, -43.6, 1.2, i % 2 ? '#fff6cf' : '#8a540e'))}`, ''],
        [`<defs>${metal('t', GOLD)}${BUGU('b', 1.6)}</defs>${rep(3, `<g transform="translate(0 -51)">${top}</g>`)}${isik('b', rep(3, kuyruk(51, -9, 48, '#fff0a8', 3.6)))}`, 'don 4.8s linear infinite'],
        [`<defs>${metal('k', GOLD, 90)}</defs>${p('M-15 -42L-19 -55L-9 -49L0 -59L9 -49L19 -55L15 -42Q0 -47 -15 -42Z', 'url(#k)', EDGE)}${ci(0, -50, 2.4, '#e3182d', EDGE)}${both(ci(9.6, -46.8, 1.7, '#2f63d0', EDGE))}`, 'yuzer 1.2s ease-in-out infinite alternate'],
        [`<defs>${BUGU('c', 1.1)}</defs>${isik('c', [[-70, 1], [62, 1.2], [128, .9], [200, 1.1]].map(([a, k]) => put(a, 50, star(7, '#fff', 4, .15), k)).join(''))}`, 'isilti .9s ease-in-out infinite alternate'],
      ];
    },
    // yalnız yöneticinin verebildikleri
    kurucu: () => [
      ['', 'don 3s linear infinite', 'inset:2%;border-radius:50%;background:conic-gradient(#ff3d6e,#ffb52e,#f7ff4d,#3dffa0,#2fc6ff,#8a5cff,#ff3d6e);-webkit-mask:radial-gradient(closest-side,transparent 71%,#000 72.500%,#000 84%,transparent 100%);mask:radial-gradient(closest-side,transparent 71%,#000 72.500%,#000 84%,transparent 100%)'],
      [`${line(45.6, '#120c28', 7)}${line(49.4, '#fff', 1)}${line(41.6, '#fff', 1)}${rep(20, i => (i % 5 ? ci(0, -45.6, 1, '#fff') : put(0, 45.6, star(3, '#ffe14d', 4, .35))))}`, 'don 20s linear infinite reverse'],
      [`<defs>${metal('k', ['#ffffff', '#ffe28a', '#c98a1c'], 90)}${BUGU('a', 2)}</defs>${isik('a', p('M-17 -40L-21 -55L-10 -48L0 -59.500L10 -48L21 -55L17 -40Q0 -46 -17 -40Z', '#ffd84a'), false)}${p('M-17 -40L-21 -55L-10 -48L0 -59.500L10 -48L21 -55L17 -40Q0 -46 -17 -40Z', 'url(#k)', EDGE)}${ci(0, -49, 2.8, '#ff3d6e', EDGE)}${both(ci(11, -45.4, 2, '#2fc6ff', EDGE))}`, 'yuzer 1.3s ease-in-out infinite alternate'],
      [`<rect x="-22" y="42" width="44" height="14" rx="7" fill="#120c28" stroke="#fff" stroke-width="1.200"/><text y="52.400" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="9" fill="#fff" textLength="34" lengthAdjust="spacingAndGlyphs">KURUCU</text>`, ''],
    ],
    vip: () => [
      [`<defs>${metal('m', ['#d9334f', '#7a0a22', '#2c020c'])}${metal('g', GOLD)}</defs>${ring('url(#m)', 50)}${line(50.4, 'url(#g)', 2)}${line(40.8, 'url(#g)', 1.8)}`, ''],
      [`<defs>${BUGU('a', 1.4)}</defs>${isik('a', rep(12, ci(0, -45.6, 2, '#fff0b0')))}`, 'yanson .8s steps(1) infinite'], [`<defs>${BUGU('b', 1.4)}</defs>${isik('b', rep(12, ci(0, -45.6, 2, '#fff0b0'), 15, 375))}`, 'yanson .8s steps(1) -.4s infinite'],
      [`<defs>${metal('k', GOLD, 80)}</defs><path d="M-21 -59H21L25 -49L21 -39H-21L-25 -49Z" fill="#1c0a10" stroke="url(#k)" stroke-width="2.200" stroke-linejoin="round"/><text y="-43.600" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="15" fill="url(#k)" letter-spacing="1">VIP</text>`, ''],
      [`<defs>${BUGU('c', 1.1)}</defs>${isik('c', [[-24, 56], [24, 52], [118, 48], [232, 49]].map(([a, r]) => put(a, r, star(7.5, '#fff', 4, .14))).join(''))}`, 'isilti .8s ease-in-out infinite alternate'],
    ],
    turnuva: () => {
      const C = ['#ff4d6d', '#ffd23f', '#3ddc97', '#4fb4ff', '#c77bff'];
      return [
        [rep(20, i => put(0, f(50 + rs(i) * 8), `<rect x="-2.400" y="-1.400" width="4.800" height="2.800" rx=".5" fill="${C[i % 5]}"/>`, 1, f(rs(i + 5) * 360))), 'don 10s linear infinite,titre .8s ease-in-out infinite alternate'],
        [`<defs>${metal('m', ['#8fb4ff', '#2247b8', '#0a1c5a'])}${metal('g', GOLD)}</defs>${ring('url(#m)', 48)}${line(48.4, 'url(#g)', 1.6)}${line(40.8, 'url(#g)', 1.6)}${rep(18, i => put(0, 44.6, star(2.3, '#ffe08a')))}`, ''],
        [`<defs>${metal('k', GOLD, 85)}</defs><g transform="translate(0 -46)">${both('<path d="M8 -9C17 -10 16 1 6 2" fill="none" stroke="url(#k)" stroke-width="2.600"/>')}${p('M-9 -12H9C9 -2 6 4 2 5.500V9H6V13H-6V9H-2V5.500C-6 4 -9 -2 -9 -12Z', 'url(#k)', EDGE)}${put(0, 4, star(3.8, '#fff8d8'))}</g>`, 'atis 1.3s ease-in-out infinite', 'transform-origin:50% 12%'],
        [`<defs>${metal('r', ['#ff7a7a', '#d11f35', '#7a0a1c'], 90)}</defs>${both(p('M20 41H34L30 47L34 53H20Z', '#8d1220', EDGE))}<rect x="-25" y="40" width="50" height="14" rx="2.500" fill="url(#r)" ${EDGE}/><text y="50.500" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="9.500" fill="#fff" textLength="43" lengthAdjust="spacingAndGlyphs">ŞAMPİYON</text>`, ''],
      ];
    },
    golkrali: () => [
      [`${line(47, '#0b3d22', 13)}${rep(36, `<path d="M-4 -53.500L4 -40.500M4 -53.500L-4 -40.500" stroke="#fff" stroke-opacity=".75" stroke-width=".9"/>`)}${line(53.4, '#fff', 2)}${line(40.6, '#fff', 1.6)}`, ''],
      [`<defs>${BUGU('b', 1.8)}</defs>${isik('b', kuyruk(47, -6, 90, '#ff6a14', 11) + kuyruk(47, -6, 58, '#ffd84a', 6))}${put(0, 47, ci(0, 0, 8.4, '#fff', EDGE) + p('M0 -4L3.800 -1.300L2.400 3.200H-2.400L-3.800 -1.300Z', '#161a2c') + rep(5, '<path d="M0 -4V-8" stroke="#161a2c" stroke-width="1.300"/>'))}`, 'don 2.6s linear infinite'],
      [`<rect x="-19" y="40" width="38" height="17" rx="4" fill="#ffd23f" ${EDGE}/><text y="53" text-anchor="middle" font-family="Arial,sans-serif" font-weight="800" font-size="14" fill="#0b2a18">GOL!</text>`, 'atis .9s ease-in-out infinite', 'transform-origin:50% 90%'],
    ],
    // oyun ve hafta ödüllerinin hareketlileri
    hayalet: () => [
      [`<defs>${metal('m', ['#ffffff', '#cdd8e6', '#8e9db3'])}</defs>${rep(18, ci(0, -47, 5, '#dbe4ef', 'stroke="#5f6f86" stroke-opacity=".4" stroke-width=".7"'))}${ring('url(#m)', 47)}`, ''],
      [[-32, 32].map(a => put(a, 47, p('M-10 11V-1C-10 -15 10 -15 10 -1V11L6.7 8L3.3 11L0 8L-3.3 11L-6.7 8Z', '#fff', EDGE) + '<ellipse cx="-3.6" cy="-2" rx="1.7" ry="2.6" fill="#26324a"/><ellipse cx="3.6" cy="-2" rx="1.7" ry="2.6" fill="#26324a"/>', .72, a)).join(''), 'salin 1.8s ease-in-out infinite alternate'],
      [put(0, 49, p('M-10 11V-1C-10 -15 10 -15 10 -1V11L6.7 8L3.3 11L0 8L-3.3 11L-6.7 8Z', '#fff', EDGE) + '<ellipse cx="-3.6" cy="-2" rx="1.7" ry="2.6" fill="#26324a"/><ellipse cx="3.6" cy="-2" rx="1.7" ry="2.6" fill="#26324a"/><ellipse cy="4" rx="2" ry="2.4" fill="#26324a"/>', .95), 'salin 2.3s ease-in-out infinite alternate-reverse'],
    ],
    ates: () => [
      [`<defs><linearGradient id="a" x2="0" y1="1" y2="0"><stop stop-color="#ffb52e"/><stop offset="1" stop-color="#e0331f"/></linearGradient></defs>${rep(12, i => p(i % 2 ? 'M-9 -42C-12 -51 -4 -52 -3 -59.5C4 -55 10 -50 9 -42Z' : 'M-8 -42C-9 -48 -3 -49 0 -54C2 -50 8 -48 8 -42Z', 'url(#a)', 'stroke="#7c1710" stroke-opacity=".5" stroke-width=".7"'))}`, 'alev .5s ease-in-out infinite alternate'],
      [`<defs>${metal('m', ['#ffd37a', '#e8541f', '#7c1710'])}</defs>${rep(12, i => p(i % 2 ? 'M-4 -43C-5 -48 0 -49 0 -53C4 -50 5 -47 4 -43Z' : '', '#ffe27a'))}${ring('url(#m)', 45.5)}`, 'alev .5s ease-in-out -.25s infinite alternate-reverse'],
    ],
    yildirim: () => [
      [`<defs>${metal('m', ['#5b6780', '#28324a', '#0e1424'])}</defs>${ring('url(#m)', 49)}${line(42.4, '#ffd43b', 1.6)}`, ''],
      [line(46.8, '#ffd43b', 1.2, 'stroke-dasharray="14 9 3 9"'), 'don 4s linear infinite'],
      [`<defs>${BUGU('b', 1.6)}</defs>${isik('b', [52, 232].map(a => put(a, 47, p('M4 -13L-8 2H-1L-4 13L8 -3H1Z', '#ffd43b', EDGE) + p('M4 -13L-8 2H-4L3 -8Z', '#fff7c2'), 1.35, 12)).join(''))}`, 'neon 1.9s linear infinite'],
    ],
    siber: () => [
      [`${line(44.5, '#0a1020', 10, 'stroke-opacity=".85"')}${rep(36, '<path d="M0 -49.4V-47.6" stroke="#fff" stroke-opacity=".35" stroke-width=".8"/>')}`, ''],
      [[[-62, 28, '#22e0ef'], [40, 118, '#f45fd0'], [130, 206, '#22e0ef'], [218, 286, '#f45fd0']].map(([a, b, c]) => arc(43.6, a, b, c, 5.4).replace('round', 'butt')).join(''), 'don 7s linear infinite'],
      [`<defs>${BUGU('b', 1.2)}</defs>${isik('b', [[-52, 12, '#22e0ef'], [50, 102, '#f45fd0'], [140, 190, '#22e0ef'], [228, 270, '#f45fd0']].map(([a, b, c]) => arc(51.4, a, b, c, 1.8)).join(''))}`, 'don 3.4s linear infinite reverse'],
      [[34, 212].map(a => put(a, 45, '<rect x="-3" y="-8" width="6" height="16" rx="1" fill="#c8ff4d"/>', 1, a)).join(''), 'neon 1.6s linear infinite'],
    ],
    galaksi: () => [
      [`<defs>${metal('m', ['#d6a8ff', '#5a37b8', '#150f42'])}</defs>${ring('url(#m)', 48)}`, ''],
      [[[-80, 1.2], [-52, .8], [-12, 1.2], [8, .7], [96, 1], [124, .7], [172, 1.2], [246, .8]].map(([a, k]) => put(a, 44 + k, star(2.6, '#fff', 4, .34), k)).join('') + put(-38, 53, star(7, '#fff', 4, .24)), 'isilti 1.3s ease-in-out infinite alternate'],
      [line(54, '#cdb6ff', .9, 'stroke-opacity=".75" stroke-dasharray="46 5"'), 'don 20s linear infinite reverse'],
      [`<defs><linearGradient id="g"><stop stop-color="#ffcf8a"/><stop offset="1" stop-color="#d8572a"/></linearGradient></defs>${put(46, 53, '<ellipse rx="12" ry="3.4" transform="rotate(-24)" fill="none" stroke="#ffe3b0" stroke-width="1.6"/>' + ci(0, 0, 6.6, 'url(#g)', EDGE) + '<path d="M-11 4.9A12 3.4 -24 0 0 11 -4.9" fill="none" stroke="#ffe3b0" stroke-width="1.8"/>', .92)}${put(214, 54, ci(0, 0, 4.6, '#53d1e8', EDGE) + ci(-1.4, -1.4, 1.3, '#d6f7ff'))}`, 'don 9s linear infinite'],
    ],
    ucl: () => [
      [`<defs>${metal('m', ['#7fa2ea', '#1c3f9e', '#0a1746'])}${metal('g', SILVER)}</defs>${ring('url(#m)', 51)}${line(41.2, 'url(#g)', 1.8)}${line(50.2, 'url(#g)', 1.6)}`, ''],
      [`<defs>${BUGU('b', 1.3)}</defs>${isik('b', rep(9, put(0, 45.8, star(4.7, '#fff'))))}`, 'don 12s linear infinite'],
      [`<defs>${metal('t', SILVER)}</defs>${put(0, 48, star(12, 'url(#t)', 5, .45, EDGE) + star(6.4, '#fff', 5, .45))}`, ''],
    ],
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
  const ids = () => Object.keys(D).concat(Object.keys(K), regs().map(r => 'semt-' + r.id));
  const kate = {}, kat = id => (Object.hasOwn(K, id) ? kate[id] || (kate[id] = K[id]()) : null);
  const svg = id => (kat(id) ? kat(id).map(k => k[0]).join('') : D[id] ? D[id]() : (() => { const l = regs(), i = l.findIndex(r => 'semt-' + r.id === id); return i < 0 ? '' : semt(l[i], i); })());
  const st = document.createElement('style');
  st.textContent = RENK.map(([a, b], i) => `.av[data-r="${i}"]:not(.ph){--avbg:linear-gradient(160deg,${a},${b})}`).join('');
  document.head.append(st);
  const known = new Set(ids()), hazir = new Set();
  // çizim stili ilk giyildiğinde eklenir: 80'e yakın çerçevenin hepsi birden 1,5 MB tutuyor
  const stil = id => {
    if (hazir.has(id)) return;
    hazir.add(id);
    const e = document.createElement('style');
    // hareketli çerçevenin katmanları: .cx içindeki sırasıyla
    e.textContent = kat(id) ? kat(id).map(([c, h, ek], i) => `.cx[data-k="${id}"]>s:nth-child(${i + 1}){${c ? `background-image:${url(c)};` : ''}${h ? 'animation:' + h.split(',').map(x => 'ce-' + x).join(',') + ';' : ''}${ek || ''}}`).join('\n') : `.av[data-ce="${id}"]{--ce:${url(svg(id))}}`;
    document.head.append(e);
  };

  window.Cerceve = {
    ids, svg, renk, hareketli: id => Object.hasOwn(K, id),
    // avatara fotoğrafı ve çerçeveyi giydir. photo: doğrulanmış veri adresi ya da ''; anim: ışık halkanın üstünde döner
    giy(node, { photo, frame, anim } = {}) {
      node.classList.toggle('ph', !!photo);
      if (photo) node.style.setProperty('--ph', `url("${photo}")`); else node.style.removeProperty('--ph');
      const on = known.has(frame);
      node.classList.toggle('fr', on); node.classList.toggle('anim', on && !!anim);
      if (on) node.dataset.ce = frame; else delete node.dataset.ce;
      if (on) stil(frame);
      const l = on && kat(frame), eski = node.querySelector(':scope>.cx');
      if (eski && (!l || eski.dataset.k !== frame)) eski.remove();
      if (l && !(eski && eski.isConnected && eski.dataset.k === frame)) { const x = document.createElement('s'); x.className = 'cx'; x.dataset.k = frame; x.setAttribute('aria-hidden', 'true'); x.innerHTML = '<s></s>'.repeat(l.length); node.append(x); }
      node.classList.toggle('kt', !!l);
    },
  };
})();
