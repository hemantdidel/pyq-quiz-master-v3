"use strict";

/* ==========================
   THEME SYNC
========================== */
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

/* ==========================
   URL PARAMS
========================== */
const params = new URLSearchParams(window.location.search);
const path = (params.get("path") || "").replace(/^\/+|\/+$/g, "");

/* ==========================
   DOM
========================== */
const pageTitle = document.getElementById("pageTitle");
const cardContainer = document.getElementById("cardContainer");
const searchInput = document.getElementById("searchInput");
const breadcrumb = document.getElementById("breadcrumb");

/* ==========================
   PAGE NAME & BREADCRUMB
========================== */
function formatName(str) {
  return (str || "Browse")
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

/* ==========================
   SEO
========================== */
document.title = pageName + " | PYQ Quiz Master";
document.querySelector('meta[name="description"]')
  ?.setAttribute("content", `Practice ${pageName} previous year questions, mock tests and quizzes.`);
document.querySelector('meta[name="keywords"]')
  ?.setAttribute("content", `${pageName}, PYQ, Mock Test, Previous Year Questions`);
const canonical = document.querySelector('link[rel="canonical"]');
if (canonical) {
  canonical.href = `${window.location.origin}${window.location.pathname}?path=${path}`;
}

/* ==========================
   DATA & LOAD
========================== */
let items = [];

load();

async function load() {
  if (!path) {
    window.location.href = "index.html";
    return;
  }

  try {
    const response = await fetch(`data/${path}/exams.json`);
    if (response.ok) {
      items = await response.json();
      showCards(items);
      return;
    }
  } catch (error) {
    console.log(error);
  }

  /* No exams.json → Open Tests */
  window.location.href = `tests.html?path=${path}`;
}

/* ==========================
   SHOW CARDS
========================== */
function showCards(list) {
  if (!list.length) {
    cardContainer.innerHTML = `
      <div class="card" style="grid-column:1/-1;text-align:center;">
        <h3>Koi result nahi mila</h3>
        <p>Kisi aur naam se search karke dekhein.</p>
      </div>`;
    return;
  }

  cardContainer.innerHTML = list.map(item => {
    const title = item.name || item.title || "Untitled";
    const description = item.description || "";
    const icon = item.icon || "📚";
    const tag = item.tag || "PYQ";
    const targetPath = path ? `${path}/${item.folder}` : item.folder;

    return `
      <a class="card" href="browse.html?path=${targetPath}">
        <div class="card-top">
          <div class="card-icon">${icon}</div>
          <span class="pill">${tag}</span>
        </div>
        <h3>${title}</h3>
        <p>${description}</p>
        <div class="card-footer">
          <span>Open</span>
          <span>→</span>
        </div>
      </a>`;
  }).join("");
}

/* ==========================
   SEARCH
========================== */
if (searchInput) {
  searchInput.addEventListener("input", () => {
    const keyword = searchInput.value.trim().toLowerCase();
    const filtered = items.filter(item => {
      const text = `${item.name || item.title || ""} ${item.description || ""}`.toLowerCase();
      return text.includes(keyword);
    });
    showCards(filtered);
  });
}
