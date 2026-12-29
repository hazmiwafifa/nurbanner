// Kilat horizontal di lapisan atas bulatan biru hero. Posisinya terkunci di tengah; hanya membesar-mengecil dan memudar.
(function () {
  const bulat = document.getElementById("gradasibmud");
  if (!window.gsap || !bulat) return;
  const lama = document.getElementById("gradasibmud3");
  if (lama) lama.style.display = "none"; // gambar kilat lama diganti
  const kilat = document.createElement("div");
  kilat.setAttribute("aria-hidden", "true");
  kilat.style.cssText = "position:absolute;width:min(70vw,980px);height:44px;z-index:-8;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(50% 3px at 50% 50%,#fff,#9fe8ff 30%,transparent 100%),radial-gradient(26% 50% at 50% 50%,#c8f4ffcc,#5fd0ff55 45%,transparent 100%)";
  bulat.after(kilat);
  const pasang = () => {
    kilat.style.left = bulat.offsetLeft + bulat.offsetWidth / 2 - kilat.offsetWidth / 2 + "px";
    kilat.style.top = bulat.offsetTop + bulat.offsetHeight / 2 - kilat.offsetHeight / 2 + "px";
  };
  addEventListener("resize", pasang);
  addEventListener("load", pasang);
  pasang();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !window.DENYUT) return;
  const periode = window.CAHAYA.denyut.periode * 1000;
  // startTime 0 = jam yang sama dengan garis cahaya, jadi detaknya selalu serempak
  const detak = (el, bingkai) => {
    if (!el) return;
    el.style.animation = "none";
    el.animate(Array.from({ length: 101 }, (_, i) => bingkai(i / 100)), { duration: periode, iterations: Infinity }).startTime = 0;
  };
  ["gradasibmud", "gradasibmud1"].forEach((id) =>
    detak(document.getElementById(id), (p) => ({ opacity: 0.45 + 0.55 * window.DENYUT(p), scale: String(0.94 + 0.12 * window.DENYUT(p)) })));
  // garis tengah: dari nol, melesat penuh, lalu hilang kembali ke nol
  const tajam = (v) => (v < 0.5 ? 16 * v ** 5 : 1 - (-2 * v + 2) ** 5 / 2);
  detak(kilat, (p) => {
    const v = p < 0.28 ? tajam(p / 0.28) : p < 0.8 ? 1 - tajam((p - 0.28) / 0.52) : 0;
    return { opacity: Math.sqrt(v), scale: `${v} ${0.35 + 0.65 * v}` };
  });
})();
