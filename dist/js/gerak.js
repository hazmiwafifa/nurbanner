(function () {
  if (!window.gsap) return;
  const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  // tombol: kilat biru mengikuti kursor, panah bergeser
  const pasangKilat = () =>
  $$(".halaman-glow .pil, .pil.cara-pesan").forEach((b) => {
      const k = Object.assign(document.createElement("span"), { className: "kilat" }); b.prepend(k);
      const posisi = (e) => { const r = b.getBoundingClientRect(); return { xPercent: ((e.clientX - r.left) / r.width) * 100, yPercent: ((e.clientY - r.top) / r.height) * 100 }; };
      b.addEventListener("pointerenter", (e) => { gsap.set(k, posisi(e)); gsap.to(k, { scale: 1, duration: 0.4, ease: "power2.out", overwrite: "auto" }); });
      b.addEventListener("pointermove", (e) => gsap.to(k, { ...posisi(e), duration: 0.4, ease: "power2" }));
      b.addEventListener("pointerleave", (e) => gsap.to(k, { ...posisi(e), scale: 0, duration: 0.3, overwrite: "auto" }));
    });
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", pasangKilat) : pasangKilat();

  // halaman Cara Pesan & Admin: semua masuk berurutan, ikon bergerak
  if (document.body.classList.contains("halaman-glow") && !tenang) {
    gsap.from($$(".atas, header > *, .alur li, .info, #hitung, #f, .admin > h2"), { y: 40, autoAlpha: 0, duration: 0.9, stagger: 0.09, ease: "power3.out", clearProps: "transform" });
    gsap.from($$(".info > div, .info > .pil, #f label"), { y: 16, autoAlpha: 0, duration: 0.6, stagger: 0.07, delay: 0.7, clearProps: "all" });
    $$(".alur svg").forEach((s, i) => {
      gsap.to(s, { y: -6, duration: 1.8, delay: i * 0.25, repeat: -1, yoyo: true, ease: "sine.inOut" });
      s.closest("li").addEventListener("pointerenter", () => gsap.fromTo(s, { scale: 0.7, rotation: -10 }, { scale: 1, rotation: 0, duration: 0.8, ease: "elastic.out(1,.4)", overwrite: "auto" }));
    });
  }

  // Services: ikon SVG asli (bentuk tidak diubah), tiap ikon di shadow DOM agar gayanya tidak bentrok
  const layanan = document.getElementById("services");
  if (!layanan) return;
  if (window.MorphSVGPlugin) gsap.registerPlugin(MorphSVGPlugin);
  [0.12, 0.62].forEach((top, i) => {
    const p = Object.assign(document.createElement("div"), { className: "pita" }); p.style.top = top * 100 + "%"; layanan.append(p);
    if (!tenang) gsap.fromTo(p, { xPercent: -8, rotation: -7 }, { xPercent: 8, rotation: 5, duration: 9 + i * 3, repeat: -1, yoyo: true, ease: "sine.inOut" });
  });
  $$("img.iconbrand", layanan).forEach(async (img, n) => {
    const kartu = img.parentElement;
    let teks;
    try { teks = await (await fetch(img.getAttribute("src"))).text(); } catch { return; }
    const host = Object.assign(document.createElement("span"), { className: "ikon" }), akar = host.attachShadow({ mode: "open" });
    akar.innerHTML = teks.slice(teks.indexOf("<svg"));
    const svg = akar.querySelector("svg"); svg.setAttribute("width", "100%"); svg.setAttribute("height", "100%"); svg.style.overflow = "visible";
    img.replaceWith(host);
    const bagian = $$("path, polygon", svg).filter((e) => !e.closest("defs, clipPath"));
    if (tenang) return;
    let masuk;
    if (n === 0 && window.MorphSVGPlugin) {
      // Brand Identity: mulai dari 9 kotak, lalu berubah ke bentuk asli ikon
      const b = svg.getBBox(), s = b.width / 3, kotak = (i) => { const x = b.x + (i % 3) * s + 3, y = b.y + Math.floor(i / 3) * (b.height / 3) + 3, l = s - 6, t = b.height / 3 - 6; return `M${x},${y}h${l}v${t}h${-l}z`; };
      const tambahan = document.createElementNS("http://www.w3.org/2000/svg", "path"); tambahan.setAttribute("d", kotak(8)); tambahan.setAttribute("fill", "#319CFF"); svg.append(tambahan);
      masuk = gsap.timeline({ paused: true });
      bagian.forEach((p, i) => masuk.from(p, { morphSVG: kotak(i), duration: 1.3, ease: "power3.inOut" }, 0.6 + i * 0.05));
      masuk.fromTo(tambahan, { opacity: 0.7 }, { opacity: 0, duration: 0.6 }, 1.2);
    } else {
      masuk = gsap.timeline({ paused: true }).from(bagian, { scale: 0, autoAlpha: 0, transformOrigin: "50% 50%", duration: 0.8, stagger: 0.09, ease: "back.out(1.7)" }, 0.6);
    }
    masuk.progress(0).pause();
    new IntersectionObserver((e) => { if (e[0].isIntersecting) masuk.restart(); }, { threshold: 0.6 }).observe(host);
    const gerak = [
      { scale: 0.75, rotation: 8, stagger: { each: 0.05, from: "center" } },
      { y: (i) => (i % 2 ? 22 : -22), stagger: 0.06 },
      { x: (i) => (i % 2 ? 14 : -6), y: (i) => (i % 3 - 1) * 10, stagger: 0.03 },
    ][n];
    kartu.addEventListener("pointerenter", () => { if (masuk.isActive()) return; gsap.to(bagian, { ...gerak, transformOrigin: "50% 50%", duration: 0.35, repeat: 1, yoyo: true, ease: "sine.inOut", overwrite: "auto" }); });
  });
})();
