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
   URL PARAMS
=========================== */
const params = new URLSearchParams(window.location.search);
const path = (params.get("path") || "").replace(/^\/+|\/+$/g, "");

/* ===========================
   DOM & BREADCRUMB
=========================== */
const testContainer = document.getElementById("testContainer");
const pageTitle = document.getElementById("pageTitle");
const pageDescription = document.getElementById("pageDescription");
const breadcrumb = document.getElementById("breadcrumb");
const searchInput = document.getElementById("searchInput");

function formatName(str) {
  return (str || "Practice Sets")
    .replace(/-/g, " ")
    .replace(/\b\w/g, c => c.toUpperCase());
}

const parts = path ? path.split("/") : [];
const pageName = formatName(parts[parts.length - 1]);
pageTitle.textContent = pageName;

if (breadcrumb) {
  let bcHtml = `<a href="index.html" style="color:var(--primary)">Home</a>`;
  let acc = "";
  parts.forEach((p, idx) => {
    acc += (acc ? "/" : "") + p;
    const isLast = idx === parts.length - 1;
    bcHtml += isLast
      ? ` <span style="margin:0 6px;">/</span> <span>${formatName(p)}</span>`
      : ` <span style="margin:0 6px;">/</span> <a href="browse.html?path=${acc}" style="color:var(--primary)">${formatName(p)}</a>`;
  });
  breadcrumb.innerHTML = bcHtml;
}

/* ===========================
   SEO
=========================== */
document.title = `${pageName} Mock Tests | PYQ Quiz Master`;
document.querySelector('meta[name="description"]')
  ?.setAttribute("content", `Practice ${pageName} previous year questions, online mock tests, timer, leaderboard and detailed solutions for free.`);
document.querySelector('meta[name="keywords"]')
  ?.setAttribute("content", `${pageName}, PYQ, Mock Test, Previous Year Questions, MCQ`);
const canonical = document.querySelector('link[rel="canonical"]');
if (canonical) {
  canonical.href = `${window.location.origin}${window.location.pathname}?path=${path}`;
}

/* ===========================
   LOAD TESTS
=========================== */
let allTests = [];

fetch(`data/${path}/tests.json`)
  .then(response => {
    if (!response.ok) throw new Error("Tests not found");
    return response.json();
  })
  .then(data => {
    allTests = Array.isArray(data) ? data : [];
    if (pageDescription) {
      pageDescription.textContent = `${allTests.length} practice sets available for ${pageName}.`;
    }
    showTests(allTests);
  })
  .catch(() => {
    testContainer.innerHTML = `
      <div class="card" style="grid-column:1/-1; text-align:center;">
        <h3>No Tests Found</h3>
        <p>Please check or add <code>data/${path}/tests.json</code>.</p>
      </div>`;
  });

/* ===========================
   SHOW TESTS
=========================== */
function showTests(list) {
  if (!list.length) {
    testContainer.innerHTML = `
      <div class="card" style="grid-column:1/-1; text-align:center;">
        <h3>Koi test nahi mila</h3>
        <p>Kisi aur naam se search karke dekhein.</p>
      </div>`;
    return;
  }

  testContainer.innerHTML = list.map(item => {
    const tag = item.tag || item.type || "Mock Test";
    const qs = item.questions ? `${item.questions} Qs` : "Practice";
    const time = item.time ? `${item.time} Min` : "Untimed";
    const neg = item.negative ? ` • -${item.negative}` : "";

    return `
      <a class="card" href="quiz.html?file=data/${path}/${item.file}">
        <div class="card-top">
          <div class="card-icon">📝</div>
          <span class="pill">${tag}</span>
        </div>
        <h3>${item.title}</h3>
        <p style="display:flex; gap:8px; flex-wrap:wrap; margin-top:2px;">
          <span>📚 ${qs}</span>
          <span>•</span>
          <span>⏱ ${time}${neg}</span>
        </p>
        <div class="card-footer">
          <span>Start Test</span>
          <span>→</span>
        </div>
      </a>`;
  }).join("");
}

/* ===========================
   SEARCH
=========================== */
if (searchInput) {
  searchInput.addEventListener("input", () => {
    const keyword = searchInput.value.trim().toLowerCase();
    const filtered = allTests.filter(item =>
      (item.title || "").toLowerCase().includes(keyword) ||
      (item.tag || "").toLowerCase().includes(keyword)
    );
    showTests(filtered);
  });
}
