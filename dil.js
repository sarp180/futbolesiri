(function (G) {
  const oku = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const tahmin = () => {
    let z = ''; try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (/^(Europe|Asia)\/Istanbul$|^Turkey$/.test(z)) return 'tr';
    const tr = (navigator.languages || [navigator.language || '']).some(l => /^tr\b/i.test(l)), fark = -new Date().getTimezoneOffset();
    return tr && (fark === 180 || /Nicosia|Famagusta|Athens|Bucharest|^$|UTC|GMT/.test(z)) ? 'tr' : 'en';
  };
  const elle = oku('fe.dil'), dil = elle === 'tr' || elle === 'en' ? elle : tahmin(), en = dil === 'en', D = document;
  const DIL = G.DIL = {
    dil, en, t: s => s, koru() {}, kur() {},
    sec(d) { try { localStorage.setItem('fe.dil', d); } catch (e) {} location.reload(); },
    tus(b) {
      const t = D.createElement('button'); t.type = 'button'; t.id = 'dil'; t.className = b.className + ' dil-btn'; t.textContent = en ? 'TR' : 'EN';
      t.title = en ? 'Türkçe' : 'English'; t.setAttribute('aria-label', t.title); t.setAttribute('data-dil', ''); t.lang = en ? 'tr' : 'en';
      t.onclick = () => DIL.sec(en ? 'tr' : 'en'); b.before(t); return t;
    },
  };
  if (!en) return;
  D.documentElement.lang = 'en';

  const yerel = l => (l === 'tr-TR' || l === 'tr' ? 'en-GB' : l);
  [[Number, 'toLocaleString'], [Date, 'toLocaleString'], [Date, 'toLocaleDateString'], [Date, 'toLocaleTimeString']].forEach(([C, k]) => { const f = C.prototype[k]; C.prototype[k] = function (l, o) { return f.call(this, yerel(l), o); }; });

  const HARF = /[a-zA-ZçğıöşüÇĞİÖŞÜ₺%]/, SES = /[a-zA-ZçğıöşüÇĞİÖŞÜ]/, SATIR = { B: 1, STRONG: 1, EM: 1, KBD: 1 }, OZ = ['aria-label', 'title', 'placeholder', 'alt'];
  const ATLA = '[translate="no"],script,style,textarea,[contenteditable],[data-dil],.un,.cb-m,.uk-b,.ann p,.s-lg,.ak-y h1,.sn-t,.in-t', ust = s => s.toLocaleUpperCase('tr');
  let tam = null, buyuk, kalip, yer = [], bel = new Map();
  const ozel = new Set(), SAYI = /^\{\} (sn|saniye|dk|tur|kart|güç|metre|yıl|ay|gün|saat|dakika|il|ülke|omur|diş|kişi uzakta|yüzde|milyon|milyar|deneme|logo|isim|soru|balık|₺)($| )/;
  DIL.koru = a => { a = String(a || '').trim(); if (a && !/^(Oyuncu \d+|Bot)$/.test(a) && !ozel.has(a)) { ozel.add(a); bel.clear(); } };
  try { JSON.parse(oku('fe.names') || '[]').forEach(DIL.koru); } catch (e) {}
  DIL.koru(oku('fe.mp.name'));

  const doldur = (c, h) => {
    let i = 0, son = null;
    return c.replace(/\{(\d?)(_?)\}|~(s)\b/g, (m, n, k, s) => {
      if (s) return son === '1' ? '' : 's';
      const v = h[n ? +n - 1 : i++]; if (/^\*?\d/.test(v)) son = v.replace(/\*/g, ''); return k && !/^T-/.test(v) ? v.charAt(0).toLowerCase() + v.slice(1) : v;
    });
  };
  function bul(s, d) {
    if (ozel.has(s)) return s;
    let r = tam.get(s); if (r !== undefined) return r;
    if (!HARF.test(s)) return s;
    const km = /^(\d[\d.]*) km$/.exec(s); if (km) { const n = km[1].replace(/\./g, '') * .621371; return (n < 10 ? +n.toFixed(1) : Math.round(n).toLocaleString('en-US')) + ' mi'; }
    if (SES.test(s) && s.length > 1 && s === ust(s)) { r = buyuk.get(s); if (r !== undefined) return r; }
    for (const k of kalip) {
      if (k.iz && !s.includes(k.iz)) continue;
      const m = k.re.exec(s); if (!m) continue;
      const h = m.slice(1); if (h.some(x => x.length > 60 && /[.!?] /.test(x))) continue;
      return doldur(k.en, h.map(x => (/^\d+,\d$/.test(x) ? x.replace(',', '.') : d < 4 && x ? cevir(x, d + 1) : x)));
    }
    if (/^\*[^*]+\*$/.test(s)) return '*' + cevir(s.slice(1, -1), d) + '*';
    const b = s.search(SES); if (b >= 0 && b < 3) { const kc = s[b] === ust(s[b]) ? s[b].toLocaleLowerCase('tr') : ust(s[b]); r = tam.get(s.slice(0, b) + kc + s.slice(b + 1)); if (r !== undefined) { const i = r.search(SES); return d || kc === ust(kc) ? r : r.slice(0, i) + r[i].toUpperCase() + r.slice(i + 1); } }
    if (s.startsWith('· ')) return '· ' + cevir(s.slice(2), d); if (s.endsWith(' ·')) return cevir(s.slice(0, -2), d) + ' ·';
    for (const a of [' · ', ' × ', ' + ', ': ', ', ']) if (s.includes(a)) { const p = s.split(a), q = p.map(x => cevir(x, d + 1)); if (q.some((x, i) => x !== p[i]) && (a !== ', ' || q.every((x, i) => x !== p[i] || ozel.has(x) || !/[çğışÇĞİŞ]/.test(x)))) return q.join(a); }
    const c = s.split(/(?<=[.!?…]) /); if (c.length > 1) { const q = c.map(x => cevir(x, d + 1)); if (q.every((x, i) => x !== c[i] || !SES.test(x))) return q.join(' '); }
    return d && s.includes('*') ? s.replace(/\*([^*]+)\*/g, (m, x) => '*' + cevir(x, d) + '*') : s;
  }
  function cevir(s, d = 0) {
    const k = s.trim().replace(/\s+/g, ' '); if (!k) return s;
    let r = bel.get(k); if (r === undefined) { r = bul(k, d); if (bel.size > 6000) bel.clear(); bel.set(k, r); }
    return r === k ? s : s.match(/^\s*/)[0] + r + s.match(/\s*$/)[0];
  }
  DIL.t = s => (tam && s ? cevir(String(s)) : s);

  const yazili = new WeakMap(), ozler = new WeakMap();
  const yaz = (n, v) => { if (n.data !== v) n.data = v; yazili.set(n, v); };
  const baglam = (el, s) => { const k = s.trim(); for (const [sec, m] of yer) if (m[k] !== undefined && el.closest(sec)) return m[k]; return null; };
  const ic1 = e => { const t = [...e.childNodes].filter(n => n.nodeType === 3 && n.data.trim()); return t.length === 1 && e.textContent === t[0].data ? t[0] : null; };
  function obek(el, L) {
    const met = L.filter(n => n.nodeType === 3), eksik = met.filter(n => n.data.trim() && yazili.get(n) !== n.data);
    if (L.length > 1 && met.length !== L.length) {
      const ic = L.filter(n => n.nodeType === 1);
      if (eksik.length && ic.every(ic1)) {
        const ham = L.map(n => (n.nodeType === 3 ? n.data : '*' + n.textContent.trim() + '*')).join(''), k = ham.trim().replace(/\s+/g, ' '), r = cevir(k);
        if (r !== k && r.split('*').length === ic.length * 2 + 1) {
          const p = r.split('*'), sol = ham.match(/^\s*/)[0], sag = ham.match(/\s*$/)[0], son = L[L.length - 1].nextSibling;
          met.forEach(n => n.remove());
          p.forEach((x, i) => {
            if (i % 2) { const e = ic[(i - 1) / 2]; yaz(ic1(e), x); if (!son) el.append(e); else el.insertBefore(e, son); return; }
            const v = (i ? '' : sol) + x + (i === p.length - 1 ? sag : ''); if (!v) return;
            const n = D.createTextNode(v); yazili.set(n, v); el.insertBefore(n, son);
          });
          return;
        }
      }
    }
    eksik.forEach(n => { const b = baglam(el, n.data); yaz(n, b !== null ? n.data.replace(n.data.trim(), () => b) : cevir(n.data)); });
  }
  function isle(el) {
    if (!el.firstChild || el.closest(ATLA)) return;
    let L = [], var_ = false;
    for (const n of [...el.childNodes]) {
      if (n.nodeType === 3) { L.push(n); var_ = var_ || !!n.data.trim(); } else if (n.nodeType === 1 && SATIR[n.tagName]) L.push(n); else if (n.nodeType === 1) { if (var_) obek(el, L); L = []; var_ = false; }
    }
    if (var_) obek(el, L);
  }
  function oz(el, a) {
    const v = el.getAttribute(a); if (!v) return;
    let m = ozler.get(el); if (!m) ozler.set(el, m = {}); if (m[a] === v || el.closest('[data-dil]')) return;
    const r = cevir(v); m[a] = r; if (r !== v) el.setAttribute(a, r);
  }
  function agac(k) {
    if (k.nodeType === 3) k = k.parentElement; if (!k || k.nodeType !== 1) return;
    const say = e => { if (e.tagName === 'INPUT' && e.type !== 'search' && e.maxLength > 0 && e.maxLength < 21) DIL.koru(e.value); for (const a of OZ) if (e.hasAttribute(a)) oz(e, a); if (e.hasAttribute('data-nuid')) return; isle(e); };
    say(k); k.querySelectorAll('*').forEach(say);
  }
  const gz = new MutationObserver(L => {
    if (!tam) return;
    const P = new Set(), Y = [];
    for (const m of L) {
      if (m.type === 'attributes') oz(m.target, m.attributeName);
      else if (m.type === 'characterData') { if (m.target.parentElement) P.add(m.target.parentElement); } else { m.addedNodes.forEach(n => { if (n.nodeType === 1) Y.push(n); }); if (m.addedNodes.length && m.target.nodeType === 1) P.add(m.target); }
    }
    P.forEach(e => { if (!e.isConnected) return; const u = e.parentElement; if (SATIR[e.tagName] && u) isle(u); isle(e); });
    Y.forEach(n => { if (n.isConnected) agac(n); });
    gz.takeRecords();
  });
  D.addEventListener('input', e => { const t = e.target; if (t.matches && t.matches('.sx-names input, [name="ad"], [name="name"]')) DIL.koru(t.value); }, true);

  const C = G.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype;
  if (C) ['fillText', 'strokeText', 'measureText'].forEach(k => { const f = C[k]; C[k] = function (s, ...a) { return f.call(this, tam ? cevir(String(s)) : s, ...a); }; });

  DIL.kur = (metin, yerler) => {
    tam = new Map(); buyuk = new Map(); kalip = [];
    const kac = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    metin.split('\n').forEach(l => {
      const i = l.indexOf('¦'); if (i < 1) return; const az = l[0] === '¬', a = l.slice(az ? 1 : 0, i).replace('  ', ' '), b = l.slice(i + 1);
      if (!/\{\}/.test(a)) { tam.set(a, b); if (!a.includes('*')) buyuk.set(ust(a), b.toUpperCase()); return; }
      const p = a.split('{}'), iz = p.reduce((x, y) => (y.length > x.length ? y : x), '');
      kalip.push({ en: b, iz, n: az ? 0 : p.join('').length - p.length * .1, re: new RegExp('^' + p.map(kac).join('(.*?)').replace(/\\\*\(\.\*\?\)(?=[^(]*\\\*)/g, '\\*([^*]*?)').replace(/^\(\.\*\?\)/, m => (b.includes('~s') || SAYI.test(a) ? '(\\*?[-+−×]?[\\d.,–]+\\*?)' : m)) + '$') });
    });
    kalip.sort((x, y) => y.n - x.n); yer = Object.entries(yerler || {});
    D.title = cevir(D.title); gz.observe(D, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: OZ }); agac(D.documentElement); gz.takeRecords();
  };
  const s = D.currentScript, v = s ? s.src.split('?')[1] : ''; D.write('<script src="dil-en.js' + (v ? '?' + v : '') + '"><\/script>');
})(window);
