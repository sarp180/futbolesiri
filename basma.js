/* Basma: bütün tuşlarda ortak dokunma davranışı.
   1) Parmak değer değmez tuşa "basili" sınıfı gelir; parmak tuştan çıkınca kalkar, dönünce yeniden gelir.
   2) Tarayıcı, ekranda ikinci bir parmak varken "click" üretmez. Aynı tahtada iki kişi birlikte basınca
      ikisinin de dokunuşu kayboluyordu; o click burada tamamlanır, tek parmakta tarayıcınınki kullanılır. */
window.Basma = (() => {
  const TUS = 'button,[role=button],a[href],summary', PAY = 10, KAYMA = 30;
  const GIZLI = '.yk-t,.ks-b'; // aynı ekranda gizli seçim: basılan tuş belli olmaz
  const basan = new Map(), verilen = new WeakMap();
  let parmak = 0;
  const icinde = (el, e, pay) => { const r = el.getBoundingClientRect(); return e.clientX >= r.left - pay && e.clientX <= r.right + pay && e.clientY >= r.top - pay && e.clientY <= r.bottom + pay; };
  const isaretle = (b, on) => { if (b.gizli || b.on === on) return; b.on = on; b.el.classList.toggle('basili', on || [...basan.values()].some(o => o !== b && o.el === b.el && o.on)); };
  const birak = (id, b) => { basan.delete(id); isaretle(b, false); if (b.dok) parmak = Math.max(0, parmak - 1); };

  addEventListener('pointerdown', e => {
    if (basan.has(e.pointerId)) birak(e.pointerId, basan.get(e.pointerId));
    const dok = e.pointerType === 'touch'; if (!dok && e.button) return;
    const el = e.target.closest ? e.target.closest(TUS) : null;
    if (dok && e.isPrimary) { basan.forEach((b, id) => { if (b.dok) birak(id, b); }); parmak = 0; } // ilk parmak: önceden takılı kalan kayıt varsa silinir
    if (dok) { parmak++; if (parmak > 1) basan.forEach(b => { b.cok = true; }); }
    if (!el && !dok) return;
    const b = { el: el || document.documentElement, hedef: e.target, dok, x: e.clientX, y: e.clientY, cok: dok && parmak > 1, on: false, gizli: !el || el.disabled || el.matches(GIZLI), tus: !!el && !el.disabled };
    basan.set(e.pointerId, b); if (el) verilen.delete(el); isaretle(b, true);
  }, true);

  addEventListener('pointermove', e => { const b = basan.get(e.pointerId); if (b && b.tus) isaretle(b, icinde(b.el, e, PAY)); }, { capture: true, passive: true });

  addEventListener('pointerup', e => {
    const b = basan.get(e.pointerId); if (!b) return; birak(e.pointerId, b);
    const yol = Math.hypot(e.clientX - b.x, e.clientY - b.y);
    if (!b.dok || !b.tus || b.vaz || !(b.cok || yol > PAY) || yol > KAYMA && !b.cok || !icinde(b.el, e, PAY)) return;
    // tarayıcı yine de click üretirse o geçerli olur, ikinci kez basılmış sayılmaz
    b.bitti = false; const dinle = c => { if (c.isTrusted && b.el.contains(c.target)) b.bitti = true; }; addEventListener('click', dinle, true);
    setTimeout(() => {
      removeEventListener('click', dinle, true); if (b.bitti || !b.el.isConnected || b.el.disabled) return;
      const h = b.hedef.isConnected && b.el.contains(b.hedef) ? b.hedef : b.el; verilen.set(b.el, performance.now());
      h.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, view: window, detail: 1, clientX: e.clientX, clientY: e.clientY }));
    }, 0);
  }, true);
  addEventListener('pointercancel', e => { const b = basan.get(e.pointerId); if (b) birak(e.pointerId, b); }, true);
  addEventListener('click', e => {
    if (!e.isTrusted || !e.detail || !e.target.closest) return; const el = e.target.closest(TUS), t = el && verilen.get(el);
    if (t !== undefined && t !== null && performance.now() - t < 700) { verilen.delete(el); e.stopImmediatePropagation(); e.preventDefault(); }
  }, true);
  addEventListener('blur', () => { basan.forEach((b, id) => birak(id, b)); parmak = 0; });
  document.addEventListener('touchstart', () => {}, { passive: true }); // iPhone :active'i yalnız bununla uygular

  /* sürükleme başladıysa o parmak artık tuşa basmıyordur */
  const vazgec = id => { const b = basan.get(id); if (b) { b.vaz = true; isaretle(b, false); b.gizli = true; } };
  return { vazgec };
})();
