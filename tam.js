// Telefonda tam ekran oyun: oyun başlarken tarayıcının çubukları gizlenir, üst şerit köşedeki iki küçük düğmeye iner (tam.css).
//   Tam.dugme → üst şeride konan "tam ekran" düğmesi (tarayıcı desteklemiyorsa boş metin); tahtada ve bilgisayarda da çalışır
//   data-tam taşıyan düğmeye basınca telefonda kendiliğinden tam ekrana geçilir (tarayıcı bunu sadece dokunuşla kabul eder)
//   Tam.cik() → ana sayfaya dönünce; Tam.uyanik(true|false) → oyun sürerken ekran kararmasın
// iPhone'da Safari sayfaya tam ekran izni vermez: site ana ekrana eklenirse çubuksuz açılır (Tam.ipucu bunu anlatır).
const Tam = (() => {
  const kok = document.documentElement, KEY = 'fe.tam', ls = (k, v) => { try { return v === undefined ? localStorage.getItem(k) : localStorage.setItem(k, v); } catch (e) { return null; } };
  const telefon = () => matchMedia('(max-width:600px) and (max-aspect-ratio:1/1),(max-height:500px) and (min-aspect-ratio:1/1)').matches;
  const uygulama = matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || navigator.standalone === true;
  const var_ = !uygulama && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) && !!(kok.requestFullscreen || kok.webkitRequestFullscreen);
  const acik = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
  const gir = () => { try { const p = (kok.requestFullscreen || kok.webkitRequestFullscreen).call(kok, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  const cik = () => { if (!acik()) return; try { const p = (document.exitFullscreen || document.webkitExitFullscreen).call(document); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
  const ciz = () => { const a = acik(); document.querySelectorAll('.tam-b').forEach(b => { b.classList.toggle('acik', a); b.setAttribute('aria-label', a ? 'Tam ekrandan çık' : 'Tam ekran'); }); };
  ['fullscreenchange', 'webkitfullscreenchange'].forEach(t => document.addEventListener(t, ciz));
  document.addEventListener('click', e => {
    if (!var_ || !e.target.closest) return;
    if (e.target.closest('.tam-b')) { const a = acik(); ls(KEY, a ? '0' : '1'); a ? cik() : gir(); return; } // elle kapatan bir daha kendiliğinden tam ekrana alınmaz
    if (e.target.closest('[data-tam]') && telefon() && !acik() && ls(KEY) !== '0') gir();
  }, true);
  let kilit = null, istek = false;
  const al = async () => { if (!istek || kilit || document.hidden || !navigator.wakeLock) return; try { kilit = await navigator.wakeLock.request('screen'); kilit.addEventListener('release', () => { kilit = null; }); if (!istek) birak(); } catch (e) { kilit = null; } };
  const birak = () => { const k = kilit; kilit = null; if (k) k.release().catch(() => {}); };
  document.addEventListener('visibilitychange', al);
  // Telefonun kendi klavyesi açılınca oyun, klavyenin üstünde kalan yere sığar (sitenin klavyesiyle aynı yol: vk.js, --kb).
  // Yazı kutusu klavyenin altında kalmaz, soru da görünür. Tarayıcı sayfayı yukarı ittiyse --vvt ile geri indirilir.
  const vv = window.visualViewport; let tk = false;
  const sig = () => {
    const a = document.activeElement, yazi = a && a.matches && a.matches('#app input:not([type=range]):not([type=checkbox]),#app textarea'), h = Math.round(innerHeight - vv.height);
    const v = telefon() && vv.scale < 1.05 && yazi && h > 120 && !document.querySelector('.vk:not([hidden])');
    if (v) { kok.style.setProperty('--kb', h + 'px'); kok.style.setProperty('--vvt', Math.round(vv.offsetTop) + 'px'); }
    if (v === tk) return; tk = v; kok.classList.toggle('tel-kb', v);
    if (v) { kok.classList.add('vk-on'); requestAnimationFrame(() => a.scrollIntoView({ block: 'nearest' })); }
    else if (!document.querySelector('.vk:not([hidden])')) { kok.classList.remove('vk-on'); kok.style.removeProperty('--kb'); kok.style.removeProperty('--vvt'); }
  };
  if (vv) { vv.addEventListener('resize', sig); vv.addEventListener('scroll', sig); document.addEventListener('focusout', () => setTimeout(sig, 60)); }
  // Kendi ekranını kuran oyunlar (oda dışındakiler): bölüm işaretlenir, üst şeridine tam ekran düğmesi konur
  const isle = () => {
    ciz(); // tam ekrandayken açılan ekranın düğmesi "çık" halini gösterir
    const s = document.querySelector('#app>section'), t = s && !s.matches('.sx,.mp,.pn,.tam-o,.geo-pick') && [...s.children].find(x => x.matches('.top'));
    if (!t || s.classList.contains('tam-s')) return;
    s.classList.add('tam-s'); if (Tam.dugme) t.insertAdjacentHTML('beforeend', Tam.dugme); ciz(); Tam.uyanik(true);
  };
  const kur = () => { new MutationObserver(isle).observe(document.getElementById('app'), { childList: true }); isle(); };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', kur); else kur();
  return {
    telefon, cik,
    dugme: var_ ? '<button type="button" class="tam-b" aria-label="Tam ekran"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="tb-a" d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/><path class="tb-k" d="M9 4v5H4M20 9h-5V4M15 20v-5h5M4 15h5v5"/></svg></button>' : '',
    uyanik(on) { istek = !!on; if (on) al(); else birak(); },
    ipucu: () => (/iPhone|iPod/.test(navigator.userAgent) && !uygulama && telefon() ? '<p class="tam-i">Tam ekran için: Safari’de Paylaş’a bas, <b>Ana Ekrana Ekle</b>’yi seç.</p>' : ''),
  };
})();
