const cron = require('node-cron');
const supabase = require('../db/supabaseClient');
const { sendPushToAll } = require('../utils/pushNotifications');
const { formatBreakdown } = require('../utils/formatBreakdown');

/**
 * Shared logic: fetch preferences for a meal+date, build message, insert into
 * messages table, then ping everyone that a new message landed in Chat.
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
    quantity: prefMap[u.id] ?? 0,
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

  await sendPushToAll(
    mealType === 'lunch' ? 'Lunch finalized 🍱' : 'Dinner finalized 🌙',
    `New update in Chat — total ${total} tiffins`
  );
}

/**
 * LUNCH FINAL — 10:00 PM every day.
 * IMPORTANT: this posts for TOMORROW's date, not today's — because
 * lunch cutoff for date D happens the night of D-1.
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
