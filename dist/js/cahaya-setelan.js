// SEMUA SETELAN CAHAYA. Ubah angka/warna, simpan, lalu muat ulang (Ctrl+F5).
window.CAHAYA = {
  volume: { jumlah: 1, ukuran: 1, terang: 1 }, // PENGALI semua butiran: 2 = dua kali, 0.5 = setengah
  // DETAK JANTUNG: dipakai garis cahaya, bulatan biru, dan garis tengah sekaligus
  denyut: { periode: 2 },  // detik per satu detak (dug-dug)
  sedot: { mulai: 0.3, transisi: 0.3 }, // bagian jalur tempat arus mulai menyempit (0..1)
  distorsiGambar: { kuat: 0.00006, maks: 0.14 }, // 0 = gambar tidak terdistorsi
  scrollHalus: 0.45,       // detik; makin besar makin pelan dan lembut saat scroll
  aurora: { biru: "#1f6bff", merah: "#e53122", persenMerah: 30, kecepatan: 0.7, kuat: 1 }, // asap: kuat = terang, kecepatan = arus saat mouse diam
  bola: {                  // Bola 1: hanya bergoyang (dikelilingi kubus dan garis PCB)
    warna: "#1f64ff", warnaInti: "#b9e8ff",
    ukuran: 0.085, terang: 1.25, butiran: 90,
    bersih: 2,            // radius area bersih dari arus di sekitar inti (satuan jari-jari)
    goyang: 4,             // jarak goyang (px)
    lamaGoyang: 6,         // detik per satu goyangan
  },
  kubus: { jumlah: 8, warna: "#3c82ff", kilau: "#ebfaff", ukuran: 0.36, jarak: 2.1, putaran: 0.25 },
  pcb: { warna: "#8fd8ff", tebal: 1, terang: 0.6, lamaPulsa: 3 },
  butiran: {               // Bola 2: arus titik cahaya menuju bola di Vision
    warna: ["#ffffff", "#bfe6ff", "#6fb8ff"],
    jumlah: 120, jumlahHp: 55,  // per arus (ada dua: depan dan belakang teks)
    ukuranMin: 1, ukuranMax: 4.5, terang: 1,
    kecepatan: 0.035,      // bagian jalur per detik
    percepatan: 0.8,       // 0 = rata, 1 = pelan di atas lalu sangat kencang di bawah
    sebaran: 0.14,         // jarak mencar di bagian atas
    goyang: 8, lamaGoyang: 7,
    kelip: 0.2, lamaKelip: 4,
    regang: 0,             // seberapa memanjang saat cepat (0 = selalu bulat)
    regangMulai: 80,       // px per detik, di bawah ini tetap bulat
    regangMaks: 1.4,
    kedipKuat: 0.12,       // terang kedipan saat butiran masuk ke bola
    kedipMaks: 1.1,        // batas terang saat banyak butiran masuk bersamaan
    kedipLama: 1.2,        // detik, lama kedipan memudar
    fokus: 0.7, blur: 2.6,
    // Jalur [x, y] di layar Home: 0 = kiri/atas, 1 = kanan/bawah
    jalurDepan: [[-0.08, -0.1], [0.07, 0.27], [0.22, 0.54], [0.36, 0.72], [0.5, 0.83], [0.64, 0.93]],
    jalurBelakang: [[1.08, -0.1], [0.93, 0.27], [0.78, 0.54], [0.64, 0.72], [0.5, 0.83], [0.36, 0.93]],
    diAbout: [[0.5, 0.16], [0.6, 0.34]],  // titik belok di section Vision sebelum masuk bola
  },
  arusDeras: {             // beberapa arus menuju bola, masing-masing satu lintasan
    jumlah: 300, jumlahHp: 120, // serat per arus
    kecepatan: 0.07,       // makin besar makin deras
    percepatan: 0.7,       // 0 = rata, 1 = pelan di awal lalu sangat deras
    lebar: 18,             // lebar arus di bagian awal (px)
    lengkungan: 0.75,      // makin kecil makin rapat belokan di sekitar bola (1 = asli)
    // depan: true = di depan teks/objek. lingkar: [x, y] dari bola, satuan jari-jari
    jalur: [
      { depan: false, awal: [[0, 2.8], [0.3, 2.1]],   // dari kiri
        lingkar: [[-5, 1.6], [-1.4, 1.5], [1.5, 1.7], [1.4, 2.7], [-0.9, 2.8], [-2, 2], [-2, 1.1], [-1.3, 0.5]] },
      { depan: false, awal: [[1, 4.7]],               // dari kanan
        lingkar: [[3, 4.8], [-1, 4.1], [-2.7, 3.4], [-3.4, 1.8], [-2.8, 0.5], [-1.4, -0.15], [0.35, -0.35], [1.3, 0.1], [1.2, 1], [0.5, 1.4], [-0.7, 1.3], [-0.9, 0.5]] },
      { depan: true,                                  // kanan bawah: dekat (besar) lalu menjauh
        port: [[1.08, 1.08], [0.9, 0.96], [0.75, 0.93], [0.69, 0.8], [0.72, 0.69], [0.82, 0.62], [0.87, 0.45], [0.84, 0.18]],
        akhir: [[2.75, 0.6], [1.6, 0.8], [0.5, 0.4]] },
      { depan: false,                                 // kiri: dekat (besar) lalu menjauh
        port: [[-0.08, 1.0], [0.0, 0.66], [0.05, 0.38], [0.14, 0.32], [0.23, 0.37], [0.31, 0.35], [0.38, 0.2], [0.41, 0.0]],
        akhir: [[-0.9, 2.5], [-0.25, 1]] },
    ],
  },
  ikutGambar: {            // butiran yang menempel pada gambar portfolio
    perGambar: 7, perGambarHp: 3,
    jarak: 46,             // jarak dari tepi gambar (px)
    kejar: 0.35,           // detik, makin besar makin tertinggal di belakang gambar
    apung: 7,              // jarak melayang (px)
    putaran: 0.5,          // kecepatan berputar saat diam
    ukuran: 1.2,
  },
  garisCahaya: {           // dua garis panjang di setiap arus
    warna: ["#9fe8ff", "#6fb8ff"],
    panjang: 0.2,          // bagian dari panjang jalur
    tebal: 2, terang: 0.4,
    lama: 5,               // detik sekali lewat
    jeda: 0.6,             // jeda sebelum mengulang
  },
  aliran: {                // ARUS DERAS (hero dan Vision)
    warna: ["#2f7dff", "#4d8dff", "#5fb6ff", "#3a8bff", "#ff2f48"], // pendar: 4 biru + 1 merah = 80% : 20%
    inti: { tebal: 0.3, terang: 0.45 }, // garis putih di tengah serat (sebelumnya 0.75 dan 0.75)
    warnaPendar: "#5fb6ff",
    bayangan: { warna: "#1f6bff", terang: 0.8, denyut: 0.28 }, // glow biru di belakang arus
    ujung: ["#2f7dff", "#ffffff"], // bola kecil di ujung tiap garis: biru dan putih saja
    jumlah: 360, jumlahHp: 150, // serat per arus di hero
    lebar: 48,             // lebar arus di bagian atas (px), menyempit ke bola
    panjang: 0.11,         // panjang serat (bagian dari jalur)
    kecepatan: 0.14,       // makin besar makin deras
    terang: 0.9,
    pendar: 0.3,           // terang kabut lembut pengisi arus
    lengkung: 14,          // makin besar belokan arus makin halus
    panjangMaks: 220,      // panjang serat paling panjang (px)
    tepi: 16,              // lebar pudar di tepi kiri, kanan, atas layar (%)
    debu: false,            // true = tampilkan lagi butiran diam
    pudar: 0.36,            // bagian awal arus yang muncul perlahan (fade in)
    lepas: 90, lepasHp: 40,   // butiran yang melayang di sekitar arus
    radiusSedot: 110,      // jarak mulai tersedot (px)
    hisapAwal: 0.05,       // kecepatan awal setelah tersedot
    tarik: 0,            // tambahan memanjang saat terseret
  },
};
// Kurva detak (0..1) untuk fase p (0..1): dug kuat, lalu dug kedua yang lebih lembut
window.DENYUT = (p) => {
  const halus = (v) => { v = Math.max(0, Math.min(1, v)); return v * v * v * (v * (v * 6 - 15) + 10); };
  const pukul = (awal, naik, turun) => (p < awal ? 0 : p < awal + naik ? halus((p - awal) / naik) : 1 - halus((p - awal - naik) / turun));
  return Math.max(pukul(0, 0.14, 0.36), 0.6 * pukul(0.24, 0.13, 0.5));
};
