// Tambah kategori, dan kategori terisi otomatis dari bentuk file (tetap bisa diubah)
(function () {
  const pilih = f.elements.kategori;
  const tambah = (nama) => { if (nama && ![...pilih.options].some((o) => o.value.toLowerCase() === nama.toLowerCase())) pilih.add(new Option(nama)); };
  tambah("Stiker");
  fetch("dist/data/karya.json", { cache: "no-store" }).then((r) => r.json()).then((d) => d.forEach((k) => tambah(k.kategori))).catch(() => {});
  const wadah = document.createElement("div");
  wadah.className = "tambah-kategori";
  wadah.innerHTML = '<input type="text" maxlength="30" placeholder="Kategori baru"><button type="button">+ Tambah</button>';
  pilih.closest("label").after(wadah);
  const isi = wadah.firstChild;
  const simpanBaru = () => { const n = isi.value.trim(); if (!n) return; tambah(n); pilih.value = [...pilih.options].find((o) => o.value.toLowerCase() === n.toLowerCase()).value; isi.value = ""; };
  wadah.lastChild.onclick = simpanBaru;
  isi.onkeydown = (e) => { if (e.key === "Enter") { e.preventDefault(); simpanBaru(); } };
  f.elements.berkas.onchange = async () => {
    const file = f.elements.berkas.files[0];
    if (!file) return;
    if (file.type.startsWith("video/")) return void (pilih.value = "Video reel");
    const g = await createImageBitmap(file), r = g.height / g.width; // tinggi dibanding lebar
    pilih.value = r >= 1.6 ? "Banner vertikal" : r <= 0.65 ? "Banner horizontal" : r >= 0.9 && r <= 1.3 ? "Konten media sosial" : "Poster promosi";
  };
  // daftar lama: pastikan kategori karya yang diedit tersedia
  document.getElementById("daftar").addEventListener("click", () => fetch("dist/data/karya.json").then((r) => r.json()).then((d) => d.forEach((k) => tambah(k.kategori))), true);
})();
