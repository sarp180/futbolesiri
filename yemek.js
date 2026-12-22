// futbolesiri — Lezzet Mezatı: Açık Artırma'nın yemek hali.
// Ortada bir yemek çıkar (ör. Hamburger); temeli (köfte, ekmek) iki tarafta da hazırdır, eklenecek 10 malzeme sırayla açık artırmaya girer. Herkes 20 ₺ ile başlar,
// en fazla 5 malzeme alır. Kazananı yapay zeka değil SABİT PUAN TABLOSU belirler: her malzemenin lezzet puanı (1–10)
// + birbirine yakışan ikililerin bonusu (yakışmayanların cezası). Puanlar oyun sonunda açılır.
// Teklif/pas/dağıtım kuralları Açık Artırma ile birebir aynı (duello.js: auSettle, auGive). Tahtada (2 kişi ya da bot) ve çevrimiçi oynanır.
// Kullanır: duello.js (Duel, auSettle, auGive, clone, stallGuard, leaveRoom, overOf), social.js (Soc, duelResult, avx), index.html ($, Home, esc).

// [yemek, 'temel, …', 'malzeme puan, …', 'malzeme+malzeme bonus, …'] — malzeme adlarında virgül ve + olmaz.
// temel: yemeği o yemek yapan şeyler (hot dog'da sosis, köfte ekmekte köfte). İki tarafta da hazır gelir, ASLA mezata çıkmaz.
// Yeni yemek eklerken sor: "bu malzeme olmadan yemeğin adı değişir mi?" Değişiyorsa temele yaz.
const YEMEKLER = [
  ['Hamburger', 'Dana köfte, Hamburger ekmeği', 'Cheddar 9, Karamelize soğan 8, Kıtır bacon 8, Turşu 6, Marul 4, Domates 5, Burger sos 7, Ketçap 4, Mayonez 4, Jalapeno 5, Mantar 6, Çiğ soğan 3, Haşlanmış yumurta 2, Soğan halkası 7, Füme et 8',
    'Cheddar+Karamelize soğan 4, Kıtır bacon+Cheddar 3, Mantar+Karamelize soğan 2, Turşu+Burger sos 2, Jalapeno+Cheddar 2, Haşlanmış yumurta+Burger sos -2'],
  ['Pizza', 'Pizza hamuru, Domates sosu, Mozzarella', 'Sucuk 8, Pepperoni 9, Mantar 7, Zeytin 5, Mısır 4, Yeşil biber 4, Fesleğen 7, Ananas 2, Ton balığı 3, Közlenmiş biber 6, Parmesan 8, Ançüez 2, Roka 5, Kuru domates 6, Sosis 5',
    'Pepperoni+Mantar 3, Roka+Parmesan 3, Kuru domates+Fesleğen 3, Sucuk+Mısır 2, Ananas+Ançüez -4, Ton balığı+Ananas -3'],
  ['Tost', 'Tost ekmeği, Kaşar', 'Sucuk 10, Tereyağı 8, Domates 6, Salam 6, Sosis 5, Beyaz peynir 5, Kekik 4, Ketçap 4, Mayonez 3, Turşu 5, Yeşil biber 4, Zeytin ezmesi 5, Patates kızartması 3, Pastırma 8, Ayran 7',
    'Sucuk+Ayran 3, Tereyağı+Pastırma 2, Beyaz peynir+Kekik 2, Domates+Yeşil biber 2, Patates kızartması+Mayonez 1, Sucuk+Pastırma -1'],
  ['Kumpir', 'Közlenmiş patates', 'Tereyağı 9, Kaşar 10, Mısır 7, Rus salatası 7, Sosis 6, Turşu 5, Zeytin 4, Kısır 5, Ketçap 3, Mayonez 4, Bezelye 3, Mantar 4, Acı sos 3, Havuç tarator 5, Kırmızı lahana 4',
    'Tereyağı+Kaşar 4, Rus salatası+Turşu 2, Mısır+Sosis 2, Kısır+Acı sos 2, Kısır+Mayonez -1'],
  ['Döner dürüm', 'Et döner, Lavaş', 'Domates 6, Soğan 6, Maydanoz 5, Turşu 6, Patates kızartması 7, Sumak 5, Ayran 9, Yoğurt 4, Acı sos 6, Mayonez 4, Ketçap 3, Marul 4, Közlenmiş biber 7, Şalgam 7, Tereyağlı sos 8',
    'Soğan+Sumak 3, Soğan+Maydanoz 2, Tereyağlı sos+Közlenmiş biber 3, Patates kızartması+Ketçap 2, Ayran+Şalgam -2'],
  ['Lahmacun', 'Lahmacun hamuru, Kıymalı harç', 'Maydanoz 8, Limon 9, Soğan 6, Sumak 6, Domates 5, Marul 4, Roka 5, Turp 4, Nar ekşisi 6, Ayran 8, Şalgam 8, Acı biber 5, Közlenmiş patlıcan 6, Ketçap 1, Mayonez 1',
    'Maydanoz+Limon 3, Soğan+Sumak 3, Nar ekşisi+Roka 2, Acı biber+Ayran 2, Közlenmiş patlıcan+Şalgam 2, Ketçap+Mayonez -3'],
  ['Hot dog', 'Sosis, Sandviç ekmeği', 'Hardal 8, Ketçap 7, Karamelize soğan 8, Turşu 6, Cheddar sos 9, Kıtır soğan 7, Jalapeno 5, Mısır 3, Mayonez 4, Lahana salatası 5, Bacon 8, Domates 3, Barbekü sos 6, Patates cipsi 5, Acı sos 4',
    'Ketçap+Hardal 3, Cheddar sos+Jalapeno 3, Bacon+Barbekü sos 3, Kıtır soğan+Barbekü sos 2, Turşu+Hardal 2, Mısır+Barbekü sos -1'],
  ['Makarna', 'Spagetti', 'Domates sosu 8, Kremalı sos 8, Pesto 7, Parmesan 10, Kıyma 8, Tavuk 6, Mantar 6, Fesleğen 6, Sarımsak 6, Zeytinyağı 5, Pul biber 4, Ketçap 1, Yoğurt 4, Karides 7, Zeytin 4',
    'Domates sosu+Fesleğen 3, Kremalı sos+Mantar 3, Kıyma+Domates sosu 3, Pesto+Parmesan 3, Sarımsak+Zeytinyağı 2, Yoğurt+Pul biber 2, Ketçap+Kremalı sos -3'],
  ['Omlet', 'Yumurta', 'Tereyağı 9, Kaşar 9, Beyaz peynir 7, Mantar 6, Sucuk 8, Domates 5, Yeşil biber 5, Soğan 4, Maydanoz 4, Dereotu 5, Pastırma 8, Patates 6, Ispanak 5, Karabiber 3, Taze ekmek 7',
    'Kaşar+Mantar 3, Beyaz peynir+Dereotu 3, Tereyağı+Taze ekmek 2, Domates+Yeşil biber 2, Pastırma+Kaşar 2, Sucuk+Pastırma -1'],
  ['Menemen', 'Yumurta, Domates, Sivri biber', 'Tereyağı 9, Zeytinyağı 6, Soğan 5, Kaşar 8, Beyaz peynir 7, Sucuk 8, Pul biber 6, Kekik 4, Maydanoz 4, Mantar 4, Ketçap 1, Taze ekmek 9, Pastırma 7, Çay 7, Karabiber 3',
    'Tereyağı+Pul biber 3, Taze ekmek+Çay 3, Sucuk+Kaşar 3, Beyaz peynir+Maydanoz 2, Tereyağı+Zeytinyağı -1, Ketçap+Beyaz peynir -2'],
  ['Kahvaltı tabağı', 'Ekmek, Çay', 'Beyaz peynir 8, Kaşar 7, Siyah zeytin 7, Yeşil zeytin 6, Domates 7, Salatalık 6, Bal 7, Kaymak 9, Tereyağı 6, Haşlanmış yumurta 6, Sucuk 8, Simit 8, Reçel 5, Tahin pekmez 6, Nutella 5',
    'Bal+Kaymak 4, Domates+Salatalık 2, Beyaz peynir+Siyah zeytin 2, Simit+Beyaz peynir 2, Tereyağı+Reçel 1, Sucuk+Nutella -2'],
  ['Waffle', 'Waffle hamuru', 'Nutella 10, Muz 8, Çilek 8, Beyaz çikolata 7, Fındık 6, Antep fıstığı 7, Lotus 7, Karamel sos 6, Hindistan cevizi 4, Kivi 5, Dondurma 7, Krem şanti 6, Oreo 6, Renkli şeker 3, Bal 4',
    'Nutella+Muz 3, Nutella+Çilek 3, Lotus+Karamel sos 3, Beyaz çikolata+Antep fıstığı 3, Oreo+Dondurma 2, Kivi+Karamel sos -1'],
  ['Krep', 'Krep hamuru', 'Nutella 10, Muz 8, Çilek 8, Bal 6, Ceviz 6, Kaşar 7, Kaymak 7, Reçel 5, Beyaz çikolata 6, Tarçın 4, Krem şanti 5, Pudra şekeri 4, Limon 3, Fındık 6, Hindistan cevizi 3',
    'Nutella+Muz 3, Bal+Ceviz 3, Bal+Kaymak 3, Limon+Pudra şekeri 2, Kaşar+Nutella -3'],
  ['Dondurma kupası', 'Kup, Sade dondurma', 'Vanilya 7, Çikolata 9, Çilek 7, Fıstık 8, Limon 6, Karamel 7, Kakao sos 6, Krem şanti 6, Fındık 5, Oreo 6, Muz 5, Vişne 5, Renkli şeker 3, Bal 3, Mısır gevreği 2',
    'Vanilya+Karamel 3, Çikolata+Fındık 3, Çilek+Krem şanti 2, Muz+Kakao sos 2, Vişne+Çikolata 2, Limon+Çikolata -2'],
  ['Milkshake', 'Süt, Vanilyalı dondurma', 'Çikolata 9, Çilek 8, Muz 7, Oreo 9, Karamel 7, Fıstık ezmesi 6, Lotus 8, Krem şanti 7, Kahve 5, Bal 4, Tarçın 3, Nane 3, Yulaf 2, Çikolata sosu 6, Frambuaz 6',
    'Oreo+Krem şanti 3, Muz+Fıstık ezmesi 3, Çilek+Muz 2, Kahve+Karamel 2, Çikolata+Frambuaz 2, Nane+Çilek -1'],
  ['Pankek', 'Pankek hamuru', 'Akçaağaç şurubu 9, Tereyağı 7, Bal 6, Nutella 8, Yaban mersini 7, Çilek 7, Muz 7, Krem şanti 5, Bacon 4, Fıstık ezmesi 6, Ceviz 5, Pudra şekeri 4, Tarçın 4, Limon 3, Ketçap 1',
    'Akçaağaç şurubu+Tereyağı 3, Bacon+Akçaağaç şurubu 3, Muz+Fıstık ezmesi 2, Yaban mersini+Limon 2, Ketçap+Nutella -3'],
  ['Kulüp sandviç', 'Tost ekmeği, Tavuk göğsü', 'Hindi füme 7, Bacon 9, Cheddar 8, Marul 6, Domates 6, Mayonez 7, Haşlanmış yumurta 5, Avokado 7, Hardal 5, Turşu 5, Ketçap 2, Ton balığı 3, Kırmızı soğan 3, Patates kızartması 7, Karamelize soğan 6',
    'Bacon+Marul 2, Bacon+Avokado 3, Mayonez+Hardal 2, Domates+Marul 2, Ton balığı+Hindi füme -2'],
  ['Taco', 'Mısır tortilla', 'Kıyma 9, Tavuk 7, Cheddar 7, Guacamole 9, Salsa 8, Ekşi krema 7, Marul 4, Domates 5, Kırmızı soğan 4, Jalapeno 6, Kişniş 5, Lime 6, Siyah fasulye 5, Mısır 4, Ananas 3',
    'Guacamole+Lime 3, Salsa+Kişniş 2, Jalapeno+Ekşi krema 2, Kıyma+Cheddar 2, Kıyma+Tavuk -2'],
  ['Burrito', 'Lavaş, Pilav', 'Tavuk 8, Et 9, Siyah fasulye 7, Cheddar 7, Guacamole 8, Salsa 7, Ekşi krema 7, Mısır 5, Marul 4, Jalapeno 5, Közlenmiş biber 6, Kişniş 4, Patates 3, Acı sos 5, Kırmızı soğan 4',
    'Siyah fasulye+Mısır 3, Guacamole+Ekşi krema 2, Et+Salsa 2, Tavuk+Közlenmiş biber 2, Et+Tavuk -2'],
  ['Nachos', 'Mısır cipsi', 'Cheddar sos 10, Jalapeno 7, Guacamole 8, Salsa 7, Ekşi krema 6, Kıyma 7, Siyah fasulye 5, Mısır 4, Domates 4, Zeytin 4, Kırmızı soğan 3, Kişniş 3, Ketçap 1, Mayonez 1, Bacon 6',
    'Cheddar sos+Jalapeno 3, Guacamole+Ekşi krema 2, Kıyma+Cheddar sos 2, Ketçap+Mayonez -3'],
  ['Sushi', 'Sushi pirinci, Nori', 'Somon 10, Ton balığı 8, Avokado 8, Salatalık 5, Krem peynir 7, Karides tempura 9, Yengeç 7, Susam 5, Soya sosu 8, Wasabi 6, Zencefil turşusu 5, Mayonez 3, Ketçap 1, Somon havyarı 6, Mango 4',
    'Somon+Avokado 3, Somon+Krem peynir 3, Soya sosu+Wasabi 2, Karides tempura+Mayonez 2, Ketçap+Soya sosu -3'],
  ['Ramen', 'Erişte, Tavuk suyu', 'Haşlanmış yumurta 9, Dana dilim 8, Tavuk 7, Yeşil soğan 6, Mantar 7, Mısır 4, Soya sosu 7, Susam yağı 5, Acı biber yağı 7, Nori 5, Sarımsak 6, Zencefil 4, Ispanak 4, Karides 6, Ketçap 1',
    'Haşlanmış yumurta+Soya sosu 3, Susam yağı+Sarımsak 2, Acı biber yağı+Yeşil soğan 2, Mantar+Nori 2, Dana dilim+Tavuk -1, Ketçap+Soya sosu -3'],
  ['Pide', 'Pide hamuru', 'Kaşar 9, Kıyma 9, Kuşbaşı 8, Sucuk 7, Yumurta 7, Tereyağı 8, Pastırma 7, Beyaz peynir 5, Domates 4, Yeşil biber 4, Soğan 3, Maydanoz 3, Mantar 4, Ispanak 4, Ketçap 1',
    'Kaşar+Sucuk 3, Kıyma+Tereyağı 2, Kaşar+Yumurta 2, Pastırma+Kaşar 2, Ispanak+Beyaz peynir 2, Ketçap+Tereyağı -2'],
  ['Gözleme', 'Yufka', 'Beyaz peynir 8, Patates 8, Ispanak 8, Kıyma 8, Kaşar 7, Maydanoz 5, Tereyağı 8, Soğan 4, Pul biber 5, Dereotu 5, Mantar 4, Sucuk 5, Nane 3, Ayran 7, Çay 4',
    'Ispanak+Beyaz peynir 3, Patates+Pul biber 2, Beyaz peynir+Maydanoz 2, Kıyma+Soğan 2, Ayran+Kıyma 2, Çay+Ayran -2'],
  ['Mantı', 'Mantı, Yoğurt', 'Sarımsak 10, Tereyağı 9, Pul biber 9, Nane 7, Sumak 6, Domates sosu 7, Maydanoz 3, Kaşar 2, Ceviz 6, Ketçap 1, Mayonez 1, Dereotu 3, Karabiber 4, Acı biber yağı 7, Kızarmış patlıcan 5',
    'Tereyağı+Pul biber 3, Nane+Pul biber 2, Domates sosu+Tereyağı 2, Sarımsak+Sumak 2, Ketçap+Sarımsak -3, Mayonez+Tereyağı -2'],
  ['Mercimek çorbası', 'Kırmızı mercimek, Et suyu', 'Tereyağı 9, Limon 10, Pul biber 8, Nane 7, Kıtır ekmek 8, Soğan 5, Havuç 5, Patates 4, Kimyon 6, Sumak 3, Maydanoz 3, Kaşar 2, Krema 4, Ketçap 1, Sarımsak 5',
    'Tereyağı+Pul biber 3, Limon+Pul biber 2, Nane+Tereyağı 2, Kıtır ekmek+Kaşar 1, Ketçap+Limon -2'],
  ['Kumru', 'Kumru ekmeği, Sucuk', 'Kaşar 10, Domates 7, Salam 7, Sosis 6, Turşu 5, Ketçap 4, Mayonez 4, Yeşil biber 4, Tulum peyniri 7, Hardal 3, Turşu biber 5, Ayran 8, Patates kızartması 5, Tereyağı 6, Acı sos 4',
    'Domates+Kaşar 3, Ayran+Turşu biber 2, Tulum peyniri+Domates 2, Ketçap+Mayonez 2, Salam+Sosis -1'],
  ['Balık ekmek', 'Uskumru, Ekmek', 'Soğan 8, Marul 6, Roka 7, Limon 10, Maydanoz 5, Domates 6, Sumak 6, Pul biber 5, Turşu suyu 8, Mayonez 2, Ketçap 1, Yeşil biber 4, Nar ekşisi 5, Turşu 6, Zeytinyağı 4',
    'Soğan+Sumak 3, Roka+Limon 3, Domates+Yeşil biber 2, Turşu suyu+Pul biber 2, Nar ekşisi+Roka 1, Ketçap+Limon -2'],
  ['Tavuk dürüm', 'Tavuk şiş, Lavaş', 'Közlenmiş biber 7, Domates 6, Marul 5, Soğan 6, Sumak 5, Turşu 6, Patates kızartması 8, Mayonez 6, Sarımsaklı yoğurt 9, Acı sos 6, Kaşar 5, Ketçap 4, Ayran 8, Maydanoz 4, Közlenmiş domates 6',
    'Soğan+Sumak 3, Patates kızartması+Mayonez 2, Acı sos+Sarımsaklı yoğurt 3, Közlenmiş biber+Közlenmiş domates 2, Kaşar+Sarımsaklı yoğurt -1'],
  ['Köfte ekmek', 'Izgara köfte, Ekmek', 'Domates 7, Soğan 8, Maydanoz 6, Sumak 6, Közlenmiş biber 8, Turşu 6, Piyaz 9, Ayran 9, Acı sos 5, Ketçap 3, Mayonez 2, Kaşar 5, Patates kızartması 6, Marul 4, Közlenmiş domates 7',
    'Soğan+Sumak 3, Soğan+Maydanoz 2, Piyaz+Ayran 2, Közlenmiş biber+Közlenmiş domates 2, Patates kızartması+Ketçap 2, Piyaz+Mayonez -2'],
  ['Patates kızartması', 'Patates, Tuz', 'Ketçap 7, Mayonez 7, Cheddar sos 10, Bacon 8, Barbekü sos 6, Sarımsaklı sos 7, Parmesan 6, Kekik 4, Acı sos 5, Trüf yağı 7, Kıyma 6, Jalapeno 5, Ranch sos 6, Pul biber 4, Çıtır soğan 6',
    'Cheddar sos+Bacon 3, Parmesan+Trüf yağı 3, Ketçap+Mayonez 2, Jalapeno+Cheddar sos 2, Barbekü sos+Ranch sos -1'],
  ['Meyve salatası', 'Elma, Portakal', 'Çilek 8, Muz 7, Kivi 7, Üzüm 6, Ananas 7, Kavun 6, Karpuz 6, Yaban mersini 7, Nar 6, Bal 5, Nane 5, Yoğurt 5, Krem şanti 5, Mango 8, Limon 3',
    'Çilek+Muz 2, Yoğurt+Bal 3, Kavun+Nane 2, Karpuz+Nane 2, Mango+Ananas 2, Kivi+Krem şanti -1'],
  ['Smoothie', 'Süt, Buz', 'Muz 9, Çilek 8, Yaban mersini 8, Mango 9, Ananas 7, Yoğurt 7, Bal 6, Yulaf 5, Fıstık ezmesi 6, Ispanak 4, Kivi 6, Hindistan cevizi 6, Zencefil 3, Avokado 4, Şeftali 7',
    'Muz+Çilek 3, Mango+Ananas 3, Muz+Fıstık ezmesi 2, Yoğurt+Bal 2, Ispanak+Muz 1, Zencefil+Fıstık ezmesi -2'],
  ['Sıcak çikolata', 'Süt, Bitter çikolata, Kakao', 'Marshmallow 10, Krem şanti 9, Tarçın 6, Fındık 6, Karamel 8, Nane 4, Vanilya 6, Portakal kabuğu 5, Bisküvi 6, Acı biber 2, Deniz tuzu 3, Oreo 7, Lotus 7, Kahve 5, Hindistan cevizi 4',
    'Marshmallow+Krem şanti 2, Karamel+Deniz tuzu 4, Portakal kabuğu+Tarçın 2, Karamel+Lotus 2, Fındık+Kahve 2, Nane+Karamel -1'],
  ['Pilav üstü', 'Pilav', 'Nohut 8, Tavuk 9, Tereyağı 7, Turşu 7, Karabiber 4, Ayran 7, Kavurma 8, Kuru fasulye 9, Döner 8, Közlenmiş biber 4, Cacık 6, Çoban salata 5, Ketçap 1, Yoğurt 5, Pul biber 3',
    'Kuru fasulye+Turşu 3, Nohut+Tavuk 3, Tavuk+Ayran 2, Kavurma+Cacık 2, Döner+Közlenmiş biber 2, Ketçap+Tereyağı -2'],
  ['Çiğ köfte dürüm', 'Çiğ köfte, Lavaş', 'Marul 8, Nar ekşisi 10, Limon 8, Maydanoz 7, Roka 6, Turşu 6, Yeşil soğan 6, Nane 6, Acı sos 7, Domates 4, Ayran 8, Şalgam 7, Mayonez 2, Mısır cipsi 5, Salatalık 5',
    'Marul+Nar ekşisi 3, Limon+Maydanoz 2, Acı sos+Ayran 3, Mısır cipsi+Nar ekşisi 2, Mayonez+Nar ekşisi -2, Ayran+Şalgam -2'],
  ['Tantuni', 'Dana tantuni, Lavaş', 'Domates 8, Soğan 7, Maydanoz 7, Sumak 7, Limon 8, Pul biber 6, Turşu 6, Ayran 8, Şalgam 9, Acı biber 7, Kaşar 4, Mayonez 2, Yoğurt 6, Tereyağlı sos 7, Közlenmiş biber 6',
    'Soğan+Sumak 3, Domates+Maydanoz 2, Yoğurt+Tereyağlı sos 3, Acı biber+Şalgam 2, Ayran+Şalgam -2, Kaşar+Sumak -1'],
  ['Adana dürüm', 'Adana kebap, Lavaş', 'Közlenmiş domates 8, Közlenmiş biber 8, Soğan 7, Sumak 7, Maydanoz 6, Nar ekşisi 5, İsot 6, Limon 5, Ayran 8, Şalgam 9, Acılı ezme 8, Kaşar 2, Ketçap 1, Turşu 5, Roka 5',
    'Soğan+Sumak 3, Közlenmiş domates+Közlenmiş biber 3, Nar ekşisi+Roka 2, Acılı ezme+Ayran 2, Ayran+Şalgam -2, Ketçap+Acılı ezme -2'],
  ['Doğum günü pastası', 'Pandispanya, Mumlar', 'Çikolata 9, Çilek 8, Krem şanti 8, Muz 6, Fındık 5, Vişne 6, Karamel 6, Frambuaz 6, Hindistan cevizi 3, Kestane 5, Bisküvi 5, Ganaj 8, Şeker hamuru 3, Renkli şeker 3, Maytap 4',
    'Çikolata+Ganaj 2, Çilek+Krem şanti 3, Vişne+Çikolata 3, Muz+Karamel 2, Frambuaz+Çikolata 2, Kestane+Çilek -1'],
  ['Patlamış mısır', 'Mısır', 'Tereyağı 10, Tuz 8, Karamel 9, Cheddar tozu 8, Çikolata 7, Fıstık 5, Tarçın 4, Bal 5, Pul biber 4, Beyaz çikolata 5, Kekik 3, Ketçap 1, Fındık 5, Pudra şekeri 5, Parmesan 6',
    'Tereyağı+Tuz 3, Karamel+Tuz 3, Karamel+Fıstık 2, Bal+Tarçın 2, Parmesan+Kekik 2, Ketçap+Karamel -2'],
  ['Yeşil salata', 'Marul', 'Roka 7, Domates 7, Salatalık 6, Zeytinyağı 8, Limon 7, Nar ekşisi 7, Beyaz peynir 7, Ceviz 6, Nar 5, Mısır 4, Havuç 4, Zeytin 5, Ton balığı 6, Mayonez 2, Avokado 6',
    'Zeytinyağı+Limon 3, Roka+Nar ekşisi 2, Beyaz peynir+Ceviz 2, Domates+Salatalık 2, Mayonez+Nar ekşisi -2'],
  ['Sezar salata', 'Marul, Sezar sos', 'Izgara tavuk 10, Parmesan 9, Kruton 9, Bacon 7, Haşlanmış yumurta 6, Ançüez 4, Domates 5, Zeytin 3, Mısır 4, Avokado 6, Limon 5, Ketçap 1, Kaşar 2, Izgara karides 7, Kuru domates 5',
    'Kruton+Parmesan 3, Izgara tavuk+Bacon 2, Avokado+Limon 2, Izgara karides+Limon 2, Ketçap+Parmesan -3'],
  ['Simit tabağı', 'Simit', 'Beyaz peynir 9, Kaşar 7, Domates 7, Salatalık 5, Zeytin 6, Kaymak 7, Bal 6, Nutella 6, Tereyağı 6, Haşlanmış yumurta 5, Çay 10, Tahin 5, Pekmez 5, Reçel 4, Krem peynir 6',
    'Beyaz peynir+Çay 3, Beyaz peynir+Domates 2, Kaymak+Bal 3, Tahin+Pekmez 3, Nutella+Beyaz peynir -2'],
  ['Kokoreç', 'Kokoreç, Ekmek', 'Kekik 9, Pul biber 9, Domates 7, Turşu 6, Soğan 5, Maydanoz 4, Ayran 8, Şalgam 8, Limon 5, Kimyon 8, Sumak 3, Mayonez 1, Kaşar 2, Sivri biber 7, Turşu suyu 6',
    'Kekik+Pul biber 3, Domates+Sivri biber 3, Kimyon+Kekik 2, Turşu+Ayran 2, Ayran+Şalgam -2, Mayonez+Kekik -3'],
].map(([n, tml, ing, cmb]) => {
  const items = ing.split(', ').map(x => { const m = x.match(/^(.+) (-?\d+)$/); return { n: m[1], p: +m[2] }; });
  const idx = name => { const k = items.findIndex(i => i.n === name); if (k < 0) throw new Error('Lezzet Mezatı veri hatası: ' + n + ' / ' + name); return k; };
  const combo = cmb.split(', ').map(x => { const m = x.match(/^(.+)\+(.+) (-?\d+)$/); return [idx(m[1]), idx(m[2]), +m[3]]; }).filter(c => c[2]);
  return { n, base: tml.split(', '), ing: items, combo };
});

const YM_N = 10, YM_START = 20;
// Puan tablosu: malzeme puanları + elindeki ikililerin bonusu/cezası. Eksiye düşmez.
function ymScore(d, fs) {
  const base = fs.reduce((t, f) => t + d.ing[f].p, 0);
  const hits = d.combo.filter(([a, b]) => fs.includes(a) && fs.includes(b));
  return { base, hits, total: Math.max(0, base + hits.reduce((t, c) => t + c[2], 0)) };
}
const ymPts = (s, u) => ymScore(YEMEKLER[s.dish], s.pl[u].c.map(c => c.f)).total;
function ymWinner(s) {
  const [a, b] = s.P, pa = ymPts(s, a), pb = ymPts(s, b);
  if (pa !== pb) return pa > pb ? a : b;
  if (s.pl[a].m !== s.pl[b].m) return s.pl[a].m > s.pl[b].m ? a : b; // puan eşitse kalan parası fazla olan
  return 'tie';
}

Duel.yemek = {
  init(players) {
    const dish = Math.floor(Math.random() * YEMEKLER.length);
    const s = { dish, deck: Soc.shuffle([...YEMEKLER[dish].ing.keys()]).slice(0, YM_N), N: YM_N, cap: YM_N / 2, i: 0, s0: Math.random() < 0.5 ? 0 : 1,
      P: players, turn: null, bid: 0, lead: null, pl: { [players[0]]: { m: YM_START, c: [] }, [players[1]]: { m: YM_START, c: [] } },
      log: [], over: null, why: '' };
    return auSettle(s, ymWinner);
  },
  // ctx.local: aynı tahtada iki kişi (ctx.bot ise üstteki oyuncu bot). Çevrimiçide tuşlar sadece sırası gelenin cihazında.
  mount(ctx) {
    const { root, room, me, opp, names, local } = ctx;
    let S = null, ended = false, shownI = -1, spinT = 0, spinning = false, finT = 0, botT = 0, botFor = '', botMax = 1;
    const D = () => YEMEKLER[S.state.dish];
    const nm = u => local ? Soc.esc(names[u]) : u === me ? 'Sen' : '@' + Soc.esc(names[u] || 'rakip');
    const isBot = u => local && ctx.bot && u === opp;
    root.innerHTML = `
      <div class="dz au ym${local ? ' loc' : ''}">
        <div class="a-p au-opp" id="op"></div>
        <div class="au-mid">
          <div class="cardwrap"><div class="card blur" id="card">
            <div class="ct"><span id="cno"></span><span class="nat" id="cnat"></span></div>
            <div class="cn"><div class="gn" id="cg"></div><div class="s" id="cs"></div></div>
            <div class="cf" id="cfoot"></div>
          </div></div>
          <p class="ym-base" id="base"></p>
          <p class="a-info" id="info"></p>
        </div>
        <div class="a-p au-me" id="mp"></div>
      </div>`;
    const q = s => root.querySelector(s), card = q('#card');
    const guard = local ? { seen() {}, stop() {} } : stallGuard(ctx, q('.dz'), () => !!(S && !S.state.over && S.state.turn === opp));
    function setCard(f) {
      const t = D().ing[f].n, cs = q('#cs');
      q('#cg').textContent = D().n + ' için';
      cs.textContent = t;
      const w = card.clientWidth || 300, len = Math.max(...t.split(' ').map(x => x.length), 4);
      cs.style.whiteSpace = 'normal';
      cs.style.fontSize = Math.min(w * 0.17, (w * 0.86) / (len * 0.68)) + 'px';
    }
    // Yeni malzeme: 0,8 sn bulanık malzemeler döner, sonra gerçeği açılır; bu sırada tuşlar kapalı
    function spin(st) {
      clearTimeout(spinT); spinning = true;
      card.classList.add('blur'); card.classList.remove('pop');
      q('#cno').textContent = '№ ' + String(st.i + 1).padStart(2, '0');
      q('#cnat').textContent = st.i + 1 + ' / ' + st.N;
      q('#cfoot').textContent = 'Hangi malzeme?';
      const until = Date.now() + 800;
      (function t() {
        if (ended) return;
        if (Date.now() >= until) { reveal(); return; }
        setCard(Soc.shuffle(S.state.deck)[0]);
        spinT = setTimeout(t, 90 + Math.random() * 80);
      })();
    }
    function reveal() {
      spinning = false;
      const st = S.state;
      if (st.i < st.N) { setCard(st.deck[st.i]); card.classList.remove('blur'); void card.offsetWidth; card.classList.add('pop'); q('#cfoot').textContent = 'Açık artırma'; }
      render();
    }
    const act = (kind, inc) => room.tx(d => {
      const s = clone(d.state), who = local ? s.turn : me, other = s.P.find(u => u !== who);
      if (s.over || !who || s.turn !== who) return null;               // sıra sende değilse sunucu da kabul etmez
      if (kind === 'open') { if (s.bid) return null; s.bid = 1; s.lead = who; s.turn = other; }
      else if (kind === 'raise') { if (!s.bid || s.pl[who].m < s.bid + inc) return null; s.bid += inc; s.lead = who; s.turn = other; }
      else if (kind === 'pass') { if (!s.bid) return null; auGive(s, s.lead, s.bid, false); auSettle(s, ymWinner); }
      return { state: s };
    }).then(p => { if (!p && !ended) render(); }).catch(() => { if (!ended) render(); });
    // Bot malzemenin puanını bilir ama hep aynı oynamasın diye biraz şaşar; combo'ları hesaba katmaz.
    function botMove(st) {
      const key = st.i + ':' + st.bid;
      if (botFor === key) return;
      botFor = key; clearTimeout(botT);
      if (!st.bid) {
        const m = st.pl[opp].m, need = Math.max(1, st.cap - st.pl[opp].c.length), v = D().ing[st.deck[st.i]].p;
        botMax = Math.max(1, Math.min(m, Math.round(m / need * (v / 6) * 1.3 + (Math.random() * 2 - 1))));
      }
      botT = setTimeout(() => {
        if (ended) return;
        const s = S.state;
        if (!s.bid) act('open');
        else if (s.bid + 1 <= botMax && s.pl[opp].m >= s.bid + 1) act('raise', botMax - s.bid >= 4 && Math.random() < 0.4 && s.pl[opp].m >= s.bid + 2 ? 2 : 1);
        else act('pass');
      }, 700 + Math.random() * 900);
    }
    const chips = c => c.length ? c.map(x => `<span>${Soc.esc(D().ing[x.f].n)}</span>`).join('') : '<em>Henüz malzeme yok</em>';
    function panel(el, u, top) {
      const st = S.state, p = st.pl[u], turn = st.turn === u && !st.over;
      el.className = 'a-p ' + (top ? 'au-opp' : 'au-me') + (turn ? ' turn' : st.over ? '' : ' wait');
      el.innerHTML = `
        <div class="tags">${st.lead === u && st.bid ? '<i class="hi">Önde</i>' : ''}${turn ? `<i class="go">${(local && !isBot(u)) || u === me ? 'Sıra sende' : 'Sırası'}</i>` : ''}</div>
        <div class="nm">${local ? '' : avx(u, names[u])}${nm(u)}</div>
        <div class="au-row"><div class="mo">${p.m}<small>₺</small></div><div class="kc">${p.c.length} / ${st.cap} malzeme</div></div>
        <div class="cs">${chips(p.c)}</div><div class="pb"></div>`;
      if (!local && window.FE) FE.paint(el);
      const pb = el.querySelector('.pb');
      if (turn && !spinning && !isBot(u) && (local || u === me)) {
        // basınca tüm tuşlar hemen kilitlenir (yanıt gelene kadar çift basış olmasın)
        const add = (txt, cls, fn, dis) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.disabled = !!dis; b.onclick = () => { pb.querySelectorAll('button').forEach(x => x.disabled = true); fn(); }; pb.append(b); };
        if (!st.bid) add('1 ₺\'den aç', 'big', () => act('open'));
        else { [1, 2, 5].forEach(inc => add('+' + inc, 'rb', () => act('raise', inc), p.m < st.bid + inc)); add('Pas', 'rb pas', () => act('pass')); }
      } else if (!st.over && (local ? turn : u === me)) {
        pb.innerHTML = `<p class="pb-wait">${spinning ? 'Malzeme açılıyor…' : isBot(u) ? 'Bot düşünüyor…' : nm(opp) + ' düşünüyor…'}</p>`;
      }
    }
    function render() {
      const st = S.state;
      setHTML(q('#base'), 'Hazır olanlar: ' + D().base.map(x => `<b>${Soc.esc(x)}</b>`).join(''));
      panel(q('#op'), opp, true); panel(q('#mp'), me, false);
      if (isBot(st.turn) && !spinning && !st.over) botMove(st);
      const who = u => local ? nm(u) : u === me ? 'sana' : nm(u);
      const last = st.log[st.log.length - 1];
      const lastTxt = last ? '<b>' + Soc.esc(D().ing[last.f].n) + '</b> → ' + who(last.w) + ' · ' + last.p + ' ₺' + (last.x ? ' (kendiliğinden)' : '') : '';
      q('#info').innerHTML = '<b>' + Soc.esc(D().n) + '</b> · ' + (spinning ? (lastTxt || 'İlk malzeme açılıyor…')
        : st.over ? 'Açık artırma bitti'
        : (st.bid ? 'Teklif <b>' + st.bid + ' ₺</b> · ' + nm(st.lead) + ' önde' : nm(st.turn) + ' 1 ₺\'den açar')
          + (lastTxt ? '<br><small>Son: ' + lastTxt + '</small>' : ''));
    }
    // Sonuç: her oyuncunun malzemeleri puanlarıyla, tutan ikililer ve toplam
    function sheet(u) {
      const st = S.state, d = D(), fs = st.pl[u].c.map(c => c.f), sc = ymScore(d, fs);
      const rows = st.pl[u].c.slice().sort((x, y) => d.ing[y.f].p - d.ing[x.f].p)
        .map(c => `<div><span>${Soc.esc(d.ing[c.f].n)}</span><b>${d.ing[c.f].p}</b><i>${c.p} ₺</i></div>`).join('') || '<em class="sub">Malzeme yok</em>';
      const hits = sc.hits.map(([a, b, v]) => `<div class="ym-c ${v < 0 ? 'bad' : ''}"><span>${Soc.esc(d.ing[a].n)} + ${Soc.esc(d.ing[b].n)}</span><b>${v > 0 ? '+' : ''}${v}</b><i></i></div>`).join('');
      return `<div class="ym-s"><p class="ym-sh"><span>${nm(u)}</span><b>${sc.total}</b></p><div class="lst">${rows}${hits}</div></div>`;
    }
    function finish() {
      if (ended) return; ended = true; guard.stop(); clearTimeout(spinT); clearTimeout(botT);
      const st = S.state, o = overOf(st, me), pm = ymPts(st, me), po = ymPts(st, opp);
      const unit = D().n + ' lezzet puanı';
      const money = pm === po && !o.tie; // puanlar eşitse kazananı kalan para belirler: söylenmezse sonuç yanlış sanılıyor
      if (local) {
        const w = st.over === 'tie' ? 'Berabere' : nm(st.over) + ' kazandı';
        if (window.FE && FE.user() && !ctx.bot) FE.logScore('yemek', pm, { mode: 'duel', win: o.win });
        root.innerHTML = `<div class="geo-card wide rm-res"><p class="geo-k">${Soc.esc(D().n)}${o.why ? ' · ' + Soc.esc(o.why) : ''}</p>
          <p class="geo-big">${w}</p><p class="geo-sub">${money ? 'Puanlar eşit. ' + nm(st.over) + ' daha çok para biriktirdi.' : ''}</p>
          <div class="a-btns"><button class="big" id="again">Tekrar oyna</button><button class="big ghost" id="home">Başka oyun seç</button></div></div>`;
        q('#again').onclick = ctx.again; q('#home').onclick = () => Home.show('diger');
      } else {
        if (S.status !== 'over') room.update({ status: 'over' }).catch(() => {});
        duelResult(ctx, { myScore: pm, oppScore: po, win: o.win, tie: o.tie, why: o.why, unit, game: 'yemek' });
      }
      root.querySelector('.rm-res .a-btns')?.insertAdjacentHTML('afterend', `<div class="au-squads">${sheet(me)}${sheet(opp)}</div>`);
    }
    return {
      onState(d) {
        if (ended) return;
        S = d; guard.seen();
        const st = d.state;
        if (st.over) { clearTimeout(finT); finT = setTimeout(finish, spinning ? 1300 : 700); render(); return; }
        if (st.i !== shownI) { shownI = st.i; spin(st); }
        render();
      },
      leave() { const p = !ended && !local && S && !S.state.over ? leaveRoom(ctx) : null; ended = true; guard.stop(); clearTimeout(spinT); clearTimeout(botT); return p; },
      stop() { ended = true; guard.stop(); clearTimeout(spinT); clearTimeout(finT); clearTimeout(botT); },
    };
  },
};

// Tahtada: kurulum ekranı, sonra aynı ekranda iki kişi (ya da bota karşı). Oda yerine bellekteki sahte oda kullanılır.
const Yemek = {
  mount(root) {
    let cfg = Object.assign({ names: ['', ''], bot: false }, Store.get('ymcfg', {}));
    const save = () => Store.set('ymcfg', cfg);
    let g = null;
    const nm = i => (cfg.bot && i === 1) ? 'Bot' : ((cfg.names[i] || '').trim() || ('Oyuncu ' + (i + 1)));
    let stopS = null;
    function setup() {
      if (g) { g.stop(); g = null; }
      stopS = Start.mount(root, {
        icon: 'food', no: '17', title: 'Lezzet Mezatı', line: 'Yemeğin temeli hazır. 20 ₺ ile üstüne en iyi malzemeleri kap.', list: 'diger',
        modes: ['two', 'bot', 'online'], invite: 'yemek',
        rules: ['Ortaya bir yemek çıkar. <b>Temeli ikinizde de hazırdır</b> (hot dog\'da sosis ve ekmek gibi), mezata çıkmaz.', 'Üstüne eklenecek ' + YM_N + ' malzeme sırayla açık artırmaya girer. Herkesin <b>' + YM_START + ' ₺</b>\'si var, en fazla <b>' + YM_N / 2 + ' malzeme</b> alır.', 'Sırası gelen <b>1 ₺\'den açar</b>, diğeri artırır ya da pas der.', 'Her malzemenin gizli lezzet puanı var. Yakışan ikililer bonus, yakışmayanlar ceza getirir. Puanlar sonda açılır.'],
        go: ({ mode, names }) => { cfg.bot = mode === 'bot'; cfg.names = [names[0], names[1] || '']; save(); play(); },
      });
    }
    function play() {
      if (g) g.stop();
      root.innerHTML = `<section class="rm"><div class="top"><button class="back">← Geri</button><span class="crumb">Lezzet Mezatı</span><span></span></div><div class="rm-game" id="rg"></div></section>`;
      $('.back', root).onclick = async () => { if (await Start.ask('Oyundan çıkılsın mı?', 'Malzemeler ve paralar silinir.', 'Çık')) setup(); };
      let doc = { state: Duel.yemek.init(['a', 'b']) };
      const room = {
        tx: fn => Promise.resolve().then(() => { const p = fn(doc); if (p) { doc = Object.assign({}, doc, p); setTimeout(() => g && g.onState(doc)); } return p; }),
        update: () => Promise.resolve(),
      };
      // a = alttaki 1. oyuncu (hesap sahibi), b = üstteki 2. oyuncu ya da bot
      g = Duel.yemek.mount({ root: $('#rg', root), room, me: 'a', opp: 'b', players: ['a', 'b'], names: { a: nm(0), b: nm(1) }, local: true, bot: cfg.bot, again: play });
      g.onState(doc);
    }
    setup();
    return () => { if (g) g.stop(); if (stopS) stopS(); };
  },
};
