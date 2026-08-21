/**
 * Cutoff logic:
 * - LUNCH for date D closes at 10:00 PM on D-1 (the previous night).
 *   Reminder fires at 9:00 PM on D-1.
 * - DINNER for date D closes at 5:30 PM on D (same day).
 *   Reminder fires at 4:30 PM on D.
 *
 * "status" tells the frontend whether editing is currently allowed
 * for a given meal_type + date.
 */

function getMealStatus(mealType, dateStr) {
  const now = new Date();
  const targetDate = new Date(dateStr + 'T00:00:00');

  if (mealType === 'lunch') {
    // Cutoff is 10:00 PM the day BEFORE targetDate
    const cutoff = new Date(targetDate);
    cutoff.setDate(cutoff.getDate() - 1);
    cutoff.setHours(22, 0, 0, 0); // 10:00 PM

    return now < cutoff ? 'OPEN' : 'CLOSED';
  }

  if (mealType === 'dinner') {
    // Cutoff is 5:30 PM on targetDate itself
    const cutoff = new Date(targetDate);
    cutoff.setHours(17, 30, 0, 0); // 5:30 PM

    return now < cutoff ? 'OPEN' : 'CLOSED';
  }

  return 'CLOSED';
}

module.exports = { getMealStatus };
