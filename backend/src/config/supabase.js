const { createClient } = require('@supabase/supabase-js');


const supabaseUrl = (process.env.SUPABASE_URL || '').replace(/^"|"$/g, '').trim();
const supabaseServiceKey = (process.env.SUPABASE_SERVICE_KEY || '').replace(/^"|"$/g, '').trim();

const development = process.env.NODE_ENV !== 'production';
const useLocal = development && process.env.USE_LOCAL_DB !== 'false';

if (!useLocal && (!supabaseUrl || !supabaseServiceKey)) {
  throw new Error('Supabase credentials required. Set USE_LOCAL_DB=true for local development.');
}

// Never change storage providers mid-request.
module.exports = useLocal ? require('./localDb') : createClient(supabaseUrl, supabaseServiceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});
