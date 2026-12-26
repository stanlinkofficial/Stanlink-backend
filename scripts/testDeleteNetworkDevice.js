require("dotenv").config();

const http = require("http");
const readline = require("readline");

const STANLEY_DEVICE_ID = "4807b663-f6cf-4005-abf0-249a8228fac9";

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

async function login(username, password) {
  const result = await request(
    "/api/admin/auth/login",
    "POST",
    { username, password },
    ""
  );

  const token = result.data.token || result.data.access_token;

  if (result.code !== 200 || !token) {
    throw new Error(`Login failed for ${username}`);
  }

  return token;
}

async function main() {
  let stanleyToken;
  let secondAdminToken;
  let temporaryDeviceId = null;
  let temporaryDeviceCreated = false;
  let failures = 0;

  try {
    console.log("STANLINK NETWORK DEVICE DELETE TEST");

    console.log("\nEnter Stanley owner credentials.");
    const ownerUsername = await ask("Owner username: ");
    const ownerPassword = await ask("Owner password: ");

    console.log("\nEnter second admin credentials.");
    const secondUsername = await ask("Second admin username: ");
    const secondPassword = await ask("Second admin password: ");

    stanleyToken = await login(ownerUsername, ownerPassword);
    console.log("\nOWNER LOGIN: PASS");

    secondAdminToken = await login(secondUsername, secondPassword);
    console.log("SECOND ADMIN LOGIN: PASS");

    // TEST 1: Another admin must not delete Stanley's device.
    const crossDelete = await request(
      `/api/admin/network-devices/${STANLEY_DEVICE_ID}`,
      "DELETE",
      null,
      secondAdminToken
    );

    console.log("\nCROSS-ADMIN DELETE HTTP:", crossDelete.code);

    if (crossDelete.code === 404) {
      console.log("CROSS-ADMIN DELETE: PASS");
    } else {
      failures++;
      console.log("CROSS-ADMIN DELETE: FAIL");
      console.log(crossDelete.data);
    }

    // TEST 2: Create a temporary device owned by Stanley.
    const create = await request(
      "/api/admin/network-devices",
      "POST",
      {
        name: "TEMPORARY DELETE API TEST",
        device_type: "access_point",
        status: "unknown",
        metadata: {
          temporary_test_record: true
        }
      },
      stanleyToken
    );

    console.log("\nTEMPORARY DEVICE CREATE HTTP:", create.code);

    if (create.code !== 201 || !create.data.device?.id) {
      throw new Error("Could not create temporary test device.");
    }

    temporaryDeviceId = create.data.device.id;
    temporaryDeviceCreated = true;

    console.log("TEMPORARY DEVICE CREATED:", temporaryDeviceId);

    // TEST 3: Stanley deletes his own temporary device.
    const deletion = await request(
      `/api/admin/network-devices/${temporaryDeviceId}`,
      "DELETE",
      null,
      stanleyToken
    );

    console.log("\nOWNER DELETE HTTP:", deletion.code);

    if (
      deletion.code === 200 &&
      deletion.data.status === "success"
    ) {
      console.log("OWNER DELETE: PASS");
      temporaryDeviceCreated = false;
    } else {
      failures++;
      console.log("OWNER DELETE: FAIL");
      console.log(deletion.data);
    }

    // TEST 4: Deleting the same device again must return 404.
    const repeatedDelete = await request(
      `/api/admin/network-devices/${temporaryDeviceId}`,
      "DELETE",
      null,
      stanleyToken
    );

    console.log("\nREPEATED DELETE HTTP:", repeatedDelete.code);

    if (repeatedDelete.code === 404) {
      console.log("REPEATED DELETE: PASS");
    } else {
      failures++;
      console.log("REPEATED DELETE: FAIL");
      console.log(repeatedDelete.data);
    }

    console.log("\nDELETE TEST SUMMARY");

    if (failures === 0) {
      console.log("ALL DELETE TESTS PASSED.");
    } else {
      console.log("FAILED TESTS:", failures);
    }

  } catch (error) {
    failures++;
    console.log("\nTEST ERROR:", error.message);

  } finally {
    // Safety cleanup if the temporary device was not deleted.
    if (temporaryDeviceCreated && temporaryDeviceId && stanleyToken) {
      console.log("\nAttempting cleanup of temporary test device.");

      const cleanup = await request(
        `/api/admin/network-devices/${temporaryDeviceId}`,
        "DELETE",
        null,
        stanleyToken
      );

      console.log("CLEANUP HTTP:", cleanup.code);
    }

    rl.close();
  }

  if (failures > 0) {
    process.exitCode = 1;
  }
}

main();
