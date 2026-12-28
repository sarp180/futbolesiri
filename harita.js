// Sitenin haritası: Semt 360° ve Futbol Haritası aynı altlığı kullanır (Leaflet katmanı olarak).
//   Harita.pin(renk) / Harita.flag() → tahmin iğnesi ve doğru yer iğnesi (L.marker simgesi)
//   Harita.layer(map, { labels }) → altlığı haritaya ekler. labels:false = yazısız (Futbol Haritası'nda şehir adı ipucu olur).
// Vektör harita: OpenFreeMap döşemeleri (OpenStreetMap verisi, anahtar istemez), çizim MapLibre GL ile, renkler salonun paletinden.
// Ekran kartı WebGL çizemiyorsa ya da harita 20 sn'de gelmezse resim döşemelerine döner; oyun haritasız kalmaz.
const Harita = (() => {
  // [adres, bütünlük özeti]: dosya değiştirilirse tarayıcı çalıştırmaz
  const SRC = [['https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.js', 'sha256-vpYzxNhw4m+zfxz+XFp3GBZnEUAD6hYgeseFDY2ordE='],
    ['https://unpkg.com/@maplibre/maplibre-gl-leaflet@0.1.4/leaflet-maplibre-gl.js', 'sha256-Hmz4yz61/ZCYeaob82o4P7UGyaWy27+rq85lopTdH8s=']];
  const KOYU = { land: '#22363a', soft: '#294146', green: '#24523f', water: '#143a57', build: '#2c474c', minor: '#5d7a7d', mid: '#93a7a0', main: '#d9a441', rail: '#3f585c', text: '#fdf6e6', dim: '#c6d3cd', halo: '#14211f', yer: '#8fd3a8', durak: '#9ccbff' };
  // Sahne düzeni açık renkli: harita da açık. Palet her harita kurulurken seçilir, düzen değişince yenisi doğru gelir.
  const ACIK = { land: '#ebe6f4', soft: '#e0d9ee', green: '#bfe5ba', water: '#9fd0f7', build: '#d8cfe8', minor: '#ffffff', mid: '#ffffff', main: '#ffc94a', rail: '#c9bfdc', text: '#17122e', dim: '#5a5278', halo: '#ffffff', yer: '#0f6b3f', durak: '#1c53a8' };
  const acik = () => !!(window.Sahne && Sahne.acik());

  let libs = null;
  const css = () => { if (document.getElementById('ml-css')) return; const l = document.createElement('link'); l.id = 'ml-css'; l.rel = 'stylesheet'; l.href = 'https://unpkg.com/maplibre-gl@4.7.1/dist/maplibre-gl.css'; l.integrity = 'sha256-V2sIX92Uh6ZaGSFTKMHghsB85b9toJtmazgG09AI2uk='; l.crossOrigin = 'anonymous'; document.head.append(l); };
  const load = () => libs || (css(), libs = SRC.reduce((p, [src, sri]) => p.then(() => new Promise((ok, no) => {
    const s = document.createElement('script'); s.src = src; s.integrity = sri; s.crossOrigin = 'anonymous'; s.onload = ok; s.onerror = () => { libs = null; no(new Error('Harita çizici yüklenemedi')); };
    document.head.append(s);
  })), Promise.resolve()));
  const webgl = () => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch (e) { return false; } };

  function style(labels) {
    const C = acik() ? ACIK : KOYU;
    const w = (...p) => ['interpolate', ['exponential', 1.5], ['zoom'], ...p];
    const cls = (...c) => ['in', ['get', 'class'], ['literal', c]];
    const fill = (id, src, color, filter, o) => Object.assign({ id, type: 'fill', source: 'm', 'source-layer': src, paint: { 'fill-color': color } }, filter ? { filter } : {}, o || {});
    const road = (id, color, width, filter, o) => Object.assign({ id, type: 'line', source: 'm', 'source-layer': 'transportation', filter, layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': color, 'line-width': width } }, o || {});
    const name = ['coalesce', ['get', 'name:tr'], ['get', 'name']];
    const text = (id, src, size, color, filter, o = {}) => ({ id, type: 'symbol', source: 'm', 'source-layer': src, filter, minzoom: o.min || 0,
      layout: Object.assign({ 'text-field': name, 'text-font': [o.bold ? 'Noto Sans Bold' : 'Noto Sans Regular'], 'text-size': size, 'text-max-width': 8 }, o.layout), paint: { 'text-color': color, 'text-halo-color': C.halo, 'text-halo-width': 1.6 } });
    const border = (level, width, opacity, min = 0) => ({ id: 'border' + level, type: 'line', source: 'm', 'source-layer': 'boundary', minzoom: min,
      filter: ['all', ['==', ['get', 'admin_level'], level], ['!=', ['get', 'maritime'], 1]], paint: { 'line-color': C.dim, 'line-width': width, 'line-opacity': opacity } });
    const base = layers => ({ version: 8, glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf', layers,
      sources: { m: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } } });
    const MAIN = ['motorway', 'trunk', 'primary'], MID = ['secondary', 'tertiary'];
    const layers = [
      { id: 'land', type: 'background', paint: { 'background-color': C.land } },
      fill('use', 'landuse', C.soft, cls('school', 'university', 'college', 'hospital', 'commercial', 'retail', 'industrial', 'stadium', 'military')),
      fill('wood', 'landcover', C.green, cls('wood', 'grass')), fill('park', 'park', C.green),
      fill('grave', 'landuse', C.green, cls('cemetery', 'pitch', 'playground')),
      fill('water', 'water', C.water),
      { id: 'river', type: 'line', source: 'm', 'source-layer': 'waterway', paint: { 'line-color': C.water, 'line-width': w(10, .6, 17, 5) } },
      fill('build', 'building', C.build, null, { minzoom: 15 }),
      road('rail', C.rail, w(12, 1, 18, 4), cls('rail', 'transit')),
      road('path', C.rail, w(14, .6, 18, 3), cls('path', 'pedestrian', 'service', 'track'), { minzoom: 14 }),
      road('minor', C.minor, w(12, .8, 15, 3.2, 18, 15), cls('minor', 'busway'), { minzoom: 11 }),
      road('mid', C.mid, w(10, .8, 15, 5, 18, 19), cls(...MID)),
      road('main', C.main, w(6, .7, 12, 2.6, 15, 6.5, 18, 22), cls(...MAIN)),
    ];
    // Yazısız dünya haritası: yol yok; sadece kara, deniz, ülke sınırı ve yaklaşınca il/eyalet sınırı
    if (!labels) return base(layers.filter(l => /^(land|wood|water|river)$/.test(l.id)).concat(border(2, w(3, 1, 8, 2.4), .85), border(4, w(5, .6, 8, 1.4), .4, 4.5)));
    layers.push(
      text('t-minor', 'transportation_name', w(15, 11, 18, 17), C.text, cls('minor'), { min: 15, layout: { 'symbol-placement': 'line' } }),
      text('t-road', 'transportation_name', w(12, 11.5, 18, 19), C.text, cls(...MAIN, ...MID), { min: 12, layout: { 'symbol-placement': 'line' } }),
      text('t-poi', 'poi', w(15, 11.5, 18, 15), C.yer, ['all', ['has', 'name'], ['<=', ['get', 'rank'], 25], cls('park', 'school', 'college', 'hospital', 'place_of_worship', 'stadium', 'cemetery', 'library', 'town_hall', 'police', 'grocery')], { min: 15.5 }),
      text('t-stop', 'poi', w(13, 12, 18, 17), C.durak, cls('railway'), { min: 13.5, bold: true }),
      text('t-water', 'water_name', 15, C.durak, ['has', 'name']),
      text('t-place', 'place', w(12, 13, 16, 20), C.text, cls('suburb', 'quarter', 'neighbourhood', 'village', 'town'), { bold: true }));
    return base(layers);
  }

  function layer(map, { labels = true } = {}) {
    const L = window.L;
    let gl = null, gone = false;
    map.attributionControl.setPrefix(false).addAttribution('© OpenStreetMap, OpenFreeMap');
    map.on('unload', () => { gone = true; });
    const raster = () => {
      if (gone) return;
      if (gl) { try { map.removeLayer(gl); } catch (e) {} gl = null; }
      map.getContainer().classList.add('raster'); // koyu ton CSS süzgeciyle (play.css)
      L.tileLayer(labels ? 'https://tile.openstreetmap.org/{z}/{x}/{y}.png' : 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}', { maxZoom: labels ? 19 : 12, attribution: labels ? '' : 'Tiles © Esri' }).addTo(map);
    };
    if (!webgl()) return raster();
    const seen = new Promise(ok => map.whenReady(ok)); // görünüm (merkez, yakınlık) verilmeden vektör katman kurulamaz
    Promise.all([load(), seen]).then(() => {
      if (gone) return;
      gl = L.maplibreGL({ style: style(labels), interactive: false, attributionControl: false });
      // Eklentinin kendi _transitionEnd'i, harita o kare içinde kapatılırsa hata verir; aynı iş, kapanma kontrolüyle
      gl._transitionEnd = function () {
        L.Util.requestAnimFrame(function () {
          const m = this._map, g = this._glMap;
          if (!m || !g) return;
          const zoom = m.getZoom(), center = m.getCenter(), offset = m.latLngToContainerPoint(m.getBounds().getNorthWest());
          this._resizeContainer();
          L.DomUtil.setTransform(g._actualCanvas, offset, 1);
          g.once('moveend', () => this._zoomEnd());
          g.jumpTo({ center, zoom: zoom - 1 });
        }, this);
      };
      gl.addTo(map);
      const m = gl.getMaplibreMap(), late = setTimeout(raster, 20000);
      m.once('load', () => clearTimeout(late));
      map.on('unload', () => clearTimeout(late));
    }).catch(raster);
  }
  // İğne işaretleri: pin = tahmin (oyuncunun rengi), flag = doğru yer (yeşil, onay işaretli)
  const mark = (color, inner, cls = '') => window.L.divIcon({ className: 'geo-mk ' + cls, iconSize: [40, 52], iconAnchor: [20, 50],
    html: '<svg viewBox="0 0 40 52" aria-hidden="true"><path d="M20 50C15 38 4 32 4 19a16 16 0 0 1 32 0C36 32 25 38 20 50Z" fill="' + color + '" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>' + inner + '</svg>' });
  const pin = (color = '#ff4f5e') => mark(color, '<circle cx="20" cy="19" r="6" fill="#fff"/>');
  const flag = () => mark('#1f9d57', '<path d="m12.5 19.5 5 5 10-11" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>', 'geo-true-mk');
  // warm: çiziciyi oyun ekranı açılmadan indirir, harita beklemeden gelir
  return { layer, pin, flag, acik, warm: () => { if (webgl()) load().catch(() => {}); } };
})();
