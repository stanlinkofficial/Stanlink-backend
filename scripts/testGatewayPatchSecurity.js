require("dotenv").config();

const http = require("http");
const readline = require("readline");

const GATEWAY_ID = "010431f5-8bcf-4994-b843-6507418e34dd";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function request(path, method, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : "";

    const req = http.request({
      hostname: "127.0.0.1",
      port: 3000,
      path,
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data)
      }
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
    if (data) req.write(data);
    req.end();
  });
}

rl.question("Test admin username: ", username => {
  rl.question("Test admin password: ", async password => {
    rl.close();

    try {
      const login = await request(
        "/api/admin/auth/login",
        "POST",
        { username, password }
      );

      if (!login.data.token) {
        console.log("Login failed.");
        return;
      }

      console.log("Login successful:", login.data.admin.username);

      const result = await request(
        `/api/admin/gateways/${GATEWAY_ID}`,
        "PATCH",
        { name: "UNAUTHORIZED CHANGE TEST" },
        login.data.token
      );

      console.log("PATCH HTTP:", result.code);

      if (result.code === 404) {
        console.log("SECURITY TEST: PASS");
        console.log("Other admin cannot update this gateway.");
      } else if (result.data.gateway) {
        console.log("SECURITY TEST: FAIL");
        console.log("Gateway was updated unexpectedly.");
      } else {
        console.log("Unexpected response:", result.data.error || "Unknown");
      }
    } catch (error) {
      console.log("Test error:", error.message);
    }
  });
});
