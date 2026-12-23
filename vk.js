// Sanal klavye (akıllı tahta modu): oyunlardaki yazı kutularının altında Türkçe Q klavye.
// Tahtanın kendi klavyesi ekranı kapatıyor; açıkken kutulara inputmode="none" verilir, cihaz klavyesi açılmaz.
// Tercih cihazda saklanır (fe.vk). Varsayılan: büyük dokunmatik ekranda açık, telefonda kapalı.
// Windows ekran klavyesi gibi yüzen pencere: başlık çubuğundan sürüklenir, Küçük / Orta / Büyük boyutu var; yer ve boy saklanır (fe.vkpos).
const VK = (() => {
  const KEY = 'fe.vk';
  const def = matchMedia('(pointer:coarse)').matches && Math.min(screen.width, screen.height) >= 700;
  let on = (() => { try { const v = localStorage.getItem(KEY); return v === null ? def : v === '1'; } catch (e) { return def; } })();
  // Sadece cevap yazılan kutular. Hariç: profil, yönetim, liderlik araması, sohbetler ve oyuncu adı kutuları
  // (puan tablosu .board, kurulumdaki "Oyuncu N"): isim girmek için klavye gerekmez, bu oyunlarda klavye hiç çıkmaz.
  const SEL = '#app input:not([type]), #app input[type=text], #app textarea', SKIP = '.pf,.adm,.lb,.rm-chat,.cb,.board,[placeholder^="Oyuncu"]';
  const ok = el => !!el && el.matches(SEL) && !el.closest(SKIP) && !el.disabled && !el.readOnly && el.offsetParent !== null;
  let target = null, raf = 0;
  const POS = 'fe.vkpos', SIZES = [['s', 'Küçük'], ['m', 'Orta'], ['l', 'Büyük']];
  let pos = (() => { try { return JSON.parse(localStorage.getItem(POS)) || {}; } catch (e) { return {}; } })();
  if (!SIZES.some(z => z[0] === pos.s)) pos.s = 'm';
  const savePos = () => { try { localStorage.setItem(POS, JSON.stringify(pos)); } catch (e) {} };
  const ROWS = [['q', 'w', 'e', 'r', 't', 'y', 'u', 'ı', 'o', 'p', 'ğ', 'ü'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ş', 'i'], ['z', 'x', 'c', 'v', 'b', 'n', 'm', 'ö', 'ç', '⌫']];
  const kb = document.createElement('div');
  kb.className = 'vk'; kb.setAttribute('role', 'group'); kb.setAttribute('aria-label', 'Sanal klavye'); kb.hidden = true;
  kb.dataset.size = pos.s;
  kb.innerHTML = `<div class="vk-bar"><span class="vk-t" aria-hidden="true">⠿ Klavye</span><div class="vk-sz">${SIZES.map(([k, t]) => `<button type="button" class="vk-s${k === pos.s ? ' on' : ''}" data-s="${k}">${t}</button>`).join('')}</div><button type="button" class="vk-x" aria-label="Klavyeyi gizle">×</button></div>` + ROWS.map(r => `<div class="vk-r">${r.map(k => k === '⌫'
    ? '<button type="button" class="vk-k vk-w" data-k="bs" aria-label="Sil">⌫</button>'
    : `<button type="button" class="vk-k" data-k="${k}">${k.toLocaleUpperCase('tr')}</button>`).join('')}</div>`).join('')
    + `<div class="vk-r"><button type="button" class="vk-k vk-sp" data-k=" ">boşluk</button><button type="button" class="vk-k vk-w vk-go" data-k="enter">Gönder ↵</button></div>`;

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
  // pointerdown: gecikmesiz ve kutudan odak çalmaz; basılı tutunca silme tekrarlar
  // Pencereyi ekranın içinde tut (en az başlık çubuğu görünsün); ilk açılışta altta ortalanır
  function place() {
    const w = kb.offsetWidth, h = kb.offsetHeight;
    if (pos.x == null) { pos.x = (innerWidth - w) / 2; pos.y = innerHeight - h - 16; }
    pos.x = Math.max(0, Math.min(pos.x, innerWidth - w));
    pos.y = Math.max(0, Math.min(pos.y, innerHeight - h));
    kb.style.left = pos.x + 'px'; kb.style.top = pos.y + 'px';
  }
  let rep = 0, drag = null;
  kb.addEventListener('pointerdown', e => {
    e.preventDefault(); // klavyenin hiçbir yeri kutudan odak çalmaz
    const sz = e.target.closest('.vk-s');
    if (sz) {
      pos.s = kb.dataset.size = sz.dataset.s;
      kb.querySelectorAll('.vk-s').forEach(x => x.classList.toggle('on', x === sz));
      place(); savePos(); return;
    }
    if (e.target.closest('.vk-x')) return set(false);
    if (e.target.closest('.vk-bar')) { drag = { dx: e.clientX - pos.x, dy: e.clientY - pos.y }; kb.setPointerCapture(e.pointerId); kb.classList.add('drag'); return; }
    const b = e.target.closest('.vk-k'); if (!b) return;
    b.classList.add('dn'); press(b.dataset.k);
    if (b.dataset.k === 'bs') { clearInterval(rep); rep = setTimeout(() => (rep = setInterval(() => press('bs'), 70)), 420); }
  });
  kb.addEventListener('pointermove', e => { if (drag) { pos.x = e.clientX - drag.dx; pos.y = e.clientY - drag.dy; place(); } });
  const up = () => { if (drag) { drag = null; kb.classList.remove('drag'); savePos(); } clearTimeout(rep); clearInterval(rep); kb.querySelectorAll('.dn').forEach(x => x.classList.remove('dn')); };
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => kb.addEventListener(t, up));

  function update() {
    raf = 0;
    const fields = [...document.querySelectorAll(SEL)].filter(el => !el.closest(SKIP));
    fields.forEach(el => {
      if (on && !el.hasAttribute('inputmode')) { el.setAttribute('inputmode', 'none'); el.dataset.vk = '1'; }
      else if (!on && el.dataset.vk) { el.removeAttribute('inputmode'); delete el.dataset.vk; }
    });
    const any = fields.some(ok);
    // üst çubuğa Klavye: Açık / Kapalı anahtarı
    const top = any && document.querySelector('#app .top');
    document.querySelectorAll('.vk-tg').forEach(b => { if (!top || b.parentNode !== top) b.remove(); });
    if (top && !top.querySelector('.vk-tg')) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'sbtn vk-tg'; b.onclick = () => set(!on);
      top.insertBefore(b, top.lastElementChild);
    }
    const label = '<svg viewBox="0 0 24 24" aria-hidden="true" width="22" height="22" style="vertical-align:-5px;margin-right:7px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round"><rect x="2" y="5" width="20" height="14" rx="3"/><path d="M6 9.5h.01M10 9.5h.01M14 9.5h.01M18 9.5h.01M8 14.5h8"/></svg>Klavye: ' + (on ? 'Açık' : 'Kapalı');
    // sadece değişince yaz: yazmak gözlemciyi yeniden tetikler
    document.querySelectorAll('.vk-tg').forEach(b => { if (b._l !== label) { b._l = label; b.innerHTML = label; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); } });
    const show = on && any;
    if (kb.hidden === show) { kb.hidden = !show; if (show) place(); }
  }
  const schedule = () => { if (!raf) raf = requestAnimationFrame(update); };
  function set(v) {
    on = v;
    try { localStorage.setItem(KEY, v ? '1' : '0'); } catch (e) {}
    // açıkken cihaz klavyesi kapansın diye odak bırakılır; kutu yine hedef kalır
    if (v && document.activeElement && ok(document.activeElement)) { target = document.activeElement; target.blur(); }
    update();
  }
  document.addEventListener('focusin', e => { if (ok(e.target)) { target = e.target; schedule(); } });
  addEventListener('resize', () => { if (!kb.hidden) place(); });
  const start = () => {
    document.body.append(kb);
    new MutationObserver(schedule).observe(document.getElementById('app'), { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'hidden'] });
    schedule();
  };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', start); else start();
  return { set, get on() { return on; } };
})();
