const { supabase } = require("../config/supabase");

const ALLOWED_SEVERITIES = [
  "info",
  "warning",
  "error",
  "critical"
];

async function logGatewayEvent({
  adminId,
  gatewayId,
  eventType,
  severity = "info",
  message = null,
  details = {}
}) {
  if (!adminId || !gatewayId || !eventType) {
    throw new Error("adminId, gatewayId and eventType are required");
  }

  if (!ALLOWED_SEVERITIES.includes(severity)) {
    throw new Error("Invalid gateway event severity");
  }

  if (
    details === null ||
    typeof details !== "object" ||
    Array.isArray(details)
  ) {
    throw new Error("Gateway event details must be a JSON object");
  }

  const { data, error } = await supabase
    .from("gateway_events")
    .insert({
      admin_id: adminId,
      gateway_id: gatewayId,
      event_type: eventType,
      severity,
      message,
      details
    })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return data;
}

module.exports = {
  logGatewayEvent
};
