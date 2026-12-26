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

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");
    stdin.on("data", onData);
  });
}

async function main() {
  try {
    const username = await ask("Admin username: ");
    const password = await askHidden("Admin password (hidden): ");

    const loginResponse = await fetch(
      "http://127.0.0.1:3000/api/admin/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      }
    );

    const login = await loginResponse.json();

    if (!loginResponse.ok || login.status !== "success") {
      console.log("Login failed:", login.error || "Unknown error");
      return;
    }

    const aiResponse = await fetch(
      "http://127.0.0.1:3000/api/admin/ai/chat",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${login.token}`
        },
        body: JSON.stringify({
          message: "Habari, naomba msaada kuhusu vocha"
        })
      }
    );

    const ai = await aiResponse.json();

    console.log("\nAI HTTP Status:", aiResponse.status);
    console.log("AI result:", ai.status);
    console.log("Language:", ai.language);
    console.log("Intent:", ai.intent);
    console.log("Answer:", ai.answer || ai.error || "No answer");

  } catch (error) {
    console.log("Test error:", error.message);
  }
}

main();
