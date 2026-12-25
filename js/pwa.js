"use strict";

let deferredPrompt = null;

const popup = document.getElementById("installPopup");
const installBtn = document.getElementById("installNow");
const closeBtn = document.getElementById("closePopup");

const isInstalled =
  window.matchMedia("(display-mode: standalone)").matches ||
  window.navigator.standalone === true ||
  localStorage.getItem("pwaInstalled") === "true";

// यदि पहले से Install है तो कुछ मत दिखाओ
if (isInstalled) {
  if (popup) popup.remove();
} else {
  // Chrome Install Event
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferredPrompt = e;

    // यदि User ने पहले Later दबाया है
    const hideUntil = Number(localStorage.getItem("hideInstallPopupUntil") || 0);
    if (hideUntil && Date.now() < hideUntil) {
      return;
    }

    setTimeout(() => {
      if (popup && deferredPrompt) {
        popup.style.display = "block";
      }
    }, 5000);
  });

  // Install Button
  if (installBtn) {
    installBtn.addEventListener("click", async () => {
      if (!deferredPrompt) return;

      deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;

      if (outcome === "accepted") {
        localStorage.setItem("pwaInstalled", "true");
      }

      if (popup) popup.style.display = "none";
      deferredPrompt = null;
    });
  }

  // Later Button
  if (closeBtn) {
    closeBtn.addEventListener("click", () => {
      if (popup) popup.style.display = "none";

      // 7 दिन तक दोबारा नहीं दिखेगा
      const sevenDays = Date.now() + 7 * 24 * 60 * 60 * 1000;
      localStorage.setItem("hideInstallPopupUntil", String(sevenDays));
    });
  }
}

// Install होने के बाद
window.addEventListener("appinstalled", () => {
  localStorage.setItem("pwaInstalled", "true");
  if (popup) popup.remove();
  deferredPrompt = null;
});
