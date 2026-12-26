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
    console.log("\nSTANLINK - ADMIN API TEST\n");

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
      console.log("Login failed:", loginResult.error || "Unknown error");
      return;
    }

    token = loginResult.token;
    console.log("Login successful. Token hidden.");

    for (const route of ["packages", "customers", "routers", "vouchers"]) {
      try {
        const response = await fetch(
          `http://127.0.0.1:3000/api/admin/${route}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );

        console.log(`${route.toUpperCase()}: HTTP ${response.status}`);

        if (!response.ok) {
          const body = await response.text();
          console.log("  Response:", body.slice(0, 250));
        } else {
          const result = await response.json();

          if (route === "routers") {
            const routers = result.routers || [];
            console.log(`  PASS: ${routers.length} router(s) returned.`);

            for (const item of routers) {
              console.log(`  Name: ${item.name}`);
              console.log(`  ID: ${item.id}`);
              console.log(`  Status: ${item.status}`);
              console.log(`  Admin ID: ${item.admin_id}`);
            }
          } else {
            console.log("  PASS: API accepted authenticated request.");
          }
        }
      } catch (error) {
        console.log(`${route.toUpperCase()}: ERROR - ${error.message}`);
      }
    }
  } catch (error) {
    console.log("\nTest error:", error.message);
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
        console.log("\nLOGOUT:", logout.status);
      } catch {
        console.log("\nLOGOUT: Could not complete.");
      }
    }
  }
}

main();
