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
  console.log("STAN WIFI - Create Owner Account");

  const username = await ask("Owner username: ");

  if (!username || username.length > 100) {
    throw new Error("Invalid username");
  }

  const existing = await supabase
    .from("admins")
    .select("id")
    .eq("role", "owner")
    .limit(1);

  if (existing.error) throw existing.error;

  if (existing.data.length > 0) {
    throw new Error("An owner account already exists");
  }

  const password = await askPassword("Owner password: ");

  if (password.length < 12 || password.length > 128) {
    throw new Error("Password must contain 12-128 characters");
  }

  const password_hash = await bcrypt.hash(password, 12);

  const { error } = await supabase
    .from("admins")
    .insert({
      username,
      password_hash,
      role: "owner",
      is_active: true
    });

  if (error) throw error;

  console.log("Owner account created successfully.");
}

main().catch(error => {
  console.error("Owner creation failed:", error.message);
  process.exitCode = 1;
});
