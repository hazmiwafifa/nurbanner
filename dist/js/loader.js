// Loader: logo morph -> transisi cahaya -> animasi GSAP halaman dimulai.
// File ini harus dimuat SETELAH script.js.
document.addEventListener("DOMContentLoaded", () => {
  const loader = document.getElementById("nb-loader");
  if (!loader) return;

  const beriTahuHalamanSiap = () => {
    window.dispatchEvent(new Event("nur-page-ready"));
  };

  const selesaiPaksa = () => {
    loader.remove();
    document.documentElement.classList.remove("is-loading");
    beriTahuHalamanSiap();
  };
  // Loading awal saja: dilewati jika datang dari halaman lain di situs ini
  if (sessionStorage.getItem("nurTransitionArrival") === "1") return selesaiPaksa();
  if (!window.gsap || !window.MorphSVGPlugin) return selesaiPaksa();
  gsap.registerPlugin(MorphSVGPlugin);

  // Tahan semua animasi halaman (dari script.js) sampai loader selesai.
  gsap.globalTimeline.pause();
  window.scrollTo(0, 0);

  const huruf = gsap.utils.toArray("#nb-logo path");
  const merah = huruf.filter((p) => p.dataset.huruf === "red");
  const putih = huruf.filter((p) => p.dataset.huruf !== "red");

  const bintang = (x, y, r) =>
    `M${x},${y - r}Q${x},${y} ${x + r},${y}Q${x},${y} ${x},${y + r}` +
    `Q${x},${y} ${x - r},${y}Q${x},${y} ${x},${y - r}Z`;

  // Timeline ini digerakkan manual, karena globalTimeline sedang dijeda.
  const tl = gsap.timeline({ paused: true });

  // 1. Bintang di tengah berubah menjadi huruf R merah
  merah.forEach((p) => {
    const asli = p.getAttribute("d");
    p.setAttribute("d", bintang(540, 238, 110));
    gsap.set(p, { transformOrigin: "50% 50%" });
    tl.fromTo(p, { fillOpacity: 0, scale: 0, rotation: -180 },
      { fillOpacity: 1, scale: 1, rotation: 0, duration: 0.6, ease: "back.out(1.7)", immediateRender: false }, 0)
      .to(p, { morphSVG: asli, duration: 0.9, ease: "expo.inOut" }, 0.55);
  });

  // 2. Huruf putih morph dari bintang-bintang kecil
  putih.forEach((p, i) => {
    const asli = p.getAttribute("d");
    p.setAttribute("d", bintang(+p.dataset.x, +p.dataset.y, 26));
    const mulai = 1.0 + i * 0.07;
    tl.to(p, { fillOpacity: 1, duration: 0.25 }, mulai)
      .to(p, { morphSVG: asli, duration: 0.75, ease: "power3.inOut" }, mulai + 0.1);
  });

  // 3. Transisi cahaya
  tl.to("#nb-beam", { opacity: 1, scaleX: 1, duration: 0.55, ease: "power3.inOut" }, 2.55)
    .to("#nb-logo", { scale: 1.12, filter: "brightness(2) drop-shadow(0 0 24px #65ddff)", duration: 0.5, ease: "power2.in" }, 2.65)
    .to("#nb-flash", { opacity: 1, duration: 0.3, ease: "power2.in" }, 2.95)
    .to("#nb-beam", { scaleY: 40, opacity: 0, duration: 0.45 }, 3.05)
    .set("#nb-logo", { autoAlpha: 0 }, 3.25)
    .addLabel("buka", 3.25)
    .to(".nb-atas", { yPercent: -100, duration: 0.9, ease: "expo.inOut" }, "buka")
    .to(".nb-bawah", { yPercent: 100, duration: 0.9, ease: "expo.inOut" }, "buka")
    .to("#nb-flash", { opacity: 0, duration: 0.9, ease: "power2.out" }, "buka");

  // 0. Mesin cetak -> printer -> kertas -> desain -> bintang, lalu huruf R
  const ikon = [
    "M420 180H660V270H420ZM450 270H630V330H450ZM440 150H640V180H440Z", // mesin cetak banner
    "M480 140H600V190H480ZM440 190H640V290H600V260H480V290H440ZM480 260H600V340H480Z", // printer
    "M470 130H575L610 165V210V345H470ZM495 200H585V215H495ZM495 250H585V265H495Z", // kertas
    "M540 120L615 250L575 310H505L465 250ZM533 140V240H547V140ZM505 325H575V350H505Z", // pena desain
    bintang(540, 238, 110),
  ];
  const bentuk = document.createElementNS("http://www.w3.org/2000/svg", "path");
  bentuk.setAttribute("d", ikon[0]);
  bentuk.setAttribute("fill", "#f3f3f3");
  bentuk.setAttribute("fill-rule", "evenodd");
  document.getElementById("nb-logo").appendChild(bentuk);
  const LANGKAH = 0.55, AWAL = LANGKAH * ikon.length;
  tl.shiftChildren(AWAL, true);
  tl.fromTo(bentuk, { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0);
  ikon.slice(1).forEach((d, i) =>
    tl.to(bentuk, { morphSVG: d, duration: 0.4, ease: "power2.inOut" }, LANGKAH * (i + 1) - 0.25));
  tl.to(bentuk, { fill: "#e53122", opacity: 0, duration: 0.3 }, AWAL);

  const buka = tl.labels.buka + 0.25;
  let awal = null, halamanJalan = false;

  function frame(ms) {
    if (awal === null) awal = ms;
    const t = (ms - awal) / 1000;
    tl.time(Math.min(t, tl.duration()));
    if (!halamanJalan && t >= buka) {
      halamanJalan = true;
      document.documentElement.classList.remove("is-loading");
      gsap.globalTimeline.play(); // animasi asli halaman mulai di sini
    }
    if (t < tl.duration()) requestAnimationFrame(frame);
    else {
      loader.remove();
      window.ScrollTrigger && ScrollTrigger.refresh();
      beriTahuHalamanSiap();
    }
  }
  requestAnimationFrame(frame);
});
