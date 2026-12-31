// Alur scroll: lorong portfolio -> ledakan putih -> Services -> jabat tangan
addEventListener("load", () => setTimeout(async () => {
  const { gsap, ScrollTrigger, CERITA: S } = window;
  const porto = document.getElementById("portfolio"), layanan = document.getElementById("services"), kontak = document.getElementById("contact");
  if (!gsap || !ScrollTrigger || !porto) return;
  gsap.registerPlugin(ScrollTrigger);
  const hp = innerWidth < 768, jepit = (v) => Math.max(0, Math.min(1, v)), halus = (v) => { v = jepit(v); return v * v * (3 - 2 * v); };
  const acak = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };
  const buat = (tag, kelas, induk) => induk.appendChild(Object.assign(document.createElement(tag), { className: kelas }));
  const ukur = (c) => { const d = Math.min(devicePixelRatio, 1.5), W = c.clientWidth, H = c.clientHeight;
    if (c.width !== Math.round(W * d)) { c.width = W * d; c.height = H * d; }
    const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); return [x, W, H]; };
  const terlihat = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight; };

  // ---------- Lorong portfolio ----------
  const data = await fetch("dist/data/karya.json").then((r) => r.json()).catch(() => []);
  const lorong = buat("canvas", "cr-lorong", porto);
  const judul = porto.querySelector(".textportfolio"), tombol = porto.querySelector(".button--stroke, a[href*='portfolio']");
  let induk = judul;
  while (induk && tombol && !induk.contains(tombol)) induk = induk.parentElement;
  if (induk && induk !== porto) induk.classList.add("cr-judul");
  const kartu = [...porto.querySelectorAll(".panel-lama")].map((p) => (p.matches("img") ? p : p.querySelector("img"))).filter(Boolean).map((img) => {
    const k = buat("img", "cr-kartu", porto), nama = img.getAttribute("src");
    k.src = nama; k.alt = img.alt;
    const d = data.find((x) => nama.endsWith("/" + x.file));
    k.info = d ? `${d.judul}: ${d.teks}` : img.alt;
    return k;
  });
  const orb = buat("div", "cr-orb", porto), tip = buat("p", "cr-tip", porto), putih = buat("div", "cr-putih", document.body);
  const n = kartu.length, akhirKartu = S.putih.mulai - 0.04;
  const titik = [0, ...kartu.map((_, i) => ((i + 1) / (n + 1)) * akhirKartu), 1];
  const lari = ScrollTrigger.create({ trigger: porto, pin: true, start: "top top", end: () => "+=" + innerHeight * S.lorong.panjang / 100,
    snap: { snapTo: titik, duration: { min: 0.2, max: 0.7 }, delay: 0.1, ease: "power2.inOut" } });
  let p = 0, aktif = -1;
  function gambarLorong(t) {
    p += (lari.progress - p) * 0.12;
    putih.style.transform = `scale(${1 + halus((p - S.putih.mulai) / (1 - S.putih.mulai)) * 0.6})`;
    putih.style.opacity = halus((p - S.putih.mulai) / (1 - S.putih.mulai)) * jepit((layanan.getBoundingClientRect().top - innerHeight * 0.2) / (innerHeight * 0.7));
    if (!terlihat(porto)) return;
    const L = S.lorong, [x, W, H] = ukur(lorong), cx = W * (hp ? 0.7 : L.pusatX), cy = H * L.pusatY, R = Math.hypot(W, H);
    x.globalCompositeOperation = "lighter";
    for (let i = 0; i < (hp ? L.seratHp : L.serat); i++) {
      const z = (acak(i) + t * L.kecepatan + p * 3) % 1, a = acak(i + 500) * 6.283, r = 40 + z * z * R;
      x.strokeStyle = L.warna[i % L.warna.length]; x.globalAlpha = z * 0.7; x.lineWidth = 0.5 + z * 1.6;
      x.beginPath(); x.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); x.lineTo(cx + Math.cos(a) * r * 1.22, cy + Math.sin(a) * r * 1.22); x.stroke();
    }
    const cahaya = 60 + R * 0.5 * halus((p - akhirKartu) / (1 - akhirKartu)), g = x.createRadialGradient(cx, cy, 0, cx, cy, cahaya);
    g.addColorStop(0, "#ffffff"); g.addColorStop(1, "rgba(120,190,255,0)");
    x.globalAlpha = 0.5 + 0.5 * halus((p - akhirKartu) * 6); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const posisi = (p / akhirKartu) * (n + 1) - 1, lebar = W * (hp ? S.kartu.lebarHp : S.kartu.lebar);
    kartu.forEach((k, i) => {
      const d = i - posisi, skala = d >= 0 ? 1 / (1 + d * S.kartu.jarak) : 1 - d * 0.3;
      const px = cx + (W * (hp ? 0.45 : 0.3) - cx) * skala + Math.min(0, d) * W * 0.5, py = cy + H * 0.12 * skala + Math.sin(t + i) * 5;
      k.style.width = lebar + "px";
      k.style.transform = `translate(${px - lebar / 2}px, ${py - lebar * 0.375}px) scale(${skala})`;
      k.style.opacity = halus(1 + d * 1.4) * halus(1.2 - d / 8) * (1 - halus((p - akhirKartu) * 10));
      k.style.zIndex = d < -0.5 ? 1 : Math.round(4 - Math.min(3, d / 3));
    });
    const i = Math.max(0, Math.min(n - 1, Math.round(posisi))), ada = posisi > -0.5 && p < akhirKartu + 0.02;
    orb.style.transform = `translate(${W * (hp ? 0.12 : 0.13) + Math.sin(t * 1.3) * 12}px, ${H * 0.72 + Math.cos(t * 1.7) * 10}px)`;
    orb.style.opacity = tip.style.opacity = ada ? 1 : 0;
    if (i !== aktif && n) { aktif = i; tip.textContent = kartu[i].info; gsap.fromTo(tip, { y: 14 }, { y: 0, duration: 0.45, ease: "power2.inOut" }); }
  }

  // ---------- Portal: bola membuka dari inti cahaya lalu menelan layar ----------
  const portal = buat("div", "cr-portal", document.body);
  ScrollTrigger.create({ trigger: porto, start: "top bottom", end: "top top", scrub: true, onUpdate: (s) => {
    const v = s.progress, buka = halus(v / 0.55);
    portal.style.opacity = halus(v / 0.12) * (1 - halus((v - 0.75) / 0.25));
    portal.style.clipPath = `circle(${3 + buka * 100}% at ${74 - 24 * buka}% 50%)`;
    portal.style.transform = `scale(${1 + Math.pow(halus((v - 0.35) / 0.65), 2) * 2.4})`;
  } });

  // ---------- Services ----------
  gsap.from(".brandidentity, .digitalcontent, .marketingmaterial", { y: 120, autoAlpha: 0, stagger: S.layanan.jeda, ease: "power2.inOut",
    scrollTrigger: { trigger: layanan, start: "top 65%", end: "top 5%", scrub: 1 } });

  // ---------- Jabat tangan ----------
  const kanvas = kontak.querySelector(".cr-tangan"), T = S.tangan;
  const tangan = await Promise.all(["kiri", "kanan"].map((s) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = `dist/Image/tangan-${s}.webp`; })));
  const jabatan = await new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = "dist/Image/ref-jabat.webp"; });
  const [LW, LH] = [tangan[0].width, tangan[0].height];
  const butir = tangan.flatMap((img, sisi) => {
    const c = Object.assign(document.createElement("canvas"), { width: LW, height: LH }), x = c.getContext("2d");
    x.drawImage(img, 0, 0);
    const d = x.getImageData(0, 0, LW, LH).data, semua = [];
    for (let y = 0; y < LH; y += 3) for (let px = 0; px < LW; px += 3) { const j = (y * LW + px) * 4; if (d[j + 3] > 90) semua.push([px, y, `rgb(${d[j]},${d[j + 1]},${d[j + 2]})`]); }
    const jumlah = (hp ? T.butiranHp : T.butiran) / 2, loncat = Math.max(1, semua.length / jumlah);
    return Array.from({ length: Math.min(jumlah, semua.length) }, (_, i) => [...semua[Math.floor(i * loncat)], sisi]);
  });
  const jabat = ScrollTrigger.create({ trigger: kontak, pin: true, start: "top top", end: () => "+=" + innerHeight * T.panjang / 100 });
  let q = 0;
  function gambarTangan(t) {
    if (!terlihat(kontak)) return;
    q += (jabat.progress - q) * 0.1;
    const [x, W, H] = ukur(kanvas), s = Math.min(W * (hp ? 1.25 : 0.94) / LW, H * 0.55 / LH), ox = (W - LW * s) / 2, oy = H * 0.55 - (LH * s) / 2;
    const dekat = halus(q / 0.95), jauh = (1 - dekat) * W * T.jarakAwal, utuh = halus((q - 0.55) / 0.4);
    const genggam = halus((q - 0.62) / 0.16), goyang = Math.sin(jepit((q - 0.78) / 0.22) * Math.PI * 6) * H * 0.03;
    const lj = Math.min(W * (hp ? 1.5 : 1), H * 0.62 * jabatan.width / jabatan.height), tj = lj * jabatan.height / jabatan.width;
    x.globalAlpha = genggam;
    x.drawImage(jabatan, (W - lj) / 2, H * 0.55 - tj / 2 + goyang, lj, tj);
    x.globalAlpha = (0.25 + 0.75 * utuh) * (1 - genggam);
    tangan.forEach((img, i) => x.drawImage(img, ox + (i ? jauh : -jauh), oy, LW * s, LH * s));
    x.globalCompositeOperation = "lighter";
    butir.forEach(([px, py, warna, sisi], i) => {
      const sebar = (1 - dekat) * 90;
      const bx = ox + px * s + (sisi ? jauh : -jauh) + Math.sin(t * 1.5 + i) * (T.gerak + sebar * acak(i));
      const by = oy + py * s + Math.cos(t * 1.2 + i * 1.7) * (T.gerak + sebar * acak(i + 9));
      x.globalAlpha = (0.35 + 0.65 * Math.abs(Math.sin(t * 2 + i))) * (1 - genggam);
      x.fillStyle = warna; x.fillRect(bx, by, T.ukuran, T.ukuran);
    });
    const muncul = halus((q - 0.72) / 0.2);
    gsap.set(kontak.querySelectorAll(".cr-magic, .cr-cta"), { autoAlpha: muncul, y: (1 - muncul) * 30 });
  }
  gsap.ticker.add((t) => { gambarLorong(t); gambarTangan(t); });
  ScrollTrigger.create({ trigger: layanan, start: "top 10%", end: "bottom 10%", onToggle: (s) => document.getElementById("nav-menu")?.classList.toggle("cr-gelap", !s.isActive) });
  document.getElementById("nav-menu")?.classList.add("cr-gelap");
  ScrollTrigger.sort(); ScrollTrigger.refresh();
}, 300));
