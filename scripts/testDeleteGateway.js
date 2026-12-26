require("dotenv").config();

const http = require("http");
const readline = require("readline");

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
      hostname: "127.0.0.1",
      port: 3000,
      path,
      method,
      headers: { "Content-Type": "application/json" }
    };

    if (token) options.headers.Authorization = `Bearer ${token}`;
    if (payload) options.headers["Content-Length"] = Buffer.byteLength(payload);

    const req = http.request(options, res => {
      let response = "";
      res.on("data", chunk => response += chunk);
      res.on("end", () => {
        try {
          resolve({ code: res.statusCode, data: JSON.parse(response) });
        } catch {
          resolve({ code: res.statusCode, data: response });
        }
      });
    });

    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

async function login(username, password) {
  const result = await request(
    "/api/admin/auth/login",
    "POST",
    { username, password }
  );

  const token = result.data.token || result.data.access_token;

  if (!token) throw new Error(`Login failed for ${username}`);

  return token;
}

async function createGateway(token, name) {
  const result = await request(
    "/api/admin/gateways",
    "POST",
    { name, gateway_type: "fiber_gateway", vendor: "STANLINK", model: "DELETE TEST" },
    token
  );

  if (result.code !== 201 || !result.data.gateway) {
    throw new Error(`Gateway creation failed: ${JSON.stringify(result.data)}`);
  }

  return result.data.gateway.id;
}

async function main() {
  let ownerToken;
  let secondToken;
  let gatewayWithDevice;
  let emptyGateway;
  let temporaryDeviceId;

  let failures = 0;

  function check(name, passed, details) {
    console.log(`${name}: ${passed ? "PASS" : "FAIL"}${details ? " - " + details : ""}`);
    if (!passed) failures++;
  }

  try {
    const ownerUsername = await ask("Owner username: ");
    const ownerPassword = await ask("Owner password: ");
    const secondUsername = await ask("Second admin username: ");
    const secondPassword = await ask("Second admin password: ");

    ownerToken = await login(ownerUsername, ownerPassword);
    secondToken = await login(secondUsername, secondPassword);

    console.log("\nBOTH LOGINS: PASS");

    gatewayWithDevice = await createGateway(
      ownerToken,
      "TEMP DELETE TEST GATEWAY WITH DEVICE"
    );

    const device = await request(
      "/api/admin/network-devices",
      "POST",
      {
        gateway_id: gatewayWithDevice,
        name: "TEMP DELETE TEST DEVICE",
        device_type: "access_point",
        status: "unknown",
        metadata: { temporary_test: true }
      },
      ownerToken
    );

    if (device.code !== 201 || !device.data.device) {
      throw new Error(`Temporary device creation failed: ${JSON.stringify(device.data)}`);
    }

    temporaryDeviceId = device.data.device.id;

    const blockedDelete = await request(
      `/api/admin/gateways/${gatewayWithDevice}`,
      "DELETE",
      null,
      ownerToken
    );

    check(
      "DELETE GATEWAY WITH DEVICE",
      blockedDelete.code === 409,
      `HTTP ${blockedDelete.code}`
    );

    const crossDelete = await request(
      `/api/admin/gateways/${gatewayWithDevice}`,
      "DELETE",
      null,
      secondToken
    );

    check(
      "CROSS-ADMIN DELETE",
      crossDelete.code === 404,
      `HTTP ${crossDelete.code}`
    );

    // Remove only the temporary device created by this test
    const cleanupDevice = await request(
      `/api/admin/network-devices/${temporaryDeviceId}`,
      "DELETE",
      null,
      ownerToken
    );

    if (cleanupDevice.code !== 200) {
      throw new Error(`Temporary device cleanup failed: HTTP ${cleanupDevice.code}`);
    }

    const afterDeviceRemoval = await request(
      `/api/admin/gateways/${gatewayWithDevice}`,
      "DELETE",
      null,
      ownerToken
    );

    check(
      "OWNER DELETE AFTER DEVICE REMOVAL",
      afterDeviceRemoval.code === 200,
      `HTTP ${afterDeviceRemoval.code}`
    );

    emptyGateway = await createGateway(
      ownerToken,
      "TEMP EMPTY DELETE TEST GATEWAY"
    );

    const ownerDelete = await request(
      `/api/admin/gateways/${emptyGateway}`,
      "DELETE",
      null,
      ownerToken
    );

    check(
      "OWNER DELETE EMPTY GATEWAY",
      ownerDelete.code === 200,
      `HTTP ${ownerDelete.code}`
    );

    const repeatedDelete = await request(
      `/api/admin/gateways/${emptyGateway}`,
      "DELETE",
      null,
      ownerToken
    );

    check(
      "REPEATED DELETE",
      repeatedDelete.code === 404,
      `HTTP ${repeatedDelete.code}`
    );

  } catch (error) {
    console.log("\nTEST ERROR:", error.message);
    failures++;
  } finally {
    // Best-effort cleanup of temporary records only
    if (ownerToken && temporaryDeviceId) {
      await request(
        `/api/admin/network-devices/${temporaryDeviceId}`,
        "DELETE",
        null,
        ownerToken
      ).catch(() => {});
    }

    if (ownerToken && gatewayWithDevice) {
      await request(
        `/api/admin/gateways/${gatewayWithDevice}`,
        "DELETE",
        null,
        ownerToken
      ).catch(() => {});
    }

    if (ownerToken && emptyGateway) {
      await request(
        `/api/admin/gateways/${emptyGateway}`,
        "DELETE",
        null,
        ownerToken
      ).catch(() => {});
    }

    rl.close();

    console.log("\nDELETE GATEWAY TEST SUMMARY");
    console.log(failures === 0 ? "ALL TESTS PASSED." : `${failures} TEST(S) FAILED.`);
  }
}

main();
