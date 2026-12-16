// Açılış animasyonu: harfler ve logo ekrana dağılmış halde başlar, yaylanarak toplanır, cam parıltısı geçer;
// sonra yazı ana sayfadaki "Futbol Esiri" başlığının tam yerine, logo menüdeki topa kayar ve perde kalkar.
// Sekmede bir kez (sessionStorage): yenileyince ya da site içinde dolaşınca tekrar oynamaz.
// <body>'nin başında çalışır ki site bir an görünüp kaybolmasın. Sadece transform/opacity canlanır (tahtada ve telefonda akıcı).
(() => {
  try { if (sessionStorage.getItem('introShown')) return; sessionStorage.setItem('introShown', '1'); } catch (e) { return; }
  // Tasarım Stüdyosu'nda animasyonlar kapalıysa açılış da oynamaz
  if (document.documentElement.dataset.anim === 'off' || (window.Studio && Studio.preview)) return;
  // "Hareketi azalt" açıksa (Windows'ta Animasyon efektleri kapalı) uçuş/dönme yok: harfler yerinde belirir, parıltı ve geçiş kalır
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  // Dağılma: her parça ekranın rastgele bir yerinden, rastgele dönmüş gelir
  const fly = i => `--x:${rnd(-48, 48).toFixed(1)}vw;--y:${rnd(-42, 42).toFixed(1)}vh;--r:${rnd(-160, 160).toFixed(0)}deg;--d:${(i * 45 + rnd(0, 90)).toFixed(0)}ms`;
  const word = (w, k, cls) => `<span class="in-w ${cls}">${[...w].map((c, i) => `<span class="in-c" style="${fly(k + i)}">${c}</span>`).join('')}</span>`;
  const el = document.createElement('div');
  el.className = 'intro' + (calm ? ' calm' : ''); el.setAttribute('aria-hidden', 'true');
  el.innerHTML = `<i class="in-bg"></i><div class="in-box">
    <img class="in-c in-logo" src="favicon.svg" alt="" draggable="false" style="${fly(0)}">
    <div class="in-t">${word('Futbol', 1, 'in-a')} ${word('Esiri', 7, 'in-b')}</div>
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
    el.querySelector('.in-sh').animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
    if (seen(hero)) t.animate([{ transform: 'none' }, { transform: to(t, hero) }], ease);
    if (seen(dot)) logo.animate([{ transform: 'none', opacity: 1 }, { transform: to(logo, dot), opacity: 0 }], ease);
    // alttaki gerçek başlık aynı yerde: perde son anda kısa bir geçişle kalkar
    setTimeout(() => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }).finished.then(() => el.remove(), () => el.remove()), 640);
  };
  // Parçalar ~1,4 sn'de oturur, parıltı geçer, ardından site açılır. Dokunmak/tuş beklemeden geçer.
  setTimeout(close, 2300);
  el.addEventListener('pointerdown', close);
  addEventListener('keydown', close, { once: true });
})();
