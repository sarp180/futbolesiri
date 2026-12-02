// Sahte Sözlük (Yalan Makinesi) — çevrimiçi grup oyunu (Diğer Oyunlar)
// Akış: kelime çıkar → herkes gizlice sahte tanım yazar → gerçek tanım sahtelerin arasına karışır → herkes gerçeği oylar
//       → ifşa: kim hangi yalanı yazdı, kim kime kandı. Puan: gerçeği bilen +2, yalanına kanan her kişi için yazarı +1.
// Oda ve bekleme alanı social.js'teki grup altyapısını kullanır (Semt 360 / Bomba ile aynı). Hamleler room.tx ile atomik.
// Kullanır: duello.js (Duel, clone), social.js (Soc, groupResult), index.html ($, Home), firebase.js (window.FE).

// [kelime, kategori, gerçek tanım] — anlamı sözlüklerde (TDK, tıp sözlükleri) bilinen, az duyulan kelimeler
const SOZLUK = [
  ['Müstehzi', 'eski Türkçe', 'Alaycı, alay eden, alaylı.'],
  ['Lakayt', 'eski Türkçe', 'İlgisiz, aldırmaz, kayıtsız.'],
  ['Hezeyan', 'eski Türkçe', 'Saçmalama, sayıklama; anlamsız ve tutarsız söz.'],
  ['Abus', 'eski Türkçe', 'Asık suratlı, somurtkan.'],
  ['Ahraz', 'eski Türkçe', 'Dilsiz, konuşamayan.'],
  ['Ağyar', 'eski Türkçe', 'Başkaları, yabancılar; özellikle âşığın rakipleri.'],
  ['Muhayyile', 'eski Türkçe', 'Hayal gücü, imgelem.'],
  ['İstiskal', 'eski Türkçe', 'Birine soğuk davranma, onu hoş karşılamama.'],
  ['Kerhen', 'eski Türkçe', 'İstemeyerek, zorla, gönülsüzce.'],
  ['Zevzek', 'Türkçe', 'Yersiz şakalar yapan, saçma sapan konuşan, boşboğaz.'],
  ['Mültefit', 'eski Türkçe', 'İltifat eden, nazik, ilgili davranan.'],
  ['Müphem', 'eski Türkçe', 'Belirsiz, açık olmayan, kapalı.'],
  ['Müteessir', 'eski Türkçe', 'Üzgün, kederli; bir olaydan etkilenmiş.'],
  ['Teamül', 'eski Türkçe', 'Zamanla yerleşip gelenek hâline gelmiş uygulama.'],
  ['Tahayyül', 'eski Türkçe', 'Bir şeyi hayalde canlandırma, düşleme.'],
  ['Mütemadiyen', 'eski Türkçe', 'Sürekli olarak, durmadan, aralıksız.'],
  ['Hasbelkader', 'eski Türkçe', 'Rastlantı sonucu, tesadüfen, kaderin getirdiği gibi.'],
  ['Gaile', 'eski Türkçe', 'Dert, tasa, baş ağrıtan iş.'],
  ['Velvele', 'eski Türkçe', 'Gürültü, patırtı, yaygara.'],
  ['Aheste', 'eski Türkçe', 'Yavaş, ağır, acele etmeden.'],
  ['Pejmürde', 'eski Türkçe', 'Kılıksız, üstü başı perişan, yıpranmış.'],
  ['Fersude', 'eski Türkçe', 'Eskimiş, yıpranmış, aşınmış.'],
  ['Ruhsar', 'eski Türkçe', 'Yanak; yüz.'],
  ['Tekâmül', 'eski Türkçe', 'Olgunlaşma, gelişip ilerleme; evrim.'],
  ['Mütereddit', 'eski Türkçe', 'Kararsız, tereddüt eden.'],
  ['Bihaber', 'eski Türkçe', 'Bir şeyden haberi olmayan, habersiz.'],
  ['İlelebet', 'eski Türkçe', 'Sonsuza kadar, ebediyen.'],
  ['Haşin', 'eski Türkçe', 'Sert, kaba, hırçın.'],
  ['Mehtap', 'eski Türkçe', 'Ay ışığı.'],
  ['Mütevekkil', 'eski Türkçe', 'İşini Allah\'a bırakan, başına geleni kabullenen.'],
  ['Tevekkeli', 'eski Türkçe', 'Boşuna, sebepsiz yere ("tevekkeli değil": boşuna değilmiş).'],
  ['Şatafat', 'eski Türkçe', 'Gösteriş, aşırı süs ve debdebe.'],
  ['Bîçare', 'eski Türkçe', 'Çaresiz, zavallı.'],
  ['Şeytan tüyü', 'deyim', 'Bir kişiyi kendine çeken, sevimli kılan doğal özellik.'],
  ['Borborigmus', 'tıp', 'Bağırsaklarda gaz hareketinin çıkardığı guruldama sesi.'],
  ['Bruksizm', 'tıp', 'Dişleri, çoğunlukla uykuda, istemsizce sıkma ve gıcırdatma.'],
  ['Halitozis', 'tıp', 'Ağız kokusu.'],
  ['Singultus', 'tıp', 'Hıçkırık.'],
  ['Epistaksis', 'tıp', 'Burun kanaması.'],
  ['Sternütasyon', 'tıp', 'Hapşırma.'],
  ['Prozopagnozi', 'tıp', 'Tanıdık yüzleri tanıyamama bozukluğu, yüz körlüğü.'],
  ['Onikofaji', 'tıp', 'Tırnak yeme alışkanlığı.'],
  ['Trikotillomani', 'tıp', 'Kişinin kendi saçını ya da kılını karşı konulmaz bir istekle yolması.'],
  ['Hiperhidroz', 'tıp', 'Aşırı terleme.'],
  ['Glossofobi', 'tıp', 'Topluluk önünde konuşma korkusu.'],
  ['Nomofobi', 'tıp', 'Cep telefonundan uzak kalma ya da ulaşamama korkusu.'],
  ['Akrofobi', 'tıp', 'Yükseklik korkusu.'],
  ['Pandikülasyon', 'tıp', 'Esnerken aynı anda gerinme.'],
  ['Petrikor', 'bilim', 'Kuru toprağa yağmur yağınca yayılan hoş koku.'],
  ['Defenestrasyon', 'tarih', 'Birini pencereden aşağı atma eylemi.'],
  ['Hygge', 'Danca', 'Sıcak, rahat ve huzurlu bir ortamda olmanın verdiği mutluluk hissi.'],
  ['Kummerspeck', 'Almanca', 'Üzüntüden fazla yemek yiyerek alınan kilo (sözcük anlamı: dert pastırması).'],
  ['Tsundoku', 'Japonca', 'Kitap alıp okumadan biriktirme, okunmamış kitap yığını.'],
  ['Komorebi', 'Japonca', 'Ağaç yapraklarının arasından süzülen güneş ışığı.'],
  ['Sobremesa', 'İspanyolca', 'Yemek bittikten sonra masada kalkmadan sohbete devam etme.'],
  ['Gökotta', 'İsveççe', 'Kuş seslerini dinlemek için sabah erkenden kalkıp dışarı çıkma.'],
  ['Fika', 'İsveççe', 'Kahve ve tatlı eşliğinde arkadaşlarla verilen mola.'],
  ['Mamihlapinatapai', 'Yagan dili', 'İki kişinin, ikisinin de istediği ama başlatmaya çekindiği bir şeyi diğerinin yapmasını bekleyerek birbirine bakması.'],
  ['Schadenfreude', 'Almanca', 'Başkasının başına gelen kötülükten zevk alma.'],
  ['Wanderlust', 'Almanca', 'Gezip dünyayı görmeye duyulan güçlü istek.'],
];

const SZ_ROUNDS = 5, SZ_MAX = 160;
Duel.sozluk = {
  init(players) {
    const deck = Soc.shuffle([...SOZLUK.keys()]).slice(0, SZ_ROUNDS);
    const w = SOZLUK[deck[0]];
    return { deck, r: 0, R: deck.length, phase: 'write', word: w[0], cat: w[1], real: w[2], order: Soc.shuffle(players),
      fakes: {}, opts: [], votes: {}, gain: {}, sc: Object.fromEntries(players.map(u => [u, 0])), left: {}, over: null, why: '' };
  },
  mount(ctx) {
    const { root, room, me, names } = ctx;
    let S = null, ended = false, finT = 0, drawn = '';
    root.innerHTML = `
      <div class="dz sz">
        <div class="sz-head"><p class="geo-k" id="cat"></p><h2 class="sz-word" id="word"></h2><p class="sz-step" id="step"></p></div>
        <div class="sz-body" id="body"></div>
        <div class="sz-score" id="sc"></div>
      </div>`;
    const q = s => root.querySelector(s);
    const nm = u => u === me ? 'Sen' : '@' + Soc.esc(names[u] || '?');
    const active = st => st.order.filter(u => !(st.left || {})[u]);
    // Oda sahibi yönetir; o ayrıldıysa herkes ilerletebilir (oyun kilitlenmesin)
    const leader = () => S && (S.host === me || !S.host || (S.state.left || {})[S.host]);
    const norm = t => String(t).toLocaleLowerCase('tr').replace(/[^\p{L}\p{N}]+/gu, '');

    // Oylamaya geç: gerçek tanım + yazılan sahteler karıştırılır
    const toVote = s => {
      const list = [{ id: 'real', text: s.real }].concat(Object.keys(s.fakes).filter(u => active(s).includes(u)).map(u => ({ id: u, text: s.fakes[u] })));
      return { 'state.phase': 'vote', 'state.opts': Soc.shuffle(list), 'state.votes': {} };
    };
    // Sonuç: gerçeği bilen +2; her oy, sahte tanımın yazarına +1 (kendine oy veremez)
    const toReveal = s => {
      const sc = Object.assign({}, s.sc), gain = {};
      const add = (u, n) => { sc[u] = (sc[u] || 0) + n; gain[u] = (gain[u] || 0) + n; };
      for (const [v, pick] of Object.entries(s.votes)) {
        if (pick === 'real') add(v, 2);
        else if (pick !== v && s.fakes[pick] !== undefined) add(pick, 1);
      }
      return { 'state.phase': 'reveal', 'state.sc': sc, 'state.gain': gain };
    };
    const tx = fn => room.tx(d => fn(d.state)).catch(() => {});

    function submitFake() {
      const ta = q('#fake'), t = ta.value.replace(/\s+/g, ' ').trim().slice(0, SZ_MAX);
      if (t.length < 4) { q('#fm').textContent = 'Biraz daha yaz: gerçekmiş gibi bir tanım.'; return; }
      if (norm(t) === norm(S.state.real)) { q('#fm').textContent = 'Bu gerçek tanımın aynısı, başka bir şey yaz.'; return; }
      const r = S.state.r, text = window.Clean ? Clean.text(t) : t;
      q('#fs').disabled = true;
      tx(s => {
        if (s.phase !== 'write' || s.r !== r || s.over) return null;
        const fakes = Object.assign({}, s.fakes, { [me]: text });
        const p = { ['state.fakes.' + me]: text };
        return active(s).every(u => fakes[u] !== undefined) ? Object.assign(p, toVote({ ...s, fakes })) : p;
      });
    }
    function vote(id) {
      const r = S.state.r;
      tx(s => {
        if (s.phase !== 'vote' || s.r !== r || s.votes[me] !== undefined || id === me) return null;
        const votes = Object.assign({}, s.votes, { [me]: id });
        const voters = active(s);
        const p = { ['state.votes.' + me]: id };
        return voters.every(u => votes[u] !== undefined) ? Object.assign(p, toReveal({ ...s, votes })) : p;
      });
    }
    const forceVote = () => { const r = S.state.r; tx(s => (s.phase === 'write' && s.r === r && Object.keys(s.fakes).length ? toVote(s) : null)); };
    const forceReveal = () => { const r = S.state.r; tx(s => (s.phase === 'vote' && s.r === r ? toReveal(s) : null)); };
    const next = () => {
      const r = S.state.r;
      tx(s => {
        if (s.phase !== 'reveal' || s.r !== r) return null;
        if (r + 1 >= s.R) return { 'state.phase': 'end', 'state.over': true };
        const w = SOZLUK[s.deck[r + 1]];
        return { 'state.r': r + 1, 'state.phase': 'write', 'state.word': w[0], 'state.cat': w[1], 'state.real': w[2], 'state.fakes': {}, 'state.opts': [], 'state.votes': {}, 'state.gain': {} };
      });
    };

    function render() {
      const st = S.state, act = active(st);
      q('#cat').textContent = 'Sahte Sözlük · ' + st.cat;
      q('#word').textContent = st.word;
      setHTML(q('#sc'), st.order.map(u => `<span class="${u === me ? 'me' : ''} ${(st.left || {})[u] ? 'out' : ''}">${avx(u, names[u])}${nm(u)} <b>${st.sc[u] || 0}</b>${st.gain && st.gain[u] && st.phase === 'reveal' ? `<i>+${st.gain[u]}</i>` : ''}</span>`).join(''));
      // Gövde sadece aşama değişince yeniden çizilir (yazarken kutu silinmesin); sayaçlar her seferinde güncellenir
      const key = st.r + ':' + st.phase + ':' + (st.fakes[me] !== undefined) + ':' + (st.votes[me] !== undefined);
      const body = q('#body');
      if (key !== drawn) {
        drawn = key;
        if (st.phase === 'write' && st.fakes[me] === undefined) {
          q('#step').textContent = 'Tur ' + (st.r + 1) + ' / ' + st.R + ' · Bu kelimenin tanımını gerçekmiş gibi yaz';
          body.innerHTML = `
            <div class="sz-write">
              <textarea id="fake" maxlength="${SZ_MAX}" rows="3" placeholder="Sözlük diliyle, inandırıcı bir tanım yaz…"></textarea>
              <div class="sz-row"><small id="fc">0 / ${SZ_MAX}</small><button class="big" id="fs" type="button">Tanımı gönder</button></div>
              <p class="sz-msg" id="fm"></p>
            </div>`;
          const ta = q('#fake');
          ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitFake(); } });
          ta.oninput = () => { q('#fc').textContent = ta.value.length + ' / ' + SZ_MAX; q('#fm').textContent = ''; };
          q('#fs').onclick = submitFake;
          if (matchMedia('(hover:hover)').matches) ta.focus({ preventScroll: true });
        } else if (st.phase === 'write') {
          q('#step').textContent = 'Tur ' + (st.r + 1) + ' / ' + st.R + ' · Tanımın gizlice gönderildi';
          body.innerHTML = '<div class="sz-wait"><p id="ww"></p><div class="sz-who" id="who"></div><div class="a-btns" id="wa"></div></div>';
        } else if (st.phase === 'vote') {
          q('#step').textContent = st.votes[me] === undefined ? 'Hangisi gerçek tanım? Oyunu ver' : 'Oyun alındı · diğerleri bekleniyor';
          body.innerHTML = `<ol class="sz-opts">${st.opts.map((o, i) => `
            <li><button type="button" class="sz-opt ${st.votes[me] === o.id ? 'on' : ''}" data-id="${Soc.esc(o.id)}" ${o.id === me || st.votes[me] !== undefined ? 'disabled' : ''}>
              <i>${i + 1}</i><span>${Soc.esc(o.text)}</span>${o.id === me ? '<em>senin yalanın</em>' : ''}</button></li>`).join('')}</ol>
            <div class="sz-wait"><p id="ww"></p><div class="a-btns" id="wa"></div></div>`;
          body.querySelectorAll('.sz-opt:not(:disabled)').forEach(b => b.onclick = () => { body.querySelectorAll('.sz-opt').forEach(x => x.disabled = true); b.classList.add('on'); vote(b.dataset.id); });
        } else if (st.phase === 'reveal') {
          q('#step').textContent = 'İfşa! Kim kimi kandırdı?';
          const voters = id => Object.entries(st.votes).filter(([, p]) => p === id).map(([v]) => nm(v));
          body.innerHTML = `<ol class="sz-opts reveal">${st.opts.map((o, i) => {
            const vs = voters(o.id), real = o.id === 'real';
            return `<li class="sz-opt ${real ? 'real' : ''}" style="--d:${i * 120}ms"><i>${i + 1}</i><span>${Soc.esc(o.text)}</span>
              <em>${real ? 'GERÇEK TANIM' : o.id === me ? 'senin yalanın' : 'yalanı yazan: ' + nm(o.id)}</em>
              <small>${vs.length ? (real ? 'bilenler: ' : 'kananlar: ') + vs.join(', ') : real ? 'kimse bilemedi' : 'kimse kanmadı'}</small></li>`;
          }).join('')}</ol>
            <div class="sz-wait"><div class="a-btns" id="wa"></div></div>`;
        }
      }
      // sayaçlar ve oda sahibi tuşları
      const ww = q('#ww'), wa = q('#wa');
      if (st.phase === 'write' && ww) {
        const done = act.filter(u => st.fakes[u] !== undefined);
        ww.textContent = done.length + ' / ' + act.length + ' kişi yazdı';
        const who = q('#who'); if (who) who.innerHTML = act.map(u => `<span class="${st.fakes[u] !== undefined ? 'ok' : ''}">${nm(u)}${st.fakes[u] !== undefined ? ' ✓' : ' · yazıyor…'}</span>`).join('');
        if (wa) wa.innerHTML = leader() && done.length < act.length ? '<button class="big ghost sm" type="button" id="fv">Beklemeden oylamaya geç</button>' : '';
        q('#fv') && (q('#fv').onclick = forceVote);
      } else if (st.phase === 'vote' && ww) {
        const done = act.filter(u => st.votes[u] !== undefined);
        ww.textContent = done.length + ' / ' + act.length + ' kişi oy verdi';
        if (wa) wa.innerHTML = leader() && done.length < act.length ? '<button class="big ghost sm" type="button" id="fr">Beklemeden sonucu göster</button>' : '';
        q('#fr') && (q('#fr').onclick = forceReveal);
      } else if (st.phase === 'reveal' && wa) {
        const last = st.r + 1 >= st.R;
        wa.innerHTML = leader() ? `<button class="big" type="button" id="nx">${last ? 'Sonuçları gör' : 'Sonraki kelime'}</button>` : '<p class="sz-msg">Oda sahibi sonraki kelimeye geçirecek…</p>';
        q('#nx') && (q('#nx').onclick = e => { e.currentTarget.disabled = true; next(); });
      }
    }
    function finish() {
      if (ended) return; ended = true;
      const st = S.state;
      if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
      const rank = st.order.map(u => ({ uid: u, score: st.sc[u] || 0, label: (st.left || {})[u] ? 'ayrıldı' : '' })).sort((a, b) => b.score - a.score);
      groupResult(ctx, { rank, why: st.why || '', unit: 'Puan: gerçeği bilmek +2, yalanına kanan her kişi +1', game: 'sozluk' });
    }
    return {
      onState(d) {
        if (ended) return;
        S = d;
        if (d.state.over) { clearTimeout(finT); finT = setTimeout(finish, 300); return; }
        render();
      },
      // ayrılan oyuncu beklenmez; 3 kişiden aza düşerse oyun biter (2 kişiyle anlamsız)
      leave() {
        const p = !ended && S && !S.state.over ? room.tx(d => {
          const st = d.state; if (st.over) return null;
          const left = Object.assign({}, st.left || {}, { [me]: true });
          const rest = st.order.filter(u => !left[u]);
          const patch = { 'state.left': left };
          if (rest.length < 3) { patch['state.over'] = true; patch['state.phase'] = 'end'; patch['state.why'] = 'oyuncu sayısı 3\'ün altına düştü'; }
          return patch;
        }) : null;
        ended = true; return p;
      },
      stop() { ended = true; clearTimeout(finT); },
    };
  },
};

// Diğer Oyunlar kartı: tanıtım + oda kur
const Sozluk = {
  mount(root) {
    root.innerHTML = `
      <section class="a">
        <div class="top"><button class="back">← diğer oyunlar</button><span class="crumb">diğer oyunlar / sahte sözlük</span><span></span></div>
        <div class="a-setup">
          <div>
            <div class="a-big">SAHTE <br>SÖZLÜK</div>
            <details class="a-how"><summary>Nasıl oynanır?</summary>
            <p class="a-rules">
              ekrana az bilinen <b>gerçek</b> bir kelime gelir: eski Türkçe, tuhaf bir tıp terimi ya da başka dilden ilginç bir sözcük.<br>
              herkes kendi telefonunda bu kelimenin tanımını <b>gerçekmiş gibi</b> gizlice yazar.<br>
              sonra bütün sahte tanımlar gerçeğiyle karışıp şık şık listelenir; herkes <b>hangisi gerçek?</b> diye oy verir.<br>
              gerçeği bilen <b>+2</b>, yazdığı yalana kanan her kişi için yazarı <b>+1</b> alır. tur sonunda kim kimi kandırdı ifşa olur. ${SZ_ROUNDS} kelime.
            </p>
            </details>
          </div>
          <div class="a-form">
            <label>çevrimiçi grup oyunu · 3–6 kişi</label>
            <p class="a-dsc">Oda kur, en az iki arkadaşını davet et; herkes katılınca oyunu başlat. Herkes kendi cihazından yazar ve oy verir, tahtada izlenir.</p>
            <div class="cr-best"><div><span>kelime</span><b>${SOZLUK.length}</b></div><div><span>tur</span><b>${SZ_ROUNDS}</b></div><div><span>oyuncu</span><b>3–6</b></div></div>
            <button class="big" id="start">Oda kur ve arkadaşlarını davet et</button>
            <p class="cr-note" id="nt"></p>
          </div>
        </div>
      </section>`;
    $('.back', root).onclick = () => Home.show('diger');
    $('#start', root).onclick = async e => {
      const fe = window.FE, b = e.currentTarget;
      if (!fe) return;
      if (!fe.user()) { fe.openAuth(); $('#nt', root).textContent = 'Oda kurmak için önce giriş yap.'; return; }
      b.disabled = true; b.textContent = 'Oda kuruluyor…';
      try { await fe.createLobby('sozluk'); }
      catch (x) { b.disabled = false; b.textContent = 'Oda kur ve arkadaşlarını davet et'; $('#nt', root).textContent = 'Oda kurulamadı: ' + (fe.errText ? fe.errText(x) : x.message); }
    };
  },
};
