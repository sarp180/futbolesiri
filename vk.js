// Sitenin klavyesi (akıllı tahta, tablet): cevap yazılan oyunlarda ekranın altına yapışık Türkçe Q klavye.
// Yeri aranmaz: açılınca oyun (#app) klavyenin üstünde kalan alana sığar (--kb), bu yüzden hiçbir şeyi örtmez.
// Başlığından tutup sağa sola kaydırılır (tahtada hangi oyuncu yazıyorsa onun önüne); Küçük / Orta / Büyük boyu var.
// Futbolcu önerileri (mp/ui.js MP.ac) klavyenin üst şeridinde çıkar.
// Açıkken kutulara inputmode="none" verilir, cihazın kendi klavyesi açılmaz.
// Tercihler cihazda saklanır: fe.vk (açık / kapalı), fe.vkyer (yatay yer ve boy). Varsayılan: büyük dokunmatik ekranda açık, telefonda kapalı.
const VK = (() => {
  const KEY = 'fe.vk', POS = 'fe.vkyer', SIZES = [['s', 'Küçük'], ['m', 'Orta'], ['l', 'Büyük']];
  const def = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) >= 700;
  let on = (() => { try { const v = localStorage.getItem(KEY); return v === null ? def : v === '1'; } catch (e) { return def; } })();
  // Sadece cevap yazılan kutular. Hariç: profil, yönetim, sohbetler ve oyuncu adı kutuları
  // (puan tablosu .board, kurulumdaki "Oyuncu N"): isim girmek için klavye gerekmez, bu ekranlarda klavye hiç çıkmaz.
  const SEL = '#app input:not([type]), #app input[type=text], #app textarea', SKIP = '.pn,.rm-chat,.cb,.board,[placeholder^="Oyuncu"]';
  const live = el => !!el && el.isConnected && el.matches(SEL) && !el.closest(SKIP) && !el.disabled && !el.readOnly && el.offsetParent !== null;
  // Oda kodu kutusu kurulum ekranındadır: klavye ancak kutuya dokununca açılır, rakam satırıyla gelir
  const code = el => !!el.closest('.sx-join');
  const ok = el => live(el) && (!code(el) || el === document.activeElement);

  let target = null, seen = null, raf = 0, rep = 0, drag = null;
  let pos = (() => { try { return JSON.parse(localStorage.getItem(POS)) || {}; } catch (e) { return {}; } })();
  if (!SIZES.some(z => z[0] === pos.s)) pos.s = 'm';
  if (!(pos.x >= 0 && pos.x <= 1)) pos.x = .5; // 0 = en sol, 1 = en sağ
  const save = () => { try { localStorage.setItem(POS, JSON.stringify(pos)); } catch (e) {} };

  const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
  const ROWS = [[...'1234567890'], [...'qwertyuıopğü'], [...'asdfghjklşi'], [...'zxcvbnmöç', 'bs']];
  const kb = document.createElement('div');
  kb.className = 'vk'; kb.setAttribute('role', 'group'); kb.setAttribute('aria-label', 'Ekran klavyesi'); kb.hidden = true;
  kb.innerHTML = `<div class="vk-bar"><span class="vk-t">${svg('<path d="m8 7-5 5 5 5M16 7l5 5-5 5M3 12h18"/>')}Tut, kaydır</span>
      <div class="vk-sz" role="group" aria-label="Klavye boyu">${SIZES.map(([k, t]) => `<button type="button" class="vk-s" data-s="${k}">${t}</button>`).join('')}</div>
      <button type="button" class="vk-x">${svg('<path d="m6 9 6 6 6-6"/>')}Gizle</button></div>
    <div class="vk-sg"></div>`
    + ROWS.map((r, i) => `<div class="vk-r${i ? '' : ' vk-num'}">${r.map(k => k === 'bs'
      ? `<button type="button" class="vk-k vk-w" data-k="bs" aria-label="Sil">${svg('<path d="M9 5h11v14H9l-6-7zM12.5 9.5l5 5M17.5 9.5l-5 5"/>')}</button>`
      : `<button type="button" class="vk-k" data-k="${k}">${k.toLocaleUpperCase('tr')}</button>`).join('')}</div>`).join('')
    + '<div class="vk-r"><button type="button" class="vk-k vk-sp" data-k=" ">Boşluk</button><button type="button" class="vk-k vk-go" data-k="enter">Gönder</button></div>';
  const slot = kb.querySelector('.vk-sg');

  const pickTarget = () => (ok(target) ? target : (target = [...document.querySelectorAll(SEL)].find(ok) || null));
  function press(k) {
    const el = pickTarget(); if (!el) return;
    if (k === 'enter') {
      if (el.form) el.form.requestSubmit();
      else el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
      return;
    }
    const s = el.selectionStart ?? el.value.length, e = el.selectionEnd ?? s;
    if (k === 'bs') { if (s === e && s > 0) el.setRangeText('', s - 1, s, 'end'); else el.setRangeText('', s, e, 'end'); }
    else { if (el.maxLength > 0 && el.value.length >= el.maxLength) return; el.setRangeText(k, s, e, 'end'); }
    el.dispatchEvent(new Event('input', { bubbles: true }));
  }

  // Boy ve yatay yer; oyuna kalan yükseklik --kb ile bildirilir, yazılan kutu görünür kalır
  function place() {
    kb.dataset.size = pos.s;
    kb.querySelectorAll('.vk-s').forEach(b => { b.classList.toggle('on', b.dataset.s === pos.s); b.setAttribute('aria-pressed', b.dataset.s === pos.s); });
    kb.style.left = Math.max(0, innerWidth - kb.offsetWidth) * pos.x + 'px';
    const h = kb.offsetHeight + 'px', root = document.documentElement;
    if (root.style.getPropertyValue('--kb') === h) return;
    root.style.setProperty('--kb', h);
    see();
  }
  const see = () => requestAnimationFrame(() => { const el = !kb.hidden && pickTarget(); if (el) (el.form || el).scrollIntoView({ block: 'nearest' }); });

  // pointerdown: gecikmesiz ve kutudan odak çalmaz; basılı tutunca silme tekrarlar
  kb.addEventListener('pointerdown', e => {
    e.preventDefault();
    const sz = e.target.closest('.vk-s');
    if (sz) { pos.s = sz.dataset.s; place(); save(); return; }
    if (e.target.closest('.vk-x')) return set(false);
    if (e.target.closest('.vk-bar')) { drag = e.clientX - kb.offsetLeft; kb.setPointerCapture(e.pointerId); kb.classList.add('drag'); return; }
    const b = e.target.closest('.vk-k'); if (!b) return;
    b.classList.add('dn'); press(b.dataset.k);
    if (b.dataset.k === 'bs') { clearInterval(rep); rep = setTimeout(() => (rep = setInterval(() => press('bs'), 70)), 420); }
  });
  // Ekran okuyucu ve gerçek klavye ile basış (pointerdown üretmez)
  kb.addEventListener('click', e => {
    if (e.detail) return;
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.s) { pos.s = b.dataset.s; place(); save(); } else if (b.dataset.k) press(b.dataset.k); else set(false);
  });
  kb.addEventListener('pointermove', e => {
    if (drag === null) return;
    const free = innerWidth - kb.offsetWidth;
    pos.x = free > 0 ? Math.max(0, Math.min(1, (e.clientX - drag) / free)) : .5; place();
  });
  const up = () => { if (drag !== null) { drag = null; kb.classList.remove('drag'); save(); } clearTimeout(rep); clearInterval(rep); kb.querySelectorAll('.dn').forEach(x => x.classList.remove('dn')); };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => kb.addEventListener(t, up));

  function update() {
    raf = 0;
    const fields = [...document.querySelectorAll(SEL)].filter(el => !el.closest(SKIP));
    fields.forEach(el => {
      if (on && !el.hasAttribute('inputmode')) { el.setAttribute('inputmode', 'none'); el.dataset.vk = '1'; }
      else if (!on && el.dataset.vk) { el.removeAttribute('inputmode'); delete el.dataset.vk; }
    });
    const any = fields.some(live), show = on && fields.some(ok);
    // üst çubuğa Klavye: Açık / Kapalı anahtarı
    const top = any && document.querySelector('#app .top');
    document.querySelectorAll('.vk-tg').forEach(b => { if (!top || b.parentNode !== top) b.remove(); });
    if (top && !top.querySelector('.vk-tg')) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sbtn vk-tg'; b.onclick = () => set(!on);
      top.insertBefore(b, top.lastElementChild);
    }
    const label = svg('<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9.5h.01M10 9.5h.01M14 9.5h.01M18 9.5h.01M8 14.5h8"/>') + 'Klavye: ' + (on ? 'Açık' : 'Kapalı');
    // sadece değişince yaz: yazmak gözlemciyi yeniden tetikler
    document.querySelectorAll('.vk-tg').forEach(b => { if (b._l !== label) { b._l = label; b.innerHTML = label; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } });
    [...slot.children].forEach(ul => { if (!ul._in || !ul._in.isConnected) ul.remove(); });
    const el = show ? pickTarget() : null;
    if (el) { kb.classList.toggle('num', code(el)); kb.classList.toggle('sug', el.getAttribute('role') === 'combobox'); }
    if (kb.hidden === show) { kb.hidden = !show; document.documentElement.classList.toggle('vk-on', show); if (!show) document.documentElement.style.removeProperty('--kb'); }
    if (show) place();
    if (el !== seen) { seen = el; if (el) see(); } // sıra öbür kutuya geçti: o görünsün
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  function set(v) {
    on = v;
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {}
    // açıkken cihaz klavyesi kapansın diye odak bırakılır; kutu yine hedef kalır
    const a = document.activeElement;
    if (v && a && live(a)) { target = a; if (!code(a)) a.blur(); }
    update();
  }
  document.addEventListener('focusin', e => { if (ok(e.target)) { target = e.target; schedule(); see(); } });
  document.addEventListener('focusout', schedule);
  addEventListener('resize', schedule);
  const start = () => {
    document.body.append(kb);
    new MutationObserver(schedule).observe(document.getElementById('app'), { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
    schedule();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
  // slot: öneri listesinin konacağı şerit (klavye kapalıysa null; liste kutunun altında açılır)
  return { set, get on() { return on; }, get slot() { return kb.hidden ? null : slot; } };
})();
