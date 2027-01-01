window.Alt = (() => {
  const POSTA = 'futbolesirii@gmail.com';
  const YAZI = {
    gizlilik: ['Gizlilik ve güvenlik', [
      ['Hangi bilgiler tutulur', 'Oyunların çoğu hesap açmadan oynanır. Hesap açarsan e-posta adresin, kullanıcı adın, kayıt tarihin, son görülme zamanın, skorların, arkadaş listen ve sohbet mesajların saklanır. Profil fotoğrafı ve tanıtım yazısı isteğe bağlıdır.'],
      ['Kim neyi görür', 'Kullanıcı adın ve skorların herkese açıktır. Fotoğrafını ve tanıtım yazını giriş yapan oyuncular görebilir. E-posta adresin diğer oyunculara gösterilmez. Hesabına girdiğinde ve oyun başlattığında site yöneticisine kullanıcı adınla bir bildirim gider.'],
      ['Şifren', 'Giriş işlemlerini Google Firebase yürütür. Şifreni site yöneticisi göremez. Başka sitelerde kullandığın bir şifreyi burada kullanma ve şifreni kimseyle paylaşma.'],
      ['Kullanılan hizmetler', 'Site GitHub Pages üzerinde yayınlanır. Hesaplar ve skorlar Google Firebase, çevrimiçi odalar Cloudflare üzerinde çalışır. Haritalar ve sokak görüntüleri Google Haritalar ile OpenStreetMap kaynaklarından gelir. Bu hizmetler, bağlantı kurmak için IP adresini görebilir.'],
      ['Tarayıcındaki kayıtlar', 'Tema, dil ve oyun tercihlerin tarayıcında saklanır. Sitede reklam ve reklam takibi yoktur.'],
    ]],
    kosullar: ['Kullanım koşulları', [
      ['Ücret', 'Futbol Esiri ücretsizdir. Oyunlardaki para ve puanların gerçek bir karşılığı yoktur.'],
      ['Davranış', 'Hakaret, tehdit, spam ve başkasının fotoğrafını izinsiz kullanmak yasaktır. Hile yapan veya bu kurallara uymayan hesaplar engellenebilir ya da silinebilir.'],
      ['Hesabın', 'Hesabından yapılan işlemlerden sen sorumlusun. Ortak bilgisayarda veya akıllı tahtada işin bitince çıkış yap.'],
      ['İsimler ve logolar', 'Kulüp, futbolcu ve marka isimleri ile logolar kendi sahiplerine aittir. Site bu kuruluşlarla bağlantılı değildir.'],
      ['Oyun bilgileri', 'Sorulardaki ve oyuncu kayıtlarındaki bilgiler hatalı veya eski olabilir. Oyunlar haber vermeden değişebilir ya da kaldırılabilir.'],
    ]],
  };
  const html = () => `<footer class="alt"><span translate="no">© ${new Date().getFullYear()} Futbol Esiri</span><button type="button" data-yazi="gizlilik">Gizlilik ve güvenlik</button><button type="button" data-yazi="kosullar">Kullanım koşulları</button><a href="mailto:${POSTA}"><span>İletişim:</span>&nbsp;<span translate="no">${POSTA}</span></a></footer>`;
  function ac(k) {
    const [ad, l] = YAZI[k];
    const { box, close } = Pn.layer('dlg yz', `<div class="dlg-b uk"><button class="pn-x" type="button" aria-label="Kapat">${Pn.ic('x')}</button><h2>${ad}</h2>${l.map(([b, y]) => `<h3>${b}</h3><p>${y}</p>`).join('')}<h3>İletişim</h3><p>İş birliği, reklam, satın alma teklifi ve diğer konular için:</p><p><a href="mailto:${POSTA}" translate="no">${POSTA}</a></p><p class="yz-t">Son güncelleme: 1 Ocak 2027</p></div>`, ad);
    box.querySelector('.pn-x').onclick = close;
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-yazi]'); if (b) ac(b.dataset.yazi); });
  return { html, ac };
})();
