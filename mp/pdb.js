// Ortak futbolcu arama: yazdıkça öneri (suggest) ve serbest yazıyı futbolcuya çevirme (resolve).
// Tarayıcıda ve oda sunucusunda aynı dosya çalışır: öneriyi istemci gösterir, kabulü sunucu verir.
// Kullanır: mp/pdb-data.js (PDB_DATA). Kuralları futboldb.js FDB.find ile aynı: tam ad, soyadı, "van Persie" gibi ek, takma ad;
// 7+ harfli anahtarda tek harf hatası affedilir, daha kısa yazımlar birebir tutmalı.
(function (G) {
  const D = G.PDB_DATA;
  const norm = x => String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ı/g, 'i').replace(/İ/g, 'I')
    .replace(/ß/g, 'ss').replace(/[øØ]/g, 'o').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/[^A-Za-z]/g, '').toUpperCase();
  const all = D.rows.map(([name, nat, cl]) => {
    const t = name.split(' '), keys = new Set([norm(name)]);
    if (t.length > 1) { keys.add(norm(t[t.length - 1])); keys.add(norm(t.slice(1).join(''))); }
    if (D.ovr[name]) keys.add(D.ovr[name]);
    return { name, nat, clubs: cl.map(i => D.clubs[i]), keys: [...keys].filter(k => k.length >= 3), toks: t.map(norm).filter(Boolean), full: norm(name) };
  });
  const byName = new Map(all.map(p => [p.name, p]));
  const keyMap = new Map();
  all.forEach(p => p.keys.forEach(k => { if (!keyMap.has(k)) keyMap.set(k, []); keyMap.get(k).push(p); }));
  const pop = new Map();
  all.forEach(p => p.clubs.forEach(c => pop.set(c, (pop.get(c) || 0) + 1)));

  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 1) return 2;
    let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[b.length];
  }

  // Öneriler: adın başı > soyadı / "van Persie" başı > her kelime bir kelimenin başı > bir kelimenin içinde. Eşitse kariyeri daha dolu (bilinen) futbolcu önce.
  function suggest(q, { filter, limit = 6 } = {}) {
    const raw = String(q || '').trim().replace(/\s+/g, ' '), n = norm(raw);
    if (n.length < 2) return [];
    const words = raw.split(' ').map(norm).filter(Boolean), out = [];
    for (const p of all) {
      if (filter && !filter(p)) continue;
      let s = -1;
      if (p.full.startsWith(n)) s = 0;
      else if (p.toks.some((_, i) => p.toks.slice(i).join('').startsWith(n)) || p.keys.some(k => k.startsWith(n))) s = 1;
      else if (words.every(w => p.toks.some(t => t.startsWith(w)))) s = 2;
      else if (n.length >= 3 && p.toks.some(t => t.includes(n))) s = 3;
      if (s >= 0) out.push([s, -p.clubs.length, p]);
    }
    return out.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2].name.localeCompare(b[2].name, 'tr')).slice(0, limit).map(x => x[2]);
  }

  // Yazılanı futbolcu(lar)a çevir. Aynı soyadı birden çok kişide olabilir: hepsi döner, oyun kuralına uyanı oyun seçer.
  function resolve(typed) {
    if (byName.has(typed)) return [byName.get(typed)];
    const t = norm(typed);
    if (t.length < 3) return [];
    if (keyMap.has(t)) return keyMap.get(t);
    if (t.length < 6) return [];
    for (const [k, ps] of keyMap) if (k.length >= 7 && lev(k, t) <= 1) return ps;
    return [];
  }

  G.PDB = { all, byName, norm, lev, suggest, resolve, pop, clubs: D.clubs };
})(globalThis);
