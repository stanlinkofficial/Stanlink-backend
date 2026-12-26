require("dotenv").config();

const http = require("http");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function request(path, method, body, token) {
  return new Promise((resolve, reject) => {
    const data = body ? JSON.stringify(body) : null;

    const headers = {
      Authorization: `Bearer ${token}`
    };

    if (data) {
      headers["Content-Type"] = "application/json";
      headers["Content-Length"] = Buffer.byteLength(data);
    }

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

    if (data) req.write(data);
    req.end();
  });
}

async function main() {
  const username = await new Promise(resolve =>
    rl.question("Admin username: ", resolve)
  );

  const password = await new Promise(resolve =>
    rl.question("Admin password: ", resolve)
  );

  rl.close();

  const loginData = JSON.stringify({ username, password });

  const login = await new Promise((resolve, reject) => {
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

      res.on("end", () => {
        try {
          resolve({
            code: res.statusCode,
            data: JSON.parse(response)
          });
        } catch {
          reject(new Error("Invalid login response"));
        }
      });
    });

    req.on("error", reject);
    req.write(loginData);
    req.end();
  });

  console.log("\nLOGIN HTTP:", login.code);

  if (!login.data.token) {
    console.log("Login failed:", login.data.error || "Unknown error");
    return;
  }

  console.log("Login successful:", login.data.admin.username);

  const result = await request(
    "/api/admin/network-devices",
    "GET",
    null,
    login.data.token
  );

  console.log("\nNETWORK DEVICES HTTP:", result.code);

  if (result.code === 200 && Array.isArray(result.data.devices)) {
    console.log("API status: SUCCESS");
    console.log("Device count:", result.data.devices.length);
    console.log("Network-device route: WORKING");
  } else {
    console.log("API status: FAILED");
    console.log("Response:", result.data);
  }
}

main().catch(error => {
  console.error("TEST ERROR:", error.message);
  rl.close();
});
