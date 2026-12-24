// İyimser hamle: çevrimiçi düelloda (firebase.js FE.room().tx) hamle sunucu beklenmeden kendi ekranında uygulanır.
// Sunucudan gelen gerçek durum her zaman kazanır: hamle yazılamazsa ya da rakip önce davrandıysa ekran gerçek duruma döner.
//   Hamle({ clone, write }) → { sub(cb), server(oda), tx(fn) }
//     write(karar) → Promise<yama | null>: atomik yazma; karar(güncel oda) bir yama ({ 'state.x': değer }) ya da null döndürür
//     tx(fn): fn(oda) → yama | null. Aynı cihazın hamleleri sırayla yazılır.
(function (G) {
  G.Hamle = ({ clone, write }) => {
    let base = null, cb = null, n = 0, q = [], last = '', chain = Promise.resolve();
    const key = d => JSON.stringify(Object.assign({}, d, { createdAt: 0 }));
    // noktalı yolla yaz; dokunulmayan dallar aynı kalır, base bozulmaz
    const put = (d, patch) => {
      const out = Object.assign({}, d);
      for (const [path, v] of Object.entries(patch)) {
        const ks = path.split('.'); let o = out;
        ks.slice(0, -1).forEach(k => { o = o[k] = Object.assign({}, o[k]); });
        o[ks[ks.length - 1]] = v;
      }
      return out;
    };
    const now = () => q.reduce((d, e) => {
      if (!e.done && key(d) !== e.on) { e.on = key(d); try { e.p = e.fn(clone(d)); } catch (x) { e.p = null; } } // durum altından değişti: hamle hâlâ geçerli mi
      return e.p ? put(d, e.p) : d;
    }, base);
    const emit = () => { if (!cb || !base) return; const d = now(), k = key(d); if (k !== last) { last = k; cb(d); } };
    const drop = e => { const i = q.indexOf(e); if (i >= 0) { q.splice(i, 1); emit(); } };
    return {
      sub(f) { cb = f; last = ''; },
      server(d) { base = d; n++; if (!d) { q = []; last = ''; return cb && cb(null); } q = q.filter(e => !e.done); emit(); },
      tx(fn) {
        const e = { fn, p: null, on: '', done: false, at: 0 };
        if (base) {
          const d = now(); e.on = key(d);
          try { e.p = fn(clone(d)); } catch (x) {}
          if (e.p) { q.push(e); queueMicrotask(emit); }
        }
        // sunucudaki durum ekrandakiyle aynıysa ekranda gösterilen yama yazılır; değilse hamle güncel durumla yeniden kararlaştırılır
        const p = chain = chain.catch(() => {}).then(() => write(d => { e.at = n; return e.p && key(d) === e.on ? e.p : fn(d); }));
        return p.then(r => {
          if (!r || n > e.at) drop(e);
          else if (q.includes(e)) { e.p = r; e.done = true; emit(); setTimeout(() => drop(e), 1500); } // yazıldı, dinleyiciye düşmesi bekleniyor
          return r;
        }, x => { drop(e); throw x; });
      },
    };
  };
})(globalThis);
