const express = require('express');
const router = express.Router();
const { buildMonthlyReport } = require('../jobs/monthlyReport');
const { sendMonthlyReportEmail } = require('../utils/emailReport');

router.get('/', async (req, res) => {
  try {
    const report = await buildMonthlyReport();
    await sendMonthlyReportEmail(report);
    res.json({ status: 'sent', monthLabel: report.monthLabel, grandTotal: report.grandTotal });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;