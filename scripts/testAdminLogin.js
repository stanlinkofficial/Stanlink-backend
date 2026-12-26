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
      reject(new Error("Run this script directly inside Termux."));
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
  try {
    console.log("\nSTAN WIFI - ADMIN LOGIN TEST\n");

    const username = await ask("Admin username: ");
    const password = await askHidden("Admin password (hidden): ");

    const response = await fetch(
      "http://127.0.0.1:3000/api/admin/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      }
    );

    const result = await response.json();

    console.log("\nHTTP Status:", response.status);

    if (response.ok && result.status === "success") {
      console.log("Login:", "SUCCESS");
      console.log("Admin:", result.admin.username);
      console.log("Role:", result.admin.role);
      console.log("Session expiry:", result.expiresAt);
      console.log("Token:", "Received (hidden)");
    } else {
      console.log("Login:", "FAILED");
      console.log("Message:", result.error || "Unknown error");
    }
  } catch (error) {
    console.log("\nTest error:", error.message);
  }
}

main();
