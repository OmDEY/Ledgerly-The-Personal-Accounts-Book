const express = require('express');
const { getStatements, downloadStatement, generateCustomReport } = require('../controllers/statementsController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

// GET  /api/statements          — list all monthly statements
router.get('/', getStatements);

// GET  /api/statements/:id/download  — download/view a specific monthly statement as CSV
router.get('/:id/download', downloadStatement);

module.exports = router;
