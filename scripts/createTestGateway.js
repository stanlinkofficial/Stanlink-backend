require("dotenv").config();

const http = require("http");
const readline = require("readline");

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

rl.question("Admin username: ", username => {
  rl.question("Admin password: ", async password => {
    rl.close();

    try {
      const login = await request(
        "/api/admin/auth/login",
        "POST",
        { username, password }
      );

      if (!login.data.token) {
        console.log("Login failed:", login.data.error || "Unknown error");
        return;
      }

      console.log("Login successful.");

      const result = await request(
        "/api/admin/gateways",
        "POST",
        {
          name: "STANLINK TEST GATEWAY",
          gateway_type: "fiber_gateway",
          vendor: "STANLINK",
          model: "TEST"
        },
        login.data.token
      );

      console.log("CREATE HTTP:", result.code);
      console.log("API status:", result.data.status || "Failed");

      if (result.data.gateway) {
        console.log("Gateway created successfully.");
        console.log("Gateway ID:", result.data.gateway.id);
        console.log("Gateway name:", result.data.gateway.name);
      } else {
        console.log("Error:", result.data.error || "Unknown error");
      }
    } catch (error) {
      console.log("Test error:", error.message);
    }
  });
});
