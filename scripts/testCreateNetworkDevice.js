require("dotenv").config();

const http = require("http");
const readline = require("readline");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise(resolve => {
    rl.question(question, resolve);
  });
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
        "Content-Type": "application/json"
      }
    };

    if (token) {
      options.headers.Authorization = `Bearer ${token}`;
    }

    if (payload) {
      options.headers["Content-Length"] = Buffer.byteLength(payload);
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
    const username = await ask("Admin username: ");
    const password = await ask("Admin password: ");

    const login = await request(
      "/api/admin/auth/login",
      "POST",
      { username, password }
    );

    console.log("\nLOGIN HTTP:", login.code);

    const token =
      login.data.token ||
      login.data.access_token;

    if (!token) {
      console.log("Login failed:", login.data);
      return;
    }

    console.log("Login successful.");

    const device = await request(
      "/api/admin/network-devices",
      "POST",
      {
        gateway_id: "010431f5-8bcf-4994-b843-6507418e34dd",
        name: "STANLINK TEST ACCESS POINT",
        device_type: "access_point",
        vendor: "STANLINK",
        model: "TEST MODEL",
        status: "unknown",
        metadata: {
          test_record: true
        }
      },
      token
    );

    console.log("\nCREATE DEVICE HTTP:", device.code);

    if (
      device.code === 201 &&
      device.data.device
    ) {
      console.log("API status: SUCCESS");
      console.log("Device name:", device.data.device.name);
      console.log("Device ID:", device.data.device.id);
      console.log("Gateway ID:", device.data.device.gateway_id);
      console.log("Network-device creation: WORKING");
    } else {
      console.log("API status: FAILED");
      console.log(JSON.stringify(device.data, null, 2));
    }
  } catch (error) {
    console.log("TEST ERROR:", error.message);
  } finally {
    rl.close();
  }
}

main();
