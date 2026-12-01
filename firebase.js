// futbolesiri — hesap, arkadaşlar ve canlı sohbet (Firebase Auth + Firestore)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  setPersistence, browserLocalPersistence, browserSessionPersistence, sendPasswordResetEmail, updateProfile
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, setDoc, deleteDoc, updateDoc, collection, query, where, orderBy, limit,
  onSnapshot, writeBatch, runTransaction, serverTimestamp, increment, getDocs
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyAWkvrjsDnYY7x2N49tKXz4RfvU__Fn0Vg',
  authDomain: 'futbolesiri-b2b7b.firebaseapp.com',
  projectId: 'futbolesiri-b2b7b',
  storageBucket: 'futbolesiri-b2b7b.firebasestorage.app',
  messagingSenderId: '500861638636',
  appId: '1:500861638636:web:6bb5996aa4904e43ead2c9',
  measurementId: 'G-CH798QT7Z4'
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
// Çevrimdışı önbellek + çoklu sekme: veriler cihazda tutulur, bağlantı gelince otomatik eşitlenir.
const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });

/* ---------------- yardımcılar ---------------- */
const h = (tag, attrs = {}, ...kids) => {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el[k] = v;
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c);
  return el;
};
const USER_RE = /^[a-z0-9_.]{3,20}$/;
const normUser = s => s.trim().toLowerCase().replace(/^@/, '');
const chatId = (a, b) => [a, b].sort().join('_');
const hhmm = ts => ts ? ts.toDate().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }) : '';
const ERR = {
  'auth/email-already-in-use': 'Bu e-posta ile zaten bir hesap var.',
  'auth/invalid-email': 'E-posta adresi geçersiz.',
  'auth/weak-password': 'Şifre en az 6 karakter olmalı.',
  'auth/invalid-credential': 'E-posta ya da şifre hatalı.',
  'auth/wrong-password': 'E-posta ya da şifre hatalı.',
  'auth/user-not-found': 'Bu e-posta ile kayıtlı hesap yok.',
  'auth/too-many-requests': 'Çok fazla deneme yapıldı, biraz sonra tekrar dene.',
  'auth/network-request-failed': 'İnternet bağlantısı yok.',
  'auth/operation-not-allowed': 'E-posta ile giriş Firebase konsolunda açık değil.',
  'auth/unauthorized-domain': 'Bu alan adı Firebase\'de yetkili değil.',
  'permission-denied': 'Sunucu izin vermedi (Firestore kuralları yüklü mü?).',
  'unavailable': 'Sunucuya ulaşılamıyor, bağlantını kontrol et.',
  'auth/configuration-not-found': 'Firebase Authentication bu projede henüz kurulmamış (Console > Authentication > Get started).',
  'auth/admin-restricted-operation': 'Yeni kayıtlar Firebase konsolunda kapatılmış.',
  'auth/api-key-not-valid.-please-pass-a-valid-api-key.': 'Firebase API anahtarı geçersiz.',
  'auth/invalid-api-key': 'Firebase API anahtarı geçersiz.',
  'auth/missing-password': 'Şifre gerekli.',
  'failed-precondition': 'Veritabanı hazır değil (Firestore oluşturuldu mu?).',
  'not-found': 'Veritabanı bulunamadı (Firestore oluşturuldu mu?).',
  taken: 'Bu kullanıcı adı alınmış.',
};
const errText = e => ERR[e?.code] || ERR[e?.message]
  || (e?.code ? 'Bir şeyler ters gitti (' + e.code + '). Ayrıntı konsolda.' : 'Bir şeyler ters gitti. Ayrıntı konsolda (F12).');
// Hataları ayrıntılı olarak konsola yazar: nerede oldu, Firebase kodu, mesaj, ek veri ve yığın.
function logErr(where, e, extra) {
  console.groupCollapsed('%c[futbolesiri] ' + where + ': ' + (e?.code || e?.name || 'hata'), 'color:#f87171;font-weight:600');
  console.error('Mesaj :', e?.message);
  console.error('Kod   :', e?.code);
  if (e?.customData) console.error('Ek veri:', e.customData);
  if (extra) console.error('Bağlam:', extra);
  console.error('Kullanıcı:', auth.currentUser ? auth.currentUser.uid : '(giriş yok)');
  console.error(e);
  console.groupEnd();
  return e;
}
// Panel ve pencere içindeki tuşlar oyunların klavye dinleyicilerine gitmesin.
const isolateKeys = el => el.addEventListener('keydown', e => e.stopPropagation());

/* ---------------- durum ---------------- */
// Oturum durumu belli olunca (giriş yok ya da profil yüklendi) çözülen söz; en fazla 5 sn beklenir.
let feReady; const feReadyP = new Promise(r => { feReady = r; setTimeout(r, 5000); });
let me = null;            // { uid, username }
let friends = new Map();  // uid -> { username, last, lastAt, unread }
let inReqs = [], outReqs = [];
let openChat = null, msgUnsub = null;
let subs = [];
const stopAll = () => { subs.forEach(u => u()); subs = []; closeChat(); };

/* ---------------- ana sayfa menüsü ---------------- */
function renderAcct() {
  const slot = document.getElementById('acct');
  if (!slot) return;
  slot.replaceChildren();
  if (!auth.currentUser) {
    slot.append(h('button', { class: 'big ghost sm', onclick: () => openAuth('in') }, 'Giriş yap'));
  } else {
    const name = me?.username || '…';
    slot.append(h('button', { class: 'acct-pill', onclick: () => togglePanel(true), title: 'Arkadaşlar ve sohbet' },
      h('span', { class: 'av' }, name[0]?.toUpperCase() || '?'), h('span', { class: 'acct-n' }, name),
      badgeCount() ? h('i', { class: 'dotc' }, String(badgeCount())) : null));
  }
}
window.renderAcct = renderAcct;

/* ---------------- giriş / kayıt penceresi ---------------- */
function openAuth(mode) {
  document.querySelector('.auth')?.remove();
  const ov = h('div', { class: 'dlg auth', role: 'dialog', 'aria-modal': 'true' });
  isolateKeys(ov);
  const close = () => ov.remove();
  ov.onclick = e => { if (e.target === ov && mode !== 'name') close(); };
  ov.addEventListener('keydown', e => { if (e.key === 'Escape' && mode !== 'name') close(); });

  const draw = () => {
    const isUp = mode === 'up', isName = mode === 'name';
    const err = h('p', { class: 'auth-err', role: 'alert' });
    const f = {
      user: h('input', { name: 'username', placeholder: 'kullanici_adi', maxlength: 20, autocomplete: 'username', autocapitalize: 'off', spellcheck: 'false' }),
      mail: h('input', { name: 'email', type: 'email', placeholder: 'ornek@mail.com', autocomplete: 'email' }),
      pass: h('input', { name: 'password', type: 'password', placeholder: isUp ? 'En az 6 karakter' : 'Şifren', autocomplete: isUp ? 'new-password' : 'current-password' }),
      keep: h('input', { type: 'checkbox', checked: true }),
    };
    const submit = h('button', { class: 'big', type: 'submit' }, isName ? 'Devam et' : isUp ? 'Hesap oluştur' : 'Giriş yap');
    const field = (label, input, hint) => h('label', { class: 'auth-f' }, h('span', {}, label), input, hint ? h('small', {}, hint) : null);

    const form = h('form', { class: 'auth-form', novalidate: true },
      (isUp || isName) && field('Kullanıcı adı', f.user, '3–20 karakter: küçük harf, rakam, _ ve .'),
      !isName && field('E-posta', f.mail),
      !isName && field('Şifre', f.pass),
      !isName && h('label', { class: 'auth-keep' }, f.keep, h('span', {}, 'Bu cihazda açık kalsın'), h('small', {}, 'Ortak tahtada işareti kaldır')),
      err, submit,
      mode === 'in' && h('button', { type: 'button', class: 'auth-link', onclick: async () => {
        const mail = f.mail.value.trim();
        if (!mail) { err.textContent = 'Önce e-posta adresini yaz.'; return; }
        try { await sendPasswordResetEmail(auth, mail); err.className = 'auth-err ok'; err.textContent = 'Şifre sıfırlama bağlantısı gönderildi.'; }
        catch (e) { logErr('Şifre sıfırlama', e, { email: mail }); err.className = 'auth-err'; err.textContent = errText(e); }
      } }, 'Şifremi unuttum'));

    form.onsubmit = async e => {
      e.preventDefault();
      err.className = 'auth-err'; err.textContent = '';
      const u = normUser(f.user.value), mail = f.mail.value.trim(), pass = f.pass.value;
      if ((isUp || isName) && !USER_RE.test(u)) { err.textContent = 'Kullanıcı adı 3–20 karakter olmalı: küçük harf, rakam, _ ve .'; return; }
      if (!isName && (!mail || !pass)) { err.textContent = 'E-posta ve şifre gerekli.'; return; }
      submit.disabled = true; submit.textContent = 'Bekle…';
      let step = 'başlangıç';
      try {
        step = 'oturum kalıcılığı (setPersistence)';
        if (!isName) await setPersistence(auth, f.keep.checked ? browserLocalPersistence : browserSessionPersistence);
        if (mode === 'in') {
          step = 'giriş (signInWithEmailAndPassword)';
          await signInWithEmailAndPassword(auth, mail, pass);
        } else if (isUp) {
          step = 'kullanıcı adı kontrolü (usernames/' + u + ' okuma)';
          if ((await getDoc(doc(db, 'usernames', u))).exists()) throw new Error('taken');
          step = 'hesap oluşturma (createUserWithEmailAndPassword)';
          const cred = await createUserWithEmailAndPassword(auth, mail, pass);
          step = 'kullanıcı adını ayırma (usernames + users yazma işlemi)';
          try { await claimUsername(cred.user, u); }
          catch (x) {
            // Ad ayrılamadıysa yarım hesap kalmasın.
            await cred.user.delete().catch(d => logErr('Yarım kalan hesabı silme', d));
            throw x;
          }
        } else {
          step = 'kullanıcı adını ayırma (usernames + users yazma işlemi)';
          await claimUsername(auth.currentUser, u);
        }
        close();
      } catch (x) {
        logErr(mode === 'in' ? 'Giriş' : isUp ? 'Kayıt' : 'Kullanıcı adı seçme', x, { adım: step, kullanıcıAdı: u || undefined, email: mail || undefined });
        err.textContent = errText(x);
        submit.disabled = false; submit.textContent = isName ? 'Devam et' : isUp ? 'Hesap oluştur' : 'Giriş yap';
      }
    };

    const box = h('div', { class: 'dlg-b auth-b' },
      !isName && h('button', { class: 'auth-x', 'aria-label': 'Kapat', onclick: close }, '×'),
      !isName && h('div', { class: 'seg auth-tabs' },
        h('button', { type: 'button', class: mode === 'in' ? 'on' : '', onclick: () => { mode = 'in'; draw(); } }, 'Giriş yap'),
        h('button', { type: 'button', class: isUp ? 'on' : '', onclick: () => { mode = 'up'; draw(); } }, 'Kayıt ol')),
      h('div', { class: 'dlg-t' }, isName ? 'Kullanıcı adını seç' : isUp ? 'Hesap oluştur' : 'Tekrar hoş geldin'),
      h('p', {}, isName ? 'Arkadaşların seni bu adla bulacak.' : isUp ? 'Arkadaşlarını ekle, her cihazdan sohbet et.' : 'Arkadaşların ve sohbetlerin seni bekliyor.'),
      form,
      isName && h('button', { type: 'button', class: 'auth-link', onclick: () => { signOut(auth); close(); } }, 'Çıkış yap'));
    ov.replaceChildren(box);
    setTimeout(() => (isUp || isName ? f.user : f.mail).focus(), 30);
  };
  draw();
  document.body.append(ov);
}

// Kullanıcı adını tek işlemde ayırır: usernames/{ad} yoksa oluşturur, users/{uid} ile eşler.
async function claimUsername(user, u) {
  await runTransaction(db, async tx => {
    const ref = doc(db, 'usernames', u);
    if ((await tx.get(ref)).exists()) throw new Error('taken');
    tx.set(ref, { uid: user.uid });
    tx.set(doc(db, 'users', user.uid), { username: u, createdAt: serverTimestamp() });
  });
  await updateProfile(user, { displayName: u }).catch(e => logErr('Profil adı güncelleme', e));
}

/* ---------------- arkadaşlar ve sohbet paneli ---------------- */
const $p = {};
const panel = h('aside', { class: 'fx', 'aria-label': 'Arkadaşlar ve sohbet', hidden: true });
const tab = h('button', { class: 'fx-tab', hidden: true, onclick: () => togglePanel(true), 'aria-label': 'Arkadaşlar ve sohbet' },
  h('span', {}, 'Sohbet'), $p.tabBadge = h('i', { hidden: true }));
isolateKeys(panel);
panel.addEventListener('keydown', e => { if (e.key === 'Escape') openChat ? closeChat() : togglePanel(false); });

{
  $p.me = h('small');
  $p.addIn = h('input', { placeholder: 'Kullanıcı adıyla arkadaş ekle', maxlength: 21, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  $p.addMsg = h('p', { class: 'fx-note', role: 'status' });
  $p.inReq = h('section', { class: 'fx-sec' });
  $p.outReq = h('section', { class: 'fx-sec' });
  $p.list = h('div', { class: 'fx-list' });
  $p.home = h('div', { class: 'fx-v' },
    h('header', { class: 'fx-h' },
      h('div', { class: 'fx-ht' }, h('b', {}, 'Arkadaşlar'), $p.me),
      h('button', { class: 'fx-x', 'aria-label': 'Paneli kapat', onclick: () => togglePanel(false) }, '×')),
    h('form', { class: 'fx-add', onsubmit: e => { e.preventDefault(); addFriend(); } }, $p.addIn, h('button', { class: 'big sm', type: 'submit' }, 'Ekle')),
    $p.addMsg,
    h('div', { class: 'fx-body' }, $p.inReq, $p.outReq, h('section', { class: 'fx-sec' }, h('h4', {}, 'Arkadaşların'), $p.list)),
    h('footer', { class: 'fx-f' }, h('button', { class: 'fx-lo', onclick: () => doSignOut() }, 'Çıkış yap')));

  $p.cName = h('b');
  $p.rm = h('button', { class: 'fx-rm' }, 'Arkadaşlıktan çıkar');
  $p.msgs = h('div', { class: 'fx-msgs', 'aria-live': 'polite' });
  $p.sendIn = h('input', { placeholder: 'Mesaj yaz…', maxlength: 1000, autocomplete: 'off' });
  $p.sendErr = h('p', { class: 'fx-note bad' });
  $p.chat = h('div', { class: 'fx-v', hidden: true },
    h('header', { class: 'fx-h' },
      h('button', { class: 'fx-back', 'aria-label': 'Geri', onclick: () => closeChat() }, '←'),
      h('div', { class: 'fx-ht' }, $p.cName, h('small', {}, 'Canlı sohbet')), $p.rm),
    $p.msgs, $p.sendErr,
    h('form', { class: 'fx-send', onsubmit: e => { e.preventDefault(); sendMsg(); } }, $p.sendIn, h('button', { class: 'big sm', type: 'submit' }, 'Gönder')));
  panel.append($p.home, $p.chat);
  document.body.append(panel, tab);
}

function togglePanel(open) {
  panel.hidden = !open;
  document.body.classList.toggle('fx-open', open);
  renderTab();
  if (open && !openChat) setTimeout(() => $p.addIn.focus({ preventScroll: true }), 50);
}
const badgeCount = () => inReqs.length + [...friends.values()].reduce((n, f) => n + (f.unread || 0), 0);
function renderTab() {
  tab.hidden = !me || !panel.hidden;
  const n = badgeCount();
  $p.tabBadge.hidden = !n; $p.tabBadge.textContent = n > 99 ? '99+' : n;
  renderAcct();
}

function renderLists() {
  $p.me.textContent = me ? '@' + me.username : '';
  $p.inReq.replaceChildren(...(inReqs.length ? [h('h4', {}, 'Gelen istekler'), ...inReqs.map(r =>
    h('div', { class: 'fx-row' }, h('span', { class: 'av' }, r.fromName[0].toUpperCase()), h('span', { class: 'fx-n' }, '@' + r.fromName),
      h('button', { class: 'big sm', onclick: () => accept(r) }, 'Kabul et'),
      h('button', { class: 'big ghost sm', onclick: () => deleteDoc(doc(db, 'friendRequests', r.id)).catch(showAddErr) }, 'Reddet')))] : []));
  $p.outReq.replaceChildren(...(outReqs.length ? [h('h4', {}, 'Gönderilen istekler'), ...outReqs.map(r =>
    h('div', { class: 'fx-row' }, h('span', { class: 'av dim' }, r.toName[0].toUpperCase()), h('span', { class: 'fx-n' }, '@' + r.toName, h('small', {}, 'yanıt bekleniyor')),
      h('button', { class: 'big ghost sm', onclick: () => deleteDoc(doc(db, 'friendRequests', r.id)).catch(showAddErr) }, 'Geri al')))] : []));
  const arr = [...friends.entries()].sort(([, a], [, b]) => (b.lastAt?.toMillis?.() || 0) - (a.lastAt?.toMillis?.() || 0) || a.username.localeCompare(b.username));
  $p.list.replaceChildren(...(arr.length ? arr.map(([uid, f]) =>
    h('button', { class: 'fx-row fx-friend' + (f.unread ? ' new' : ''), onclick: () => showChat(uid) },
      h('span', { class: 'av' }, f.username[0].toUpperCase()),
      h('span', { class: 'fx-n' }, '@' + f.username, h('small', {}, f.last || 'Sohbeti başlat')),
      h('span', { class: 'fx-meta' }, h('small', {}, hhmm(f.lastAt)), f.unread ? h('i', {}, String(f.unread)) : null)))
    : [h('p', { class: 'fx-empty' }, 'Henüz arkadaşın yok. Yukarıdan kullanıcı adıyla ekleyebilirsin.')]));
  if (openChat) {
    const f = friends.get(openChat);
    if (!f) closeChat();
    else if (f.unread) updateDoc(doc(db, 'users', me.uid, 'friends', openChat), { unread: 0 }).catch(e => logErr('Okunmadı sayacını sıfırlama', e));
  }
  renderTab();
}

const showAddErr = e => { if (typeof e !== 'string') logErr('Arkadaşlar', e); $p.addMsg.className = 'fx-note bad'; $p.addMsg.textContent = typeof e === 'string' ? e : errText(e); };
async function addFriend() {
  const u = normUser($p.addIn.value);
  $p.addMsg.className = 'fx-note'; $p.addMsg.textContent = '';
  if (!USER_RE.test(u)) return showAddErr('Geçerli bir kullanıcı adı yaz.');
  if (u === me.username) return showAddErr('Kendini ekleyemezsin.');
  try {
    const s = await getDoc(doc(db, 'usernames', u));
    if (!s.exists()) return showAddErr('@' + u + ' bulunamadı.');
    const to = s.data().uid;
    if (friends.has(to)) return showAddErr('@' + u + ' zaten arkadaşın.');
    const back = inReqs.find(r => r.from === to);
    if (back) { await accept(back); $p.addIn.value = ''; return; }
    await setDoc(doc(db, 'friendRequests', me.uid + '_' + to), { from: me.uid, fromName: me.username, to, toName: u, at: serverTimestamp() });
    $p.addIn.value = '';
    $p.addMsg.textContent = '@' + u + ' kullanıcısına istek gönderildi.';
  } catch (e) { showAddErr(e); }
}

async function accept(r) {
  const b = writeBatch(db);
  const base = { since: serverTimestamp(), last: '', lastAt: null, unread: 0 };
  b.set(doc(db, 'users', me.uid, 'friends', r.from), { username: r.fromName, ...base });
  b.set(doc(db, 'users', r.from, 'friends', me.uid), { username: me.username, ...base });
  b.delete(doc(db, 'friendRequests', r.id));
  await b.commit().catch(showAddErr);
}

function showChat(uid) {
  const f = friends.get(uid);
  if (!f) return;
  closeChat();
  openChat = uid;
  $p.cName.textContent = '@' + f.username;
  $p.home.hidden = true; $p.chat.hidden = false;
  $p.msgs.replaceChildren(h('p', { class: 'fx-empty' }, 'Yükleniyor…'));
  $p.sendErr.textContent = '';
  let armed = false;
  $p.rm.textContent = 'Arkadaşlıktan çıkar';
  $p.rm.onclick = async () => {
    if (!armed) { armed = true; $p.rm.textContent = 'Emin misin?'; $p.rm.classList.add('warn'); return; }
    const b = writeBatch(db);
    b.delete(doc(db, 'users', me.uid, 'friends', uid));
    b.delete(doc(db, 'users', uid, 'friends', me.uid));
    await b.commit().catch(e => { logErr('Arkadaşlıktan çıkarma', e, { arkadaş: uid }); $p.sendErr.textContent = errText(e); });
  };
  if (f.unread) updateDoc(doc(db, 'users', me.uid, 'friends', uid), { unread: 0 }).catch(e => logErr('Okunmadı sayacını sıfırlama', e));
  let armedScroll = false;
  const q = query(collection(db, 'chats', chatId(me.uid, uid), 'messages'), orderBy('at', 'desc'), limit(100));
  msgUnsub = onSnapshot(q, snap => {
    const nearBottom = $p.msgs.scrollHeight - $p.msgs.scrollTop - $p.msgs.clientHeight < 80;
    const list = snap.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }), pending: d.metadata.hasPendingWrites })).reverse();
    $p.msgs.replaceChildren(...(list.length ? list.map(m =>
      h('div', { class: 'fx-m' + (m.from === me.uid ? ' mine' : '') + (m.pending ? ' pending' : '') },
        h('p', {}, m.text), h('small', {}, m.pending ? 'gönderiliyor…' : hhmm(m.at))))
      : [h('p', { class: 'fx-empty' }, 'İlk mesajı sen gönder.')]));
    if (nearBottom || !armedScroll) { $p.msgs.scrollTop = $p.msgs.scrollHeight; armedScroll = true; }
  }, e => { logErr('Mesajları dinleme', e, { sohbet: chatId(me.uid, uid) }); $p.msgs.replaceChildren(h('p', { class: 'fx-empty' }, errText(e))); });
  setTimeout(() => $p.sendIn.focus({ preventScroll: true }), 50);
}
function closeChat() {
  if (msgUnsub) { msgUnsub(); msgUnsub = null; }
  openChat = null;
  $p.chat.hidden = true; $p.home.hidden = false;
}

async function sendMsg() {
  const text = $p.sendIn.value.trim();
  if (!text || !openChat) return;
  const other = openChat;
  $p.sendIn.value = ''; $p.sendErr.textContent = '';
  const b = writeBatch(db);
  const preview = text.length > 80 ? text.slice(0, 80) + '…' : text;
  b.set(doc(collection(db, 'chats', chatId(me.uid, other), 'messages')), { from: me.uid, text, at: serverTimestamp() });
  b.update(doc(db, 'users', other, 'friends', me.uid), { last: preview, lastAt: serverTimestamp(), unread: increment(1) });
  b.update(doc(db, 'users', me.uid, 'friends', other), { last: preview, lastAt: serverTimestamp() });
  b.commit().catch(e => { logErr('Mesaj gönderme', e, { alıcı: other }); $p.sendErr.textContent = errText(e); if (!$p.sendIn.value) $p.sendIn.value = text; });
}

/* ---------------- oyun verisi eşitleme ----------------
   index.html'deki Store her kaydı { v, at } olarak cihazda tutar.
   Bulutta: users/{uid}/progress/{anahtar} = { v: JSON metni, at: zaman }.
   İki taraftan hangisi daha yeniyse o kazanır. */
const Store = window.Store;
let syncUid = null, syncUnsub = null;
const pending = new Map(); // anahtar -> { timer, rec }

function pushNow(k) {
  const p = pending.get(k);
  if (!p || !syncUid) return Promise.resolve();
  clearTimeout(p.timer); pending.delete(k);
  return setDoc(doc(db, 'users', syncUid, 'progress', k), { v: JSON.stringify(p.rec.v), at: p.rec.at }).catch(e => logErr('Oyun verisi yükleme', e, { anahtar: k }));
}
function queuePush(k, rec) {
  const p = pending.get(k);
  if (p) clearTimeout(p.timer);
  // Hızlı art arda değişiklikleri (isim yazarken her tuş) tek yazmada topla.
  pending.set(k, { rec, timer: setTimeout(() => pushNow(k), 700) });
}
const flushAll = () => Promise.all([...pending.keys()].map(pushNow));

function startSync(uid) {
  syncUid = uid;
  Store.push = queuePush;
  let first = true;
  syncUnsub = onSnapshot(collection(db, 'users', uid, 'progress'), snap => {
    const cloud = new Map();
    snap.docs.forEach(d => cloud.set(d.id, d.data()));
    for (const k of Store.KEYS) {
      const c = cloud.get(k), local = Store.raw(k);
      if (c && typeof c.v === 'string' && (!local || c.at > local.at)) {
        try { Store.apply(k, { v: JSON.parse(c.v), at: c.at }); } catch (e) { logErr('Oyun verisi uygulama', e, { anahtar: k }); }
      } else if (first && local && (!c || local.at > c.at) && !pending.has(k)) {
        queuePush(k, local); // bu cihazda daha yeni veri var: hesaba yükle
      }
    }
    if (!snap.metadata.fromCache) first = false;
  }, e => logErr('Oyun verisini dinleme', e));
}
async function stopSync(clearLocal) {
  await flushAll();
  if (syncUnsub) { syncUnsub(); syncUnsub = null; }
  Store.push = null; syncUid = null;
  // Ortak cihazda bir sonraki kişi önceki kullanıcının skorlarını görmesin; veriler hesapta duruyor.
  if (clearLocal) Store.clear();
}
async function doSignOut() {
  await flushAll();
  await signOut(auth);
}
window.addEventListener('pagehide', () => { flushAll(); });

/* ---------------- oturum ---------------- */
onAuthStateChanged(auth, async user => {
  stopAll();
  me = null; friends = new Map(); inReqs = []; outReqs = [];
  if (syncUid && (!user || user.uid !== syncUid)) await stopSync(true);
  if (!user) { togglePanel(false); renderTab(); if (feReady) feReady(); return; }
  if (syncUid !== user.uid) startSync(user.uid);
  renderAcct();
  subs.push(onSnapshot(doc(db, 'users', user.uid), s => {
    if (!s.exists()) {
      // Sunucudan "yok" cevabı gelince kullanıcı adı seçtir (kayıt yarıda kaldıysa).
      if (!s.metadata.fromCache && !document.querySelector('.auth')) openAuth('name');
      return;
    }
    const first = !me;
    me = { uid: user.uid, username: s.data().username };
    document.querySelector('.auth')?.remove();
    if (first) startLive(user.uid);
    renderLists();
    if (feReady) feReady();
  }, e => logErr('Profil dinleme (users/' + user.uid + ')', e)));
});

function startLive(uid) {
  subs.push(onSnapshot(collection(db, 'users', uid, 'friends'), s => {
    friends = new Map(s.docs.map(d => [d.id, d.data({ serverTimestamps: 'estimate' })]));
    renderLists();
  }, e => logErr('Arkadaş listesini dinleme', e)));
  subs.push(onSnapshot(query(collection(db, 'friendRequests'), where('to', '==', uid)), s => {
    inReqs = s.docs.map(d => ({ id: d.id, ...d.data() })); renderLists();
  }, e => logErr('Gelen istekleri dinleme', e)));
  subs.push(onSnapshot(query(collection(db, 'friendRequests'), where('from', '==', uid)), s => {
    outReqs = s.docs.map(d => ({ id: d.id, ...d.data() })); renderLists();
  }, e => logErr('Gönderilen istekleri dinleme', e)));
}

/* ---------- liderlik tablosu (oyunların kullandığı küçük arayüz) ----------
   leaderboards/{oyun}/scores/{uid} = { username, score, at } — herkes okur, sadece sahibi ve sadece rekor kırınca yazar. */
window.FE = {
  ready: () => feReadyP,
  user: () => (me ? { uid: me.uid, username: me.username } : null),
  // Yeni skor rekorsa yazar ve 'new' döner; değilse tablodaki mevcut rekoru döner.
  async submitScore(game, score) {
    if (!me) return null;
    const ref = doc(db, 'leaderboards', game, 'scores', me.uid);
    try {
      return await runTransaction(db, async tx => {
        const cur = await tx.get(ref);
        if (cur.exists() && cur.data().score >= score) return cur.data().score;
        tx.set(ref, { username: me.username, score, at: serverTimestamp() });
        return 'new';
      });
    } catch (e) { logErr('Liderlik tablosuna yazma (' + game + ')', e, { skor: score }); throw e; }
  },
  async top(game, n = 10) {
    try {
      const snap = await getDocs(query(collection(db, 'leaderboards', game, 'scores'), orderBy('score', 'desc'), limit(n)));
      return snap.docs.map(d => ({ uid: d.id, ...d.data() }));
    } catch (e) { logErr('Liderlik tablosu okuma (' + game + ')', e); throw e; }
  },
};

renderAcct();
