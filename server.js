require('dotenv').config();
const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');
const swaggerJsdoc = require('swagger-jsdoc');

const usersRoute = require('./routes/users');
const preferencesRoute = require('./routes/preferences');
const messagesRoute = require('./routes/messages');
const pushTokensRoute = require('./routes/pushTokens');
const testMonthlyReportRoute = require('./routes/testMonthlyReport');
const { startMonthlyReport } = require('./jobs/monthlyReport');
const { startLunchReminder, startDinnerReminder } = require('./jobs/reminders');
const { startLunchFinal, startDinnerFinal } = require('./jobs/postMessage');
const { startCleanup } = require('./jobs/cleanup');

const app = express();
app.use(cors());
app.use(express.json());

// ---- Swagger setup ----
const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'MessMate API',
      version: '1.0.0',
      description: 'Backend API for MessMate tiffin tracking app',
    },
    servers: [{ url: `http://localhost:${process.env.PORT || 5000}` }],
  },
  apis: ['./routes/*.js'], // reads JSDoc comments from route files
});
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ---- Routes ----
app.use('/api/users', usersRoute);
app.use('/api/push-tokens', pushTokensRoute);
app.use('/api/messages', messagesRoute);
app.use('/api', preferencesRoute); // preferences.js defines full paths like /all-preferences, /status/:mealType
app.use('/api/test-monthly-report', testMonthlyReportRoute);

app.get('/', (req, res) => {
  res.json({ status: 'MessMate backend running' });
});

// ---- Start cron jobs ----
startLunchReminder();
startDinnerReminder();
startLunchFinal();
startDinnerFinal();
startCleanup();
startMonthlyReport();

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`MessMate backend running on port ${PORT}`);
  console.log(`Swagger docs at http://localhost:${PORT}/api-docs`);
});
