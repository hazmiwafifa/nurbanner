# Ingatan proyek NUR BANNER

## 29 Des 2026: scroll gallery (portfolio.html)
### Mau dikerjakan
- [ ] Ombak hanya saat scroll; saat diam semua kartu rata
- [ ] Tinggi ombak mengikuti kecepatan scroll
- [ ] Gerakan dan ombak lebih mulus
- [ ] Scroll bawah = galeri ke kanan, scroll atas = ke kiri
- Acuan: aristidebenoist.com. Hanya ubah portfolio.html dan file yang terhubung.

### Diselesaikan
- [x] Saat diam kartu rata dan seragam; ombak muncul hanya saat scroll/geser
- [x] Tinggi ombak mengikuti kecepatan, naik dan surut bertahap
- [x] Kartu melengkung menyambung (bukan diputar satu per satu)
- [x] Arah scroll dibalik sesuai permintaan
- File: portfolio.html, dist/js/portfolio3d.js, dist/js/pengaturan.js (setelan: ombakTinggi, ombakPeka, licin)
- Belum: cek tampilan di browser (laptop dan HP)

## Perbaikan tumpang tindih kartu saat ombak
- [x] Tiap kartu diberi lapisan kedalaman sendiri (dekat tengah di depan); bentuk ombak tidak berubah
- File: dist/js/portfolio3d.js, portfolio.html (v46)
- Belum: dicek oleh pemilik di laptop dan HP

## 1 Jan 2027: preview video (portfolio.html)
- [x] Scroll galeri dihaluskan (dikerjakan pemilik)
- [x] Tombol play muncul setelah gambar sampai di posisi preview, tidak lagi menempel di kartu lain
- [ ] Dicek pemilik di laptop dan HP
- Ukuran bintang: dist/css/tambahan.css (.p3d-bintang); jarak sebar: fungsi bintang() di dist/js/portfolio3d.js
