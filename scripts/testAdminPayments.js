const readline = require("node:readline");
const { stdin, stdout } = require("node:process");

function ask(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: stdin, output: stdout });
    rl.question(question, answer => {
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
        reject(new Error("Cancelled."));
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
    console.log("\nSTANLINK - ADMIN PAYMENTS TEST\n");

    const username = await ask("Owner username: ");
    const password = await askHidden("Owner password (hidden): ");

    const login = await fetch("http://127.0.0.1:3000/api/admin/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password })
    });

    const loginResult = await login.json();
    console.log("\nLOGIN:", login.status);

    if (!login.ok || loginResult.status !== "success") {
      console.log("Login failed.");
      return;
    }

    token = loginResult.token;

    const response = await fetch(
      "http://127.0.0.1:3000/api/admin/payments",
      { headers: { Authorization: `Bearer ${token}` } }
    );

    console.log("PAYMENTS:", response.status);

    const result = await response.json();

    if (!response.ok) {
      console.log("Payment API error:", result.error || "Unknown error");
      return;
    }

    const payments = result.payments || [];
    console.log("PASS: Authenticated payment request.");
    console.log("Payments returned:", payments.length);

    for (const payment of payments) {
      console.log(
        `ID: ${payment.id} | Amount: ${payment.amount_tzs} TZS | Status: ${payment.status}`
      );
    }
  } catch (error) {
    console.log("Test error:", error.message);
  } finally {
    if (token) {
      try {
        const logout = await fetch(
          "http://127.0.0.1:3000/api/admin/auth/logout",
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` }
          }
        );
        console.log("LOGOUT:", logout.status);
      } catch {
        console.log("LOGOUT: Could not complete.");
      }
    }
  }
}

main();
