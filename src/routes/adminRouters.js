const express = require("express");
const { z } = require("zod");
const { supabase } = require("../config/supabase");
const { requireAdmin } = require("../middleware/requireAdmin");

const router = express.Router();

const routerFields = {
  name: z.string().trim().min(2).max(100),
  ip_address: z.string().trim().refine(
    value => require("node:net").isIP(value) !== 0,
    "Invalid IP address"
  ),
  api_port: z.number().int().min(1).max(65535),
  api_username: z.string().trim().min(1).max(100)
};

const createSchema = z.object(routerFields).strict();

const updateSchema = z.object({
  ...routerFields,
  status: z.enum(["unknown", "online", "offline", "disabled"]).optional()
}).partial().strict().refine(
  data => Object.keys(data).length > 0
);

const routerColumns =
  "id, admin_id, name, ip_address, api_port, api_username, status, last_seen_at, created_at, updated_at";

router.use(requireAdmin);

router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("routers")
      .select(routerColumns)
      .eq("admin_id", req.admin.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json({ status: "success", routers: data });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid router information",
        details: parsed.error.issues
      });
    }

    const { data, error } = await supabase
      .from("routers")
      .insert({
        ...parsed.data,
        admin_id: req.admin.id
      })
      .select(routerColumns)
      .single();

    if (error) throw error;

    res.status(201).json({ status: "success", router: data });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const validId = z.string().uuid().safeParse(req.params.id);
    const parsed = updateSchema.safeParse(req.body);

    if (!validId.success) {
      return res.status(400).json({ error: "Invalid router ID" });
    }

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid router information",
        details: parsed.error.issues
      });
    }

    const { data, error } = await supabase
      .from("routers")
      .update(parsed.data)
      .eq("id", validId.data)
      .eq("admin_id", req.admin.id)
      .select(routerColumns)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ error: "Router not found" });
    }

    res.json({ status: "success", router: data });
  } catch (error) {
    next(error);
  }
});

router.delete("/:id", async (req, res, next) => {
  try {
    const validId = z.string().uuid().safeParse(req.params.id);

    if (!validId.success) {
      return res.status(400).json({ error: "Invalid router ID" });
    }

    const { data, error } = await supabase
      .from("routers")
      .update({ status: "disabled" })
      .eq("id", validId.data)
      .eq("admin_id", req.admin.id)
      .select(routerColumns)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ error: "Router not found" });
    }

    res.json({
      status: "success",
      message: "Router disabled",
      router: data
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
