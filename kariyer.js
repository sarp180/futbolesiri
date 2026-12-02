// Transfer Geçmişi — futbolcunun kulüplerini kronolojik sırayla gör, kim olduğunu bil (7. bölüm)
// index.html içindeki $, Home, FB (isim sadeleştirme) ve G4.lev (yazım hatası toleransı) kullanılır.
// Veri: kariyeri iyi bilinen oyuncular; büyük kiralıklar dahil, altyapı ve kısa süreler hariç.
// [ad, uyruk, zorluk (1 kolay · 2 orta · 3 zor), [kulüpler, eskiden yeniye], (isteğe bağlı) [takma adlar]]
const Career = (() => {
  const P = [
    ["Cristiano Ronaldo", "Portekiz", 1, ["Sporting CP", "Manchester United", "Real Madrid", "Juventus", "Manchester United", "Al Nassr"]],
    ["Lionel Messi", "Arjantin", 1, ["Barcelona", "PSG", "Inter Miami"]],
    ["Neymar", "Brezilya", 1, ["Santos", "Barcelona", "PSG", "Al Hilal", "Santos"]],
    ["Zlatan Ibrahimović", "İsveç", 1, ["Malmö", "Ajax", "Juventus", "Inter", "Barcelona", "Milan", "PSG", "Manchester United", "LA Galaxy", "Milan"], ["Zlatan"]],
    ["Kylian Mbappé", "Fransa", 1, ["Monaco", "PSG", "Real Madrid"]],
    ["Robert Lewandowski", "Polonya", 1, ["Znicz Pruszków", "Lech Poznań", "Borussia Dortmund", "Bayern Münih", "Barcelona"]],
    ["Luis Suárez", "Uruguay", 1, ["Nacional", "Groningen", "Ajax", "Liverpool", "Barcelona", "Atlético Madrid", "Nacional", "Grêmio", "Inter Miami"]],
    ["Karim Benzema", "Fransa", 1, ["Lyon", "Real Madrid", "Al Ittihad"]],
    ["Erling Haaland", "Norveç", 1, ["Bryne", "Molde", "Red Bull Salzburg", "Borussia Dortmund", "Manchester City"]],
    ["Mohamed Salah", "Mısır", 1, ["Al Mokawloon", "Basel", "Chelsea", "Fiorentina", "Roma", "Liverpool"]],
    ["Arda Güler", "Türkiye", 1, ["Fenerbahçe", "Real Madrid"]],
    ["Kevin De Bruyne", "Belçika", 1, ["Genk", "Chelsea", "Werder Bremen", "Wolfsburg", "Manchester City", "Napoli"]],
    ["Edin Džeko", "Bosna-Hersek", 1, ["Željezničar", "Teplice", "Wolfsburg", "Manchester City", "Roma", "Inter", "Fenerbahçe", "Fiorentina"]],
    ["Mauro Icardi", "Arjantin", 1, ["Sampdoria", "Inter", "PSG", "Galatasaray"]],
    ["Ángel Di María", "Arjantin", 1, ["Rosario Central", "Benfica", "Real Madrid", "Manchester United", "PSG", "Juventus", "Benfica", "Rosario Central"]],
    ["Wesley Sneijder", "Hollanda", 1, ["Ajax", "Real Madrid", "Inter", "Galatasaray", "Nice", "Al Gharafa", "Utrecht"]],
    ["Didier Drogba", "Fildişi Sahili", 1, ["Le Mans", "Guingamp", "Marsilya", "Chelsea", "Shanghai Shenhua", "Galatasaray", "Chelsea", "Montreal Impact"]],
    ["Hakan Çalhanoğlu", "Türkiye", 1, ["Karlsruhe", "Hamburg", "Bayer Leverkusen", "Milan", "Inter"]],
    ["Victor Osimhen", "Nijerya", 1, ["Wolfsburg", "Charleroi", "Lille", "Napoli", "Galatasaray"]],
    ["Mesut Özil", "Almanya", 1, ["Schalke 04", "Werder Bremen", "Real Madrid", "Arsenal", "Fenerbahçe", "Başakşehir"]],
    ["David Beckham", "İngiltere", 1, ["Manchester United", "Real Madrid", "LA Galaxy", "Milan", "PSG"]],
    ["Gareth Bale", "Galler", 1, ["Southampton", "Tottenham", "Real Madrid", "Tottenham", "Real Madrid", "Los Angeles FC"]],
    ["Romelu Lukaku", "Belçika", 1, ["Anderlecht", "Chelsea", "West Bromwich", "Everton", "Manchester United", "Inter", "Chelsea", "Inter", "Roma", "Napoli"]],
    ["Ronaldinho", "Brezilya", 1, ["Grêmio", "PSG", "Barcelona", "Milan", "Flamengo", "Atlético Mineiro", "Querétaro", "Fluminense"]],
    ["Fernando Torres", "İspanya", 1, ["Atlético Madrid", "Liverpool", "Chelsea", "Milan", "Atlético Madrid", "Sagan Tosu"]],
    ["Sergio Ramos", "İspanya", 1, ["Sevilla", "Real Madrid", "PSG", "Sevilla", "Monterrey"]],
    ["Luka Modrić", "Hırvatistan", 1, ["Dinamo Zagreb", "Tottenham", "Real Madrid", "Milan"]],
    ["Arda Turan", "Türkiye", 1, ["Galatasaray", "Manisaspor", "Galatasaray", "Atlético Madrid", "Barcelona", "Başakşehir", "Galatasaray"]],

    ["Arjen Robben", "Hollanda", 2, ["Groningen", "PSV", "Chelsea", "Real Madrid", "Bayern Münih", "Groningen"]],
    ["Andrea Pirlo", "İtalya", 2, ["Brescia", "Inter", "Milan", "Juventus", "New York City"]],
    ["Gianluigi Buffon", "İtalya", 2, ["Parma", "Juventus", "PSG", "Juventus", "Parma"]],
    ["Samuel Eto'o", "Kamerun", 2, ["Real Madrid", "Mallorca", "Barcelona", "Inter", "Anzhi", "Chelsea", "Everton", "Sampdoria", "Antalyaspor", "Konyaspor", "Katar SC"]],
    ["Radamel Falcao", "Kolombiya", 2, ["River Plate", "Porto", "Atlético Madrid", "Monaco", "Manchester United", "Chelsea", "Monaco", "Galatasaray", "Rayo Vallecano", "Millonarios"]],
    ["Gheorghe Hagi", "Romanya", 2, ["Farul Constanța", "Sportul Studențesc", "Steaua Bükreş", "Real Madrid", "Brescia", "Barcelona", "Galatasaray"]],
    ["Robin van Persie", "Hollanda", 2, ["Feyenoord", "Arsenal", "Manchester United", "Fenerbahçe", "Feyenoord"]],
    ["Roberto Carlos", "Brezilya", 2, ["União São João", "Palmeiras", "Inter", "Real Madrid", "Fenerbahçe", "Corinthians", "Anzhi"]],
    ["Ricardo Quaresma", "Portekiz", 2, ["Sporting CP", "Barcelona", "Porto", "Inter", "Chelsea", "Beşiktaş", "Al Ahli", "Porto", "Beşiktaş", "Kasımpaşa", "Vitória Guimarães"]],
    ["Fernando Muslera", "Uruguay", 2, ["Montevideo Wanderers", "Lazio", "Galatasaray", "Estudiantes"]],
    ["Ciro Immobile", "İtalya", 2, ["Pescara", "Genoa", "Torino", "Borussia Dortmund", "Sevilla", "Torino", "Lazio", "Beşiktaş", "Bologna"]],
    ["Mario Balotelli", "İtalya", 2, ["Inter", "Manchester City", "Milan", "Liverpool", "Milan", "Nice", "Marsilya", "Brescia", "Monza", "Adana Demirspor", "Sion", "Adana Demirspor", "Genoa"]],
    ["Toni Kroos", "Almanya", 2, ["Bayern Münih", "Bayer Leverkusen", "Bayern Münih", "Real Madrid"]],
    ["Antoine Griezmann", "Fransa", 2, ["Real Sociedad", "Atlético Madrid", "Barcelona", "Atlético Madrid"]],
    ["Paulo Dybala", "Arjantin", 2, ["Instituto", "Palermo", "Juventus", "Roma"]],
    ["Emre Belözoğlu", "Türkiye", 2, ["Galatasaray", "Inter", "Newcastle United", "Fenerbahçe", "Atlético Madrid", "Fenerbahçe", "Başakşehir", "Fenerbahçe"]],
    ["Hakan Şükür", "Türkiye", 2, ["Sakaryaspor", "Bursaspor", "Galatasaray", "Torino", "Galatasaray", "Inter", "Parma", "Blackburn Rovers", "Galatasaray"]],
    ["Nihat Kahveci", "Türkiye", 2, ["Beşiktaş", "Real Sociedad", "Villarreal", "Beşiktaş"]],
    ["Rüştü Reçber", "Türkiye", 2, ["Antalyaspor", "Fenerbahçe", "Barcelona", "Fenerbahçe", "Beşiktaş"]],
    ["Kaká", "Brezilya", 2, ["São Paulo", "Milan", "Real Madrid", "Milan", "São Paulo", "Orlando City"]],
    ["Ronaldo Nazário", "Brezilya", 2, ["Cruzeiro", "PSV", "Barcelona", "Inter", "Real Madrid", "Milan", "Corinthians"], ["Ronaldo", "R9"]],
    ["Andriy Shevchenko", "Ukrayna", 2, ["Dinamo Kiev", "Milan", "Chelsea", "Milan", "Dinamo Kiev"]],
    ["Franck Ribéry", "Fransa", 2, ["Boulogne", "Alès", "Brest", "Metz", "Galatasaray", "Marsilya", "Bayern Münih", "Fiorentina", "Salernitana"]],
    ["Lukas Podolski", "Almanya", 2, ["Köln", "Bayern Münih", "Köln", "Arsenal", "Inter", "Galatasaray", "Vissel Kobe", "Antalyaspor", "Górnik Zabrze"]],
    ["Wayne Rooney", "İngiltere", 2, ["Everton", "Manchester United", "Everton", "DC United", "Derby County"]],
    ["Pepe", "Portekiz", 2, ["Marítimo", "Porto", "Real Madrid", "Beşiktaş", "Porto"]],
    ["Carlos Tevez", "Arjantin", 2, ["Boca Juniors", "Corinthians", "West Ham", "Manchester United", "Manchester City", "Juventus", "Boca Juniors", "Shanghai Shenhua", "Boca Juniors"]],
    ["Zinedine Zidane", "Fransa", 2, ["Cannes", "Bordeaux", "Juventus", "Real Madrid"]],
    ["Gonzalo Higuaín", "Arjantin", 2, ["River Plate", "Real Madrid", "Napoli", "Juventus", "Milan", "Chelsea", "Juventus", "Inter Miami"]],
    ["Edinson Cavani", "Uruguay", 2, ["Danubio", "Palermo", "Napoli", "PSG", "Manchester United", "Valencia", "Boca Juniors"]],
    ["Memphis Depay", "Hollanda", 2, ["PSV", "Manchester United", "Lyon", "Barcelona", "Atlético Madrid", "Corinthians"]],

    ["Hamit Altıntop", "Türkiye", 3, ["Wattenscheid", "Schalke 04", "Bayern Münih", "Real Madrid", "Galatasaray", "Darmstadt"]],
    ["Yıldıray Baştürk", "Türkiye", 3, ["Wattenscheid", "Bochum", "Bayer Leverkusen", "Hertha Berlin", "Stuttgart", "Blackburn Rovers"]],
    ["Dirk Kuyt", "Hollanda", 3, ["Utrecht", "Feyenoord", "Liverpool", "Fenerbahçe", "Feyenoord"]],
    ["Diego Lugano", "Uruguay", 3, ["Nacional", "São Paulo", "Fenerbahçe", "PSG", "Málaga", "West Bromwich", "Häcken", "Cerro Porteño", "São Paulo"]],
    ["Felipe Melo", "Brezilya", 3, ["Flamengo", "Cruzeiro", "Grêmio", "Mallorca", "Racing Santander", "Almería", "Fiorentina", "Juventus", "Galatasaray", "Inter", "Palmeiras", "Fluminense"]],
    ["Mario Jardel", "Brezilya", 3, ["Vasco da Gama", "Grêmio", "Porto", "Galatasaray", "Sporting CP", "Bolton Wanderers"]],
    ["Jay-Jay Okocha", "Nijerya", 3, ["Borussia Neunkirchen", "Eintracht Frankfurt", "Fenerbahçe", "PSG", "Bolton Wanderers", "Katar SC", "Hull City"]],
    ["Pierre van Hooijdonk", "Hollanda", 3, ["RBC Roosendaal", "NAC Breda", "Celtic", "Nottingham Forest", "Vitesse", "Benfica", "Feyenoord", "Fenerbahçe", "NAC Breda", "Feyenoord"]],
    ["Ivan Rakitić", "Hırvatistan", 3, ["Basel", "Schalke 04", "Sevilla", "Barcelona", "Sevilla", "Al Shabab", "Hajduk Split"]],
    ["Jürgen Klinsmann", "Almanya", 3, ["Stuttgarter Kickers", "Stuttgart", "Inter", "Monaco", "Tottenham", "Bayern Münih", "Sampdoria", "Tottenham"]],
    ["Ruud van Nistelrooy", "Hollanda", 3, ["Den Bosch", "Heerenveen", "PSV", "Manchester United", "Real Madrid", "Hamburg", "Málaga"]],
    ["Michael Ballack", "Almanya", 3, ["Chemnitzer FC", "Kaiserslautern", "Bayer Leverkusen", "Bayern Münih", "Chelsea", "Bayer Leverkusen"]],
    ["Samir Nasri", "Fransa", 3, ["Marsilya", "Arsenal", "Manchester City", "Sevilla", "Antalyaspor", "West Ham", "Anderlecht"]],
    ["Bafétimbi Gomis", "Fransa", 3, ["Saint-Étienne", "Lyon", "Swansea City", "Marsilya", "Galatasaray", "Al Hilal", "Galatasaray", "Kawasaki Frontale"]],
    ["Klaas-Jan Huntelaar", "Hollanda", 3, ["Heerenveen", "Ajax", "Real Madrid", "Milan", "Schalke 04", "Ajax"]],
    ["Patrick Kluivert", "Hollanda", 3, ["Ajax", "Milan", "Barcelona", "Newcastle United", "Valencia", "PSV", "Lille"]],
    ["Xabi Alonso", "İspanya", 3, ["Real Sociedad", "Liverpool", "Real Madrid", "Bayern Münih"]],
    ["Javier Mascherano", "Arjantin", 3, ["River Plate", "Corinthians", "West Ham", "Liverpool", "Barcelona", "Hebei China Fortune", "Estudiantes"]],
    ["Dani Alves", "Brezilya", 3, ["Bahia", "Sevilla", "Barcelona", "Juventus", "PSG", "São Paulo", "Barcelona", "Pumas"]],
    ["Alexis Sánchez", "Şili", 3, ["Cobreloa", "Udinese", "Barcelona", "Arsenal", "Manchester United", "Inter", "Marsilya", "Inter", "Udinese", "Sevilla"]],
    ["Mario Gómez", "Almanya", 3, ["Stuttgart", "Bayern Münih", "Fiorentina", "Beşiktaş", "Wolfsburg", "Stuttgart"]],
    ["Raúl", "İspanya", 3, ["Real Madrid", "Schalke 04", "Al Sadd", "New York Cosmos"]],
  ];
  const ROUNDS = 10, MAXP = 3, TRIES = 3;
  const DIFFS = { kolay: ['kolay', 'herkesin bildiği yıldızlar', [1]], orta: ['orta', 'yıldızlar + efsaneler', [1, 2]], zor: ['zor', 'hepsi, az bilinen kariyerler dahil', [1, 2, 3]] };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  // Kabul: tam ad, soyadı (son kelime), ilk kelimeden sonrası ("van Persie"); tek harf yazım hatası affedilir (6+ harf)
  function accepts(name, typed, alias = []) {
    const N = FB.norm, t = N(typed);
    if (t.length < 2) return false;
    const p = name.split(' '), keys = new Set([N(name), ...alias.map(N)]);
    if (p.length > 1) { keys.add(N(p[p.length - 1])); keys.add(N(p.slice(1).join(''))); }
    return [...keys].some(k => k.length >= 2 && (k === t || (k.length >= 7 && t.length >= 6 && G4.lev(k, t) <= 1)));
  }
  const bestKey = 'fe.kariyerBest';
  const getBest = () => { try { return +localStorage.getItem(bestKey) || 0; } catch (e) { return 0; } };

  return {
    lib: { P, accepts },
    mount(root) {
      let alive = true, cfg = (() => { try { return localStorage.getItem('fe.kariyerDiff') || 'kolay'; } catch (e) { return 'kolay'; } })();
      const toList = () => Home.show('bolumler');
      function setup() {
        root.innerHTML = `
          <section class="a">
            <div class="top"><button class="back">← bölümler</button><span class="crumb">07 / transfer geçmişi</span><span></span></div>
            <div class="a-setup">
              <div>
                <div class="a-big">TRANSFER <br>GEÇMİŞİ</div>
                <details class="a-how"><summary>Nasıl oynanır?</summary>
                <p class="a-rules">
                  ekranda bir futbolcunun oynadığı kulüpler <b>eskiden yeniye</b> sırayla çıkar: Ajax → Juventus → Inter → …<br>
                  kariyere bakıp futbolcuyu bul. her soru <b>${MAXP} puan</b>; aldığın her ipucu (uyruk, kulüp sayısı, ilk harf) 1 puan düşürür.<br>
                  ${TRIES} yanlış hakkın var; pas dersen cevap gösterilir. soyadı yazmak yeter: <b>ibrahimovic</b>.<br>
                  ${ROUNDS} tur. tahtada sınıfça oynarken ilk bilen kazanır.
                </p>
                </details>
              </div>
              <div class="a-form">
                <label>zorluk</label>
                <div class="seg" id="sd"></div>
                <div class="a-dsc" id="dd"></div>
                <div class="cr-best"><div><span>rekorun</span><b>${getBest()}</b></div><div><span>en fazla</span><b>${ROUNDS * MAXP}</b></div><div><span>futbolcu</span><b>${P.length}</b></div></div>
                <button class="big" id="start">başlat</button>
              </div>
            </div>
          </section>`;
        $('.back', root).onclick = toList;
        const segs = () => {
          $('#sd', root).innerHTML = Object.keys(DIFFS).map(k => `<button data-k="${k}" class="${cfg === k ? 'on' : ''}">${DIFFS[k][0]}</button>`).join('');
          $('#dd', root).textContent = DIFFS[cfg][1];
          $('#sd', root).querySelectorAll('button').forEach(b => b.onclick = () => { cfg = b.dataset.k; try { localStorage.setItem('fe.kariyerDiff', cfg); } catch (e) {} segs(); });
        };
        segs();
        $('#start', root).onclick = play;
      }

      function play() {
        const pool = P.filter(p => DIFFS[cfg][2].includes(p[2]));
        const deck = shuffle(pool).slice(0, Math.min(ROUNDS, pool.length));
        const S = { i: 0, score: 0, hints: 0, tries: 0, done: false, log: [] };
        root.innerHTML = `
          <section class="tr">
            <div class="top"><button class="back">← bölümler</button><span class="crumb">07 / transfer geçmişi · ${DIFFS[cfg][0]}</span>
              <div class="cr-hud"><span>Tur <b id="rd"></b></span><span><b id="sc">0</b> puan</span></div></div>
            <div class="tr-main">
              <div class="tr-card">
                <p class="geo-k" id="tk"></p>
                <ol class="tr-chain" id="ch"></ol>
                <div class="tr-hints" id="hs"></div>
              </div>
              <p class="tr-worth" id="wo"></p>
              <form class="q-form tr-form" id="f" autocomplete="off"><input id="in" placeholder="futbolcunun adı…" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" enterkeyhint="send"><button type="submit" class="big">tahmin</button></form>
              <div class="tr-acts" id="ac"></div>
              <p class="q-msg" id="msg" aria-live="polite"></p>
            </div>
          </section>`;
        $('.back', root).onclick = toList;
        const inp = $('#in', root), msg = (t, k) => { const m = $('#msg', root); m.innerHTML = t; m.className = 'q-msg ' + (k || ''); };
        inp.addEventListener('keydown', e => e.stopPropagation());
        const cur = () => deck[S.i];
        const worth = () => Math.max(1, MAXP - S.hints);
        function hintList(p) {
          const N = FB.norm(p[0].split(' ').pop());
          return ['uyruk: ' + p[1], p[3].length + ' kulüp · ' + new Set(p[3]).size + ' farklı', 'soyadının ilk harfi: ' + N[0]];
        }
        function draw(fresh) {
          const p = cur();
          $('#rd', root).textContent = (S.i + 1) + '/' + deck.length;
          $('#sc', root).textContent = S.score;
          $('#tk', root).textContent = 'Kariyer · eskiden yeniye';
          if (fresh) {
            $('#ch', root).innerHTML = p[3].map((c, k) => `<li style="--d:${k * 90}ms"><span>${esc(c)}</span></li>`).join('');
          }
          $('#hs', root).innerHTML = hintList(p).slice(0, S.hints).map(h => `<span>${esc(h)}</span>`).join('');
          $('#wo', root).textContent = S.done ? '' : 'şimdi bilirsen +' + worth() + ' puan · ' + (TRIES - S.tries) + ' hak';
          const ac = $('#ac', root);
          ac.innerHTML = '';
          const add = (t, cls, fn, dis) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = t; b.disabled = !!dis; b.onclick = fn; ac.append(b); };
          if (S.done) add(S.i + 1 >= deck.length ? 'sonuçlar' : 'sonraki futbolcu', 'big', nextRound);
          else { add(S.hints >= 3 ? 'ipucu kalmadı' : 'ipucu al (−1)', 'big ghost', hint, S.hints >= 3); add('pas · cevabı göster', 'big ghost', () => reveal(false)); }
          inp.disabled = S.done; $('#f button', root).disabled = S.done;
        }
        function hint() { if (S.done || S.hints >= 3) return; S.hints++; draw(false); }
        function reveal(won) {
          S.done = true;
          const p = cur(), pts = won ? worth() : 0;
          S.score += pts; S.log.push({ n: p[0], pts });
          msg(won ? 'Doğru! <b>' + esc(p[0]) + '</b> · +' + pts : 'Cevap: <b>' + esc(p[0]) + '</b>', won ? 'ok' : 'no');
          draw(false);
          if (matchMedia('(hover:hover)').matches) $('#ac .big', root)?.focus({ preventScroll: true });
        }
        function nextRound() {
          S.i++;
          if (S.i >= deck.length) return finish();
          Object.assign(S, { hints: 0, tries: 0, done: false });
          inp.value = ''; msg(''); draw(true);
          if (matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true });
        }
        $('#f', root).onsubmit = e => {
          e.preventDefault();
          if (S.done) return;
          const t = inp.value.trim(); if (!t) return;
          if (accepts(cur()[0], t, cur()[4])) { inp.value = cur()[0]; inp.classList.remove('bad'); return reveal(true); }
          S.tries++; inp.value = '';
          inp.classList.remove('bad'); void inp.offsetWidth; inp.classList.add('bad');
          if (S.tries >= TRIES) return reveal(false);
          msg('Olmadı, ' + (TRIES - S.tries) + ' hakkın kaldı.', 'no'); draw(false);
        };
        function finish() {
          const before = getBest(), pb = S.score > before;
          if (pb) try { localStorage.setItem(bestKey, S.score); } catch (e) {}
          if (window.FE) FE.logScore('kariyer', S.score, { mode: 'solo', pb });
          root.innerHTML = `
            <section class="cr cr-end">
              <div class="top"><button class="back">← bölümler</button><span class="crumb">07 / transfer geçmişi · bitti</span><span></span></div>
              <div class="geo-card wide">
                <p class="geo-k">Transfer Geçmişi · ${DIFFS[cfg][0]}${pb ? ' · <span class="cr-rec">yeni rekor</span>' : ''}</p>
                <p class="geo-big">${S.score}<small> / ${deck.length * MAXP} puan</small></p>
                <ol class="geo-log">${S.log.map((x, i) => `<li><span>${i + 1}. ${esc(x.n)}</span><b>${x.pts ? '✓' : '✗'}</b><i>+${x.pts}</i></li>`).join('')}</ol>
                <div class="a-btns"><button class="big" id="again">Tekrar oyna</button><button class="big ghost" id="home">Bölümler</button></div>
              </div>
            </section>`;
          $('.back', root).onclick = toList; $('#home', root).onclick = toList; $('#again', root).onclick = play;
        }
        draw(true);
        if (matchMedia('(hover:hover)').matches) inp.focus({ preventScroll: true });
      }
      setup();
      return () => { alive = false; };
    },
  };
})();
