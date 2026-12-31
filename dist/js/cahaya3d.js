// Cahaya 3D: butiran cahaya mengalir ke bola di Vision. Setelan ada di cahaya-setelan.js
(function () {
  const S = window.CAHAYA;
  const [home, about, portfolio, clients] = ["home", "about", "portfolio", "clients"].map((id) => document.getElementById(id));
  if (!S || !home || !about || !portfolio) return;
  // HP/tablet: versi ringan. Satu kanvas saja (bukan 5), tanpa blur dan mask, resolusi 1x, 30 fps
  const ringan = matchMedia("(max-width: 767px), (pointer: coarse)").matches;
  let satu = null;
  const hp = () => innerWidth < 768;
  const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function kanvas(id, z, campurMode = "screen") {
    if (satu) return satu;
    const c = document.createElement("canvas");
    c.id = id;
    c.setAttribute("aria-hidden", "true");
    c.style.cssText = `position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:${z};mix-blend-mode:${campurMode}`;
    const tepi = `linear-gradient(90deg, transparent, #000 ${S.aliran.tepi}%, #000 ${100 - S.aliran.tepi}%, transparent), linear-gradient(transparent, #000 ${S.aliran.tepi}%)`;
    if (!ringan) Object.assign(c.style, { maskImage: tepi, webkitMaskImage: tepi, maskComposite: "intersect", webkitMaskComposite: "source-in" });
    document.body.appendChild(c);
    const x2d = c.getContext("2d");
    if (ringan) satu = x2d;
    return x2d;
  }
  const byg = kanvas("cahaya-bayang", 40, "screen"), blk = kanvas("cahaya-belakang", 41), dpn = kanvas("cahaya-depan", 42, "normal");
  let ctx = blk;
  const prt = kanvas("cahaya-porto", 41), buram = kanvas("cahaya-porto-buram", 41);
  const bentukMask = "radial-gradient(ellipse 62% 66% at 50% 46%, ";
  const pakaiMask = (c, m) => Object.assign(c.canvas.style, { maskImage: m, webkitMaskImage: m, maskComposite: "add", webkitMaskComposite: "source-over" });
  if (!ringan) {
    pakaiMask(prt, bentukMask + "#000 48%, transparent 92%)");
    pakaiMask(buram, bentukMask + "transparent 48%, #000 92%)");
    buram.canvas.style.filter = "blur(9px)";
    byg.canvas.style.filter = "blur(16px)";
  }
  let W, H, laju = 0, denyut = 0;
  function resize() {
    W = innerWidth; H = innerHeight;
    const d = ringan ? 1 : Math.min(devicePixelRatio || 1, hp() ? 1.25 : 1.5);
    for (const x of [byg, blk, dpn, prt, buram]) { x.canvas.width = W * d; x.canvas.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
  }
  addEventListener("resize", resize);
  resize();

  const acak = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const jepit = (v) => Math.max(0, Math.min(1, v));
  const halus = (v) => { v = jepit(v); return v * v * v * (v * (v * 6 - 15) + 10); }; // ease in-out
  const campur = (a, b, t) => a + (b - a) * t;
  const ayun = (waktu, lama, fase) => Math.sin((waktu / lama) * 6.283 + fase); // bolak-balik halus
  const angka = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const rgb = (hex) => angka(hex).join(",");
  const campurWarna = (a, b, t) => angka(a).map((v, i) => campur(v, angka(b)[i], t) | 0).join(",");

  // Gambar titik dibuat sekali: level 0 tajam, level 4 sangat blur (bulat, menyebar lembut)
  const sprite = (warna) => [0, 1, 2, 3, 4].map((tingkat) => {
    const c = document.createElement("canvas");
    c.width = c.height = 96;
    const x = c.getContext("2d"), k = tingkat / 4, w = rgb(warna);
    const g = x.createRadialGradient(48, 48, 0, 48, 48, 48);
    g.addColorStop(0, `rgba(255,255,255,${1 - 0.6 * k})`);
    g.addColorStop(campur(0.24, 0.05, k), `rgba(${w},${1 - 0.55 * k})`);
    g.addColorStop(campur(0.34, 0.45, k), `rgba(${w},${campur(0.22, 0.2, k)})`);
    g.addColorStop(1, `rgba(${w},0)`);
    x.fillStyle = g;
    x.fillRect(0, 0, 96, 96);
    return c;
  });
  const WARNA = S.butiran.warna.map(sprite), BOLA = sprite(S.bola.warna), INTI = sprite(S.bola.warnaInti);
  const titik = (img, x, y, r, a) => {
    if (a <= 0.01 || r <= 0) return;
    ctx.globalAlpha = Math.min(1, a);
    ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
    ctx.globalAlpha = 1;
  };
  function garis(x0, y0, x1, y1, warna, tebal, a) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, `rgba(${warna},0)`);
    g.addColorStop(1, `rgba(${warna},${a})`);
    ctx.strokeStyle = g;
    ctx.lineWidth = tebal;
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  }

  // ---------- Arus butiran: jauh dan menyebar di atas, cepat dan menyempit menuju bola ----------
  const B = S.butiran;
  function kurva(p, t) { // jalur halus melewati semua titik
    const n = p.length - 1, i = Math.min(n - 1, Math.floor(t * n)), u = t * n - i;
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(n, i + 2)];
    return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * u + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * u * u +
      (3 * b[k] - a[k] - 3 * c[k] + d[k]) * u * u * u));
  }
  function ukur(jalur) {
    const t = [], L = [0];
    for (let i = 0; i <= 240; i++) {
      t.push(kurva(jalur, i / 240));
      if (i) L.push(L[i - 1] + Math.hypot(t[i][0] - t[i - 1][0], t[i][1] - t[i - 1][1]));
    }
    return (u) => { // posisi pada jarak u (0..1) sepanjang jalur
      const d = u * L[240];
      let i = 1;
      while (i < 240 && L[i] < d) i++;
      const f = jepit((d - L[i - 1]) / (L[i] - L[i - 1] || 1));
      return [campur(t[i - 1][0], t[i][0], f), campur(t[i - 1][1], t[i][1], f)];
    };
  }
  const lalu_ = new Map(); // posisi sebelumnya tiap butiran
  let kilat = 0, kilatHalus = 0;
  // Gambar satu butiran: memanjang halus hanya saat bergerak cepat
  function butir(k, x, y, z, r, a, dt, warna, gambar = WARNA[warna % WARNA.length], tarik = 0) {
    const lama = lalu_.get(k) || [x, y, 0, 0];
    let vx = (x - lama[0]) / Math.max(dt, 0.008), vy = (y - lama[1]) / Math.max(dt, 0.008);
    if (Math.hypot(vx, vy) > 5000) vx = vy = 0; // lompatan, bukan gerak
    const h = 1 - Math.exp(-dt / 0.08);
    vx = lama[2] + (vx - lama[2]) * h; vy = lama[3] + (vy - lama[3]) * h;
    lalu_.set(k, [x, y, vx, vy]);
    if (y < -60 || y > H + 60 || x < -60 || x > W + 60) return;
    const panjang = 1 + tarik + Math.min(B.regangMaks, Math.max(0, Math.hypot(vx, vy) - B.regangMulai) * B.regang);
    ctx.save();
    ctx.translate(x, y);
    if (panjang > 1.02) { ctx.rotate(Math.atan2(vy, vx)); ctx.scale(panjang, 1 / Math.sqrt(panjang)); }
    titik(gambar[Math.min(4, Math.round(Math.abs(z - B.fokus) * B.blur * 2))], 0, 0, r, a);
    ctx.restore();
  }
  const ukuran = (k, z) => S.volume.ukuran * campur(B.ukuranMin, B.ukuranMax, z * acak(k + 4)) * 2.6 * (1 + Math.abs(z - B.fokus) * B.blur * 0.3);
  // ---------- Arus deras: sungai cahaya dari ribuan serat pendek ----------
  const F = S.aliran;
  let daftarArus = []; // dipakai butiran lepas untuk mencari arus terdekat
  const ambil = (t, v) => { // titik + arah tegak lurus (dihaluskan) pada posisi v (0..1)
    const N = t.length - 1, f = jepit(v) * N, i = Math.min(N - 1, Math.floor(f)), u = f - i, p = t[i], q = t[i + 1];
    const arah = (j) => { const a = t[Math.max(0, j - 4)], b = t[Math.min(N, j + 4)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d]; };
    const m = arah(i), n = arah(i + 1);
    return [campur(p[0], q[0], u), campur(p[1], q[1], u), campur(m[0], n[0], u), campur(m[1], n[1], u)];
  };
  // Goresan cahaya buram (blur gerak + pendar), dibuat sekali per warna
  function goresan(warna) {
    const c = document.createElement("canvas");
    c.width = 128; c.height = 32;
    const x = c.getContext("2d"), w = rgb(warna);
    for (const [tinggi, kuat, inti] of [[1, 0.35, w], [0.42, 0.7, w], [0.06, F.inti.terang, "255,255,255"]]) {
      x.save();
      x.translate(72, 16);
      x.scale(1, (tinggi * 16) / 64);
      const g = x.createRadialGradient(0, 0, 0, 0, 0, 64);
      g.addColorStop(0, `rgba(${inti},${kuat})`);
      g.addColorStop(0.45, `rgba(${w},${kuat * 0.4})`);
      g.addColorStop(1, `rgba(${w},0)`);
      x.fillStyle = g;
      x.beginPath(); x.arc(0, 0, 56, 0, 6.3); x.fill();
      x.restore();
    }
    return c;
  }
  const UJUNG = F.ujung.map((w) => sprite(w)[3]);
  const GORES = F.warna.map(goresan), PENDAR = goresan(F.warnaPendar);
  const pudar = (u) => halus(u / F.pudar) * halus((1.02 - u) * 14); // muncul dan hilang perlahan
  const tempel = new Map(), bentukLalu = new Map();
  function debu(t, lebar, benih) {
    let c = tempel.get(benih);
    const bentuk = [t[45][0] - t[0][0], t[45][1] - t[0][1], t[89][0] - t[0][0], t[89][1] - t[0][1]];
    const beda = (a) => !a || bentuk.some((v, i) => Math.abs(v - a[i]) > 8);
    const sebelum = bentukLalu.get(benih);
    bentukLalu.set(benih, bentuk);
    if (!c || c.W !== W || beda(c.bentuk)) {
      if (sebelum && bentuk.some((v, i) => Math.abs(v - sebelum[i]) > 2)) return; // masih berubah, tunggu
      const porsi = Math.min(1, lebar / 48) * (hp() ? 0.4 : 1);
      const xs = t.map((p) => p[0]), ys = t.map((p) => p[1]), tepi = lebar * 3;
      c = document.createElement("canvas");
      c.ox = Math.min(...xs) - tepi; c.oy = Math.min(...ys) - tepi; c.W = W;
      c.width = Math.ceil(Math.max(...xs) - c.ox + tepi); c.height = Math.ceil(Math.max(...ys) - c.oy + tepi);
      c.bentuk = bentuk; c.rx = c.ox - t[0][0]; c.ry = c.oy - t[0][1];
      const x = c.getContext("2d"), r = (n) => acak(benih + n);
      x.globalCompositeOperation = "lighter";
      const titik_ = (i, sebar) => { const u = r(i), q = ambil(t, u), d = (r(i + 1) + r(i + 2) + r(i + 3) - 1.5) * lebar * sebar * (1 - 0.75 * u);
        return [q[0] + q[2] * d - c.ox, q[1] + q[3] * d - c.oy, u, q]; };
      for (let i = 0; i < 90 * porsi; i++) { // awan pendar
        const [px, py, u] = titik_(i * 11 + 7, 0.5), R = lebar * (1.3 - u) * (0.5 + r(i));
        const g = x.createRadialGradient(px, py, 0, px, py, R);
        g.addColorStop(0, `rgba(${rgb(F.warnaPendar)},0.09)`); g.addColorStop(1, `rgba(${rgb(F.warnaPendar)},0)`);
        x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2);
      }
      for (let i = 0; i < 8000 * porsi; i++) { // butiran halus
        const [px, py, u] = titik_(i * 7 + 1000, i % 4 ? 0.9 : 2.2), w = F.warna[Math.floor(r(i + 5) * F.warna.length)];
        x.fillStyle = `rgba(${rgb(w)},${(0.15 + 0.7 * r(i + 9)) * halus(u * 5)})`;
        const d = r(i + 13) < 0.02 ? 2.4 : 0.5 + r(i + 17);
        x.fillRect(px, py, d, d);
      }
      for (let i = 0; i < 900 * porsi; i++) { // serat sangat tipis
        const [, , u, q] = titik_(i * 13 + 9000, 1), d = (r(i + 3) + r(i + 4) - 1) * lebar * (1 - 0.75 * u), a = ambil(t, u - 0.02 - 0.03 * r(i));
        x.strokeStyle = `rgba(${rgb(F.warna[i % F.warna.length])},${0.28 * halus(u * 5)})`; x.lineWidth = 0.6;
        x.beginPath(); x.moveTo(a[0] + a[2] * d - c.ox, a[1] + a[3] * d - c.oy); x.lineTo(q[0] + q[2] * d - c.ox, q[1] + q[3] * d - c.oy); x.stroke();
      }
      for (let i = 0; i < 60 * porsi; i++) { // bokeh dan percikan jingga
        const [px, py, u] = titik_(i * 17 + 20000, 1.8), w = i % 3 ? "150,215,255" : "255,170,110", R = 2 + 9 * r(i) * r(i);
        const g = x.createRadialGradient(px, py, 0, px, py, R);
        g.addColorStop(0, `rgba(${w},${0.85 * halus(u * 5)})`); g.addColorStop(0.4, `rgba(${w},0.3)`); g.addColorStop(1, `rgba(${w},0)`);
        x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2);
      }
      tempel.set(benih, c);
    }
    const x = t[0][0] + c.rx, y = t[0][1] + c.ry;
    if (x < W && y < H && x + c.width > 0 && y + c.height > 0) ctx.drawImage(c, x, y);
  }
  function aliran(jalur, jumlah, lebar, waktu, benih, alfa, dekat = 0) {
    // perspektif: awal jalur dekat ke mata (lebar), makin ke bola makin jauh (kecil)
    const jauh = (u) => 1 + dekat * Math.pow(1 - jepit(u / 0.6), 2);
    const awalPudar = dekat ? 0.05 : F.pudar, pudar = (u) => halus(u / awalPudar) * halus((1.02 - u) * 14);
    const di = ukur(jalur), t = Array.from({ length: 240 }, (_, i) => di(i / 239));
    for (let ulang = 0; ulang < F.lengkung * (ringan ? 3 : 8); ulang++) // haluskan belokan tajam, ujung tetap
      for (let i = 1; i < 239; i++) t[i] = [0, 1].map((k) => (t[i - 1][k] + 2 * t[i][k] + t[i + 1][k]) / 4);
    daftarArus.push(t);
    if (F.debu) debu(t, lebar, benih); // butiran diam (mati secara default)
    if (!ringan) {
    byg.lineCap = byg.lineJoin = "round"; // glow biru di belakang arus: lapis lebar + lapis rapat
    const G0 = F.bayangan, kuat = (G0.terang + G0.denyut * denyut) * alfa;
    for (const [tebal, bagian] of [[1.5, 0.55], [0.55, 1]]) {
      byg.strokeStyle = `rgba(${rgb(G0.warna)},${kuat * bagian})`; byg.lineWidth = lebar * tebal;
      byg.beginPath();
      for (let i = dekat ? 0 : 50; i < 225; i += 3) byg.lineTo(t[i][0], t[i][1]);
      byg.stroke();
    }
    }
    alfa *= 0.82 + 0.3 * denyut; // serat ikut berdetak
    const skala = ctx.getTransform().a;
    const gores = (img, p, sisi, panjang, tinggi, a) => { // p[2], p[3] = tegak lurus arah arus
      if (a <= 0.01) return;
      const x = p[0] + p[2] * sisi, y = p[1] + p[3] * sisi;
      if (x < -panjang || x > W + panjang || y < -panjang || y > H + panjang) return;
      ctx.setTransform(p[3] * skala, -p[2] * skala, p[2] * skala, p[3] * skala, x * skala, y * skala);
      ctx.globalAlpha = Math.min(1, a);
      ctx.drawImage(img, -panjang * 0.56, -tinggi / 2, panjang, tinggi);
    };
    const total = di(1) && t.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - t[i - 1][0], p[1] - t[i - 1][1]) : 0), 0);
    for (let i = 0; i <= 30; i++) { // pendar dasar arus
      const u = i / 30;
      gores(PENDAR, ambil(t, u), 0, (total / 30) * 3.2, lebar * (1.7 - 1.2 * u) * jauh(u), F.pendar * alfa * pudar(u));
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(skala, 0, 0, skala, 0, 0);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    // serat berbentuk jarum lensa: tengah tebal dan terang, kedua ujung lancip
    const kelompok = Array.from({ length: F.warna.length * 10 }, () => [new Path2D(), new Path2D(), new Path2D()]); // [pendar, badan, inti]
    const n = Math.round(jumlah * S.volume.jumlah * 0.25);
    for (let i = 0; i < n; i++) {
      const k = benih + i * 7;
      const s0 = (acak(k) + waktu * F.kecepatan * (0.6 + 0.8 * acak(k + 1))) % 1;
      const u = 0.45 * s0 + 0.55 * s0 * s0;
      const tingkat = Math.ceil(pudar(u - acak(k + 11) * awalPudar * 0.4) * 10) - 1;
      if (tingkat < 0) continue;
      const dk = jauh(u), sisi = (acak(k + 2) + acak(k + 3) + acak(k + 4) - 1.5) * lebar * (1 - 0.8 * u) * dk;
      const panjang = Math.min(F.panjangMaks * dk, F.panjang * 1.3 * total * (0.4 + acak(k + 5)) * (0.5 + 1.5 * u) * dk * (1 + 1.4 * laju)) / total;
      const titik9 = Array.from({ length: 25 }, (_, m) => { const p = ambil(t, u - panjang * (1 - m / 24)); return [p[0] + p[2] * sisi, p[1] + p[3] * sisi, p[2], p[3]]; });
      const jalurSerat = kelompok[Math.floor(acak(k + 6) * F.warna.length) * 10 + tingkat];
      [[4.2, 0, 24], [1.5, 0, 24], [F.inti.tebal, 6, 18]].forEach(([tebal, dari, ke], lapis) => {
        const sisiLensa = (arah) => titik9.slice(dari, ke + 1).map((q, m) => {
          const h = Math.sin((Math.PI * m) / (ke - dari)) * tebal * Math.pow(dk, 0.8) * arah;
          return [q[0] + q[2] * h, q[1] + q[3] * h];
        });
        const bentuk = [...sisiLensa(1), ...sisiLensa(-1).reverse()], path = jalurSerat[lapis];
        bentuk.forEach((q, m) => path[m ? "lineTo" : "moveTo"](q[0], q[1]));
        path.closePath();
      });
      const nyala = UJUNG[i % UJUNG.length], besar = 7 * Math.pow(dk, 0.7);
      ctx.globalAlpha = Math.min(1, (tingkat + 1) / 10 * alfa);
      for (const q of [titik9[0], titik9[24]]) ctx.drawImage(nyala, q[0] - besar, q[1] - besar, besar * 2, besar * 2);
      ctx.globalAlpha = 1;
    }
    kelompok.forEach(([pendar, badan, inti], i) => {
      const w = rgb(F.warna[Math.floor(i / 10)]), a = Math.pow(((i % 10) + 1) / 10, 1.5) * alfa * F.terang;
      ctx.fillStyle = `rgba(${w},${0.09 * a})`; ctx.fill(pendar);
      ctx.fillStyle = `rgba(${w},${0.6 * a})`; ctx.fill(badan);
      ctx.fillStyle = `rgba(255,255,255,${F.inti.terang * a})`; ctx.fill(inti);
    });
    // dua garis cahaya panjang, waktunya berbeda
    const G = S.garisCahaya;
    for (let g = 0; g < 2; g++) {
      const s0 = (waktu / (G.lama * (0.7 + 0.8 * acak(benih + g * 13))) + acak(benih + g * 29 + 3)) % (1 + G.jeda);
      if (s0 > 1 + G.panjang) continue;
      let p = ambil(t, s0 - G.panjang);
      for (let m = 1; m <= 16; m++) {
        const q = ambil(t, s0 - G.panjang * (1 - m / 16));
        ctx.strokeStyle = `rgba(${rgb(G.warna[g % G.warna.length])},${(m / 16) * G.terang * alfa * pudar(jepit(s0 - G.panjang * (1 - m / 16)))})`;
        ctx.lineWidth = G.tebal * (0.3 + 0.7 * m / 16);
        ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
        p = q;
      }
    }
  }

  // ---------- Butiran lepas: melayang, lalu tersedot bila dekat arus ----------
  const lepas = [];
  function butiranLepas(waktu, dt, alfa) {
    const jumlah = Math.round((ringan || hp() ? F.lepasHp : F.lepas) * S.volume.jumlah);
    const baru = (i) => ({ x: Math.random() * W, y: scrollY + Math.random() * H, umur: 0, arus: null, z: acak(i + 9) });
    for (let i = 0; i < jumlah; i++) {
      const b = lepas[i] || (lepas[i] = baru(i));
      b.umur += dt;
      let x = b.x, y = b.y - scrollY, tarik = 0;
      if (!b.arus) {
        b.x += ayun(waktu, 7, i) * 9 * dt; b.y += (6 + ayun(waktu, 9, i * 3) * 8) * dt;
        let dekat = Infinity, pilih, idx;
        for (const t of daftarArus) for (let j = 0; j < t.length - 20; j += 5) {
          const d = (t[j][0] - x) ** 2 + (t[j][1] - y) ** 2;
          if (d < dekat) { dekat = d; pilih = t; idx = j; }
        }
        dekat = Math.sqrt(dekat);
        if (pilih && dekat < F.radiusSedot && b.umur > 1) {
          b.arus = pilih; b.s = idx / (pilih.length - 1); b.ox = x - pilih[idx][0]; b.oy = y - pilih[idx][1];
        } else if (pilih && dekat < F.radiusSedot * 2.5) { // mulai tertarik pelan
          b.x += (pilih[idx][0] - x) * 0.25 * dt; b.y += (pilih[idx][1] - y) * 0.25 * dt;
        }
        if (y > H + 40 || y < -40) lepas[i] = baru(i);
      } else {
        if (!daftarArus.includes(b.arus)) b.arus = daftarArus.reduce((a, t) => // arus digambar ulang tiap frame
          !a || Math.abs(t[0][0] - b.arus[0][0]) < Math.abs(a[0][0] - b.arus[0][0]) ? t : a, null);
        if (!b.arus) { lepas[i] = baru(i); continue; }
        b.s += dt * F.hisapAwal * (1 + 6 * b.s);
        const sisa = Math.exp(-dt / 0.3); b.ox *= sisa; b.oy *= sisa;
        const p = ambil(b.arus, b.s);
        x = p[0] + b.ox; y = p[1] + b.oy; b.x = x; b.y = y + scrollY;
        tarik = F.tarik * halus(b.s * 1.5);
        if (b.s >= 1) { kilat = Math.min(B.kedipMaks, kilat + B.kedipKuat); lepas[i] = baru(i); continue; }
      }
      const a = alfa * B.terang * S.volume.terang * halus(b.umur) * (1 - Math.abs(b.z - B.fokus) * 0.4);
      butir(60000 + i, x, y, b.z, ukuran(i, b.z), a, dt, i, undefined, tarik);
    }
  }

  // Butiran melayang di sekitar gambar portfolio dan ikut bergerak bersamanya
  const ikut_ = new Map(), gambar_ = new Map();
  // gambar portfolio ikut memanjang saat scroll cepat
  function distorsiGambar(dt) {
    const D = S.distorsiGambar;
    document.querySelectorAll(".panel").forEach((panel) => {
      const el = panel.querySelector("img") || panel, r = el.getBoundingClientRect();
      const tengah = r.top + r.height / 2, lama = gambar_.get(el) || [tengah, 0];
      let v = Math.abs(tengah - lama[0]) / Math.max(dt, 0.008);
      if (v > 8000) v = 0;
      const d = lama[1] + (Math.min(D.maks, v * D.kuat) - lama[1]) * (1 - Math.exp(-dt / 0.15));
      gambar_.set(el, [tengah, d]);
      el.style.scale = d > 0.002 ? `${1 - d * 0.35} ${1 + d}` : "";
    });
  }
  function ikutGambar(waktu, dt, alfa) {
    const G = S.ikutGambar;
    document.querySelectorAll(".panel").forEach((panel, n) => {
      const el = panel.querySelector("img") || panel, r = el.getBoundingClientRect();
      if (r.bottom < -150 || r.top > H + 150 || !r.width) return;
      const jumlah = Math.round((hp() ? G.perGambarHp : G.perGambar) * S.volume.jumlah);
      for (let j = 0; j < jumlah; j++) {
        const k = 20000 + n * 100 + j * 7, z = acak(k + 5);
        const sudut = waktu * G.putaran * (0.6 + acak(k)) + acak(k + 1) * 6.283, apung = G.apung * (0.4 + z);
        const arah = acak(k + 2) * 6.283, jarak = G.jarak * (0.5 + acak(k + 3));
        const tx = r.left + r.width / 2 + Math.cos(arah) * (r.width / 2 + jarak);
        const ty = r.top + r.height / 2 + Math.sin(arah) * (r.height / 2 + jarak);
        const p = ikut_.get(k) || [tx, ty], h = 1 - Math.exp(-dt / (G.kejar * (0.6 + acak(k + 6))));
        p[0] += (tx - p[0]) * h; p[1] += (ty - p[1]) * h;
        ikut_.set(k, p);
        const x = p[0] + Math.cos(sudut) * apung, y = p[1] + Math.sin(sudut) * apung;
        ctx = z > 0.6 ? dpn : blk;
        butir(k, x, y, z, ukuran(k, z) * G.ukuran, alfa * B.terang * S.volume.terang * (1 - Math.abs(z - B.fokus) * 0.4), dt, j);
      }
    });
  }

  const JALUR_PCB = [[[0.5, 0.5], [0.5, 0.3], [0.7, 0.14], [0.86, 0.14]], [[0.5, 0.5], [0.28, 0.5], [0.14, 0.66], [0.14, 0.86]], [[0.5, 0.5], [0.66, 0.66], [0.66, 0.86]]];
  // ---------- Kubus ----------
  const SUDUT = [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
  const SISI = [[0,3,2,1],[4,5,6,7],[0,1,5,4],[3,7,6,2],[0,4,7,3],[1,2,6,5]];
  const putar = ([x, y, z], a, b) => {
    const x1 = x * Math.cos(a) + z * Math.sin(a), z1 = -x * Math.sin(a) + z * Math.cos(a);
    return [x1, y * Math.cos(b) - z1 * Math.sin(b), y * Math.sin(b) + z1 * Math.cos(b)];
  };

  function kubus(ctx, pusat, s, a, b, R, ox, oy, alfa, waktu) {
    const F = R * 9; // jarak kamera
    const v = SUDUT.map((q) => {
      const r = putar(q, a, b);
      return [pusat[0] + r[0] * s, pusat[1] + r[1] * s, pusat[2] + r[2] * s];
    });
    const layar = v.map((q) => { const k = F / (F - q[2]); return [ox + q[0] * k, oy + q[1] * k]; });
    SISI.map((f) => {
      const tengah = [0, 1, 2].map((k) => f.reduce((j, i) => j + v[i][k], 0) / 4);
      const n = [0, 1, 2].map((k) => (tengah[k] - pusat[k]) / s); // arah hadap sisi
      return { f, z: tengah[2], n, tengah };
    }).sort((p, q) => p.z - q.z).forEach(({ f, n, tengah }) => {
      // sisi yang menghadap bola utama paling terang
      const l = Math.hypot(...tengah) || 1;
      const terang = jepit(-(n[0] * tengah[0] + n[1] * tengah[1] + n[2] * tengah[2]) / l);
      const g = ctx.createLinearGradient(layar[f[0]][0], layar[f[0]][1], layar[f[2]][0], layar[f[2]][1]);
      g.addColorStop(0, `rgba(${campurWarna(S.kubus.warna, S.kubus.kilau, terang)},${(0.3 + 0.6 * terang) * alfa})`);
      g.addColorStop(1, `rgba(${rgb(S.kubus.warna)},${(0.2 + 0.25 * terang) * alfa})`);
      ctx.fillStyle = g;
      ctx.strokeStyle = `rgba(200,235,255,${(0.35 + 0.5 * terang) * alfa})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      f.forEach((i, k) => ctx[k ? "lineTo" : "moveTo"](layar[i][0], layar[i][1]));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // jalur PCB di permukaan sisi, dialiri pulsa dari arah pusat
      const [A, C, D, E] = f.map((i) => layar[i]);
      const di = (u, v) => [0, 1].map((k) => campur(campur(A[k], C[k], u), campur(E[k], D[k], u), v));
      ctx.strokeStyle = `rgba(${rgb(S.pcb.warna)},${S.pcb.terang * alfa * (0.4 + 0.6 * terang)})`;
      JALUR_PCB.forEach((jalur, n) => {
        ctx.beginPath();
        jalur.forEach((q, k) => ctx[k ? "lineTo" : "moveTo"](...di(...q)));
        ctx.stroke();
        const t = halus((waktu / S.pcb.lamaPulsa + n * 0.3) % 1) * (jalur.length - 1), j = Math.min(jalur.length - 2, Math.floor(t));
        titik(INTI[0], ...di(campur(jalur[j][0], jalur[j + 1][0], t - j), campur(jalur[j][1], jalur[j + 1][1], t - j)), 4, alfa);
        titik(INTI[0], ...di(...jalur[jalur.length - 1]), 3, alfa * 0.7);
      });
    });
  }

  // ---------- Bola 1: bergoyang, dikelilingi kubus dan garis PCB ----------
  const DOT = Array.from({ length: S.bola.butiran }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / S.bola.butiran, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  });
  function pcb(ox, oy, x, y, waktu, i, alfa) {
    const dx = x - ox, dy = y - oy, m = Math.min(Math.abs(dx), Math.abs(dy));
    // jalur PCB: lurus, belok 45 derajat, lalu sampai ke kubus
    const p = Math.abs(dx) > Math.abs(dy)
      ? [[ox, oy], [ox + Math.sign(dx) * (Math.abs(dx) - m), oy], [x, y]]
      : [[ox, oy], [ox, oy + Math.sign(dy) * (Math.abs(dy) - m)], [x, y]];
    const w = rgb(S.pcb.warna);
    ctx.strokeStyle = `rgba(${w},${S.pcb.terang * alfa})`;
    ctx.lineWidth = S.pcb.tebal;
    ctx.beginPath();
    p.forEach((q, k) => ctx[k ? "lineTo" : "moveTo"](q[0], q[1]));
    ctx.stroke();
    const t = halus((waktu / S.pcb.lamaPulsa + i * 0.13) % 1) * 2, n = t < 1 ? 0 : 1, u = t - n;
    titik(INTI[0], campur(p[n][0], p[n + 1][0], u), campur(p[n][1], p[n + 1][1], u), 9, alfa);
    titik(INTI[0], x, y, 7, alfa * 0.6);
  }
  function bolaUtama(ox, oy, R, waktu, alfa) {
    const K = S.kubus, daftar = [];
    for (let i = 0; i < K.jumlah; i++) {
      const a = (i / K.jumlah) * 6.283 + waktu * K.putaran;
      const jarak = R * (K.jarak + 0.15 * ayun(waktu, 5, i * 2));
      const q = putar([Math.cos(a) * jarak, Math.sin(a * 2 + i) * R * 0.3, Math.sin(a) * jarak], sx * 0.6, -0.55 + sy * 0.4);
      daftar.push({ p: q, s: R * K.ukuran * (i % 2 ? 0.8 : 1.15), i });
    }
    daftar.sort((a, b) => a.p[2] - b.p[2]);
    const gambar = (k) => kubus(ctx, k.p, k.s, waktu * 0.4 + k.i, waktu * 0.3 + k.i * 0.7, R, ox, oy, alfa, waktu);
    daftar.forEach((k) => pcb(ox, oy, ox + k.p[0], oy + k.p[1], waktu, k.i, alfa));
    const k = kilatHalus;
    titik(BOLA[4], ox, oy, R * (4.5 + 3 * k), (0.55 + 0.45 * k) * alfa * S.bola.terang);
    daftar.filter((k) => k.p[2] < 0).forEach(gambar);
    titik(BOLA[2], ox, oy, R * (2 + 3.5 * k), k * 0.6 * alfa);
    titik(INTI[1], ox, oy, R * (1.7 + 0.1 * ayun(waktu, 4, 0) + 0.9 * k), alfa * S.bola.terang);
    DOT.forEach((d, j) => {
      const q = putar(d, waktu * 0.3, 0.5), depan = (q[2] + 1) / 2;
      titik(INTI[0], ox + q[0] * R * 1.15, oy + q[1] * R * 1.15, 2 + 5 * depan, alfa * (0.2 + 0.8 * depan));
    });
    daftar.filter((k) => k.p[2] >= 0).forEach(gambar);
  }

  // ---------- Putaran utama ----------
  let mx = 0, my = 0, sx = 0, sy = 0, gulir = scrollY, lalu = 0;
  addEventListener("pointermove", (e) => { mx = e.clientX / W - 0.5; my = e.clientY / H - 0.5; }, { passive: true });
  function gambar(ms) {
    if (!tenang) requestAnimationFrame(gambar);
    if (document.hidden || (ringan && ms - lalu < 32)) return;
    const dtAsli = Math.min(0.25, (ms - lalu) / 1000), dt = Math.min(0.05, dtAsli); lalu = ms;
    const lembut = tenang ? 1 : 1 - Math.exp(-dt / S.scrollHalus);
    gulir += (scrollY - gulir) * lembut;
    sx += (mx - sx) * lembut; sy += (my - sy) * lembut;
    const geser = 0; // butiran menempel pada halaman, tidak terguncang saat scroll
    const waktu = tenang ? 8 : ms / 1000;
    denyut = tenang ? 0.4 : window.DENYUT((ms / 1000 / S.denyut.periode) % 1);
    daftarArus = [];
    byg.clearRect(0, 0, W, H);
    for (const x of [prt, buram]) x.clearRect(0, 0, W, H);
    prt.globalCompositeOperation = "lighter";
    laju += (Math.min(1, Math.abs(scrollY - gulir) / 500) - laju) * 0.15; // kecepatan scroll untuk motion blur
    for (const x of [blk, dpn]) { x.clearRect(0, 0, W, H); x.globalCompositeOperation = "lighter"; }
    kilat *= Math.exp(-dt / B.kedipLama);
    kilatHalus += (kilat - kilatHalus) * (1 - Math.exp(-dt / 0.25));
    const akhir = clients ? halus((clients.getBoundingClientRect().top - H * 0.25) / (H * 0.65)) : 1;
    if (akhir <= 0) return;
    const h = home.getBoundingClientRect(), a = about.getBoundingClientRect();
    // sejajar tengah dengan judul "Visions" dan deskripsinya
    const teks = document.getElementById("about1");
    const ox = a.left + a.width * (hp() ? 0.5 : 0.775);
    const oy = a.top + (hp() || !teks ? a.height * 0.78 : teks.offsetTop + teks.offsetHeight / 2) +
      ayun(waktu, S.bola.lamaGoyang, 0) * S.bola.goyang;
    const R = Math.min(W, H) * S.bola.ukuran;
    if (a.bottom > -H * 0.2) {
      const P = (r, q) => [r.left + r.width * q[0], r.top + geser + r.height * q[1]];
      const jalur = (titik2, diAbout, ujung) => [...titik2.map((q) => P(h, q)), ...diAbout.map((q) => P(a, q)), ...ujung.map((q) => [ox + q[0] * R, oy + q[1] * R]), [ox, oy]];
      const n = hp() ? B.jumlahHp : B.jumlah;
      const serat_ = ringan || hp() ? F.jumlahHp : F.jumlah, lebar = F.lebar * (hp() ? 0.6 : 1);
      ctx = blk; aliran(jalur(B.jalurBelakang, [[0.45, 0.2]], [[-1.6, -1]]), serat_, lebar, waktu, 100, akhir);
      ctx = dpn; aliran(jalur(B.jalurDepan, [[0.74, 0.2]], [[-1.2, 1]]), serat_, lebar * 0.8, waktu, 5000, akhir * 0.85);
    }
    const po = portfolio.getBoundingClientRect();
    if (po.bottom > 0 && a.top < H) {
      const P = (r, x, y) => [r.left + r.width * x, r.top + r.height * y];
      const L = (x, y) => [ox + x * R, oy + y * R]; // titik relatif terhadap bola (satuan jari-jari)
      // beberapa arus deras, masing-masing punya lintasan sendiri menuju bola
      const D = S.arusDeras, n = ringan || hp() ? D.jumlahHp : D.jumlah;
      D.jalur.forEach((j, i) => {
        if (j.port) { // lengkung perspektif di section Portfolio, x dan y: bagian dari layar
          const jalurP = [...j.port.map(([x, y]) => [W * x, po.top + H * y]), ...j.akhir.map(([x, y]) => [ox + x * R, oy + y * R]), [ox, oy]];
          ctx = prt;
          aliran(jalurP, n, D.lebar, waktu, 9000 + i * 2000, akhir, 4.5);
          return;
        }
        const jalur = [
          ...(j.dariBawah == null ? [] : [[po.left + po.width * j.dariBawah, po.top + po.height * 1.15]]),
          ...j.awal.map(([x, y]) => [W * x, oy + y * R]), // x: bagian lebar layar, y: jari-jari dari bola
          ...j.lingkar.map(([x, y]) => [ox + x * R * D.lengkungan, oy + y * R * D.lengkungan]),
          [ox, oy],
        ];
        ctx = j.depan ? dpn : blk;
        aliran(jalur, n, D.lebar, waktu, 9000 + i * 2000, akhir);
      });
      for (const c of [blk, dpn]) { // arus memudar sebelum inti, agar bola terlihat bersih
        const g = c.createRadialGradient(ox, oy, 0, ox, oy, R * S.bola.bersih);
        g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.55, "rgba(0,0,0,0.85)"); g.addColorStop(1, "rgba(0,0,0,0)");
        c.globalCompositeOperation = "destination-out"; c.fillStyle = g;
        c.beginPath(); c.arc(ox, oy, R * S.bola.bersih, 0, 6.3); c.fill();
        c.globalCompositeOperation = "lighter";
      }
      if (!ringan) buram.drawImage(prt.canvas, 0, 0, W, H);
      ikutGambar(waktu, dtAsli, akhir);
      if (!ringan) distorsiGambar(dtAsli);
    }
    ctx = dpn; butiranLepas(waktu, dtAsli, akhir);
    ctx = blk;
    if (oy > -R * 6 && oy < H + R * 6) bolaUtama(ox, oy, R, waktu, akhir * halus((h.height * 0.9 - a.top) / (H * 0.5) + 0.25));
  }
  requestAnimationFrame(gambar);
  if (tenang) addEventListener("scroll", () => requestAnimationFrame(gambar), { passive: true });
})();
