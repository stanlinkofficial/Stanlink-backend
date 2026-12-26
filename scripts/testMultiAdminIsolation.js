require("dotenv").config();

const readline = require("node:readline");
const { stdin, stdout } = require("node:process");
const { supabase } = require("../src/config/supabase");

const BASE = "http://127.0.0.1:3000/api/admin";
const ADMIN_B_USERNAME = "test_admin_Stanley";

function ask(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: stdin, output: stdout });
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askHidden(question) {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || !stdin.setRawMode) {
      return reject(new Error("Run directly inside Termux."));
    }

    stdout.write(question);
    let value = "";

    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding("utf8");

    function cleanup() {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
      stdout.write("\n");
    }

    function onData(key) {
      if (key === "\u0003") {
        cleanup();
        reject(new Error("Cancelled."));
      } else if (key === "\r" || key === "\n") {
        cleanup();
        resolve(value);
      } else if (key === "\u007f" || key === "\b") {
        value = value.slice(0, -1);
      } else if (key >= " " && key <= "~") {
        value += key;
      }
    }

    stdin.on("data", onData);
  });
}

function check(condition, message) {
  if (!condition) throw new Error(message);
  console.log("PASS:", message);
}

async function api(token, route, method = "GET", body) {
  const response = await fetch(`${BASE}/${route}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json"
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });

  const text = await response.text();
  let data = {};

  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text };
  }

  return { status: response.status, data };
}

async function login(username, password) {
  const response = await fetch(`${BASE}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password })
  });

  const data = await response.json();

  if (!response.ok || !data.token) {
    throw new Error(`Login failed for ${username}: ${data.error || response.status}`);
  }

  return data.token;
}

async function logout(token) {
  if (!token) return;

  try {
    await api(token, "auth/logout", "POST");
  } catch {
    console.log("WARNING: Logout request failed.");
  }
}

async function removeOwned(table, id, adminId) {
  if (!id || !adminId) return;

  const { error } = await supabase
    .from(table)
    .delete()
    .eq("id", id)
    .eq("admin_id", adminId);

  if (error) {
    console.log(`CLEANUP WARNING (${table}):`, error.message);
  } else {
    console.log(`Cleanup: ${table} test record removed.`);
  }
}

async function main() {
  const tokens = {};
  const records = {
    A: { customers: [], packages: [], routers: [], vouchers: [] },
    B: { customers: [], packages: [], routers: [], vouchers: [] }
  };

  let adminAId;
  let adminBId;

  try {
    console.log("\n===== STANLINK MULTI-ADMIN ISOLATION TEST =====\n");

    const ownerUsername = await ask("Owner username: ");
    const ownerPassword = await askHidden("Owner password (hidden): ");
    const adminBPassword = await askHidden(
      `${ADMIN_B_USERNAME} password (hidden): `
    );

    tokens.A = await login(ownerUsername, ownerPassword);
    console.log("PASS: Owner login.");

    tokens.B = await login(ADMIN_B_USERNAME, adminBPassword);
    console.log("PASS: Test Admin B login.");

    const meA = await fetch(`${BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${tokens.A}` }
    });
    const meB = await fetch(`${BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${tokens.B}` }
    });

    const dataA = await meA.json();
    const dataB = await meB.json();

    adminAId = dataA.admin?.id || dataA.user?.id;
    adminBId = dataB.admin?.id || dataB.user?.id;

    if (!adminAId || !adminBId) {
      throw new Error("Could not identify both admin IDs from /auth/me.");
    }

    check(adminAId !== adminBId, "Admin A and Admin B have different IDs.");

    const suffix = `${Date.now()}_${Math.floor(Math.random() * 100000)}`;

    // Create one package per admin.
    for (const key of ["A", "B"]) {
      const result = await api(tokens[key], "packages", "POST", {
        name: `ISOLATION_${key}_${suffix}`,
        description: "Temporary automated isolation test",
        price_tzs: 500,
        duration_minutes: 60,
        speed_limit_mbps: 2
      });

      check(result.status === 201 && result.data.package?.id,
        `Admin ${key} creates own package.`);

      records[key].packages.push(result.data.package);
    }

    // Create one customer per admin using a unique test phone.
    const phone = `+255712${String(Date.now()).slice(-6)}`;

    for (const key of ["A", "B"]) {
      const result = await api(tokens[key], "customers", "POST", {
        full_name: `ISOLATION TEST ${key} ${suffix}`,
        phone: key === "A" ? phone : `+255713${String(Date.now()).slice(-6)}`
      });

      check(result.status === 201 && result.data.customer?.id,
        `Admin ${key} creates own customer.`);

      records[key].customers.push(result.data.customer);
    }

    // Create one documentation-only router record per admin.
    for (const key of ["A", "B"]) {
      const result = await api(tokens[key], "routers", "POST", {
        name: `ISOLATION_TEST_${key}_${suffix}`,
        ip_address: key === "A" ? "192.0.2.10" : "192.0.2.11",
        api_port: 8728,
        api_username: "test_only"
      });

      check(result.status === 201 && result.data.router?.id,
        `Admin ${key} creates own router record.`);

      records[key].routers.push(result.data.router);
    }

    // Create a voucher for each admin using that admin's package.
    for (const key of ["A", "B"]) {
      const result = await api(tokens[key], "vouchers", "POST", {
        package_id: records[key].packages[0].id,
        quantity: 1,
        batch_name: `ISOLATION_${key}_${suffix}`
      });

      check(result.status === 201 && result.data.vouchers?.[0]?.id,
        `Admin ${key} creates own voucher.`);

      records[key].vouchers.push(result.data.vouchers[0]);
    }

    const resources = [
      {
        name: "customers",
        listKey: "customers",
        patch: { full_name: "CROSS ADMIN UPDATE TEST" }
      },
      {
        name: "packages",
        listKey: "packages",
        patch: { description: "CROSS ADMIN UPDATE TEST" }
      },
      {
        name: "routers",
        listKey: "routers",
        patch: { name: "CROSS ADMIN UPDATE TEST" }
      },
      {
        name: "vouchers",
        listKey: "vouchers",
        patch: { batch_name: "CROSS ADMIN UPDATE TEST" }
      }
    ];

    // Verify GET isolation, and test cross-admin PATCH and DELETE.
    for (const resource of resources) {
      for (const key of ["A", "B"]) {
        const other = key === "A" ? "B" : "A";
        const ownId = records[key][resource.listKey][0].id;
        const otherId = records[other][resource.listKey][0].id;

        const list = await api(tokens[key], resource.name);
        check(
          list.status === 200 &&
          Array.isArray(list.data[resource.listKey]) &&
          list.data[resource.listKey].some(item => item.id === ownId) &&
          !list.data[resource.listKey].some(item => item.id === otherId),
          `Admin ${key} GET ${resource.name}: sees own record only.`
        );

        const update = await api(
          tokens[key],
          `${resource.name}/${otherId}`,
          "PATCH",
          resource.patch
        );

        check(
          update.status === 404,
          `Admin ${key} cannot PATCH Admin ${other}'s ${resource.name}.`
        );

        const remove = await api(
          tokens[key],
          `${resource.name}/${otherId}`,
          "DELETE"
        );

        check(
          remove.status === 404,
          `Admin ${key} cannot DELETE Admin ${other}'s ${resource.name}.`
        );
      }
    }

    console.log("\nALL MULTI-ADMIN ISOLATION TESTS PASSED.");
  } catch (error) {
    console.log("\nTEST FAILED:", error.message);
    process.exitCode = 1;
  } finally {
    console.log("\n===== CLEANUP: TEST RECORDS ONLY =====");

    // Delete vouchers before their packages because of the foreign key.
    for (const key of ["A", "B"]) {
      for (const item of records[key].vouchers) {
        await removeOwned("vouchers", item.id, key === "A" ? adminAId : adminBId);
      }
    }

    for (const key of ["A", "B"]) {
      for (const item of records[key].packages) {
        await removeOwned("packages", item.id, key === "A" ? adminAId : adminBId);
      }

      for (const item of records[key].routers) {
        await removeOwned("routers", item.id, key === "A" ? adminAId : adminBId);
      }

      for (const item of records[key].customers) {
        await removeOwned("customers", item.id, key === "A" ? adminAId : adminBId);
      }
    }

    await logout(tokens.A);
    await logout(tokens.B);

    console.log("Test sessions logged out.");
    console.log("Admin A and Admin B were not deleted.");
  }
}

main().catch(error => {
  console.error("FATAL TEST ERROR:", error.message);
  process.exitCode = 1;
});
