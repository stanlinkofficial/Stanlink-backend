require("dotenv").config();

const bcrypt = require("bcryptjs");
const readline = require("node:readline");
const { supabase } = require("../src/config/supabase");

function ask(question) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise(resolve => {
    rl.question(question, answer => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

function askPassword(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      return reject(new Error("Interactive terminal required"));
    }

    process.stdout.write(question);
    let password = "";

    process.stdin.setRawMode(true);
    process.stdin.resume();

    function cleanup() {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdin.removeListener("data", onData);
      process.stdout.write("\n");
    }

    function onData(key) {
      if (key[0] === 3) {
        cleanup();
        reject(new Error("Cancelled"));
        return;
      }

      if (key[0] === 13 || key[0] === 10) {
        cleanup();
        resolve(password);
        return;
      }

      if (key[0] === 127 || key[0] === 8) {
        password = password.slice(0, -1);
        return;
      }

      if (key.length === 1 && key[0] >= 32) {
        password += key.toString();
      }
    }

    process.stdin.on("data", onData);
  });
}

async function main() {
  console.log("===== STANLINK TEST ADMIN CREATION =====");

  const username = await ask(
    "Test username (must start with test_): "
  );

  if (!/^test_[a-zA-Z0-9_.-]{3,90}$/.test(username)) {
    throw new Error("Username must start with test_ and use valid characters");
  }

  let password = await askPassword("Test admin password (hidden): ");
  const confirmation = await askPassword("Confirm password (hidden): ");

  if (password !== confirmation) {
    password = "";
    throw new Error("Passwords do not match");
  }

  if (password.length < 12 || password.length > 128) {
    password = "";
    throw new Error("Password must contain 12-128 characters");
  }

  const password_hash = await bcrypt.hash(password, 12);
  password = "";

  let adminId = null;

  try {
    const { data: admin, error: adminError } = await supabase
      .from("admins")
      .insert({
        username,
        password_hash,
        role: "admin",
        is_active: true,
        billing_suspended: false
      })
      .select("id, username")
      .single();

    if (adminError) throw adminError;

    adminId = admin.id;

    const dueAt = new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000
    ).toISOString();

    const { error: billingError } = await supabase
      .from("admin_billing")
      .insert({
        admin_id: adminId,
        joining_fee_tzs: 15000,
        joining_fee_due_at: dueAt,
        current_monthly_fee_tzs: 0,
        outstanding_balance_tzs: 0,
        billing_suspended: false
      });

    if (billingError) throw billingError;

    console.log("");
    console.log("SUCCESS: Test Admin created.");
    console.log("Username:", admin.username);
    console.log("Admin ID:", admin.id);
    console.log("Joining fee: TZS 15,000");
    console.log("Joining fee due:", dueAt);
    console.log("Billing record: created");
  } catch (error) {
    if (adminId) {
      const { error: cleanupError } = await supabase
        .from("admins")
        .delete()
        .eq("id", adminId)
        .eq("role", "admin");

      if (cleanupError) {
        console.error("WARNING: Test admin cleanup failed.");
        console.error(cleanupError.message);
      }
    }

    throw error;
  }
}

main().catch(error => {
  console.error("Test Admin creation failed:", error.message);
  process.exitCode = 1;
});
