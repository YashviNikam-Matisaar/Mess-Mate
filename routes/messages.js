const express = require('express');
const router = express.Router();
const supabase = require('../db/supabaseClient');

/**
 * @openapi
 * /api/messages:
 *   get:
 *     summary: Get last 7 days of automated chat messages (read-only feed)
 *     responses:
 *       200: { description: OK }
 */
router.get('/', async (req, res) => {
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const cutoffDate = sevenDaysAgo.toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('messages')
    .select('id, meal_type, date, content, created_at')
    .gte('date', cutoffDate)
    .order('created_at', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
