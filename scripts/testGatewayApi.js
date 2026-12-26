require("dotenv").config();

const http = require("http");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function sendRequest(path, method, body, token) {
  return new Promise((resolve, reject) => {
    const headers = {
      Authorization: `Bearer ${token}`
    };

    const req = http.request({
      hostname: "127.0.0.1",
      port: 3000,
      path,
      method,
      headers
    }, res => {
      let response = "";

      res.on("data", chunk => response += chunk);

      res.on("end", () => {
        try {
          resolve({
            code: res.statusCode,
            data: JSON.parse(response)
          });
        } catch {
          reject(new Error("Invalid server response"));
        }
      });
    });

    req.on("error", reject);
    req.end();
  });
}

rl.question("Admin username: ", username => {
  rl.question("Admin password: ", password => {
    rl.close();

    const loginData = JSON.stringify({ username, password });

    const req = http.request({
      hostname: "127.0.0.1",
      port: 3000,
      path: "/api/admin/auth/login",
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(loginData)
      }
    }, res => {
      let response = "";

      res.on("data", chunk => response += chunk);

      res.on("end", async () => {
        try {
          const login = JSON.parse(response);

          console.log("LOGIN HTTP:", res.statusCode);

          if (!login.token) {
            console.log("Login failed:", login.error || "Unknown error");
            return;
          }

          console.log("Login successful:", login.admin.username);

          const result = await sendRequest(
            "/api/admin/gateways",
            "GET",
            null,
            login.token
          );

          console.log("GATEWAY HTTP:", result.code);
          console.log("API status:", result.data.status || "Failed");

          if (Array.isArray(result.data.gateways)) {
            console.log("Gateway count:", result.data.gateways.length);
            console.log("Gateway access: SUCCESS");
          } else {
            console.log("Gateway response:", result.data.error || "Unexpected response");
          }
        } catch (error) {
          console.log("Test error:", error.message);
        }
      });
    });

    req.on("error", error => console.log("Login error:", error.message));
    req.write(loginData);
    req.end();
  });
});
