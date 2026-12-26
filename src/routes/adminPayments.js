const express = require("express");
const { supabase } = require("../config/supabase");
const { requireAdmin } = require("../middleware/requireAdmin");

const router = express.Router();

const paymentColumns =
  "id, admin_id, customer_id, package_id, amount_tzs, gateway, order_id, transaction_reference, status, paid_at, created_at, updated_at";

router.use(requireAdmin);

// GET payments belonging only to logged-in admin
router.get("/", async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from("payments")
      .select(paymentColumns)
      .eq("admin_id", req.admin.id)
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) throw error;

    res.json({
      status: "success",
      payments: data
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
