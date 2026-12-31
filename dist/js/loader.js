// Loader pembukaan: 3 titik -> garis -> logo R -> mesin mencetak banner -> tirai terbuka.
// Semua gerak memakai GSAP dengan ease in-out. File ini harus dimuat SETELAH script.js.
document.addEventListener("DOMContentLoaded", () => {
  const loader = document.getElementById("nb-loader");
  if (!loader) return;

  const beriTahuHalamanSiap = () => window.dispatchEvent(new Event("nur-page-ready"));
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

  const titik = gsap.utils.toArray("#bpDots circle");
  const logo = document.getElementById("bpLogoR");
  const bentukR = logo.getAttribute("d");
  logo.setAttribute("d", "M76 95 L304 95 L304 113 L76 113 Z"); // mulai dari bentuk garis

  // Timeline digerakkan manual, karena globalTimeline sedang dijeda.
  const tl = gsap.timeline({ paused: true });

  // 1. Tiga titik bergelombang
  titik.forEach((t, i) => {
    tl.to(t, { attr: { cy: 89 }, duration: 0.34, ease: "sine.inOut", yoyo: true, repeat: 1 }, i * 0.13);
  });

  // 2. Titik menyatu, memanjang jadi garis
  tl.addLabel("satu", 0.98)
    .to(titik, { attr: { cx: 190, r: 9 }, duration: 0.55, ease: "power3.inOut" }, "satu")
    .set("#bpBar", { opacity: 1 }, "satu+=0.4")
    .set("#bpDots", { opacity: 0 }, "satu+=0.55")
    .to("#bpBar", { attr: { x: 76, width: 228, rx: 0 }, duration: 0.7, ease: "expo.inOut" }, "satu+=0.45");

  // 3. Garis berubah bentuk jadi logo R, lubang cetak dan gulungan muncul
  tl.addLabel("huruf", "satu+=1.15")
    .set(logo, { opacity: 1 }, "huruf")
    .set("#bpBar", { opacity: 0 }, "huruf")
    .to(logo, { morphSVG: bentukR, duration: 0.9, ease: "expo.inOut" }, "huruf")
    .to("#bpSlotIn", { opacity: 1, duration: 0.45, ease: "sine.inOut" }, "huruf+=0.6")
    .fromTo("#bpRoll", { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, ease: "power3.inOut", immediateRender: false }, "huruf+=0.5");

  // 4. Kepala cetak bergerak, banner keluar perlahan
  tl.addLabel("cetak", "huruf+=0.95")
    .to("#bpHead", { x: 150, duration: 0.5, ease: "sine.inOut", yoyo: true, repeat: 3 }, "cetak")
    .set("#bpSheet", { opacity: 1 }, "cetak")
    .fromTo("#bpSheet", { y: -115 }, { y: 0, duration: 1.7, ease: "power2.inOut", immediateRender: false }, "cetak+=0.15")
    .to("#bpLip", { opacity: 1, duration: 0.6, ease: "sine.inOut" }, "cetak+=0.3");

  // Melayang halus selama logo tampil
  tl.to("#bpFloat", { y: -5, duration: 0.85, ease: "sine.inOut", yoyo: true, repeat: 3 }, "huruf");

  // 5. Logo memudar, tirai terbuka
  tl.addLabel("keluar", "cetak+=2.15")
    .to("#nb-logo", { scale: 1.08, autoAlpha: 0, duration: 0.6, ease: "power2.inOut", transformOrigin: "50% 50%" }, "keluar")
    .addLabel("buka", "keluar+=0.4")
    .to(".nb-atas", { yPercent: -100, duration: 1.15, ease: "expo.inOut" }, "buka")
    .to(".nb-bawah", { yPercent: 100, duration: 1.15, ease: "expo.inOut" }, "buka");

  const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (tenang) tl.seek("keluar"); // gerak dikurangi: langsung tampilkan logo lalu buka

  const buka = tl.labels.buka + 0.35;
  let waktu = tl.time(), lalu = null, halamanJalan = false;

  function frame(ms) {
    // lompatan dibatasi: saat browser tersendat, animasi melambat dan tidak melompat
    if (lalu !== null) waktu += Math.min((ms - lalu) / 1000, 1 / 30);
    lalu = ms;
    tl.time(Math.min(waktu, tl.duration()));
    if (!halamanJalan && waktu >= buka) {
      halamanJalan = true;
      document.documentElement.classList.remove("is-loading");
      gsap.globalTimeline.play(); // animasi asli halaman mulai di sini
    }
    if (waktu < tl.duration()) requestAnimationFrame(frame);
    else {
      loader.remove();
      window.ScrollTrigger && ScrollTrigger.refresh();
      beriTahuHalamanSiap();
    }
  }
  // Pengaman CSS 12 detik diganti pengaman skrip, sesuai lama animasi
  loader.style.animation = "none";
  setTimeout(() => {
    if (!loader.isConnected) return;
    loader.remove();
    document.documentElement.classList.remove("is-loading");
    gsap.globalTimeline.play();
    beriTahuHalamanSiap();
  }, 20000);
  requestAnimationFrame(frame);
});
