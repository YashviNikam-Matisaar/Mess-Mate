/**
 * Builds the chat message text for a meal breakdown.
 * Hides users with quantity 0 (only shows people who actually need tiffin).
 */
function formatBreakdown(mealType, date, preferences, total) {
  const label = mealType === 'lunch' ? "Lunch" : "Dinner";
  const lines = preferences
    .filter((p) => p.quantity > 0)
    .map((p) => `${p.name} — ${p.quantity}`)
    .join('\n');

  const emoji = mealType === 'lunch' ? '🍱' : '🌙';

  return `${emoji} Today's ${label} — ${date}\n\n${lines || 'No orders yet.'}\n\nTotal Tiffins: ${total}`;
}

module.exports = { formatBreakdown };
