const express = require('express');
const router = express.Router();
const supabase = require('../db/supabaseClient');

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: Get the fixed list of predefined users
 *     responses:
 *       200: { description: OK }
 */
router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('users')
    .select('id, name')
    .order('name', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

module.exports = router;
