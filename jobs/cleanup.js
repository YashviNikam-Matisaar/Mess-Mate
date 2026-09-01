const cron = require('node-cron');
const supabase = require('../db/supabaseClient');

/**
 * CLEANUP — 2:00 AM every day.
 * Deletes meal_preferences AND messages older than 7 days.
 * users table is untouched (permanent list).
 */
function startCleanup() {
  cron.schedule('0 2 * * *', async () => {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    const cutoffDate = sevenDaysAgo.toISOString().split('T')[0];

    console.log(`[CRON] Cleanup firing (2:00 AM) — deleting data before ${cutoffDate}`);

    const { error: prefsError } = await supabase
      .from('meal_preferences')
      .delete()
      .lt('date', cutoffDate);
    if (prefsError) console.error('[CRON] Cleanup preferences failed:', prefsError.message);

    const { error: msgError } = await supabase
      .from('messages')
      .delete()
      .lt('date', cutoffDate);
    if (msgError) console.error('[CRON] Cleanup messages failed:', msgError.message);

    console.log('[CRON] Cleanup done.');
  });
}

module.exports = { startCleanup };

