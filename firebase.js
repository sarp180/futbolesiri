// futbolesiri — hesap, arkadaşlar ve canlı sohbet (Firebase Auth + Firestore)
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut,
  setPersistence, browserLocalPersistence, browserSessionPersistence, sendPasswordResetEmail, updateProfile
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager,
  doc, getDoc, setDoc, deleteDoc, updateDoc, collection, query, where, orderBy, limit,
  onSnapshot, writeBatch, runTransaction, serverTimestamp, increment, getDocs, addDoc, arrayUnion, arrayRemove
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

// Bu değerler gizli değildir: tarayıcı Firebase'e bunlarla bağlanır, saklanamazlar. Veriyi firestore.rules korur.
// Gizli olan tek anahtar (Telegram botu) Cloudflare'de durur, bu depoda yoktur.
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
  taken: 'Bu kullanıcı adı alınmış ya da daha önce kullanılmış.',
  same: 'Zaten bu adı kullanıyorsun.',
  cooldown: 'Kullanıcı adını 7 günde bir değiştirebilirsin.',
  davetli: 'Bu arkadaşını az önce davet ettin. Cevap gelmezse 2 dakika sonra tekrar çağırabilirsin.',
  badname: 'Kullanıcı adı 3–20 karakter olmalı: küçük harf, rakam, _ ve .'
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
const canHover = () => matchMedia('(hover:hover)').matches;
const isolateKeys = el => el.addEventListener('keydown', e => e.stopPropagation());

/* ---------------- durum ---------------- */
// Oturum durumu belli olunca (giriş yok ya da profil yüklendi) çözülen söz; en fazla 5 sn beklenir.
let feReady; const feReadyP = new Promise(r => { feReady = r; setTimeout(r, 5000); });
let me = null;            // { uid, username }
let friends = new Map();  // uid -> { username, last, lastAt, unread }
let inReqs = [], outReqs = [];
let openChat = null, msgUnsub = null;
let subs = [];
const presence = new Map();   // arkadaş uid -> { lastSeen (ms), state }
const presSubs = new Map();   // arkadaş uid -> unsubscribe
const friendWatchers = new Set();
let beatTimer = null;
const stopAll = () => {
  subs.forEach(u => u()); subs = []; closeChat();
  presSubs.forEach(u => u()); presSubs.clear(); presence.clear();
  clearInterval(beatTimer); beatTimer = null;
  document.querySelectorAll('.inv-toast').forEach(t => t.remove());
};
// Çevrimiçi: son 90 sn içinde "online" sinyali gelmiş
const ONLINE_MS = 90000;
const isOnline = uid => { const p = presence.get(uid); return !!p && p.state === 'online' && Date.now() - p.lastSeen < ONLINE_MS; };
const seenText = uid => {
  const p = presence.get(uid);
  if (isOnline(uid)) return 'çevrimiçi';
  if (!p || !p.lastSeen) return 'çevrimdışı';
  const m = Math.round((Date.now() - p.lastSeen) / 60000);
  return m < 1 ? 'az önce görüldü' : m < 60 ? m + ' dk önce görüldü' : m < 1440 ? Math.round(m / 60) + ' sa önce görüldü' : Math.round(m / 1440) + ' gün önce görüldü';
};
const clean = t => (window.Clean ? window.Clean.text(t) : t);

/* ---------------- profil: fotoğraf ve çerçeve ----------------
   users/{uid}: photo (küçültülmüş JPEG data URL), frame (çerçeve kimliği), unlocked (açılmış çerçeveler).
   Fotoğraf Storage yerine belgenin içinde: 160 px JPEG ~10–20 KB, ek servis gerekmiyor. */
const REGIONS = typeof Geo !== 'undefined' ? Geo.REGIONS : [{ id: 'gaziemir', name: 'Gaziemir' }];
const GOD = 'semt-allahi';
// Kilit kuralı (req): logins = farklı gün giriş, streak = üst üste gün, games = toplam oyun, wins = düello galibiyeti,
// top10/top3 = haftayı genel sıralamada ilk 10/3'te bitirme sayısı, first = haftayı 1. bitirme sayısı. Sadece "Çerçevesiz" herkese açık.
const NEED = {
  logins: n => 'Siteye ' + n + ' farklı gün giriş yap', streak: n => n + ' gün üst üste giriş yap',
  games: n => 'Toplam ' + n + ' oyun oyna', wins: n => 'Düellolarda ' + n + ' galibiyet al',
  top10: n => (n > 1 ? n + ' farklı haftayı' : 'Bir haftayı') + " genel sıralamada ilk 10'da bitir", top3: n => (n > 1 ? n + ' farklı haftayı' : 'Bir haftayı') + " genel sıralamada ilk 3'te bitir",
  first: n => (n > 1 ? n + ' farklı haftayı' : 'Bir haftayı') + ' genel sıralamada 1. bitir',
};
const R = (k, n) => ({ req: { k, n }, need: NEED[k](n) });
// Çizimler cerceve.js'te (aynı kimlikle). anim: ışık halkanın üstünde döner. Kimlikler kullanıcı belgesinde saklanır, değiştirilmez.
const FRAMES = [
  { id: '', name: 'Çerçevesiz' },
  // Giriş serisi ödülleri: üst üste gün arttıkça büyür, hepsi hareketli (cerceve.js K)
  { id: 'atesbocegi', cat: 'seri', name: 'Ateşböceği', ...R('streak', 2) },
  { id: 'kivilcim', cat: 'seri', name: 'Kıvılcım', ...R('streak', 3) },
  { id: 'neon', cat: 'seri', name: 'Neon Tabela', ...R('streak', 5) },
  { id: 'hayalet', cat: 'seri', name: 'Hayalet', ...R('streak', 7) },
  { id: 'firtina', cat: 'seri', name: 'Fırtına', ...R('streak', 10) },
  { id: 'lav', cat: 'seri', name: 'Lav', ...R('streak', 14) },
  { id: 'karadelik', cat: 'seri', name: 'Kara Delik', ...R('streak', 21) },
  { id: 'anka', cat: 'seri', name: 'Anka', ...R('streak', 30) },
  { id: 'kraken', cat: 'seri', name: 'Kraken', ...R('streak', 45) },
  { id: 'zaman', cat: 'seri', name: 'Zaman Makinesi', ...R('streak', 60) },
  { id: 'sonsuz', cat: 'seri', name: 'Sonsuz Ejder', ...R('streak', 100) },
  { id: 'kozmos', cat: 'seri', name: 'Kozmos', ...R('streak', 180) },
  { id: 'olumsuz', cat: 'seri', name: 'Ölümsüz', ...R('streak', 365) },
  // Giriş ödülleri (toplam farklı gün)
  { id: 'cam', cat: 'giris', name: 'Cam', ...R('logins', 2) },
  { id: 'kurbaga', cat: 'giris', name: 'Kurbağa Gölü', ...R('logins', 3) },
  { id: 'ucak', cat: 'giris', name: 'Kağıt Uçak', ...R('logins', 5) },
  { id: 'cicek', cat: 'giris', name: 'Bahar Çiçeği', ...R('logins', 7) },
  { id: 'gumus', cat: 'giris', name: 'Gümüş', ...R('logins', 10) },
  { id: 'yaprak', cat: 'giris', name: 'Sonbahar', ...R('logins', 12) },
  { id: 'ninja', cat: 'giris', name: 'Gölge Ninja', ...R('logins', 15) },
  { id: 'akvaryum', cat: 'giris', name: 'Akvaryum', ...R('logins', 20) },
  { id: 'kar', cat: 'giris', name: 'Kar Taneleri', ...R('logins', 25) },
  { id: 'ejderha', cat: 'giris', name: 'Ejderha', ...R('logins', 30) },
  { id: 'ari', cat: 'giris', name: 'Arı Kovanı', ...R('logins', 40) },
  { id: 'kurt', cat: 'giris', name: 'Buzul Kurdu', ...R('logins', 50) },
  { id: 'kalp', cat: 'giris', name: 'Kalp Atışı', ...R('logins', 60) },
  { id: 'holo', cat: 'giris', name: 'Holografik', ...R('logins', 100) },
  // Oyun ödülleri
  { id: 'mavi', cat: 'oyun', name: 'Gece mavisi', ...R('games', 5) },
  { id: 'stadyum', cat: 'oyun', name: 'Işıklar Altında', ...R('games', 10) },
  { id: 'konfeti', cat: 'oyun', name: 'Konfeti', ...R('games', 15) },
  { id: 'ates', cat: 'oyun', name: 'Ateş Topu', ...R('games', 25) },
  { id: 'dalga', cat: 'oyun', name: 'Meksika Dalgası', ...R('games', 35) },
  { id: 'buz', cat: 'oyun', name: 'Buz Kristali', ...R('games', 50) },
  { id: 'disko', cat: 'oyun', name: 'Disko Topu', ...R('games', 75) },
  { id: 'yildirim', cat: 'oyun', name: 'Yıldırım', ...R('games', 100) },
  { id: 'atari', cat: 'oyun', name: 'Atari', ...R('games', 125) },
  { id: 'matris', cat: 'oyun', name: 'Kod Yağmuru', ...R('games', 150) },
  { id: 'siber', cat: 'oyun', name: 'Siberpunk', ...R('games', 200) },
  { id: 'atom', cat: 'oyun', name: 'Atom', ...R('games', 250) },
  { id: 'roket', cat: 'oyun', name: 'Roket', ...R('games', 300) },
  { id: 'elmas', cat: 'oyun', name: 'Elmas', ...R('games', 500) },
  { id: 'sovalye', cat: 'oyun', name: 'Çelik Şövalye', ...R('wins', 5) },
  { id: 'samuray', cat: 'oyun', name: 'Samuray', ...R('wins', 10) },
  { id: 'kartal', cat: 'oyun', name: 'Altın Kartal', ...R('wins', 15) },
  { id: 'nisanci', cat: 'oyun', name: 'Keskin Nişancı', ...R('wins', 20) },
  { id: 'kopekbaligi', cat: 'oyun', name: 'Köpekbalığı', ...R('wins', 30) },
  { id: 'nakavt', cat: 'oyun', name: 'Nakavt', ...R('wins', 40) },
  { id: 'zehir', cat: 'oyun', name: 'Zehir', ...R('wins', 50) },
  { id: 'buyucu', cat: 'oyun', name: 'Büyücü', ...R('wins', 60) },
  { id: 'korsan', cat: 'oyun', name: 'Korsan', ...R('wins', 80) },
  // Haftalık liderlik ödülleri (efsanevi)
  { id: 'galaksi', cat: 'hafta', name: 'Galaksi', anim: true, ...R('top10', 1) },
  { id: 'melek', cat: 'hafta', name: 'Melek', anim: true, ...R('top10', 2) },
  { id: 'seytan', cat: 'hafta', name: 'Şeytan', anim: true, ...R('top10', 3) },
  { id: 'ucl', cat: 'hafta', name: 'Şampiyonlar Ligi Yıldızı', anim: true, ...R('top3', 1) },
  { id: 'havai', cat: 'hafta', name: 'Havai Fişek', anim: true, ...R('top3', 2) },
  { id: 'tutulma', cat: 'hafta', name: 'Güneş Tutulması', anim: true, ...R('top3', 3) },
  { id: 'altintop', cat: 'hafta', name: 'Altın Top', anim: true, ...R('first', 1) },
  { id: 'tac', cat: 'hafta', name: 'Kral Tacı', anim: true, ...R('first', 2) },
  { id: 'efsane', cat: 'hafta', name: 'Efsane', anim: true, ...R('first', 3) },
  { id: 'mezat', cat: 'sampiyon', name: 'Mezat Kralı', need: 'Açık Artırma düellolarında haftanın 1.si ol', anim: true },
  { id: 'fitil', cat: 'sampiyon', name: 'Fitil', need: 'Futbolcu Bombası düellolarında haftanın 1.si ol', anim: true },
  { id: 'arma', cat: 'sampiyon', name: 'Arma Ustası', need: 'Arma Bulmaca düellolarında haftanın 1.si ol', anim: true },
  ...REGIONS.map(r => ({ id: 'semt-' + r.id, cat: 'sampiyon', name: r.name + ' Şampiyonu', need: 'Semt 360°: ' + r.name + ' haftalık 1.si ol', anim: true, region: r.id })),
  // Ünvanlı çerçeve: aynı haftada TÜM semtlerde 1. olana. Sahibinin adı her yerde parlayarak yazılır.
  // Kazanılmaz: yönetici panelden elle verir
  { id: 'kurucu', cat: 'ozel', name: 'Kurucu', need: 'Yalnız yönetici verebilir', anim: true },
  { id: 'vip', cat: 'ozel', name: 'VIP', need: 'Yalnız yönetici verebilir', anim: true },
  { id: 'turnuva', cat: 'ozel', name: 'Turnuva Şampiyonu', need: 'Yalnız yönetici verebilir', anim: true },
  { id: 'golkrali', cat: 'ozel', name: 'Gol Kralı', need: 'Yalnız yönetici verebilir', anim: true },
  { id: GOD, cat: 'sampiyon', name: 'Semt Allahı', title: 'Semt Allahı', need: 'Semt 360°: aynı hafta tüm semtlerde 1. ol', anim: true },
];
const FRAME = Object.fromEntries(FRAMES.map(f => [f.id, f]));
// Başkasının belgesinden gelen değer CSS'e girdiği için sıkı kontrol (url("...") dışına taşamasın)
const okPhoto = s => typeof s === 'string' && s.length < 250000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(s);
const profs = new Map(); // uid -> { p: Promise<profil>, at }
function profile(uid) {
  if (me && uid === me.uid) return Promise.resolve(me);
  const c = profs.get(uid);
  if (c && Date.now() - c.at < 5 * 60e3) return c.p;
  if (!auth.currentUser) return Promise.resolve(null); // users okuması giriş ister
  const p = getDoc(doc(db, 'users', uid)).then(s => (s.exists() ? s.data() : null)).catch(() => null);
  profs.set(uid, { p, at: Date.now() });
  return p;
}
function applyAv(node, p) {
  window.Cerceve.giy(node, { photo: p && okPhoto(p.photo) ? p.photo : '', frame: p && p.frame, anim: !!(p && FRAME[p.frame]?.anim) });
}
// "Semt Allahı" ünvanı olanın adı parlar (.un.god, style.css)
const isGod = p => !!p && Array.isArray(p.unlocked) && p.unlocked.includes(GOD);
const applyName = (node, p) => {
  node.classList.toggle('god', isGod(p));
  if (p && typeof p.username === 'string' && USER_RE.test(p.username) && node.textContent !== '@' + p.username) node.textContent = '@' + p.username;
};
// .av[data-uid] avatarları fotoğraf/çerçeveyle, [data-nuid] isimleri ünvanla doldurur
const paint = (root = document) => {
  root.querySelectorAll('.av[data-uid]').forEach(n => profile(n.dataset.uid).then(p => n.isConnected && applyAv(n, p)));
  root.querySelectorAll('[data-nuid]').forEach(n => profile(n.dataset.nuid).then(p => n.isConnected && applyName(n, p)));
};
const nameHTML = (uid, name) => `<span class="un" data-nuid="${String(uid).replace(/[^A-Za-z0-9]/g, '')}">@${String(name || '?').replace(/[&<>"']/g, '')}</span>`;
const nameEl = (uid, name) => { const e = h('span', { class: 'un', 'data-nuid': uid }, '@' + name); profile(uid).then(p => applyName(e, p)); return e; };
const avHTML = (uid, name, cls = '') => `<i class="av ${cls}" data-r="${Cerceve.renk(uid)}" data-uid="${String(uid).replace(/[^A-Za-z0-9]/g, '')}">${String(name || '?')[0].toUpperCase().replace(/[<>&"']/g, '')}</i>`;
const avEl = (uid, name, cls = '') => { const e = h('span', { class: 'av ' + cls, 'data-r': Cerceve.renk(uid), 'data-uid': uid }, String(name || '?')[0].toUpperCase()); profile(uid).then(p => applyAv(e, p)); return e; };

// Oda belgesini iki oyuncu da yazabilir ve kurallar içindeki oyun durumunu denetleyemez. Rakip bir puan ya da ad yerine
// HTML yazarsa ekranda çalışmasın diye odadan gelen her metin burada, tek yerde temizlenir.
const safeRoom = o => typeof o === 'string' ? o.replace(/[<>"]/g, '')
  : Array.isArray(o) ? o.map(safeRoom)
    : o && Object.getPrototypeOf(o) === Object.prototype ? Object.fromEntries(Object.entries(o).map(([k, v]) => [safeRoom(k), safeRoom(v)])) : o;

/* ---------------- giriş serisi ve çerçeve kilitleri ----------------
   users/{uid}.logins (farklı gün giriş), streak (üst üste gün), loginAt. Gün UTC'ye göre sayılır; kurallar da aynı
   hesapla doğrular (günde bir kez +1, seri ancak dünden devam ediyorsa artar), yani sayaç elle şişirilemez. */
let myStats = null, yeniGun = 0; // yeniGun: bugünkü ilk girişte serinin kaçıncı günü
async function countLogin(uid, d) {
  const day = t => t.toISOString().slice(0, 10), last = d.loginAt?.toDate?.();
  if (last && day(last) === day(new Date())) return;
  const streak = last && day(last) === day(new Date(Date.now() - 864e5)) ? (d.streak || 0) + 1 : 1;
  await updateDoc(doc(db, 'users', uid), { logins: (d.logins || 0) + 1, streak, loginAt: serverTimestamp() })
    .then(() => { if (me) { me.logins = (d.logins || 0) + 1; me.streak = yeniGun = streak; } })
    .catch(e => logErr('Giriş sayacı', e));
}
// Kilitler günde bir kez (cihaz başına) otomatik kontrol edilir; açılan çerçeve için bildirim çıkar.
// Takılı çerçeve artık açık değilse (eskiden herkese açıktı) çıkarılır.
async function autoUnlock() {
  await new Promise(r => setTimeout(r, 2500)); // giriş sayacı yazılsın, sayfa yüklensin
  if (!me) return;
  const before = new Set(me.unlocked || []);
  if (me.frame && !before.has(me.frame)) await updateDoc(doc(db, 'users', me.uid), { frame: '' }).catch(() => {});
  const key = 'fe.unl.' + me.uid, today = new Date().toISOString().slice(0, 10);
  try { if (localStorage.getItem(key) === today) return; localStorage.setItem(key, today); } catch (e) {}
  const list = await window.FE.checkUnlocks().catch(() => null);
  const fresh = (list || []).filter(id => !before.has(id) && FRAME[id]);
  if (fresh.length) toast('Yeni çerçeve açıldı: ' + fresh.map(id => FRAME[id].name).join(', ') + '. Profilinden takabilirsin.', 'info', 7000);
  else if (yeniGun) {
    const f = FRAMES.find(x => x.req && x.req.k === 'streak' && x.req.n > yeniGun);
    if (f) toast('Serin ' + yeniGun + '. günde. ' + (f.req.n - yeniGun) + ' gün daha gelirsen ' + f.name + ' çerçevesi açılır.', 'info', 6000);
  }
}

/* ---------------- yönetim ----------------
   Yönetici: sadece bu hesap (@sarp). Kurallar (firestore.rules isAdmin) aynı kimliği sunucuda da denetler;
   bu liste sadece tuşları göstermek için. */
const ADMIN_UIDS = ['WQCej7MSsTMCkTY5eE8V1lqtlfk1'];
const isAdminMe = () => !!auth.currentUser && ADMIN_UIDS.includes(auth.currentUser.uid);

/* Yöneticiye Telegram bildirimi (giriş / oyun başlatma). Bot token'ı sitede değil Cloudflare Worker'da (worker/telegram.js);
   Worker kimlik kartını doğrular, kullanıcı adını Firestore'dan okur. Yöneticinin kendisi bildirilmez.
   Aynı olay bu tarayıcıda 2 dk'da bir gider (yenileme/arka arkaya açma bildirim yağdırmasın). */
const TG_URL = 'https://fe-telegram.futbolesiri.workers.dev'; // worker/telegram.js (Cloudflare)
function tgNotify(kind, game = '') {
  const u = auth.currentUser;
  if (!u || isAdminMe()) return;
  const k = 'fe.tg.' + kind + '.' + game;
  try { if (Date.now() - (+localStorage.getItem(k) || 0) < 120000) return; localStorage.setItem(k, Date.now()); } catch (e) { return; }
  // text/plain: CORS ön isteği olmadan gider; cevap okunmaz
  u.getIdToken().then(t => fetch(TG_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ t, kind, game }), keepalive: true })).catch(() => {});
}

// Engellenen hesap: ekranı kapatan uyarı (kurallar zaten her okuma/yazmayı reddeder)
function showBanned(reason) {
  document.querySelector('.banned')?.remove();
  const ov = h('div', { class: 'dlg banned', role: 'alertdialog', 'aria-modal': 'true' },
    h('div', { class: 'dlg-b' },
      h('p', { class: 'geo-k' }, 'Hesap askıya alındı'),
      h('div', { class: 'dlg-t' }, 'Bu hesap yönetici tarafından engellendi'),
      h('p', {}, reason ? 'Sebep: ' + reason : 'Bir yanlışlık olduğunu düşünüyorsan site yöneticisiyle konuş.'),
      h('div', { class: 'dlg-a' }, h('button', { class: 'big', onclick: () => { Pencere.kaldir(ov); doSignOut(); } }, 'Çıkış yap'))));
  document.body.append(ov);
}
function watchBan(uid) {
  if (ADMIN_UIDS.includes(uid)) return;
  subs.push(onSnapshot(doc(db, 'bans', uid), s => {
    if (s.exists()) showBanned(s.data().reason || ''); else document.querySelector('.banned')?.remove();
  }, () => {}));
}

// Sistem duyurusu: yönetici yazar, herkese (giriş yapmayanlara da) sayfanın üstünde gösterilir; kapatılan duyuru bir daha çıkmaz
// kapatma simgesi (yazı tipinin × işareti yerine)
const xIcon = () => { const i = h('span'); i.style.display = 'grid'; i.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'; return i; };
let annNow = null;
function renderAnnounce() {
  document.querySelector('.ann')?.remove();
  const a = annNow;
  if (!a || !a.on || !a.text) return;
  const key = String(a.at?.toMillis?.() || a.text);
  try { if (localStorage.getItem('fe.annSeen') === key) return; } catch (e) {}
  const bar = h('div', { class: 'ann', role: 'status' },
    h('p', {}, clean(a.text)),
    h('button', { class: 'ann-x', 'aria-label': 'Duyuruyu kapat', onclick: () => { try { localStorage.setItem('fe.annSeen', key); } catch (e) {} bar.remove(); } }, xIcon()));
  document.body.append(bar);
}
onSnapshot(doc(db, 'config', 'announce'), s => { annNow = s.exists() ? s.data({ serverTimestamps: 'estimate' }) : null; renderAnnounce(); }, () => {});

/* ---------------- ana sayfa menüsü ---------------- */
function renderAcct() {
  const slot = document.getElementById('acct');
  if (!slot) return;
  slot.replaceChildren();
  if (!auth.currentUser) {
    slot.append(h('button', { class: 'big ghost sm', onclick: () => openAuth('in') }, 'Giriş yap'));
  } else {
    const name = me?.username || '…';
    if (isAdminMe()) slot.append(h('button', { class: 'theme-btn adm-btn', type: 'button', title: 'Yönetim paneli', 'aria-label': 'Yönetim paneli', onclick: () => window.Social && Social.admin() },
      (() => { const i = h('span'); i.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.5 8 11 4.6-1.5 8-6 8-11V5l-8-3zm0 2.2 6 2.2V11c0 3.9-2.5 7.6-6 8.9-3.5-1.3-6-5-6-8.9V6.4l6-2.2zM11 7v6h2V7h-2zm0 8v2h2v-2h-2z"/></svg>'; return i; })()));
    slot.append(h('button', { class: 'acct-pill', onclick: () => window.Social && Social.profile(), title: 'Profilin' },
      me ? avEl(me.uid, name) : h('span', { class: 'av' }, '…'), h('span', { class: 'acct-n' + (isGod(me) ? ' un god notitle' : '') }, name)));
  }
  dock();
}
window.renderAcct = renderAcct;

/* ---------------- giriş / kayıt penceresi ---------------- */
function openAuth(mode) {
  document.querySelector('.auth')?.remove();
  const ov = h('div', { class: 'dlg auth', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Giriş' });
  isolateKeys(ov);
  const close = () => Pencere.kaldir(ov);
  ov.onclick = e => { if (e.target === ov && mode !== 'name') close(); };
  ov.addEventListener('keydown', e => { if (e.key === 'Escape' && mode !== 'name') close(); });

  const draw = () => {
    const isUp = mode === 'up', isName = mode === 'name';
    const err = h('p', { class: 'auth-err', role: 'alert' });
    const f = {
      user: h('input', { name: 'username', placeholder: 'kullanici_adi', maxlength: 20, autocomplete: 'username', autocapitalize: 'off', spellcheck: 'false' }),
      mail: h('input', { name: 'email', type: 'email', placeholder: 'ornek@mail.com', autocomplete: 'email' }),
      pass: h('input', { name: 'password', type: 'password', placeholder: isUp ? 'En az 6 karakter' : 'Şifren', autocomplete: isUp ? 'new-password' : 'current-password' }),
      keep: h('input', { type: 'checkbox' }),
    };
    // Ortak tahtada hesap açık kalmasın: büyük ekranda kendiliğinden işaretsiz, telefonda işaretli; son seçim hatırlanır
    f.keep.checked = (() => { try { const k = localStorage.getItem('fe.keep'); if (k) return k === '1'; } catch (e) {} return matchMedia('(max-width: 900px)').matches; })();
    const eye = h('button', { type: 'button', class: 'auth-eye', 'aria-pressed': 'false', onclick: () => {
      const on = f.pass.type === 'password'; f.pass.type = on ? 'text' : 'password'; eye.textContent = on ? 'Gizle' : 'Göster'; eye.setAttribute('aria-pressed', on); f.pass.focus();
    } }, 'Göster');
    const submit = h('button', { class: 'big', type: 'submit' }, isName ? 'Devam et' : isUp ? 'Hesap oluştur' : 'Giriş yap');
    const field = (label, input, hint) => h('label', { class: 'auth-f' }, h('span', {}, label), input, hint ? h('small', {}, hint) : null);

    const form = h('form', { class: 'auth-form', novalidate: true },
      (isUp || isName) && field('Kullanıcı adı', f.user, '3 ile 20 karakter: küçük harf, rakam, _ ve .'),
      !isName && field('E-posta', f.mail),
      !isName && h('div', { class: 'auth-pw' }, field('Şifre', f.pass), eye),
      !isName && h('label', { class: 'auth-keep' }, f.keep, h('span', {}, 'Bu cihazda açık kalsın'), h('small', {}, 'Okuldaki tahtada işaretleme')),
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
        f.pass.type = 'password'; // tarayıcı şifre alanını tanısın, ekranda açık kalmasın
        try { if (!isName) localStorage.setItem('fe.keep', f.keep.checked ? '1' : '0'); } catch (x) {}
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
      !isName && h('button', { class: 'auth-x', 'aria-label': 'Kapat', onclick: close }, xIcon()),
      !isName && h('div', { class: 'seg auth-tabs' },
        h('button', { type: 'button', class: mode === 'in' ? 'on' : '', onclick: () => { mode = 'in'; draw(); } }, 'Giriş yap'),
        h('button', { type: 'button', class: isUp ? 'on' : '', onclick: () => { mode = 'up'; draw(); } }, 'Kayıt ol')),
      isName && h('div', { class: 'dlg-t' }, 'Kullanıcı adını seç'),
      isName && h('p', {}, 'Arkadaşların seni bu adla bulacak.'),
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

/* ---------------- kullanıcı adı değiştirme ----------------
   Tek işlemde: usernames/{yeni} ayrılır, users/{uid}.username güncellenir. Eski usernames/{eski} SİLİNMEZ:
   o ad artık kimseye verilmez (her ad bir kez kullanılır) ve eski adla aranınca yine bu kişi bulunur.
   7 günde bir değiştirilebilir (sınırsız ad kilitlenmesin). Kurallar aynı şeyi sunucuda da denetler. */
const RENAME_MS = 7 * 864e5;
async function renameUser(raw) {
  if (!me) throw new Error('Giriş yapmalısın');
  const u = normUser(raw);
  if (!USER_RE.test(u)) throw new Error('badname');
  if (u === me.username) throw new Error('same');
  if (me.nameAt && Date.now() - me.nameAt < RENAME_MS) throw new Error('cooldown');
  await runTransaction(db, async tx => {
    const nref = doc(db, 'usernames', u), uref = doc(db, 'users', me.uid);
    if ((await tx.get(nref)).exists()) throw new Error('taken');
    const at = (await tx.get(uref)).data()?.nameAt?.toMillis?.() || 0;
    if (at && Date.now() - at < RENAME_MS) throw new Error('cooldown');
    tx.set(nref, { uid: me.uid });
    tx.update(uref, { username: u, nameAt: serverTimestamp() });
  }).catch(e => { if (!['taken', 'cooldown'].includes(e.message)) logErr('Kullanıcı adı değiştirme', e, { yeni: u }); throw e; });
  await updateProfile(auth.currentUser, { displayName: u }).catch(e => logErr('Profil adı güncelleme', e));
  // Arkadaşların listesindeki adın (en iyi çaba; başarısız olsa da her yerde güncel ad profilden okunur)
  const ids = [...friends.keys()];
  for (let i = 0; i < ids.length; i += 15) {
    const b = writeBatch(db);
    ids.slice(i, i + 15).forEach(f => b.update(doc(db, 'users', f, 'friends', me.uid), { username: u }));
    await b.commit().catch(e => logErr('Arkadaş listelerinde adı güncelleme', e));
  }
  return u;
}

/* ---------------- sohbet ve arkadaşlar paneli (ekranın sağı) ----------------
   İki sekme: "Sohbet" = okulun genel sohbeti, "Arkadaşlar" = arkadaş listesi ve özel mesajlar.
   Paneli açan küçük tuş her ekranın kendi üst çubuğuna yerleşir (oyun tuşlarının üstüne binmesin). */
const $p = {};
const panel = h('aside', { class: 'fx', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Sohbet ve arkadaşlar', inert: true });
// Arka planı karartan katman: tıklayınca çekmece kapanır
const scrim = h('div', { class: 'fx-scrim', 'aria-hidden': 'true', onclick: e => {
  const b = document.elementsFromPoint(e.clientX, e.clientY).find(el => el.classList && el.classList.contains('chat-btn'));
  if (b) b.click(); else togglePanel(false);
} });
const isOpen = () => panel.classList.contains('open');
isolateKeys(panel);
panel.addEventListener('keydown', e => { if (e.key === 'Escape') openChat ? closeChat() : togglePanel(false); });
const CHAT_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.2 3.6c-.6.5-1.5.1-1.5-.7V16A2.5 2.5 0 0 1 4 13.5v-8z"/></svg>';
const FR_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 11.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-3.6 0-6.5 1.9-6.5 4.3V19c0 .8.7 1.5 1.5 1.5h10c.8 0 1.5-.7 1.5-1.5v-1.2c0-2.4-2.9-4.3-6.5-4.3zm7.2-2.3a3.3 3.3 0 1 0 0-6.6 3.3 3.3 0 0 0 0 6.6zm.6 2.1c-.6 0-1.2.1-1.7.2 1.2.9 1.9 2.1 1.9 3.5V19c0 .5-.1 1-.3 1.5H20c.8 0 1.5-.7 1.5-1.5v-1c0-2.1-2.1-3.7-4.7-3.7z"/></svg>';
// İki tuş, tek çekmece: balon "Sohbet" sekmesini, kişiler "Arkadaşlar" sekmesini açar; içeride sekmeler arası geçiş aynen sürer.
// Açık olan sekmenin tuşuna tekrar basmak çekmeceyi kapatır.
function tabBtn(t) {
  if (!me) return openAuth('in');
  if (isOpen() && curTab === t) togglePanel(false); else togglePanel(true, t);
}
const dockBtn = h('button', { class: 'chat-btn', type: 'button', onclick: () => tabBtn('chat'), 'aria-label': 'Sohbet', title: 'Sohbet' });
dockBtn.innerHTML = CHAT_SVG;
dockBtn.append($p.chatBadge = h('i', { hidden: true }));
const frBtn = h('button', { class: 'chat-btn fr-btn', type: 'button', onclick: () => tabBtn('friends'), 'aria-label': 'Arkadaşlar', title: 'Arkadaşlar' });
frBtn.innerHTML = FR_SVG;
frBtn.append($p.tabBadge = h('i', { hidden: true })); // okunmamış özel mesaj + gelen istek sayısı arkadaş tuşunda
let curTab = (() => { try { return localStorage.getItem('fe.fxTab') || 'chat'; } catch (e) { return 'chat'; } })();
let lobbyOff = null;

{
  $p.me = h('small');
  $p.tabs = h('div', { class: 'fx-tabs', role: 'tablist' },
    $p.tChat = h('button', { type: 'button', role: 'tab', onclick: () => showTab('chat') }, 'Sohbet'),
    $p.tFr = h('button', { type: 'button', role: 'tab', onclick: () => showTab('friends') }, 'Arkadaşlar', $p.frBadge = h('i', { hidden: true })));
  $p.head = h('header', { class: 'fx-h' }, $p.tabs, h('button', { class: 'fx-x', 'aria-label': 'Paneli kapat', onclick: () => togglePanel(false) }, xIcon()));

  $p.lobby = h('div', { class: 'fx-v fx-lobby' });

  $p.addIn = h('input', { placeholder: 'Kullanıcı adıyla arkadaş ekle', maxlength: 21, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
  $p.addMsg = h('p', { class: 'fx-note', role: 'status' });
  $p.inReq = h('section', { class: 'fx-sec' });
  $p.outReq = h('section', { class: 'fx-sec' });
  $p.list = h('div', { class: 'fx-list' });
  $p.home = h('div', { class: 'fx-v', hidden: true },
    h('form', { class: 'fx-add', onsubmit: e => { e.preventDefault(); addFriend(); } }, $p.addIn, h('button', { class: 'big sm', type: 'submit' }, 'Ekle')),
    $p.addMsg,
    h('div', { class: 'fx-body' }, $p.inReq, $p.outReq, h('section', { class: 'fx-sec' }, h('h4', {}, 'Arkadaşların'), $p.list)));

  $p.cName = h('b');
  $p.cAv = h('span');
  $p.rm = h('button', { class: 'fx-rm' }, 'Arkadaşlıktan çıkar');
  $p.msgs = h('div', { class: 'fx-msgs', 'aria-live': 'polite' });
  $p.sendIn = h('input', { placeholder: 'Özel mesaj yaz…', maxlength: 1000, autocomplete: 'off', enterkeyhint: 'send' });
  $p.sendErr = h('p', { class: 'fx-note bad' });
  $p.chat = h('div', { class: 'fx-v', hidden: true },
    h('div', { class: 'fx-dm' },
      h('button', { class: 'fx-back', 'aria-label': 'Arkadaşlara dön', onclick: () => closeChat() }, '←'),
      $p.cAv, h('div', { class: 'fx-ht' }, $p.cName, h('small', {}, 'Özel mesaj')), $p.rm),
    $p.msgs, $p.sendErr,
    h('form', { class: 'fx-send', onsubmit: e => { e.preventDefault(); sendMsg(); } }, $p.sendIn, h('button', { class: 'big sm', type: 'submit' }, 'Gönder')));
  $p.foot = h('footer', { class: 'fx-f' },
    h('button', { class: 'fx-lo', onclick: () => { togglePanel(false); window.Social && Social.profile(); } }, 'Profilim'),
    $p.me,
    h('button', { class: 'fx-lo', onclick: () => { togglePanel(false); doSignOut(); } }, 'Çıkış yap')); // tahtada hesabı açık bırakmamak için el altında
  panel.append($p.head, $p.lobby, $p.home, $p.chat, $p.foot);
  document.body.append(scrim, panel);
  Pencere.surukle(panel, $p.head, { acik: isOpen, kapat: () => togglePanel(false), perde: scrim });
}

function showTab(t) {
  if (t !== curTab) document.querySelector('.inv-menu')?.remove();
  curTab = t;
  syncBtns();
  try { localStorage.setItem('fe.fxTab', t); } catch (e) {}
  $p.tChat.className = t === 'chat' ? 'on' : ''; $p.tFr.className = t === 'friends' ? 'on' : '';
  $p.tChat.setAttribute('aria-selected', t === 'chat'); $p.tFr.setAttribute('aria-selected', t === 'friends');
  $p.lobby.hidden = t !== 'chat';
  $p.home.hidden = t !== 'friends' || !!openChat;
  $p.chat.hidden = t !== 'friends' || !openChat;
  // Genel sohbet sadece sekme açıkken dinlenir (gereksiz okuma olmasın)
  if (t === 'chat' && isOpen() && !lobbyOff && me && window.chatBox) {
    lobbyOff = window.chatBox($p.lobby, { subscribe: cb => window.FE.lobby.on(cb), send: x => window.FE.lobby.send(x), empty: 'Henüz mesaj yok. İlk merhabayı sen de.', me: me.uid });
  }
  if (t !== 'chat' && lobbyOff) { lobbyOff(); lobbyOff = null; $p.lobby.replaceChildren(); }
  // Dokunmatikte klavye kendiliğinden açılıp mesajları kapatmasın; yazmak için kutuya dokunulur
  if (isOpen() && canHover()) setTimeout(() => (t === 'chat' ? $p.lobby.querySelector('input') : openChat ? $p.sendIn : null)?.focus({ preventScroll: true }), 60);
}
function togglePanel(open, t) {
  const was = isOpen();
  // Tek pencere kuralı: çekmece açılırken oda sohbeti (telefon) ve açık davet menüsü kapanır
  if (open) document.querySelectorAll('.rm.chat-open').forEach(r => r.classList.remove('chat-open'));
  document.querySelector('.inv-menu')?.remove();
  panel.classList.toggle('open', open); scrim.classList.toggle('on', open);
  panel.inert = !open; // kapalıyken klavye/ekran okuyucu içine girmesin
  // Genel sohbet dinlemesi kapanış animasyonu bitince bırakılır (mesajlar kayarken kaybolmasın)
  if (!open && lobbyOff) setTimeout(() => { if (!isOpen() && lobbyOff) { lobbyOff(); lobbyOff = null; $p.lobby.replaceChildren(); } }, 450);
  if (open) showTab(t || curTab);
  else if (was && panel.contains(document.activeElement)) (curTab === 'friends' ? frBtn : dockBtn).focus({ preventScroll: true });
  renderTab();
}
const badgeCount = () => inReqs.length + [...friends.values()].reduce((n, f) => n + (f.unread || 0), 0);
function renderTab() {
  const n = badgeCount(), txt = n > 99 ? '99+' : String(n);
  $p.tabBadge.hidden = !n; $p.tabBadge.textContent = txt;
  $p.frBadge.hidden = !n; $p.frBadge.textContent = txt;
  syncBtns();
  renderAcct();
}
// Tuşu o anki ekranın üst çubuğuna koy: ana sayfada menünün sağı, oyunlarda üst çubuğun sonu.
function syncBtns() {
  if (lobbyVisible() && lobbyUnread) lobbyUnread = 0;
  if ($p.chatBadge) { $p.chatBadge.hidden = !lobbyUnread; $p.chatBadge.textContent = lobbyUnread > 99 ? '99+' : lobbyUnread; }
  dockBtn.classList.toggle('on', isOpen() && curTab === 'chat');
  frBtn.classList.toggle('on', isOpen() && curTab === 'friends');
}
function dock() {
  const nav = document.querySelector('#app .nav-r'), top = document.querySelector('#app .top');
  if (!me && !(nav && auth.currentUser === null)) { dockBtn.remove(); frBtn.remove(); return; }
  const theme = nav && nav.querySelector('.theme-btn');
  if (nav) { if (dockBtn.previousElementSibling !== theme || dockBtn.parentNode !== nav || frBtn.previousElementSibling !== dockBtn) (theme ? theme.after(dockBtn, frBtn) : nav.prepend(dockBtn, frBtn)); }
  else if (top) { if (dockBtn.parentNode !== top || frBtn.previousElementSibling !== dockBtn) top.append(dockBtn, frBtn); }
  else if (dockBtn.parentNode !== document.body) document.body.append(dockBtn, frBtn);
  const float = !nav && !top;
  dockBtn.classList.toggle('float', float); frBtn.classList.toggle('float', float);
}
new MutationObserver(dock).observe(document.getElementById('app'), { childList: true });
// Telefonda klavye açılınca panel görünen alana sığsın (iOS düzen alanını küçültmüyor)
if (window.visualViewport) {
  const vv = () => { const r = document.documentElement.style; r.setProperty('--vvh', visualViewport.height + 'px'); r.setProperty('--vvt', visualViewport.offsetTop + 'px'); };
  visualViewport.addEventListener('resize', vv); visualViewport.addEventListener('scroll', vv); vv();
}

function renderLists() {
  $p.me.textContent = me ? '@' + me.username : '';
  $p.inReq.replaceChildren(...(inReqs.length ? [h('h4', {}, 'Gelen istekler'), ...inReqs.map(r =>
    h('div', { class: 'fx-row' }, avEl(r.from, r.fromName), h('span', { class: 'fx-n' }, '@' + r.fromName),
      h('button', { class: 'big sm', onclick: () => accept(r) }, 'Kabul et'),
      h('button', { class: 'big ghost sm', onclick: () => deleteDoc(doc(db, 'friendRequests', r.id)).catch(showAddErr) }, 'Reddet')))] : []));
  $p.outReq.replaceChildren(...(outReqs.length ? [h('h4', {}, 'Gönderilen istekler'), ...outReqs.map(r =>
    h('div', { class: 'fx-row' }, h('span', { class: 'av dim' }, r.toName[0].toUpperCase()), h('span', { class: 'fx-n' }, '@' + r.toName, h('small', {}, 'Yanıt bekleniyor')),
      h('button', { class: 'big ghost sm', onclick: () => deleteDoc(doc(db, 'friendRequests', r.id)).catch(showAddErr) }, 'Geri al')))] : []));
  const arr = [...friends.entries()].sort(([, a], [, b]) => (b.lastAt?.toMillis?.() || 0) - (a.lastAt?.toMillis?.() || 0) || a.username.localeCompare(b.username));
  // çevrimiçi olanlar üstte
  arr.sort(([a], [b]) => isOnline(b) - isOnline(a));
  $p.list.replaceChildren(...(arr.length ? arr.map(([uid, f]) =>
    h('div', { class: 'fx-row fx-friend' + (f.unread ? ' new' : '') + (isOnline(uid) ? ' on' : '') },
      h('button', { class: 'fx-open', onclick: () => showChat(uid), 'aria-label': '@' + f.username + ' ile sohbet' },
        (a => (a.append(h('em', { class: 'pres' + (isOnline(uid) ? ' on' : ''), title: seenText(uid) })), a))(avEl(uid, f.username)),
        h('span', { class: 'fx-n' }, nameEl(uid, f.username), h('small', {}, isOnline(uid) ? 'Çevrimiçi' : (f.last || seenText(uid)))),
        h('span', { class: 'fx-meta' }, h('small', {}, hhmm(f.lastAt)), f.unread ? h('i', {}, String(f.unread)) : null)),
      h('button', { class: 'fx-inv', title: davetli(uid) ? 'Davet gönderildi, cevap bekleniyor' : 'Oyuna davet et', ...(davetli(uid) ? { disabled: '' } : {}), onclick: e => { e.stopPropagation(); inviteMenu(e.currentTarget, uid, f.username); } }, davetli(uid) ? 'Davet edildi' : 'Davet et')))
    : [h('p', { class: 'fx-empty' }, 'Henüz arkadaşın yok. Yukarıdan kullanıcı adıyla ekleyebilirsin.')]));
  watchPresence();
  friendWatchers.forEach(cb => { try { cb(); } catch (e) {} });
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
    if (to === me.uid) return showAddErr('Bu senin eski adın.');
    // Adını değiştirmiş biri eski adıyla aranırsa şimdiki adı bulunur (eski adlar kimseye verilmez, hep aynı kişiyi gösterir)
    const cur = (await getDoc(doc(db, 'users', to))).data()?.username || u;
    if (friends.has(to)) return showAddErr('@' + cur + ' zaten arkadaşın.');
    const back = inReqs.find(r => r.from === to);
    if (back) { await accept(back); $p.addIn.value = ''; return; }
    await setDoc(doc(db, 'friendRequests', me.uid + '_' + to), { from: me.uid, fromName: me.username, to, toName: cur, at: serverTimestamp() });
    $p.addIn.value = '';
    $p.addMsg.textContent = '@' + cur + ' kullanıcısına istek gönderildi.' + (cur !== u ? ' (@' + u + ' artık @' + cur + ')' : '');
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
  $p.cName.replaceChildren(nameEl(uid, f.username));
  $p.cAv.replaceChildren(avEl(uid, f.username));
  if (!isOpen()) togglePanel(true, 'friends'); else showTab('friends');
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
    // Aynı kişinin art arda yazdıkları tek öbek: saat sadece öbeğin sonunda
    const same = (a, b) => a && b && a.from === b.from && Math.abs((a.at?.toMillis?.() || 0) - (b.at?.toMillis?.() || 0)) < 5 * 60000;
    $p.msgs.replaceChildren(...(list.length ? list.map((m, i) =>
      h('div', { class: 'fx-m' + (m.from === me.uid ? ' mine' : '') + (m.pending ? ' pending' : '') + (same(list[i - 1], m) ? ' cont' : '') },
        h('p', {}, clean(m.text), m.from !== me.uid && odaKodu(m.text) && Date.now() - (m.at?.toMillis?.() || Date.now()) < 6 * ODA_TTL ? h('button', { type: 'button', class: 'big sm fx-kat', onclick: () => odayaGir(odaKodu(m.text)) }, 'Odaya katıl') : null), same(m, list[i + 1]) && !m.pending ? null : h('small', {}, m.pending ? 'Gönderiliyor…' : hhmm(m.at))))
      : [h('p', { class: 'fx-empty' }, 'İlk mesajı sen gönder.')]));
    if (nearBottom || !armedScroll) { $p.msgs.scrollTop = $p.msgs.scrollHeight; armedScroll = true; }
  }, e => { logErr('Mesajları dinleme', e, { sohbet: chatId(me.uid, uid) }); $p.msgs.replaceChildren(h('p', { class: 'fx-empty' }, errText(e))); });
  if (canHover()) setTimeout(() => $p.sendIn.focus({ preventScroll: true }), 50);
}
function closeChat() {
  if (msgUnsub) { msgUnsub(); msgUnsub = null; }
  const was = openChat;
  openChat = null;
  if (was) showTab(curTab);
}

function sendTo(other, text) {
  const b = writeBatch(db);
  const preview = text.length > 80 ? text.slice(0, 80) + '…' : text;
  b.set(doc(collection(db, 'chats', chatId(me.uid, other), 'messages')), { from: me.uid, text, at: serverTimestamp() });
  b.update(doc(db, 'users', other, 'friends', me.uid), { last: preview, lastAt: serverTimestamp(), unread: increment(1) });
  b.update(doc(db, 'users', me.uid, 'friends', other), { last: preview, lastAt: serverTimestamp() });
  return b.commit();
}
async function sendMsg() {
  const text = clean($p.sendIn.value.trim());
  if (!text || !openChat) return;
  const other = openChat;
  $p.sendIn.value = ''; $p.sendErr.textContent = '';
  sendTo(other, text).catch(e => { logErr('Mesaj gönderme', e, { alıcı: other }); $p.sendErr.textContent = errText(e); if (!$p.sendIn.value) $p.sendIn.value = text; });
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
/* Güvenli çıkış: önce açık maçtan ayrıl (rakibe hükmen; hayalet maç kalmasın), bekleyen davetlerimi geri al,
   "çevrimdışı" yaz, oyun verisini hesaba gönder, dinleyicileri kapat; EN SON oturumu kapat.
   (Oturum kapandıktan sonra bu yazmaların hiçbirine izin yok; o yüzden sıra önemli.) */
let signingOut = null;
function doSignOut() {
  return signingOut || (signingOut = (async () => {
    const uid = auth.currentUser?.uid;
    try {
      await (window.Online?.leaveActive?.() || null);
      if (uid) {
        const mine = await getDocs(query(collection(db, 'invites'), where('from', '==', uid))).catch(() => null);
        await Promise.all((mine?.docs || []).filter(d => d.data().status === 'pending').map(d => deleteDoc(d.ref).catch(() => {})));
        await updateDoc(doc(db, 'users', uid), { lastSeen: serverTimestamp(), state: 'offline' }).catch(() => {});
      }
      await flushAll();
    } catch (e) { logErr('Çıkış hazırlığı', e); }
    stopAll(); // izinsiz kalacak dinleyiciler oturum kapanmadan susturulur (hata yağmuru olmasın)
    await signOut(auth);
  })().finally(() => { signingOut = null; }));
}
window.addEventListener('pagehide', () => { flushAll(); });

/* ---------------- oturum ---------------- */
let lastUid = null;
onAuthStateChanged(auth, async user => {
  const changed = (user?.uid || null) !== lastUid;
  lastUid = user?.uid || null;
  // Çıkışta ya da hesap değişince oturum gerektiren ekranlardan (düello odası, profil) temiz ana sayfaya dön
  if (changed && document.querySelector('#app .rm, #app .pf') && typeof Home !== 'undefined') {
    await (window.Online?.leaveActive?.() || null);
    Home.show();
  }
  stopAll();
  me = null; friends = new Map(); inReqs = []; outReqs = [];
  if (syncUid && (!user || user.uid !== syncUid)) await stopSync(true);
  profs.clear();
  if (!user) { togglePanel(false); renderTab(); if (feReady) feReady(); window.dispatchEvent(new Event('fe-auth')); return; }
  if (syncUid !== user.uid) startSync(user.uid);
  watchBan(user.uid);
  renderAcct();
  subs.push(onSnapshot(doc(db, 'users', user.uid), s => {
    if (!s.exists()) {
      // Sunucudan "yok" cevabı gelince kullanıcı adı seçtir (kayıt yarıda kaldıysa).
      if (!s.metadata.fromCache && !document.querySelector('.auth')) openAuth('name');
      return;
    }
    const first = !me, d = s.data();
    me = { uid: user.uid, username: d.username, photo: d.photo || '', frame: d.frame || '', unlocked: d.unlocked || [], alinan: d.alinan || [], logins: d.logins || 0, streak: d.streak || 0, weeks: d.weeks || [], nameAt: d.nameAt?.toMillis?.() || 0,
      bio: d.bio || '', noZoom: !!d.noZoom };
    paint(); // kendi avatarların (ana sayfa, sohbet, liderlik) yeni fotoğraf/çerçeveyle
    Pencere.kaldir(document.querySelector('.auth'));
    if (first) { countLogin(user.uid, d); autoUnlock(); tgNotify('login'); }
    if (first) { startLive(user.uid); startPresence(user.uid); listenInvites(user.uid); startLobbyWatch(user.uid); window.dispatchEvent(new Event('fe-auth')); }
    renderLists();
    if (feReady) feReady();
  }, e => logErr('Profil dinleme (users/' + user.uid + ')', e)));
});

/* Genel sohbet bildirimi: oyun oynarken (sohbet sekmesi kapalıyken) yeni mesaj gelince kısa bir bildirim ve sohbet
   tuşunda okunmamış sayısı. Sadece en son mesaj dinlenir (ucuz). Art arda mesajlar tek bildirimde güncellenir. */
let lobbyUnread = 0, chatToast = null;
const lobbyVisible = () => isOpen() && curTab === 'chat';
function startLobbyWatch(uid) {
  let first = true;
  subs.push(onSnapshot(query(collection(db, 'lobby'), orderBy('at', 'desc'), limit(1)), s => {
    if (first) { first = false; return; }               // açılıştaki eski mesaj bildirim değil
    s.docChanges().forEach(ch => {
      if (ch.type !== 'added') return;
      const m = ch.doc.data();
      if (m.from === uid || lobbyVisible()) return;
      lobbyUnread++; renderTab();
      notifyChat('@' + m.name + ' genel sohbette', m.text, () => togglePanel(true, 'chat'));
    });
  }, e => logErr('Genel sohbet bildirimi', e)));
}
// Kısa sohbet bildirimi (oda sohbeti de kullanır): dokununca ilgili sohbet açılır
function notifyChat(who, text, open) {
  const body = clean(String(text || '')).slice(0, 90);
  if (chatToast && chatToast.isConnected && !chatToast.inert) { chatToast.querySelector('b').textContent = who; chatToast.querySelector('span').textContent = body; clearTimeout(chatToast._t); }
  else {
    chatToast = toast('', 'chatmsg');
    chatToast.replaceChildren(h('b', {}, who), h('span', {}, body));
    chatToast.setAttribute('role', 'button'); chatToast.tabIndex = 0;
  }
  chatToast.onclick = () => { Pencere.kaldir(chatToast); open && open(); };
  chatToast._t = setTimeout(() => Pencere.kaldir(chatToast), 4200);
}

function startLive(uid) {
  subs.push(onSnapshot(collection(db, 'users', uid, 'friends'), s => {
    friends = new Map(s.docs.map(d => [d.id, d.data({ serverTimestamps: 'estimate' })]));
    showCalls();
    renderLists();
  }, e => logErr('Arkadaş listesini dinleme', e)));
  subs.push(onSnapshot(query(collection(db, 'friendRequests'), where('to', '==', uid)), s => {
    inReqs = s.docs.map(d => ({ id: d.id, ...d.data() })); renderLists();
  }, e => logErr('Gelen istekleri dinleme', e)));
  subs.push(onSnapshot(query(collection(db, 'friendRequests'), where('from', '==', uid)), s => {
    outReqs = s.docs.map(d => ({ id: d.id, ...d.data() })); renderLists();
  }, e => logErr('Gönderilen istekleri dinleme', e)));
}

/* ---------------- çevrimiçi durumu ----------------
   Firebase Presence (Realtime Database) yerine Firestore ile "son görülme": sayfa açık ve görünürken
   45 sn'de bir users/{uid}.lastSeen güncellenir. 90 sn'den yeni sinyal = çevrimiçi. */
function startPresence(uid) {
  const ref = doc(db, 'users', uid);
  const beat = state => updateDoc(ref, { lastSeen: serverTimestamp(), state }).catch(e => logErr('Çevrimiçi sinyali', e));
  beat(document.hidden ? 'away' : 'online');
  clearInterval(beatTimer);
  beatTimer = setInterval(() => { if (!document.hidden) beat('online'); }, 45000);
  const onVis = () => beat(document.hidden ? 'away' : 'online');
  const onHide = () => beat('offline');
  document.addEventListener('visibilitychange', onVis);
  window.addEventListener('pagehide', onHide);
  subs.push(() => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', onHide); });
  // "x dk önce" yazıları ve çevrimiçi noktaları dakikada bir tazelensin
  const t = setInterval(() => renderLists(), 60000);
  subs.push(() => clearInterval(t));
}
// Arkadaş listesi değiştikçe her arkadaşın users belgesini dinle (son görülme)
function watchPresence() {
  for (const [uid, un] of presSubs) if (!friends.has(uid)) { un(); presSubs.delete(uid); presence.delete(uid); }
  for (const uid of friends.keys()) {
    if (presSubs.has(uid)) continue;
    presSubs.set(uid, onSnapshot(doc(db, 'users', uid), s => {
      const d = s.data() || {};
      const prev = presence.get(uid);
      const next = { lastSeen: d.lastSeen?.toMillis?.() || 0, state: d.state || 'offline' };
      presence.set(uid, next);
      // arkadaşın profili zaten dinleniyor: fotoğraf/çerçeve önbelleği de buradan tazelenir
      const old = profs.get(uid);
      profs.set(uid, { p: Promise.resolve(d), at: Date.now() + 864e5 });
      old?.p.then(o => { if (o && (o.photo !== d.photo || o.frame !== d.frame)) paint(); });
      if (!prev || prev.state !== next.state || isOnline(uid) !== (prev && prev.state === 'online' && Date.now() - prev.lastSeen < ONLINE_MS)) renderLists();
    }, e => logErr('Arkadaş durumu dinleme', e, { arkadaş: uid })));
  }
}

/* ---------------- oyun davetleri ----------------
   invites/{id} = { from, fromName, to, toName, game, status: pending|accepted|declined|cancelled, room, at }
   Davet edilen kabul edince odayı kendisi kurar, daveti "accepted + room" yapar; iki taraf da odaya geçer. */
const GAMES = { ortak: 'Ortak Oyuncu yarışı', auction: 'Açık Artırma düellosu', gizli: 'Gizli Futbolcu düellosu', bomba: 'Futbolcu Bombası (2–6 kişi)', arma: 'Arma Bulmaca düellosu', geo: 'Semt 360° (2–6 kişi)', takim5: '5 Takım Avı (2–6 kişi)', yemek: 'Lezzet Mezatı düellosu' };
// Grup oyunları: davet edince oda sahibinin bekleme alanı açılır, katılanlar orada toplanır, sahip 2+ kişiyle başlatır
const GROUP = new Set(['bomba', 'geo', 'takim5']);
const INVITE_TTL = 2 * 60 * 1000;
// Oda kodlu oyunlar (mp/ klasörü): davet, arkadaşa giden "Dört Taş oynayalım! Oda kodu: K7M2Q" mesajıdır.
// Alan taraf bildirimdeki ya da sohbetteki "Katıl" ile odaya girer; ayrı bir davet belgesi tutulmaz.
const ODA_RE = /Oda kodu: ([A-HJ-NP-Z2-9]{5})$/, ODA_TTL = 10 * 60 * 1000;
const odaKodu = t => (String(t || '').match(ODA_RE) || [])[1];
const odayaGir = code => { document.querySelectorAll('.inv-toast[data-oda="' + code + '"]').forEach(Pencere.kaldir); togglePanel(false); window.MP.git(code); };
const calls = new Set(); // bildirimi gösterilmiş ya da benim gönderdiğim çağrılar: 'uid|kod'
const callRoom = (uid, title, code) => tekDavet(uid, () => { calls.add(uid + '|' + code); return sendTo(uid, title + ' oynayalım! Oda kodu: ' + code); });
// Bir arkadaşa tek davet: gönderilince bütün davet tuşları o arkadaş için INVITE_TTL boyunca gri kalır, ikincisi gitmez.
// Daveti kabul ederse hemen açılır. Bu cihazda saklanır (sayfa yenilenince de geçerli); anahtar: gönderen|alan → gönderme anı
const DAVET = 'fe.davet', davetler = () => { try { return JSON.parse(localStorage.getItem(DAVET)) || {}; } catch (e) { return {}; } };
const davetli = uid => !!me && Date.now() - (davetler()[me.uid + '|' + uid] || 0) < INVITE_TTL;
function davetYaz(uid, at) {
  const l = davetler(), k = me.uid + '|' + uid; Object.keys(l).forEach(x => { if (Date.now() - l[x] >= INVITE_TTL) delete l[x]; });
  if (at) l[k] = at; else delete l[k];
  try { localStorage.setItem(DAVET, JSON.stringify(l)); } catch (e) {}
  sentChanged(); if (at) setTimeout(sentChanged, INVITE_TTL + 100);
}
async function tekDavet(uid, gonder) {
  if (davetli(uid)) throw new Error('davetli');
  davetYaz(uid, Date.now());
  try { return await gonder(); } catch (e) { davetYaz(uid, 0); throw e; } // gitmediyse tuş geri açılır
}
function showCalls() {
  friends.forEach((f, uid) => {
    const code = f.unread && odaKodu(f.last), k = uid + '|' + code;
    if (!code || calls.has(k) || Date.now() - (f.lastAt?.toMillis?.() || Date.now()) > ODA_TTL) return;
    calls.add(k);
    const t = toast('', 'invite');
    t.dataset.oda = code;
    t.replaceChildren(
      h('p', {}, h('b', {}, '@' + f.username), ' seni ', h('b', {}, String(f.last).split(' oynayalım!')[0].slice(0, 30)), ' için çağırıyor.'),
      h('div', { class: 'inv-acts' },
        h('button', { class: 'big sm', onclick: () => odayaGir(code) }, 'Katıl'),
        h('button', { class: 'big ghost sm', onclick: () => Pencere.kaldir(t) }, 'Şimdi değil')));
    setTimeout(() => Pencere.kaldir(t), INVITE_TTL);
  });
}
const DIS = new Set(['geo', 'yemek', 'goz', 'ciz', 'yorunge', 'yakin', 'cakmak', 'blok', 'kule', 'kasa', 'ters', 'boya', 'kedi', 'aci', 'penguen', 'klon', 'logo', 'halat', 'refleks', 'renk', 'dort', 'hafiza']);
window.addEventListener('fe-invite', () => { if (me) renderLists(); }); // davet tuşları griye dönsün / açılsın
let invOff = null;
function inviteMenu(anchor, uid, username) {
  if (invOff) invOff();
  const close = () => { Pencere.kaldir(m); document.removeEventListener('pointerdown', out, true); invOff = null; };
  const out = e => { if (!m.contains(e.target)) close(); };
  const item = (t, fn) => h('button', { type: 'button', role: 'menuitem', onclick: async () => {
    close();
    try { await fn(); toast('Davet gönderildi: @' + username + ' · ' + t, 'info', 4000); }
    catch (e) { toast('Davet gönderilemedi: ' + errText(e), 'bad', 5000); }
  } }, t);
  const mp = Object.values(window.MP?.games || {});
  const all = [...Object.entries(GAMES).map(([g, t]) => ({ g, el: item(t, () => FE.invite(uid, g)) })),
    ...mp.map(x => ({ g: x.id, pembe: x.pembe, el: item(x.title, async () => { const code = await window.MP.kur(x.id); togglePanel(false); window.MP.git(code); await callRoom(uid, x.title, code); }) }))];
  const part = (t, f) => { const l = all.filter(f); return l.length ? [h('h5', {}, t), ...l.map(x => x.el)] : []; };
  const m = h('div', { class: 'inv-menu', role: 'menu', 'aria-label': 'Hangi oyuna davet edilsin' },
    h('p', {}, '@' + username + ' hangi oyuna gelsin?'),
    h('div', { class: 'inv-l' }, ...part('Futbol', x => !x.pembe && !DIS.has(x.g)), ...part('Futbol dışı', x => DIS.has(x.g)), ...part('Kızlara özel', x => x.pembe)),
    h('button', { type: 'button', class: 'inv-x', onclick: close }, 'Vazgeç'));
  m.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); anchor.focus(); } });
  isolateKeys(m);
  panel.append(m);
  // düğmenin altında açılır; panele sığmıyorsa yukarı kayar, uzun liste kendi içinde kayar
  const r = anchor.getBoundingClientRect(), pr = panel.getBoundingClientRect();
  m.style.top = Math.max(8, Math.min(r.bottom - pr.top + 6, panel.clientHeight - m.offsetHeight - 8)) + 'px';
  document.addEventListener('pointerdown', out, true);
  invOff = close;
}
function toast(text, kind, ms) {
  const t = h('div', { class: 'inv-toast ' + (kind || ''), role: 'status' }, h('p', {}, text));
  toastHost().append(t);
  if (ms) setTimeout(() => Pencere.kaldir(t), ms);
  return t;
}
const toastHost = () => document.querySelector('.inv-host') || document.body.appendChild(h('div', { class: 'inv-host', 'aria-live': 'polite' }));
const shown = new Set();
// Gönderdiğim davetlerin durumu (başlangıç ekranındaki arkadaş listesi gösterir): 'uid|oyun' → { s: pending|declined, id, at }
const sent = new Map();
const sentChanged = () => window.dispatchEvent(new Event('fe-invite'));
function listenInvites(uid) {
  sent.clear();
  // bana gelen bekleyen davetler → kabul / red bildirimi
  subs.push(onSnapshot(query(collection(db, 'invites'), where('to', '==', uid), where('status', '==', 'pending')), s => {
    const live = new Set();
    s.docs.forEach(d => {
      const v = d.data({ serverTimestamps: 'estimate' });
      if (Date.now() - (v.at?.toMillis?.() || Date.now()) > INVITE_TTL) return; // eski davet
      live.add(d.id);
      if (shown.has(d.id)) return;
      shown.add(d.id);
      const t = toast('', 'invite');
      t.dataset.id = d.id;
      t.replaceChildren(
        h('p', {}, h('b', {}, '@' + v.fromName), ' seni ', h('b', {}, GAMES[v.game] || v.game), ' için davet ediyor.'),
        h('div', { class: 'inv-acts' },
          h('button', { class: 'big sm', onclick: async () => { Pencere.kaldir(t); await acceptInvite(d.id, v); } }, 'Kabul et'),
          h('button', { class: 'big ghost sm', onclick: () => { Pencere.kaldir(t); updateDoc(doc(db, 'invites', d.id), { status: 'declined' }).catch(e => logErr('Daveti reddetme', e)); } }, 'Reddet')));
      setTimeout(() => Pencere.kaldir(t), INVITE_TTL);
    });
    document.querySelectorAll('.inv-toast.invite').forEach(t => { if (!live.has(t.dataset.id)) Pencere.kaldir(t); }); // geri alındıysa kapat
  }, e => logErr('Davetleri dinleme', e)));
  // gönderdiğim davetler → kabul edilince odaya geç, reddedilince haber ver
  subs.push(onSnapshot(query(collection(db, 'invites'), where('from', '==', uid)), s => {
    s.docChanges().forEach(ch => {
      const v = ch.doc.data({ serverTimestamps: 'estimate' }), key = v.to + '|' + v.game, old = sent.get(key);
      if (ch.type === 'removed') { if (old && old.id === ch.doc.id && old.s === 'pending') sent.delete(key); return; }
      if (v.status === 'pending') {
        const at = v.at?.toMillis?.() || Date.now(), left = at + INVITE_TTL - Date.now();
        if (left > 0) { sent.set(key, { s: 'pending', id: ch.doc.id, at }); setTimeout(sentChanged, left + 100); }
        else deleteDoc(ch.doc.ref).catch(() => {}); // süresi dolmuş davet ortada kalmasın
      } else if (v.status === 'declined') sent.set(key, { s: 'declined', id: ch.doc.id, at: Date.now() });
      else { sent.delete(key); if (ch.type === 'modified') davetYaz(v.to, 0); }
      if (v.status === 'accepted' && v.room) {
        deleteDoc(ch.doc.ref).catch(() => {});
        // Sadece şu an bekliyorken kabul edildiyse odaya geç ('modified'). Giriş yapınca ilk okumada gelen eski kabuller
        // ('added') seni eski bir odaya atmasın: hayalet maç olmaz, sadece temizlenir.
        if (GROUP.has(v.game)) { if (ch.type === 'modified') toast('@' + v.toName + ' bekleme alanına katıldı.', 'info', 3500); }
        else if (ch.type === 'modified' && window.Online) window.Online.open(v.room);
      } else if (v.status === 'declined') {
        toast('@' + v.toName + ' davetini reddetti.', 'bad', 4000);
        deleteDoc(ch.doc.ref).catch(() => {});
      }
    });
    sentChanged();
  }, e => logErr('Gönderilen davetleri dinleme', e)));
}
async function acceptInvite(id, v) {
  if (v.room) return joinLobby(id, v);
  try {
    if (!window.Online) throw new Error('Oyun modülü yüklenemedi');
    const t = toast('Oda hazırlanıyor…', 'info');
    const state = await window.Online.initState(v.game, [v.from, me.uid]);
    const ref = await addDoc(collection(db, 'rooms'), {
      game: v.game, players: [v.from, me.uid], names: { [v.from]: v.fromName, [me.uid]: me.username },
      state, status: 'live', createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'invites', id), { status: 'accepted', room: ref.id });
    Pencere.kaldir(t);
    window.Online.open(ref.id);
  } catch (e) { logErr('Daveti kabul etme', e, { davet: id }); toast('Oda kurulamadı: ' + errText(e), 'bad', 6000); }
}

// Grup daveti: oda sahibinin bekleme alanına sona eklen (oyun başlamışsa ya da oda doluysa haber ver)
async function joinLobby(id, v) {
  try {
    const ref = doc(db, 'rooms', v.room);
    await runTransaction(db, async tx => {
      const s = await tx.get(ref);
      if (!s.exists() || s.data().status !== 'wait') throw new Error('gone');
      const r = s.data();
      if (r.players.includes(me.uid)) return;
      if (r.players.length >= 6) throw new Error('full');
      tx.update(ref, { players: r.players.concat([me.uid]), ['names.' + me.uid]: me.username });
    });
    await updateDoc(doc(db, 'invites', id), { status: 'accepted' }).catch(() => {});
    togglePanel(false);
    window.Online.open(v.room);
  } catch (e) {
    const t = { gone: 'Oyun başlamış ya da iptal edilmiş.', full: 'Bekleme alanı dolu (6 kişi).' }[e.message];
    if (!t) logErr('Bekleme alanına katılma', e, { oda: v.room });
    toast(t || 'Katılınamadı: ' + errText(e), 'bad', 5000);
    deleteDoc(doc(db, 'invites', id)).catch(() => {});
  }
}

/* ---------------- skorlar ----------------
   scores/{otomatik} = { uid, username, game, score, pts, mode: solo|duel, win, pb, day: YYYY-MM-DD, week: YYYY-Www, at }
   Gün/hafta alanları sayesinde "bugün / bu hafta" filtreleri tek eşitlik sorgusuyla çalışır (ek dizin gerekmez). */
const pad = n => String(n).padStart(2, '0');
const dayKey = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const weekKey = d => { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const dn = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - dn); const y = t.getUTCFullYear(); return y + '-W' + pad(Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7)); };
// Oyunlar arası "puan": bombada zincir kısa olduğundan ×100; düello galibiyeti +500
const PTS = { bomba: s => s * 100, arma: s => s, geo: s => s, auction: s => s, ortak: s => s * 300, gizli: s => s * 100, takim5: s => s * 100, yemek: s => s * 10 };

// Bir tablonun 1.si (liderlik ekranıyla aynı sıralama): düelloda galibiyet, tek kişilikte en iyi skor; eşitlikte toplam puan.
function leader(rows, by) {
  const m = new Map();
  for (const r of rows) {
    const a = m.get(r.uid) || { uid: r.uid, wins: 0, best: 0, pts: 0 };
    a.wins += r.win ? 1 : 0; a.best = Math.max(a.best, r.score || 0); a.pts += r.pts || 0;
    m.set(r.uid, a);
  }
  const top = [...m.values()].sort((a, b) => b[by] - a[by] || b.pts - a.pts)[0];
  return top && top[by] > 0 ? top.uid : null;
}

/* ---------------- oyunların ve ekranların kullandığı arayüz ---------------- */
window.FE = {
  ready: () => feReadyP,
  user: () => (me ? { uid: me.uid, username: me.username } : null),
  online: uid => isOnline(uid),
  seen: uid => seenText(uid),
  friends: () => [...friends.entries()].map(([uid, f]) => ({ uid, username: f.username, online: isOnline(uid), seen: seenText(uid) })),
  onFriends(cb) { friendWatchers.add(cb); return () => friendWatchers.delete(cb); },
  davetli, // az önce davet edildi mi: tuşu gri kalır
  // '' | pending (cevap bekleniyor) | declined | expired
  inviteState(uid, game) { const x = sent.get(uid + '|' + game); return x && x.s === 'declined' ? 'declined' : davetli(uid) ? 'pending' : x ? 'expired' : ''; },
  openAuth: mode => openAuth(mode || 'in'),
  openPanel: t => togglePanel(true, t),
  closePanel: () => togglePanel(false),
  dm: uid => showChat(uid),
  callRoom, // oda kodlu oyuna çağır: (uid, oyunun adı, kod)
  notifyChat,
  notifyGame: game => tgNotify('game', game),
  rename: renameUser, renameEvery: RENAME_MS, errText,
  signOut: () => doSignOut(),
  isAdmin: isAdminMe,
  stats: () => myStats,
  // Yönetim (kurallar sadece yönetici hesabına izin verir)
  admin: {
    async users() { const s = await getDocs(collection(db, 'users')); return s.docs.map(d => ({ uid: d.id, ...d.data() })); },
    // en yeni 10 bin kayıt: Firestore tek sorguda bundan fazlasını reddeder (invalid-argument)
    async scores() { const s = await getDocs(query(collection(db, 'scores'), orderBy('at', 'desc'), limit(10000))); return s.docs.map(d => d.data()); },
    async bans() { const s = await getDocs(collection(db, 'bans')); return new Map(s.docs.map(d => [d.id, d.data()])); },
    ban: (uid, username, reason) => setDoc(doc(db, 'bans', uid), { at: serverTimestamp(), reason: String(reason || '').slice(0, 200), username: username || '' }),
    unban: uid => deleteDoc(doc(db, 'bans', uid)),
    // Kullanıcıyı sil: profil, kullanıcı adı, arkadaşlıklar (iki taraf), oyun verisi, skorlar. Tekrar kayıt olamasın diye engellenir.
    // Giriş (Authentication) hesabı tarayıcıdan silinemez: Firebase Console > Authentication'dan silinir.
    async wipe(uid, username) {
      await setDoc(doc(db, 'bans', uid), { at: serverTimestamp(), reason: 'Hesap silindi', username: username || '' });
      const refs = [doc(db, 'users', uid)];
      if (username) refs.push(doc(db, 'usernames', username));
      const fr = await getDocs(collection(db, 'users', uid, 'friends')).catch(() => null);
      (fr?.docs || []).forEach(d => { refs.push(d.ref); refs.push(doc(db, 'users', d.id, 'friends', uid)); });
      const pr = await getDocs(collection(db, 'users', uid, 'progress')).catch(() => null);
      (pr?.docs || []).forEach(d => refs.push(d.ref));
      const sc = await getDocs(query(collection(db, 'scores'), where('uid', '==', uid), limit(5000))).catch(() => null);
      (sc?.docs || []).forEach(d => refs.push(d.ref));
      for (let i = 0; i < refs.length; i += 400) {
        const b = writeBatch(db);
        refs.slice(i, i + 400).forEach(r => b.delete(r));
        await b.commit();
      }
      return refs.length;
    },
    announce: text => setDoc(doc(db, 'config', 'announce'), { text: String(text).slice(0, 280), on: !!String(text).trim(), at: serverTimestamp() }),
    current: () => annNow,
    // Kullanıcıya elle çerçeve aç (kurallar: sadece yönetici)
    // Canlıdaki kurallar "alinan" alanını henüz tanımıyorsa yalnız unlocked yazılır (o durumda alınmış çerçeve de olamaz)
    grant: (uid, fid) => updateDoc(doc(db, 'users', uid), { unlocked: arrayUnion(fid), alinan: arrayRemove(fid) })
      .catch(e => { if (e.code !== 'permission-denied') throw e; return updateDoc(doc(db, 'users', uid), { unlocked: arrayUnion(fid) }); }),
    // Kullanıcıdan (kendin dahil) çerçeve ve ünvan, istenirse fotoğraf ve hakkında yazısını al. Alınan çerçeve "alinan" listesine
    // girer: koşulu sağlansa bile kendiliğinden geri açılmaz, ancak yönetici yeniden verirse açılır.
    take: (uid, { frames = [], photo, bio } = {}) => runTransaction(db, async t => {
      const ref = doc(db, 'users', uid), d = (await t.get(ref)).data();
      if (!d) throw new Error('Kullanıcı bulunamadı');
      const patch = {};
      if (frames.length) {
        patch.unlocked = (d.unlocked || []).filter(id => !frames.includes(id));
        patch.alinan = [...new Set([...(d.alinan || []), ...frames])];
        if (frames.includes(d.frame)) patch.frame = '';
      }
      if (photo) patch.photo = '';
      if (bio) patch.bio = '';
      t.update(ref, patch);
      return patch;
    }).then(patch => {
      profs.delete(uid);
      paint();
      return patch;
    }),
  },
  // Başkasının profili (açılır pencere): taze belge, skorlar, arkadaşlık durumu, istek gönderme
  async loadUser(uid) {
    if (me && uid === me.uid) return me;
    const s = await getDoc(doc(db, 'users', uid));
    if (!s.exists()) return null;
    const d = s.data();
    profs.set(uid, { p: Promise.resolve(d), at: Date.now() });
    return d;
  },
  async userScores(uid) {
    const s = await getDocs(query(collection(db, 'scores'), where('uid', '==', uid), limit(800)));
    return s.docs.map(x => x.data());
  },
  friendState(uid) {
    if (!me) return 'anon';
    if (uid === me.uid) return 'self';
    if (friends.has(uid)) return 'friend';
    if (outReqs.some(r => r.to === uid)) return 'out';
    if (inReqs.some(r => r.from === uid)) return 'in';
    return 'none';
  },
  async requestFriend(uid) {
    if (!me || uid === me.uid) return;
    const back = inReqs.find(r => r.from === uid);
    if (back) return accept(back); // o zaten istek göndermiş: kabul et
    const d = await this.loadUser(uid);
    if (!d) throw new Error('Kullanıcı bulunamadı');
    await setDoc(doc(db, 'friendRequests', me.uid + '_' + uid), { from: me.uid, fromName: me.username, to: uid, toName: d.username, at: serverTimestamp() });
  },
  email: () => auth.currentUser?.email || '',
  // Hesap değiştir: çık (oyun verisi önce hesaba yazılır), ardından giriş penceresini aç
  async switchAccount() { await doSignOut(); openAuth('in'); },
  weekKey,
  // profil: fotoğraf + çerçeve
  FRAMES, GOD, profile, paint, avHTML, avEl, okPhoto, nameHTML, isGod,
  me: () => me,
  async saveProfile(patch) {
    if (!me) throw new Error('Giriş yapmalısın');
    await updateDoc(doc(db, 'users', me.uid), patch).catch(e => { logErr('Profil kaydetme', e, { alanlar: Object.keys(patch) }); throw e; });
  },
  // Çerçeve kilitleri: bu hafta ya da geçen hafta ilgili tabloda 1. olan açar. Açılan çerçeve kalıcıdır.
  async checkUnlocks() {
    if (!me) return [];
    const got = new Set(me.unlocked || []), alinan = new Set(me.alinan || []), now = Date.now(), lastWk = weekKey(new Date(now - 7 * 864e5));
    const weeks = (me.weeks || []).slice();
    // shortcut: kilit açma kontrolü istemcide yapılır, kurallar bunu doğrulayamaz; okul ölçeğinde yeterli, hile çıkarsa Cloud Function'a taşı.
    for (const wk of [weekKey(new Date(now)), weekKey(new Date(now - 7 * 864e5))]) {
      const rows = await this.scores({ period: 'week', week: wk, max: 3000 }).catch(() => []);
      for (const [game, fid] of [['auction', 'mezat'], ['bomba', 'fitil'], ['arma', 'arma']])
        if (leader(rows.filter(r => r.game === game && r.mode === 'duel'), 'wins') === me.uid) got.add(fid);
      let all = true;
      for (const r of REGIONS) {
        const top = leader(rows.filter(x => x.game === 'geo' && x.mode === 'solo' && (x.region || 'gaziemir') === r.id), 'best') === me.uid;
        if (top) got.add('semt-' + r.id); else all = false;
      }
      if (all) got.add(GOD); // o hafta bütün semtlerin 1.si
      // Biten hafta: genel sıralamadaki yerin bir kez hesaplanıp saklanır ("hafta:sıra", 0 = ilk 10 dışı/oynamadı)
      if (wk === lastWk && rows.length && !weeks.some(w => w.startsWith(wk + ':'))) {
        const tot = new Map();
        rows.forEach(r => tot.set(r.uid, (tot.get(r.uid) || 0) + (r.pts || 0)));
        const order = [...tot.entries()].filter(x => x[1] > 0).sort((x, y) => y[1] - x[1]).map(x => x[0]);
        const rk = order.indexOf(me.uid) + 1;
        weeks.push(wk + ':' + (rk > 0 && rk <= 10 ? rk : 0));
      }
    }
    const mine = await this.userScores(me.uid).catch(() => []);
    const rk = weeks.map(w => +w.split(':')[1]).filter(x => x > 0);
    myStats = { logins: me.logins || 0, streak: me.streak || 0, games: mine.length, wins: mine.filter(r => r.mode === 'duel' && r.win).length,
      top10: rk.length, top3: rk.filter(x => x <= 3).length, first: rk.filter(x => x === 1).length };
    for (const f of FRAMES) if (f.req && myStats[f.req.k] >= f.req.n) got.add(f.id);
    const list = [...got].filter(id => !alinan.has(id)).slice(-150), patch = {}, eski = new Set(me.unlocked || []);
    if (list.length !== eski.size || list.some(id => !eski.has(id))) patch.unlocked = list;
    if (weeks.length !== (me.weeks || []).length) patch.weeks = weeks.slice(-60);
    if (Object.keys(patch).length) await this.saveProfile(patch).catch(() => {});
    return list;
  },
  toast,

  // Grup oyunu için boş bekleme alanı aç (oyun ekranındaki "Oda kur"); davetler buraya eklenir
  async createLobby(game) {
    if (!me) throw new Error('Giriş yapmalısın');
    if (!GROUP.has(game)) throw new Error('Bu oyun grup oyunu değil');
    const ref = doc(collection(db, 'rooms'));
    await setDoc(ref, { game, players: [me.uid], names: { [me.uid]: me.username }, state: {}, status: 'wait', createdAt: serverTimestamp(), host: me.uid, invited: [] });
    togglePanel(false);
    window.Online.open(ref.id);
  },
  async invite(to, game) {
    if (!me) throw new Error('Giriş yapmalısın');
    return tekDavet(to, async () => {
      const f = friends.get(to), inv = { from: me.uid, fromName: me.username, to, toName: f ? f.username : '', game, status: 'pending', at: serverTimestamp() };
      if (!GROUP.has(game)) return addDoc(collection(db, 'invites'), { ...inv, room: null });
      // Açık bekleme alanım (aynı oyun, sahibi benim) varsa ona davet; yoksa yeni bekleme alanı aç ve oraya geç
      let rid = window.Online?.lobbyFor?.(game);
      const b = writeBatch(db), fresh = !rid;
      if (fresh) {
        const ref = doc(collection(db, 'rooms')); rid = ref.id;
        b.set(ref, { game, players: [me.uid], names: { [me.uid]: me.username }, state: {}, status: 'wait', createdAt: serverTimestamp(), host: me.uid, invited: [to] });
      } else b.update(doc(db, 'rooms', rid), { invited: arrayUnion(to) });
      b.set(doc(collection(db, 'invites')), { ...inv, room: rid });
      await b.commit();
      if (fresh && window.Online) { togglePanel(false); window.Online.open(rid); }
    });
  },

  // Oyun odası: { sub(cb), update(patch), send(text), onMsgs(cb) }
  room(rid) {
    const ref = doc(db, 'rooms', rid);
    const H = Hamle({ clone: safeRoom, write: karar => runTransaction(db, async t => {
      const s = await t.get(ref);
      if (!s.exists()) return null;
      const patch = karar(safeRoom(s.data()));
      if (patch) t.update(ref, patch);
      return patch;
    }) });
    return {
      id: rid,
      sub: cb => (H.sub(cb), onSnapshot(ref, s => H.server(s.exists() ? safeRoom(s.data({ serverTimestamps: 'estimate' })) : null), e => { logErr('Oda dinleme', e, { oda: rid }); cb(null, e); })),
      update: patch => updateDoc(ref, patch).catch(e => { logErr('Oda güncelleme', e, { oda: rid }); throw e; }),
      // Atomik hamle: fn(güncel oda) bir yama döndürürse yazılır, null dönerse hiçbir şey yapılmaz.
      // İki oyuncu aynı anda basınca biri diğerinin hamlesini ezmesin diye (sıra, teklif, ilk doğru cevap).
      // Hamle kendi ekranında beklemeden görünür, sunucu kabul etmezse geri alınır (hamle.js).
      tx: fn => H.tx(fn).catch(e => { logErr('Oda hamlesi', e, { oda: rid }); throw e; }),
      union: (field, ...vals) => updateDoc(ref, { [field]: arrayUnion(...vals) }).catch(e => logErr('Oda güncelleme', e)),
      send: text => { const t = clean(String(text).trim()).slice(0, 300); if (!t || !me) return; return addDoc(collection(db, 'rooms', rid, 'messages'), { from: me.uid, name: me.username, text: t, at: serverTimestamp() }).catch(e => logErr('Oda mesajı', e)); },
      onMsgs: cb => onSnapshot(query(collection(db, 'rooms', rid, 'messages'), orderBy('at', 'desc'), limit(60)),
        s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }) })).reverse()), e => logErr('Oda sohbeti', e)),
    };
  },

  // Genel (ana sayfa) sohbet: lobby/{otomatik} = { from, name, text, at }
  lobby: {
    on: cb => onSnapshot(query(collection(db, 'lobby'), orderBy('at', 'desc'), limit(60)),
      s => cb(s.docs.map(d => ({ id: d.id, ...d.data({ serverTimestamps: 'estimate' }), pending: d.metadata.hasPendingWrites })).reverse()),
      e => { logErr('Genel sohbet dinleme', e); cb(null, e); }),
    send: text => {
      const t = clean(String(text).trim()).slice(0, 300);
      if (!t || !me) return Promise.resolve();
      return addDoc(collection(db, 'lobby'), { from: me.uid, name: me.username, text: t, at: serverTimestamp() }).catch(e => { logErr('Genel sohbete yazma', e); throw e; });
    },
  },

  // Skor kaydı (giriş yapılmışsa). opts: { mode: 'solo'|'duel', win, pb }
  async logScore(game, score, opts = {}) {
    if (!me || !PTS[game]) return false;
    const d = new Date();
    const mode = opts.mode === 'duel' ? 'duel' : 'solo';
    const win = !!opts.win;
    const pts = Math.min(60000, Math.round(PTS[game](score)) + (win ? 500 : 0));
    const rec = { uid: me.uid, username: me.username, game, score: Math.round(score), pts, mode, win, pb: !!opts.pb, day: dayKey(d), week: weekKey(d), at: serverTimestamp() };
    if (opts.region) rec.region = String(opts.region).slice(0, 20);
    try {
      await addDoc(collection(db, 'scores'), rec);
      return true;
    } catch (e) { logErr('Skor kaydı (' + game + ')', e, { skor: score }); return false; }
  },
  // Skor kayıtlarını getirir. game: 'all' ya da oyun; period: 'day'|'week'|'all'
  // week: belirli bir hafta anahtarı (ör. geçen hafta için FE.weekKey(...))
  async scores({ game = 'all', period = 'all', week = null, max = 2000 } = {}) {
    const d = new Date(), c = [];
    if (game !== 'all') c.push(where('game', '==', game));
    if (period === 'day') c.push(where('day', '==', dayKey(d)));
    if (period === 'week') c.push(where('week', '==', week || weekKey(d)));
    try {
      const snap = await getDocs(query(collection(db, 'scores'), ...c, limit(max)));
      return snap.docs.map(x => x.data());
    } catch (e) { logErr('Skorları okuma', e, { game, period }); throw e; }
  },
};

renderAcct();
