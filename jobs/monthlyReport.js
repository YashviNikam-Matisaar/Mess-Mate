const cron = require('node-cron');
const supabase = require('../db/supabaseClient');
const { sendMonthlyReportEmail } = require('../utils/emailReport');

function getPreviousMonthRange() {
  const now = new Date();
  const lastDayPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0);
  const firstDayPrevMonth = new Date(
    lastDayPrevMonth.getFullYear(),
    lastDayPrevMonth.getMonth(),
    1
  );

  const monthLabel = firstDayPrevMonth.toLocaleString('default', {
    month: 'long',
    year: 'numeric',
  });

  return {
    start: firstDayPrevMonth.toISOString().split('T')[0],
    end: lastDayPrevMonth.toISOString().split('T')[0],
    monthLabel,
  };
}

async function buildMonthlyReport() {
  const { start, end, monthLabel } = getPreviousMonthRange();

  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('id, name')
    .order('name', { ascending: true });
  if (usersError) throw new Error('Failed to fetch users: ' + usersError.message);

  const { data: prefs, error: prefsError } = await supabase
    .from('meal_preferences')
    .select('user_id, meal_type, quantity')
    .gte('date', start)
    .lte('date', end);
  if (prefsError) throw new Error('Failed to fetch preferences: ' + prefsError.message);

  const totalsByUser = {};
  users.forEach((u) => {
    totalsByUser[u.id] = { name: u.name, lunch: 0, dinner: 0 };
  });

  prefs.forEach((p) => {
    if (!totalsByUser[p.user_id]) return;
    totalsByUser[p.user_id][p.meal_type] += p.quantity;
  });

  const rows = Object.values(totalsByUser).map((u) => ({
    name: u.name,
    lunch: u.lunch,
    dinner: u.dinner,
    total: u.lunch + u.dinner,
  }));

  const grandTotal = rows.reduce(
    (acc, r) => {
      acc.lunch += r.lunch;
      acc.dinner += r.dinner;
      acc.total += r.total;
      return acc;
    },
    { lunch: 0, dinner: 0, total: 0 }
  );

  return { monthLabel, rows, grandTotal };
}

function startMonthlyReport() {
  cron.schedule('30 2 1 * *', async () => {
    console.log('[CRON] Monthly report firing (1st, 2:30 AM)');
    try {
      const report = await buildMonthlyReport();
      await sendMonthlyReportEmail(report);
      console.log(`[CRON] Monthly report for ${report.monthLabel} sent successfully.`);
    } catch (err) {
      console.error('[CRON] Monthly report failed:', err.message);
    }
  });
}

module.exports = { startMonthlyReport, buildMonthlyReport };