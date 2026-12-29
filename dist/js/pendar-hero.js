// Kilat horizontal di lapisan atas bulatan biru hero. Posisinya terkunci di tengah; hanya membesar-mengecil dan memudar.
(function () {
  const bulat = document.getElementById("gradasibmud");
  if (!window.gsap || !bulat) return;
  const lama = document.getElementById("gradasibmud3");
  if (lama) lama.style.display = "none"; // gambar kilat lama diganti
  const kilat = document.createElement("div");
  kilat.setAttribute("aria-hidden", "true");
  kilat.style.cssText = "position:absolute;width:min(70vw,980px);height:44px;z-index:-8;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(50% 3px at 50% 50%,#fff,#9fe8ff 30%,transparent 100%),radial-gradient(26% 50% at 50% 50%,#c8f4ffcc,#5fd0ff55 45%,transparent 100%)";
  bulat.after(kilat);
  const pasang = () => {
    kilat.style.left = bulat.offsetLeft + bulat.offsetWidth / 2 - kilat.offsetWidth / 2 + "px";
    kilat.style.top = bulat.offsetTop + bulat.offsetHeight / 2 - kilat.offsetHeight / 2 + "px";
  };
  addEventListener("resize", pasang);
  addEventListener("load", pasang);
  pasang();
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.fromTo(kilat, { scale: 0.65, opacity: 0.3 }, { scale: 1.05, opacity: 1, duration: 2.8, repeat: -1, yoyo: true, ease: "sine.inOut" });
})();
