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
let result = null;
try {
  result = JSON.parse(localStorage.getItem("quiz_result") || "null");
} catch {
  result = null;
}

if (!result) {
  window.location.href = "index.html";
} else {
  const total = Number(result.total) || 0;
  const score = Number(result.score) || 0;
  const attempted = Number(result.attempted) || 0;
  const correct = score;
  const wrong = Math.max(0, attempted - correct);
  const unattempted = Math.max(0, total - attempted);
  const percentage = total ? ((score / total) * 100).toFixed(1) : "0.0";

  document.title = "Result | PYQ Quiz Master";

  const scoreEl = document.getElementById("score");
  const correctEl = document.getElementById("correct");
  const wrongEl = document.getElementById("wrong");
  const unattemptedEl = document.getElementById("unattempted");
  const percentageEl = document.getElementById("percentage");

  if (scoreEl) scoreEl.textContent = `${score}/${total}`;
  if (correctEl) correctEl.textContent = correct;
  if (wrongEl) wrongEl.textContent = wrong;
  if (unattemptedEl) unattemptedEl.textContent = unattempted;
  if (percentageEl) percentageEl.textContent = percentage + "%";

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
  if (window.history.length > 1) {
    history.back();
  } else {
    window.location.href = "index.html";
  }
});

document.getElementById("homeBtn")?.addEventListener("click", () => {
  window.location.href = "index.html";
});
