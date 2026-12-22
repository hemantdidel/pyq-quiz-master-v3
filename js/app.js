"use strict";

const cardContainer = document.getElementById("cardContainer");
const searchInput = document.getElementById("searchInput");
const sectionTitle = document.getElementById("sectionTitle");
const modeTabs = document.querySelectorAll(".mode-tab");
const themeToggle = document.getElementById("themeToggle");

const SOURCES = {
  exam: { title: "🎯 Rajasthan Government Exams", url: "data/rajasthan/exams.json", prefix: "rajasthan" },
  subject: { title: "📚 Subject-Wise Test Series", url: "data/subject-wise/exams.json", prefix: "subject-wise" },
  central: { title: "🇮🇳 Central Government Exams", url: "data/central/exams.json", prefix: "central" }
};

let currentMode = "exam";
const cache = {};

// Theme toggle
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

async function loadMode(mode) {
  currentMode = mode;
  const meta = SOURCES[mode];
  sectionTitle.textContent = meta.title;

  if (!cache[mode]) {
    cardContainer.innerHTML = `<div class="card"><h3>Loading...</h3></div>`;
    try {
      const res = await fetch(meta.url);
      if (!res.ok) throw new Error("Failed to load");
      cache[mode] = await res.json();
    } catch (e) {
      cardContainer.innerHTML = `
        <div class="card">
          <h3>⚠ Unable to Load</h3>
          <p>Check if <code>${meta.url}</code> exists.</p>
        </div>`;
      return;
    }
  }
  renderCards();
}

function renderCards() {
  const keyword = (searchInput?.value || "").trim().toLowerCase();
  const list = cache[currentMode] || [];
  const prefix = SOURCES[currentMode].prefix;

  const filtered = list.filter(item => {
    const name = (item.name || item.title || "").toLowerCase();
    const desc = (item.description || "").toLowerCase();
    return name.includes(keyword) || desc.includes(keyword);
  });

  if (!filtered.length) {
    cardContainer.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;"><h3>Koi result nahi mila</h3><p>Kisi aur exam ya subject ka naam try karein.</p></div>`;
    return;
  }

  cardContainer.innerHTML = filtered.map(item => `
    <a class="card" href="browse.html?path=${prefix}/${item.folder}">
      <div class="card-top">
        <div class="card-icon">${item.icon || "📚"}</div>
        <span class="pill">${item.tag || "PYQ"}</span>
      </div>
      <h3>${item.name || item.title}</h3>
      <p>${item.description || ""}</p>
      <div class="card-footer">
        <span>Open Tests</span>
        <span>→</span>
      </div>
    </a>
  `).join("");
}

modeTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    modeTabs.forEach(t => t.classList.remove("active"));
    tab.classList.add("active");
    loadMode(tab.dataset.mode);
  });
});

if (searchInput) {
  searchInput.addEventListener("input", renderCards);
}

loadMode("exam");
