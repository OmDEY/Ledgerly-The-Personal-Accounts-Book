const express = require('express');
const { generateCustomReport } = require('../controllers/statementsController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

// POST /api/reports/custom  — generate a custom date-range report
router.post('/custom', generateCustomReport);

module.exports = router;
