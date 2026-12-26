const express = require("express");
const crypto = require("node:crypto");
const { z } = require("zod");
const { supabase } = require("../config/supabase");
const { requireAdmin } = require("../middleware/requireAdmin");

const router = express.Router();

const columns =
  "id, code, package_id, admin_id, status, batch_name, used_by_device_id, used_at, expires_at, created_by, created_at";

const createSchema = z.object({
  package_id: z.string().uuid(),
  quantity: z.number().int().min(1).max(500),
  batch_name: z.string().trim().min(1).max(100).nullable().optional(),
  expires_at: z.string().datetime({ offset: true }).nullable().optional()
}).strict();

const updateSchema = z.object({
  batch_name: z.string().trim().min(1).max(100).nullable().optional(),
  expires_at: z.string().datetime({ offset: true }).nullable().optional()
}).strict().refine(data => Object.keys(data).length > 0);

function generateVoucherCode() {
  return crypto.randomBytes(9).toString("hex").toUpperCase();
}

router.use(requireAdmin);

// GET: Admin anaona vouchers zake tu.
router.get("/", async (req, res, next) => {
  try {
    let query = supabase
      .from("vouchers")
      .select(columns)
      .eq("admin_id", req.admin.id)
      .order("created_at", { ascending: false });

    if (req.query.status) {
      const allowed = ["unused", "used", "expired", "disabled"];

      if (!allowed.includes(req.query.status)) {
        return res.status(400).json({ error: "Invalid voucher status" });
      }

      query = query.eq("status", req.query.status);
    }

    if (req.query.batch_name) {
      query = query.eq("batch_name", req.query.batch_name);
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json({ vouchers: data });
  } catch (error) {
    next(error);
  }
});

// CREATE: Package na voucher lazima viwe vya Admin aliyeingia.
router.post("/", async (req, res, next) => {
  try {
    const parsed = createSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        error: "Invalid voucher details",
        details: parsed.error.issues
      });
    }

    const input = parsed.data;

    const { data: pack, error: packageError } = await supabase
      .from("packages")
      .select("id")
      .eq("id", input.package_id)
      .eq("admin_id", req.admin.id)
      .eq("is_active", true)
      .maybeSingle();

    if (packageError) throw packageError;

    if (!pack) {
      return res.status(400).json({
        error: "Active package not found for this admin"
      });
    }

    const vouchers = Array.from({ length: input.quantity }, () => ({
      code: generateVoucherCode(),
      package_id: input.package_id,
      admin_id: req.admin.id,
      batch_name: input.batch_name ?? null,
      expires_at: input.expires_at ?? null,
      created_by: req.admin.id
    }));

    const { data, error } = await supabase
      .from("vouchers")
      .insert(vouchers)
      .select(columns);

    if (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          error: "Voucher code conflict. Please try again."
        });
      }

      throw error;
    }

    res.status(201).json({
      message: "Vouchers created",
      vouchers: data
    });
  } catch (error) {
    next(error);
  }
});

// UPDATE: Voucher za Admin aliyeingia tu.
router.patch("/:id", async (req, res, next) => {
  try {
    const validId = z.string().uuid().safeParse(req.params.id);
    const parsed = updateSchema.safeParse(req.body);

    if (!validId.success || !parsed.success) {
      return res.status(400).json({
        error: "Invalid voucher ID or update details"
      });
    }

    const { data, error } = await supabase
      .from("vouchers")
      .update(parsed.data)
      .eq("id", validId.data)
      .eq("admin_id", req.admin.id)
      .eq("status", "unused")
      .select(columns)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Unused voucher not found"
      });
    }

    res.json({
      message: "Voucher updated",
      voucher: data
    });
  } catch (error) {
    next(error);
  }
});

// DELETE: Inazima voucher ya Admin aliyeingia tu.
router.delete("/:id", async (req, res, next) => {
  try {
    const validId = z.string().uuid().safeParse(req.params.id);

    if (!validId.success) {
      return res.status(400).json({ error: "Invalid voucher ID" });
    }

    const { data, error } = await supabase
      .from("vouchers")
      .update({ status: "disabled" })
      .eq("id", validId.data)
      .eq("admin_id", req.admin.id)
      .eq("status", "unused")
      .select(columns)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Unused voucher not found"
      });
    }

    res.json({
      message: "Voucher disabled",
      voucher: data
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
