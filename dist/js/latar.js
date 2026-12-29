import * as THREE from "./vendor/three.module.js";
const hp = innerWidth < 700, cv = document.createElement("canvas");
cv.id = "latar3d"; cv.setAttribute("aria-hidden", "true"); document.body.append(cv);
let r;
try { r = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); } catch { cv.remove(); }
if (r) {
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
  const c = document.createElement("canvas"); c.width = c.height = 64;
  const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "#fff"); gr.addColorStop(0.2, "#fffc"); gr.addColorStop(1, "#fff0"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const map = new THREE.CanvasTexture(c), opsi = (o) => ({ transparent: true, blending: THREE.AdditiveBlending, depthTest: false, ...o });
  const N = 140, garis = [];
  const warna = (x) => new THREE.Color("#ff3d5e").lerp(new THREE.Color("#2563eb"), Math.min(1, (x + 1) * 1.1)).lerp(new THREE.Color("#8fe4ff"), Math.max(0, x));
  // alur garis mengikuti referensi: rendah di kiri, naik ke kanan
  const y = (x, i, t) => { const s = (i % 24) / 24; return -0.42 + 0.34 * x + 0.2 * Math.sin(x * 2.6 + 0.6 + t * 0.35) + (s - 0.5) * (0.34 - 0.22 * Math.sin(x * 2 + t * 0.5)) + 0.025 * Math.sin(x * 7 + i + t); };
  for (let i = 0; i < 24; i++) {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3);
    for (let j = 0; j < N; j++) { const x = -1.05 + (2.1 * j) / (N - 1), w = warna(x); pos[j * 3] = x; col.set([w.r, w.g, w.b], j * 3); }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
    scene.add(new THREE.Line(geo, new THREE.LineBasicMaterial(opsi({ vertexColors: true, opacity: i % 6 ? 0.4 : 1 }))));
    garis.push(geo);
  }
  const titik = (n, size, opacity) => {
    const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial(opsi({ map, size: size * r.getPixelRatio(), color: "#bfeaff", opacity, sizeAttenuation: false }))));
    return { geo, d: Array.from({ length: n }, () => [Math.random(), Math.random(), Math.random()]) };
  };
  r.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  const arus = titik(hp ? 150 : 380, 5, 0.9), bola = titik(hp ? 25 : 60, 12, 0.7);
  const ukur = () => r.setSize(innerWidth, innerHeight, false);
  addEventListener("resize", ukur); ukur();
  const diam = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const gambar = (t) => {
    garis.forEach((geo, i) => { const p = geo.attributes.position; for (let j = 0; j < N; j++) p.setY(j, y(p.getX(j), i, t)); p.needsUpdate = true; });
    let p = arus.geo.attributes.position;
    arus.d.forEach(([a, b, d], i) => { const x = ((a + t * (0.02 + b * 0.05)) % 1) * 2.1 - 1.05; p.setXYZ(i, x, y(x, i % 24, t) + (d - 0.5) * 0.04, 0); });
    p.needsUpdate = true; p = bola.geo.attributes.position;
    bola.d.forEach(([a, b, d], i) => p.setXYZ(i, a * 2 - 1 + Math.sin(t * 0.2 + i) * 0.04, ((b + t * (0.004 + d * 0.012)) % 1) * 2 - 1, 0));
    p.needsUpdate = true; r.render(scene, cam);
  };
  if (diam) gambar(0); else gsap.ticker.add((t) => { if (!document.hidden) gambar(t); });
}
