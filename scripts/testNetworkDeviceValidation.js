require("dotenv").config();

const http = require("http");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(q) {
  return new Promise(resolve => rl.question(q, resolve));
}

function request(path, method, body, token) {
  return new Promise((resolve, reject) => {
    const payload = JSON.stringify(body);

    const req = http.request({
      hostname: "localhost",
      port: 3000,
      path,
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(payload)
      }
    }, res => {
      let data = "";

      res.on("data", chunk => data += chunk);
      res.on("end", () => {
        try {
          resolve({
            code: res.statusCode,
            data: JSON.parse(data)
          });
        } catch {
          resolve({
            code: res.statusCode,
            data
          });
        }
      });
    });

    req.on("error", reject);
    req.write(payload);
    req.end();
  });
}

async function main() {
  try {
    const username = await ask("Second admin username: ");
    const password = await ask("Second admin password: ");

    const login = await request(
      "/api/admin/auth/login",
      "POST",
      { username, password },
      ""
    );

    console.log("\nLOGIN HTTP:", login.code);

    const token = login.data.token || login.data.access_token;

    if (!token) {
      console.log("Login failed.");
      return;
    }

    console.log("Login successful.");

    const tests = [
      {
        name: "Missing device name",
        body: {
          device_type: "access_point"
        }
      },
      {
        name: "Invalid device type",
        body: {
          name: "INVALID TYPE TEST",
          device_type: "invalid_device"
        }
      },
      {
        name: "Invalid device status",
        body: {
          name: "INVALID STATUS TEST",
          device_type: "access_point",
          status: "invalid_status"
        }
      }
    ];

    let passed = 0;

    for (const test of tests) {
      const result = await request(
        "/api/admin/network-devices",
        "POST",
        test.body,
        token
      );

      const success = result.code === 400;

      if (success) passed++;

      console.log(`\n${test.name}:`);
      console.log("HTTP:", result.code);
      console.log("Result:", success ? "PASS" : "CHECK REQUIRED");

      if (!success) {
        console.log(JSON.stringify(result.data, null, 2));
      }
    }

    console.log("\nVALIDATION SUMMARY:", passed + "/3 PASSED");

  } catch (error) {
    console.log("TEST ERROR:", error.message);
  } finally {
    rl.close();
  }
}

main();
