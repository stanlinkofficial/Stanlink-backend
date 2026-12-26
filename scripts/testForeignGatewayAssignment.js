require("dotenv").config();

const http = require("http");
const readline = require("readline");

const FOREIGN_GATEWAY_ID =
  "010431f5-8bcf-4994-b843-6507418e34dd";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(q) {
  return new Promise(resolve => rl.question(q, resolve));
}

function request(path, method, body, token) {
  return new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;

    const options = {
      hostname: "localhost",
      port: 3000,
      path,
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      }
    };

    if (payload) {
      options.headers["Content-Length"] =
        Buffer.byteLength(payload);
    }

    const req = http.request(options, res => {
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

    if (payload) req.write(payload);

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

    const token =
      login.data.token || login.data.access_token;

    if (!token) {
      console.log("Login failed.");
      return;
    }

    console.log("Second admin login successful.");

    const result = await request(
      "/api/admin/network-devices",
      "POST",
      {
        gateway_id: FOREIGN_GATEWAY_ID,
        name: "UNAUTHORIZED FOREIGN GATEWAY TEST",
        device_type: "access_point",
        status: "unknown",
        metadata: {
          test_record: true
        }
      },
      token
    );

    console.log("\nCREATE HTTP:", result.code);

    if (result.code === 400) {
      console.log("FOREIGN GATEWAY PROTECTION: PASS");
      console.log("API correctly rejected the foreign gateway.");
    } else {
      console.log("FOREIGN GATEWAY PROTECTION: CHECK REQUIRED");
      console.log(JSON.stringify(result.data, null, 2));
    }

  } catch (error) {
    console.log("TEST ERROR:", error.message);
  } finally {
    rl.close();
  }
}

main();
