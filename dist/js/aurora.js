// Gradasi biru-merah bergerak (WebGL, resolusi rendah supaya ringan)
(function () {
  const canvas = document.createElement("canvas");
  canvas.id = "aurora";
  canvas.setAttribute("aria-hidden", "true");
  const gl = canvas.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return;
  document.body.appendChild(canvas);

  // Atur di sini
  const KEKUATAN = 1; // 0 = mati, 1 = sangat terang
  const KECEPATAN = window.CAHAYA?.aurora.kecepatan ?? 4.0;
  const WARNA_BIRU = window.CAHAYA?.aurora.biru ?? "#183969";
  const WARNA_MERAH = window.CAHAYA?.aurora.merah ?? "#e53122";
  const PERSEN_BIRU = window.CAHAYA?.aurora.persenBiru ?? 70;
  const PERSEN_MERAH = window.CAHAYA?.aurora.persenMerah ?? 30;

  function warnaHexKeRgb(hex) {
    const nilai = Number.parseInt(hex.slice(1), 16);
    return new Float32Array([
      ((nilai >> 16) & 255) / 255,
      ((nilai >> 8) & 255) / 255,
      (nilai & 255) / 255,
    ]);
  }

  const vs = "attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}";
  const fs = `
    precision mediump float;
    uniform vec2 r; uniform float t, k, pBiru, pMerah; uniform vec3 uBiru, uMerah;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){
      vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
      return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y);
    }
    float fbm(vec2 p){float v=0.,a=.5;for(int i=0;i<4;i++){v+=a*noise(p);p*=2.;a*=.5;}return v;}
    void main(){
      vec2 uv=gl_FragCoord.xy/r;
      vec2 p=uv*vec2(r.x/r.y,1.)*1.4;
      vec2 q=vec2(fbm(p+t*.07), fbm(p+vec2(5.2,1.3)-t*.06));
      float biru =smoothstep(.38,.78,fbm(p+1.8*q+vec2(t*.05,0.)));
      float merah=smoothstep(.42,.80,fbm(p+1.8*q.yx+vec2(3.1,7.4)-vec2(t*.045,t*.02)));
      vec3 c=uBiru*biru*pBiru+uMerah*merah*pMerah;
      // lebih kuat di tepi, lembut di tengah supaya teks tetap terbaca
      float tepi=mix(.45,1.,smoothstep(.1,.75,distance(uv,vec2(.5))));
      gl_FragColor=vec4(c*tepi*k+(hash(gl_FragCoord.xy)-.5)/255.,1.);
    }`;

  function shader(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, shader(gl.VERTEX_SHADER, vs));
  gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return canvas.remove();
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const uR = gl.getUniformLocation(prog, "r");
  const uT = gl.getUniformLocation(prog, "t");
  const totalPersen = PERSEN_BIRU + PERSEN_MERAH;
  if (PERSEN_BIRU < 0 || PERSEN_MERAH < 0 || totalPersen <= 0) {
    throw new RangeError("Persentase warna aurora harus positif dan totalnya lebih dari 0.");
  }
  gl.uniform1f(gl.getUniformLocation(prog, "k"), KEKUATAN);
  gl.uniform1f(gl.getUniformLocation(prog, "pBiru"), PERSEN_BIRU / totalPersen);
  gl.uniform1f(gl.getUniformLocation(prog, "pMerah"), PERSEN_MERAH / totalPersen);
  gl.uniform3fv(gl.getUniformLocation(prog, "uBiru"), warnaHexKeRgb(WARNA_BIRU));
  gl.uniform3fv(gl.getUniformLocation(prog, "uMerah"), warnaHexKeRgb(WARNA_MERAH));

  const diam = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function resize() {
    canvas.width = Math.max(1, Math.round(innerWidth * 0.3));
    canvas.height = Math.max(1, Math.round(innerHeight * 0.3));
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(uR, canvas.width, canvas.height);
    if (diam) draw(0);
  }
  function draw(ms) {
    gl.uniform1f(uT, (ms / 1000) * KECEPATAN + 20);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!diam) requestAnimationFrame(draw);
  }
  addEventListener("resize", resize);
  resize();
  if (!diam) requestAnimationFrame(draw);
})();
