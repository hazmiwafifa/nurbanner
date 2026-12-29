// Penampil error. Hanya muncul di komputer sendiri, atau di github.io bila alamatnya diberi ?cek
(function () {
  if (location.hostname.endsWith("github.io") && !location.search.includes("cek")) return;
  const daftar = [];
  function catat(pesan) {
    daftar.push(pesan);
    let kotak = document.getElementById("nb-cek");
    if (!kotak) {
      kotak = document.createElement("pre");
      kotak.id = "nb-cek";
      kotak.style.cssText = "position:fixed;left:8px;right:8px;bottom:8px;max-height:40vh;overflow:auto;z-index:2000000;margin:0;padding:10px;background:#b00020;color:#fff;font:12px monospace;white-space:pre-wrap";
      document.documentElement.appendChild(kotak);
    }
    kotak.textContent = "ERROR (kirim screenshot kotak ini):\n" + daftar.join("\n");
  }
  // capture = true agar file yang gagal dimuat juga tertangkap
  addEventListener("error", (e) => {
    const el = e.target;
    if (el && el !== window && el.tagName === "SCRIPT") catat("Gagal dimuat: " + el.src);
    else if (e.message) catat(e.message + "  @ " + String(e.filename).split("/").pop() + ":" + e.lineno);
  }, true);
})();
