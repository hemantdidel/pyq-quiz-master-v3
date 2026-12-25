/* ==========================================
   PYQ Quiz Master v3
   Quiz Engine - Modern UI (Universal JSON + Score Fix)
========================================== */

// THEME SYNC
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

function getPlayerId() {
  let playerId = localStorage.getItem("player_id");
  if (!playerId) {
    playerId =
      "PID_" +
      Date.now().toString(36) +
      Math.random().toString(36).substring(2, 10);
    localStorage.setItem("player_id", playerId);
  }
  return playerId;
}

const QuizApp = {
  data: [],
  title: "",
  current: 0,
  answers: [],
  totalTime: 0,
  remainingTime: 0,
  timer: null,
  dataPath: "",
  storageKey: ""
};

const $ = (id) => document.getElementById(id);

const DOM = {
  title: $("quizTitle"),
  timer: $("timer"),
  progress: $("progressBar"),
  questionNumber: $("questionNumber"),
  questionBox: $("questionBox"),
  optionsBox: $("optionsBox"),
  palette: $("palette"),
  prevBtn: $("prevBtn"),
  nextBtn: $("nextBtn"),
  submitBtn: $("submitBtn"),
  paletteToggle: $("paletteToggle")
};

function loadURL() {
  const params = new URLSearchParams(window.location.search);
  const file = params.get("file");
  if (!file) {
    alert("Quiz file missing.");
    window.location.href = "index.html";
    return false;
  }
  QuizApp.dataPath = file;
  QuizApp.storageKey = "quiz_" + encodeURIComponent(file);
  return true;
}

function saveState() {
  if (!QuizApp.storageKey) return;
  const state = {
    current: QuizApp.current,
    answers: QuizApp.answers,
    remainingTime: QuizApp.remainingTime
  };
  localStorage.setItem(QuizApp.storageKey, JSON.stringify(state));
}

function loadState() {
  const saved = localStorage.getItem(QuizApp.storageKey);
  if (!saved) return;
  try {
    const state = JSON.parse(saved);
    QuizApp.current = state.current ?? 0;
    QuizApp.answers = Array.isArray(state.answers) ? state.answers : [];
    QuizApp.remainingTime = state.remainingTime ?? 0;
  } catch (e) {
    console.log(e);
  }
}

// Dono JSON formats ko automatic normalize karega
function normalizeQuizData(raw) {
  let list = [];
  let customTitle = "";

  if (Array.isArray(raw)) {
    list = raw;
  } else if (raw && typeof raw === "object" && Array.isArray(raw.questions)) {
    list = raw.questions;
    customTitle = raw.title || "";
  } else {
    throw new Error("Invalid quiz data format");
  }

  const normalized = list.map((item) => ({
    question: item.question ?? item.q ?? "",
    options: Array.isArray(item.options) ? item.options : [],
    answer: Number(item.answer ?? item.ans ?? 0),
    explanation: item.explanation ?? item.exp ?? "",
    exam: item.exam ?? ""
  }));

  return { list: normalized, customTitle };
}

async function loadQuiz() {
  try {
    const response = await fetch(QuizApp.dataPath);
    if (!response.ok) throw new Error("Unable to load quiz data");
    const raw = await response.json();

    const { list, customTitle } = normalizeQuizData(raw);
    QuizApp.data = list;
    QuizApp.title = customTitle;

    if (QuizApp.answers.length !== QuizApp.data.length) {
      QuizApp.answers = new Array(QuizApp.data.length).fill(null);
    }

    QuizApp.totalTime = QuizApp.data.length * 60;
    if (QuizApp.remainingTime <= 0) {
      QuizApp.remainingTime = QuizApp.totalTime;
    }

    if (DOM.title) {
      if (customTitle) {
        DOM.title.textContent = customTitle;
      } else {
        const parts = QuizApp.dataPath
          .replace("data/", "")
          .replace(".json", "")
          .split("/");

        DOM.title.textContent = parts
          .slice(-2)
          .join(" • ")
          .replaceAll("-", " ")
          .toUpperCase();
      }
    }

    initQuiz();
  } catch (error) {
    console.error(error);
    if (DOM.questionBox) {
      DOM.questionBox.innerHTML = `<h2>⚠ Quiz load failed</h2><p>${error.message}</p>`;
    }
  }
}

function initQuiz() {
  showResumeDialog();
  createPalette();
  bindEvents();
  renderQuestion();
  updateProgress();
  updateTimer();
  startTimer();
}

function showResumeDialog() {
  const saved = localStorage.getItem(QuizApp.storageKey);
  if (!saved) return;
  try {
    const state = JSON.parse(saved);
    if (Array.isArray(state.answers) && state.answers.some(a => a !== null && a !== undefined)) {
      const resume = confirm("पिछला Quiz मिला।\nवहाँ से जारी रखें?");
      if (!resume) {
        localStorage.removeItem(QuizApp.storageKey);
        QuizApp.current = 0;
        QuizApp.answers = new Array(QuizApp.data.length).fill(null);
        QuizApp.remainingTime = QuizApp.totalTime;
      }
    }
  } catch (e) {
    console.log(e);
  }
}

function renderQuestion() {
  const q = QuizApp.data[QuizApp.current];
  if (!q) return;

  if (DOM.questionNumber) {
    DOM.questionNumber.textContent = `Question ${QuizApp.current + 1} / ${QuizApp.data.length}`;
  }
  const examBadge = q.exam
    ? ` <span class="exam-tag">[${q.exam}]</span>`
    : "";

  if (DOM.questionBox) {
    DOM.questionBox.innerHTML = `<h2>Q${QuizApp.current + 1}. ${q.question}${examBadge}</h2>`;
  }
  if (!DOM.optionsBox) return;
  DOM.optionsBox.innerHTML = "";

  const keys = ["A", "B", "C", "D", "E"];

  q.options.forEach((option, index) => {
    const item = document.createElement("div");
    const isSelected = QuizApp.answers[QuizApp.current] === index;
    item.className = "option" + (isSelected ? " selected" : "");

    item.innerHTML = `
      <span class="opt-key">${keys[index] || index + 1}</span>
      <label style="cursor:pointer; flex:1;">
        <input type="radio" name="quizOption" value="${index}" ${isSelected ? "checked" : ""}>
        ${option}
      </label>
    `;

    item.addEventListener("click", () => {
      QuizApp.answers[QuizApp.current] = index;
      saveState();
      updatePalette();
      updateProgress();
      renderQuestion();
    });

    DOM.optionsBox.appendChild(item);
  });

  updatePalette();
  updateProgress();
  if (DOM.prevBtn) DOM.prevBtn.disabled = QuizApp.current === 0;
  if (DOM.nextBtn) DOM.nextBtn.disabled = QuizApp.current === QuizApp.data.length - 1;
}

function createPalette() {
  if (!DOM.palette) return;
  DOM.palette.innerHTML = "";
  QuizApp.data.forEach((_, index) => {
    const btn = document.createElement("button");
    btn.className = "palette-btn";
    btn.type = "button";
    btn.textContent = index + 1;
    btn.addEventListener("click", () => {
      QuizApp.current = index;
      DOM.palette.classList.remove("show");
      renderQuestion();
    });
    DOM.palette.appendChild(btn);
  });
  updatePalette();
}

function updatePalette() {
  if (!DOM.palette) return;
  const buttons = DOM.palette.querySelectorAll(".palette-btn");
  buttons.forEach((btn, index) => {
    btn.classList.remove("current", "answered");
    if (index === QuizApp.current) btn.classList.add("current");
    if (QuizApp.answers[index] !== null && QuizApp.answers[index] !== undefined) {
      btn.classList.add("answered");
    }
  });
}

function updateProgress() {
  if (!DOM.progress) return;
  const answered = QuizApp.answers.filter(x => x !== null && x !== undefined).length;
  const percent = QuizApp.data.length ? (answered / QuizApp.data.length) * 100 : 0;
  DOM.progress.style.width = percent + "%";
}

function bindEvents() {
  if (DOM.prevBtn) {
    DOM.prevBtn.addEventListener("click", () => {
      if (QuizApp.current > 0) {
        QuizApp.current--;
        renderQuestion();
      }
    });
  }
  if (DOM.nextBtn) {
    DOM.nextBtn.addEventListener("click", () => {
      if (QuizApp.current < QuizApp.data.length - 1) {
        QuizApp.current++;
        renderQuestion();
      }
    });
  }
  if (DOM.paletteToggle && DOM.palette) {
    DOM.paletteToggle.addEventListener("click", () => {
      DOM.palette.classList.toggle("show");
    });
  }
}

document.addEventListener("keydown", (e) => {
  if (QuizApp.data.length === 0) return;
  if (e.key === "ArrowLeft" && QuizApp.current > 0) {
    QuizApp.current--;
    renderQuestion();
  }
  if (e.key === "ArrowRight" && QuizApp.current < QuizApp.data.length - 1) {
    QuizApp.current++;
    renderQuestion();
  }
  if (["1", "2", "3", "4"].includes(e.key)) {
    const optionIndex = Number(e.key) - 1;
    const q = QuizApp.data[QuizApp.current];
    if (q && q.options[optionIndex] !== undefined) {
      QuizApp.answers[QuizApp.current] = optionIndex;
      saveState();
      updatePalette();
      updateProgress();
      renderQuestion();
    }
  }
});

function formatTime(seconds) {
  const safeSec = Math.max(0, seconds);
  const min = Math.floor(safeSec / 60);
  const sec = safeSec % 60;
  return String(min).padStart(2, "0") + ":" + String(sec).padStart(2, "0");
}

function updateTimer() {
  if (DOM.timer) DOM.timer.textContent = "⏱ " + formatTime(QuizApp.remainingTime);
}

function startTimer() {
  if (QuizApp.timer) clearInterval(QuizApp.timer);
  QuizApp.timer = setInterval(() => {
    QuizApp.remainingTime--;
    saveState();
    updateTimer();
    if (QuizApp.remainingTime <= 0) {
      clearInterval(QuizApp.timer);
      submitQuiz();
    }
  }, 1000);
}

setInterval(() => saveState(), 5000);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) saveState();
});

function submitQuiz() {
  clearInterval(QuizApp.timer);
  let score = 0;

  // FIXED: null/undefined ko Number(null) === 0 banne se roka gaya hai
  QuizApp.data.forEach((q, index) => {
    const userAns = QuizApp.answers[index];
    if (
      userAns !== null &&
      userAns !== undefined &&
      Number(userAns) === Number(q.answer)
    ) {
      score++;
    }
  });

  const attempted = QuizApp.answers.filter(x => x !== null && x !== undefined).length;
  const result = {
    total: QuizApp.data.length,
    score: score,
    attempted: attempted,
    answers: QuizApp.answers,
    questions: QuizApp.data,
    timeLeft: QuizApp.remainingTime,
    timeTaken: QuizApp.totalTime - QuizApp.remainingTime,
    submittedAt: Date.now(),
    playerId: getPlayerId(),
    playerName: localStorage.getItem("player_name") || "Unknown",
    testId: QuizApp.dataPath
      .replace("data/", "")
      .replace(".json", "")
      .replace(/\//g, "_")
  };

  // Current result page (result.html) ke liye
  localStorage.setItem("quiz_result", JSON.stringify(result));

  // 3rd tab (My Attempted Tests + Average Marks) ke liye history save karein
  try {
    const history = JSON.parse(localStorage.getItem("pqm_attempts") || "{}");
    history[QuizApp.dataPath] = {
      score: score,
      total: QuizApp.data.length,
      attempted: attempted,
      submittedAt: result.submittedAt
    };
    localStorage.setItem("pqm_attempts", JSON.stringify(history));
  } catch (e) {
    console.log("History save error:", e);
  }

  localStorage.removeItem(QuizApp.storageKey);
  window.location.href = "result.html";
}

if (DOM.submitBtn) {
  DOM.submitBtn.addEventListener("click", () => {
    if (confirm("क्या आप टेस्ट सबमिट करना चाहते हैं?")) submitQuiz();
  });
}

window.addEventListener("beforeunload", () => saveState());

const startBtn = document.getElementById("startQuizBtn");
const savedName = localStorage.getItem("player_name");
const nameInput = document.getElementById("studentNameInput");
if (savedName && nameInput) nameInput.value = savedName;

if (startBtn) {
  startBtn.addEventListener("click", () => {
    const name = (document.getElementById("studentNameInput")?.value || "").trim();
    if (!name) {
      alert("कृपया अपना नाम दर्ज करें");
      return;
    }
    localStorage.setItem("player_name", name);
    document.getElementById("nameModal")?.remove();
    const quizContainer = document.getElementById("quizContainer");
    if (quizContainer) quizContainer.style.display = "block";
    if (!loadURL()) return;
    loadState();
    loadQuiz();
  });
}

window.addEventListener("error", (event) => {
  console.error("Global error:", event.error);
});
