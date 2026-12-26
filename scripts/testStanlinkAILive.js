require("dotenv").config();
const readline = require("node:readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

rl.question("Admin username: ", (username) => {
  const prompt = require("node:readline").createInterface({
    input: process.stdin,
    output: process.stdout
  });

  prompt.question("Admin password: ", async (password) => {
    prompt.close();
    rl.close();

    try {
      const login = await fetch("http://localhost:3000/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await login.json();

      if (!login.ok || !data.token) {
        console.log("LOGIN FAILED:", data.error || "Authentication failed");
        return;
      }

      const response = await fetch("http://localhost:3000/api/admin/ai/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${data.token}`
        },
        body: JSON.stringify({
          message: "Nionyeshe muhtasari wa database yangu"
        })
      });

      console.log("LOGIN: SUCCESS");
      console.log("AI HTTP STATUS:", response.status);
      console.log(JSON.stringify(await response.json(), null, 2));
    } catch (error) {
      console.log("TEST ERROR:", error.message);
    }
  });
});
