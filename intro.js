// Açılış animasyonu. Ana tasarımda (Oyun Salonu): sönük tabelanın önünde zincire vurulmuş top sallanır, zinciri koparıp yere düşer,
// çarpınca tabela yanar, top sekip "Futbol"un o'suna oturur; sonra yazı başlığa, top menüdeki logoya gider ve makineler sırayla açılır.
// Eski düzenlerde: harfler ve logo ekrana dağılmış halde başlar, yaylanarak toplanır, cam parıltısı geçer;
// sonra yazı ana sayfadaki "Futbol Esiri" başlığının tam yerine, logo menüdeki topa kayar ve perde kalkar.
// Sekmede bir kez (sessionStorage): yenileyince ya da site içinde dolaşınca tekrar oynamaz.
// <body>'nin başında çalışır ki site bir an görünüp kaybolmasın. Sadece transform/opacity canlanır (tahtada ve telefonda akıcı).
(() => {
  if (/^(akis|petek)$/.test(document.documentElement.dataset.sahne)) return; // Akış ve Petek'in kendi açılışı var: akis.js, petek.js
  if (document.documentElement.dataset.layout === 'salon') {
    // Ana tasarımın açılışı sahne.js'te. Burada yalnızca bekleme ekranının rengi seçilir: açılış oynayacaksa onun koyu zemini (sahne.css, .ilk)
    try { if (!sessionStorage.getItem('introShown') && document.documentElement.dataset.anim !== 'off' && !matchMedia('(prefers-reduced-motion: reduce)').matches) document.documentElement.classList.add('ilk'); } catch (e) {}
    return;
  }
  try { if (sessionStorage.getItem('introShown')) return; sessionStorage.setItem('introShown', '1'); } catch (e) { return; }
  // Tasarım Stüdyosu'nda animasyonlar kapalıysa açılış da oynamaz
  if (document.documentElement.dataset.anim === 'off' || (window.Studio && Studio.preview)) return;
  // "Hareketi azalt" açıksa (Windows'ta Animasyon efektleri kapalı) uçuş/dönme yok: harfler yerinde belirir, parıltı ve geçiş kalır
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // tabela yazısında o harfinin ölçüsü (yazı boyuna göre): topun çapı ve taban çizgisine oturması
  const CAP = .92, DY = -.115, slotD = fs => fs * .47;
  const rnd = (a, b) => a + Math.random() * (b - a);
  if (document.documentElement.dataset.layout === 'salon') return salon();
  // Dağılma: her parça ekranın rastgele bir yerinden, rastgele dönmüş gelir
  const fly = i => `--x:${rnd(-48, 48).toFixed(1)}vw;--y:${rnd(-42, 42).toFixed(1)}vh;--r:${rnd(-160, 160).toFixed(0)}deg;--d:${(i * 45 + rnd(0, 90)).toFixed(0)}ms`;
  // Her tasarım düzeninin kendi açılışı var; Midnight ve tahta dağılıp toplanan harfleri kullanır
  const lay = { arctic: 1, arena: 1, dashboard: 1 }[document.documentElement.dataset.layout] ? document.documentElement.dataset.layout : 'mid';
  const sty = i => lay === 'mid' ? fly(i) : `--i:${i}`;
  const word = (w, k, cls) => `<span class="in-w ${cls}">${[...w].map((c, i) => `<span class="in-c" style="${sty(k + i)}">${c}</span>`).join('')}</span>`;
  const title = `<div class="in-t">${word('Futbol', 1, 'in-a')} ${word('Esiri', 7, 'in-b')}</div>`;
  const logoImg = `<img class="in-c in-logo" src="favicon.svg" alt="" draggable="false" style="${sty(0)}">`;
  const extra = {
    // Arctic: harfler ince bir çizginin altından süzülür, çizgi soldan sağa çizilir
    arctic: `<i class="in-bg"></i><div class="in-box">${logoImg}${title}<i class="in-ln"></i><span class="in-k">Futbol bilgi oyunları</span></div>`,
    // Arena: stadyum ışıkları yanar, saha çizgileri çizilir, başlık tabelaya düşer
    arena: `<i class="in-bg"></i><i class="in-fl in-fl1"></i><i class="in-fl in-fl2"></i>
      <svg class="in-pitch" viewBox="0 0 1050 680" preserveAspectRatio="xMidYMid meet"><rect x="25" y="25" width="1000" height="630" pathLength="1"/><path d="M525 25v630" pathLength="1"/><circle cx="525" cy="340" r="92" pathLength="1"/><path d="M25 138h165v404H25M1025 138H860v404h165" pathLength="1"/></svg>
      <div class="in-box">${logoImg}${title}<span class="in-bar"><b>Maç günü</b></span></div>`,
    // Dashboard: panel iskeleti kayarak kurulur, başlık yazılır, yükleme çubuğu dolar
    dashboard: `<i class="in-bg"></i><i class="in-sk in-sk1"></i><i class="in-sk in-sk2"></i><i class="in-sk in-sk3"></i>
      <div class="in-box">${logoImg}${title}<span class="in-load"><i></i></span><span class="in-k">Oyun merkezi hazırlanıyor</span></div>`
  }[lay];
  const el = document.createElement('div');
  el.className = 'intro in-' + lay + (calm ? ' calm' : ''); el.setAttribute('aria-hidden', 'true');
  el.innerHTML = extra || `<i class="in-bg"></i><div class="in-box">
    ${logoImg}
    ${title}
    <i class="in-sh"><i class="in-sheen"></i></i></div>`;
  document.body.prepend(el);
  const t = el.querySelector('.in-t'), logo = el.querySelector('.in-logo');
  // FLIP: a'yı b'nin kutusuna taşıyan dönüşüm
  const to = (a, b) => {
    const r = a.getBoundingClientRect(), s = b.getBoundingClientRect();
    return `translate(${s.left + s.width / 2 - (r.left + r.width / 2)}px,${s.top + s.height / 2 - (r.top + r.height / 2)}px) scale(${s.width / r.width})`;
  };
  const seen = x => { const r = x && x.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight; };
  let gone = false;
  const close = () => {
    if (gone) return; gone = true;
    const hero = document.querySelector('#app .hero-t'), dot = document.querySelector('#app .brand .logo');
    const ease = { duration: 700, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' };
    // Kararmalar JS ile: sitenin "hareketi azalt" kuralı CSS geçişlerini kapatıyor
    el.classList.add('out');
    el.querySelector('.in-bg').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, easing: 'cubic-bezier(.22,.8,.24,1)', fill: 'forwards' });
    el.querySelectorAll('.in-sh,.in-ln,.in-k,.in-bar,.in-load,.in-pitch,.in-fl,.in-sk').forEach(x => x.animate([{ opacity: getComputedStyle(x).opacity }, { opacity: 0 }], { duration: 300, fill: 'forwards' }));
    if (seen(hero)) t.animate([{ transform: 'none' }, { transform: to(t, hero) }], ease);
    if (seen(dot)) logo.animate([{ transform: 'none', opacity: 1 }, { transform: to(logo, dot), opacity: 0 }], ease);
    // alttaki gerçek başlık aynı yerde: perde son anda kısa bir geçişle kalkar
    setTimeout(() => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove()), 640);
  };
  // Parçalar ~1,4 sn'de oturur, parıltı geçer, ardından site açılır. Dokunmak/tuş beklemeden geçer.
  setTimeout(close, { arctic: 1900, arena: 2400, dashboard: 2200 }[lay] || 2300);
  el.addEventListener('pointerdown', close);
  addEventListener('keydown', close, { once: true });

  function salon() {
    const root = document.documentElement, H = innerHeight || 1, W = innerWidth || 1;
    const BALL = '<svg viewBox="-100 -100 200 200">' + /*BALL*/'<clipPath id="inb"><circle r="96"/></clipPath><circle r="100" fill="#10201d"/><g clip-path="url(#inb)"><circle r="92" fill="#fff6df"/><path d="M0 -37L35.19 -11.43L21.75 29.93L-21.75 29.93L-35.19 -11.43ZM0 -66L29.59 -78.62L33.1 -107L-33.1 -107L-29.59 -78.62ZM62.77 -20.4L83.91 3.85L111.99 -1.59L91.53 -64.54L65.62 -52.44ZM38.79 53.4L22.27 80.99L36.11 106.02L89.67 67.11L70.15 46.21ZM-38.79 53.4L-70.15 46.21L-89.67 67.11L-36.11 106.02L-22.27 80.99ZM-62.77 -20.4L-65.62 -52.44L-91.53 -64.54L-111.99 -1.59L-83.91 3.85Z" fill="#10201d" stroke="#10201d" stroke-width="7" stroke-linejoin="round"/><path d="M0 -34L0 -72M32.34 -10.51L68.48 -22.25M19.98 27.51L42.32 58.25M-19.98 27.51L-42.32 58.25M-32.34 -10.51L-68.48 -22.25M29.59 -78.62L65.62 -52.44M83.91 3.85L70.15 46.21M22.27 80.99L-22.27 80.99M-70.15 46.21L-83.91 3.85M-65.62 -52.44L-29.59 -78.62" fill="none" stroke="#10201d" stroke-width="9"/></g><circle r="95" fill="none" stroke="#10201d" stroke-width="10"/>' + '</svg>';
    const LINK = '<svg width="40" height="100%"><defs><pattern id="ink" width="40" height="46" patternUnits="userSpaceOnUse"><rect x="11" y="4" width="18" height="30" rx="9" fill="none" stroke="#c9b98a" stroke-width="6"/><path d="M20 30v14" stroke="#a39363" stroke-width="7" stroke-linecap="round"/><path d="M20 -2v8" stroke="#a39363" stroke-width="7" stroke-linecap="round"/></pattern></defs><rect width="40" height="100%" fill="url(#ink)"/></svg>';
    const word = (w, c) => '<span class="' + c + '">' + [...w].map((x, i) => '<i' + (c === 'sn-a' && i === 4 ? ' class="sn-o"' : '') + '>' + x + '</i>').join('') + '</span>';
    const el = document.createElement('div');
    el.className = 'intro in-salon'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = '<div class="sn-bg"></div><div class="sn-st"><i class="sn-lt"></i><i class="sn-rg"></i><div class="sn-t">' + word('Futbol', 'sn-a') + ' ' + word('Esiri', 'sn-b') + '</div>'
      + '<div class="sn-sw"><div class="sn-ch">' + LINK + '</div><div class="sn-bl">' + BALL + '</div></div></div><div class="sn-x"><div class="sn-y"><div class="sn-bl">' + BALL.replace(/inb/g, 'inb2') + '</div></div></div>';
    document.body.prepend(el);
    root.classList.add('introing', 'intro-t');
    const $ = s => el.querySelector(s), later = [], at = (ms, fn) => later.push(setTimeout(fn, ms));
    const st = $('.sn-st'), sw = $('.sn-sw'), bx = $('.sn-x'), by = $('.sn-y'), bl = by.firstChild, t = $('.sn-t'), slot = $('.sn-o'), chars = [...t.querySelectorAll('i')];
    const D = Math.max(92, Math.min(H * .19, W * .3)), L = H * .5, floor = H * .84;
    el.style.setProperty('--D', D + 'px'); el.style.setProperty('--L', L + 'px'); el.style.setProperty('--F', floor + 'px');
    const an = (x, k, o) => x.animate(k, Object.assign({ fill: 'both' }, o));
    const mid = r => [r.left + r.width / 2, r.top + r.height / 2];
    let gone = false;
    const finish = () => { root.classList.remove('introing', 'intro-t'); el.remove(); };
    const skip = () => { if (gone) return; gone = true; later.forEach(clearTimeout); root.classList.remove('introing', 'intro-t'); an(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).finished.then(finish, finish); };
    el.addEventListener('pointerdown', skip); addEventListener('keydown', skip, { once: true });

    // tabela harfi: göz kırparak yanar, çarpmanın etkisiyle zıplar
    const lightUp = from => chars.forEach(c => {
      const d = Math.abs(mid(c.getBoundingClientRect())[0] - from) / W * 620;
      an(c, [{ opacity: .1 }, { opacity: 1, offset: .12 }, { opacity: .2, offset: .24 }, { opacity: 1, offset: .36 }, { opacity: 1 }], { duration: 420, delay: d });
      c.style.setProperty('--on', '1'); c.animate([{ transform: 'none', easing: 'cubic-bezier(.2,.7,.4,1)' }, { transform: 'translateY(-.24em)', offset: .35, easing: 'cubic-bezier(.6,0,.8,.4)' }, { transform: 'none', offset: .75 }, { transform: 'scaleY(.93)', offset: .86 }, { transform: 'none' }], { duration: 460, delay: d });
    });

    if (calm) { // hareket azaltılmışsa: sallanma ve düşüş yok, tabela yanar ve site açılır
      sw.remove(); bx.remove(); slot.classList.add('txt'); chars.forEach(c => c.style.setProperty('--on', '1'));
      an(t, [{ opacity: 0 }, { opacity: 1 }], { duration: 500 }); at(1300, skip); return;
    }

    const T1 = 1300, T2 = 1700, T3 = 1950, T4 = 2590, T5 = 3050;
    // 1) sarkaç: soldan gelir, sönerek durur
    const sine = 'cubic-bezier(.42,0,.58,1)';
    an(sw, [{ transform: 'rotate(-82deg)', easing: sine }, { transform: 'rotate(38deg)', offset: .4, easing: sine }, { transform: 'rotate(-19deg)', offset: .68, easing: sine }, { transform: 'rotate(7deg)', offset: .87, easing: sine }, { transform: 'rotate(0)' }], { duration: T1 });
    // 2) top iki kez asılır, zincir gerilir
    at(T1, () => sw.animate([{ transform: 'none' }, { transform: 'translateY(2.4vh)', offset: .3 }, { transform: 'translateY(.4vh)', offset: .5 }, { transform: 'translate(-3px,4vh)', offset: .8 }, { transform: 'translate(3px,4.4vh)', offset: .9 }, { transform: 'translateY(4.8vh)' }], { duration: T2 - T1, easing: 'ease-in-out', fill: 'forwards' }));
    // 3) zincir kopar: uç yukarı savrulur, halkalar saçılır, top düşer
    at(T2, () => {
      sw.querySelector('.sn-bl').style.visibility = 'hidden';
      const y0 = L + H * .048; // topun koptuğu andaki merkezi
      bx.style.visibility = 'visible';
      an(bx, [{ transform: 'translateX(' + W / 2 + 'px)' }, { transform: 'translateX(' + W / 2 + 'px)' }], { duration: 1 });
      an(by, [{ transform: 'translateY(' + y0 + 'px)' }, { transform: 'translateY(' + (floor - D / 2) + 'px)' }], { duration: T3 - T2, easing: 'cubic-bezier(.5,.05,.9,.55)' });
      an(sw.querySelector('.sn-ch'), [{ transform: 'none' }, { transform: 'translateY(-60%) rotate(9deg)', offset: .5 }, { transform: 'translateY(-130%) rotate(-6deg)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
      for (let i = 0; i < 7; i++) {
        const c = document.createElement('i'), vx = rnd(-.55, .55) * Math.min(W, 1200), vy = -rnd(.35, .95) * H, g = 2.6 * H, spin = rnd(-900, 900), k = [];
        c.className = 'sn-l'; st.append(c);
        for (let j = 0; j <= 14; j++) { const s = j / 14 * .95; k.push({ transform: 'translate(' + (W / 2 + vx * s) + 'px,' + (y0 - D * .62 + vy * s + g * s * s / 2) + 'px) rotate(' + spin * s + 'deg)' }); }
        k[14].opacity = 0; k[11].opacity = 1;
        c.animate(k, { duration: 950, fill: 'forwards' });
      }
    });
    // 4) yere çarpar: ezilir, ışık yayılır, tabela ortadan kenarlara yanar; top sekip o harfinin yerine oturur
    at(T3, () => {
      lightUp(W / 2);
      an($('.sn-lt'), [{ opacity: 0, transform: 'scale(.3)' }, { opacity: 1, transform: 'scale(1)', offset: .3 }, { opacity: .55, transform: 'scale(1)' }], { duration: 700, easing: 'ease-out' });
      an($('.sn-rg'), [{ opacity: 1, transform: 'scale(.1)' }, { opacity: 0, transform: 'scale(1)' }], { duration: 620, easing: 'cubic-bezier(.1,.7,.3,1)' });
      st.animate([{ transform: 'none' }, { transform: 'translateY(9px)' }, { transform: 'translateY(-5px)' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 260 });
      const r = slot.getBoundingClientRect(), o = $('.sn-a').getBoundingClientRect(), fs = parseFloat(getComputedStyle(t).fontSize);
      const k = slotD(fs) / D, sx = r.left + r.width / 2, sy = o.bottom - (o.height - fs * CAP) / 2 - slotD(fs) / 2 + fs * DY, dur = T4 - T3;
      an(bx, [{ transform: 'translateX(' + W / 2 + 'px)' }, { transform: 'translateX(' + W / 2 + 'px)', offset: .12 }, { transform: 'translateX(' + sx + 'px)' }], { duration: dur });
      an(by, [{ transform: 'translateY(' + (floor - D / 2) + 'px)' }, { transform: 'translateY(' + (floor - D / 2) + 'px)', offset: .12, easing: 'cubic-bezier(.15,.6,.45,1)' }, { transform: 'translateY(' + (sy - H * .2) + 'px)', offset: .62, easing: 'cubic-bezier(.55,0,.85,.45)' }, { transform: 'translateY(' + sy + 'px)' }], { duration: dur });
      an(bl, [{ transform: 'none' }, { transform: 'translateY(13%) scale(1.22,.74)', offset: .07 }, { transform: 'scale(.92,1.1)', offset: .16 }, { transform: 'scale(' + k + ') rotate(720deg)' }], { duration: dur });
      later.k = k; later.p = [sx, sy];
    });
    at(T4, () => { // oturunca bütün yazı bir kez dalgalanır
      const k = later.k;
      an(bl, [{ transform: 'scale(' + k * 1.16 + ',' + k * .8 + ')' }, { transform: 'scale(' + k * .95 + ',' + k * 1.07 + ')', offset: .5 }, { transform: 'scale(' + k + ')' }], { duration: 260 });
      chars.forEach((c, i) => c.animate([{ transform: 'none' }, { transform: 'translateY(.05em)' }, { transform: 'none' }], { duration: 240, delay: Math.abs(i - 4) * 26, easing: 'ease-out' }));
    });
    // 5) perde: yazı ana sayfadaki başlığa, top logoya; makineler o sırada açılmaya başlar
    at(T5, () => {
      if (gone) return; gone = true;
      const hero = document.querySelector('#app .hero-t'), dot = document.querySelector('#app .brand .logo'), ok = x => { const r = x && x.getBoundingClientRect(); return r && r.width && r.bottom > 0 && r.top < innerHeight; };
      if (!ok(hero)) return gone = false, skip();
      root.classList.remove('introing');
      const ease = { duration: 720, easing: 'cubic-bezier(.65,0,.2,1)' };
      an($('.sn-bg'), [{ opacity: 1 }, { opacity: 0 }], { duration: 520, easing: 'ease-out' });
      ['.sn-lt', '.sn-rg'].forEach(s => an($(s), [{ opacity: getComputedStyle($(s)).opacity }, { opacity: 0 }], { duration: 260 }));
      slot.classList.add('txt'); an(slot, [{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
      // her kelime kendi yerine: başlık dar ekranda iki satıra bölünebilir
      const em = hero.querySelector('em');
      const box = n => { if (n === em) return em.getBoundingClientRect(); const q = document.createRange(); q.setStart(hero.firstChild, 0); q.setEnd(hero.firstChild, 6); return q.getBoundingClientRect(); };
      [['.sn-a', hero.firstChild], ['.sn-b', em]].forEach(([s, n]) => {
        const a = $(s).getBoundingClientRect(), b = box(n), A = mid(a), B = mid(b);
        an($(s), [{ transform: 'none' }, { transform: 'translate(' + (B[0] - A[0]) + 'px,' + (B[1] - A[1]) + 'px) scale(' + b.width / a.width + ')' }], ease);
      });
      const [sx, sy] = later.p, k = later.k;
      if (ok(dot)) {
        const r = dot.getBoundingClientRect(), q = mid(r);
        an(bx, [{ transform: 'translateX(' + sx + 'px)' }, { transform: 'translateX(' + (q[0] - r.width * .08) + 'px)' }], ease);
        an(by, [{ transform: 'translateY(' + sy + 'px)' }, { transform: 'translateY(' + (q[1] + r.height * .09) + 'px)' }], Object.assign({}, ease, { easing: 'cubic-bezier(.3,-.35,.3,1)' }));
        an(bl, [{ transform: 'scale(' + k + ')' }, { transform: 'scale(' + r.width * .6 / D + ') rotate(-540deg)' }], ease);
      }
      setTimeout(() => { root.classList.remove('intro-t'); an(el, [{ opacity: 1 }, { opacity: 0 }], { duration: 140 }).finished.then(finish, finish); }, 720);
    });
  }
})();
