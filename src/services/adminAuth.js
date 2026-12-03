const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const { supabase } = require("../config/supabase");

const SESSION_DURATION_HOURS = 8;

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function loginAdmin(username, password) {
  const { data: admin, error } = await supabase
    .from("admins")
    .select("id, username, password_hash, role, is_active")
    .eq("username", username)
    .maybeSingle();

  if (error) throw new Error("Authentication service unavailable");

  if (!admin || !admin.is_active) {
    return null;
  }

  const passwordValid = await bcrypt.compare(
    password,
    admin.password_hash
  );

  if (!passwordValid) return null;

  const token = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(token);

  const expiresAt = new Date(
    Date.now() + SESSION_DURATION_HOURS * 60 * 60 * 1000
  ).toISOString();

  const { error: sessionError } = await supabase
    .from("admin_sessions")
    .insert({
      admin_id: admin.id,
      token_hash: tokenHash,
      expires_at: expiresAt
    });

  if (sessionError) {
    throw new Error("Could not create admin session");
  }

  return {
    token,
    expiresAt,
    admin: {
      id: admin.id,
      username: admin.username,
      role: admin.role
    }
  };
}

module.exports = {
  loginAdmin,
  hashToken
};
