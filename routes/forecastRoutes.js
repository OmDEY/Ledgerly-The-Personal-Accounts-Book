const express = require('express');
const { getCashFlowForecast } = require('../controllers/forecastController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/cashflow', getCashFlowForecast);

module.exports = router;
