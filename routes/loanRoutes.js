const express = require('express');
const {
    getLoans,
    getLoan,
    createLoan,
    simulatePrepayment,
    getLinkedTransactions
} = require('../controllers/loanController');
const authenticateToken = require('../middleware/authMiddleware');

const router = express.Router();

router.use(authenticateToken);

router.get('/', getLoans);
router.post('/', createLoan);
router.get('/:id', getLoan);
router.post('/:id/simulate-prepayment', simulatePrepayment);
router.get('/:id/linked-transactions', getLinkedTransactions);

module.exports = router;
