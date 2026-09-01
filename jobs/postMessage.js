
const cron = require('node-cron');
const supabase = require('../db/supabaseClient');
const { formatBreakdown } = require('../utils/formatBreakdown');
 
/**
 * Fetches preferences for a meal+date, builds the breakdown message,
 * and inserts it into the messages table (shown in the app's Chat tab).
 * Push notification sending removed — notifications are now scheduled
 * locally on-device instead (see MM-Frontend/utils/notifications.js).
 */
async function postBreakdown(mealType, date) {
  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('id, name');
  if (usersError) {
    console.error('[CRON] Failed to fetch users:', usersError.message);
    return;
  }
 
  const { data: prefs, error: prefsError } = await supabase
    .from('meal_preferences')
    .select('user_id, quantity')
    .eq('date', date)
    .eq('meal_type', mealType);
  if (prefsError) {
    console.error('[CRON] Failed to fetch preferences:', prefsError.message);
    return;
  }
 
  const prefMap = {};
  prefs.forEach((p) => (prefMap[p.user_id] = p.quantity));
 
  const preferences = users.map((u) => ({
    name: u.name,
    quantity: prefMap[u.id] ?? 1,
  }));
 
  const total = preferences.reduce((sum, p) => sum + p.quantity, 0);
  const content = formatBreakdown(mealType, date, preferences, total);
 
  const { error: insertError } = await supabase
    .from('messages')
    .insert({ meal_type: mealType, date, content });
 
  if (insertError) {
    console.error('[CRON] Failed to insert message:', insertError.message);
    return;
  }
 
  console.log(`[CRON] ${mealType} breakdown posted for ${date}. Total: ${total}`);
}
 
/**
 * LUNCH FINAL — 10:00 PM every day.
 * Posts for TOMORROW's date, since lunch cutoff for date D happens the night of D-1.
 */
function startLunchFinal() {
  cron.schedule('0 22 * * *', async () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const dateStr = tomorrow.toISOString().split('T')[0];
 
    console.log(`[CRON] Lunch final firing (10:00 PM) for ${dateStr}`);
    await postBreakdown('lunch', dateStr);
  });
}
 
/**
 * DINNER FINAL — 5:30 PM every day, same-day date.
 */
function startDinnerFinal() {
  cron.schedule('30 17 * * *', async () => {
    const todayStr = new Date().toISOString().split('T')[0];
    console.log(`[CRON] Dinner final firing (5:30 PM) for ${todayStr}`);
    await postBreakdown('dinner', todayStr);
  });
}
 
module.exports = { startLunchFinal, startDinnerFinal };
