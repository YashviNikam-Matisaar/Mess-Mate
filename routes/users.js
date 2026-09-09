const express = require('express');
const router = express.Router();
const supabase = require('../db/supabaseClient');

/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: Get the fixed list of predefined users (includes admin + leave flags)
 *     responses:
 *       200: { description: OK }
 */
router.get('/', async (req, res) => {
  const { data, error } = await supabase
    .from('users')
    .select('id, name, is_admin, lunch_leave, dinner_leave')
    .order('name', { ascending: true });

  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

/**
 * @openapi
 * /api/users/{id}/leave-status:
 *   patch:
 *     summary: Toggle a user's lunch_leave and/or dinner_leave status (admin only, enforced client-side)
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               lunch_leave: { type: boolean }
 *               dinner_leave: { type: boolean }
 *     responses:
 *       200: { description: Updated }
 */
router.patch('/:id/leave-status', async (req, res) => {
  const { id } = req.params;
  const { lunch_leave, dinner_leave } = req.body;

  const updates = {};
  if (typeof lunch_leave === 'boolean') updates.lunch_leave = lunch_leave;
  if (typeof dinner_leave === 'boolean') updates.dinner_leave = dinner_leave;

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ error: 'Provide lunch_leave and/or dinner_leave as boolean' });
  }

  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', id)
    .select();

  if (error) return res.status(500).json({ error: error.message });
  if (!data.length) return res.status(404).json({ error: 'User not found' });

  res.json(data[0]);
});

module.exports = router;