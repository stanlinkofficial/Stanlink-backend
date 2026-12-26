require("dotenv").config();

const http = require("http");
const readline = require("readline");

const DEVICE_ID = "4807b663-f6cf-4005-abf0-249a8228fac9";

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

function ask(question) {
  return new Promise(resolve => rl.question(question, resolve));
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
    const username = await ask("Admin username: ");
    const password = await ask("Admin password: ");

    const login = await request(
      "/api/admin/auth/login",
      "POST",
      { username, password },
      ""
    );

    const token = login.data.token || login.data.access_token;

    console.log("\nLOGIN HTTP:", login.code);

    if (!token) {
      console.log("Login failed.");
      return;
    }

    console.log("Login successful.");

    const get = await request(
      `/api/admin/network-devices/${DEVICE_ID}`,
      "GET",
      null,
      token
    );

    console.log("\nGET DEVICE HTTP:", get.code);

    if (get.code === 200) {
      console.log("GET DEVICE: PASS");
      console.log("Device:", get.data.device?.name);
    } else {
      console.log("GET DEVICE: FAILED");
      console.log(get.data);
      return;
    }

    const update = await request(
      `/api/admin/network-devices/${DEVICE_ID}`,
      "PATCH",
      {
        name: "STANLINK TEST ACCESS POINT UPDATED",
        status: "online"
      },
      token
    );

    console.log("\nUPDATE DEVICE HTTP:", update.code);

    if (update.code === 200) {
      console.log("UPDATE DEVICE: PASS");
      console.log("Updated name:", update.data.device?.name);
      console.log("Updated status:", update.data.device?.status);
    } else {
      console.log("UPDATE DEVICE: FAILED");
      console.log(update.data);
    }
  } catch (error) {
    console.log("TEST ERROR:", error.message);
  } finally {
    rl.close();
  }
}

main();
