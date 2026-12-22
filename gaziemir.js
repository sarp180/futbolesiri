// Semt 360° (eski adı Gaziemir 360°) — GeoGuessr tarzı oyun (Diğer Oyunlar)
// Oyuncu girişte semtini seçer; tek başına ya da çevrimiçi düelloda (herkes kendi semtinde) oynanır.
// Sokak görünümü: Google Street View embed · Harita: Leaflet + OpenStreetMap · Nokta havuzu: Overpass API
// index.html içindeki $, Store ve Home'u kullanır (oyun açıldığında hepsi tanımlı olur).
const Geo = (() => {
  const ROUNDS = 5, NEAR = 150, MAXSEEN = 5000, PASSES = 3; // PASSES: oyun başına elle "başka sokak" hakkı
  const POOL_TTL = 7 * 864e5, BAD_KEY = 'fe.geoBad';
  // Sadece Street View aracının girdiği araç yolları. Yaya yolu, park/site içi servis yolu, özel yol yok.
  const HIGHWAY = '^(primary|secondary|tertiary|residential|unclassified)$';
  const WAY = `way["highway"~"${HIGHWAY}"]["access"!~"^(private|no|customers|delivery)$"]["service"!~"."]["area"!="yes"]`;
  const OVERPASS = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
    'https://overpass.private.coffee/api/interpreter',
  ];

  // Street View metadata servisi (ücretsiz). Google Cloud'da "Street View Static API" açıksa her nokta
  // gösterilmeden önce doğrulanır; kapalıysa bu adım kendiliğinden atlanır.
  const SV_KEY = 'AIzaSyAWkvrjsDnYY7x2N49tKXz4RfvU__Fn0Vg';

  // Street View aracının giremediği kapalı alanlar (OSM sınırları, sadeleştirilmiş): bu çokgenlerin içinden nokta seçilmez.
  const CLOSED = {
    'Adnan Menderes Havalimanı': [[38.31126,27.14511],[38.30491,27.14719],[38.30375,27.14735],[38.29836,27.14663],[38.29575,27.14681],[38.2813,27.15119],[38.27943,27.15216],[38.27793,27.15338],[38.27651,27.15533],[38.27422,27.1593],[38.2719,27.16186],[38.2703,27.1626],[38.27035,27.1628],[38.26818,27.16317],[38.26729,27.16485],[38.27206,27.16335],[38.27232,27.16351],[38.27193,27.16436],[38.27135,27.16663],[38.27258,27.16694],[38.27185,27.16982],[38.2752,27.16863],[38.27542,27.17012],[38.27594,27.17153],[38.27603,27.17267],[38.27693,27.1741],[38.27784,27.17125],[38.27813,27.17129],[38.28014,27.17001],[38.28067,27.1694],[38.2809,27.16866],[38.28097,27.16758],[38.28183,27.16578],[38.28201,27.16597],[38.28469,27.16444],[38.28579,27.16424],[38.28681,27.16975],[38.28697,27.16988],[38.2908,27.16859],[38.28994,27.16405],[38.29047,27.16342],[38.29072,27.16338],[38.29326,27.16519],[38.29313,27.1662],[38.2934,27.16658],[38.29383,27.16589],[38.29462,27.16578],[38.29502,27.16285],[38.29637,27.16282],[38.29875,27.1645],[38.30118,27.16448],[38.30129,27.16401],[38.30182,27.16401],[38.30179,27.16367],[38.30232,27.16332],[38.30292,27.16335],[38.30348,27.16253],[38.30385,27.161],[38.30386,27.15926],[38.30766,27.15609],[38.30925,27.15417],[38.31072,27.15196],[38.31102,27.15113],[38.31083,27.14775],[38.31126,27.14511]],
    'Hava Meydan Kıta K.': [[38.29562,27.1569],[38.29578,27.1578],[38.28051,27.16235],[38.28132,27.16555],[38.28183,27.16578],[38.28097,27.16758],[38.28072,27.16929],[38.27988,27.17015],[38.27842,27.17114],[38.27784,27.17121],[38.27692,27.17404],[38.27604,27.17264],[38.27596,27.17153],[38.27543,27.17008],[38.27521,27.16858],[38.27187,27.16978],[38.2726,27.16692],[38.27137,27.16659],[38.27195,27.16438],[38.27265,27.16306],[38.27306,27.16329],[38.27426,27.1634],[38.29562,27.1569]],
    'Sahil Güvenlik Hava K.': [[38.28429,27.16203],[38.28371,27.16147],[38.28051,27.16235],[38.28132,27.16555],[38.28201,27.16597],[38.28469,27.16444],[38.28429,27.16203]],
    'Ege Serbest Bölgesi': [[38.33067,27.12159],[38.32979,27.12049],[38.32957,27.11896],[38.32931,27.11837],[38.33035,27.11786],[38.33035,27.11713],[38.33061,27.11644],[38.33357,27.11561],[38.33498,27.1143],[38.33607,27.11426],[38.33749,27.1135],[38.33986,27.11368],[38.34017,27.11389],[38.34072,27.11373],[38.34191,27.11298],[38.34499,27.11019],[38.34588,27.11185],[38.34606,27.11155],[38.34633,27.11196],[38.34749,27.11225],[38.34765,27.11259],[38.34825,27.11235],[38.34918,27.11317],[38.34901,27.11417],[38.34871,27.11472],[38.34937,27.11586],[38.34645,27.11655],[38.34456,27.1202],[38.34458,27.12056],[38.34571,27.12176],[38.34587,27.12215],[38.34633,27.12423],[38.34619,27.12525],[38.34641,27.1273],[38.34547,27.12935],[38.34398,27.13177],[38.34297,27.13258],[38.34165,27.13295],[38.33691,27.13354],[38.33677,27.13341],[38.33675,27.13167],[38.33639,27.13168],[38.33629,27.13267],[38.33559,27.13326],[38.33178,27.13159],[38.33219,27.1302],[38.33213,27.12968],[38.33237,27.12831],[38.33284,27.12731],[38.33178,27.12504],[38.33112,27.1244],[38.33062,27.12353],[38.33053,27.12282],[38.33067,27.12159]],
    'Gaziemir Hava Üssü': [[38.3216,27.16863],[38.32078,27.1689],[38.31959,27.17072],[38.31897,27.1707],[38.31752,27.16985],[38.31521,27.1671],[38.31425,27.16494],[38.31234,27.16154],[38.30949,27.15813],[38.30923,27.15704],[38.30923,27.15622],[38.30937,27.15574],[38.31265,27.15059],[38.3172,27.1481],[38.31945,27.14713],[38.32181,27.14658],[38.32234,27.14667],[38.32367,27.14611],[38.32379,27.14627],[38.327,27.14575],[38.32853,27.15105],[38.32972,27.15774],[38.32957,27.1589],[38.32728,27.16404],[38.3216,27.16863]],
    'Süleyman Önder Kışlası': [[38.3216,27.16863],[38.32078,27.1689],[38.31959,27.17072],[38.31897,27.1707],[38.31752,27.16985],[38.31521,27.1671],[38.31425,27.16494],[38.31234,27.16154],[38.30949,27.15813],[38.30923,27.15704],[38.30937,27.15574],[38.31265,27.15059],[38.3172,27.1481],[38.31945,27.14713],[38.32181,27.14658],[38.32234,27.14667],[38.32367,27.14611],[38.32379,27.14627],[38.327,27.14575],[38.32737,27.14462],[38.32767,27.14444],[38.32829,27.14467],[38.3286,27.14456],[38.32893,27.14408],[38.32899,27.14356],[38.32872,27.14305],[38.32963,27.14254],[38.33094,27.14046],[38.33546,27.14031],[38.33665,27.14179],[38.3368,27.1449],[38.33853,27.14717],[38.33957,27.1502],[38.33978,27.15264],[38.33888,27.15489],[38.3376,27.15685],[38.33493,27.15948],[38.33505,27.16255],[38.33315,27.16618],[38.33269,27.16741],[38.33324,27.17111],[38.33162,27.17298],[38.33103,27.17192],[38.32982,27.17183],[38.32948,27.17315],[38.32869,27.17242],[38.32681,27.16779],[38.32623,27.1728],[38.32551,27.17302],[38.32361,27.17235],[38.32196,27.16999],[38.3214,27.16968],[38.32118,27.16898],[38.3216,27.16863]],
    'Askeri Lojmanlar': [[38.32336,27.13802],[38.32317,27.13731],[38.3243,27.13703],[38.32448,27.13769],[38.32336,27.13802]],
  };

  // Elle seçilmiş, Street View görüntüsü tek tek doğrulanmış 150 nokta (işlek caddeler ve mahalleler). Ana havuza karışır.
  const VERIFIED = [
    // Abdülhamit Yavuz Caddesi (3)
    [38.31654,27.13116], [38.31810,27.12968], [38.31982,27.12786],

    // Akçay Caddesi Yanyol (2)
    [38.35374,27.13353], [38.35183,27.13345],

    // Menderes Caddesi (3)
    [38.28784,27.13618], [38.29077,27.13795], [38.28929,27.13715],

    // Önder Caddesi (8)
    [38.32318,27.13089], [38.32543,27.13680], [38.32466,27.13406], [38.32243,27.12928], [38.32102,27.12662], [38.32599,27.13884],
    [38.32407,27.13279], [38.32508,27.13550],

    // Prof. Dr. Türkan Saylan Caddesi (3)
    [38.31692,27.13343], [38.31934,27.13246], [38.32143,27.13116],

    // Atıfbey Mah. (41)
    [38.31662,27.12924], [38.32236,27.12292], [38.32232,27.12475], [38.32684,27.12813], [38.31413,27.12970], [38.32708,27.12050],
    [38.31952,27.12473], [38.31937,27.12951], [38.31897,27.12627], [38.31712,27.12614], [38.31811,27.13545], [38.31869,27.13367],
    [38.33047,27.12976], [38.32939,27.12831], [38.32235,27.12799], [38.31796,27.12376], [38.32000,27.12633], [38.32353,27.12440],
    [38.32067,27.13270], [38.32840,27.12806], [38.32075,27.12933], [38.32025,27.13514], [38.32040,27.12396], [38.32452,27.12791],
    [38.32074,27.13399], [38.32784,27.13078], [38.32562,27.13036], [38.32606,27.12622], [38.31616,27.12666], [38.31924,27.12321],
    [38.32394,27.12633], [38.31684,27.13506], [38.33186,27.13097], [38.31778,27.12502], [38.31884,27.13666], [38.31759,27.13123],
    [38.32230,27.13207], [38.32152,27.12397], [38.32915,27.11847], [38.32461,27.12438], [38.31803,27.13247],

    // Beyazevler Mah. (29)
    [38.34139,27.14403], [38.34430,27.14607], [38.34013,27.14182], [38.34610,27.13990], [38.34312,27.14691], [38.34274,27.14509],
    [38.34124,27.14170], [38.34463,27.14413], [38.34427,27.14280], [38.34074,27.13779], [38.34487,27.14088], [38.34228,27.13647],
    [38.34314,27.14375], [38.34467,27.14755], [38.34557,27.14336], [38.34348,27.13965], [38.34030,27.14316], [38.34627,27.14246],
    [38.34226,27.14149], [38.34181,27.13947], [38.34050,27.13949], [38.34142,27.14544], [38.34298,27.13766], [38.33911,27.14091],
    [38.34572,27.14775], [38.34384,27.14094], [38.34472,27.13956], [38.34569,27.14543], [38.34736,27.14200],

    // Dokuz Eylül Mah. (29)
    [38.32727,27.13229], [38.32847,27.13807], [38.32852,27.13342], [38.32828,27.14213], [38.32740,27.13424], [38.32127,27.13514],
    [38.33148,27.13505], [38.32351,27.13387], [38.33468,27.13565], [38.31201,27.14483], [38.32396,27.13563], [38.32714,27.13574],
    [38.32116,27.13677], [38.32942,27.13510], [38.32484,27.13871], [38.33021,27.13167], [38.32824,27.13535], [38.32974,27.13355],
    [38.32608,27.13443], [38.33127,27.13326], [38.33071,27.13648], [38.32919,27.13177], [38.32272,27.13598], [38.33226,27.13772],
    [38.33311,27.13587], [38.32629,27.13744], [38.32601,27.13177], [38.33091,27.13819], [38.32946,27.13669],

    // Irmak Mah. (32)
    [38.32348,27.12003], [38.32400,27.11600], [38.32468,27.12170], [38.32495,27.11935], [38.32179,27.12138], [38.32617,27.11698],
    [38.32459,27.11438], [38.31648,27.11630], [38.32117,27.11950], [38.31718,27.11318], [38.32072,27.12193], [38.32920,27.12455],
    [38.32864,27.12588], [38.32840,27.12196], [38.32619,27.11876], [38.32791,27.12472], [38.32354,27.11017], [38.32324,27.12150],
    [38.32706,27.12363], [38.31851,27.12068], [38.31622,27.12503], [38.32000,27.12086], [38.32328,27.11223], [38.32811,27.11791],
    [38.32560,27.12236], [38.32754,27.11625], [38.32662,27.12174], [38.32408,27.11795], [38.31644,27.11830], [38.31789,27.11224],
    [38.32710,27.11822], [38.32246,27.11946],
  ];

  // Overpass'a ulaşılamazsa: Gaziemir'e yayılmış, Street View görüntüsü doğrulanmış 91 yedek nokta (+ yukarıdaki 150)
  const FALLBACK = [
    [38.30020,27.16730], [38.35433,27.10295], [38.32531,27.13211], [38.28778,27.13613], [38.35200,27.13653], [38.34466,27.12043],
    [38.29916,27.12675], [38.29699,27.18455], [38.29619,27.14673], [38.34354,27.10536], [38.32664,27.11846], [38.33651,27.13168],
    [38.35483,27.12036], [38.29259,27.17405], [38.31911,27.12302], [38.30004,27.13724], [38.34384,27.13592], [38.30733,27.17352],
    [38.33868,27.11350], [38.34569,27.14543], [38.30631,27.13189], [38.34980,27.12758], [38.30038,27.17649], [38.33065,27.12617],
    [38.32610,27.10991], [38.31681,27.11416], [38.31940,27.13570], [38.29439,27.13322], [38.30639,27.16514], [38.33267,27.11575],
    [38.31296,27.12397], [38.34870,27.10241], [38.32466,27.12500], [38.29367,27.14014], [38.33122,27.13298], [38.35484,27.12961],
    [38.32075,27.12933], [38.31632,27.18497], [38.33991,27.13966], [38.29710,27.17208], [38.32760,27.13714], [38.30510,27.13740],
    [38.30133,27.13175], [38.30311,27.17170], [38.29641,27.17902], [38.30101,27.18244], [38.31565,27.11940], [38.32246,27.11946],
    [38.33026,27.11121], [38.34755,27.10757], [38.31681,27.12750], [38.34669,27.13983], [38.35091,27.12251], [38.34807,27.13489],
    [38.35220,27.10759], [38.31452,27.17277], [38.31016,27.16970], [38.34032,27.13347], [38.34165,27.14644], [38.29390,27.16899],
    [38.33004,27.12125], [38.31615,27.10925], [38.31567,27.13608], [38.35157,27.13172], [38.32747,27.12842], [38.33722,27.13660],
    [38.29798,27.13348], [38.31731,27.13202], [38.32343,27.13630], [38.35429,27.12528], [38.29621,27.13728], [38.34349,27.14125],
    [38.29077,27.13795], [38.32408,27.11581], [38.35484,27.13380], [38.34766,27.12276], [38.30687,27.16923], [38.30412,27.17590],
    [38.30715,27.16078], [38.33574,27.10561], [38.32704,27.12246], [38.29717,27.16813], [38.32936,27.11493], [38.30255,27.13948],
    [38.32232,27.13270], [38.33458,27.13464], [38.30012,27.17122], [38.34038,27.10475], [38.30717,27.17747], [38.31062,27.17356],
    [38.33211,27.12941],
  ];

  // Sonuç ekranında "hangi mahalle" bilgisi için mahalle merkezleri (OSM)
  const PLACES = [
    ['Hürriyet', 38.29867, 27.17863], ['Emrez', 38.35783, 27.13083], ['Zafer', 38.3346, 27.10561],
    ['Aktepe', 38.35281, 27.13033], ['Sarnıç', 38.29841, 27.16926], ['Binbaşı Reşatbey', 38.35333, 27.13554],
    ['Fatih', 38.30296, 27.16603], ['Menderes', 38.29741, 27.16804], ['Atatürk', 38.2961, 27.1732],
    ['Irmak', 38.32266, 27.12419], ['Yeşil', 38.32024, 27.12551], ['Gazi', 38.32249, 27.12697],
    ['Atıfbey', 38.32159, 27.1294], ['Beyazevler', 38.34257, 27.14375], ['Dokuz Eylül', 38.32682, 27.13923],
    ['Gazikent', 38.31147, 27.14055], ['Sevgi', 38.31204, 27.13392],
  ];

  /* ---------- semtler ----------
     bbox: [güney, batı, kuzey, doğu]: semtin sokak noktalarının yoğun kısmı (uç %10'lar dışarıda; Gaziemir'de %4), ilçe sınırı içinde. area: Overpass'ta ilçe sınırı adı (varsa).
     Sadece Gaziemir'in elle doğrulanmış noktaları ve kapalı alan listesi var; diğerleri Overpass'tan beslenir. */
  const REGIONS = [
    { id: 'gaziemir', name: 'Gaziemir', bbox: [38.298, 27.112, 38.351, 27.173], area: 'Gaziemir', closed: CLOSED, verified: VERIFIED, fallback: FALLBACK, places: PLACES, poolKey: 'fe.geoPool2' },
    // Sarnıç Gaziemir'in içinde: havalimanı/askeri alan çokgenleri ve Gaziemir'in görüntüsü doğrulanmış noktaları burada da geçerli
    { id: 'sarnic', name: 'Sarnıç', bbox: [38.292, 27.164, 38.307, 27.182], closed: CLOSED, places: PLACES,
      verified: VERIFIED.concat(FALLBACK).filter(p => p[0] >= 38.288 && p[0] <= 38.309 && p[1] >= 27.158 && p[1] <= 27.186) },
    { id: 'buca', name: 'Buca', bbox: [38.365, 27.145, 38.400, 27.196], area: 'Buca' },
    { id: 'esrefpasa', name: 'Eşrefpaşa', bbox: [38.402, 27.122, 38.416, 27.137] },
    { id: 'ucyol', name: 'Üçyol', bbox: [38.398, 27.115, 38.412, 27.131] },
    { id: 'balcova', name: 'Balçova', bbox: [38.379, 27.037, 38.400, 27.064] },
    // Menderes ilçe merkezi (Cumaovası); havalimanı çokgeni burada da geçerli
    { id: 'menderes', name: 'Menderes', bbox: [38.237, 27.116, 38.266, 27.146], closed: CLOSED },
    { id: 'bornova', name: 'Bornova', bbox: [38.447, 27.203, 38.476, 27.246] },
    { id: 'karsiyaka', name: 'Karşıyaka', bbox: [38.456, 27.087, 38.473, 27.121] },
  ];
  // Diğer semtlerin noktaları semt-data.js'te gömülü (Overpass yavaş/kapalı olabiliyor)
  REGIONS.forEach(r => { if (!r.fallback && typeof SEMT_PTS !== 'undefined') r.fallback = SEMT_PTS[r.id] || null; });
  // İlçe sınırı (semt-data.js): bbox köşelerindeki komşu ilçe sokakları elenir. Sarnıç Gaziemir'in içinde; Eşrefpaşa/Üçyol mahalle, sadece bbox.
  REGIONS.forEach(r => { r.poly = typeof SEMT_POLY !== 'undefined' ? SEMT_POLY[r.id === 'sarnic' ? 'gaziemir' : r.id] || null : null; });
  const REG = Object.fromEntries(REGIONS.map(r => [r.id, r]));
  let R = REGIONS[0]; // oynanan semt (aynı anda tek oyun açık)

  /* ---------- yardımcılar ---------- */
  const rad = d => d * Math.PI / 180;
  const dist = (a, b) => { // haversine, metre
    const dLa = rad(b[0] - a[0]), dLo = rad(b[1] - a[1]);
    const s = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLo / 2) ** 2;
    return 6371000 * 2 * Math.asin(Math.sqrt(s));
  };
  const fmtDist = m => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(m < 10000 ? 2 : 1).replace('.', ',') + ' km';
  // Puan semtin büyüklüğüne göre ölçeklenir (köşegenin ~%18'i): küçük semtte 300 m, büyükte 2 km aynı değerde.
  // Gaziemir'de k ≈ 2000 m → 100 m ≈ 4756, 1 km ≈ 3033, 3 km ≈ 1116 (eski puanlar korunur).
  const kOf = r => dist([r.bbox[0], r.bbox[1]], [r.bbox[2], r.bbox[3]]) * 0.18;
  const score = m => m <= 25 ? 5000 : Math.round(5000 * Math.exp(-m / kOf(R)));
  const nearestPlace = p => (R.places || []).reduce((b, x) => { const d = dist(p, [x[1], x[2]]); return d < b[1] ? [x[0], d] : b; }, ['', Infinity])[0];
  const BB = () => R.bbox;
  const inBox = (la, lo) => la >= BB()[0] && la <= BB()[2] && lo >= BB()[1] && lo <= BB()[3];
  const r5 = n => Math.round(n * 1e5) / 1e5;
  // Nokta-çokgen testi (ışın yöntemi)
  const inPoly = (p, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [y1, x1] = poly[i], [y2, x2] = poly[j]; if ((y1 > p[0]) !== (y2 > p[0]) && p[1] < (x2 - x1) * (p[0] - y1) / (y2 - y1) + x1) c = !c; } return c; };
  const isClosed = p => Object.values(R.closed || {}).some(poly => inPoly(p, poly));
  const usable = p => inBox(p[0], p[1]) && (!R.poly || inPoly(p, R.poly)) && !isClosed(p);
  // ~30 m'lik ızgarada tekrarları at: aynı köşedeki onlarca düğüm tek nokta olsun
  const dedupe = pts => { const g = new Map(); for (const p of pts) { const k = Math.round(p[0] / 0.00027) + ':' + Math.round(p[1] / 0.00034); if (!g.has(k)) g.set(k, p); } return [...g.values()]; };
  const qArea = r => `[out:json][timeout:25];area["name"="${r.area}"]["boundary"="administrative"]->.a;${WAY}(area.a)(${r.bbox.join(',')});node(w);out skel qt;`;
  const qBox = r => `[out:json][timeout:25];${WAY}(${r.bbox.join(',')});node(w);out skel qt;`;
  const poolKey = r => r.poolKey || 'fe.geoPool2.' + r.id;
  // En iyi skorlar semt başına; eski kayıt tek sayıydı (Gaziemir)
  const bests = () => { const b = Store.get('geoBest', {}); return typeof b === 'number' ? { gaziemir: b } : (b || {}); };

  /* ---------- nokta havuzu (Overpass) ---------- */
  async function overpass(q) {
    for (const url of OVERPASS) {
      const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 45000);
      try {
        const r = await fetch(url, { method: 'POST', body: 'data=' + encodeURIComponent(q), signal: ctl.signal,
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' } });
        if (!r.ok) throw new Error('HTTP ' + r.status);
        const j = await r.json();
        return (j.elements || []).filter(e => e.type === 'node').map(e => [r5(e.lat), r5(e.lon)]).filter(usable);
      } catch (e) { console.warn('[gaziemir] Overpass başarısız:', url, e.message || e); }
      finally { clearTimeout(to); }
    }
    return null;
  }
  const fresh = {}; // semt -> arka planda süren Overpass isteği (aynı anda bir tane)
  const MIN = 60;   // en küçük semtte (Eşrefpaşa) bile yüzlerce düğüm çıkıyor
  function fetchFresh(r) {
    return fresh[r.id] || (fresh[r.id] = (async () => {
      let pts = r.area ? await overpass(qArea(r)) : null;
      if (!pts || pts.length < MIN) pts = await overpass(qBox(r));
      if (!pts || pts.length < MIN) return null;
      pts = dedupe(pts);
      try { localStorage.setItem(poolKey(r), JSON.stringify({ at: Date.now(), pts })); } catch (e) {}
      return pts;
    })().finally(() => { delete fresh[r.id]; }));
  }
  async function loadPool(r) {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(poolKey(r))); } catch (e) {}
    const hasCache = cached && cached.pts?.length > MIN;
    if (hasCache && Date.now() - cached.at < POOL_TTL) return { pts: cached.pts, src: 'osm' };
    // Oyun Overpass'ı beklemez: eldeki veriyle hemen başlar, taze liste arka planda gelip bir sonraki oyunda kullanılır.
    // (Overpass Buca gibi semtlerde 30 sn+ sürüyor, bazen tamamen kapalı.)
    fetchFresh(r).catch(() => {});
    if (hasCache) return { pts: cached.pts, src: 'osm' }; // eski ama gerçek veri
    if (r.fallback) return { pts: r.fallback, src: 'fallback' };
    const pts = await fetchFresh(r); // gömülü listesi olmayan semt (olmamalı)
    if (pts) return { pts, src: 'osm' };
    throw new Error('Nokta havuzu yüklenemedi');
  }

  const SAFE = () => (R.verified || []).concat(R.fallback || []); // görüntüsü doğrulanmış tüm noktalar

  /* ---------- daha önce oynananlar / görüntüsü olmayanlar ---------- */
  const seenList = () => Store.get('geoSeen', []);
  function markSeen(p) {
    const s = seenList();
    s.push([r5(p[0]), r5(p[1])]);
    Store.set('geoSeen', s.slice(-MAXSEEN));
  }
  // Görüntüsü olmadığı anlaşılan noktalar bu cihazda bir daha seçilmez.
  const badList = () => { try { return JSON.parse(localStorage.getItem(BAD_KEY)) || []; } catch (e) { return []; } };
  function markBad(p) {
    const b = badList(); b.push([r5(p[0]), r5(p[1])]);
    try { localStorage.setItem(BAD_KEY, JSON.stringify(b.slice(-3000))); } catch (e) {}
  }
  const near = (list, p, r) => list.some(s => Math.abs(s[0] - p[0]) < 0.0014 && Math.abs(s[1] - p[1]) < 0.0018 && dist(s, p) <= r);
  function pickPoint(pool, extra) {
    const seen = seenList().concat(extra), bad = badList();
    const idx = [...pool.keys()];
    for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
    for (const i of idx) {
      const p = pool[i];
      if (!near(seen, p, NEAR) && !near(bad, p, 25)) return p;
    }
    return null;
  }

  // Street View metadata ile doğrulama: görüntü varsa panoramanın gerçek konumuna "yapışır".
  let svCheck = 'unknown'; // 'on' | 'off'
  async function checkSV(p) {
    if (svCheck === 'off') return { ok: true, p, checked: false };
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 5000);
    try {
      const r = await fetch('https://maps.googleapis.com/maps/api/streetview/metadata?location=' + p[0] + ',' + p[1] + '&radius=60&source=outdoor&key=' + SV_KEY, { signal: ctl.signal });
      const j = await r.json();
      if (j.status === 'OK' && j.location) {
        if (svCheck !== 'on') console.info('[gaziemir] Street View doğrulaması açık.');
        svCheck = 'on';
        const s = [r5(j.location.lat), r5(j.location.lng)];
        return { ok: usable(s), p: s, checked: true };
      }
      if (j.status === 'ZERO_RESULTS' || j.status === 'NOT_FOUND') { svCheck = 'on'; return { ok: false, checked: true }; }
      svCheck = 'off'; // REQUEST_DENIED vb.: servis projede açık değil
      console.info('[gaziemir] Street View doğrulaması kullanılamıyor (' + j.status + '). Google Cloud\x27da "Street View Static API" açılırsa görüntüsüz noktalar otomatik elenir.', j.error_message || '');
      return { ok: true, p, checked: false };
    } catch (e) { return { ok: true, p, checked: false }; }
    finally { clearTimeout(to); }
  }

  /* ---------- Leaflet (sadece bu oyun açılınca yüklenir) ---------- */
  let leafletP = null;
  const loadLeaflet = () => leafletP || (leafletP = new Promise((ok, no) => {
    if (window.L) return ok(window.L);
    const css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
    document.head.append(css);
    const s = document.createElement('script');
    s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
    s.onload = () => ok(window.L);
    s.onerror = () => { leafletP = null; no(new Error('Leaflet yüklenemedi')); };
    document.head.append(s);
  }));

  const svUrl = p => 'https://maps.google.com/maps?q=&layer=c&cbll=' + p[0] + ',' + p[1] +
    '&cbp=11,' + Math.floor(Math.random() * 360) + ',0,0,0&output=svembed';

  /* ---------- oyun ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => n.toLocaleString('tr-TR');
  const lastRegion = () => { try { return localStorage.getItem('fe.geoRegion') || 'gaziemir'; } catch (e) { return 'gaziemir'; } };

  // Semt seçimi. Düelloda geri tuşu yok: odanın kendi üst çubuğu var.
  function picker(root, onPick, opts) {
    const b = bests(), last = lastRegion();
    root.innerHTML = `
      <section class="geo-pick">
        ${opts.duel ? '' : '<div class="top"><button class="back">← Oyunlar</button><span class="crumb">Semt 360°</span><span></span></div>'}
        <div class="gp-wrap">
          <div class="gp-head">
            <p class="geo-k">${opts.duel ? 'Çevrimiçi · herkes kendi semtinde oynar' : 'Semt 360°'}</p>
            <h1>Semtini seç</h1>
            <p>Gerçek bir sokağa ışınlan, haritada yerini bul. ${ROUNDS} tur, tur başına en fazla 5.000 puan. Liderlik tablosunda her semtin haftalık birincisi çıkar: kim kendi semtini daha iyi biliyor?</p>
          </div>
          <div class="gp-grid">${REGIONS.map(r => `
            <button class="gp-r ${r.id === last ? 'on' : ''}" data-r="${r.id}"><b>${esc(r.name)}</b><small>${b[r.id] ? 'rekorun ' + fmt(b[r.id]) : 'henüz oynamadın'}</small></button>`).join('')}
          </div>
          ${opts.duel ? '' : '<p class="gp-note">Arkadaşınla kapışmak için sohbet panelinde arkadaşının yanındaki <b>Davet → Semt 360° düellosu</b>. Sen kendi semtini, o kendi semtini seçer.</p>'}
        </div>
      </section>`;
    if (!opts.duel) $('.back', root).onclick = () => Home.show('diger');
    root.querySelectorAll('[data-r]').forEach(x => x.onclick = () => {
      try { localStorage.setItem('fe.geoRegion', x.dataset.r); } catch (e) {}
      onPick(x.dataset.r);
    });
  }

  // Tek oyun (5 tur). opts.duel = { progress(tur, toplam), done(toplam, log) } verilirse sonuç ekranını düello çizer.
  function play(root, region, opts, repick) {
    R = region;
    const duel = opts.duel;
    root.innerHTML = `
      <section class="geo">
        <iframe class="geo-sv" id="sv" title="360° sokak görünümü" allowfullscreen referrerpolicy="no-referrer-when-downgrade"></iframe>
        <div class="geo-load" id="load"><span class="geo-spin"></span><p>${esc(R.name)} sokakları yükleniyor…</p></div>
        <div class="top geo-top">
          ${duel ? '<span></span>' : '<button class="back">← Çık</button>'}
          <span class="crumb">${esc(R.name)}</span>
          <div class="geo-hud"><span>Tur <b id="rd">1/${ROUNDS}</b></span><span><b id="tot">0</b> puan</span><button class="sbtn" id="skip" title="Bu oyunda ${PASSES} kez başka sokağa geçebilirsin"></button></div>
        </div>
        <button class="geo-fab" id="fab" type="button" aria-label="Haritayı aç"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 2.2 6 2v11.6l-6-2V6.2z"/></svg><span id="fabt">Harita</span></button>
        <div class="geo-map" id="gm" role="region" aria-label="Tahmin haritası">
          <div class="gm-head">
            <span class="gm-t"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 2.2 6 2v11.6l-6-2V6.2z"/></svg><b>Harita</b></span>
            <span class="gm-sub" id="gsub"></span>
            <button class="gm-x" id="mclose" type="button" aria-label="Haritayı kapat" title="Haritayı kapat (Esc)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
          </div>
          <div class="geo-mapbox" id="map"></div>
          <button class="gm-cover" id="cover" type="button" aria-label="Haritayı aç"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 2.2 6 2v11.6l-6-2V6.2z"/></svg>Haritayı aç</span></button>
          <div class="geo-acts">
            <p class="geo-tip" id="tip">Haritada tahmin ettiğin yere dokun</p>
            <button class="big" id="guess" disabled>Tahmin et</button>
          </div>
          <div class="gm-res" id="gres"></div>
        </div>
        <div class="geo-res" id="res" hidden></div>
      </section>`;
    const q = s => $(s, root);
    const sv = q('#sv'), load = q('#load'), gm = q('#gm'), res = q('#res'), guessB = q('#guess'), tip = q('#tip'), gres = q('#gres'), geo = q('.geo');
    const touch = matchMedia('(hover: none)').matches;
    const mobile = matchMedia('(max-aspect-ratio: 1/1)');
    let alive = true, map = null, L = null, layer = null, pick = null, pool = null, src = '', done = false;
    let round = 0, total = 0, cur = null, log = [], used = [], busy = false, watchdog = null, passes = PASSES;
    const drawSkip = () => { const b = q('#skip'); b.textContent = passes ? `Başka sokak (${passes})` : 'Pas hakkın bitti'; b.disabled = !passes; };
    drawSkip();

    // Geri dönüşler ana sayfanın en üstüne değil, Diğer Oyunlar listesine
    const toList = () => Home.show('diger');
    if (!duel) q('.back').onclick = repick;

    /* Harita: her cihazda aynı iki durum.
       Kapalı: bilgisayar/tahtada köşede küçük önizleme (üstünde "Haritayı aç" örtüsü, yanlışlıkla işaret konmaz),
               telefonda tamamen gizli, sağ altta "Harita" tuşu.
       Açık:   büyük panel; kapat tuşu haritanın üstünde değil kendi başlık şeridinde, zoom tuşları sol altta.
       Fareyle üzerine gelince büyüme yok (tahtada takılı kalıyordu); açmak/kapatmak hep bilinçli bir dokunuş. */
    const isOpen = () => gm.classList.contains('open');
    const calm = matchMedia('(prefers-reduced-motion: reduce)');
    function setOpen(on, anim = true) {
      if (on === isOpen()) return;
      const a = gm.getBoundingClientRect();
      gm.classList.toggle('open', on); geo.classList.toggle('map-open', on);
      if (map) map.invalidateSize({ pan: false });
      q('#gsub').textContent = on ? (done ? 'Tur sonucu' : pick ? 'İşaretlendi' : 'tahmin ettiğin yere dokun') : '';
      // Bilgisayar/tahtada köşeden büyüyüp küçülme (FLIP: son boyuta geç, eskisinden ölçekleyerek gel). Telefonda CSS kaydırması.
      if (!anim || mobile.matches || calm.matches || !a.width) return;
      const b = gm.getBoundingClientRect();
      if (!b.width) return;
      gm.animate([{ transform: `scale(${a.width / b.width},${a.height / b.height})`, opacity: on ? .6 : 1 }, { transform: 'none', opacity: 1 }],
        { duration: 460, easing: 'cubic-bezier(.22,.8,.24,1)' });
    }
    q('#fab').onclick = () => setOpen(true);
    q('#cover').onclick = () => setOpen(true);
    q('#mclose').onclick = e => { e.stopPropagation(); setOpen(false); };
    const onKey = e => { if (e.key === 'Escape' && isOpen()) setOpen(false); };
    document.addEventListener('keydown', onKey);
    // Harita her boyut değiştirdiğinde (büyüme/küçülme animasyonu dahil) döşemeleri yeniden yerleştir.
    const ro = new ResizeObserver(() => { if (map) map.invalidateSize({ pan: false }); });
    ro.observe(q('#map'));

    function resetMap() {
      layer.clearLayers(); pick = null;
      guessB.disabled = true; tip.textContent = touch ? 'Tahmin ettiğin yere dokun' : 'Tahmin ettiğin yere tıkla';
      map.fitBounds([[BB()[0], BB()[1]], [BB()[2], BB()[3]]], { animate: false });
    }

    // Havuzdan uygun nokta bul: oynanmamış, kapalı alanda değil; Street View servisi açıksa görüntüsü doğrulanmış.
    async function findPoint() {
      const safe = SAFE().filter(usable); // gömülü liste de kapalı alan (havalimanı, kışla) filtresinden geçer
      for (let tries = 0; tries < 15 && alive; tries++) {
        // Doğrulama servisi yokken genel havuzdaki noktaların ~yarısında görüntü bulunmuyor (Gaziemir'de ölçüldü);
        // bu yüzden doğrulanmış noktası olan semtte turların çoğu oradan gelir.
        const prefer = safe.length && svCheck !== 'on';
        const p = (prefer && pickPoint(safe, used)) || pickPoint(pool, used);
        if (!p) return null;
        used.push(p);
        const c = await checkSV(p);
        if (!c.ok) { markBad(p); continue; }
        if (c.p !== p && near(seenList().concat(used.slice(0, -1)), c.p, NEAR)) continue; // yapışılan panorama daha önce oynanmış
        return c.p;
      }
      return null;
    }

    // Noktayı ekrana getir. Iframe 8 sn içinde yüklenmezse oyuncuyu bekletmeden başka sokağa geç (pas hakkından düşmez).
    function show(p) {
      cur = p;
      markSeen(p); // açılan her nokta "oynandı" sayılır
      load.hidden = false;
      clearTimeout(watchdog);
      watchdog = setTimeout(() => { if (alive && !load.hidden) autoSkip('Görüntü gelmedi, başka sokağa geçiliyor…'); }, 8000);
      sv.onload = () => { if (!alive) return; clearTimeout(watchdog); load.hidden = true; };
      sv.onerror = () => { if (alive) autoSkip('Görüntü açılamadı, başka sokağa geçiliyor…'); };
      sv.src = svUrl(p);
      resetMap();
    }

    async function autoSkip(msg) {
      if (busy || !cur || done || !res.hidden) return;
      busy = true;
      markBad(cur);
      load.hidden = false; load.querySelector('p').textContent = msg;
      const p = await findPoint();
      busy = false;
      if (!alive) return;
      if (!p) return exhausted();
      show(p);
    }

    async function next() {
      if (busy) return;
      if (round >= ROUNDS) return finish();
      busy = true;
      res.hidden = true; gm.hidden = false; done = false; gm.classList.remove('done'); geo.classList.remove('over'); setOpen(false, false);
      q('#fabt').textContent = 'Harita';
      load.hidden = false; load.querySelector('p').textContent = 'Sokağa ışınlanılıyor…';
      const p = await findPoint();
      busy = false;
      if (!alive) return;
      if (!p) return exhausted();
      round++;
      q('#rd').textContent = round + '/' + ROUNDS;
      show(p);
    }

    function guess() {
      if (!pick || !cur) return;
      const m = dist(pick, cur), pts = score(m), place = nearestPlace(cur);
      total += pts; log.push({ m, pts, place: place || R.name });
      q('#tot').textContent = fmt(total);
      if (duel) duel.progress(round, total);
      guessB.disabled = true; done = true; gm.classList.add('done');
      q('#fabt').textContent = 'Sonuç';
      const real = L.circleMarker(cur, { radius: 9, color: '#fff', weight: 3, fillColor: '#22c55e', fillOpacity: 1 }).addTo(layer);
      real.bindTooltip('Gerçek konum', { direction: 'top', offset: [0, -8] });
      L.polyline([pick, cur], { color: '#93c5fd', weight: 3, dashArray: '8 8' }).addTo(layer);
      const last = round >= ROUNDS;
      // Tur sonucu haritanın alt şeridinde: harita ile sonuç kartı artık üst üste binmez
      gres.innerHTML = `
        <div class="gm-r1"><span class="geo-k">Tur ${round} / ${ROUNDS}</span><b class="gm-d">${fmtDist(m)}</b><span class="gm-p">+${fmt(pts)}</span></div>
        <div class="geo-bar"><i style="width:${(pts / 50).toFixed(1)}%"></i></div>
        <p class="geo-sub">Gerçek yer <b>${esc(place ? place + ' mahallesi' : R.name)}</b> civarı</p>
        <button class="big" id="nx">${last ? 'Sonucu gör' : 'Sonraki sokak'}</button>`;
      q('#nx').onclick = next;
      setOpen(true);
      q('#gsub').textContent = 'Tur sonucu';
      setTimeout(() => { if (!alive) return; map.invalidateSize(); map.fitBounds(L.latLngBounds([pick, cur]).pad(0.35), { maxZoom: 17 }); }, 120);
    }

    function finish() {
      gm.hidden = true; geo.classList.add('over');
      if (duel) { res.hidden = true; return duel.done(total, log); }
      // liderlik tablosu: rekor mu? (cihazdaki semt rekoruna göre)
      const b = bests(), before = b[R.id] || 0;
      if (total > before) { b[R.id] = total; Store.set('geoBest', b); }
      if (window.FE) FE.logScore('geo', total, { mode: 'solo', pb: total > before, region: R.id });
      const best = log.reduce((x, y) => y.m < x.m ? y : x, log[0]);
      res.innerHTML = `
        <div class="geo-card wide">
          <p class="geo-k">Semt 360° · ${esc(R.name)} · oyun bitti</p>
          <p class="geo-big">${fmt(total)}<small> / ${fmt(ROUNDS * 5000)}</small></p>
          <p class="geo-sub">${total >= 20000 ? esc(R.name) + '\'yı avucunun içi gibi biliyorsun.' : total >= 12000 ? 'Sokakları iyi tanıyorsun.' : 'Sokaklar seni biraz şaşırttı, bir tur daha?'}${total > before && before ? ' <b>Yeni rekor!</b>' : ''}</p>
          <ol class="geo-log">${log.map((x, i) => `<li><span>${i + 1}. tur · ${esc(x.place)}</span><b>${fmtDist(x.m)}</b><i>+${fmt(x.pts)}</i></li>`).join('')}</ol>
          ${best ? `<p class="geo-sub">En iyi tahmin: <b>${fmtDist(best.m)}</b></p>` : ''}
          <div class="a-btns"><button class="big" id="again">Tekrar oyna</button><button class="big ghost" id="pick">Semt değiştir</button><button class="big ghost" id="home">Diğer Oyunlar</button></div>
        </div>`;
      res.hidden = false;
      q('#again').onclick = () => { round = 0; total = 0; log = []; used = []; passes = PASSES; drawSkip(); q('#tot').textContent = '0'; next(); };
      q('#pick').onclick = repick;
      q('#home').onclick = toList;
    }

    function exhausted() {
      clearTimeout(watchdog);
      load.hidden = true; gm.hidden = true; geo.classList.add('over');
      res.innerHTML = `
        <div class="geo-card">
          <p class="geo-k">Tebrikler</p>
          <p class="geo-big" style="font-size:clamp(34px,4vw,52px)">Bütün sokakları gezdin</p>
          <p class="geo-sub">${src === 'fallback' ? 'Şu an yedek listedeki noktalar kullanılıyor; internet gelince binlerce yeni sokak açılır.' : esc(R.name) + '\'da oynamadığın yeni bir nokta kalmadı.'} Geçmişi sıfırlarsan baştan başlarsın.</p>
          <div class="a-btns"><button class="big" id="rs">Geçmişi sıfırla</button>${duel ? '' : '<button class="big ghost" id="home">Diğer Oyunlar</button>'}</div>
        </div>`;
      res.hidden = false;
      q('#rs').onclick = () => { Store.set('geoSeen', []); res.hidden = true; gm.hidden = false; if (round > 0) round--; next(); };
      if (!duel) q('#home').onclick = toList;
    }

    // Elle "başka sokak": oyun başına PASSES hak; bitince bu sokakta tahmin edilir. Geçilen nokta bir daha seçilmez.
    // Otomatik geçişler (görüntü gelmedi / doğrulamada görüntüsüz çıktı) haktan düşmez.
    q('#skip').onclick = () => {
      if (!passes || busy || !cur || done || !res.hidden) return;
      passes--; drawSkip();
      autoSkip('Başka bir sokağa geçiliyor…');
    };
    guessB.onclick = guess;

    (async () => {
      try {
        const [Lx, pl] = await Promise.all([loadLeaflet(), loadPool(R)]);
        if (!alive) return;
        L = Lx; src = pl.src;
        // Doğrulanmış noktalar ana havuza karışır; her şey kapalı alan filtresinden geçer.
        pool = dedupe(pl.pts.filter(usable).concat(R.verified || []));
        console.info('[semt360] ' + R.name + ' nokta havuzu: ' + pool.length + ' nokta (' + src + ').');
        const b = BB(), padLa = (b[2] - b[0]) * 0.3, padLo = (b[3] - b[1]) * 0.3;
        // Zoom tuşları sol altta (kapat tuşu ayrı başlık şeridinde, çakışmaz). Dokunmatikte iki parmak yeterli.
        map = L.map(q('#map'), { zoomControl: false, attributionControl: true, minZoom: 13, maxBounds: L.latLngBounds([[b[0] - padLa, b[1] - padLo], [b[2] + padLa, b[3] + padLo]]) });
        if (!touch) L.control.zoom({ position: 'bottomleft' }).addTo(map);
        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(map);
        L.rectangle([[b[0], b[1]], [b[2], b[3]]], { color: '#3b82f6', weight: 1, fill: false, dashArray: '4 6', interactive: false }).addTo(map);
        layer = L.layerGroup().addTo(map);
        const pin = L.divIcon({ className: 'geo-pin', iconSize: [22, 22], iconAnchor: [11, 11] });
        map.on('click', e => {
          if (done || !cur || !isOpen()) return; // kapalıyken "Haritayı aç" örtüsü tıklamayı alır
          pick = [e.latlng.lat, e.latlng.lng];
          layer.clearLayers();
          L.marker(pick, { icon: pin, keyboard: false }).addTo(layer);
          guessB.disabled = false; tip.textContent = 'Emin misin? Yerini değiştirmek için tekrar dokun';
          q('#gsub').textContent = 'İşaretlendi';
        });
        next();
      } catch (e) {
        console.error('[semt360] Oyun başlatılamadı:', e);
        load.querySelector('.geo-spin')?.remove();
        load.querySelector('p').textContent = 'Harita ya da sokak listesi yüklenemedi. İnternet bağlantını kontrol edip tekrar dene.';
      }
    })();

    return () => { alive = false; clearTimeout(watchdog); ro.disconnect(); document.removeEventListener('keydown', onKey); if (map) map.remove(); };
  }

  return {
    leaflet: loadLeaflet, // Futbol Haritası (mp/games/harita.js) da kullanır
    REGIONS: REGIONS.map(r => ({ id: r.id, name: r.name })),
    name: id => (REG[id] || REG.gaziemir).name,
    // opts: { region, duel, onPick } — region verilmezse önce semt seçtirilir
    mount(root, opts = {}) {
      let stop = null;
      const back = () => { if (stop) stop(); stop = null; picker(root, go, opts); };
      const go = id => { if (opts.onPick) opts.onPick(id); stop = play(root, REG[id] || REGIONS[0], opts, back); };
      // Tahtada ortak başlangıç ekranı, düelloda odanın içinde semt seçimi
      const setup = () => {
        if (stop) stop();
        const b = bests(); let id = lastRegion();
        stop = Start.mount(root, {
          icon: 'pin', no: '16', title: 'Semt 360°', line: 'Gerçek bir İzmir sokağına düş, haritada yerini bul.', list: 'diger', modes: ['solo', 'online'], invite: 'geo',
          rules: ['Bir sokağın ortasındasın. Etrafına bak, tabelaları ve binaları incele.', 'Haritada olduğun yeri işaretle. Ne kadar yakınsan o kadar puan: tur başına en fazla <b>5.000</b>.', ROUNDS + ' tur oynanır. Her semtin ayrı haftalık birincisi var.'],
          opts: [{ label: 'Semtini seç', main: true, only: ['solo'], vals: REGIONS.map(r => [r.id, r.name]), val: id, set: v => { id = v; try { localStorage.setItem('fe.geoRegion', v); } catch (e) {} } }],
          note: () => (b[id] ? 'Bu semtte rekorun: <b>' + fmt(b[id]) + '</b>' : ''),
          go: () => { stop = play(root, REG[id] || REGIONS[0], opts, setup); },
        });
      };
      if (opts.region) go(opts.region); else if (opts.duel) picker(root, go, opts); else setup();
      return () => { if (stop) stop(); };
    },
  };
})();
