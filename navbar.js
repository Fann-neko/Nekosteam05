// Menu bawah: sembunyi saat digulir ke bawah, muncul lagi saat digulir ke atas.
(() => {
  const nav = document.querySelector(".bottom-nav");
  if (!nav) return;
  const style = document.createElement("style");
  style.textContent = `
    .bottom-nav{ transition: transform .3s ease, opacity .3s ease, visibility 0s; }
    .bottom-nav.nav-hidden{ transform: translateY(100%); opacity:0; visibility:hidden;
      transition: transform .3s ease, opacity .3s ease, visibility 0s .3s; }
  `;
  document.head.appendChild(style);

  let lastY = Math.max(window.scrollY, 0);
  window.addEventListener("scroll", () => {
    const y = Math.max(window.scrollY, 0);
    if (Math.abs(y - lastY) < 8) return; // abaikan geseran kecil
    nav.classList.toggle("nav-hidden", y > lastY && y > 60);
    lastY = y;
  }, { passive: true });
})();
