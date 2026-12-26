function createRequireAdmin({ supabase, hashToken }) {
  return async function requireAdmin(req, res, next) {
    try {
      const authorization = req.headers.authorization || "";
      const match = authorization.match(/^Bearer ([a-f0-9]{64})$/);

      if (!match) {
        return res.status(401).json({ error: "Authentication required" });
      }

      const tokenHash = hashToken(match[1]);

      const { data: session, error } = await supabase
        .from("admin_sessions")
        .select("id, admin_id, expires_at, revoked_at")
        .eq("token_hash", tokenHash)
        .maybeSingle();

      if (error) throw new Error("Session verification unavailable");

      if (
        !session ||
        session.revoked_at ||
        new Date(session.expires_at).getTime() <= Date.now()
      ) {
        return res.status(401).json({ error: "Invalid or expired session" });
      }

      const { data: admin, error: adminError } = await supabase
        .from("admins")
        .select("id, username, role, is_active")
        .eq("id", session.admin_id)
        .maybeSingle();

      if (adminError) throw new Error("Admin verification unavailable");

      if (!admin || !admin.is_active) {
        return res.status(401).json({ error: "Admin account unavailable" });
      }

      const { error: updateError } = await supabase
        .from("admin_sessions")
        .update({ last_seen_at: new Date().toISOString() })
        .eq("id", session.id);

      if (updateError) throw new Error("Session update unavailable");

      req.admin = {
        id: admin.id,
        username: admin.username,
        role: admin.role
      };

      req.adminSession = session;

      next();
    } catch (error) {
      next(error);
    }
  };
}

module.exports = { createRequireAdmin };
