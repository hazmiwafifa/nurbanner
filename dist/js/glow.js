// Gradasi tombol, meniru "Lihat Portfolio" (script.js):
// muncul di titik masuk kursor, mengikuti gerak kursor, mengecil di titik keluar.
const TOMBOL = ".btn-glow, .p3d-nav button";
function arahkan(b, e, durasi, keluar) {
  const r = b.getBoundingClientRect();
  const persen = (v, maks) => {
    let p = Math.min(100, Math.max(0, (v / maks) * 100));
    if (keluar) p = p > 90 ? p + 20 : p < 10 ? p - 20 : p;
    return p + "%";
  };
  b.style.setProperty("--d", durasi + "s");
  b.style.setProperty("--x", persen(e.clientX - r.left, r.width));
  b.style.setProperty("--y", persen(e.clientY - r.top, r.height));
}
document.addEventListener("pointerover", (e) => {
  const b = e.target.closest(TOMBOL);
  if (!b || b.contains(e.relatedTarget)) return;
  arahkan(b, e, 0); // pindah ke titik masuk tanpa animasi
  void getComputedStyle(b.querySelector(".p3d-nav-flair") || b, "::before").left;
  b.classList.add("flair-on");
});
document.addEventListener("pointermove", (e) => {
  const b = e.target.closest(TOMBOL);
  if (b) arahkan(b, e, 0.4);
});
document.addEventListener("pointerout", (e) => {
  const b = e.target.closest(TOMBOL);
  if (!b || b.contains(e.relatedTarget)) return;
  arahkan(b, e, 0.3, true);
  b.classList.remove("flair-on");
});
// Ikon panah (berubah menjadi plus saat disorot) untuk tombol besar tanpa ikon
document.querySelectorAll(".btn-glow:not(.btn-kecil)").forEach((b) => {
  if (!b.querySelector("svg")) b.insertAdjacentHTML("beforeend", '<svg class="panah" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M12 5l7 7l-7 7"/></svg>');
});
