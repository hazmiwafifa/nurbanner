# Panduan update website NUR BANNER

Versi terbaru: **v31** (29 Desember 2026)

## Aturan utama
Versi yang paling baru selalu yang ada di GitHub. Setiap mulai mengedit, ambil dulu dari sana, karena upload lewat halaman admin langsung mengubah GitHub.

## A. Membuat token GitHub
Tidak perlu token baru setiap update. Pakai token yang sama sampai masa berlakunya habis.

1. Login GitHub, klik foto profil, pilih **Settings**.
2. Menu paling bawah: **Developer settings** > **Personal access tokens** > **Fine-grained tokens**.
3. Klik **Generate new token**. Nama: `nurbanner-admin`. Expiration: 30 atau 90 hari.
4. **Repository access**: Only select repositories > `nurbanner`.
5. **Permissions** > Repository > **Contents**: Read and write.
6. **Generate token**, lalu salin ke pengelola kata sandi. Token hanya tampil sekali.

Jangan tulis token di file website atau kirim lewat chat. Kalau bocor, hapus (Revoke) di halaman yang sama.

## B. Update tampilan website (pakai Git)
Sekali saja di awal:

    git clone https://github.com/hazmiwafifa/nurbanner.git

Setiap update:

1. Masuk folder `nurbanner`, jalankan `git pull`.
2. Ekstrak zip terbaru, salin isinya ke folder `nurbanner` (timpa file lama).
   **Jangan salin** folder `.git`. Jika sudah pernah upload lewat admin, jangan timpa juga `dist/data/karya.json`.
3. Kirim ke GitHub:

       git add .
       git commit -m "Update website v31"
       git push

4. Jika diminta login, ikuti jendela login GitHub. Jika diminta password, tempel token.
5. Tunggu 1-3 menit, buka website, tekan Ctrl+F5.

## C. Update tanpa Git
Buka repo di GitHub > **Add file** > **Upload files**, seret file dan folder yang berubah, lalu **Commit changes**. Batas: 25 MB per file.

## D. Tambah, edit, hapus karya
Buka `https://hazmiwafifa.github.io/nurbanner/admin.html`, masukkan token.

## E. Yang sering diubah
| Mau ubah | File |
|---|---|
| Nomor WhatsApp, jam buka, harga | `dist/js/toko.js` |
| Kecepatan dan gerak galeri | `dist/js/pengaturan.js` |
| Warna dan bentuk tombol | `dist/css/tambahan.css` (bagian bawah) |
| Gradasi tombol, pesan, admin | `dist/css/glow.css` (baris `--g1 --g2 --g3`) |
| Warna dan gerak cahaya, aurora | `dist/js/cahaya-setelan.js` |
| Karya | halaman admin |

## Riwayat versi
- v31: ukuran gambar portfolio tetap berapa pun jumlah karya, karya sedikit tidak diulang, video reel, lingkaran sorot WhatsApp putih-hijau.
- v25: arus ramping dan simetris di hero, debu cahaya disimpan sebagai lapisan agar ringan.
- v24: ujung arus memudar halus di tepi layar.
- v23: serat arus melengkung, belokan dihaluskan.
- v22: arus memudar masuk, serat blur dan berpendar.
- v21: arus deras seperti sungai cahaya, butiran tersedot, judul kembali jadi tulisan biasa.
- v20: arus deras di hero dengan pusaran yang menyedot butiran.
- v19: judul dari butiran cahaya, mata pada huruf O, garis cahaya di setiap arus.
- v18: empat arus deras dengan lintasan masing-masing.
- v17: arus tersedot, butiran berjarak dari gambar, distorsi gambar, pengali volume, kategori admin berupa pilihan.
- v16: arus cahaya dari Latest Project, butiran mengikuti gambar, tidak terguncang saat scroll.
- v15: dua arus depan dan belakang teks, butiran kecil tanpa garis, PCB di kubus, kedip saat butiran masuk.
- v14: butiran cahaya berjejak dan jauh-dekat, garis PCB, setelan di dist/js/cahaya-setelan.js.
- v13: GSAP dan Three.js dimuat dari folder lokal (dist/js/vendor), tidak bergantung CDN.
- v12: tombol WhatsApp dan Google Maps dengan ikon morph di Home dan Cara pesan.
- v11: kedip saat pindah halaman diperbaiki, aurora section hanya di Services dan Contact.
- v10: blur di preview dihapus.
- v9: gradasi tombol mengikuti gerak kursor seperti "Lihat Portfolio".
- v8: aurora latar kembali persis seperti aslinya.
- v7: tombol seragam, tombol WhatsApp hijau, website diringankan.
- v6: jarak dan blur preview, morph garis, silang tebal, tampilan glow, tombol WhatsApp, aurora.
- v5: filter sama dengan galeri Semua, garis penunjuk morph, file pengaturan, gambar lebih ringan.
- v4: preview dengan garis jumlah karya, pesan WhatsApp, filter, halaman Cara pesan, edit dan hapus di admin.

- v32: kaca blur dan dropdown admin, kategori otomatis dan tambah kategori, menu kategori geser, saring beranimasi, gelombang tanpa lengkung.
