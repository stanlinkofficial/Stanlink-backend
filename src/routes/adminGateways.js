const express = require("express");
const { supabase } = require("../config/supabase");
const { requireAdmin } = require("../middleware/requireAdmin");
const { logGatewayEvent } = require("../services/gatewayEventLogger");

const router = express.Router();

async function recordGatewayEvent(event) {
  try {
    await logGatewayEvent(event);
  } catch (error) {
    console.error(
      "[gateway-event-logger] Failed to record event:",
      error.message
    );
  }
}


router.use(requireAdmin);

const ALLOWED_TYPES = [
  "fiber_gateway",
  "ont_router",
  "router"
];

const ALLOWED_STATUSES = [
  "unknown",
  "online",
  "offline",
  "disabled"
];

function validPort(port) {
  return port === null ||
    port === undefined ||
    (Number.isInteger(port) && port >= 1 && port <= 65535);
}

router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("gateways")
      .select("*")
      .eq("admin_id", req.admin.id)
      .order("created_at", { ascending: false });

    if (error) throw error;

    res.json({ status: "success", gateways: data });
  } catch (error) {
    next(error);
  }
});

router.post("/", async (req, res, next) => {
  try {
    const {
      name,
      gateway_type,
      vendor,
      model,
      management_host,
      management_port
    } = req.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      !ALLOWED_TYPES.includes(gateway_type)
    ) {
      return res.status(400).json({
        error: "Valid name and gateway_type are required"
      });
    }

    if (!validPort(management_port)) {
      return res.status(400).json({
        error: "Invalid management_port"
      });
    }

    const { data, error } = await supabase
      .from("gateways")
      .insert({
        admin_id: req.admin.id,
        name: name.trim(),
        gateway_type,
        vendor: vendor || null,
        model: model || null,
        management_host: management_host || null,
        management_port: management_port ?? null
      })
      .select("*")
      .single();

    if (error) throw error;

    await recordGatewayEvent({
      adminId: req.admin.id,
      gatewayId: data.id,
      eventType: "gateway.created",
      severity: "info",
      message: "Gateway created successfully",
      details: {
        name: data.name,
        gateway_type: data.gateway_type
      }
    });

    res.status(201).json({
      status: "success",
      gateway: data
    });
  } catch (error) {
    next(error);
  }
});

router.get("/:id", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("gateways")
      .select("*")
      .eq("id", req.params.id)
      .eq("admin_id", req.admin.id)
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ error: "Gateway not found" });
    }

    res.json({ status: "success", gateway: data });
  } catch (error) {
    next(error);
  }
});

router.patch("/:id", async (req, res, next) => {
  try {
    const allowedFields = [
      "name",
      "gateway_type",
      "vendor",
      "model",
      "management_host",
      "management_port",
      "status"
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
      (typeof updates.name !== "string" || !updates.name.trim())
    ) {
      return res.status(400).json({ error: "Invalid name" });
    }

    if (
      updates.gateway_type !== undefined &&
      !ALLOWED_TYPES.includes(updates.gateway_type)
    ) {
      return res.status(400).json({ error: "Invalid gateway_type" });
    }

    if (
      updates.status !== undefined &&
      !ALLOWED_STATUSES.includes(updates.status)
    ) {
      return res.status(400).json({ error: "Invalid status" });
    }

    if (
      updates.management_port !== undefined &&
      !validPort(updates.management_port)
    ) {
      return res.status(400).json({
        error: "Invalid management_port"
      });
    }

    if (updates.name !== undefined) {
      updates.name = updates.name.trim();
    }

    const changedFields = Object.keys(updates);

    updates.updated_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("gateways")
      .update(updates)
      .eq("id", req.params.id)
      .eq("admin_id", req.admin.id)
      .select("*")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({ error: "Gateway not found" });
    }

    await recordGatewayEvent({
      adminId: req.admin.id,
      gatewayId: data.id,
      eventType: "gateway.updated",
      severity: "info",
      message: "Gateway updated successfully",
      details: {
        changed_fields: changedFields,
        name: data.name,
        status: data.status
      }
    });

    res.json({ status: "success", gateway: data });
  } catch (error) {
    next(error);
  }
});


// DELETE GATEWAY
router.delete("/:id", async (req, res, next) => {
  try {
    const gatewayId = req.params.id;
    const adminId = req.admin.id;

    // Confirm gateway belongs to this admin
    const { data: gateway, error: gatewayError } = await supabase
      .from("gateways")
      .select("id")
      .eq("id", gatewayId)
      .eq("admin_id", adminId)
      .maybeSingle();

    if (gatewayError) throw gatewayError;

    if (!gateway) {
      return res.status(404).json({
        error: "Gateway not found"
      });
    }

    // Prevent deletion while network devices are connected
    const { data: devices, error: devicesError } = await supabase
      .from("network_devices")
      .select("id")
      .eq("gateway_id", gatewayId)
      .eq("admin_id", adminId)
      .limit(1);

    if (devicesError) throw devicesError;

    if (devices && devices.length > 0) {
      return res.status(409).json({
        error: "Gateway cannot be deleted while network devices are assigned to it",
        message: "Unassign or delete its network devices first"
      });
    }

    // Delete only this admin's gateway
    const { data, error } = await supabase
      .from("gateways")
      .delete()
      .eq("id", gatewayId)
      .eq("admin_id", adminId)
      .select("id")
      .maybeSingle();

    if (error) throw error;

    if (!data) {
      return res.status(404).json({
        error: "Gateway not found"
      });
    }

    return res.json({
      status: "success",
      message: "Gateway deleted successfully",
      gateway_id: data.id
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
