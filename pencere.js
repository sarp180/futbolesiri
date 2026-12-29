/* Pencere: açılır pencerelerin ve bildirimlerin kapanışı, telefonda alttan açılan panelin sürüklenmesi.
   kaldir(el): el.remove() yerine kullanılır. Öğe hemen devre dışı kalır (dokunuş alttakine geçer),
   geldiği yöne doğru kısa bir hareketle kaybolur, sonra silinir. */
window.Pencere = (() => {
  const sakin = () => matchMedia('(prefers-reduced-motion:reduce)').matches || document.documentElement.dataset.anim === 'off';
  const CIK = 'cubic-bezier(.4,0,.8,.4)', GEL = 'cubic-bezier(.32,.72,0,1)';

  function kaldir(el) {
    if (!el || !el.isConnected || 'gidiyor' in el.dataset) return;
    el.dataset.gidiyor = ''; el.inert = true; el.style.pointerEvents = 'none';
    const az = sakin(), bildirim = el.classList.contains('inv-toast'), ms = az ? 120 : 190, kutu = !bildirim && !el.classList.contains('inv-menu') && el.firstElementChild;
    const git = (e, t) => { const c = getComputedStyle(e); e.animate([{ transform: c.transform, opacity: c.opacity }, { transform: az ? c.transform : t, opacity: 0 }], { duration: ms, easing: CIK, fill: 'forwards' }); };
    if (kutu) {
      el.animate([{ opacity: getComputedStyle(el).opacity }, { opacity: 0 }], { duration: ms, easing: 'ease-in', fill: 'forwards' });
      git(kutu, el.classList.contains('yn-ov') ? 'translateX(72px)' : el.classList.contains('zoom') ? 'scale(.92)' : 'translateY(32px) scale(.95)');
    } else git(el, bildirim ? 'translateX(48px)' : 'translateY(-6px) scale(.97)');
    setTimeout(() => {
      // kalan bildirimler boşalan yere zıplamaz, kayar
      const kalan = bildirim && !az ? [...el.parentNode ? el.parentNode.children : []].filter(k => k !== el).map(k => [k, k.getBoundingClientRect().top]) : [];
      el.remove();
      kalan.forEach(([k, y]) => { const f = y - k.getBoundingClientRect().top; if (Math.abs(f) > 1) k.animate([{ transform: `translateY(${f}px)` }, { transform: 'none' }], { duration: 260, easing: GEL }); });
    }, ms);
  }

  /* Alttan açılan panel: üst şeridinden tutulup aşağı çekilir. Parmağı birebir izler, yukarıda direnir;
     bırakınca hızına göre kapanır ya da geri oturur. Açılırken de tutulabilir. */
  function surukle(panel, tut, { acik, kapat, perde }) {
    const dik = matchMedia('(max-aspect-ratio:1/1)');
    let d = null, temizle = 0;
    const koy = y => { panel.style.transform = `translateY(${y}px)`; perde.style.opacity = Math.max(0, 1 - Math.max(0, y) / d.h); };
    const bitir = ms => {
      const ek = sakin() ? 'none' : '';
      panel.style.transition = ms ? ek || `transform ${ms}ms cubic-bezier(.2,.55,.45,1),visibility 0s linear ${ms}ms` : ek; perde.style.transition = ms ? ek || `opacity ${ms}ms linear` : ek;
      panel.style.transform = perde.style.opacity = '';
      if (ms) kapat();
      clearTimeout(temizle); temizle = setTimeout(() => { panel.style.transition = perde.style.transition = ''; }, (ms || 0) + 40);
    };
    tut.addEventListener('pointerdown', e => {
      if (d || !dik.matches || !acik() || (e.button && e.pointerType === 'mouse') || e.target.closest('.fx-x')) return;
      d = { id: e.pointerId, x0: e.clientX, y0: e.clientY, bas: 0, h: panel.offsetHeight + 48, iz: [], on: false };
    });
    tut.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return; const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (!d.on) {
        if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) { d = null; return; }
        if (Math.abs(dy) < 8) return;
        clearTimeout(temizle); d.on = true; d.y0 = e.clientY; d.bas = new DOMMatrix(getComputedStyle(panel).transform).m42;
        try { tut.setPointerCapture(d.id); } catch (_) {} if (window.Basma) Basma.vazgec(d.id);
        panel.style.transition = perde.style.transition = 'none';
      }
      let y = d.bas + e.clientY - d.y0; if (y < 0) y = -(-y * d.h * .4) / (d.h + 4 * -y);
      d.iz.push([performance.now(), y]); while (d.iz.length > 2 && performance.now() - d.iz[0][0] > 90) d.iz.shift(); koy(y);
    });
    const birak = e => {
      if (!d || e.pointerId !== d.id) return; const k = d; if (!k.on) { d = null; return; }
      const [a, b] = [k.iz[0], k.iz[k.iz.length - 1]], v = performance.now() - b[0] > 80 ? 0 : (b[1] - a[1]) / Math.max(1, b[0] - a[0]); // px/ms
      d = null;
      if (e.type === 'pointerup' && b[1] + v * 99 > k.h * .38) bitir(Math.round(Math.max(130, Math.min(340, (k.h - b[1]) / Math.max(v, 1.6))))); else bitir(0);
      const yut = c => { c.stopImmediatePropagation(); c.preventDefault(); }; addEventListener('click', yut, true); setTimeout(() => removeEventListener('click', yut, true), 30); // sürükleme sekmeye basma sayılmaz
    };
    tut.addEventListener('pointerup', birak); tut.addEventListener('pointercancel', birak);
  }
  return { kaldir, surukle };
})();
