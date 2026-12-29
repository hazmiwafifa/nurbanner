// PENGATURAN ANIMASI GALERI. Ubah angkanya, simpan, lalu muat ulang halaman.
export const SETEL = {
  licin: 0.93,        // scroll: 0.90 cepat berhenti, 0.97 sangat licin
  lebarStrip: 0.22,   // lebar gambar di samping (bagian dari tingginya)
  sela: 8,            // jarak antar gambar di komputer (px)
  selaHp: 5,          // sama, untuk HP
  radiusFokus: 2,     // jangkauan area fokus (2 = hanya 3-4 gambar tengah)
  besarLebar: 0,        // tambahan lebar gambar tengah (0.9 = 90%)
  besarTinggi: 0,     // tambahan tinggi gambar tengah
  ombakTinggi: 0.18,  // kecembungan maksimum (0.18 = tengah membesar kira-kira 22%)
  ombakPeka: 22,      // makin kecil, ombak makin cepat membesar
  tinggiLayar: 0.44,  // tinggi gambar samping di komputer (0.44 = 44% layar)
  tinggiHp: 0.38,     // tinggi gambar samping di HP
  celah: 0.08,        // jarak antar karya saat preview (bagian dari lebar layar)
  celahHp: 0.1,       // sama, untuk HP
  hoverNaik: 0.07,    // gambar meninggi saat disorot (0 = mati)
  durasiBuka: 1.1,    // detik, membuka dan menutup preview
  durasiGeser: 0.9,   // detik, pindah antar karya
  gerak: "expo.inOut" // jenis easing GSAP
};
