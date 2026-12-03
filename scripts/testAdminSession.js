const readline = require("node:readline");
const { stdin, stdout } = require("node:process");

function ask(question) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: stdin, output: stdout });
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || !stdin.setRawMode) {
      reject(new Error("Run directly inside Termux."));
      return;
    }

    stdout.write(question);
    let password = "";

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    function cleanup() {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
      stdout.write("\n");
    }

    function onData(key) {
      if (key === "\u0003") {
        cleanup();
        reject(new Error("Test cancelled."));
      } else if (key === "\r" || key === "\n") {
        cleanup();
        resolve(password);
      } else if (key === "\u007f" || key === "\b") {
        password = password.slice(0, -1);
      } else if (key >= " " && key <= "~") {
        password += key;
      }
    }

    stdin.on("data", onData);
  });
}

async function main() {
  let token;

  try {
    console.log("\nSTAN WIFI - FULL ADMIN SESSION TEST\n");

    const username = await ask("Owner username: ");
    const password = await askHidden("Owner password (hidden): ");

    const login = await fetch("http://127.0.0.1:3000/api/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    const loginData = await login.json();

    console.log("\n1. LOGIN:", login.status);

    if (!login.ok || !loginData.token) {
      console.log("Login failed:", loginData.error || "Unknown error");
      return;
    }

    token = loginData.token;
    console.log("Login successful. Token hidden.");

    const headers = { Authorization: `Bearer ${token}` };

    const me = await fetch("http://127.0.0.1:3000/api/admin/auth/me", {
      headers
    });

    const meData = await me.json();

    console.log("\n2. SESSION VERIFICATION:", me.status);

    if (me.ok) {
      console.log("Admin:", meData.admin.username);
      console.log("Role:", meData.admin.role);
    } else {
      console.log("Verification failed:", meData.error);
      return;
    }

    const logout = await fetch("http://127.0.0.1:3000/api/admin/auth/logout", {
      method: "POST",
      headers
    });

    const logoutData = await logout.json();

    console.log("\n3. LOGOUT:", logout.status);
    console.log("Result:", logoutData.message || logoutData.error);

    const oldToken = await fetch(
      "http://127.0.0.1:3000/api/admin/auth/me",
      { headers }
    );

    console.log("\n4. OLD TOKEN AFTER LOGOUT:", oldToken.status);
    console.log(
      oldToken.status === 401
        ? "PASS: Old session rejected."
        : "CHECK: Expected HTTP 401."
    );

    console.log("\nTEST COMPLETED");
  } catch (error) {
    console.log("\nTest error:", error.message);
  } finally {
    token = null;
  }
}

main();
