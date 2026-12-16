# Telegram bildirim Worker'ı

Yönetici dışındaki biri giriş yapınca ya da oyun başlatınca Telegram'a bildirim gönderir.
Bot token'ı ve Chat ID repoda değil, Cloudflare'de gizli değişken olarak durur.

## Kurulum (bir kez)

```sh
npx wrangler login                                   # tarayıcıda Cloudflare hesabına giriş
npx wrangler deploy worker/telegram.js --name fe-telegram --compatibility-date 2024-11-01
npx wrangler secret put TG_TOKEN --name fe-telegram  # BotFather'dan alınan tam token
npx wrangler secret put TG_CHAT --name fe-telegram   # yöneticinin Chat ID'si
```

`deploy` sonunda verilen adresi (`https://fe-telegram.<hesap>.workers.dev`) `firebase.js` içindeki `TG_URL`'ye yaz.
O satır doldurulana kadar site bildirim göndermez.

## Test

```sh
node test/telegram-worker.test.mjs
```

# Oda sunucusu (telefon kumandası, çevrimiçi oyunlar)

`worker/rooms.js`: her oda bir Durable Object. Oyun kuralları `mp/` klasöründen gelir (site ile aynı dosyalar), yani kuralı değiştirince ikisini birlikte yayınla.

```sh
npx wrangler deploy -c worker/rooms.toml          # https://fe-rooms.<hesap>.workers.dev
npx wrangler dev -c worker/rooms.toml --port 8787 # yerel deneme: site 127.0.0.1'de açılınca buna bağlanır
```

Adres değişirse `mp/net.js` içindeki `MP.SERVER`'ı güncelle. Ücretsiz planda çalışır (SQLite depolu Durable Object).
Tek ekran modu sunucu istemez; sunucu yayında değilken sadece telefon ve çevrimiçi oda modları çalışmaz.
