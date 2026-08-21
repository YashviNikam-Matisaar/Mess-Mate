const cron = require('node-cron');
const { sendPushToAll } = require('../utils/pushNotifications');

/**
 * LUNCH REMINDER — 9:00 PM every day.
 * This reminds people about LUNCH FOR TOMORROW (since lunch cutoff
 * is 10 PM tonight, for tomorrow's date).
 */
function startLunchReminder() {
  cron.schedule('0 21 * * *', async () => {
    console.log('[CRON] Lunch reminder firing (9:00 PM)');
    await sendPushToAll(
      'Lunch reminder 🍛',
      "Please confirm tomorrow's lunch preference. Closes in 1 hour."
    );
  });
}

/**
 * DINNER REMINDER — 4:30 PM every day.
 * Dinner is same-day, cutoff at 5:30 PM.
 */
function startDinnerReminder() {
  cron.schedule('30 16 * * *', async () => {
    console.log('[CRON] Dinner reminder firing (4:30 PM)');
    await sendPushToAll(
      'Dinner reminder 🌙',
      "Please confirm today's dinner preference. Closes in 1 hour."
    );
  });
}

module.exports = { startLunchReminder, startDinnerReminder };
