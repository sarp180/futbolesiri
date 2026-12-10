// futbolesiri — Lezzet Mezatı: Açık Artırma'nın yemek hali.
// Ortada bir yemek çıkar (ör. Hamburger); o yemeğin 10 malzemesi sırayla açık artırmaya girer. Herkes 20 ₺ ile başlar,
// en fazla 5 malzeme alır. Kazananı yapay zeka değil SABİT PUAN TABLOSU belirler: her malzemenin lezzet puanı (1–10)
// + birbirine yakışan ikililerin bonusu (yakışmayanların cezası). Puanlar oyun sonunda açılır.
// Teklif/pas/dağıtım kuralları Açık Artırma ile birebir aynı (duello.js: auSettle, auGive). Tahtada (2 kişi ya da bot) ve çevrimiçi oynanır.
// Kullanır: duello.js (Duel, auSettle, auGive, clone, stallGuard, leaveRoom, overOf), social.js (Soc, duelResult, avx), index.html ($, Home, esc).

// [yemek, 'malzeme puan, …', 'malzeme+malzeme bonus, …'] — malzeme adlarında virgül ve + olmaz.
const YEMEKLER = [
  ['Hamburger', 'Dana köfte 10, Brioche ekmek 8, Cheddar 8, Karamelize soğan 7, Kıtır bacon 7, Turşu 5, Marul 4, Domates 4, Burger sos 6, Ketçap 3, Mayonez 3, Jalapeno 4, Mantar 5, Çiğ soğan 3, Haşlanmış yumurta 2',
    'Cheddar+Karamelize soğan 4, Kıtır bacon+Cheddar 3, Mantar+Karamelize soğan 2, Turşu+Burger sos 2, Jalapeno+Cheddar 2, Haşlanmış yumurta+Burger sos -2'],
  ['Pizza', 'Mozzarella 10, Domates sosu 9, Sucuk 7, Pepperoni 8, Mantar 6, Zeytin 5, Mısır 3, Yeşil biber 4, Fesleğen 6, Ananas 2, Ton balığı 3, Közlenmiş biber 5, Parmesan 6, Ançüez 2, Roka 5',
    'Mozzarella+Fesleğen 3, Mozzarella+Domates sosu 3, Pepperoni+Mantar 2, Roka+Parmesan 3, Ananas+Ançüez -4, Ton balığı+Ananas -3'],
  ['Tost', 'Kaşar 10, Sucuk 8, Tereyağı 6, Köy ekmeği 7, Domates 4, Salam 5, Sosis 4, Beyaz peynir 5, Kekik 3, Ketçap 3, Mayonez 3, Turşu 3, Yeşil biber 3, Zeytin ezmesi 4, Patates kızartması 2',
    'Kaşar+Sucuk 4, Tereyağı+Köy ekmeği 3, Beyaz peynir+Kekik 2, Domates+Kaşar 2, Patates kızartması+Mayonez 1'],
  ['Kumpir', 'Tereyağı 9, Kaşar 10, Mısır 7, Rus salatası 7, Sosis 6, Turşu 5, Zeytin 4, Kısır 5, Ketçap 3, Mayonez 4, Bezelye 3, Mantar 4, Acı sos 3, Havuç tarator 5, Patates cipsi 2',
    'Tereyağı+Kaşar 4, Rus salatası+Turşu 2, Mısır+Sosis 2, Kısır+Acı sos 2, Patates cipsi+Ketçap -1'],
  ['Döner dürüm', 'Et döner 10, Tavuk döner 7, Lavaş 8, Domates 5, Soğan 5, Maydanoz 5, Turşu 5, Patates kızartması 5, Sumak 4, Ayran 6, Yoğurt 4, Acı sos 4, Mayonez 3, Ketçap 2, Marul 3',
    'Soğan+Sumak 3, Soğan+Maydanoz 2, Et döner+Ayran 3, Tavuk döner+Mayonez 2, Et döner+Tavuk döner -2'],
  ['Lahmacun', 'Lahmacun 10, Maydanoz 8, Limon 8, Soğan 6, Sumak 6, Domates 4, Marul 4, Roka 5, Turp 5, Nar ekşisi 6, Ayran 7, Şalgam 7, Acı biber 4, Ketçap 1, Mayonez 1',
    'Maydanoz+Limon 3, Soğan+Sumak 3, Lahmacun+Ayran 2, Lahmacun+Şalgam 3, Ketçap+Mayonez -3, Nar ekşisi+Roka 2'],
  ['Hot dog', 'Sosis 10, Sandviç ekmeği 7, Hardal 7, Ketçap 6, Karamelize soğan 6, Turşu 5, Cheddar sos 7, Kıtır soğan 6, Jalapeno 4, Mısır 3, Mayonez 3, Lahana salatası 5, Bacon 6, Domates 3, Barbekü sos 5',
    'Sosis+Hardal 3, Ketçap+Hardal 2, Cheddar sos+Jalapeno 3, Bacon+Barbekü sos 3, Kıtır soğan+Barbekü sos 2'],
  ['Makarna', 'Spagetti 7, Penne 6, Domates sosu 8, Kremalı sos 8, Pesto 7, Parmesan 9, Kıyma 7, Tavuk 6, Mantar 6, Fesleğen 6, Sarımsak 6, Zeytinyağı 5, Pul biber 4, Ketçap 1, Yoğurt 4',
    'Domates sosu+Fesleğen 3, Kremalı sos+Mantar 3, Kıyma+Domates sosu 3, Pesto+Parmesan 3, Sarımsak+Zeytinyağı 2, Yoğurt+Pul biber 2, Ketçap+Kremalı sos -3'],
  ['Omlet', 'Yumurta 10, Tereyağı 8, Kaşar 8, Beyaz peynir 6, Mantar 6, Sucuk 7, Domates 5, Yeşil biber 5, Soğan 4, Maydanoz 4, Dereotu 5, Pastırma 7, Patates 5, Ispanak 5, Karabiber 3',
    'Yumurta+Tereyağı 3, Kaşar+Mantar 3, Beyaz peynir+Dereotu 3, Domates+Yeşil biber 2, Pastırma+Kaşar 2, Sucuk+Pastırma -1'],
  ['Menemen', 'Yumurta 10, Domates 10, Sivri biber 8, Tereyağı 7, Zeytinyağı 6, Soğan 4, Kaşar 6, Beyaz peynir 6, Sucuk 6, Pul biber 5, Kekik 3, Maydanoz 4, Mantar 3, Ketçap 1, Taze ekmek 7',
    'Domates+Sivri biber 3, Yumurta+Domates 2, Tereyağı+Pul biber 2, Taze ekmek+Tereyağı 2, Tereyağı+Zeytinyağı -1, Ketçap+Domates -2'],
  ['Kahvaltı tabağı', 'Beyaz peynir 8, Kaşar 7, Siyah zeytin 7, Yeşil zeytin 6, Domates 7, Salatalık 6, Bal 7, Kaymak 9, Tereyağı 6, Haşlanmış yumurta 6, Sucuk 7, Simit 8, Reçel 5, Tahin pekmez 6, Nutella 4',
    'Bal+Kaymak 4, Domates+Salatalık 2, Beyaz peynir+Siyah zeytin 2, Simit+Beyaz peynir 2, Tereyağı+Reçel 1, Sucuk+Nutella -2'],
  ['Waffle', 'Nutella 10, Muz 8, Çilek 8, Beyaz çikolata 7, Fındık 6, Antep fıstığı 7, Lotus 7, Karamel sos 6, Hindistan cevizi 4, Kivi 5, Dondurma 7, Krem şanti 6, Oreo 6, Renkli şeker 3, Bal 4',
    'Nutella+Muz 3, Nutella+Çilek 3, Lotus+Karamel sos 3, Beyaz çikolata+Antep fıstığı 3, Oreo+Dondurma 2, Kivi+Karamel sos -1'],
  ['Krep', 'Nutella 10, Muz 8, Çilek 8, Bal 6, Ceviz 6, Kaşar 7, Kaymak 7, Reçel 5, Beyaz çikolata 6, Tarçın 4, Krem şanti 5, Pudra şekeri 4, Limon 3, Fındık 6, Hindistan cevizi 3',
    'Nutella+Muz 3, Bal+Ceviz 3, Bal+Kaymak 3, Limon+Pudra şekeri 2, Kaşar+Nutella -3'],
  ['Dondurma kupası', 'Vanilya 8, Çikolata 9, Çilek 7, Fıstık 8, Limon 6, Karamel 7, Kakao sos 6, Krem şanti 6, Fındık 5, Oreo 6, Muz 5, Vişne 5, Renkli şeker 3, Bal 3, Mısır gevreği 2',
    'Vanilya+Karamel 3, Çikolata+Fındık 3, Çilek+Krem şanti 2, Muz+Kakao sos 2, Limon+Çikolata -2, Vişne+Çikolata 2'],
  ['Milkshake', 'Vanilyalı dondurma 9, Süt 8, Çikolata 8, Çilek 7, Muz 7, Oreo 8, Karamel 6, Fıstık ezmesi 6, Lotus 7, Krem şanti 6, Kahve 5, Bal 4, Tarçın 3, Nane 3, Yulaf 2',
    'Vanilyalı dondurma+Süt 3, Oreo+Vanilyalı dondurma 2, Muz+Fıstık ezmesi 3, Çilek+Muz 2, Kahve+Karamel 2, Nane+Çilek -1'],
  ['Pankek', 'Akçaağaç şurubu 9, Tereyağı 7, Bal 6, Nutella 8, Yaban mersini 7, Çilek 7, Muz 7, Krem şanti 5, Bacon 4, Fıstık ezmesi 6, Ceviz 5, Pudra şekeri 4, Tarçın 4, Limon 3, Ketçap 1',
    'Akçaağaç şurubu+Tereyağı 3, Bacon+Akçaağaç şurubu 3, Muz+Fıstık ezmesi 2, Yaban mersini+Limon 2, Ketçap+Nutella -3'],
  ['Kulüp sandviç', 'Tost ekmeği 6, Tavuk göğsü 8, Hindi füme 7, Bacon 8, Cheddar 7, Marul 5, Domates 5, Mayonez 6, Haşlanmış yumurta 5, Avokado 6, Hardal 4, Turşu 4, Ketçap 2, Ton balığı 4, Kırmızı soğan 3',
    'Bacon+Marul 2, Tavuk göğsü+Avokado 3, Mayonez+Hardal 2, Domates+Marul 2, Ton balığı+Hindi füme -2'],
  ['Taco', 'Kıyma 9, Tavuk 7, Mısır tortilla 7, Cheddar 7, Guacamole 9, Salsa 8, Ekşi krema 7, Marul 4, Domates 5, Kırmızı soğan 4, Jalapeno 6, Kişniş 5, Lime 6, Siyah fasulye 5, Mısır 4',
    'Guacamole+Lime 3, Salsa+Kişniş 2, Jalapeno+Ekşi krema 2, Kıyma+Cheddar 2, Kıyma+Tavuk -2'],
  ['Burrito', 'Tavuk 8, Et 9, Pilav 7, Siyah fasulye 7, Cheddar 7, Guacamole 8, Salsa 7, Ekşi krema 7, Mısır 5, Marul 4, Jalapeno 5, Lavaş 8, Közlenmiş biber 5, Kişniş 4, Patates 4',
    'Pilav+Siyah fasulye 3, Guacamole+Ekşi krema 2, Et+Salsa 2, Tavuk+Közlenmiş biber 2, Pilav+Patates -2'],
  ['Nachos', 'Mısır cipsi 8, Cheddar sos 10, Jalapeno 7, Guacamole 8, Salsa 7, Ekşi krema 6, Kıyma 7, Siyah fasulye 5, Mısır 4, Domates 4, Zeytin 4, Kırmızı soğan 3, Kişniş 3, Ketçap 1, Mayonez 1',
    'Cheddar sos+Jalapeno 3, Guacamole+Ekşi krema 2, Kıyma+Cheddar sos 2, Ketçap+Mayonez -3'],
  ['Sushi', 'Pirinç 9, Somon 10, Ton balığı 8, Avokado 7, Salatalık 5, Nori 7, Krem peynir 6, Karides tempura 8, Yengeç 6, Susam 4, Soya sosu 7, Wasabi 6, Zencefil turşusu 5, Mayonez 3, Ketçap 1',
    'Somon+Avokado 3, Somon+Krem peynir 3, Soya sosu+Wasabi 2, Karides tempura+Mayonez 2, Ketçap+Soya sosu -3'],
  ['Ramen', 'Erişte 9, Tavuk suyu 8, Haşlanmış yumurta 8, Dana dilim 7, Tavuk 6, Yeşil soğan 6, Mantar 6, Mısır 4, Soya sosu 6, Susam yağı 5, Acı biber yağı 6, Nori 4, Sarımsak 5, Zencefil 4, Ispanak 4',
    'Erişte+Tavuk suyu 3, Haşlanmış yumurta+Soya sosu 2, Susam yağı+Sarımsak 2, Acı biber yağı+Yeşil soğan 2, Dana dilim+Tavuk -1'],
  ['Pide', 'Kaşar 9, Kıyma 9, Kuşbaşı 8, Sucuk 7, Yumurta 7, Tereyağı 8, Pastırma 7, Beyaz peynir 5, Domates 4, Yeşil biber 4, Soğan 3, Maydanoz 3, Mantar 4, Ispanak 4, Ketçap 1',
    'Kaşar+Sucuk 3, Kıyma+Tereyağı 2, Kaşar+Yumurta 2, Pastırma+Kaşar 2, Ispanak+Beyaz peynir 2, Ketçap+Tereyağı -2'],
  ['Gözleme', 'Beyaz peynir 8, Patates 8, Ispanak 8, Kıyma 8, Kaşar 7, Maydanoz 5, Tereyağı 8, Soğan 4, Pul biber 5, Dereotu 5, Mantar 4, Sucuk 5, Nane 3, Ayran 7, Çay 4',
    'Ispanak+Beyaz peynir 3, Patates+Pul biber 2, Beyaz peynir+Maydanoz 2, Kıyma+Soğan 2, Ayran+Kıyma 2, Çay+Ayran -2'],
  ['Mantı', 'Mantı 10, Yoğurt 9, Sarımsak 8, Tereyağı 8, Pul biber 8, Nane 6, Sumak 5, Domates sosu 6, Maydanoz 3, Kaşar 2, Cevizli sos 5, Ketçap 1, Mayonez 1, Dereotu 3, Karabiber 3',
    'Yoğurt+Sarımsak 3, Tereyağı+Pul biber 3, Nane+Pul biber 2, Domates sosu+Tereyağı 2, Ketçap+Yoğurt -3, Kaşar+Yoğurt -1'],
  ['Mercimek çorbası', 'Kırmızı mercimek 10, Tereyağı 8, Limon 9, Pul biber 7, Nane 6, Kıtır ekmek 7, Soğan 5, Havuç 5, Patates 4, Kimyon 5, Sumak 3, Maydanoz 3, Kaşar 2, Krema 4, Ketçap 1',
    'Tereyağı+Pul biber 3, Limon+Pul biber 2, Nane+Tereyağı 2, Kıtır ekmek+Kaşar 1, Ketçap+Limon -2'],
  ['Kumru', 'Kumru ekmeği 9, Sucuk 9, Kaşar 9, Domates 6, Salam 6, Sosis 5, Turşu 4, Ketçap 3, Mayonez 3, Yeşil biber 4, Tulum peyniri 6, Hardal 3, Turşu biber 4, Ayran 6, Patates kızartması 3',
    'Sucuk+Kaşar 3, Domates+Kaşar 2, Kumru ekmeği+Sucuk 2, Ayran+Sucuk 2, Salam+Sosis -1'],
  ['Balık ekmek', 'Uskumru 10, Ekmek 7, Soğan 7, Marul 6, Roka 6, Limon 8, Maydanoz 5, Domates 4, Sumak 5, Pul biber 4, Turşu suyu 6, Mayonez 2, Ketçap 1, Hamsi 7, Yeşil biber 3',
    'Uskumru+Limon 3, Soğan+Sumak 3, Roka+Limon 2, Uskumru+Hamsi -1, Ketçap+Limon -2'],
  ['Tavuk dürüm', 'Tavuk şiş 10, Lavaş 8, Közlenmiş biber 6, Domates 5, Marul 4, Soğan 5, Sumak 4, Turşu 5, Patates kızartması 6, Mayonez 5, Sarımsaklı yoğurt 7, Acı sos 5, Kaşar 4, Ketçap 3, Ayran 6',
    'Tavuk şiş+Sarımsaklı yoğurt 3, Soğan+Sumak 3, Patates kızartması+Mayonez 2, Tavuk şiş+Ayran 2, Kaşar+Sarımsaklı yoğurt -1'],
  ['Köfte ekmek', 'Izgara köfte 10, Ekmek 7, Domates 5, Soğan 6, Maydanoz 5, Sumak 5, Közlenmiş biber 6, Turşu 5, Piyaz 7, Ayran 7, Acı sos 4, Ketçap 2, Mayonez 2, Kaşar 3, Patates kızartması 4',
    'Izgara köfte+Piyaz 3, Soğan+Sumak 3, Izgara köfte+Ayran 2, Soğan+Maydanoz 2, Piyaz+Mayonez -2'],
  ['Patates kızartması', 'Patates 10, Tuz 7, Ketçap 6, Mayonez 6, Cheddar sos 8, Bacon 6, Barbekü sos 6, Sarımsaklı sos 6, Parmesan 5, Kekik 4, Acı sos 5, Trüf yağı 6, Kıyma 5, Jalapeno 4, Ranch sos 6',
    'Cheddar sos+Bacon 3, Parmesan+Trüf yağı 3, Ketçap+Mayonez 2, Jalapeno+Cheddar sos 2, Barbekü sos+Ranch sos -1'],
  ['Meyve salatası', 'Çilek 8, Muz 7, Kivi 7, Portakal 6, Elma 6, Üzüm 6, Ananas 7, Kavun 6, Karpuz 6, Yaban mersini 7, Nar 6, Bal 5, Nane 5, Yoğurt 5, Krem şanti 5',
    'Çilek+Muz 2, Yoğurt+Bal 3, Kavun+Nane 2, Karpuz+Nane 2, Kivi+Krem şanti -1'],
  ['Smoothie', 'Muz 9, Çilek 8, Yaban mersini 8, Mango 9, Ananas 7, Yoğurt 7, Süt 6, Bal 6, Yulaf 5, Fıstık ezmesi 6, Ispanak 4, Kivi 6, Hindistan cevizi sütü 6, Zencefil 3, Buz 4',
    'Muz+Çilek 3, Mango+Ananas 3, Muz+Fıstık ezmesi 2, Yoğurt+Bal 2, Ispanak+Muz 1, Zencefil+Fıstık ezmesi -2'],
  ['Sıcak çikolata', 'Bitter çikolata 9, Süt 9, Kakao 7, Marshmallow 8, Krem şanti 7, Tarçın 5, Fındık 5, Karamel 6, Nane 4, Vanilya 5, Beyaz çikolata 6, Portakal kabuğu 4, Bisküvi 4, Acı biber 2, Tuz 2',
    'Bitter çikolata+Süt 3, Marshmallow+Krem şanti 2, Karamel+Tuz 3, Bitter çikolata+Portakal kabuğu 2, Nane+Karamel -1'],
  ['Pilav üstü', 'Pilav 10, Nohut 8, Tavuk 9, Tereyağı 7, Turşu 7, Karabiber 4, Ayran 7, Kavurma 8, Kuru fasulye 8, Döner 7, Közlenmiş biber 4, Cacık 6, Salata 4, Ketçap 1, Yoğurt 5',
    'Pilav+Nohut 3, Pilav+Kuru fasulye 3, Kuru fasulye+Turşu 3, Nohut+Tavuk 2, Tavuk+Ayran 2, Ketçap+Tereyağı -2'],
  ['Çiğ köfte dürüm', 'Çiğ köfte 10, Lavaş 8, Marul 7, Nar ekşisi 8, Limon 7, Maydanoz 6, Roka 6, Turşu 5, Yeşil soğan 6, Nane 5, Acı sos 5, Domates 4, Ayran 7, Şalgam 7, Mayonez 2',
    'Marul+Nar ekşisi 3, Limon+Maydanoz 2, Çiğ köfte+Şalgam 3, Çiğ köfte+Ayran 2, Mayonez+Nar ekşisi -2'],
  ['Tantuni', 'Dana tantuni 10, Tavuk tantuni 7, Lavaş 8, Domates 6, Soğan 6, Maydanoz 6, Sumak 6, Limon 6, Pul biber 5, Turşu 5, Ayran 7, Şalgam 7, Acı biber 5, Kaşar 3, Mayonez 2',
    'Soğan+Sumak 3, Domates+Maydanoz 2, Dana tantuni+Ayran 2, Dana tantuni+Şalgam 3, Kaşar+Sumak -1'],
  ['Adana dürüm', 'Adana kebap 10, Lavaş 8, Közlenmiş domates 7, Közlenmiş biber 7, Soğan 6, Sumak 6, Maydanoz 6, Nar ekşisi 5, İsot 5, Limon 4, Ayran 7, Şalgam 7, Acılı ezme 7, Kaşar 2, Ketçap 1',
    'Soğan+Sumak 3, Közlenmiş domates+Közlenmiş biber 2, Adana kebap+Şalgam 3, Acılı ezme+Lavaş 2, Ketçap+Acılı ezme -2'],
  ['Doğum günü pastası', 'Pandispanya 8, Çikolata 9, Çilek 8, Krem şanti 8, Muz 6, Fındık 5, Vişne 6, Karamel 6, Frambuaz 6, Hindistan cevizi 3, Kestane 5, Bisküvi 5, Ganaj 8, Şeker hamuru 3, Renkli şeker 3',
    'Çikolata+Ganaj 2, Çilek+Krem şanti 3, Vişne+Çikolata 3, Muz+Karamel 2, Frambuaz+Çikolata 2, Kestane+Çilek -1'],
  ['Patlamış mısır', 'Mısır 9, Tereyağı 9, Tuz 7, Karamel 8, Cheddar tozu 7, Çikolata 6, Fıstık 5, Tarçın 4, Bal 5, Pul biber 4, Beyaz çikolata 5, Kekik 3, Ketçap 1, Fındık 5, Şeker 5',
    'Tereyağı+Tuz 3, Karamel+Tuz 3, Karamel+Fıstık 2, Bal+Tarçın 2, Ketçap+Karamel -2'],
  ['Yeşil salata', 'Marul 7, Roka 7, Domates 7, Salatalık 6, Zeytinyağı 8, Limon 7, Nar ekşisi 7, Beyaz peynir 6, Ceviz 6, Nar 5, Mısır 4, Havuç 4, Zeytin 5, Ton balığı 5, Mayonez 2',
    'Zeytinyağı+Limon 3, Roka+Nar ekşisi 2, Beyaz peynir+Ceviz 2, Domates+Salatalık 2, Mayonez+Nar ekşisi -2'],
  ['Sezar salata', 'Marul 8, Izgara tavuk 9, Parmesan 8, Kruton 7, Sezar sos 9, Bacon 6, Haşlanmış yumurta 5, Ançüez 4, Domates 4, Zeytin 3, Mısır 3, Avokado 5, Limon 4, Ketçap 1, Kaşar 2',
    'Sezar sos+Parmesan 3, Kruton+Sezar sos 2, Izgara tavuk+Bacon 2, Avokado+Limon 2, Ketçap+Sezar sos -3'],
  ['Simit tabağı', 'Simit 10, Beyaz peynir 8, Kaşar 7, Domates 6, Salatalık 5, Zeytin 5, Kaymak 7, Bal 6, Nutella 6, Tereyağı 6, Haşlanmış yumurta 5, Çay 8, Tahin 5, Pekmez 5, Reçel 4',
    'Simit+Çay 3, Beyaz peynir+Domates 2, Kaymak+Bal 3, Tahin+Pekmez 3, Nutella+Beyaz peynir -2'],
  ['Kokoreç', 'Kokoreç 10, Ekmek 7, Kekik 7, Pul biber 7, Domates 6, Turşu 5, Soğan 4, Maydanoz 4, Ayran 7, Şalgam 7, Limon 4, Kimyon 5, Sumak 3, Mayonez 1, Kaşar 2',
    'Kekik+Pul biber 3, Kokoreç+Şalgam 3, Kokoreç+Ayran 2, Domates+Kekik 1, Mayonez+Kokoreç -3'],
].map(([n, ing, cmb]) => {
  const items = ing.split(', ').map(x => { const m = x.match(/^(.+) (-?\d+)$/); return { n: m[1], p: +m[2] }; });
  const idx = name => { const k = items.findIndex(i => i.n === name); if (k < 0) throw new Error('Lezzet Mezatı veri hatası: ' + n + ' / ' + name); return k; };
  const combo = cmb.split(', ').map(x => { const m = x.match(/^(.+)\+(.+) (-?\d+)$/); return [idx(m[1]), idx(m[2]), +m[3]]; }).filter(c => c[2]);
  return { n, ing: items, combo };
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
      <div class="dz au ym">
        <div class="a-p au-opp" id="op"></div>
        <div class="au-mid">
          <div class="cardwrap"><div class="card blur" id="card">
            <div class="ct"><span id="cno"></span><span class="nat" id="cnat"></span></div>
            <div class="cn"><div class="gn" id="cg"></div><div class="s" id="cs"></div></div>
            <div class="cf" id="cfoot"></div>
          </div></div>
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
      q('#cfoot').textContent = 'hangi malzeme?';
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
      if (st.i < st.N) { setCard(st.deck[st.i]); card.classList.remove('blur'); void card.offsetWidth; card.classList.add('pop'); q('#cfoot').textContent = 'açık artırma'; }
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
    const chips = c => c.length ? c.map(x => `<span>${Soc.esc(D().ing[x.f].n)}</span>`).join('') : '<em>henüz malzeme yok</em>';
    function panel(el, u, top) {
      const st = S.state, p = st.pl[u], turn = st.turn === u && !st.over;
      el.className = 'a-p ' + (top ? 'au-opp' : 'au-me') + (turn ? ' turn' : st.over ? '' : ' wait');
      el.innerHTML = `
        <div class="tags">${st.lead === u && st.bid ? '<i class="hi">önde</i>' : ''}${turn ? `<i class="go">${(local && !isBot(u)) || u === me ? 'sıra sende' : 'sırası'}</i>` : ''}</div>
        <div class="nm">${local ? '' : avx(u, names[u])}${nm(u)}</div>
        <div class="au-row"><div class="mo">${p.m}<small>₺</small></div><div class="kc">${p.c.length} / ${st.cap} malzeme</div></div>
        <div class="cs">${chips(p.c)}</div><div class="pb"></div>`;
      if (!local && window.FE) FE.paint(el);
      const pb = el.querySelector('.pb');
      if (turn && !spinning && !isBot(u) && (local || u === me)) {
        // basınca tüm tuşlar hemen kilitlenir (yanıt gelene kadar çift basış olmasın)
        const add = (txt, cls, fn, dis) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = txt; b.disabled = !!dis; b.onclick = () => { pb.querySelectorAll('button').forEach(x => x.disabled = true); fn(); }; pb.append(b); };
        if (!st.bid) add('1 ₺\'den aç', 'big', () => act('open'));
        else { [1, 2, 5].forEach(inc => add('+' + inc, 'rb', () => act('raise', inc), p.m < st.bid + inc)); add('pas', 'rb pas', () => act('pass')); }
      } else if (!st.over && (local ? turn : u === me)) {
        pb.innerHTML = `<p class="pb-wait">${spinning ? 'malzeme açılıyor…' : isBot(u) ? 'bot düşünüyor…' : nm(opp) + ' düşünüyor…'}</p>`;
      }
    }
    function render() {
      const st = S.state;
      panel(q('#op'), opp, true); panel(q('#mp'), me, false);
      if (isBot(st.turn) && !spinning && !st.over) botMove(st);
      const who = u => local ? nm(u) : u === me ? 'sana' : nm(u);
      const last = st.log[st.log.length - 1];
      const lastTxt = last ? '<b>' + Soc.esc(D().ing[last.f].n) + '</b> → ' + who(last.w) + ' · ' + last.p + ' ₺' + (last.x ? ' (kendiliğinden)' : '') : '';
      q('#info').innerHTML = '<b>' + Soc.esc(D().n) + '</b> · ' + (spinning ? (lastTxt || 'ilk malzeme açılıyor…')
        : st.over ? 'açık artırma bitti'
        : (st.bid ? 'teklif <b>' + st.bid + ' ₺</b> · ' + nm(st.lead) + ' önde' : nm(st.turn) + ' açıyor · 1 ₺\'den başlamak zorunda')
          + (lastTxt ? '<br><small>son: ' + lastTxt + '</small>' : ''));
    }
    // Sonuç: her oyuncunun malzemeleri puanlarıyla, tutan ikililer ve toplam
    function sheet(u) {
      const st = S.state, d = D(), fs = st.pl[u].c.map(c => c.f), sc = ymScore(d, fs);
      const rows = st.pl[u].c.slice().sort((x, y) => d.ing[y.f].p - d.ing[x.f].p)
        .map(c => `<div><span>${Soc.esc(d.ing[c.f].n)}</span><b>${d.ing[c.f].p}</b><i>${c.p} ₺</i></div>`).join('') || '<em class="sub">malzeme yok</em>';
      const hits = sc.hits.map(([a, b, v]) => `<div class="ym-c ${v < 0 ? 'bad' : ''}"><span>${Soc.esc(d.ing[a].n)} + ${Soc.esc(d.ing[b].n)}</span><b>${v > 0 ? '+' : ''}${v}</b><i></i></div>`).join('');
      return `<div><p class="geo-k">${nm(u)} · ${sc.total} puan</p><div class="lst">${rows}${hits}</div></div>`;
    }
    function finish() {
      if (ended) return; ended = true; guard.stop(); clearTimeout(spinT); clearTimeout(botT);
      const st = S.state, o = overOf(st, me), pm = ymPts(st, me), po = ymPts(st, opp);
      const unit = D().n + ' lezzet puanı · kalan para: ' + nm(me) + ' ' + st.pl[me].m + ' ₺, ' + nm(opp) + ' ' + st.pl[opp].m + ' ₺';
      if (local) {
        const w = st.over === 'tie' ? 'Berabere' : nm(st.over) + ' kazandı';
        if (window.FE && FE.user() && !ctx.bot) FE.logScore('yemek', pm, { mode: 'duel', win: o.win });
        root.innerHTML = `<div class="geo-card wide rm-res"><p class="geo-k">Lezzet Mezatı · ${Soc.esc(D().n)}${o.why ? ' · ' + Soc.esc(o.why) : ''}</p>
          <p class="geo-big">${w}</p><p class="geo-sub">${unit}</p>
          <div class="a-btns"><button class="big" id="again">tekrar oyna</button><button class="big ghost" id="home">← diğer oyunlar</button></div></div>`;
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
    function setup() {
      if (g) { g.stop(); g = null; }
      root.innerHTML = `
        <section class="a">
          <div class="top"><button class="back">← diğer oyunlar</button><span class="crumb">lezzet mezatı</span><span></span></div>
          <div class="a-setup">
            <div>
              <div class="a-big">LEZZET <br>MEZATI</div>
              <details class="a-how"><summary>Nasıl oynanır?</summary>
              <p class="a-rules">
                ortaya bir yemek çıkar: hamburger, pizza, kumpir, lahmacun… (${YEMEKLER.length} yemek).<br>
                herkes <b>${YM_START} ₺</b> ile başlar. o yemeğin ${YM_N} malzemesi sırayla açık artırmaya girer.<br>
                sırası gelen <b>1 ₺'den açmak zorunda</b>, diğeri artırır ya da pas der. herkes en fazla <b>${YM_N / 2} malzeme</b> alır.<br>
                kazananı <b>sabit puan tablosu</b> belirler: her malzemenin gizli bir lezzet puanı var, birbirine yakışan ikililer bonus, yakışmayanlar ceza getirir. puanlar oyun sonunda açılır.
              </p>
              </details>
            </div>
            <div class="a-form">
              <label>rakip</label>
              <div class="seg" id="sb"></div>
              <label>oyuncular</label>
              <input id="n0" maxlength="14" placeholder="Oyuncu 1" autocomplete="off" spellcheck="false">
              <input id="n1" maxlength="14" placeholder="Oyuncu 2" autocomplete="off" spellcheck="false">
              <button class="big" id="start">başlat</button>
              <button class="big ghost" id="online" type="button">arkadaşınla çevrimiçi oyna</button>
            </div>
          </div>
        </section>`;
      $('.back', root).onclick = () => Home.show('diger');
      const n0 = $('#n0', root), n1 = $('#n1', root), u = window.FE && FE.user();
      if (u && !cfg.names[0]) cfg.names[0] = u.username;
      n0.value = cfg.names[0]; n1.value = cfg.names[1];
      n0.oninput = () => { cfg.names[0] = n0.value; save(); };
      n1.oninput = () => { cfg.names[1] = n1.value; save(); };
      const segs = () => {
        const sb = $('#sb', root);
        sb.innerHTML = [[false, 'arkadaş'], [true, 'bot']].map(([v, t]) => `<button data-b="${v}" class="${cfg.bot === v ? 'on' : ''}">${t}</button>`).join('');
        sb.querySelectorAll('button').forEach(b => b.onclick = () => { cfg.bot = b.dataset.b === 'true'; save(); segs(); });
        n1.style.display = cfg.bot ? 'none' : '';
      };
      segs();
      $('#start', root).onclick = play;
      $('#online', root).onclick = goOnline;
    }
    function play() {
      if (g) g.stop();
      root.innerHTML = `<section class="rm"><div class="top"><button class="back">← lezzet mezatı</button><span class="crumb">lezzet mezatı · tahtada</span><span></span></div><div class="rm-game" id="rg"></div></section>`;
      $('.back', root).onclick = setup;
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
    return () => { if (g) g.stop(); };
  },
};
