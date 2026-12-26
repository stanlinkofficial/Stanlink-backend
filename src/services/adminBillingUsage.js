const { supabase } = require("../config/supabase");
const { calculateMonthlyFee } = require("./billingCalculations");

async function getAdminUsage(adminId) {
  if (!adminId) {
    throw new Error("Admin ID is required");
  }

  const [routersResult, customersResult] = await Promise.all([
    supabase
      .from("routers")
      .select("id", { count: "exact", head: true })
      .eq("admin_id", adminId)
      .neq("status", "disabled"),

    supabase
      .from("customers")
      .select("id", { count: "exact", head: true })
      .eq("admin_id", adminId)
      .eq("status", "active")
  ]);

  if (routersResult.error) {
    throw new Error("Could not count admin routers");
  }

  if (customersResult.error) {
    throw new Error("Could not count admin customers");
  }

  const activeRouters = routersResult.count || 0;
  const activeCustomers = customersResult.count || 0;

  return {
    activeRouters,
    activeCustomers,
    monthlyFeeTzs: calculateMonthlyFee(
      activeRouters,
      activeCustomers
    )
  };
}

module.exports = { getAdminUsage };
