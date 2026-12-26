const express = require("express");
const { supabase } = require("../config/supabase");
const { requireAdmin } = require("../middleware/requireAdmin");

const router = express.Router();

router.use(requireAdmin);

const ALLOWED_TYPES = [
  "ont",
  "olt",
  "router",
  "switch",
  "access_point",
  "other"
];

const ALLOWED_STATUSES = [
  "unknown",
  "online",
  "offline",
  "disabled"
];

async function ownedGateway(gatewayId, adminId) {
  if (gatewayId === null || gatewayId === undefined) {
    return true;
  }

  if (typeof gatewayId !== "string" || !gatewayId.trim()) {
    return false;
  }

  const { data, error } = await supabase
    .from("gateways")
    .select("id")
    .eq("id", gatewayId)
    .eq("admin_id", adminId)
    .maybeSingle();

  if (error) throw error;

  return Boolean(data);
}

function validMetadata(metadata) {
  return (
    metadata !== null &&
    typeof metadata === "object" &&
    !Array.isArray(metadata)
  );
}

// LIST NETWORK DEVICES
router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("network_devices")
      .select("*")
      .eq("admin_id", req.admin.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json({
      status: "success",
      devices: data
    });
  } catch (error) {
    next(error);
  }
});

// CREATE NETWORK DEVICE
router.post("/", async (req, res, next) => {
  try {
    const {
      gateway_id,
      name,
      device_type,
      vendor,
      model,
      serial_number,
      mac_address,
      status,
      metadata
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim()
    ) {
      return res.status(400).json({
        error: "Valid name is required"
      });
    }

    if (!ALLOWED_TYPES.includes(device_type)) {
      return res.status(400).json({
        error: "Invalid device_type"
      });
    }

    if (
      status !== undefined &&
      !ALLOWED_STATUSES.includes(status)
    ) {
      return res.status(400).json({
        error: "Invalid status"
      });
    }

    if (
      metadata !== undefined &&
      !validMetadata(metadata)
    ) {
      return res.status(400).json({
        error: "metadata must be a JSON object"
      });
    }

    if (!(await ownedGateway(gateway_id, req.admin.id))) {
      return res.status(400).json({
        error: "Invalid gateway_id"
      });
    }

    const { data, error } = await supabase
      .from("network_devices")
      .insert({
        admin_id: req.admin.id,
        gateway_id: gateway_id ?? null,
        name: name.trim(),
        device_type,
        vendor: vendor || null,
        model: model || null,
        serial_number: serial_number || null,
        mac_address: mac_address || null,
        status: status ?? "unknown",
        metadata: metadata ?? {}
      })
      .select("*")
      .single();

    if (error) throw error;

    res.status(201).json({
      status: "success",
      device: data
    });
  } catch (error) {
    next(error);
  }
});

// GET ONE NETWORK DEVICE
router.get("/:id", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("network_devices")
      .select("*")
      .eq("id", req.params.id)
      .eq("admin_id", req.admin.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Network device not found"
      });
    }

    res.json({
      status: "success",
      device: data
    });
  } catch (error) {
    next(error);
  }
});

// UPDATE NETWORK DEVICE
router.patch("/:id", async (req, res, next) => {
  try {
    const allowedFields = [
      "gateway_id",
      "name",
      "device_type",
      "vendor",
      "model",
      "serial_number",
      "mac_address",
      "status",
      "metadata"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        error: "No valid fields provided"
      });
    }

    if (
      updates.name !== undefined &&
      (typeof updates.name !== "string" ||
        !updates.name.trim())
    ) {
      return res.status(400).json({
        error: "Invalid name"
      });
    }

    if (
      updates.device_type !== undefined &&
      !ALLOWED_TYPES.includes(updates.device_type)
    ) {
      return res.status(400).json({
        error: "Invalid device_type"
      });
    }

    if (
      updates.status !== undefined &&
      !ALLOWED_STATUSES.includes(updates.status)
    ) {
      return res.status(400).json({
        error: "Invalid status"
      });
    }

    if (
      updates.metadata !== undefined &&
      !validMetadata(updates.metadata)
    ) {
      return res.status(400).json({
        error: "metadata must be a JSON object"
      });
    }

    if (
      updates.gateway_id !== undefined &&
      !(await ownedGateway(updates.gateway_id, req.admin.id))
    ) {
      return res.status(400).json({
        error: "Invalid gateway_id"
      });
    }

    if (updates.name !== undefined) {
      updates.name = updates.name.trim();
    }

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("network_devices")
      .update(updates)
      .eq("id", req.params.id)
      .eq("admin_id", req.admin.id)
      .select("*")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Network device not found"
      });
    }

    res.json({
      status: "success",
      device: data
    });
  } catch (error) {
    next(error);
  }
});


// DELETE NETWORK DEVICE
router.delete("/:id", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("network_devices")
      .delete()
      .eq("id", req.params.id)
      .eq("admin_id", req.admin.id)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Network device not found"
      });
    }

    res.json({
      status: "success",
      message: "Network device deleted successfully",
      device_id: data.id
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
