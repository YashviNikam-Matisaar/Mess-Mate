const { Expo } = require('expo-server-sdk');
const supabase = require('../db/supabaseClient');

const expo = new Expo();

/**
 * Sends a push notification to ALL registered users.
 * Reads tokens from the push_tokens table (see schema note below).
 */
async function sendPushToAll(title, body) {
  const { data: tokens, error } = await supabase
    .from('push_tokens')
    .select('token');

  if (error) {
    console.error('Failed to fetch push tokens:', error.message);
    return;
  }
  if (!tokens || tokens.length === 0) {
    console.log('No push tokens registered yet.');
    return;
  }

  const messages = [];
  for (const { token } of tokens) {
    if (!Expo.isExpoPushToken(token)) {
      console.warn(`Invalid Expo push token skipped: ${token}`);
      continue;
    }
    messages.push({ to: token, sound: 'default', title, body });
  }

  const chunks = expo.chunkPushNotifications(messages);
  for (const chunk of chunks) {
    try {
      await expo.sendPushNotificationsAsync(chunk);
    } catch (err) {
      console.error('Error sending push chunk:', err);
    }
  }
}

module.exports = { sendPushToAll };
