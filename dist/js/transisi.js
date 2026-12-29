// Transisi cahaya: gumpalan lembut bergerak di tengah -> membesar -> terbuka dari tengah.
(function () {
  // alamat tanpa ".html" (didukung GitHub Pages)
  if (location.hostname.endsWith("github.io"))
    history.replaceState(history.state, "", location.pathname.replace(/index\.html$/, "").replace(/\.html$/, "") + location.search + location.hash);
  const lama = document.getElementById("light-transition");
  if (!lama) return;
  const KUNCI = "nurTransitionArrival";
  const datang = sessionStorage.getItem(KUNCI) === "1";

  const layer = document.createElement("div");
  layer.id = "light-transition";
  layer.setAttribute("aria-hidden", "true");
  layer.innerHTML = "<div><i></i><i></i><i></i><i></i><i></i><i></i></div>";
  if (datang) layer.className = "tutup diam";
  lama.replaceWith(layer);

  // warna, posisi x/y (%), ukuran (vmax), arah gerak (vmax), periode (detik)
  const GUMPAL = [
    ["#6fe3ff", 36, 56, 75, 9, -6, 3.1],
    ["#1e5fbf", 66, 38, 70, -8, 7, 3.7],
    ["#0b2a5c", 26, 36, 62, 7, 9, 4.3],
    ["#a9c4ff", 62, 66, 68, -9, -8, 3.4],
    ["#ffffff", 50, 50, 66, 5, -5, 2.6],
    ["#ffffff", 45, 47, 44, -6, 5, 2.9],
  ];
  const sekarang = Date.now() / 1000;
  const style = document.createElement("style");
  style.textContent = `
    @property --isi { syntax: "<percentage>"; inherits: false; initial-value: -45%; }
    @property --lubang { syntax: "<percentage>"; inherits: false; initial-value: -45%; }
    #light-transition { position: fixed; inset: 0; z-index: 999999; overflow: hidden; visibility: hidden; pointer-events: none; --isi: -45%; --lubang: -45%;
      -webkit-mask-image: radial-gradient(circle farthest-corner, #000 var(--isi), transparent calc(var(--isi) + 45%)), radial-gradient(circle farthest-corner, transparent var(--lubang), #000 calc(var(--lubang) + 45%));
      -webkit-mask-composite: source-in;
      mask-image: radial-gradient(circle farthest-corner, #000 var(--isi), transparent calc(var(--isi) + 45%)), radial-gradient(circle farthest-corner, transparent var(--lubang), #000 calc(var(--lubang) + 45%));
      mask-composite: intersect; }
    #light-transition > div { position: absolute; inset: 0; background: #7fd4f2; transform: scale(.35); transition: transform 1.4s cubic-bezier(.3,.5,.2,1); }
    #light-transition i { position: absolute; border-radius: 50%; translate: -50% -50%; animation: nb-gerak ease-in-out infinite alternate; will-change: transform; }
    @keyframes nb-gerak { from { transform: translate(0, 0) scale(.9); } to { transform: translate(var(--dx), var(--dy)) scale(1.15); } }
    #light-transition.tutup { visibility: visible; pointer-events: auto; --isi: 100%; transition: --isi 1.15s cubic-bezier(.4,0,.4,1); }
    #light-transition.tutup > div { transform: scale(1.35); }
    #light-transition.diam, #light-transition.diam > div { transition: none; }
    #light-transition.buka { visibility: hidden; --isi: 100%; --lubang: 100%; transition: --lubang 1.6s cubic-bezier(.45,0,.3,1), visibility 0s 1.6s; }
    #light-transition.buka > div { transform: scale(1.7); }
    @media (prefers-reduced-motion: reduce) { #light-transition > div, #light-transition i { animation: none; transition: none; } }
  `;
  document.head.appendChild(style);

  layer.querySelectorAll("i").forEach((el, n) => {
    const [warna, x, y, u, dx, dy, t] = GUMPAL[n];
    el.style.cssText = `left:${x}%;top:${y}%;width:${u}vmax;height:${u}vmax;--dx:${dx}vmax;--dy:${dy}vmax;` +
      `background:radial-gradient(circle, ${warna} 0%, ${warna}cc 22%, ${warna}00 68%);` +
      // fase dihitung dari jam, agar gerak tidak melompat saat pindah halaman
      `animation-duration:${t}s;animation-delay:-${sekarang % (t * 2)}s`;
  });

  document.documentElement.classList.remove("page-arriving"); // cahaya asli sudah terpasang

  let terbuka = false;
  function buka() {
    if (terbuka) return;
    terbuka = true;
    sessionStorage.removeItem(KUNCI);
    layer.classList.remove("diam");
    void layer.offsetWidth;
    layer.classList.replace("tutup", "buka");
  }

  if (datang) {
    // tunggu halaman (dan galeri 3D, bila ada) siap; maksimal 5 detik
    const tunggu = [new Promise((ok) => addEventListener("load", ok, { once: true }))];
    if (document.querySelector('script[src*="portfolio3d"]'))
      tunggu.push(new Promise((ok) => addEventListener("nur-page-ready", ok, { once: true })));
    Promise.all(tunggu).then(() => setTimeout(buka, 250));
    setTimeout(buka, 5000);
  }

  addEventListener("pageshow", (e) => {
    if (!e.persisted) return;
    terbuka = false;
    buka();
  });

  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || a.target === "_blank" || a.hasAttribute("download")) return;
    const url = new URL(a.href, location.href);
    if (url.origin !== location.origin || (url.pathname === location.pathname && (url.hash || a.getAttribute("href").startsWith("#")))) return;
    e.preventDefault();
    sessionStorage.setItem(KUNCI, "1");
    layer.className = "diam";
    void layer.offsetWidth;
    layer.className = "tutup";
    setTimeout(() => (location.href = url.href), 1200);
  });
})();
