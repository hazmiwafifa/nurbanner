// Huruf O pada "Your Vision" menjadi mata: berkedip, melirik kursor, dan bisa dicolok
(function () {
  const S = window.CAHAYA?.mata;
  if (!S) return;
  const gaya = document.createElement("style");
  gaya.textContent = `
    .mata { position: relative; display: inline-block; color: transparent; cursor: pointer; }
    .mata svg { position: absolute; left: 2%; top: 14%; width: 96%; height: 72%; overflow: visible; }
    .mata .bola { transform-origin: 50px 40px; animation: kedip ${S.lamaKedip}s ease-in-out infinite; }
    .mata .pupil { transition: translate .35s cubic-bezier(.65,0,.35,1); }
    .mata .tutup, .mata .air { opacity: 0; }
    .mata.colok svg { animation: getar .45s ease-in-out; }
    .mata.colok .bola { animation: none; scale: 1 0; transition: scale .12s; }
    .mata.colok .tutup { opacity: 1; }
    .mata.colok .air { animation: air 1.3s .25s ease-in; }
    @keyframes kedip { 0%, 93%, 100% { transform: scaleY(1); } 96% { transform: scaleY(.06); } }
    @keyframes getar { 20% { translate: -6% 0; } 40% { translate: 6% 0; } 60% { translate: -4% 0; } 80% { translate: 3% 0; } }
    @keyframes air { 0% { opacity: 1; translate: 0 0; } 100% { opacity: 0; translate: 0 45px; } }`;
  document.head.appendChild(gaya);
  const svg = () => `<svg viewBox="0 0 100 80" aria-hidden="true">
    <g class="bola"><ellipse cx="50" cy="40" rx="48" ry="38" fill="#f3faff"/>
      <g class="pupil"><circle cx="50" cy="40" r="23" fill="${S.warnaIris}"/><circle cx="50" cy="40" r="11" fill="#030a2a"/><circle cx="58" cy="32" r="6" fill="#fff"/></g></g>
    <path class="tutup" d="M10 22 45 40 10 58M90 22 55 40 90 58" fill="none" stroke="#f3faff" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="air" d="M80 52q10 14 0 18q-10-4 0-18Z" fill="#65ddff"/></svg>`;
  function pasang() {
    if (document.querySelector("#judul .mata")) return; // sudah terpasang
    const huruf = [...document.querySelectorAll("#judul *")].filter((e) => !e.children.length && e.textContent.trim().length === 1);
    huruf.slice(0, 10).filter((e) => /o/i.test(e.textContent) && !e.closest(".mata")).forEach((e) => {
      const mata = document.createElement("span");
      mata.className = "mata";
      mata.textContent = e.textContent;
      mata.insertAdjacentHTML("beforeend", svg());
      mata.addEventListener("click", () => {
        mata.classList.add("colok");
        setTimeout(() => mata.classList.remove("colok"), 1600);
      });
      e.replaceChildren(mata);
    });
  }
  setInterval(pasang, 600); // dipasang lagi bila judul dipecah ulang oleh SplitText
  addEventListener("pointermove", (ev) => {
    document.querySelectorAll(".mata").forEach((m) => {
      const r = m.getBoundingClientRect(), dx = ev.clientX - r.x - r.width / 2, dy = ev.clientY - r.y - r.height / 2;
      const d = Math.max(Math.hypot(dx, dy), 1), k = Math.min(1, d / 200);
      m.querySelector(".pupil").style.translate = `${(dx / d) * 16 * k}px ${(dy / d) * 10 * k}px`;
    });
  }, { passive: true });
})();
