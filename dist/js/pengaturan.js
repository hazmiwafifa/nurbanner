// PENGATURAN ANIMASI GALERI. Ubah angkanya, simpan, lalu muat ulang halaman.
export const SETEL = {
  licin: 0.93,        // scroll: 0.90 cepat berhenti, 0.97 sangat licin
  lebarStrip: 0.29,   // lebar gambar di samping (bagian dari tingginya)
  sela: 12,            // jarak antar gambar di komputer (px)
  selaHp: 8,          // sama, untuk HP
  radiusFokus: 6.7,   // lebar ombak ke tiap sisi, dalam satuan karya (kecil = sempit)
  warnaDiam: 0,       // warna saat diam (0 = abu-abu, 0.6 = gambar tengah berwarna)
  kedalaman: 0.46,    // TINGGI ombak: seberapa maju ke depan (0 = rata, 0.46 = karya tengah 1.85x)
  miring: 0.82,        // kemiringan 3D mengikuti lereng ombak (1 = pas lereng, 0 = tidak miring)
  asimetri: 0,        // beda lereng kiri kanan (0 = sama)
  putarArah: 0.28,    // putaran SEMUA karya searah scroll, radian saat ombak penuh (0 = mati)
  putarPinggir: 0.45, // pinggir sisi belakang arah gerak (geser ke kiri = pinggir KANAN)
  putarPinggirDepan: 0.95, // pinggir sisi depan arah gerak (geser ke kiri = pinggir KIRI)
  peka: 17,           // makin kecil, ombak makin mudah tinggi
  naik: 9,            // kecepatan ombak muncul
  turun: 8,           // kecepatan ombak mereda (kecil = lebih lembut)
  kuatScroll: 0.4,    // jarak geser tiap scroll
  tinggiLayar: 0.33,  // tinggi gambar di komputer saat diam (0.33 = 33% layar)
  tinggiHp: 0.4,      // tinggi gambar di HP saat diam
  celah: 0.08,        // jarak antar karya saat preview (bagian dari lebar layar)
  celahHp: 0.1,       // sama, untuk HP
  hoverNaik: 0.07,    // gambar meninggi saat disorot (0 = mati)
  durasiBuka: 1.1,    // detik, membuka dan menutup preview
  durasiGeser: 0.9,   // detik, pindah antar karya
  lembut: 0.26,      // besar = luncuran lebih panjang dan lembut
  lajuPenuh: 900,  // kecil = gelombang lebih mudah tinggi
  gerak: "expo.inOut" // jenis easing GSAP
};
