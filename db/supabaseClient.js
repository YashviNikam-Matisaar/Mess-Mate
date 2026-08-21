const { createClient } = require('@supabase/supabase-js');

// Uses SERVICE ROLE key — this is backend only, bypasses RLS.
// Never expose this key to the frontend/app.
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

module.exports = supabase;
