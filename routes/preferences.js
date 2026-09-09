const express = require('express');
const router = express.Router();
const supabase = require('../db/supabaseClient');
const { getMealStatus } = require('../utils/cutoff');

const DEFAULT_QUANTITY = 1;

router.get('/status/:mealType', (req, res) => {
  const { mealType } = req.params;
  const date = req.query.date || new Date().toISOString().split('T')[0];

  if (!['lunch', 'dinner'].includes(mealType)) {
    return res.status(400).json({ error: 'mealType must be lunch or dinner' });
  }

  const status = getMealStatus(mealType, date);
  res.json({ mealType, date, status });
});

router.get('/all-preferences', async (req, res) => {
  const date = req.query.date || new Date().toISOString().split('T')[0];

  const { data: users, error: usersError } = await supabase
    .from('users')
    .select('id, name, is_admin, lunch_leave, dinner_leave')
    .order('name', { ascending: true });

  if (usersError) return res.status(500).json({ error: usersError.message });

  const { data: prefs, error: prefsError } = await supabase
    .from('meal_preferences')
    .select('user_id, meal_type, quantity')
    .eq('date', date);

  if (prefsError) return res.status(500).json({ error: prefsError.message });

  const prefMap = {};
  prefs.forEach((p) => {
    if (!prefMap[p.user_id]) prefMap[p.user_id] = {};
    prefMap[p.user_id][p.meal_type] = p.quantity;
  });

  // Each meal locks independently based on its own leave flag.
  const preferences = users.map((u) => ({
    user_id: u.id,
    name: u.name,
    is_admin: u.is_admin,
    lunch_leave: u.lunch_leave,
    dinner_leave: u.dinner_leave,
    lunch: u.lunch_leave ? 0 : prefMap[u.id]?.lunch ?? DEFAULT_QUANTITY,
    dinner: u.dinner_leave ? 0 : prefMap[u.id]?.dinner ?? DEFAULT_QUANTITY,
  }));

  const totals = preferences.reduce(
    (acc, p) => {
      acc.lunch += p.lunch;
      acc.dinner += p.dinner;
      return acc;
    },
    { lunch: 0, dinner: 0 }
  );

  res.json({
    date,
    status: {
      lunch: getMealStatus('lunch', date),
      dinner: getMealStatus('dinner', date),
    },
    preferences,
    totals,
  });
});

router.get('/preferences/:mealType', async (req, res) => {
  const { mealType } = req.params;
  const date = req.query.date || new Date().toISOString().split('T')[0];

  if (!['lunch', 'dinner'].includes(mealType)) {
    return res.status(400).json({ error: 'mealType must be lunch or dinner' });
  }

  const { data, error } = await supabase
    .from('meal_preferences')
    .select('user_id, quantity, users(name)')
    .eq('date', date)
    .eq('meal_type', mealType);

  if (error) return res.status(500).json({ error: error.message });

  const preferences = data.map((row) => ({
    user_id: row.user_id,
    name: row.users?.name,
    quantity: row.quantity,
  }));

  res.json({
    date,
    mealType,
    status: getMealStatus(mealType, date),
    preferences,
  });
});

router.post('/preferences', async (req, res) => {
  const { user_id, date, meal_type, quantity } = req.body;

  if (!user_id || !date || !meal_type || quantity === undefined) {
    return res.status(400).json({ error: 'user_id, date, meal_type, quantity are required' });
  }
  if (!['lunch', 'dinner'].includes(meal_type)) {
    return res.status(400).json({ error: 'meal_type must be lunch or dinner' });
  }
  if (quantity < 0) {
    return res.status(400).json({ error: 'quantity cannot be negative' });
  }

  // Block saves for the specific meal that's on leave.
  const { data: userRow, error: userError } = await supabase
    .from('users')
    .select('lunch_leave, dinner_leave')
    .eq('id', user_id)
    .single();

  if (userError) return res.status(500).json({ error: userError.message });

  const leaveField = meal_type === 'lunch' ? 'lunch_leave' : 'dinner_leave';
  if (userRow?.[leaveField]) {
    return res.status(403).json({ error: `This user is on leave for ${meal_type} — locked at 0.` });
  }

  const status = getMealStatus(meal_type, date);
  if (status === 'CLOSED') {
    return res.status(403).json({ error: `${meal_type} is closed for ${date}` });
  }

  const { data, error } = await supabase
    .from('meal_preferences')
    .upsert(
      { user_id, date, meal_type, quantity },
      { onConflict: 'user_id,date,meal_type' }
    )
    .select();

  if (error) return res.status(500).json({ error: error.message });
  res.json(data[0]);
});

module.exports = router;