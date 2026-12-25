import {
  db,
  collection,
  query,
  orderBy,
  limit,
  onSnapshot
} from "./firebase.js";

// ===========================
// LOGIN CHECK
// ===========================
if (sessionStorage.getItem("adminLoggedIn") !== "true") {
  window.location.href = "admin-login.html";
} else {
  // ===========================
  // DOM
  // ===========================
  const attemptList = document.getElementById("attemptList");
  const todayUsers = document.getElementById("todayUsers");
  const todayAttempts = document.getElementById("todayAttempts");
  const avgScore = document.getElementById("avgScore");
  const highestScore = document.getElementById("highestScore");
  const searchInput = document.getElementById("searchInput");
  const logoutBtn = document.getElementById("logoutBtn");
  const filterBtns = document.querySelectorAll(".filterBtn");

  let allAttempts = [];
  let currentFilter = "all";

  // ===========================
  // LOAD DASHBOARD
  // ===========================
  function loadDashboard() {
    const q = query(
      collection(db, "attempts"),
      orderBy("submittedAt", "desc"),
      limit(500)
    );

    onSnapshot(q, (snapshot) => {
      allAttempts = [];
      snapshot.forEach((doc) => {
        allAttempts.push(doc.data());
      });
      applyFilterAndSearch();
    });
  }

  // ===========================
  // RENDER
  // ===========================
  function render(data) {
    let html = "";
    let highest = 0;
    let totalPercentage = 0;
    const users = new Set();
    const today = new Date().toDateString();
    let attemptsToday = 0;

    data.forEach((item) => {
      const score = Number(item.score) || 0;
      const total = Number(item.total) || 0;
      const percentage = Number(item.percentage) || 0;
      const timeTaken = Number(item.timeTaken) || 0;

      if (score > highest) {
        highest = score;
      }

      totalPercentage += percentage;

      const date = item.submittedAt?.toDate ? item.submittedAt.toDate() : null;
      if (date && date.toDateString() === today) {
        attemptsToday++;
        if (item.playerId) users.add(item.playerId);
      }

      html += `
        <div class="card">
          <h3>${item.playerName || "Unknown"}</h3>
          <p>📚 ${item.testTitle || item.testId || "Untitled Test"}</p>
          <p>🏆 ${score}/${total}</p>
          <p>📈 ${percentage}%</p>
          <p>⏱ ${timeTaken}s</p>
        </div>
      `;
    });

    if (attemptList) {
      attemptList.innerHTML =
        html || "<div class='card'>No Attempts Found</div>";
    }
    if (todayUsers) todayUsers.textContent = users.size;
    if (todayAttempts) todayAttempts.textContent = attemptsToday;
    if (highestScore) highestScore.textContent = highest;
    if (avgScore) {
      avgScore.textContent = data.length
        ? (totalPercentage / data.length).toFixed(1) + "%"
        : "0%";
    }
  }

  // ===========================
  // FILTER + SEARCH (COMBINED)
  // ===========================
  function applyFilterAndSearch() {
    const now = new Date();
    let filtered = [...allAttempts];

    switch (currentFilter) {
      case "today":
        filtered = filtered.filter((item) => {
          const d = item.submittedAt?.toDate ? item.submittedAt.toDate() : null;
          return d && d.toDateString() === now.toDateString();
        });
        break;

      case "yesterday": {
        const y = new Date();
        y.setDate(y.getDate() - 1);
        filtered = filtered.filter((item) => {
          const d = item.submittedAt?.toDate ? item.submittedAt.toDate() : null;
          return d && d.toDateString() === y.toDateString();
        });
        break;
      }

      case "week":
        filtered = filtered.filter((item) => {
          const d = item.submittedAt?.toDate ? item.submittedAt.toDate() : null;
          return d && (now - d) / (1000 * 60 * 60 * 24) <= 7;
        });
        break;

      case "month":
        filtered = filtered.filter((item) => {
          const d = item.submittedAt?.toDate ? item.submittedAt.toDate() : null;
          return (
            d &&
            d.getMonth() === now.getMonth() &&
            d.getFullYear() === now.getFullYear()
          );
        });
        break;
    }

    const key = (searchInput?.value || "").trim().toLowerCase();
    if (key) {
      filtered = filtered.filter(
        (item) =>
          (item.playerName || "").toLowerCase().includes(key) ||
          (item.testTitle || "").toLowerCase().includes(key) ||
          (item.testId || "").toLowerCase().includes(key)
      );
    }

    render(filtered);
  }

  // ===========================
  // EVENTS
  // ===========================
  if (searchInput) {
    searchInput.addEventListener("input", applyFilterAndSearch);
  }

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter || "all";
      applyFilterAndSearch();
    });
  });

  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      sessionStorage.removeItem("adminLoggedIn");
      window.location.href = "admin-login.html";
    });
  }

  // ===========================
  // START
  // ===========================
  loadDashboard();
}
