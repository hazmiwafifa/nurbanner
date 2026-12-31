// Asap aurora di kiri-kanan (tengah gelap), mengalir mengikuti gerak dan kecepatan mouse
(function () {
  const canvas = document.createElement("canvas");
  canvas.id = "aurora";
  canvas.setAttribute("aria-hidden", "true");
  // blur lembut supaya seperti asap, sama di semua halaman. Angka lebih besar = lebih kabur
  canvas.style.filter = "blur(16px)";
  canvas.style.transform = "scale(1.12)";
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return;
  document.body.appendChild(canvas);

  // Setelan ada di dist/js/cahaya-setelan.js (halaman tanpa file itu memakai nilai di bawah)
  const A = window.CAHAYA?.aurora ?? {};
  const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

  const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fs = `
    #ifdef GL_FRAGMENT_PRECISION_HIGH
    precision highp float;
    #else
    precision mediump float;
    #endif
    uniform vec2 r, m, dorong; uniform float t, laju, kuat, porsiMerah; uniform vec3 uBiru, uMerah;
    #ifdef PONSEL
    // tanpa sin(): hasilnya tetap acak di GPU ponsel
    float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    #else
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    #endif
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
    }
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return v;}
    void main(){
      vec2 uv=gl_FragCoord.xy/r, rasio=vec2(r.x/r.y,1.);
      vec2 p=uv*rasio*1.7;
      // asap di sekitar kursor ikut terseret dan berputar
      vec2 jauh=(uv-m)*rasio;
      float dekat=exp(-dot(jauh,jauh)*9.);
      p+=(vec2(-jauh.y,jauh.x)*laju*1.6-dorong*1.4)*dekat;
      vec2 q=vec2(fbm(p+vec2(0.,t*.11)), fbm(p+vec2(5.2,1.3)-t*.09));
      vec2 s=vec2(fbm(p+1.3*q+vec2(1.7,9.2)+t*.08), fbm(p+1.3*q+vec2(8.3,2.8)-t*.07));
      float n=fbm(p+1.2*s);
      float asap=smoothstep(.2,.9,n);
      // pekat di kiri dan kanan, tengah nyaris hitam
      float tepi=smoothstep(.12,.5,abs(uv.x-.5)+(q.x-.5)*.22);
      // layar tegak (HP): tanpa batas tepi, gumpalan asap melayang bebas di seluruh layar (tidak jadi bingkai)
      if(r.y>r.x) tepi=smoothstep(.34,.72,fbm(p*.9+vec2(t*.06,-t*.05)+q))*.8;
      tepi=max(tepi,dekat*min(laju,1.)*.55);
      float merah=smoothstep(1.-porsiMerah-.12,1.-porsiMerah+.22,s.y+(q.y-.5)*.5);
      vec3 warna=mix(uBiru,uMerah,merah);
      vec3 c=warna*asap*.95+vec3(.3,.36,.45)*asap*asap*.2; // sedikit abu-abu supaya terasa asap
      c=c*tepi*kuat*(1.+dekat*laju*.6)+vec3(.004,.008,.025);
      gl_FragColor=vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,1.);
    }`;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
  const ponsel = matchMedia("(pointer: coarse), (orientation: portrait)").matches;
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, (ponsel ? "#define PONSEL\n" : "") + fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return canvas.remove();
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const u = (n) => gl.getUniformLocation(prog, n);
  const uR = u("r"), uT = u("t"), uM = u("m"), uDorong = u("dorong"), uLaju = u("laju");
  gl.uniform1f(u("kuat"), A.kuat ?? 1);
  gl.uniform1f(u("porsiMerah"), (A.persenMerah ?? 45) / 100);
  gl.uniform3fv(u("uBiru"), rgb(A.biru ?? "#1f6bff"));
  gl.uniform3fv(u("uMerah"), rgb(A.merah ?? "#e53122"));

  const diam = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // posisi kursor (0..1, y dari bawah) dan posisi yang dikejar dengan halus
  const tuju = { x: 0.5, y: 0.5 }, ikut = { x: 0.5, y: 0.5 };
  let waktu = 20, laju = 0, lalu = 0;
  addEventListener("pointermove", (e) => {
    tuju.x = e.clientX / innerWidth;
    tuju.y = 1 - e.clientY / innerHeight;
  }, { passive: true });

  function gambar() {
    gl.uniform1f(uT, waktu);
    gl.uniform2f(uM, ikut.x, ikut.y);
    gl.uniform1f(uLaju, laju);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function resize() {
    canvas.width = Math.max(1, Math.round(innerWidth * 0.25));
    canvas.height = Math.max(1, Math.round(innerHeight * 0.25));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uR, canvas.width, canvas.height);
    gambar();
  }
  function putar(ms) {
    requestAnimationFrame(putar);
    if (ms - lalu < 32) return; // sekitar 30 fps supaya ringan
    const dt = Math.min(0.1, (ms - lalu) / 1000);
    lalu = ms;
    const dx = (tuju.x - ikut.x) * 0.12, dy = (tuju.y - ikut.y) * 0.12;
    ikut.x += dx;
    ikut.y += dy;
    // makin cepat mouse, makin deras asapnya; diam = mengalir pelan
    const target = Math.min(1.6, Math.hypot(dx, dy) * 28);
    laju += (target - laju) * (target > laju ? 0.25 : 0.04);
    waktu += dt * (A.kecepatan ?? 1) * (1 + laju * 2.5);
    gl.uniform2f(uDorong, dx * 9, dy * 9);
    gambar();
  }
  addEventListener("resize", resize);
  resize();
  if (!diam) requestAnimationFrame(putar);
})();
