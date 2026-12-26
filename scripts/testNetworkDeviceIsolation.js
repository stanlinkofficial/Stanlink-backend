require("dotenv").config();

const http = require("http");
const readline = require("readline");

const DEVICE_ID = "4807b663-f6cf-4005-abf0-249a8228fac9";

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
      options.headers["Content-Length"] = Buffer.byteLength(payload);
    }

    const req = http.request(options, res => {
      let data = "";

      res.on("data", chunk => data += chunk);
      res.on("end", () => {
        try {
          resolve({ code: res.statusCode, data: JSON.parse(data) });
        } catch {
          resolve({ code: res.statusCode, data });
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

    const token = login.data.token || login.data.access_token;

    if (!token) {
      console.log("Login failed. Check credentials.");
      return;
    }

    console.log("Second admin login successful.");

    const get = await request(
      `/api/admin/network-devices/${DEVICE_ID}`,
      "GET",
      null,
      token
    );

    console.log("\nCROSS-ADMIN GET HTTP:", get.code);

    if (get.code === 404) {
      console.log("GET ISOLATION: PASS");
    } else {
      console.log("GET ISOLATION: CHECK REQUIRED");
      console.log(get.data);
    }

    const update = await request(
      `/api/admin/network-devices/${DEVICE_ID}`,
      "PATCH",
      { name: "UNAUTHORIZED UPDATE TEST" },
      token
    );

    console.log("\nCROSS-ADMIN UPDATE HTTP:", update.code);

    if (update.code === 404) {
      console.log("UPDATE ISOLATION: PASS");
    } else {
      console.log("UPDATE ISOLATION: CHECK REQUIRED");
      console.log(update.data);
    }
  } catch (error) {
    console.log("TEST ERROR:", error.message);
  } finally {
    rl.close();
  }
}

main();
