// Tarayıcı için yazılmış veri dosyaları window.X kullanır; Worker'da window yok.
globalThis.window = globalThis;
