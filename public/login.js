"use strict";

const form = document.getElementById("loginForm");
const username = document.getElementById("username");
const password = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

const GENERIC_LOGIN_ERROR = "Something went wrong.";

togglePassword.addEventListener("click", () => {
  const showing = password.type === "text";

  password.type = showing ? "password" : "text";
  togglePassword.textContent = showing ? "Show" : "Hide";
  togglePassword.setAttribute(
    "aria-label",
    showing ? "Show password" : "Hide password"
  );
  togglePassword.setAttribute("aria-pressed", String(!showing));
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  loginMessage.textContent = "";
  loginMessage.className = "message";
  loginButton.disabled = true;
  loginButton.textContent = "Signing in...";

  try {
    const response = await fetch("/api/admin/auth/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username: username.value.trim(),
        password: password.value
      })
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.token) {
      throw new Error(GENERIC_LOGIN_ERROR);
    }

    sessionStorage.setItem("stan_admin_token", data.token);

    loginMessage.textContent = "Login successful. Opening dashboard...";
    loginMessage.className = "message success";

    loginButton.textContent = "Opening Dashboard...";

    window.location.replace("/dashboard.html");

  } catch (_error) {
    sessionStorage.removeItem("stan_admin_token");

    loginMessage.textContent = GENERIC_LOGIN_ERROR;
    loginMessage.className = "message";

    loginButton.disabled = false;
    loginButton.textContent = "Sign In";
  }
});
