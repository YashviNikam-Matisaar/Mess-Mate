const express = require('express');
const router = express.Router();
const supabase = require('../db/supabaseClient');

/**
 * POST /api/push-tokens
 * App calls this once on launch (after permission granted) to register
 * the device's Expo push token so it can receive reminder/message pings.
 * Body: { user_id, token }
 */
router.post('/', async (req, res) => {
  const { user_id, token } = req.body;
  if (!user_id || !token) {
    return res.status(400).json({ error: 'user_id and token are required' });
  }

  const { data, error } = await supabase
    .from('push_tokens')
    .upsert({ user_id, token }, { onConflict: 'user_id' })
    .select();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data[0]);
});

module.exports = router;
