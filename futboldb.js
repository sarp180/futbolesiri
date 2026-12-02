// Ortak futbolcu veritabanı: futbolcu → milli takım + oynadığı kulüpler.
// Kaynaklar: Ortak Oyuncu çiftleri (PAIRS), FOOTBALLERS/FB (uyruk), Transfer Geçmişi kariyerleri (Career.lib.P), Arma armaları (Crest.lib).
// Kullanan: Ortak Oyuncu "Milli Takım & Kulüp" modu, 5 Takım Avı. İlk kullanımda bir kez kurulur.
const FDB = (() => {
  // Aynı kulübün farklı yazımları → tek ad (Arma Bulmaca'daki ad esas: armasını gösterebilmek için)
  const ALIAS = {
    'Paris Saint-Germain': 'PSG', 'Newcastle': 'Newcastle United', 'Leicester': 'Leicester City', 'Leipzig': 'RB Leipzig',
    'Leverkusen': 'Bayer Leverkusen', 'Schalke': 'Schalke 04', 'Shakhtar Donetsk': 'Şahtar Donetsk', 'Marseille': 'Marsilya',
    'Olympiacos': 'Olympiakos', 'Borussia Mönchengladbach': 'Mönchengladbach', 'Betis': 'Real Betis', 'Gaziantep': 'Gaziantep FK',
    'Sporting CP': 'Sporting', 'Red Bull Salzburg': 'Salzburg', 'Blackburn Rovers': 'Blackburn', 'Gremio': 'Grêmio',
    'Dynamo Kiev': 'Dinamo Kiev', 'Los Angeles FC': 'LAFC',
  };
  // Milli takım → bayrak kodu (flagcdn)
  const FLAG = {
    'Türkiye': 'tr', 'Brezilya': 'br', 'Fransa': 'fr', 'Almanya': 'de', 'Arjantin': 'ar', 'Portekiz': 'pt', 'İspanya': 'es',
    'İngiltere': 'gb-eng', 'İtalya': 'it', 'Uruguay': 'uy', 'Senegal': 'sn', 'Hollanda': 'nl', 'Belçika': 'be', 'Sırbistan': 'rs',
    'Hırvatistan': 'hr', 'Fildişi Sahili': 'ci', 'Çekya': 'cz', 'Nijerya': 'ng', 'Kolombiya': 'co', 'Fas': 'ma', 'Bulgaristan': 'bg',
    'Norveç': 'no', 'Polonya': 'pl', 'Mısır': 'eg', 'İsveç': 'se', 'Galler': 'gb-wls', 'Bosna-Hersek': 'ba', 'Kamerun': 'cm',
    'Ukrayna': 'ua', 'Romanya': 'ro', 'Şili': 'cl', 'Gana': 'gh', 'Danimarka': 'dk', 'İsviçre': 'ch', 'Togo': 'tg', 'Avustralya': 'au',
  };
  const canon = t => ALIAS[t] || t;
  let built = null;
  function build() {
    if (built) return built;
    const players = new Map();
    const get = n => { let p = players.get(n); if (!p) players.set(n, p = { name: n, nat: '', clubs: new Set() }); return p; };
    PAIRS.forEach(([a, b, ans]) => ans.forEach(n => { const p = get(n); p.clubs.add(canon(a)); p.clubs.add(canon(b)); }));
    FOOTBALLERS.forEach(f => { get(f[0]).nat = f[1]; });
    FB.all.forEach(f => { const p = get(f.name); if (!p.nat) p.nat = f.nat; });
    Career.lib.P.forEach(([n, nat, , clubs]) => { const p = get(n); if (!p.nat) p.nat = nat; clubs.forEach(c => p.clubs.add(canon(c))); });
    const crest = new Map(Crest.lib.CLUBS.map(c => [c[0], Crest.lib.url(c)]));
    // ad anahtarları: tam ad, soyadı, ilk kelimeden sonrası ("van Persie")
    const N = FB.norm, keys = new Map();
    for (const p of players.values()) {
      const t = p.name.split(' '), ks = new Set([N(p.name)]);
      if (t.length > 1) { ks.add(N(t[t.length - 1])); ks.add(N(t.slice(1).join(''))); }
      for (const k of ks) if (k.length >= 3) { if (!keys.has(k)) keys.set(k, []); keys.get(k).push(p); }
    }
    // kulüp popülerliği (kaç futbolcunun kariyerinde var)
    const pop = new Map();
    for (const p of players.values()) for (const c of p.clubs) pop.set(c, (pop.get(c) || 0) + 1);
    return (built = { players, keys, crest, pop });
  }
  // Yazılan ada uyan futbolcular (soyadı birden çok kişide olabilir: hepsi döner). Tek harf hatası affedilir (6+ harf).
  function find(typed) {
    const db = build(), t = FB.norm(typed);
    if (t.length < 3) return [];
    if (db.keys.has(t)) return db.keys.get(t);
    if (t.length < 6) return [];
    for (const [k, ps] of db.keys) if (k.length >= 7 && G4.lev(k, t) <= 1) return ps;
    return [];
  }
  return {
    build, find, canon,
    flag: nat => FLAG[nat] ? 'https://flagcdn.com/w160/' + FLAG[nat] + '.png' : '',
    crest: club => build().crest.get(club) || '',
    hasFlag: nat => !!FLAG[nat],
  };
})();
