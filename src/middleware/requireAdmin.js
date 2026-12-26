const { supabase } = require("../config/supabase");
const { hashToken } = require("../services/adminAuth");
const { createRequireAdmin } = require("./createRequireAdmin");

const requireAdmin = createRequireAdmin({ supabase, hashToken });

module.exports = { requireAdmin };
