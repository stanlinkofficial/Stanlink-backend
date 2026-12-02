const router = require("express").Router();
const { supabase } = require("../config/supabase");

router.get("/", async (_req, res, next) => {
  try {
    // A minimal connectivity check. Does not expose table contents.
    const { error } = await supabase.from("packages").select("id", { count: "exact", head: true });
    if (error) {
      return res.status(503).json({
        status: "degraded",
        api: "ok",
        database: "unavailable"
      });
    }
    return res.json({
      status: "ok",
      api: "ok",
      database: "connected"
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
