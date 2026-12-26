const express = require("express");
const { z } = require("zod");
const { supabase } = require("../config/supabase");
const { requireAdmin } = require("../middleware/requireAdmin");

const router = express.Router();

const packageFields = {
  name: z.string().trim().min(2).max(80),
  description: z.string().max(500).nullable().optional(),
  price_tzs: z.number().int().positive().max(1000000000),
  duration_minutes: z.number().int().positive().max(525600),
  speed_limit_mbps: z.number().positive().max(1000),
  is_active: z.boolean().optional()
};

const createSchema = z.object(packageFields).strict();

const updateSchema = z.object(packageFields)
  .partial()
  .strict()
  .refine(data => Object.keys(data).length > 0);

const packageColumns =
  "id, admin_id, name, description, price_tzs, duration_minutes, speed_limit_mbps, is_active, created_at, updated_at";

router.use(requireAdmin);

// GET packages belonging to logged-in admin
router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("packages")
      .select(packageColumns)
      .eq("admin_id", req.admin.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json({
      status: "success",
      packages: data
    });
  } catch (error) {
    next(error);
  }
});

// CREATE package for logged-in admin
router.post("/", async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid package information",
        details: parsed.error.issues
      });
    }

    const { data, error } = await supabase
      .from("packages")
      .insert({
        ...parsed.data,
        admin_id: req.admin.id
      })
      .select(packageColumns)
      .single();

    if (error) throw error;

    res.status(201).json({
      status: "success",
      package: data
    });
  } catch (error) {
    next(error);
  }
});

// UPDATE only packages belonging to logged-in admin
router.patch("/:id", async (req, res, next) => {
  try {
    const validId = z.string().uuid().safeParse(req.params.id);
    const parsed = updateSchema.safeParse(req.body);

    if (!validId.success) {
      return res.status(400).json({ error: "Invalid package ID" });
    }

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid package information",
        details: parsed.error.issues
      });
    }

    const { data, error } = await supabase
      .from("packages")
      .update(parsed.data)
      .eq("id", validId.data)
      .eq("admin_id", req.admin.id)
      .select(packageColumns)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ error: "Package not found" });
    }

    res.json({
      status: "success",
      package: data
    });
  } catch (error) {
    next(error);
  }
});

// DEACTIVATE only packages belonging to logged-in admin
router.delete("/:id", async (req, res, next) => {
  try {
    const validId = z.string().uuid().safeParse(req.params.id);

    if (!validId.success) {
      return res.status(400).json({ error: "Invalid package ID" });
    }

    const { data, error } = await supabase
      .from("packages")
      .update({ is_active: false })
      .eq("id", validId.data)
      .eq("admin_id", req.admin.id)
      .select(packageColumns)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ error: "Package not found" });
    }

    res.json({
      status: "success",
      message: "Package deactivated",
      package: data
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
