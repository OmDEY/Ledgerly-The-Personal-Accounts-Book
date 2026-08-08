const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const authRoutes = require('./routes/authRoutes.js');
const transactionRoutes = require('./routes/transactionRoutes.js');
const goalRoutes = require('./routes/goalRoutes.js');
const loanRoutes = require('./routes/loanRoutes.js');
const forecastRoutes = require('./routes/forecastRoutes.js');
const networthRoutes = require('./routes/networthRoutes.js');
const statementRoutes = require('./routes/statementRoutes.js');
const reportRoutes = require('./routes/reportRoutes.js');
const householdRoutes = require('./routes/householdRoutes.js');
const settingsRoutes = require('./routes/settingsRoutes.js');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(express.json());
app.use(
    cors({
        origin: process.env.FRONTEND_URL || 'http://localhost:5173',
        credentials: true,
    })
);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/transactions', transactionRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/loans', loanRoutes);
app.use('/api/forecast', forecastRoutes);
app.use('/api/networth', networthRoutes);
app.use('/api/statements', statementRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/household', householdRoutes);
app.use('/api/settings', settingsRoutes);

// Healthcheck
app.get('/health', (req, res) => {
    res.json({ status: 'OK', time: new Date() });
});

app.listen(PORT, () => {
    console.log(`🚀 Server running on http://localhost:${PORT}`);
});