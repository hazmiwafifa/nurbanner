// PENGATURAN ANIMASI GALERI. Ubah angkanya, simpan, lalu muat ulang halaman.
export const SETEL = {
  licin: 0.93,        // scroll: 0.90 cepat berhenti, 0.97 sangat licin
  lebarStrip: 0.22,   // lebar gambar di samping (bagian dari tingginya)
  sela: 8,            // jarak antar gambar di komputer (px)
  selaHp: 5,          // sama, untuk HP
  radiusFokus: 3.5,   // lebar ombak, dalam satuan kartu (2 = sempit, 5 = lebar)
  besarLebar: 0.45,   // tambahan lebar gambar tengah saat ombak penuh (0.45 = 45%)
  besarTinggi: 0.26,  // tambahan tinggi gambar tengah saat ombak penuh
  warnaDiam: 0,       // warna saat diam (0 = abu-abu, 0.6 = gambar tengah berwarna)
  peka: 11,           // makin kecil, ombak makin mudah tinggi
  naik: 9,            // kecepatan ombak muncul
  turun: 4,           // kecepatan ombak mereda (kecil = lebih lembut)
  kuatScroll: 1.2,    // jarak geser tiap scroll
  tinggiLayar: 0.48,  // tinggi gambar di komputer saat diam (0.48 = 48% layar)
  tinggiHp: 0.4,      // tinggi gambar di HP saat diam
  celah: 0.08,        // jarak antar karya saat preview (bagian dari lebar layar)
  celahHp: 0.1,       // sama, untuk HP
  hoverNaik: 0.07,    // gambar meninggi saat disorot (0 = mati)
  durasiBuka: 1.1,    // detik, membuka dan menutup preview
  durasiGeser: 0.9,   // detik, pindah antar karya
  gerak: "expo.inOut" // jenis easing GSAP
};
