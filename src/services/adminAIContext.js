const { supabase } = require("../config/supabase");

async function countRows(table, adminId, filters = []) {
  let query = supabase
    .from(table)
    .select("id", { count: "exact", head: true })
    .eq("admin_id", adminId);

  for (const [column, value] of filters) {
    query = query.eq(column, value);
  }

  const { count, error } = await query;

  if (error) {
    throw new Error("Live database information is temporarily unavailable");
  }

  return count || 0;
}

async function getAdminAIContext(adminId) {
  if (typeof adminId !== "string" || !adminId.trim()) {
    throw new Error("A valid admin session is required");
  }

  const [
    routersTotal,
    routersOnline,
    routersOffline,
    routersUnknown,
    routersDisabled,
    customersTotal,
    customersActive,
    packagesTotal,
    packagesActive,
    vouchersTotal,
    paymentsTotal,
    invoicesTotal,
    billingResult
  ] = await Promise.all([
    countRows("routers", adminId),
    countRows("routers", adminId, [["status", "online"]]),
    countRows("routers", adminId, [["status", "offline"]]),
    countRows("routers", adminId, [["status", "unknown"]]),
    countRows("routers", adminId, [["status", "disabled"]]),
    countRows("customers", adminId),
    countRows("customers", adminId, [["status", "active"]]),
    countRows("packages", adminId),
    countRows("packages", adminId, [["is_active", true]]),
    countRows("vouchers", adminId),
    countRows("payments", adminId),
    countRows("admin_invoices", adminId),
    supabase
      .from("admin_billing")
      .select(
        "joining_fee_tzs, joining_fee_due_at, joining_fee_paid_at, current_monthly_fee_tzs, outstanding_balance_tzs, billing_suspended"
      )
      .eq("admin_id", adminId)
      .maybeSingle()
  ]);

  if (billingResult.error) {
    throw new Error("Live billing information is temporarily unavailable");
  }

  const billing = billingResult.data || null;

  return {
    readOnly: true,
    scope: "authenticated_admin_only",
    routers: {
      total: routersTotal,
      online: routersOnline,
      offline: routersOffline,
      unknown: routersUnknown,
      disabled: routersDisabled
    },
    customers: {
      total: customersTotal,
      active: customersActive
    },
    packages: {
      total: packagesTotal,
      active: packagesActive
    },
    vouchers: {
      total: vouchersTotal
    },
    payments: {
      total: paymentsTotal
    },
    invoices: {
      total: invoicesTotal
    },
    billing: billing ? {
      joiningFeeTzs: billing.joining_fee_tzs,
      joiningFeeDueAt: billing.joining_fee_due_at,
      joiningFeePaidAt: billing.joining_fee_paid_at,
      currentMonthlyFeeTzs: billing.current_monthly_fee_tzs,
      outstandingBalanceTzs: billing.outstanding_balance_tzs,
      billingSuspended: billing.billing_suspended
    } : null
  };
}

module.exports = {
  getAdminAIContext
};
