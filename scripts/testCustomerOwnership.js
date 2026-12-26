const readline = require("node:readline");
const { stdin, stdout } = require("node:process");

function ask(question) {
  return new Promise(resolve => {
    const rl = readline.createInterface({ input: stdin, output: stdout });
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  let token;
  const base = "http://127.0.0.1:3000/api/admin/customers";

  async function request(path, method = "GET", body) {
    const response = await fetch(`${base}${path}`, {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    return { response, result: await response.json() };
  }

  try {
    console.log("\nSTANLINK CUSTOMER OWNERSHIP TEST\n");

    const username = await ask("Owner username: ");
    const password = await ask("Owner password: ");

    const login = await fetch(
      "http://127.0.0.1:3000/api/admin/auth/login",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      }
    );

    const loginResult = await login.json();
    if (!login.ok || !loginResult.token) {
      throw new Error("Login unsuccessful.");
    }

    token = loginResult.token;
    console.log("PASS: Login.");

    const get = await request("/");
    if (!get.response.ok) throw new Error("GET failed.");
    console.log("PASS: GET customers.");

    const create = await request("/", "POST", {
      full_name: "STANLINK OWNERSHIP TEST",
      phone: "+255712345678"
    });

    if (!create.response.ok) {
      throw new Error("CREATE failed: " + JSON.stringify(create.result));
    }

    const customer = create.result.customer;
    console.log("PASS: CREATE customer.");
    console.log("Customer ID:", customer.id);
    console.log("Admin ID:", customer.admin_id);

    if (!customer.admin_id) throw new Error("Missing admin_id.");

    const update = await request(`/${customer.id}`, "PATCH", {
      full_name: "STANLINK OWNERSHIP TEST UPDATED"
    });

    if (!update.response.ok) throw new Error("UPDATE failed.");
    console.log("PASS: UPDATE customer.");

    const deactivate = await request(`/${customer.id}`, "DELETE");

    if (
      !deactivate.response.ok ||
      deactivate.result.customer.status !== "suspended"
    ) {
      throw new Error("DEACTIVATE failed.");
    }

    console.log("PASS: DEACTIVATE customer.");
    console.log("\nALL TESTS PASSED.");
    console.log("Test customer remains suspended in database.");

  } catch (error) {
    console.log("\nTEST FAILED:", error.message);
  } finally {
    if (token) {
      try {
        await fetch("http://127.0.0.1:3000/api/admin/auth/logout", {
          method: "POST",
          headers: { Authorization: `Bearer ${token}` }
        });
        console.log("Logout completed.");
      } catch {
        console.log("Logout could not complete.");
      }
    }
  }
}

main();
