const router = require("express").Router();
const { z } = require("zod");
const { loginAdmin, hashToken } = require("../services/adminAuth");
const { supabase } = require("../config/supabase");
const { requireAdmin } = require("../middleware/requireAdmin");

const loginSchema = z.object({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(128)
});

router.post("/login", async (req, res, next) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({ error: "Invalid login details" });
    }

    const result = await loginAdmin(
      parsed.data.username,
      parsed.data.password
    );

    if (!result) {
      return res.status(401).json({
        error: "Invalid username or password"
      });
    }

    res.setHeader("Cache-Control", "no-store");

    return res.json({
      status: "success",
      message: "Admin login successful",
      token: result.token,
      expiresAt: result.expiresAt,
      admin: result.admin
    });
  } catch (error) {
    next(error);
  }
});

router.get("/me", requireAdmin, (req, res) => {
  res.setHeader("Cache-Control", "no-store");

  res.json({
    status: "success",
    admin: req.admin
  });
});

router.post("/logout", requireAdmin, async (req, res, next) => {
  try {
    const { error } = await supabase
      .from("admin_sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", req.adminSession.id);

    if (error) throw new Error("Could not end admin session");

    res.setHeader("Cache-Control", "no-store");

    res.json({
      status: "success",
      message: "Admin logged out successfully"
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
