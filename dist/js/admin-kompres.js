// Kompres di browser sebelum diunggah: gambar jadi WebP, video jadi MP4 ringan + sampul .jpg
(function () {
  const SISI_GAMBAR = 2400, MUTU_WEBP = 0.92;
  const SISI_VIDEO = 1080, FPS = 30, BIT_VIDEO = 2500000, BIT_AUDIO = 128000;
  const keBlob = (c, tipe, mutu) => new Promise((ok) => c.toBlob(ok, tipe, mutu));
  function kanvas(sumber, w, h, maks) {
    const s = Math.min(1, maks / Math.max(w, h));
    // ukuran genap, syarat encoder video
    const c = Object.assign(document.createElement("canvas"), { width: Math.round((w * s) / 2) * 2, height: Math.round((h * s) / 2) * 2 });
    c.getContext("2d").drawImage(sumber, 0, 0, c.width, c.height);
    return c;
  }

  async function gambar(file) {
    const g = await createImageBitmap(file);
    const blob = await keBlob(kanvas(g, g.width, g.height, SISI_GAMBAR), "image/webp", MUTU_WEBP);
    const px = [g.width, g.height];
    // browser lama yang tidak bisa membuat WebP, atau hasil malah lebih besar: pakai file asli
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) return { blob: file, ext: file.name.split(".").pop().toLowerCase(), px };
    return { blob, ext: "webp", px };
  }

  async function video(file, lapor) {
    const tipe = window.MediaRecorder && ["video/mp4;codecs=avc1.4d0028,mp4a.40.2", "video/mp4;codecs=avc1,mp4a.40.2", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const audio = new AudioContext(); // dibuat paling awal, selagi masih dianggap hasil klik
    const v = Object.assign(document.createElement("video"), { src: URL.createObjectURL(file), playsInline: true, preload: "auto" });
    let ulang, lihat;
    try {
      await new Promise((ok, gagal) => { v.onloadeddata = ok; v.onerror = () => gagal(new Error("Video tidak bisa dibuka di browser ini.")); });
      const px = [v.videoWidth, v.videoHeight];
      const c = kanvas(v, ...px, SISI_VIDEO), x = c.getContext("2d");
      // sampul diambil dari detik ke-1
      await new Promise((ok) => { v.onseeked = ok; v.currentTime = Math.min(1, v.duration / 2); });
      x.drawImage(v, 0, 0, c.width, c.height);
      const sampul = await keBlob(c, "image/jpeg", 0.8);
      const asli = { blob: file, ext: file.name.split(".").pop().toLowerCase(), px, sampul };
      if (!tipe) return { ...asli, catatan: "Browser ini tidak bisa membuat MP4, video diunggah apa adanya." };
      await new Promise((ok) => { v.onseeked = ok; v.currentTime = 0; });

      await audio.resume();
      const tujuan = audio.createMediaStreamDestination();
      audio.createMediaElementSource(v).connect(tujuan); // suara masuk rekaman, tidak keluar speaker
      const aliran = new MediaStream([...c.captureStream(FPS).getVideoTracks(), ...tujuan.stream.getAudioTracks()]);
      const rekam = new MediaRecorder(aliran, { mimeType: tipe, videoBitsPerSecond: BIT_VIDEO, audioBitsPerSecond: BIT_AUDIO });
      const potongan = [];
      rekam.ondataavailable = (e) => e.data.size && potongan.push(e.data);
      const selesai = new Promise((ok, gagal) => { rekam.onstop = ok; rekam.onerror = () => gagal(new Error("Kompres video gagal.")); v.onerror = rekam.onerror; });
      // tab disembunyikan: tahan dulu supaya hasilnya tidak patah-patah
      lihat = () => { if (document.hidden) { v.pause(); rekam.pause(); } else { rekam.resume(); v.play(); } };
      document.addEventListener("visibilitychange", lihat);
      v.onended = () => rekam.stop();
      ulang = setInterval(() => {
        x.drawImage(v, 0, 0, c.width, c.height);
        lapor("Mengompres video " + Math.round((v.currentTime / v.duration) * 100) + "%. Jangan pindah tab.");
      }, 1000 / FPS);
      rekam.start(1000);
      await v.play();
      await selesai;
      const blob = new Blob(potongan, { type: "video/mp4" });
      return blob.size && blob.size < file.size ? { blob, ext: "mp4", px, sampul } : asli;
    } finally {
      clearInterval(ulang);
      if (lihat) document.removeEventListener("visibilitychange", lihat);
      URL.revokeObjectURL(v.src);
      v.removeAttribute("src");
      audio.close();
    }
  }

  // Klip pratinjau untuk galeri (seperti GIF): 4 detik pertama, lebar 360 px, tanpa suara
  async function pratinjau(file) {
    const tipe = window.MediaRecorder && ["video/mp4;codecs=avc1.4d0028", "video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1"].find((t) => MediaRecorder.isTypeSupported(t));
    if (!tipe) return null;
    const v = Object.assign(document.createElement("video"), { src: URL.createObjectURL(file), muted: true, playsInline: true, preload: "auto" });
    let ulang;
    try {
      await new Promise((ok, gagal) => { v.onloadeddata = ok; v.onerror = gagal; });
      const c = kanvas(v, v.videoWidth, v.videoHeight, (360 * Math.max(v.videoWidth, v.videoHeight)) / v.videoWidth), x = c.getContext("2d");
      x.drawImage(v, 0, 0, c.width, c.height);
      const rekam = new MediaRecorder(c.captureStream(12), { mimeType: tipe, videoBitsPerSecond: 300000 });
      const potongan = [];
      rekam.ondataavailable = (e) => e.data.size && potongan.push(e.data);
      const selesai = new Promise((ok, gagal) => { rekam.onstop = ok; rekam.onerror = gagal; });
      await v.play();
      rekam.start();
      ulang = setInterval(() => {
        x.drawImage(v, 0, 0, c.width, c.height);
        if ((v.currentTime >= 4 || v.ended) && rekam.state === "recording") rekam.stop();
      }, 1000 / 12);
      await selesai;
      return potongan.length ? new Blob(potongan, { type: "video/mp4" }) : null;
    } catch {
      return null; // gagal membuat pratinjau tidak boleh menggagalkan unggahan
    } finally {
      clearInterval(ulang);
      v.pause();
      URL.revokeObjectURL(v.src);
      v.removeAttribute("src");
    }
  }

  window.kompres = async (file, lapor) => {
    if (!file.type.startsWith("video/")) return gambar(file);
    const hasil = await video(file, lapor);
    lapor("Membuat klip pratinjau. Jangan pindah tab.");
    hasil.pratinjau = await pratinjau(file);
    return hasil;
  };
})();
