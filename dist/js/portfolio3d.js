import { SETEL } from "./pengaturan.js?v=40";
import { TOKO } from "./toko.js";
// Galeri portfolio 3D bergelombang (Three.js)
import * as THREE from "three";

// ================= DATA KARYA: edit judul, penjelasan, ukuran cetak di sini =================
// ukuranCetak: isi misalnya "60 x 160 cm". Kalau kosong, barisnya tidak ditampilkan.
let KARYA = [];
// ============================================================================================

// Data karya dikelola lewat halaman admin
KARYA = await fetch("dist/data/karya.json", { cache: "no-store" }).then((r) => (r.ok ? r.json() : [])).catch(() => []);
const isVideo = (f) => /\.(mp4|webm)$/i.test(f);
const kategori = (pola) => (k) => pola.test(k.kategori);
// Urutan menu; kategori baru dari admin otomatis ikut
const BAKU = [["stiker", "Stiker", /stiker/i], ["banner", "Banner", /banner/i], ["", "Semua", null], ["poster", "Poster", /poster/i], ["sosial", "Sosmed", /sosial/i]];
const lain = [...new Set(KARYA.map((k) => k.kategori))].filter((n) => !BAKU.some((f) => f[2]?.test(n)));
const FILTER = [...BAKU.map(([id, nama, pola]) => [id, nama, pola ? kategori(pola) : () => true]), ...lain.map((n) => [n.toLowerCase(), n, (k) => k.kategori === n])]
  .filter((f) => !f[0] || KARYA.some(f[2]));
let pilih = FILTER.find((f) => f[0] === new URLSearchParams(location.search).get("k")) || FILTER.find((f) => !f[0]);

const gsap = window.gsap;
let N = KARYA.length;
const tenang = matchMedia("(prefers-reduced-motion: reduce)").matches;
const FAKTOR_CERAH_BG_KARYA = 1.3;
const TAMBAHAN_CERAH_BG_KARYA = 10;

// Kecilkan gambar besar sebelum dikirim ke GPU
function muat(k) {
  return new Promise((ok, gagal) => {
    if (isVideo(k.file)) {
      const v = Object.assign(document.createElement("video"), { muted: true, loop: true, playsInline: true, preload: "auto" });
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      const habis = setTimeout(() => gagal(new Error("Video terlalu lama dimuat: " + k.file)), 20000);
      v.onloadeddata = () => {
        clearTimeout(habis);
        k.px = [v.videoWidth, v.videoHeight];
        ok({ tex: new THREE.VideoTexture(v), rasio: v.videoWidth / v.videoHeight, video: v });
      };
      v.onerror = () => { clearTimeout(habis); gagal(new Error("Video tidak bisa diputar: " + k.file)); };
      v.src = "dist/Image/" + k.file;
      v.play().catch(() => {});
      return;
    }
    const img = new Image();
    img.onload = () => {
      k.px = k.px || [img.width, img.height];
      const s = Math.min(1, 1600 / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * s);
      c.height = Math.round(img.height * s);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      const tex = new THREE.CanvasTexture(c);
      tex.anisotropy = 4;
      ok({ tex, rasio: img.width / img.height });
    };
    img.onerror = gagal;
    img.src = "dist/Image/" + k.file;
  });
}

const vertexShader = `
  uniform float uAmp, uVel, uW;
  varying vec2 vUv;
  void main(){
    vUv = uv;
    vec4 p = modelMatrix * vec4(position, 1.0);
    // ombak dihitung dari posisi di layar, jadi menyambung mulus antar kartu
    float x = p.x / uW; // -0.5 = tepi kiri layar, 0.5 = tepi kanan
    p.z += uAmp * max(1.0 - 2.6 * x * x, 0.0); // satu cembung lebar, tanpa riak
    gl_Position = projectionMatrix * viewMatrix * p;
  }`;

const fragmentShader = `
  uniform sampler2D map;
  uniform vec2 uCover;
  uniform float uHover, uOpen, uAlpha, uRedup, uVideo, uFokus;
  varying vec2 vUv;
  void main(){
    vec2 uv = (vUv - 0.5) * uCover + 0.5;
    vec4 c = texture2D(map, uv);
    if (uVideo > 0.5) c.rgb = mix(pow(c.rgb * 0.9478672986 + 0.0521327014, vec3(2.4)), c.rgb * 0.0773993808, vec3(lessThanEqual(c.rgb, vec3(0.04045))));
    float warna = max(uHover, uOpen); // semua abu-abu, berwarna saat disorot atau dibuka
    float abu = dot(c.rgb, vec3(0.299, 0.587, 0.114));
    vec3 rgb = mix(vec3(abu) * 0.22, c.rgb, warna);
    rgb = mix(rgb, vec3(abu) * 0.6, uRedup);
    gl_FragColor = vec4(rgb, c.a * uAlpha);
    #include <colorspace_fragment>
  }`;

async function mulai() {
  const hasil = await Promise.all(KARYA.map((k) => muat(k).catch((e) => (console.warn("Karya dilewati:", k.file, e), null))));
  const aset = hasil.filter(Boolean);
  KARYA = KARYA.filter((_, i) => hasil[i]);
  N = KARYA.length;
  if (!N) throw new Error("Data karya kosong");
  aset.forEach((a) => (a.tex.colorSpace = THREE.SRGBColorSpace));

  const root = document.createElement("main");
  root.id = "p3d";
  root.innerHTML = `
    <div class="p3d-daftar"></div>
    <p class="p3d-petunjuk">Scroll / geser &middot; klik gambar</p>
    <p class="p3d-judul-hover"></p>
    <nav class="p3d-filter" aria-label="Filter karya"><div>${FILTER.map((f) => `<button type="button">${f[1]}</button>`).join("")}</div></nav>
    <div class="p3d-hitung"><div></div><p>Klik gambar di samping untuk ganti karya</p></div>
    <section class="p3d-info" aria-live="polite">
      <p class="p3d-klien"></p>
      <h2></h2>
      <p class="p3d-teks"></p>
      <dl></dl>
      <button type="button" class="p3d-suara btn-glow btn-kecil" data-aksi="suara" hidden>Nyalakan suara</button>
      <a class="p3d-pesan btn-glow btn-wa" target="_blank" rel="noopener">Pesan desain seperti ini</a>
      <div class="p3d-nav">
        <button type="button" data-aksi="prev" aria-label="Karya sebelumnya" title="Karya sebelumnya">
          <span class="p3d-nav-flair" aria-hidden="true"></span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path class="p3d-icon-main" d="M15 5.5 8.5 12l6.5 6.5"/>
            <path class="p3d-icon-target" d="M18 5.5 11.5 12l6.5 6.5M9 5.5 2.5 12 9 18.5"/>
          </svg>
        </button>
        <button type="button" data-aksi="next" aria-label="Karya berikutnya" title="Karya berikutnya">
          <span class="p3d-nav-flair" aria-hidden="true"></span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path class="p3d-icon-main" d="m9 5.5 6.5 6.5L9 18.5"/>
            <path class="p3d-icon-target" d="m6 5.5 6.5 6.5L6 18.5m9-13 6.5 6.5-6.5 6.5"/>
          </svg>
        </button>
        <button type="button" data-aksi="tutup" aria-label="Tutup detail" title="Tutup detail">
          <span class="p3d-nav-flair" aria-hidden="true"></span>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path class="p3d-icon-main" d="m6 6 12 12M18 6 6 18"/>
            <path class="p3d-icon-target" d="m6 6 12 12M18 6 6 18"/>
          </svg>
        </button>
      </div>
    </section>`;

  const renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  root.prepend(renderer.domElement);
  document.body.appendChild(root);
  document.body.classList.add("p3d-aktif");

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 1, 10000);
  const geo = new THREE.PlaneGeometry(1, 1, 24, 48);
  const uTime = { value: 0 };
  const uVel = { value: 0 };
  const uAmp = { value: 0 };
  const uW = { value: 1 };

  const buatMesh = (a) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true,
      uniforms: {
        uTime, uVel, uAmp, uW,
        map: { value: a.tex }, uCover: { value: new THREE.Vector2(1, 1) },
        uHover: { value: 0 }, uFokus: { value: 0 }, uOpen: { value: 0 }, uAlpha: { value: 1 }, uRedup: { value: 0 }, uVideo: { value: a.video ? 1 : 0 },
      },
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, u: mat.uniforms };
  };

  const item = KARYA.map((_, i) => {
    const a = aset[i];
    const { mesh, u } = buatMesh(a);
    return { mesh, u, salinan: [], rasio: a.rasio, video: a.video, lihat: undefined, open: 0, masuk: tenang ? 1 : 0, x: 0, y: 0, w: 1, h: 1, lolos: pilih[2](KARYA[i]), s: pilih[2](KARYA[i]) ? 1 : 0 };
  });

  let W, H, lebar, tinggi, jarak, total, putar, batas;
  let T = 0; const kum = []; // jumlah dan posisi gambar yang tampil
  let energi = 0, energiAntara = 0, arahOmbak = 0;
  let target = 0, posisi = 0, aktif = -1, hover = -1;
  const slide = { g: 0 };
  const petunjuk = root.querySelector(".p3d-petunjuk");
  const jepit = (v) => (putar ? v : THREE.MathUtils.clamp(v, -batas, batas));
  function resize() {
    W = innerWidth; H = innerHeight;
    uW.value = W;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.z = H / 2 / Math.tan(THREE.MathUtils.degToRad(22.5));
    camera.updateProjectionMatrix();
    tinggi = H * (W < 768 ? SETEL.tinggiHp : SETEL.tinggiLayar);
    const sela = W < 768 ? SETEL.selaHp : SETEL.sela;
    lebar = tinggi * SETEL.lebarStrip;
    jarak = lebar + sela;
    ukurBaris();
    ukurBaris();
    target = jepit(target);
    posisi = jepit(posisi);
    if (!putar && aktif >= 0) slide.g = aktif;
    petunjuk.innerHTML = putar || batas ? "Scroll / geser &middot; klik gambar" : "Klik gambar";
  }
  addEventListener("resize", resize);
  resize();

  const mod = (v, m) => ((v % m) + m) % m;
  // posisi x sebuah slice: berulang tanpa ujung, atau diam di tengah bila karyanya sedikit
  // Deretan hanya menghitung gambar yang tampil (it.s: 1 = tampil, 0 = tersaring)

  function ukurBaris() {
    T = 0;
    item.forEach((it, i) => { kum[i] = T + it.s / 2; T += it.s; });
    total = jarak * T;
    putar = T >= 5.5; // karya sedikit tidak diulang
    batas = putar ? 0 : Math.max(0, (total - jarak) / 2); // tiap gambar tetap bisa sampai ke tengah
  }
  const dasar = (i) => (putar ? kum[i] : kum[i] - T / 2) * jarak;
  const xStrip = (i) => (putar ? mod(dasar(i) - posisi + total / 2, total) - total / 2 : dasar(i) - posisi);
  // Area fokus: hanya gambar di sekitar tengah (jarak < radiusFokus) yang membesar dan miring
  function fokus(x) {
    const E = energi;
    const R = SETEL.radiusFokus, d = x / jarak;
    if (Math.abs(d) >= R) return { x: x + Math.sign(d) * lebar * SETEL.besarLebar * E * R / 2, f: 0 };
    const sudut = Math.PI * d / R;
    return {
      x: x + lebar * SETEL.besarLebar * E * 0.5 * (d + Math.sin(sudut) * R / Math.PI), // ruang agar tidak menumpuk
      f: 0.5 * (1 + Math.cos(sudut)),
    };
  }
  const daftarTampil = () => item.map((_, i) => i).filter((i) => item[i].lolos);

  // Kotak gambar saat dibuka (proporsi asli)
  function kotakBesar(it) {
    const hp = W < 768;
    const maxW = hp ? W * 0.86 : (W - Math.min(W * 0.4, 460)) * 0.82;
    const maxH = hp ? H * 0.38 : H * 0.76;
    const h = Math.min(maxH, maxW / it.rasio);
    return {
      w: h * it.rasio, h,
      x: hp ? 0 : -Math.min(W * 0.4, 460) / 2 + 10,
      y: hp ? H / 2 - 90 - maxH / 2 : 0,
    };
  }

  const info = root.querySelector(".p3d-info");
  const tombolSuara = info.querySelector(".p3d-suara");
  function bisukan() {
    item.forEach((it) => it.video && (it.video.muted = true));
    tombolSuara.textContent = "Nyalakan suara";
  }
  const judulHover = root.querySelector(".p3d-judul-hover");
  const navButtons = Array.from(root.querySelectorAll(".p3d-nav button"));
  if (window.MorphSVGPlugin) gsap.registerPlugin(window.MorphSVGPlugin);

  root.querySelectorAll(".p3d-nav button").forEach((button) => {
    const icon = button.querySelector(".p3d-icon-main");
    const targetPath = button.querySelector(".p3d-icon-target");
    const flair = button.querySelector(".p3d-nav-flair");
    const morph = gsap.timeline({ paused: true });

    morph
      .to(icon, { morphSVG: targetPath, duration: 0.38, ease: "power2.inOut" })
      .to(button, { scale: 1.06, duration: 0.25, ease: "power2.out" }, 0);

    if (button.dataset.aksi === "tutup") // silang tipis menjadi silang tebal
      morph.to(icon, { strokeWidth: 4, duration: 0.38, ease: "back.out(3)" }, 0);
    button.addEventListener("pointerenter", () => morph.play());
    button.addEventListener("pointerleave", () => {
      if (!button.matches(":focus")) morph.reverse();
    });
    button.addEventListener("focus", () => morph.play());
    button.addEventListener("blur", () => morph.reverse());
  });

  function isiInfo(i) {
    const k = KARYA[i];
    const [pw, ph] = k.px;
    const r = pw / ph;
    const bentuk = r > 1.1 ? "Lanskap" : r < 0.9 ? "Potret" : "Persegi";
    info.querySelector(".p3d-klien").textContent = k.klien;
    info.querySelector("h2").textContent = k.judul;
    info.querySelector(".p3d-teks").textContent = k.teks;
    const baris = [
      ["Jenis", k.kategori],
      ["Ukuran file", `${pw} × ${ph} px`],
      ["Orientasi", `${bentuk} (${r >= 1 ? r.toFixed(2) + " : 1" : "1 : " + (1 / r).toFixed(2)})`],
    ];
    if (k.ukuranCetak) baris.splice(1, 0, ["Ukuran cetak", k.ukuranCetak]);
    info.querySelector("dl").replaceChildren(...baris.map(([a, b]) => {
      const d = document.createElement("div");
      d.innerHTML = "<dt></dt><dd></dd>";
      d.firstChild.textContent = a;
      d.lastChild.textContent = b;
      return d;
    }));
  }

  const bgAwal = getComputedStyle(document.body).backgroundColor;
  function rgbDariWarna(warna) {
    const hex = warna.match(/^#([0-9a-f]{6})$/i);
    if (hex) {
      const nilai = parseInt(hex[1], 16);
      return { r: nilai >> 16, g: (nilai >> 8) & 255, b: nilai & 255 };
    }

    const rgb = warna.match(/^rgba?\(\s*(\d+)[,\s]+(\d+)[,\s]+(\d+)/i);
    if (rgb) return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]) };
    throw new Error(`Warna background karya tidak valid: ${warna}`);
  }

  function gantiWarnaNavigasi(warna) {
    const c = rgbDariWarna(warna);
    const t = (v) => Math.min(230, Math.round(v * 3 + 30));
    root.style.setProperty("--aksen", `rgb(${t(c.r)}, ${t(c.g)}, ${t(c.b)})`);
  }

  gantiWarnaNavigasi(bgAwal);

  function gantiBg(warna) {
    gsap.to(document.body, {
      backgroundColor: warna,
      duration: 1.0,
      ease: "power2.out",
      overwrite: "auto",
    });
  }

  function cerahkanBgKarya(warna) {
    const { r, g, b } = rgbDariWarna(warna);
    const cerahkan = (nilai) =>
      Math.min(255, Math.round(nilai * FAKTOR_CERAH_BG_KARYA + TAMBAHAN_CERAH_BG_KARYA));
    return `rgb(${cerahkan(r)}, ${cerahkan(g)}, ${cerahkan(b)})`;
  }

  const garis = KARYA.map((k, j) => {
    const g = document.createElement("button");
    g.type = "button";
    g.setAttribute("aria-label", k.judul);
    g.dataset.total = N;
    g.appendChild(document.createElement("i"));
    g.onclick = () => {
      let d = mod(j - aktif, N); if (d > N / 2) d -= N; // jalur terdekat
      if (d) buka(mod(aktif + d, N), d);
    };
    return g;
  });
  root.querySelector(".p3d-hitung div").append(...garis);
  function buka(i, arah = 0) {
    if (aktif < 0) slide.g = i;
    else {
      if (!arah) { arah = mod(i - aktif, N); if (arah > N / 2) arah -= N; }
      gsap.to(slide, { g: putar ? Math.round(slide.g) + arah : i, duration: tenang ? 0 : SETEL.durasiGeser, ease: SETEL.gerak, overwrite: true });
    }
    aktif = i;
    info.scrollTop = 0;
    const pesan = info.querySelector(".p3d-pesan");
    pesan.hidden = !TOKO.wa;
    pesan.href = `https://wa.me/${TOKO.wa}?text=` + encodeURIComponent(`Halo NUR BANNER, saya mau pesan desain seperti "${KARYA[i].judul}".`);
    const ada = daftarTampil();
    garis.forEach((g, j) => {
      g.hidden = !item[j].lolos;
      g.classList.toggle("kini", j === i);
      g.dataset.n = ada.indexOf(j) + 1;
      g.dataset.total = ada.length;
    });
    navButtons.forEach((t) => (t.disabled = !putar && ((t.dataset.aksi === "prev" && i === ada[0]) || (t.dataset.aksi === "next" && i === ada[ada.length - 1]))));
    bisukan();
    tombolSuara.hidden = !item[i].video;
    isiInfo(i);
    const warnaKarya = KARYA[i].bg || bgAwal;
    gantiBg(KARYA[i].bg ? cerahkanBgKarya(warnaKarya) : warnaKarya);
    gantiWarnaNavigasi(warnaKarya);
    root.classList.add("detail");
    root.classList.remove("tunjuk");
    item.forEach((it, j) =>
      gsap.to(it, { open: 1, duration: SETEL.durasiBuka, ease: SETEL.gerak, overwrite: "auto" }));
    gsap.to(info, { autoAlpha: 1, duration: 0.4, delay: 0.5, overwrite: true });
    gsap.fromTo(info.children, { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, stagger: 0.06, delay: 0.55, ease: "power3.out", overwrite: true });
  }

  function tutup() {
    if (aktif < 0) return;
    bisukan();
    target = posisi = jepit(dasar(aktif)); // galeri berpusat di karya terakhir
    aktif = -1;
    gantiBg(bgAwal);
    gantiWarnaNavigasi(bgAwal);
    root.classList.remove("detail");
    item.forEach((it) => gsap.to(it, { open: 0, duration: SETEL.durasiBuka, ease: SETEL.gerak, overwrite: "auto" }));
    gsap.to(info, { autoAlpha: 0, duration: 0.3, overwrite: true });
  }

  // --- Tambahkan kembali 2 blok ini ---
  const pindah = (arah) => {
    let i = aktif, langkah = 0;
    do { i += arah; langkah += arah; if (!putar && (i < 0 || i >= N)) return; i = mod(i, N); } while (!item[i].lolos && Math.abs(langkah) < N);
    buka(i, langkah);
  };

  info.addEventListener("click", (e) => {
    if (e.target === info) { const i = diBawah(e.clientX, e.clientY); if (i >= 0) buka(i); }
    const aksi = e.target.closest("button")?.dataset.aksi;
    if (aksi === "prev") pindah(-1);
    if (aksi === "next") pindah(1);
    if (aksi === "tutup") tutup();
    if (aksi === "suara") {
      const v = item[aktif]?.video;
      if (!v) return;
      v.muted = !v.muted;
      if (!v.muted) v.currentTime = 0;
      v.play().catch(() => {});
      tombolSuara.textContent = v.muted ? "Nyalakan suara" : "Matikan suara";
    }
  });
  // ----------------------------------

  const daftar = root.querySelector(".p3d-daftar");
  KARYA.forEach((k, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = `${k.judul} - ${k.klien}`;
    b.addEventListener("click", () => buka(i));
    daftar.appendChild(b);
  });

  let salinanSorot = -1; // -1 = gambar utama, selain itu nomor salinan
  let kotak = []; // posisi semua gambar (termasuk salinan) pada frame terakhir
  function diBawah(x, y) {
    const px = x - W / 2, py = H / 2 - y;
    const k = kotak.find((k) => Math.abs(px - k.x) < k.w / 2 && Math.abs(py - k.y) < k.h / 2);
    salinanSorot = k ? k.n : -1;
    return k ? k.i : -1;
  }

  let tekan = null;
  // ---------- Menu kategori geser ----------
  // Menu kategori berputar tanpa ujung (looping), bisa diklik, di-scroll, atau diseret
  const menu = root.querySelector(".p3d-filter"), rel = menu.firstElementChild, K = FILTER.length;
  const salinan = K < 7 ? 2 : 1, M = K * salinan;
  for (let n = 1; n < salinan; n++) [...rel.children].slice(0, K).forEach((t) => rel.append(t.cloneNode(true)));
  const tab = [...rel.children], roda = { p: FILTER.indexOf(pilih) };
  let tuju = roda.p, seret = null, jeda = 0, baruSeret = false;
  const putarMod = (v, n) => ((v % n) + n) % n;
  function susunMenu() {
    const langkah = innerWidth < 600 ? 90 : 126;
    tab.forEach((t, j) => {
      const d = putarMod(j - roda.p + M / 2, M) - M / 2, a = Math.abs(d), dekat = Math.max(0, 1 - a);
      t.style.transform = `translate(-50%, -50%) translateX(${d * langkah}px) scale(${1 + 0.45 * dekat * dekat * (3 - 2 * dekat)})`;
      t.style.opacity = a < 1 ? 1 - 0.45 * a : Math.max(0, 0.55 - (a - 1) * 0.36);
      t.style.visibility = a > 2.45 ? "hidden" : "";
      t.setAttribute("aria-current", a < 0.5);
    });
  }
  function geserMenu(ke, lama = 1.15) {
    tuju = ke;
    gsap.to(roda, { p: ke, duration: tenang ? 0 : lama, ease: "power3.inOut", overwrite: true, onUpdate: susunMenu, onComplete: susunMenu });
  }
  function saring() {
    const i = putarMod(Math.round(tuju), K);
    if (FILTER[i] === pilih || aktif >= 0) return;
    pilih = FILTER[i];
    history.replaceState(history.state, "", "?k=" + pilih[0]);
    item.forEach((it, j) => (it.lolos = pilih[2](KARYA[j])));
    let jangkar = -1; // anggota yang paling dekat dengan tengah layar
    item.forEach((it, j) => { if (it.lolos && (jangkar < 0 || Math.abs(xStrip(j)) < Math.abs(xStrip(jangkar)))) jangkar = j; });
    const awal = item[jangkar].s > 0.5 ? xStrip(jangkar) : 0, jalan = { t: 0 }, dari = posisi;
    item.forEach((it) => gsap.to(it, { s: it.lolos ? 1 : 0, duration: tenang ? 0 : 1.15, ease: "power3.inOut", overwrite: "auto" }));
    gsap.to(jalan, { t: 1, duration: tenang ? 0 : 1.15, ease: "power3.inOut", overwrite: true, onUpdate: () => { ukurBaris(); target = posisi = putar ? dasar(jangkar) - awal * (1 - jalan.t) : dari * (1 - jalan.t); } });
  }
  const langkahMenu = (arah) => { if (aktif >= 0) return; geserMenu(Math.round(tuju) + arah); saring(); };
  tab.forEach((t, j) => (t.onclick = () => { if (!baruSeret) langkahMenu(Math.round(putarMod(j - tuju + M / 2, M) - M / 2)); }));
  menu.addEventListener("wheel", (e) => { e.preventDefault(); if (e.timeStamp - jeda < 260) return; jeda = e.timeStamp; langkahMenu(Math.sign(e.deltaY || e.deltaX)); }, { passive: false });
  menu.addEventListener("pointerdown", (e) => { if (aktif >= 0) return; gsap.killTweensOf(roda); seret = { x: e.clientX, p: roda.p }; baruSeret = false; });
  addEventListener("pointermove", (e) => {
    if (!seret) return;
    const dx = e.clientX - seret.x;
    if (Math.abs(dx) > 6) baruSeret = true;
    if (baruSeret) { roda.p = tuju = seret.p - dx / (innerWidth < 600 ? 90 : 126); susunMenu(); }
  });
  const lepasMenu = () => { if (!seret) return; seret = null; if (baruSeret) { geserMenu(Math.round(roda.p), 0.7); saring(); setTimeout(() => (baruSeret = false), 50); } else geserMenu(Math.round(roda.p), 0.7); };
  addEventListener("pointerup", lepasMenu);
  addEventListener("pointercancel", lepasMenu);
  addEventListener("resize", susunMenu);
  document.fonts.ready.then(susunMenu);
  susunMenu();

  const diInfo = (e) => e.target.closest(".p3d-info, .p3d-daftar, .p3d-filter, .p3d-hitung");
  root.addEventListener("pointerdown", (e) => {
    if (diInfo(e) || e.button !== 0) return;
    // kalau pemutaran otomatis ditahan browser, sentuhan pertama memulainya
    item.forEach((it) => it.video && it.lihat && it.video.paused && it.video.play().catch(() => {}));
    tekan = { x: e.clientX, y: e.clientY, awal: target, geser: false };
    root.setPointerCapture(e.pointerId);
  });
  root.addEventListener("pointermove", (e) => {
    if (tekan) {
      const dx = e.clientX - tekan.x;
      if (Math.hypot(dx, e.clientY - tekan.y) > 6) tekan.geser = true;
      if (tekan.geser && aktif < 0) {
        target = jepit(tekan.awal - dx * 1.6);
        root.classList.add("geser");
      }
      return;
    }
    if (diInfo(e)) return;
    hover = diBawah(e.clientX, e.clientY);
    root.classList.toggle("tunjuk", hover >= 0 && aktif < 0);
    judulHover.textContent = hover >= 0 ? KARYA[hover].judul : "";
  });
  root.addEventListener("pointerup", (e) => {
    if (!tekan) return;
    if (!tekan.geser) {
      const i = diBawah(e.clientX, e.clientY);
      if (i >= 0) buka(i);
      else tutup();
    }
    else if (aktif >= 0) {
      const dx = e.clientX - tekan.x, dy = e.clientY - tekan.y;
      if (Math.abs(dy) > Math.abs(dx)) tutup();
      else if (Math.abs(dx) > 40) pindah(dx < 0 ? 1 : -1);
    }
    tekan = null;
    root.classList.remove("geser");
    if (e.pointerType !== "mouse") hover = -1;
  });
  root.addEventListener("pointercancel", () => { tekan = null; root.classList.remove("geser"); });
  root.addEventListener("pointerleave", () => (hover = -1));
  root.addEventListener("wheel", (e) => {
    if (diInfo(e)) return;
    e.preventDefault();
    if (aktif >= 0) return tutup();
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    // scroll ke bawah = galeri bergerak ke kanan, ke atas = ke kiri
    const arah = d === e.deltaY ? -1 : 1; // geser samping trackpad tetap searah jari
    target = jepit(target + arah * d * (e.deltaMode === 1 ? 30 : 1));
  }, { passive: false });
  addEventListener("keydown", (e) => {
    if (e.key === "Escape") tutup();
    if (e.key === "ArrowRight") aktif >= 0 ? pindah(1) : (target = jepit(target + jarak));
    if (e.key === "ArrowLeft") aktif >= 0 ? pindah(-1) : (target = jepit(target - jarak));
  });

  // Animasi masuk
  if (!tenang) {
    gsap.from(".p3d-filter a", { y: -16, opacity: 0, duration: 0.8, stagger: 0.07, ease: "back.out(1.7)", clearProps: "all" });
    item.forEach((it, i) =>
      gsap.to(it, { masuk: 1, duration: 1.4, delay: 0.2 + Math.abs(xStrip(i)) / W * 0.8, ease: "expo.out" }));
    gsap.from("#logo", { x: -100, opacity: 0, duration: 1.5, ease: "power4.out" });
  }

  let waktuLalu = 0, antara = posisi, keluaran = posisi, velAntara = 0;
  let sudahMemberiTandaSiap = false;
  renderer.setAnimationLoop((ms) => {
    const dt = Math.min((ms - waktuLalu) / 16.67 || 1, 3);
    waktuLalu = ms;
    const sebelum = posisi;
    // Makin kecil angkanya (misal 0.94), makin licin & berat rasa scroll-nya
    // dua tahap penghalusan = mulai pelan, lalu berhenti pelan (ease in-out)
    if (posisi !== keluaran) antara = posisi; // posisi dipindah paksa (ganti kategori)
    const h = tenang ? 1 : 1 - Math.pow(SETEL.licin, dt * 1.7);
    antara += (target - antara) * h;
    posisi += (antara - posisi) * h;
    keluaran = posisi;

    // Kekuatan ombak mengikuti kecepatan scroll; naik dan surut bertahap
    const laju = tenang ? 0 : (posisi - sebelum) / dt;
    const mentah = 1 - Math.exp(-Math.abs(laju) / SETEL.ombakPeka);
    energiAntara += (mentah - energiAntara) * (1 - Math.pow(mentah > energiAntara ? 0.88 : 0.95, dt));
    energi += (energiAntara - energi) * (1 - Math.pow(0.85, dt));
    arahOmbak += (THREE.MathUtils.clamp(laju / 30, -1, 1) - arahOmbak) * (1 - Math.pow(0.93, dt));
    uVel.value = arahOmbak;
    uTime.value = ms / 1000;

    const adaDetail = item.reduce((m, it) => Math.max(m, it.open), 0);

    // Posisi deretan sejajar saat preview, berpusat di karya ke-c
    const tinggiBaris = kotakBesar(item[mod(Math.round(slide.g), N)]).h;
    const celah = W * (W < 768 ? SETEL.celahHp : SETEL.celah);
    const xBaris = (i, c) => {
      let d = i - c;
      if (putar) { d = mod(d, N); if (d > N / 2) d -= N; }
      const arah = Math.sign(d);
      let x = 0;
      for (let n = 0; n !== d; n += arah)
        { const p = item[mod(c + n, N)], q = item[mod(c + n + arah, N)];
          x += arah * (tinggiBaris * (p.rasio * p.s + q.rasio * q.s) / 2 + celah * (p.s + q.s) / 2); }
      return x;
    };
    const c0 = putar ? Math.floor(slide.g) : THREE.MathUtils.clamp(Math.floor(slide.g), 0, N - 1);
    const c1 = putar ? c0 + 1 : Math.min(c0 + 1, N - 1);
    const pecahan = slide.g - c0;

    ukurBaris();
    kotak = [];
    uAmp.value = camera.position.z * SETEL.ombakTinggi * energi * (1 - adaDetail); // rata saat diam dan saat preview
    const nSalin = putar && total > 1 ? Math.ceil((W / 2 + lebar * 3) / total) : 0;
    item.forEach((it, i) => {
      const o = it.open;
      const besar = kotakBesar(it);
      const mix = THREE.MathUtils.lerp;
      const geser = mix(xBaris(i, c0), xBaris(i, c1), pecahan);
      const strip = xStrip(i), fk = fokus(strip);
      const lebarKartu = (f) => lebar * (1 + SETEL.besarLebar * f * energi);
      const tinggiKartu = (f) => tinggi * (1 + SETEL.besarTinggi * f * energi + it.u.uHover.value * SETEL.hoverNaik);
      it.w = mix(lebarKartu(fk.f), tinggiBaris * it.rasio, o) * it.s;
      it.h = mix(tinggiKartu(fk.f), tinggiBaris, o) * it.s;
      it.mesh.visible = it.s > 0.01;
      it.x = mix(fk.x, besar.x + geser, o);
      it.y = mix(0, besar.y, o) - (1 - it.masuk) * H;
      it.mesh.scale.set(it.w, it.h, 1);
      it.mesh.position.set(it.x, it.y, o * 2);
      it.mesh.renderOrder = o > 0.01 ? 1 : 0;

      // video di luar layar dijeda supaya tetap ringan
      if (it.video) {
        const lihat = nSalin > 0 || Math.abs(it.x) - it.w / 2 < W / 2;
        if (lihat !== it.lihat) {
          it.lihat = lihat;
          lihat ? it.video.play().catch(() => {}) : it.video.pause();
        }
      }

      const rp = it.w / it.h; // crop "cover"
      it.u.uCover.value.set(Math.min(1, rp / it.rasio), Math.min(1, it.rasio / rp));
      it.u.uOpen.value = o;
      it.u.uHover.value += ((i === hover && salinanSorot < 0 && aktif < 0 ? 1 : 0) - it.u.uHover.value) * 0.1;
      const jauh = Math.min(1, Math.abs(putar ? mod(i - slide.g + N / 2, N) - N / 2 : i - slide.g));
      it.u.uRedup.value = o * jauh;
      it.u.uAlpha.value = 1 - 0.4 * adaDetail * jauh;
      it.u.uFokus.value = fk.f;
      if (it.mesh.visible) kotak.push({ i, n: -1, x: it.x, y: it.y, w: it.w, h: it.h });

      // salinan di kiri dan kanan agar deretan rapat tetap tersambung tanpa ujung
      while (it.salinan.length < nSalin * 2) it.salinan.push(buatMesh(aset[i]));
      it.salinan.forEach((c, n) => {
        const m = (Math.floor(n / 2) + 1) * (n % 2 ? -1 : 1);
        const g = fokus(strip + m * total);
        const w = lebarKartu(g.f) * it.s, h = tinggi * (1 + SETEL.besarTinggi * g.f * energi + c.u.uHover.value * SETEL.hoverNaik) * it.s, y = -(1 - it.masuk) * H;
        c.mesh.visible = n < nSalin * 2 && it.s > 0.01 && adaDetail < 0.99 && Math.abs(g.x) - w / 2 < W / 2;
        if (!c.mesh.visible) return;
        c.mesh.scale.set(w, h, 1);
        c.mesh.position.set(g.x, y, 0);
        const r = w / h;
        c.u.uCover.value.set(Math.min(1, r / it.rasio), Math.min(1, it.rasio / r));
        c.u.uFokus.value = g.f;
        c.u.uHover.value += ((i === hover && salinanSorot === n && aktif < 0 ? 1 : 0) - c.u.uHover.value) * 0.1;
        c.u.uAlpha.value = 1 - adaDetail;
        kotak.push({ i, n, x: g.x, y, w, h });
      });
    });
    renderer.render(scene, camera);
    if (!sudahMemberiTandaSiap) {
      sudahMemberiTandaSiap = true;
      window.dispatchEvent(new Event("nur-page-ready"));
    }
  });
}

// Kalau WebGL / gambar gagal dimuat, galeri lama tetap tampil.
mulai().catch((err) => {
  document.body.classList.remove("p3d-aktif");
  document.getElementById("p3d")?.remove();
  console.warn("Galeri 3D tidak aktif:", err);
  window.dispatchEvent(new Event("nur-page-ready"));
});
