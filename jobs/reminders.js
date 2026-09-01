const cron = require('node-cron');
 
/**
 * These cron jobs used to send push notifications from the backend.
 * Notifications are now scheduled locally on-device (see MM-Frontend/utils/notifications.js),
 * so these jobs no longer need to do anything push-related.
 *
 * Kept as empty schedulers in case you want to log reminder events server-side later,
 * or safe to delete this file + its require in server.js entirely if not needed at all.
 */
function startLunchReminder() {
  cron.schedule('0 21 * * *', () => {
    console.log('[CRON] Lunch reminder time (9:00 PM) — handled by on-device notification.');
  });
}
 
function startDinnerReminder() {
  cron.schedule('30 16 * * *', () => {
    console.log('[CRON] Dinner reminder time (4:30 PM) — handled by on-device notification.');
  });
}
 
module.exports = { startLunchReminder, startDinnerReminder };