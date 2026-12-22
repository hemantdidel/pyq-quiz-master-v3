"use strict";

/* ===========================
   THEME SYNC
=========================== */
const themeToggle = document.getElementById("themeToggle");
const savedTheme = localStorage.getItem("pqm-theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);

if (themeToggle) {
  themeToggle.textContent = savedTheme === "dark" ? "☀️ Light" : "🌙 Dark";
  themeToggle.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("pqm-theme", next);
    themeToggle.textContent = next === "dark" ? "☀️ Light" : "🌙 Dark";
  });
}

/* ===========================
   LOAD RESULT
=========================== */
const result = JSON.parse(localStorage.getItem("quiz_result"));

if (!result) {
  window.location.href = "index.html";
} else {
  const total = result.total;
  const score = result.score;
  const attempted = result.attempted;
  const correct = score;
  const wrong = attempted - correct;
  const unattempted = total - attempted;
  const percentage = total ? ((score / total) * 100).toFixed(1) : "0.0";

  document.title = "Result | PYQ Quiz Master";

  document.getElementById("score").textContent = `${score}/${total}`;
  document.getElementById("correct").textContent = correct;
  document.getElementById("wrong").textContent = wrong;
  document.getElementById("unattempted").textContent = unattempted;
  document.getElementById("percentage").textContent = percentage + "%";

  const playerEl = document.getElementById("playerNameText");
  if (playerEl && result.playerName) {
    playerEl.textContent = result.playerName;
  }

  setTimeout(() => {
    const fill = document.getElementById("progressFill");
    if (fill) fill.style.width = percentage + "%";
  }, 150);
}

/* ===========================
   BUTTONS
=========================== */
document.getElementById("reviewBtn")?.addEventListener("click", () => {
  window.location.href = "review.html";
});

document.getElementById("retryBtn")?.addEventListener("click", () => {
  history.back();
});

document.getElementById("homeBtn")?.addEventListener("click", () => {
  window.location.href = "index.html";
});
