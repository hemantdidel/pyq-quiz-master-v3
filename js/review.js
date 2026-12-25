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
   LOAD RESULT (SAFE)
=========================== */
let result = null;
try {
  result = JSON.parse(localStorage.getItem("quiz_result") || "null");
} catch {
  result = null;
}

const container = document.getElementById("reviewContainer");

if (!result || !Array.isArray(result.questions)) {
  window.location.href = "index.html";
} else {
  document.title = "Review Answers | PYQ Quiz Master";

  function renderReview(filter = "all") {
    if (!container) return;
    container.innerHTML = "";
    const keys = ["A", "B", "C", "D", "E"];
    let count = 0;

    result.questions.forEach((question, index) => {
      const userAnswer = result.answers ? result.answers[index] : null;
      const correctAnswer = Number(question.answer);

      let type = "skip";
      let status = "⏭ Skipped";
      let statusClass = "skipStatus";
      let cardClass = "skip-card";

      if (userAnswer !== null && userAnswer !== undefined) {
        if (Number(userAnswer) === correctAnswer) {
          type = "correct";
          status = "✅ Correct";
          statusClass = "correctStatus";
          cardClass = "correct-card";
        } else {
          type = "wrong";
          status = "❌ Wrong";
          statusClass = "wrongStatus";
          cardClass = "wrong-card";
        }
      }

      if (filter !== "all" && filter !== type) return;
      count++;

      const card = document.createElement("div");
      card.className = `reviewCard ${cardClass}`;

      const examBadge = question.exam
        ? ` <span class="exam-tag">[${question.exam}]</span>`
        : "";

      let html = `
        <span class="status ${statusClass}">${status}</span>
        <h3>Q${index + 1}. ${question.question}${examBadge}</h3>
      `;

      (question.options || []).forEach((option, i) => {
        let cls = "option";
        if (i === correctAnswer) cls += " correct";
        if (userAnswer !== null && userAnswer !== undefined && Number(userAnswer) === i && i !== correctAnswer) {
          cls += " wrong";
        }
        html += `<div class="${cls}"><strong>${keys[i] || i + 1}.</strong> ${option}</div>`;
      });

      if (question.explanation && question.explanation.trim() !== "") {
        html += `
          <div class="explanation">
            <strong>💡 Explanation:</strong><br>
            ${question.explanation}
          </div>
        `;
      }

      card.innerHTML = html;
      container.appendChild(card);
    });

    if (count === 0) {
      container.innerHTML = `<div class="card" style="text-align:center;"><h3>Is filter mein koi sawal nahi hai.</h3></div>`;
    }
  }

  document.querySelectorAll(".filter-pill").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".filter-pill").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      renderReview(btn.dataset.filter);
    });
  });

  renderReview("all");
}
