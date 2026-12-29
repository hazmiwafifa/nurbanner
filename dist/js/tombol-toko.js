// Tombol WhatsApp dan Google Maps dengan ikon morph. Data diambil dari toko.js
import { TOKO } from "./toko.js";

// Bentuk ikon: [awal, saat disorot]. Ganti path di sini kalau mau bentuk lain.
const IKON = {
  wa: ["M12 2a10 10 0 0 0-8.600 15.100L2 22l5.050-1.320A10 10 0 1 0 12 2Zm0 18.200a8.200 8.200 0 0 1-4.180-1.140l-.3-.180-3 .790.800-2.920-.2-.310A8.200 8.200 0 1 1 12 20.200Zm4.500-6.140c-.250-.120-1.460-.720-1.690-.800s-.390-.120-.560.120-.640.800-.780.970-.290.180-.540.060a6.700 6.700 0 0 1-3.350-2.930c-.250-.430.250-.4.720-1.340a.450.450 0 0 0-.020-.430l-.760-1.840c-.2-.480-.410-.420-.560-.420h-.480a.920.920 0 0 0-.660.310 2.790 2.790 0 0 0-.870 2.070 4.840 4.840 0 0 0 1 2.570 11 11 0 0 0 4.240 3.750c1.590.690 2.210.740 3 .630.480-.070 1.460-.6 1.670-1.180s.210-1.070.140-1.180-.220-.160-.470-.280Z", "M2 21 23 12 2 3v7l15 2-15 2Z"], // logo -> pesawat kertas
  peta: ["M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.500a2.500 2.500 0 1 1 0-5 2.500 2.500 0 0 1 0 5Z",
         "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3ZM8.500 5v13h1V5ZM14.500 6v13h1V6Z"], // pin -> peta lipat
};
const pesan = encodeURIComponent("Halo NUR BANNER, saya mau pesan.");

function tombol(jenis, teks, href, kelas) {
  const a = document.createElement("a");
  a.className = "btn-glow " + kelas;
  a.innerHTML = `<svg class="logo" viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON[jenis][0]}"/></svg><span></span>`;
  a.lastChild.textContent = teks;
  if (href) Object.assign(a, { href, target: "_blank", rel: "noopener" });
  else Object.assign(a, { href: "#", onclick: (e) => { e.preventDefault(); a.lastChild.textContent = "Nomor WhatsApp belum diisi"; } });
  const { gsap, MorphSVGPlugin } = window;
  if (gsap && MorphSVGPlugin) {
    gsap.registerPlugin(MorphSVGPlugin);
    const ikon = a.querySelector("svg");
    const gerak = gsap.timeline({ paused: true })
      .to(ikon.firstChild, { morphSVG: IKON[jenis][1], duration: 0.5, ease: "power3.inOut" })
      .to(ikon, { rotation: 360, scale: 1.2, transformOrigin: "50% 50%", duration: 0.5, ease: "back.inOut(1.7)" }, 0);
    a.addEventListener("pointerenter", () => gerak.play());
    a.addEventListener("pointerleave", () => gerak.reverse());
    a.addEventListener("focus", () => gerak.play());
    a.addEventListener("blur", () => gerak.reverse());
  }
  return a;
}

document.querySelectorAll("[data-toko]").forEach((wadah) =>
  wadah.append(
    tombol("wa", "Hubungi kami untuk pemesanan", TOKO.wa && `https://wa.me/${TOKO.wa}?text=${pesan}`, "btn-wa"),
    tombol("peta", "Cek Google Maps", TOKO.peta, "btn-peta"),
  ));
