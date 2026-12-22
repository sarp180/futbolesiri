// Oyun Salonu: her oyunun atari makinesi ve ekranındaki hareketli çizim.
// Çizim oyunun ne yaptırdığını gösterir (XOX'ta tahta, 60 Saniye'de kronometre, Lezzet Mezatı'nda hot dog).
// Anahtar = oyunun ikon adı (index.html GAMES / EXPLORE). Renkler salon.css'te, makinenin grubundan (data-c) gelir.
//   Art.cab(ikon, ad, cümle, etiket) → makinenin içi: ışıklı tabela, ekran, kollar (solda 1. oyuncu kırmızı, sağda 2. oyuncu mavi)
//   Art.group(ikon) → grup; Art.who(1|2) → oyuncu rozeti. Hareket sadece makinede .play varken oynar (salon.css, .an).
(() => {
  const W = '#fff', K = '#10201d', Y = '#ffc23d', R = '#ff4f5e', B = '#3b82f6', G = '#2fae66', S = '#f3c9a0', L = '#dfe7e2';
  const t = (x, y, s, txt, f = K) => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle" class="art-t">${txt}</text>`;
  const at = (x, y, k, g) => `<g transform="translate(${x} ${y}) scale(${k})">${g}</g>`;
  // hareketli parça: c = hareketin adı (salon.css @keyframes an-…), d = gecikme (sn)
  const an = (c, d, g) => `<g class="an an-${c}" style="--d:${d}s">${g}</g>`;
  // arma (60×70, orta nokta 0,0)
  const crest = (a, b) => `<path d="M-30-32Q0-24 30-32V4Q30 26 0 38Q-30 26-30 4Z" fill="${a}"/><path d="M0-28Q16-27 30-32V4Q30 26 0 38Z" fill="${b}"/>`;
  // futbolcu büstü (orta nokta 0,0); hair boşsa düz siluet
  const bust = (shirt, skin = S, hair = K) => `<path d="M-42 48Q-42 14-14 12H14Q42 14 42 48Z" fill="${shirt}"/><circle cy="-14" r="24" fill="${skin}"/>${hair ? `<path d="M-25-13Q-28-41 0-41T25-13Q14-19 9-28Q-6-17-25-13Z" fill="${hair}"/>` : ''}`;
  const pin = (f = R) => `<path d="M0 30C-10 14-24 4-24-13A24 24 0 0 1 24-13C24 4 10 14 0 30Z" fill="${f}"/><circle cy="-13" r="9" fill="${W}"/>`;
  const card = (x, y, w, h, f = W) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${f}"/>`;
  const cross = (x, y) => `<path d="M${x - 9} ${y - 9}l18 18M${x + 9} ${y - 9}l-18 18" stroke="${R}" stroke-width="7" stroke-linecap="round"/>`;
  const nought = (x, y) => `<circle cx="${x}" cy="${y}" r="10" fill="none" stroke="${B}" stroke-width="7"/>`;
  const cell = (x, y) => [81.5 + x * 39, 35.5 + y * 39];
  const A = {
    link: at(50, 74, 1.15, an('in-l', 0, crest(R, Y))) + at(190, 74, 1.15, an('in-r', .15, crest(B, W))) + at(120, 80, 1.15, an('pop', .7, bust(K))),
    gavel: `<rect x="42" y="124" width="92" height="14" rx="7" fill="${K}"/>` + an('swing', 0, `<g transform="rotate(-32 104 66)"><rect x="98" y="62" width="112" height="15" rx="7" fill="${S}"/><rect x="62" y="34" width="44" height="72" rx="8" fill="${K}"/><path d="M58 44h52v11H58zM58 85h52v11H58z" fill="${Y}"/></g>`) + an('pop', .9, `<circle cx="190" cy="106" r="33" fill="${Y}"/><circle cx="190" cy="106" r="26" fill="none" stroke="${K}" stroke-width="2.5" opacity=".35"/>` + t(190, 116, 28, '20₺')),
    cal: card(66, 26, 108, 104) + `<path d="M66 36a10 10 0 0 1 10-10h88a10 10 0 0 1 10 10v18H66z" fill="${R}"/><path d="M92 16v20M148 16v20" stroke="${K}" stroke-width="8" stroke-linecap="round"/>` + an('flip', .3, t(120, 116, 62, '?')),
    ask: at(120, 86, 1.45, bust(K, K, '')) + an('pop', .4, t(120, 86, 50, '?', Y)),
    shield: `<path d="M78 24Q120 36 162 24V76Q162 112 120 134Q78 112 78 76Z" fill="${W}"/>` + an('pop', .1, `<path d="M78 24Q98 30 120 30V56H78z" fill="${B}"/>`) + an('pop', .4, `<path d="M120 56h42v20q0 12-6 23h-36z" fill="${B}"/>`) + an('pop', .7, `<path d="M78 56h21v21H78zM120 99h21v21q-9 8-21 14z" fill="${R}"/>`) + an('pop', 1, `<path d="M99 77h21v22H99zM141 30v26h-21V30z" fill="${Y}"/>`),
    bomb: an('shake', 0, `<circle cx="110" cy="86" r="48" fill="${K}"/><rect x="126" y="34" width="28" height="22" rx="5" fill="${K}" transform="rotate(38 140 45)"/><path d="M148 38q14-22 34-10" fill="none" stroke="${S}" stroke-width="7" stroke-linecap="round"/><path d="M78 74q6-18 22-22" fill="none" stroke="${W}" stroke-width="7" stroke-linecap="round" opacity=".7"/>`) + an('spark', 0, `<path d="M190 8l5 14 15-3-9 12 11 10-15 1-3 15-9-12-13 7 4-15-12-8 15-3z" fill="${Y}"/>`),
    target: [[34, 50, R, Y], [77, 36, B, W], [120, 30, Y, K], [163, 36, W, G], [206, 50, K, R]].map(([x, y, a, b], i) => at(x, y, .62, an('pop', i * .16, crest(a, b)))).join('') + an('look', .8, `<circle cx="116" cy="94" r="29" fill="${W}" stroke="${K}" stroke-width="9"/><path d="M138 117l22 20" stroke="${K}" stroke-width="13" stroke-linecap="round"/>` + t(116, 107, 38, '5')),
    grid: `<g fill="${W}">${[0, 1, 2].map(y => [0, 1, 2].map(x => `<rect x="${64 + x * 39}" y="${18 + y * 39}" width="35" height="35" rx="6"/>`).join('')).join('')}</g>` + [[0, 0, 1], [2, 0, 0], [1, 1, 1], [0, 1, 0], [2, 2, 1]].map(([x, y, k], i) => an('pop', .1 + i * .36, (k ? cross : nought)(...cell(x, y)))).join(''),
    sort: [0, 1, 2].map(i => card(40, 18 + i * 40, 122, 34, i === 1 ? 'rgba(0,0,0,.22)' : W) + t(58, 44 + i * 40, 25, i + 1, i === 1 ? W : K) + (i === 1 ? '' : `<circle cx="86" cy="${35 + i * 40}" r="10" fill="${S}"/><rect x="104" y="${30 + i * 40}" width="44" height="10" rx="5" fill="${L}"/>`)).join('') + an('slot', .2, `<g transform="rotate(8 184 74)">${card(146, 50, 76, 46, Y)}${t(184, 85, 34, '?')}</g>`),
    bolt: [['A', 26, 24], ['B', 124, 24], ['C', 26, 82], ['D', 124, 82]].map(([c, x, y]) => card(x, y, 90, 46) + t(x + 22, y + 32, 26, c) + `<rect x="${x + 42}" y="${y + 18}" width="36" height="10" rx="5" fill="${L}"/>`).join('') + an('pop', .8, card(124, 24, 90, 46, G) + t(146, 56, 26, 'B', W) + `<path d="M172 48l8 9 16-19" fill="none" stroke="${W}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`),
    timer: `<rect x="108" y="6" width="24" height="16" rx="4" fill="${K}"/><path d="M164 32l10 10" stroke="${K}" stroke-width="10" stroke-linecap="round"/><circle cx="120" cy="82" r="56" fill="${K}"/><circle cx="120" cy="82" r="45" fill="${W}"/><g class="an an-turn" style="transform-origin:120px 82px;transform-box:view-box"><path d="M120 82V37a45 45 0 0 1 43 58z" fill="${Y}"/></g>` + t(120, 98, 44, '60'),
    smile: an('bob', 0, `<circle cx="82" cy="82" r="44" fill="${Y}"/><path d="M60 84q22 40 44 0z" fill="${K}"/><path d="M62 70q7-10 14 0M88 70q7-10 14 0" fill="none" stroke="${K}" stroke-width="6" stroke-linecap="round"/>`) + an('bob', .3, `<path d="M136 108L130 58l19 16 17-28 17 28 19-16-6 50z" fill="${W}"/><rect x="136" y="112" width="60" height="12" rx="5" fill="${W}"/><g fill="${R}"><circle cx="166" cy="96" r="7"/><circle cx="148" cy="98" r="4"/><circle cx="184" cy="98" r="4"/></g>`),
    scale: an('in-l', 0, `<g transform="rotate(-5 72 76)">${card(32, 24, 78, 104)}${at(71, 84, .85, bust(R))}</g>`) + an('in-r', .15, `<g transform="rotate(5 168 76)">${card(130, 24, 78, 104)}${at(169, 84, .85, bust(B, '#c98d5e'))}</g>`) + an('pop', .7, `<circle cx="120" cy="76" r="23" fill="${K}"/>` + t(120, 87, 31, '?', Y)),
    search: at(50, 92, .9, bust(K, K, '')) + `<path d="M96 82h118" stroke="${W}" stroke-width="5" stroke-dasharray="2 10" stroke-linecap="round"/>` + at(116, 78, .66, an('pop', .1, crest(R, Y))) + at(163, 78, .66, an('pop', .5, crest(B, W))) + an('pop', .9, `<circle cx="209" cy="80" r="21" fill="${Y}"/>` + t(209, 91, 30, '?')),
    map: `<path d="M34 38l56-14v92l-56 14z" fill="${W}"/><path d="M90 24l58 14v92l-58-14z" fill="${L}"/><path d="M148 38l58-14v92l-58 14z" fill="${W}"/><path d="M34 92q30-22 56-6t58-8 58 2" fill="none" stroke="${G}" stroke-width="9" opacity=".75"/><path d="M58 60h.1M84 74q20 18 48 8" fill="none" stroke="${K}" stroke-width="5" stroke-dasharray="1 11" stroke-linecap="round"/>` + at(152, 62, 1.15, an('drop', .2, pin())),
    pin: `<path d="M22 132V74h36v58zM64 132V50h34v82z" fill="${W}"/><path d="M146 132V60h32v72zM184 132V82h34v50z" fill="${L}"/><path d="M98 132l14-44h16l18 44z" fill="${K}"/><path d="M120 94v8M121 110v12" stroke="${W}" stroke-width="4"/><path fill="${B}" d="M30 84h8v10h-8zM43 84h8v10h-8zM72 60h7v10h-7zM84 60h7v10h-7zM72 80h7v10h-7zM84 80h7v10h-7zM154 70h7v10h-7zM165 70h7v10h-7zM193 92h7v10h-7zM205 92h7v10h-7z"/><rect x="14" y="130" width="212" height="8" rx="4" fill="${K}"/>` + at(121, 46, 1.35, an('drop', .2, pin())),
    food: an('bob', 0, `<g transform="rotate(-9 120 80)"><rect x="34" y="46" width="172" height="46" rx="23" fill="#f0b76a"/><rect x="20" y="58" width="200" height="40" rx="20" fill="#c5432f"/><path class="an an-draw" pathLength="1" d="M40 76q10-14 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" fill="none" stroke="${Y}" stroke-width="7" stroke-linecap="round"/><path d="M34 90h172q-2 34-32 34H66q-30 0-32-34z" fill="#e09a45"/></g>`),
  };
  const GROUPS = { hizli: ['grid', 'bolt', 'smile', 'timer', 'bomb'], bilgi: ['link', 'ask', 'shield', 'search', 'target'], plan: ['gavel', 'sort', 'scale', 'map', 'cal'], dis: ['pin', 'food'] };
  window.Art = {
    GROUPS,
    group: k => Object.keys(GROUPS).find(g => GROUPS[g].includes(k)) || 'plan',
    cab: (k, title, line, tag = 'span') => `<${tag} class="cab-s"><span>${title}</span></${tag}><span class="cab-v" aria-hidden="true"><svg viewBox="0 0 240 150">${A[k] || A.ask}</svg></span>`
      + `<span class="cab-p" aria-hidden="true"><i class="joy"></i><i class="bt"></i><i class="bt"></i><i class="bt b2"></i><i class="bt b2"></i><i class="joy j2"></i></span><span class="cab-b">${line || '<i class="coin" aria-hidden="true"></i>'}</span>`,
    who: n => `<i class="pno pno${n}" aria-hidden="true">${n}</i>`,
  };
})();
