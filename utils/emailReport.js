const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT) || 587,
  secure: process.env.SMTP_PORT === '465',
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
});

function buildHtmlTable(report) {
  const { monthLabel, rows, grandTotal } = report;

  const rowsHtml = rows
    .map(
      (r) => `
    <tr>
      <td style="padding:8px;border:1px solid #E8DFD3;">${r.name}</td>
      <td style="padding:8px;border:1px solid #E8DFD3;text-align:center;">${r.lunch}</td>
      <td style="padding:8px;border:1px solid #E8DFD3;text-align:center;">${r.dinner}</td>
      <td style="padding:8px;border:1px solid #E8DFD3;text-align:center;font-weight:600;">${r.total}</td>
    </tr>`
    )
    .join('');

  return `
    <div style="font-family:Arial,sans-serif;color:#2D1B12;">
      <h2 style="color:#FF6B35;">MessMate — Monthly Report: ${monthLabel}</h2>
      <table style="border-collapse:collapse;width:100%;max-width:500px;">
        <thead>
          <tr style="background:#FFD9C2;">
            <th style="padding:8px;border:1px solid #E8DFD3;text-align:left;">Name</th>
            <th style="padding:8px;border:1px solid #E8DFD3;">Lunch</th>
            <th style="padding:8px;border:1px solid #E8DFD3;">Dinner</th>
            <th style="padding:8px;border:1px solid #E8DFD3;">Total</th>
          </tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
        <tfoot>
          <tr style="background:#FFF3EC;font-weight:700;">
            <td style="padding:8px;border:1px solid #E8DFD3;">Grand Total</td>
            <td style="padding:8px;border:1px solid #E8DFD3;text-align:center;">${grandTotal.lunch}</td>
            <td style="padding:8px;border:1px solid #E8DFD3;text-align:center;">${grandTotal.dinner}</td>
            <td style="padding:8px;border:1px solid #E8DFD3;text-align:center;">${grandTotal.total}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  `;
}

async function sendMonthlyReportEmail(report) {
  const html = buildHtmlTable(report);

  await transporter.sendMail({
    from: process.env.SMTP_FROM,
    to: process.env.REPORT_EMAIL_TO,
    subject: `MessMate Monthly Report — ${report.monthLabel}`,
    html,
  });
}

module.exports = { sendMonthlyReportEmail };