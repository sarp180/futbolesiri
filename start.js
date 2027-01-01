const Start = (() => {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const $1 = (s, r) => r.querySelector(s), $$ = (s, r) => [...r.querySelectorAll(s)];
  const ls = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const ic = p => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
  const MODES = {
    two:    { t: '2 kişi', d: 'Aynı ekranda', i: '<circle cx="8" cy="8" r="3.5"/><path d="M2 20v-1.5A4.5 4.5 0 0 1 6.5 14h3a4.5 4.5 0 0 1 4.5 4.5V20"/><path d="M15.5 4.7a3.5 3.5 0 0 1 0 6.6M17.5 14.2A4.5 4.5 0 0 1 22 18.5V20"/>' },
    bot:    { t: 'Bota karşı', d: 'Tek başına', i: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 8V4M9 13v2M15 13v2M2 13v3M22 13v3"/><circle cx="12" cy="3" r="1"/>' },
    solo:   { t: 'Tek başına', d: 'Rekor dene', i: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-1a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v1"/>' },
    phone:  { t: 'Telefonlarla', d: 'Cevaplar telefondan', i: '<rect x="7" y="2" width="10" height="20" rx="2.5"/><path d="M11 18h2"/>' },
    online: { t: 'Çevrimiçi', d: 'Uzaktaki arkadaşınla', i: '<circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3 3 4 6 4 9.5s-1 6.5-4 9.5c-3-3-4-6-4-9.5s1-6.5 4-9.5z"/>' },
  };
  const user = () => window.FE && FE.user && FE.user();

  function rules(o, mode, son) {
    const list = typeof o.rules === 'function' ? o.rules(mode) : o.rules;
    const ov = document.createElement('div');
    ov.className = 'dlg sx-dlg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Nasıl oynanır');
    const adim = Rehber.html(o.icon), kural = `<ol class="sx-rules">${list.map(r => `<li>${r}</li>`).join('')}</ol>`;
    ov.innerHTML = `<div class="dlg-b"><h2 class="dlg-t">${son ? esc(o.title) : 'Nasıl oynanır?'}</h2>${adim ? `${adim}<details class="rh-d"><summary>Bütün kurallar</summary>${kural}</details>` : kural}${Tam.ipucu()}<button class="big" type="button" ${son ? 'data-tam' : ''}>${son ? 'Anladım, başla' : 'Anladım'}</button></div>`;
    const close = tamam => { if (!ov.isConnected || ov.inert) return; Pencere.kaldir(ov); document.removeEventListener('keydown', key, true); if (son && tamam === true) son(); };
    const key = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('keydown', key, true);
    ov.onclick = e => { if (e.target === ov) close(); };
    $1('button', ov).onclick = () => close(true);
    document.body.append(ov); $1('button', ov).focus();
  }

  function ask(title, text, yes) {
    return new Promise(done => {
      const ov = document.createElement('div');
      ov.className = 'dlg'; ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title);
      ov.innerHTML = `<div class="dlg-b"><div class="dlg-t">${esc(title)}</div><p>${esc(text)}</p><div class="dlg-a"><button class="big ghost" type="button">Vazgeç</button><button class="big" type="button">${esc(yes)}</button></div></div>`;
      const end = v => { Pencere.kaldir(ov); document.removeEventListener('keydown', key, true); done(v); };
      const key = e => { if (e.key === 'Escape') { e.stopPropagation(); end(false); } };
      document.addEventListener('keydown', key, true);
      const [no, ok] = ov.querySelectorAll('button');
      no.onclick = () => end(false); ok.onclick = () => end(true); ov.onclick = e => { if (e.target === ov) end(false); };
      document.body.append(ov); no.focus();
    });
  }

  function mount(root, o) {
    const KEY = 'fe.start.' + o.icon, saved = ls.get(KEY, {}), max = o.max || 2, min = o.min || 2;
    let mode = o.modes.includes(saved.mode) ? saved.mode : o.modes[0];
    let n = Math.max(min, Math.min(max, saved.n || 2)), open = false, off = null, busy = false, ready = !o.ready;
    const names = ls.get('fe.names', []);
    if (!names[0] && user()) names[0] = user().username;
    const save = () => { ls.set(KEY, { mode, n }); ls.set('fe.names', names.slice(0, 8)); };
    const allOpts = () => (o.opts || []).filter(x => !x.only || x.only.includes(mode));
    const opts = () => allOpts().filter(x => !x.main), mains = () => allOpts().filter(x => x.main);
    const val = x => (x.vals.find(v => v[0] === x.val) || x.vals[0])[1];
    const grup = x => (x.vals.find(v => v[0] === x.val) || x.vals[0])[2], sonG = {};
    const back = () => { stop(); Home.show(o.list || 'bolumler'); };
    const stop = () => { if (off) { off(); off = null; } };

    root.innerHTML = `
      <section class="a sx" data-c="${Art.group(o.icon)}">
        <div class="top"><button class="back" type="button">← ${document.documentElement.dataset.layout !== 'salon' && { diger: 'Futbol dışı', pembe: 'Futbol dışı' }[o.list] || 'Oyunlar'}</button><span></span></div>
        <div class="sx-in">
          <header class="sx-l">${Sahne.acik() ? Sahne.vitrin(o) : `<div class="cab cab-xl play" data-c="${Art.group(o.icon)}">${Art.cab(o.icon, esc(o.title), '', 'h1')}</div>`}<p>${esc(o.line)}</p>
            <button class="sbtn sx-how" type="button">Nasıl oynanır?</button></header>
          <div class="sx-r"><div class="sx-modes" role="radiogroup" aria-label="Nasıl oynayacaksın?" style="--m:${o.modes.length}"></div><div class="sx-body"></div></div>
          ${Rehber.html(o.icon)}
        </div>
      </section>`;
    $1('.back', root).onclick = back;
    $1('.sx-how', root).onclick = () => rules(o, mode);
    const body = $1('.sx-body', root), mds = $1('.sx-modes', root);

    function modes() {
      mds.innerHTML = o.modes.map(k => `<button type="button" role="radio" data-m="${k}" aria-checked="${k === mode}" class="${k === mode ? 'on' : ''}">${ic(MODES[k].i)}<b>${k === 'two' && max > 2 ? 'Aynı ekranda' : MODES[k].t}</b><small>${k === 'two' && max > 2 ? min + '–' + max + ' kişi' : MODES[k].d}</small></button>`).join('');
      $$('[data-m]', mds).forEach(b => b.onclick = () => { mode = b.dataset.m; save(); modes(); draw(); });
    }

    const secim = (x, i, v, j) => `<button type="button" data-q="${i}" data-j="${j}" class="${v[0] === x.val ? 'on' : ''}">${esc(v[1])}</button>`;
    const iller = (x, i) => `<div class="seg sx-al">${[...new Set(x.vals.filter(v => v[2] === grup(x)).map(v => v[3]))].map(e => `<section><h3 class="sx-ey">${esc(e)}</h3><div>${x.vals.map((v, j) => (v[2] === grup(x) && v[3] === e ? secim(x, i, v, j) : '')).join('')}</div></section>`).join('')}</div>`;
    function sigdir() {
      if (!body.isConnected) return removeEventListener('resize', sigdir);
      const al = $1('.sx-al', body), go = $1('.sx-go', body), sx = $1('.sx', root); if (!al || !go) return;
      al.style.maxHeight = ''; al.classList.remove('kay');
      const son = innerWidth > 700 && innerWidth > innerHeight ? $1('.sx-in', root) : go;
      for (let i = 0; i < 4; i++) {
        const fark = Math.ceil(son.getBoundingClientRect().bottom + sx.scrollTop + scrollY - innerHeight + 8), h = al.offsetHeight, v = Math.max(Math.min(h, innerHeight < 380 ? 60 : innerHeight < 500 ? 88 : 138), h - fark);
        if (fark <= 0 || v >= h) break;
        al.style.maxHeight = v + 'px'; al.classList.add('kay');
      }
      const s = $1('.on', al); if (s) al.scrollTop += s.getBoundingClientRect().top - al.getBoundingClientRect().top - (al.clientHeight - s.offsetHeight) / 2;
    }
    addEventListener('resize', sigdir); document.fonts && document.fonts.ready.then(sigdir);

    const nameBox = i => `<label class="sx-n sx-n${i}">${Art.who(i + 1)}<input data-i="${i}" maxlength="14" placeholder="Oyuncu ${i + 1}" aria-label="${i + 1}. oyuncunun adı" autocomplete="off" spellcheck="false" value="${esc(names[i] || '')}">${i >= min && i === n - 1 ? '<button type="button" class="sx-del" aria-label="Oyuncuyu çıkar">×</button>' : ''}</label>`;
    const optHTML = () => {
      const l = opts(); if (!l.length) return '';
      return `<div class="sx-opts"><button type="button" class="sx-ob" aria-expanded="${open}"><b>Ayarlar</b><span>${l.filter(x => typeof x.val !== 'boolean').map(x => esc(val(x))).join(' · ')}</span><i aria-hidden="true"></i></button>
        <div class="sx-ol" ${open ? '' : 'hidden'}>${l.map((x, i) => `<div class="sx-o"><span>${esc(x.label)}</span><div class="seg">${x.vals.map((v, j) => `<button type="button" data-o="${i}" data-j="${j}" class="${v[0] === x.val ? 'on' : ''}">${esc(v[1])}</button>`).join('')}</div></div>`).join('')}</div></div>`;
    };

    function draw() {
      stop();
      const note = o.note ? o.note(mode) : '';
      const invite = mode === 'online' && o.invite;
      body.innerHTML =
        (mode === 'two' ? `<div class="sx-names">${Array.from({ length: n }, (_, i) => nameBox(i)).join('')}${n < max ? '<button type="button" class="sbtn sx-add">+ Oyuncu ekle</button>' : ''}</div>` : '')
        + (invite ? '<div class="sx-fr"></div>' : '')
        + (invite ? '' : mains().map((x, i) => `<div class="sx-main${x.gr ? ' sx-mg' : ''}"><h2>${esc(x.label)}</h2>${x.gr ? `<div class="seg sx-gr" role="group" aria-label="Bölge">${x.gr.map(g => `<button type="button" data-g="${i}" data-k="${g.id}" class="${g.id === grup(x) ? 'on' : ''}" aria-pressed="${g.id === grup(x)}">${g.svg}<span>${g.name}</span></button>`).join('')}</div>` : ''}${x.gr ? iller(x, i) : `<div class="seg">${x.vals.map((v, j) => secim(x, i, v, j)).join('')}</div>`}</div>`).join(''))
        + (note ? `<p class="sx-note">${note}</p>` : '')
        + (invite ? '' : `<button class="big sx-go" type="button" data-tam>${mode === 'online' ? 'Oda kur' : mode === 'phone' ? 'QR kodunu aç' : 'BAŞLA'}</button>`)
        + (mode === 'online' && o.join ? '<form class="sx-join"><span>Kodun mu var?</span><input maxlength="5" placeholder="K7M2Q" aria-label="Oda kodu" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="big ghost" type="submit">Katıl</button></form>' : '')
        + '<p class="sx-err" role="alert"></p>' + (invite ? '' : optHTML());
      $$('.sx-names input', body).forEach(i => { i.oninput = () => { names[+i.dataset.i] = i.value; save(); }; i.onkeydown = e => { e.stopPropagation(); if (e.key === 'Enter') { const nx = $1(`.sx-names input[data-i="${+i.dataset.i + 1}"]`, body); nx ? nx.focus() : i.blur(); } }; });
      const add = $1('.sx-add', body); if (add) add.onclick = () => { n++; save(); draw(); };
      const del = $1('.sx-del', body); if (del) del.onclick = e => { e.preventDefault(); n--; save(); draw(); };
      const ob = $1('.sx-ob', body); if (ob) ob.onclick = () => { open = !open; draw(); };
      $$('[data-o]', body).forEach(b => b.onclick = () => { const x = opts()[+b.dataset.o]; x.val = x.vals[+b.dataset.j][0]; x.set(x.val); draw(); });
      $$('[data-q]', body).forEach(b => b.onclick = () => { const x = mains()[+b.dataset.q]; x.val = x.vals[+b.dataset.j][0]; x.set(x.val); draw(); });
      $$('.sx-gr [data-g]', body).forEach(b => b.onclick = () => {
        const x = mains()[+b.dataset.g], k = b.dataset.k; if (k === grup(x)) return;
        sonG[grup(x)] = x.val; x.val = sonG[k] || x.vals.find(v => v[2] === k)[0]; x.set(x.val); draw(); $1(`.sx-gr [data-k="${k}"]`, body).focus({ preventScroll: true });
      });
      sigdir();
      const join = $1('.sx-join', body);
      if (join) join.onsubmit = e => { e.preventDefault(); const m = o.join(join.querySelector('input').value.trim().toUpperCase()); if (m) err(m); };
      const go = $1('.sx-go', body);
      if (go) { go.onclick = () => (gordu() ? run() : rules(o, mode, () => { ls.set(GK, 1); run(); })); if (!ready) { go.disabled = true; go.textContent = 'Yükleniyor…'; } }
      if (invite) { const p = () => friends($1('.sx-fr', body)); p(); const f = window.FE && FE.onFriends && FE.onFriends(p); window.addEventListener('fe-auth', p); window.addEventListener('fe-invite', p); off = () => { if (f) f(); window.removeEventListener('fe-auth', p); window.removeEventListener('fe-invite', p); }; }
    }
    const GK = 'fe.rehber.' + o.icon, gordu = () => !Rehber.var(o.icon) || !!ls.get(GK, 0) || $1('.sx-in>.rh', root).offsetParent !== null;
    const err = m => { const e = $1('.sx-err', body); if (e) e.textContent = m || ''; };
    async function run() {
      if (busy) return;
      save(); err('');
      const b = $1('.sx-go', body), t = b.textContent;
      busy = true; b.disabled = true;
      try { stop(); window.Sahne && Sahne.oynandi && Sahne.oynandi(o.icon); await o.go({ mode, names: mode === 'two' ? Array.from({ length: n }, (_, i) => (names[i] || '').trim() || (window.DIL && DIL.en ? 'Player ' : 'Oyuncu ') + (i + 1)) : [(names[0] || '').trim() || (user() && user().username) || (window.DIL && DIL.en ? 'You' : 'Sen')] }); }
      catch (e) { err(e.message || 'Başlatılamadı, tekrar dene.'); }
      busy = false; if (b.isConnected) { b.disabled = false; b.textContent = t; }
    }

    function friends(el) {
      if (!el || !el.isConnected) return stop();
      if (!user()) {
        el.innerHTML = '<div class="sx-empty"><b>Çevrimiçi oynamak için giriş yap</b><p>Arkadaşlarını listende görür, tek dokunuşla çağırırsın.</p><button class="big" type="button">Giriş yap</button></div>';
        $1('button', el).onclick = () => window.FE && FE.openAuth(); return;
      }
      const list = FE.friends().sort((a, b) => b.online - a.online || a.username.localeCompare(b.username, 'tr'));
      if (!list.length) {
        el.innerHTML = '<div class="sx-empty"><b>Listende arkadaş yok</b><p>Kullanıcı adıyla ekle, sonra buradan çağır.</p><button class="big" type="button">Arkadaş ekle</button></div>';
        $1('button', el).onclick = () => FE.openPanel('friends'); return;
      }
      const st = u => (FE.inviteState ? FE.inviteState(u, o.invite) : '');
      el.innerHTML = `<h2>Kimi çağırıyorsun?</h2><ul>${list.map(f => { const s = st(f.uid); return `<li class="${f.online ? 'on' : ''}"><span class="sx-dot"></span><span class="sx-fn"><b>${esc(f.username)}</b><small>${s === 'pending' ? 'Davet gönderildi, cevap bekleniyor' : s === 'declined' ? 'Bu daveti reddetti' : s === 'expired' ? 'Cevap vermedi' : f.online ? 'Çevrimiçi' : esc(f.seen || 'Çevrimdışı')}</small></span>
        <button type="button" class="big sm" data-u="${esc(f.uid)}" ${FE.davetli(f.uid) ? 'disabled>Davet edildi' : s ? '>Tekrar davet et' : '>Davet et'}</button></li>`; }).join('')}</ul>`;
      $$('[data-u]', el).forEach(b => b.onclick = async () => {
        b.disabled = true; err('');
        try { await FE.invite(b.dataset.u, o.invite); }
        catch (e) { err('Davet gönderilemedi: ' + (FE.errText ? FE.errText(e) : e.message)); }
        friends(el);
      });
    }

    modes(); draw(); if (Sahne.acik()) Sahne.vitrinKur(root, o);
    if (o.ready) o.ready.then(() => { ready = true; if (body.isConnected) draw(); }, () => { if (body.isConnected) err('Oyun verisi yüklenemedi. İnternet bağlantını kontrol edip sayfayı yenile.'); });
    if (o.err) err(o.err);
    return stop;
  }
  return { mount, ask, names: () => ls.get('fe.names', []) };
})();
window.Start = Start;
