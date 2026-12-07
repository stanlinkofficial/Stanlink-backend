const express = require("express");
const { z } = require("zod");
const { supabase } = require("../config/supabase");
const { requireAdmin } = require("../middleware/requireAdmin");

const router = express.Router();

const createSchema = z.object({
  full_name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(5).max(25)
}).strict();

const updateSchema = z.object({
  full_name: z.string().trim().min(2).max(120).optional(),
  phone: z.string().trim().min(5).max(25).optional(),
  status: z.enum(["active", "suspended"]).optional()
}).strict().refine(data => Object.keys(data).length > 0);

const columns = "id, full_name, phone, status, created_at, updated_at";

router.use(requireAdmin);

// GET customers
router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("customers")
      .select(columns)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json({ status: "success", customers: data });
  } catch (error) {
    next(error);
  }
});

// CREATE customer
router.post("/", async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid customer information",
        details: parsed.error.issues
      });
    }

    const { data, error } = await supabase
      .from("customers")
      .insert(parsed.data)
      .select(columns)
      .single();

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({ error: "Customer already exists" });
      }
      throw error;
    }

    res.status(201).json({ status: "success", customer: data });
  } catch (error) {
    next(error);
  }
});

// UPDATE customer
router.patch("/:id", async (req, res, next) => {
  try {
    const validId = z.string().uuid().safeParse(req.params.id);
    const parsed = updateSchema.safeParse(req.body);

    if (!validId.success) {
      return res.status(400).json({ error: "Invalid customer ID" });
    }

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid customer information",
        details: parsed.error.issues
      });
    }

    const { data, error } = await supabase
      .from("customers")
      .update(parsed.data)
      .eq("id", validId.data)
      .select(columns)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Customer not found" });

    res.json({ status: "success", customer: data });
  } catch (error) {
    next(error);
  }
});

// DEACTIVATE customer
router.delete("/:id", async (req, res, next) => {
  try {
    const validId = z.string().uuid().safeParse(req.params.id);

    if (!validId.success) {
      return res.status(400).json({ error: "Invalid customer ID" });
    }

    const { data, error } = await supabase
      .from("customers")
      .update({ status: "suspended" })
      .eq("id", validId.data)
      .select(columns)
      .maybeSingle();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: "Customer not found" });

    res.json({
      status: "success",
      message: "Customer deactivated",
      customer: data
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
