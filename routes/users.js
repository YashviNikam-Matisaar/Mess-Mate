const express = require('express');
const router = express.Router();
const supabase = require('../db/supabaseClient');

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: Get the fixed list of predefined users (includes admin + leave status)
 *     responses:
 *       200: { description: OK }
 */
router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('users')
    .select('id, name, is_admin, on_leave')
    .order('name', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

/**
 * @openapi
 * /api/users/{id}/leave-status:
 *   patch:
 *     summary: Toggle a user's on_leave status (admin only, enforced client-side)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [on_leave]
 *             properties:
 *               on_leave: { type: boolean }
 *     responses:
 *       200: { description: Updated }
 */
router.patch('/:id/leave-status', async (req, res) => {
  const { id } = req.params;
  const { on_leave } = req.body;

  if (typeof on_leave !== 'boolean') {
    return res.status(400).json({ error: 'on_leave must be true or false' });
  }

  const { data, error } = await supabase
    .from('users')
    .update({ on_leave })
    .eq('id', id)
    .select();

  if (error) return res.status(500).json({ error: error.message });
  if (!data.length) return res.status(404).json({ error: 'User not found' });

  res.json(data[0]);
});

module.exports = router;