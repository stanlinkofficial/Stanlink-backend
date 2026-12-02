const { createClient } = require("@supabase/supabase-js");
const { validateEnvironment } = require("./env");

const env = validateEnvironment();

// This client uses the service-role key. It must only be used on the server.
// Never return this key to a browser or mobile app.
const supabase = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false
    }
  }
);

module.exports = { supabase };
