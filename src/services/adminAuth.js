const crypto = require("node:crypto");
const bcrypt = require("bcryptjs");
const { supabase } = require("../config/supabase");

const SESSION_DURATION_HOURS = 8;
const MAX_FAILED_ATTEMPTS = 3;

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

async function loginAdmin(username, password) {
  const { data: admin, error } = await supabase
    .from("admins")
    .select("id, username, password_hash, role, is_active, failed_login_attempts, locked_until")
    .eq("username", username)
    .maybeSingle();

  if (error) throw new Error("Authentication service unavailable");

  if (!admin || !admin.is_active) return null;

  if (admin.locked_until) {
    const lockTime = new Date(admin.locked_until).getTime();

    if (lockTime > Date.now()) {
      return {
        locked: true,
        lockUntil: admin.locked_until
      };
    }
  }

  const passwordValid = await bcrypt.compare(
    password,
    admin.password_hash
  );

  if (!passwordValid) {
    const { data, error: attemptError } = await supabase.rpc(
      "record_admin_failed_login",
      { p_admin_id: admin.id }
    );

    if (attemptError) {
      throw new Error("Could not record failed login");
    }

    const attempt = Array.isArray(data) ? data[0] : data;

    if (attempt && attempt.attempts >= MAX_FAILED_ATTEMPTS) {
      return {
        locked: true,
        lockUntil: attempt.lock_until
      };
    }

    return null;
  }

  const { error: resetError } = await supabase.rpc(
    "reset_admin_failed_login",
    { p_admin_id: admin.id }
  );

  if (resetError) {
    throw new Error("Could not reset login attempts");
  }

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
