"use strict";

let catalog = [];
let activeFilter = "all";
let currentCourse = null;
let modalTab = "content";

const SAVED_KEY = "pqm_saved_courses";
const ATTEMPTS_KEYS = ["pqm_attempts", "quizAttempts", "quiz_results"];

function getSavedIds() {
  try {
    return JSON.parse(localStorage.getItem(SAVED_KEY) || "[]");
  } catch {
    return [];
  }
}

function getAttempts() {
  for (const key of ATTEMPTS_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore invalid JSON
    }
  }
  return {};
}

function getAttemptForTest(folder, file, attempts) {
  const fullPath = `data/tests/${folder}/${file}`;
  if (attempts[fullPath]) return attempts[fullPath];
  if (attempts[file]) return attempts[file];
  if (attempts[`${folder}/${file}`]) return attempts[`${folder}/${file}`];
  return null;
}

const modal = document.getElementById("courseModal");

function toggleSaveCourse(id) {
  const saved = getSavedIds();
  const idx = saved.indexOf(id);
  if (idx >= 0) saved.splice(idx, 1);
  else saved.push(id);
  localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  renderSaved();
  if (currentCourse && currentCourse.id === id) {
    const isNowSaved = saved.includes(id);
    modal?.classList.toggle("full-screen", isNowSaved);
    renderModalBody();
  }
}

// Theme toggle
const themeBtn = document.getElementById("themeToggle");
const savedTheme = localStorage.getItem("pqm-theme") || "dark";
document.documentElement.setAttribute("data-theme", savedTheme);
if (themeBtn) {
  themeBtn.textContent = savedTheme === "dark" ? "☀️ Light" : "🌙 Dark";
  themeBtn.addEventListener("click", () => {
    const next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", next);
    localStorage.setItem("pqm-theme", next);
    themeBtn.textContent = next === "dark" ? "☀️ Light" : "🌙 Dark";
  });
}

// Bottom Navigation
document.querySelectorAll(".nav-item").forEach(btn => {
  btn.addEventListener("click", () => {
    const tab = btn.dataset.tab;
    document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    ["home", "courses", "tests", "profile"].forEach(t => {
      document.getElementById(`tab-${t}`)?.classList.toggle("hidden", t !== tab);
    });
    if (tab === "courses") renderSaved();
    if (tab === "tests") renderAllTests();
    if (tab === "profile") renderProfile();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
});

// Load catalog.json
fetch("data/catalog.json?v=4")
  .then(res => {
    if (!res.ok) throw new Error("Catalog not found");
    return res.json();
  })
  .then(data => {
    catalog = data.items || [];
    renderCatalog();
    renderAllTests();
    renderProfile();
  })
  .catch(() => {
    const grid = document.getElementById("catalogGrid");
    if (grid) {
      grid.innerHTML =
        `<div class="card" style="grid-column:1/-1;text-align:center;"><div class="card-body"><h3>⚠ Catalog load nahi hua</h3><p>Check data/catalog.json</p></div></div>`;
    }
  });

function getStickerClass(tag, ready) {
  if (!ready) return "sticker-soon";
  const t = (tag || "").toLowerCase();
  if (t.includes("trend") || t.includes("popular")) return "sticker-trending";
  if (t.includes("special")) return "sticker-special";
  return "sticker-live";
}

// Helper: Tests ko Chapter ke hisaab se group karne ke liye
function groupTestsByChapter(tests) {
  const groups = [];
  const map = new Map();

  (tests || []).forEach(t => {
    const chName = t.chapter || null;
    if (!chName) return;
    if (!map.has(chName)) {
      const obj = { chapter: chName, tests: [] };
      map.set(chName, obj);
      groups.push(obj);
    }
    map.get(chName).tests.push(t);
  });

  return groups;
}

// Helper: Accordion HTML builder (1st test free, baaki locked until enrolled)
function buildAccordionHtml(groups, folder, courseTitle = "", isEnrolled = false, courseId = "") {
  let globalTestIdx = 0;

  return groups.map((g, idx) => {
    const totalTests = g.tests.length;
    const totalQs = g.tests.reduce((sum, t) => sum + (Number(t.questions) || 0), 0);

    return `
      <div class="chapter-acc">
        <button class="chapter-acc-head" type="button" data-acc-idx="${idx}">
          <div class="chapter-acc-info">
            <h4>📁 ${g.chapter}</h4>
            <span>${courseTitle ? `${courseTitle} • ` : ""}${totalTests} Tests • ${totalQs} Qs</span>
          </div>
          <span class="chapter-acc-arrow">▾</span>
        </button>
        <div class="chapter-acc-body hidden">
          ${g.tests.map(t => {
            const isUnlocked = isEnrolled || globalTestIdx === 0;
            const badge = !isEnrolled && globalTestIdx === 0 ? " • 🎁 FREE DEMO" : "";
            globalTestIdx++;

            return `
              <div class="test-row test-row-nested ${isUnlocked ? "" : "locked"}">
                <div>
                  <h4>${isUnlocked ? "" : "🔒 "}${t.title}</h4>
                  <div class="test-meta">${t.questions} Qs • ${t.time} Min • ${t.tag || "PYQ"}${badge}</div>
                </div>
                ${isUnlocked
                  ? `<a class="btn-start" href="quiz.html?file=data/tests/${folder}/${t.file}">Start →</a>`
                  : `<button class="btn-lock" type="button" data-unlock-id="${courseId}">🔒 Unlock</button>`
                }
              </div>`;
          }).join("")}
        </div>
      </div>
    `;
  }).join("");
}

// Helper: Accordion + Unlock click bind karne ke liye
function bindAccordionEvents(container) {
  container.querySelectorAll(".chapter-acc-head").forEach(head => {
    head.addEventListener("click", () => {
      const card = head.closest(".chapter-acc");
      const body = card.querySelector(".chapter-acc-body");
      const isOpen = card.classList.contains("open");

      container.querySelectorAll(".chapter-acc").forEach(other => {
        other.classList.remove("open");
        other.querySelector(".chapter-acc-body")?.classList.add("hidden");
      });

      if (!isOpen) {
        card.classList.add("open");
        body.classList.remove("hidden");
      }
    });
  });

  // Unlock button dabane par course free enroll + full-screen
  container.querySelectorAll("[data-unlock-id]").forEach(btn => {
    btn.addEventListener("click", () => {
      const id = btn.dataset.unlockId;
      if (id && !getSavedIds().includes(id)) {
        toggleSaveCourse(id);
      }
    });
  });
}

function buildCardHtml(item) {
  const ready = item.ready !== false;
  const tagText = ready ? (item.tag || "LIVE") : "🔒 Soon";
  const stickerCls = getStickerClass(tagText, ready);

  const thumb = item.thumbnail
    ? `<img src="${item.thumbnail}" alt="${item.title}" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='block';"><span class="thumb-icon" style="display:none;">${item.icon}</span>`
    : `<span class="thumb-icon">${item.icon || "📚"}</span>`;

  return `
    <div class="card ${ready ? "" : "coming-soon"}" data-id="${item.id}">
      <div class="card-thumb" style="background:${item.gradient || 'linear-gradient(135deg,#1d4ed8,#7c3aed)'}">
        ${thumb}
        <span class="sticker ${stickerCls}">${tagText}</span>
      </div>
      <div class="card-body">
        <h3>${item.title}</h3>
        <p>${item.subtitle || ""}</p>
        <div class="card-footer">
          <span>${ready ? `${(item.tests || []).length} Tests` : "Coming Soon"}</span>
          <span>${ready ? "Open →" : "⏳"}</span>
        </div>
      </div>
    </div>`;
}

function renderCatalog() {
  const grid = document.getElementById("catalogGrid");
  if (!grid) return;

  const q = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  const list = catalog
    .filter(item => activeFilter === "all" || item.group === activeFilter)
    .filter(item =>
      item.title.toLowerCase().includes(q) ||
      (item.subtitle || "").toLowerCase().includes(q)
    )
    .sort((a, b) => (b.ready !== false) - (a.ready !== false));

  if (!list.length) {
    grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;"><div class="card-body"><h3>Koi result nahi mila</h3><p>Filter ya search shabd badal kar dekhein.</p></div></div>`;
    return;
  }

  grid.innerHTML = list.map(buildCardHtml).join("");
  grid.querySelectorAll(".card:not(.coming-soon)").forEach(el => {
    el.addEventListener("click", () => openCourseModal(el.dataset.id));
  });
}

function renderSaved() {
  const grid = document.getElementById("savedGrid");
  if (!grid) return;

  const saved = getSavedIds();
  const list = catalog.filter(i => saved.includes(i.id));
  if (!list.length) {
    grid.innerHTML = `<div class="card" style="grid-column:1/-1;text-align:center;"><div class="card-body"><h3>Abhi koi course save nahi hai</h3><p>Home par kisi bhi live course ko khol kar "Enroll Free" par click karein.</p></div></div>`;
    return;
  }
  grid.innerHTML = list.map(buildCardHtml).join("");
  grid.querySelectorAll(".card:not(.coming-soon)").forEach(el => {
    el.addEventListener("click", () => openCourseModal(el.dataset.id));
  });
}

// 3rd Tab: Sirf Attempted Tests + Total Attempted & Average Marks
function renderAllTests() {
  const statsBar = document.getElementById("attemptedStatsBar");
  const box = document.getElementById("allTestsList");
  if (!box) return;

  const attempts = getAttempts();
  const attemptedItems = [];

  catalog.filter(c => c.ready !== false).forEach(course => {
    (course.tests || []).forEach(t => {
      const res = getAttemptForTest(course.folder, t.file, attempts);
      if (res) {
        const score = Number(res.score ?? res.correct ?? 0);
        const total = Number(res.total ?? t.questions ?? 0);
        attemptedItems.push({ course, test: t, score, total });
      }
    });
  });

  if (attemptedItems.length === 0) {
    if (statsBar) {
      statsBar.innerHTML = `
        <div class="attempt-stat-card">
          <div class="attempt-stat-value">0</div>
          <div class="attempt-stat-label">Total Attempted</div>
        </div>
        <div class="attempt-stat-card">
          <div class="attempt-stat-value">0.00</div>
          <div class="attempt-stat-label">Average Marks</div>
        </div>`;
    }
    box.innerHTML = `
      <div class="card" style="text-align:center; padding: 12px 0;">
        <div class="card-body">
          <h3>Abhi koi test attempt nahi hua hai</h3>
          <p>Home ya My Courses se koi bhi test start karein. Complete hone par aapka score aur review yahan dikhega.</p>
        </div>
      </div>`;
    return;
  }

  const totalAttempted = attemptedItems.length;
  const totalScore = attemptedItems.reduce((sum, item) => sum + item.score, 0);
  const avgMarks = (totalScore / totalAttempted).toFixed(2);

  if (statsBar) {
    statsBar.innerHTML = `
      <div class="attempt-stat-card">
        <div class="attempt-stat-value">${totalAttempted}</div>
        <div class="attempt-stat-label">Total Attempted</div>
      </div>
      <div class="attempt-stat-card">
        <div class="attempt-stat-value">${avgMarks}</div>
        <div class="attempt-stat-label">Average Marks</div>
      </div>`;
  }

  box.innerHTML = attemptedItems.map(({ course, test, score, total }) => `
    <div class="test-row">
      <div>
        <h4>${course.icon || "📝"} ${test.title}</h4>
        <div class="test-meta">${course.title} • Score: <strong>${score}/${total}</strong></div>
      </div>
      <a class="btn-start" href="quiz.html?file=data/tests/${course.folder}/${test.file}">Re-Attempt →</a>
    </div>
  `).join("");
}

// Filter chips & search
document.querySelectorAll(".chip").forEach(chip => {
  chip.addEventListener("click", () => {
    document.querySelectorAll(".chip").forEach(c => c.classList.remove("active"));
    chip.classList.add("active");
    activeFilter = chip.dataset.filter;
    renderCatalog();
  });
});
document.getElementById("searchInput")?.addEventListener("input", renderCatalog);

// Modal logic
function openCourseModal(id) {
  currentCourse = catalog.find(i => i.id === id);
  if (!currentCourse || !modal) return;

  // Saved course ko full-screen me kholein, unsaved ko half-screen me
  const isSaved = getSavedIds().includes(currentCourse.id);
  modal.classList.toggle("full-screen", isSaved);

  // Sabhi courses me by default CONTENT tab khulega
  modalTab = "content";
  document.getElementById("modalTitle").textContent = currentCourse.title;
  document.getElementById("modalThumbWrap").innerHTML = `
    <div class="card-thumb" style="border-radius:12px; background:${currentCourse.gradient}">
      ${currentCourse.thumbnail
        ? `<img src="${currentCourse.thumbnail}" alt="${currentCourse.title}" onerror="this.style.display='none';this.nextElementSibling.style.display='block';"><span class="thumb-icon" style="display:none;">${currentCourse.icon}</span>`
        : `<span class="thumb-icon">${currentCourse.icon}</span>`}
    </div>`;
  document.querySelectorAll(".modal-tab").forEach(b => b.classList.toggle("active", b.dataset.mtab === "content"));
  renderModalBody();
  modal.classList.remove("hidden");
}

function renderModalBody() {
  const body = document.getElementById("modalBody");
  if (!currentCourse || !body) return;
  const isSaved = getSavedIds().includes(currentCourse.id);
  const mrp = currentCourse.mrp || 499;

  // Top Price / Free Enroll Card
  const enrollBanner = `
    <div class="enroll-card">
      <div>
        <div class="price-wrap">
          <span class="price-free">₹0</span>
          <span class="price-mrp">₹${mrp}</span>
          <span class="price-badge">100% FREE</span>
        </div>
        <div class="test-meta">${isSaved ? "✓ Unlocked • Saare tests khule hue hain" : "1st Test Free • Enroll karke sab unlock karein"}</div>
      </div>
      <button class="btn-start" id="saveCourseBtn" type="button">
        ${isSaved ? "✓ Enrolled" : "Enroll Free →"}
      </button>
    </div>`;

  if (modalTab === "overview") {
    body.innerHTML = `
      ${enrollBanner}
      <p style="color:var(--muted); margin-bottom:14px;">${currentCourse.overview || currentCourse.subtitle}</p>
      <div class="test-row">
        <div>
          <h4>Total Practice Sets</h4>
          <div class="test-meta">${(currentCourse.tests || []).length} Live Tests Available</div>
        </div>
        <span style="font-size:0.82rem; font-weight:700; color:var(--primary);">
          ${isSaved ? "★ In My Courses" : "Full Access Free"}
        </span>
      </div>`;
  } else {
    const tests = currentCourse.tests || [];
    const groups = groupTestsByChapter(tests);

    if (groups.length > 0) {
      body.innerHTML = enrollBanner + buildAccordionHtml(groups, currentCourse.folder, "", isSaved, currentCourse.id);
      bindAccordionEvents(body);
    } else {
      body.innerHTML = enrollBanner + tests.map((t, idx) => {
        const isUnlocked = isSaved || idx === 0;
        const badge = !isSaved && idx === 0 ? " • 🎁 FREE DEMO" : "";
        return `
          <div class="test-row ${isUnlocked ? "" : "locked"}">
            <div>
              <h4>${isUnlocked ? "" : "🔒 "}${t.title}</h4>
              <div class="test-meta">${t.questions} Qs • ${t.time} Min • ${t.tag || "PYQ"}${badge}</div>
            </div>
            ${isUnlocked
              ? `<a class="btn-start" href="quiz.html?file=data/tests/${currentCourse.folder}/${t.file}">Start Test →</a>`
              : `<button class="btn-lock" type="button" data-unlock-id="${currentCourse.id}">🔒 Unlock</button>`
            }
          </div>`;
      }).join("");
      bindAccordionEvents(body);
    }
  }

  document.getElementById("saveCourseBtn")?.addEventListener("click", () => toggleSaveCourse(currentCourse.id));
}

document.querySelectorAll(".modal-tab").forEach(tab => {
  tab.addEventListener("click", () => {
    modalTab = tab.dataset.mtab;
    document.querySelectorAll(".modal-tab").forEach(b => b.classList.toggle("active", b === tab));
    renderModalBody();
  });
});

document.getElementById("closeModal")?.addEventListener("click", () => {
  modal?.classList.add("hidden");
  modal?.classList.remove("full-screen");
});

modal?.addEventListener("click", e => {
  if (e.target === modal) {
    modal.classList.add("hidden");
    modal.classList.remove("full-screen");
  }
});

// Profile
function renderProfile() {
  const name = localStorage.getItem("player_name") || "Student";
  const profileName = document.getElementById("profileName");
  const profileAvatar = document.getElementById("profileAvatar");
  if (profileName) profileName.textContent = name;
  if (profileAvatar) profileAvatar.textContent = name.charAt(0).toUpperCase();
}

document.getElementById("editNameBtn")?.addEventListener("click", () => {
  const next = prompt("Apna naam likhein:", localStorage.getItem("player_name") || "");
  if (next && next.trim()) {
    localStorage.setItem("player_name", next.trim());
    renderProfile();
  }
});
