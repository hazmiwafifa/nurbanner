import { SETEL } from "./pengaturan.js?v=57";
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

// Tanda play di atas sampul video
function gambarPlay(c) {
  const g = c.getContext("2d"), x = c.width / 2, y = c.height / 2, r = Math.min(c.width, c.height) * 0.11;
  g.fillStyle = "rgba(0,0,0,.55)";
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  g.fillStyle = "#fff";
  g.beginPath(); g.moveTo(x - r * 0.3, y - r * 0.45); g.lineTo(x + r * 0.5, y); g.lineTo(x - r * 0.3, y + r * 0.45); g.fill();
}

// Cadangan bila sampul .jpg belum ada (misalnya video baru dari admin): ambil satu bingkai
function sampulDariVideo(src) {
  return new Promise((ok, gagal) => {
    const v = Object.assign(document.createElement("video"), { muted: true, playsInline: true, preload: "auto" });
    const habis = setTimeout(() => gagal(new Error("Video terlalu lama dimuat: " + src)), 15000);
    v.onloadeddata = () => {
      clearTimeout(habis);
      const c = Object.assign(document.createElement("canvas"), { width: v.videoWidth, height: v.videoHeight });
      c.getContext("2d").drawImage(v, 0, 0);
      v.removeAttribute("src"); v.load();
      ok(c.toDataURL("image/jpeg", 0.8));
    };
    v.onerror = () => { clearTimeout(habis); gagal(new Error("Video tidak bisa dibuka: " + src)); };
    v.src = src;
  });
}

// Pratinjau bergerak (seperti GIF) untuk video di galeri: klip 4 detik, kecil, tanpa suara.
// Selama klip belum bisa diputar, yang tampil sampul dengan tanda play.
function buatPratinjau(src, sampul) {
  const c = document.createElement("canvas");
  c.width = 360;
  c.height = Math.round((360 * sampul.height) / sampul.width);
  const g = c.getContext("2d");
  g.drawImage(sampul, 0, 0, c.width, c.height);
  gambarPlay(c);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  const el = Object.assign(document.createElement("video"), { muted: true, defaultMuted: true, loop: true, playsInline: true, preload: "auto" });
  el.setAttribute("playsinline", "");
  // video baru dari admin belum punya klip pratinjau: pakai video aslinya, 4 detik pertama
  el.onerror = () => { el.onerror = null; el.src = src; el.ontimeupdate = () => el.currentTime > 4 && (el.currentTime = 0); };
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) el.src = src.replace(/\.\w+$/, "-pratinjau.mp4");
  let waktu = -1;
  return {
    tex,
    jalan(boleh) {
      if (!el.getAttribute("src")) return;
      if (!boleh) { if (!el.paused) el.pause(); return; }
      if (el.paused) el.play().catch(() => {});
      if (el.readyState < 2 || Math.abs(el.currentTime - waktu) < 0.08) return; // sekitar 12 fps
      waktu = el.currentTime;
      g.drawImage(el, 0, 0, c.width, c.height);
      tex.needsUpdate = true;
    },
  };
}

// Kecilkan gambar besar sebelum dikirim ke GPU
function muat(k) {
  return new Promise((ok, gagal) => {
    // Video: galeri hanya memuat gambar sampul; videonya baru diunduh saat tombol play ditekan
    const video = isVideo(k.file) ? "dist/Image/" + k.file : null;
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
      ok({ tex, rasio: img.width / img.height, video, pratinjau: video && buatPratinjau(video, c) });
    };
    img.onerror = video ? () => sampulDariVideo(video).then((url) => (img.src = url), gagal) : gagal;
    if (video) img.onerror = ((cadangan) => () => { img.onerror = gagal; cadangan(); })(img.onerror);
    img.src = "dist/Image/" + (video ? k.file.replace(/\.\w+$/, ".jpg") : k.file);
  });
}

const vertexShader = `
  uniform float uGel, uRad, uJarak, uArah, uZ, uPutar, uMiring, uAsimetri, uPutarArah, uPutarPinggir, uPutarPinggirDepan;
  varying vec2 vUv;
  varying float vFokus;
  void main(){
    vUv = uv;
    vec4 w = modelMatrix * vec4(position, 1.0);
    // OMBAK (dihitung dari gambar acuan): tiap karya lembar DATAR, posisi deretan tetap.
    // Yang berubah hanya: maju ke depan mengikuti lengkung ombak, dan miring mengikuti lerengnya.
    float cx = modelMatrix[3].x;
    float dc = cx / uJarak;
    float maju = 0.0, lereng = 0.0, f = 0.0;
    if (abs(dc) < uRad) {
      float a = 3.14159265 * dc / uRad;
      f = 0.5 * (1.0 + cos(a));
      maju = uGel * uPutar * uZ * f;
      lereng = -uGel * uPutar * uZ * 0.5 * sin(a) * 3.14159265 / (uRad * uJarak);
    }
    // sisi belakang arah gerak lebih miring daripada sisi depan
    float sudut = atan(lereng) * uMiring * (1.0 - uAsimetri * clamp(dc * uArah / 2.0, -1.0, 1.0));
    // SEMUA karya (juga yang di pinggir) ikut berputar searah scroll
    sudut += uArah * mix(uPutarArah, mix(uPutarPinggir, uPutarPinggirDepan, smoothstep(-1.0, 1.0, dc * uArah)), smoothstep(0.6 * uRad, uRad, abs(dc))) * uGel * uPutar;
    float lx = w.x - cx;
    w.x = cx + lx * cos(sudut);
    w.z += maju + lx * sin(sudut);
    vFokus = uGel * clamp((f - 0.3) / 0.7, 0.0, 1.0);
    gl_Position = projectionMatrix * viewMatrix * w;
    // saat ombak: tiap kartu punya lapisan sendiri (dekat tengah di depan) agar tidak saling tembus.
    // Hanya urutan kedalaman yang diubah, ukuran dan posisinya tetap.
    if (abs(uGel) > 0.001) gl_Position.z = (0.2 + 0.7 * clamp(abs(dc) / 40.0, 0.0, 1.0)) * gl_Position.w;
  }`;

const fragmentShader = `
  uniform sampler2D map;
  uniform vec2 uCover;
  uniform float uHover, uOpen, uAlpha, uRedup, uVideo, uDiam;
  varying float vFokus;
  varying vec2 vUv;
  void main(){
    vec2 uv = (vUv - 0.5) * uCover + 0.5;
    vec4 c = texture2D(map, uv);
    if (uVideo > 0.5) c.rgb = mix(pow(c.rgb * 0.9478672986 + 0.0521327014, vec3(2.4)), c.rgb * 0.0773993808, vec3(lessThanEqual(c.rgb, vec3(0.04045))));
    float warna = max(max(uHover, uOpen), smoothstep(0.02, 0.6, vFokus + uDiam));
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
  const camera = new THREE.PerspectiveCamera(52, 1, 1, 10000);
  const geo = new THREE.PlaneGeometry(1, 1, 24, 48);
  const uTime = { value: 0 };
  const uVel = { value: 0 };
  const uAmp = { value: 0 };
  const uArah = { value: 0 };
  const uZ = { value: 0 };
  let tujuanArah = 0;

  const buatMesh = (a) => {
    const mat = new THREE.ShaderMaterial({
      vertexShader, fragmentShader, transparent: true,
      uniforms: {
        uTime, uVel, uAmp,
        map: { value: a.tex }, uCover: { value: new THREE.Vector2(1, 1) },
        uHover: { value: 0 }, uGel: { value: 0 }, uRad: { value: SETEL.radiusFokus }, uJarak: { value: 1 }, uDiam: { value: SETEL.warnaDiam }, uOpen: { value: 0 }, uArah: uArah, uZ: uZ, uPutar: { value: 1 }, uMiring: { value: SETEL.miring }, uAsimetri: { value: SETEL.asimetri }, uPutarArah: { value: SETEL.putarArah }, uPutarPinggir: { value: SETEL.putarPinggir }, uPutarPinggirDepan: { value: SETEL.putarPinggirDepan }, uAlpha: { value: 1 }, uRedup: { value: 0 }, uVideo: { value: 0 },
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
    return { mesh, u, salinan: [], a: pilih[2](KARYA[i]) ? 1 : 0, ofs: 0, rasio: a.rasio, video: a.video, open: 0, masuk: tenang ? 1 : 0, x: 0, y: 0, w: 1, h: 1, lolos: pilih[2](KARYA[i]), s: pilih[2](KARYA[i]) ? 1 : 0 };
  });

  let W, H, lebar, tinggi, jarak, total, putar, batas;
  let T = 0; const kum = []; // jumlah dan posisi gambar yang tampil
  let target = 0, posisi = 0, aktif = -1, hover = -1;
  const slide = { g: 0 };
  const petunjuk = root.querySelector(".p3d-petunjuk");
  const jepit = (v) => (putar ? v : THREE.MathUtils.clamp(v, -batas, batas));
  function resize() {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    camera.position.z = H / 2 / Math.tan(THREE.MathUtils.degToRad(26));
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
  // Bentuk ombak (sama dengan vertex shader): dipakai untuk klik dan karya mana yang digambar
  function letak(x, gel, p = 1) {
    const R = SETEL.radiusFokus, dc = x / jarak;
    let f = 0, maju = 0, lereng = 0;
    if (Math.abs(dc) < R) {
      const a = Math.PI * dc / R;
      f = 0.5 * (1 + Math.cos(a));
      maju = gel * p * uZ.value * f;
      lereng = -gel * p * uZ.value * 0.5 * Math.sin(a) * Math.PI / (R * jarak);
    }
    const sudut = Math.atan(lereng) * SETEL.miring * (1 - SETEL.asimetri * THREE.MathUtils.clamp(dc * uArah.value / 2, -1, 1))
      + uArah.value * THREE.MathUtils.lerp(SETEL.putarArah, THREE.MathUtils.lerp(SETEL.putarPinggir, SETEL.putarPinggirDepan, THREE.MathUtils.smoothstep(dc * uArah.value, -1, 1)), THREE.MathUtils.smoothstep(Math.abs(dc), 0.6 * R, R)) * gel * p;
    return { f, maju, sudut };
  }
  // Kotak klik: diproyeksikan ke layar seperti di shader
  function kotakKartu(i, n, x, y, w, h, gel, p = 1) {
    const l = letak(x, gel, p);
    const tepi = (s) => {
      const lx = (s * w) / 2, z = l.maju + lx * Math.sin(l.sudut);
      const skala = camera.position.z / (camera.position.z - z);
      return { x: (x + lx * Math.cos(l.sudut)) * skala, skala };
    };
    const kiri = tepi(-1), kanan = tepi(1), skala = (kiri.skala + kanan.skala) / 2;
    return { i, n, x: (kiri.x + kanan.x) / 2, y: y * skala, w: Math.abs(kanan.x - kiri.x), h: h * skala };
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
  // Satu pemutar saja; dibuat saat play ditekan, dibuang saat pindah atau ditutup
  let pemutar = null;
  const pasang = (it, tex, v) => { it.u.map.value = tex; it.u.uVideo.value = v; };
  function hentikanVideo() {
    ikonVideo(false);
    if (!pemutar) return;
    const { el, it, sampul, tex } = pemutar;
    pemutar = null;
    pasang(it, sampul, 0);
    el.pause(); el.removeAttribute("src"); el.load();
    tex.dispose();
  }
  function putarVideo(i) {
    const it = item[i];
    if (!it?.video) return;
    if (pemutar) {
      if (pemutar.el.paused) pemutar.el.play().catch(() => {});
      else pemutar.el.pause();
      return;
    }
    const el = Object.assign(document.createElement("video"), { loop: true, playsInline: true, src: it.video });
    el.setAttribute("playsinline", "");
    const tex = new THREE.VideoTexture(el);
    tex.colorSpace = THREE.SRGBColorSpace;
    pemutar = { el, it, tex, sampul: it.u.map.value };
    tombolMain.classList.add("muat");
    el.onplaying = () => { if (pemutar?.el === el) { pasang(it, tex, 1); ikonVideo(true); } };
    el.onpause = () => { if (pemutar?.el === el) ikonVideo(false); };
    el.play().catch(() => { if (pemutar?.el === el) hentikanVideo(); });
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
    button.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && morph.play());
    button.addEventListener("pointerleave", () => {
      if (!button.matches(":focus")) morph.reverse();
    });
    button.addEventListener("focus", () => button.matches(":focus-visible") && morph.play());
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
  // Zoom: gambar asli ditampilkan penuh; cubit atau ketuk untuk memperbesar
  function bukaZoom(i) {
    const d = document.createElement("dialog");
    d.className = "p3d-zoom";
    d.innerHTML = '<button type="button" aria-label="Tutup">&times;</button><img alt="">';
    const img = d.querySelector("img");
    img.src = "dist/Image/" + KARYA[i].file;
    img.alt = KARYA[i].judul;
    img.onclick = () => d.classList.toggle("besar");
    d.querySelector("button").onclick = () => d.close();
    d.onclose = () => d.remove();
    // tombol keyboard di dalam zoom tidak ikut menggerakkan galeri
    d.onkeydown = (e) => e.stopPropagation();
    document.body.append(d);
    d.showModal();
  }
  // Bintang (gambar yang sama dengan hero) menyebar berputar dari belakang tombol play/jeda
  function bintang() {
    if (tenang || tombolMain.hidden) return;
    for (let n = 0; n < 10; n++) {
      const b = document.createElement("i");
      b.className = "p3d-bintang" + (n % 2 ? " dua" : "");
      b.style.left = tombolMain.style.left;
      b.style.top = tombolMain.style.top;
      root.append(b);
      const a = (n / 10) * Math.PI * 2, jauh = 58 + Math.random() * 52;
      b.animate([
        { transform: "translate(-50%,-50%) scale(.3) rotate(0deg)", opacity: 1 },
        { transform: `translate(calc(-50% + ${Math.cos(a) * jauh}px), calc(-50% + ${Math.sin(a) * jauh}px)) scale(1) rotate(270deg)`, opacity: 0 },
      ], { duration: 900, easing: "cubic-bezier(.16,1,.3,1)" }).onfinish = () => b.remove();
    }
  }
  const IKON_PLAY = "M7 5L13 8.5L13 15.5L7 19ZM13 8.5L19 12L19 12L13 15.5Z";
  const IKON_JEDA = "M7 5L10 5L10 19L7 19ZM14 5L17 5L17 19L14 19Z";
  const tombolMain = Object.assign(document.createElement("button"), { type: "button", className: "p3d-main", hidden: true });
  tombolMain.setAttribute("aria-label", "Putar video");
  tombolMain.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${IKON_PLAY}"/></svg>`;
  // ikon diubah lewat atribut SVG (CSS "d" tidak jalan di Safari/iPad)
  function ikonVideo(jalan) {
    tombolMain.classList.remove("muat");
    tombolMain.classList.toggle("jalan", jalan);
    tombolMain.setAttribute("aria-label", jalan ? "Jeda video" : "Putar video");
    const path = tombolMain.querySelector("path"), d = jalan ? IKON_JEDA : IKON_PLAY;
    if (window.MorphSVGPlugin) gsap.to(path, { morphSVG: d, duration: 0.3, overwrite: true });
    else path.setAttribute("d", d);
  }
  tombolMain.onpointerdown = tombolMain.onpointerup = (e) => e.stopPropagation();
  tombolMain.onclick = () => { putarVideo(aktif); bintang(); };
  root.append(tombolMain);
  function buka(i, arah = 0) {
    const geser = aktif >= 0; // pindah antar preview, bukan membuka dari galeri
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
    hentikanVideo();
    isiInfo(i);
    tombolMain.hidden = !item[i].video;
    if (item[i].video) {
      const k = kotakBesar(item[i]);
      tombolMain.style.left = W / 2 + k.x + "px";
      tombolMain.style.top = H / 2 - k.y + "px";
      // tombol baru muncul setelah gambar tiba di posisi preview
      const tiba = tenang ? 0 : (geser ? SETEL.durasiGeser : SETEL.durasiBuka) * 0.85;
      gsap.fromTo(tombolMain, { autoAlpha: 0, scale: 0.6 }, { autoAlpha: 1, scale: 1, duration: 0.3, delay: tiba, ease: "back.out(2)", overwrite: true, clearProps: "opacity,visibility,transform" });
    }
    gsap.delayedCall(1.3, () => aktif === i && bintang());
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
    hentikanVideo();
    tombolMain.hidden = true;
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
  let saringTl = null, pindahKategori = false, salinAlpha = 1;
  function saring() {
    const i = putarMod(Math.round(tuju), K);
    if (FILTER[i] === pilih || aktif >= 0) return;
    pilih = FILTER[i];
    history.replaceState(history.state, "", "?k=" + pilih[0]);
    item.forEach((it, j) => (it.lolos = pilih[2](KARYA[j])));
    saringTl?.kill();
    pindahKategori = true;
    const t = (d) => (tenang ? 0 : d), jalan = { t: 0 }, alfa = { v: salinAlpha };
    const rapatkan = () => {
      const lama = item.map((it, j) => (it.s > 0.5 ? xStrip(j) + it.ofs : null));
      let jangkar = -1; // karya yang tetap tampil dan paling dekat dengan tengah
      item.forEach((it, j) => { if (it.lolos && lama[j] !== null && (jangkar < 0 || Math.abs(lama[j]) < Math.abs(lama[jangkar]))) jangkar = j; });
      item.forEach((it) => (it.s = it.lolos ? 1 : 0));
      ukurBaris();
      const titik = jangkar >= 0 ? jangkar : item.findIndex((it) => it.lolos);
      target = posisi = putar ? dasar(titik) : 0;
      item.forEach((it, j) => (it.ofs = it.lolos && lama[j] !== null ? lama[j] - xStrip(j) : 0));
      const awal = item.map((it) => it.ofs);
      gsap.to(jalan, { t: 1, duration: t(0.9), ease: "power3.inOut", onUpdate: () => item.forEach((it, j) => (it.ofs = awal[j] * (1 - jalan.t))) });
    };
    saringTl = gsap.timeline({ onComplete: () => (pindahKategori = false) });
    item.forEach((it) => { gsap.killTweensOf(it, "a"); if (!it.lolos) saringTl.to(it, { a: 0, duration: t(0.4), ease: "power2.inOut" }, 0); });
    saringTl.to(alfa, { v: 0, duration: t(0.4), ease: "power2.inOut", onUpdate: () => (salinAlpha = alfa.v) }, 0);
    saringTl.add(rapatkan, t(0.42));
    item.forEach((it) => { if (it.lolos) saringTl.to(it, { a: 1, duration: t(0.6), ease: "power2.inOut" }, t(0.9)); });
    saringTl.to(alfa, { v: 1, duration: t(0.6), ease: "power2.inOut", onUpdate: () => (salinAlpha = alfa.v) }, t(1.3));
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

  const diInfo = (e) => e.target.closest(".p3d-main, .p3d-info, .p3d-daftar, .p3d-filter, .p3d-hitung");
  root.addEventListener("pointerdown", (e) => {
    if (diInfo(e) || e.button !== 0) return;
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
      if (i >= 0 && i === aktif) item[i].video ? (putarVideo(i), bintang()) : bukaZoom(i);
      else if (i >= 0) buka(i);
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
    // scroll ke bawah = gambar bergerak ke kiri, ke atas = ke kanan
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY * SETEL.kuatScroll;
    target = jepit(target + d * (e.deltaMode === 1 ? 30 : 1));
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
  }

  let gel = 0;
  let waktuLalu = 0, antara = posisi, keluaran = posisi, velAntara = 0;
  let sudahMemberiTandaSiap = false;
  renderer.setAnimationLoop((ms) => {
    const dt = Math.min((ms - waktuLalu) / 16.67 || 1, 3);
    waktuLalu = ms;
    const sebelum = posisi;
    // GERAK SCROLL (diukur dari rekaman acuan): langsung merespons, lalu melambat halus.
    // Semua memakai waktu (detik), jadi rasanya sama di layar 60 Hz maupun 120 Hz.
    const detik = dt / 60;
    const ikut = (tau) => (tenang ? 1 : 1 - Math.exp(-detik / tau));
    if (posisi !== keluaran) antara = posisi; // posisi dipindah paksa (ganti kategori)
    antara += (target - antara) * ikut(0.05);                  // membulatkan hentakan roda mouse
    posisi += (antara - posisi) * ikut(SETEL.lembut ?? 0.2);   // ekor luncuran
    keluaran = posisi;

    const laju = tenang ? 0 : (posisi - sebelum) / Math.max(detik, 1 / 240); // px per detik
    velAntara += (laju - velAntara) * ikut(0.04);
    uVel.value = velAntara / 60;
    uTime.value = ms / 1000;
    // tinggi ombak SEBANDING dengan kuat scroll: pelan = rendah, kencang = tinggi. Tidak langsung mentok.
    const tujuanGel = tenang || pindahKategori ? 0 : Math.tanh(Math.abs(velAntara) / (SETEL.lajuPenuh ?? 1300));
    gel += (tujuanGel - gel) * ikut(tujuanGel > gel ? 0.06 : 0.09); // naik cepat, turun lembut
    // arah halaman mengikuti arah geser, dihaluskan agar baliknya tidak menyentak
    if (Math.abs(velAntara) > 24) tujuanArah = -Math.sign(velAntara);
    uArah.value += (tujuanArah - uArah.value) * (1 - Math.pow(0.88, dt));
    uZ.value = camera.position.z * SETEL.kedalaman;
    uAmp.value = 0;
    //uAmp.value = tenang ? 0 : Math.min(H * 0.05, 48);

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
    const nSalin = putar && total > 1 ? Math.ceil((W / 2 + lebar * 8) / total) : 0;
    item.forEach((it, i) => {
      const o = it.open;
      const besar = kotakBesar(it);
      const mix = THREE.MathUtils.lerp;
      const geser = mix(xBaris(i, c0), xBaris(i, c1), pecahan);
      const strip = xStrip(i) + it.ofs, gelIni = gel * (1 - o);
      it.w = mix(lebar, tinggiBaris * it.rasio, o);
      it.h = mix(tinggi * (1 + it.u.uHover.value * SETEL.hoverNaik), tinggiBaris, o);
      it.mesh.visible = it.a > 0.01;
      it.x = mix(strip, besar.x + geser, o);
      it.u.uGel.value = gelIni;
      it.u.uPutar.value = 1 - o;
      it.u.uJarak.value = jarak;
      it.y = mix(0, besar.y, o) - (1 - it.masuk) * H;
      it.mesh.scale.set(it.w, it.h, 1);
      it.mesh.position.set(it.x, it.y, o * 2);
      it.mesh.renderOrder = o > 0.01 ? 1 : -Math.abs(it.x) / W; // yang dekat tengah digambar terakhir

      const rp = it.w / it.h; // crop "cover"
      it.u.uCover.value.set(Math.min(1, rp / it.rasio), Math.min(1, it.rasio / rp));
      it.u.uOpen.value = o;
      it.u.uHover.value += ((i === hover && salinanSorot < 0 && aktif < 0 ? 1 : 0) - it.u.uHover.value) * 0.1;
      const jauh = Math.min(1, Math.abs(putar ? mod(i - slide.g + N / 2, N) - N / 2 : i - slide.g));
      it.u.uRedup.value = o * jauh;
      it.u.uAlpha.value = (1 - 0.4 * adaDetail * jauh) * it.a;
      if (it.lolos && it.mesh.visible) kotak.push(kotakKartu(i, -1, it.x, it.y, it.w, it.h, gelIni, 1 - o));

      // salinan di kiri dan kanan agar deretan rapat tetap tersambung tanpa ujung
      while (it.salinan.length < nSalin * 2) it.salinan.push(buatMesh(aset[i]));
      it.salinan.forEach((c, n) => {
        const m = (Math.floor(n / 2) + 1) * (n % 2 ? -1 : 1);
        const x = strip + m * total;
        const h = tinggi * (1 + c.u.uHover.value * SETEL.hoverNaik), y = -(1 - it.masuk) * H;
        c.mesh.visible = n < nSalin * 2 && it.a * salinAlpha > 0.01 && adaDetail < 0.99 && Math.abs(x) - lebar * 8 < W / 2;
        if (!c.mesh.visible) return;
        c.mesh.scale.set(lebar, h, 1);
        c.mesh.position.set(x, y, 0);
        c.mesh.renderOrder = -Math.abs(x) / W;
        const r = lebar / h;
        c.u.uCover.value.set(Math.min(1, r / it.rasio), Math.min(1, it.rasio / r));
        c.u.uGel.value = gel;
        c.u.uJarak.value = jarak;
        c.u.uHover.value += ((i === hover && salinanSorot === n && aktif < 0 ? 1 : 0) - c.u.uHover.value) * 0.1;
        c.u.uAlpha.value = (1 - adaDetail) * it.a * salinAlpha;
        if (it.lolos) kotak.push(kotakKartu(i, n, x, y, lebar, h, gel));
      });
    });
    // galeri: kartu video bergerak; mode detail: sampul diam sampai tombol play ditekan
    item.forEach((it, i) => {
      const p = aset[i].pratinjau;
      if (!p) return;
      const galeri = aktif < 0;
      p.jalan(galeri && it.lolos && !document.hidden);
      for (const u of [it.u, ...it.salinan.map((c) => c.u)])
        if (u.uVideo.value < 0.5) u.map.value = galeri ? p.tex : aset[i].tex;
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
