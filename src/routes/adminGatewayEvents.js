const express = require("express");
const { supabase } = require("../config/supabase");
const { requireAdmin } = require("../middleware/requireAdmin");

const router = express.Router();

router.use(requireAdmin);

const ALLOWED_SEVERITIES = [
  "info",
  "warning",
  "error",
  "critical"
];

router.get("/", async (req, res, next) => {
  try {
    const {
      gateway_id,
      severity,
      event_type,
      page = "1",
      limit = "20"
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(limitNumber) ||
      limitNumber < 1 ||
      limitNumber > 100
    ) {
      return res.status(400).json({
        error: "Invalid pagination values"
      });
    }

    if (
      severity &&
      !ALLOWED_SEVERITIES.includes(severity)
    ) {
      return res.status(400).json({
        error: "Invalid severity"
      });
    }

    let query = supabase
      .from("gateway_events")
      .select("*", { count: "exact" })
      .eq("admin_id", req.admin.id);

    if (gateway_id) {
      query = query.eq("gateway_id", gateway_id);
    }

    if (severity) {
      query = query.eq("severity", severity);
    }

    if (event_type) {
      query = query.eq("event_type", event_type);
    }

    const from = (pageNumber - 1) * limitNumber;
    const to = from + limitNumber - 1;

    const { data, error, count } = await query
      .order("created_at", { ascending: false })
      .range(from, to);

    if (error) throw error;

    res.json({
      status: "success",
      events: data,
      pagination: {
        page: pageNumber,
        limit: limitNumber,
        total: count,
        total_pages: Math.ceil(count / limitNumber)
      }
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("gateway_events")
      .select("*")
      .eq("id", req.params.id)
      .eq("admin_id", req.admin.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Gateway event not found"
      });
    }

    res.json({
      status: "success",
      event: data
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
