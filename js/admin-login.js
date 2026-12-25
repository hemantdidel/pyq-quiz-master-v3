"use strict";

const USERNAME = "admin";
const PASSWORD = "112233";

// Agar already logged in hai to seedha dashboard bhej dein
if (sessionStorage.getItem("adminLoggedIn") === "true") {
  window.location.href = "admin.html";
}

const loginBtn = document.getElementById("loginBtn");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const msgEl = document.getElementById("msg");

function handleLogin() {
  const user = (usernameInput?.value || "").trim();
  const pass = passwordInput?.value || "";

  if (user === USERNAME && pass === PASSWORD) {
    sessionStorage.setItem("adminLoggedIn", "true");
    window.location.href = "admin.html";
  } else if (msgEl) {
    msgEl.textContent = "Wrong Username or Password";
  }
}

if (loginBtn) {
  loginBtn.addEventListener("click", handleLogin);
}

// Enter key dabane par bhi login trigger hoga
[usernameInput, passwordInput].forEach((input) => {
  if (input) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") handleLogin();
    });
  }
});
